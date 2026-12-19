/**
 * Shared Peer-Review & After-Action Reports section (`AarSection`).
 * Drop-in module mounted on both Ride detail pages (`/rides/:rideSlug`) and POI detail pages
 * (`/pois/:poiId`), backed by PocketBase's `ride_aars` collection via `Aardb.js`.
 *
 * Capabilities:
 *  - Peer-Review summary bar (average star rating, review count, Peer-Verified badge, latest condition)
 *  - Approved-rider AAR composer (1–5 stars, Clear/Caution/Closed status, date, Markdown notes,
 *    and optional client-compressed WebP road-condition photo)
 *  - Owner-only inline Edit and two-step Delete on each AAR card
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import {
  AAR_CONDITIONS,
  createAar,
  deleteAar,
  getAarsForTarget,
  summarizeAars,
  updateAar,
} from '../services/Aardb'
import { compressImageToWebp } from '../services/compressImage'
import { pb } from '../lib/pb'
import StarRating from './StarRating'
import MarkdownBody from './MarkdownBody'

function todayIsoDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function toInputDate(raw) {
  if (!raw) return ''
  return String(raw).slice(0, 10)
}

function formatShortDate(raw) {
  if (!raw) return ''
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function getConditionClass(status) {
  if (status === 'Clear') return 'condition-clear'
  if (status === 'Caution') return 'condition-caution'
  if (status === 'Closed') return 'condition-closed'
  return ''
}

export default function AarSection({
  targetType = 'ride',
  targetId,
  ownerId = '',
  onSummaryChange,
}) {
  const { user, isAuthenticated, canCreateThread } = useAuth()
  const isPoi = targetType === 'poi'

  const [aars, setAars] = useState([])
  const [loading, setLoading] = useState(true)

  // Composer state
  const [showComposer, setShowComposer] = useState(false)
  const [rating, setRating] = useState(5)
  const [condition, setCondition] = useState('Clear')
  const [riddenDate, setRiddenDate] = useState(() => todayIsoDate())
  const [body, setBody] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [compressing, setCompressing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  // Inline edit state
  const [editingId, setEditingId] = useState(null)
  const [editRating, setEditRating] = useState(5)
  const [editCondition, setEditCondition] = useState('Clear')
  const [editDate, setEditDate] = useState('')
  const [editBody, setEditBody] = useState('')
  const [editPhotoFile, setEditPhotoFile] = useState(null)
  const [editPhotoPreview, setEditPhotoPreview] = useState('')
  const [editRemovePhoto, setEditRemovePhoto] = useState(false)
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState('')

  // Two-step delete state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  // Rider Photos carousel state
  const [photoIdx, setPhotoIdx] = useState(0)

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview)
    }
  }, [photoPreview])

  useEffect(() => {
    return () => {
      if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview)
    }
  }, [editPhotoPreview])

  // Load AARs whenever the target Ride/POI changes
  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      const items = await getAarsForTarget(
        isPoi ? { poiId: targetId } : { rideId: targetId },
      )
      if (!cancelled) {
        setAars(items)
        setLoading(false)
      }
    }
    if (targetId) load()
    return () => {
      cancelled = true
    }
  }, [targetId, isPoi])

  const summary = useMemo(
    () => summarizeAars(aars, ownerId),
    [aars, ownerId],
  )

  // Collect all AARs that include an uploaded photo for the gallery carousel
  const aarPhotos = useMemo(
    () =>
      aars
        .filter((item) => Boolean(item.photo))
        .map((item) => ({
          id: item.id,
          url: pb.files.getURL(item, item.photo),
          rider: item.expand?.user?.username || 'Rider',
          rating: Number(item.rating) || 0,
          condition: item.condtion || '',
          date: item.ridden_date || item.created || '',
        })),
    [aars],
  )

  // Keep carousel index in bounds if a photo is added or deleted
  useEffect(() => {
    setPhotoIdx((prev) =>
      aarPhotos.length === 0 ? 0 : Math.min(prev, aarPhotos.length - 1),
    )
  }, [aarPhotos.length])

  useEffect(() => {
    onSummaryChange?.(summary)
  }, [summary, onSummaryChange])

  const handlePhotoSelect = async (e, isEdit = false) => {
    const raw = e.target.files?.[0]
    if (!raw) return
    setCompressing(true)
    if (isEdit) setEditError('')
    else setFormError('')

    try {
      const compressed = await compressImageToWebp(raw, 'aar_photo.webp')
      const preview = URL.createObjectURL(compressed)
      if (isEdit) {
        if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview)
        setEditPhotoFile(compressed)
        setEditPhotoPreview(preview)
        setEditRemovePhoto(false)
      } else {
        if (photoPreview) URL.revokeObjectURL(photoPreview)
        setPhotoFile(compressed)
        setPhotoPreview(preview)
      }
    } catch {
      if (isEdit) setEditError('Could not process that image file.')
      else setFormError('Could not process that image file.')
    } finally {
      setCompressing(false)
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!body.trim()) {
      setFormError('Write a quick report before submitting your AAR.')
      return
    }
    setSubmitting(true)
    try {
      const created = await createAar({
        rideId: isPoi ? '' : targetId,
        poiId: isPoi ? targetId : '',
        rating,
        condition,
        riddenDate,
        body,
        photo: photoFile,
      })
      setAars((prev) => [created, ...prev])
      setBody('')
      setRating(5)
      setCondition('Clear')
      setRiddenDate(todayIsoDate())
      if (photoPreview) URL.revokeObjectURL(photoPreview)
      setPhotoFile(null)
      setPhotoPreview('')
      setShowComposer(false)
    } catch (err) {
      console.error('Create AAR failed:', err)
      setFormError(
        err?.message ||
          'Failed to publish AAR. Make sure your account is approved and try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const startEditing = (aar) => {
    setEditingId(aar.id)
    setEditRating(Number(aar.rating) || 5)
    setEditCondition(aar.condtion || 'Clear')
    setEditDate(toInputDate(aar.ridden_date))
    setEditBody(aar.body || '')
    setEditPhotoFile(null)
    if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview)
    setEditPhotoPreview('')
    setEditRemovePhoto(false)
    setEditError('')
    setConfirmDeleteId(null)
  }

  const cancelEditing = () => {
    setEditingId(null)
    if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview)
    setEditPhotoPreview('')
    setEditPhotoFile(null)
    setEditRemovePhoto(false)
    setEditError('')
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    setEditError('')
    if (!editBody.trim()) {
      setEditError('AAR notes cannot be empty.')
      return
    }
    setEditSaving(true)
    try {
      const updated = await updateAar(editingId, {
        rating: editRating,
        condition: editCondition,
        riddenDate: editDate,
        body: editBody,
        photo: editPhotoFile,
        removePhoto: editRemovePhoto,
      })
      setAars((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      cancelEditing()
    } catch (err) {
      console.error('Update AAR failed:', err)
      setEditError(err?.message || 'Could not save your AAR edits.')
    } finally {
      setEditSaving(false)
    }
  }

  const handleDelete = async (id) => {
    setDeletingId(id)
    try {
      await deleteAar(id)
      setAars((prev) => prev.filter((item) => item.id !== id))
      setConfirmDeleteId(null)
    } catch (err) {
      console.error('Delete AAR failed:', err)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section id="aars" className="card stack">
      {/* Header + Peer-Review Summary */}
      <div className="aar-section-header">
        <div className="stack-sm" style={{ gap: '0.35rem' }}>
          <span className="section-label" style={{ margin: 0 }}>
            Peer Review &amp; After-Action Reports
          </span>
          <div className="aar-summary-row">
            <StarRating
              value={summary.avgRating || 0}
              count={summary.reviewCount}
              size={18}
              emptyLabel="Unreviewed — be the first rider to log an AAR"
            />
            {summary.peerVerified && (
              <span className="badge badge-success">Peer Verified</span>
            )}
            {summary.latestCondition && (
              <span
                className={`badge aar-condition-badge ${getConditionClass(summary.latestCondition.status)}`}
              >
                {summary.latestCondition.status}
                {summary.latestCondition.date
                  ? ` • ${formatShortDate(summary.latestCondition.date)}`
                  : ''}
              </span>
            )}
          </div>
        </div>

        {canCreateThread ? (
          <button
            type="button"
            className={`btn ${showComposer ? 'btn-secondary' : 'btn-primary'} btn-sm`}
            onClick={() => setShowComposer((open) => !open)}
          >
            {showComposer ? 'Close Form' : 'Log an AAR'}
          </button>
        ) : !isAuthenticated ? (
          <Link to="/login" className="btn btn-secondary btn-sm">
            Sign In to Log AAR
          </Link>
        ) : null}
      </div>

      {/* Collapsible AAR Composer */}
      {showComposer && canCreateThread && (
        <form className="aar-composer stack-sm" onSubmit={handleCreate}>
          {formError && (
            <div className="alert-error" role="alert">
              {formError}
            </div>
          )}

          <div className="field">
            <label className="label">Your Peer Rating</label>
            <StarRating
              value={rating}
              readOnly={false}
              onChange={setRating}
              size={18}
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label className="label">
                {isPoi ? 'Spot Condition' : 'Road Condition'}
              </label>
              <div className="aar-condition-picker" role="radiogroup">
                {AAR_CONDITIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={condition === opt}
                    className={`aar-condition-opt ${getConditionClass(opt)}${condition === opt ? ' active' : ''}`}
                    onClick={() => setCondition(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label className="label" htmlFor="aar-date">
                {isPoi ? 'Date Visited' : 'Date Ridden'}
              </label>
              <input
                id="aar-date"
                type="date"
                className="input mono"
                value={riddenDate}
                onChange={(e) => setRiddenDate(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <div className="field-header">
              <label className="label" htmlFor="aar-body">
                After-Action Report
              </label>
              <span className="field-counter">Markdown supported</span>
            </div>
            <textarea
              id="aar-body"
              className="input textarea"
              style={{ minHeight: '130px' }}
              placeholder={
                isPoi
                  ? 'Share current status—parking surface, hours, fuel availability, food quality, or changes since it was posted…'
                  : 'Share road surface, gravel/tar snakes, snow/weather, fuel stops, traffic, or tips for the next rider…'
              }
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <div className="field-header">
              <label className="label">
                Condition Photo <span className="field-hint">(optional)</span>
              </label>
              {photoFile && (
                <span className="field-counter">
                  Ready: {Math.round(photoFile.size / 1024)} KB WebP
                </span>
              )}
            </div>
            <label className={`file-dropzone aar-photo-drop${photoFile ? ' has-file' : ''}`}>
              <input
                type="file"
                accept="image/*"
                className="file-input-hidden"
                onChange={(e) => handlePhotoSelect(e, false)}
              />
              <span className="file-dropzone-title">
                {compressing
                  ? 'Compressing photo…'
                  : photoFile
                    ? 'Click to change photo'
                    : 'Attach a road or stop photo (auto-compressed WebP)'}
              </span>
            </label>
            {photoPreview && (
              <div className="aar-photo-preview">
                <img src={photoPreview} alt="AAR preview" />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm thumb-preview-badge"
                  onClick={() => {
                    URL.revokeObjectURL(photoPreview)
                    setPhotoPreview('')
                    setPhotoFile(null)
                  }}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="composer-actions" style={{ paddingTop: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowComposer(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submitting || compressing}
            >
              {submitting ? 'Publishing AAR…' : 'Publish AAR'}
            </button>
          </div>
        </form>
      )}

      {/* Rider Photos Carousel (shown whenever 1+ AARs have uploaded photos) */}
      {aarPhotos.length > 0 && (() => {
        const activePhoto = aarPhotos[photoIdx] || aarPhotos[0]
        const goPrev = () =>
          setPhotoIdx((i) => (i - 1 + aarPhotos.length) % aarPhotos.length)
        const goNext = () =>
          setPhotoIdx((i) => (i + 1) % aarPhotos.length)

        return (
          <div className="aar-carousel" aria-label="Rider submitted photos">
            <div className="aar-carousel-head">
              <span className="section-label" style={{ margin: 0 }}>
                Rider Photos
              </span>
              <span className="field-counter">
                {photoIdx + 1} / {aarPhotos.length}
              </span>
            </div>

            <div className="aar-carousel-stage">
              <a
                href={activePhoto.url}
                target="_blank"
                rel="noopener noreferrer"
                className="aar-carousel-link"
                title="Open full-size photo in new tab"
              >
                <img
                  src={activePhoto.url}
                  alt={`Submitted by @${activePhoto.rider}`}
                />
              </a>

              {aarPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    className="aar-carousel-nav aar-carousel-prev"
                    onClick={goPrev}
                    aria-label="Previous photo"
                  >
                    &#8249;
                  </button>
                  <button
                    type="button"
                    className="aar-carousel-nav aar-carousel-next"
                    onClick={goNext}
                    aria-label="Next photo"
                  >
                    &#8250;
                  </button>
                </>
              )}

              <div className="aar-carousel-caption">
                <span className="aar-carousel-rider">@{activePhoto.rider}</span>
                {activePhoto.date && (
                  <span>&bull; {formatShortDate(activePhoto.date)}</span>
                )}
                {activePhoto.rating > 0 && (
                  <span className="aar-carousel-stars">
                    &bull; &#9733; {activePhoto.rating}/5
                  </span>
                )}
                {activePhoto.condition && (
                  <span
                    className={`badge aar-condition-badge ${getConditionClass(activePhoto.condition)}`}
                  >
                    {activePhoto.condition}
                  </span>
                )}
              </div>
            </div>

            {aarPhotos.length > 1 && (
              <div className="aar-carousel-thumbs" role="tablist" aria-label="Choose photo">
                {aarPhotos.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === photoIdx}
                    className={`aar-carousel-thumb${idx === photoIdx ? ' active' : ''}`}
                    onClick={() => setPhotoIdx(idx)}
                  >
                    <img src={p.url} alt={`Photo ${idx + 1} by @${p.rider}`} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })()}

      {/* AAR Feed */}
      {loading ? (
        <div className="thread-loading" style={{ padding: '1.5rem' }}>
          <span className="spinner" aria-hidden="true" />
          <span>Loading rider AARs&hellip;</span>
        </div>
      ) : aars.length === 0 ? (
        <aside className="callout" style={{ margin: 0 }}>
          No AARs logged yet for this {isPoi ? 'POI' : 'route'}.{' '}
          {canCreateThread
            ? 'Ridden or visited recently? Hit "Log an AAR" to peer-verify it for the crew.'
            : 'Sign in with an approved account to post the first road report.'}
        </aside>
      ) : (
        <div className="aar-list">
          {aars.map((aar) => {
            const isOwner = Boolean(user?.id && aar.user === user.id)
            const isEditing = editingId === aar.id
            const existingPhotoUrl = aar.photo ? pb.files.getURL(aar, aar.photo) : ''
            const editActivePhoto = editPhotoPreview
              ? editPhotoPreview
              : !editRemovePhoto
                ? existingPhotoUrl
                : ''

            return (
              <article key={aar.id} className="aar-card">
                {isEditing ? (
                  <form className="stack-sm" onSubmit={handleSaveEdit}>
                    {editError && (
                      <div className="alert-error" role="alert">
                        {editError}
                      </div>
                    )}

                    <div className="field">
                      <label className="label">Rating</label>
                      <StarRating
                        value={editRating}
                        readOnly={false}
                        onChange={setEditRating}
                        size={16}
                      />
                    </div>

                    <div className="grid-2">
                      <div className="field">
                        <label className="label">Condition</label>
                        <div className="aar-condition-picker" role="radiogroup">
                          {AAR_CONDITIONS.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              role="radio"
                              aria-checked={editCondition === opt}
                              className={`aar-condition-opt ${getConditionClass(opt)}${editCondition === opt ? ' active' : ''}`}
                              onClick={() => setEditCondition(opt)}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="field">
                        <label className="label">
                          {isPoi ? 'Date Visited' : 'Date Ridden'}
                        </label>
                        <input
                          type="date"
                          className="input mono"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="field">
                      <textarea
                        className="input textarea"
                        style={{ minHeight: '110px' }}
                        value={editBody}
                        onChange={(e) => setEditBody(e.target.value)}
                        required
                      />
                    </div>

                    <div className="field">
                      <label className="file-dropzone aar-photo-drop">
                        <input
                          type="file"
                          accept="image/*"
                          className="file-input-hidden"
                          onChange={(e) => handlePhotoSelect(e, true)}
                        />
                        <span className="file-dropzone-title">
                          {editActivePhoto ? 'Replace photo' : 'Attach photo'}
                        </span>
                      </label>
                      {editActivePhoto && (
                        <div className="aar-photo-preview">
                          <img src={editActivePhoto} alt="AAR photo" />
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm thumb-preview-badge"
                            onClick={() => {
                              if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview)
                              setEditPhotoPreview('')
                              setEditPhotoFile(null)
                              setEditRemovePhoto(true)
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="composer-actions" style={{ paddingTop: '0.6rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={cancelEditing}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={editSaving || compressing}
                      >
                        {editSaving ? 'Saving…' : 'Save AAR'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <header className="aar-card-header">
                      <div className="aar-card-identity">
                        <span className="reply-author">
                          @{aar.expand?.user?.username || 'Rider'}
                        </span>
                        <StarRating
                          value={aar.rating}
                          readOnly
                          size={14}
                          showNumeric={false}
                        />
                        {aar.condtion && (
                          <span
                            className={`badge aar-condition-badge ${getConditionClass(aar.condtion)}`}
                          >
                            {aar.condtion}
                          </span>
                        )}
                      </div>

                      <div className="aar-card-meta">
                        {aar.ridden_date && (
                          <span className="reply-time">
                            {isPoi ? 'Visited' : 'Ridden'}{' '}
                            {formatShortDate(aar.ridden_date)}
                          </span>
                        )}
                        {!aar.ridden_date && aar.created && (
                          <span className="reply-time">
                            {formatShortDate(aar.created)}
                          </span>
                        )}
                      </div>
                    </header>

                    <MarkdownBody>{aar.body}</MarkdownBody>

                    {existingPhotoUrl && (
                      <a
                        href={existingPhotoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="aar-card-photo"
                        title="Open full-size AAR photo"
                      >
                        <img
                          src={existingPhotoUrl}
                          alt={`AAR photo by ${aar.expand?.user?.username || 'Rider'}`}
                          loading="lazy"
                        />
                      </a>
                    )}

                    {isOwner && (
                      <footer className="aar-card-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => startEditing(aar)}
                        >
                          Edit
                        </button>
                        {confirmDeleteId === aar.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={deletingId === aar.id}
                            >
                              Keep
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(aar.id)}
                              disabled={deletingId === aar.id}
                            >
                              {deletingId === aar.id ? 'Deleting…' : 'Confirm Delete'}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--status-danger)' }}
                            onClick={() => setConfirmDeleteId(aar.id)}
                          >
                            Delete
                          </button>
                        )}
                      </footer>
                    )}
                  </>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
