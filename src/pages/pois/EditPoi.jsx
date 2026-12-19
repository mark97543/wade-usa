/**
 * Edit POI page (`/edit-poi/:poiId`, protected & owner-only).
 * Pre-populates an existing POI so the rider who created it can adjust the map pin,
 * update notes/category/state/website, replace or clear the photo (auto-compressed WebP),
 * or permanently delete the POI via a two-step Danger Zone confirmation.
 */
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { deletePoi, getPoiById, updatePoi } from '../../services/Poidb'
import { compressImageToWebp } from '../../services/compressImage'
import { POI_CATEGORIES, getPoiCategoryMeta } from '../../constants/poiCategories'
import { US_STATES } from '../../constants/usStates'
import { pb } from '../../lib/pb'

const PoiPinPicker = lazy(() => import('../../components/PoiPinPicker'))

export default function EditPoi() {
  const { poiId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [poi, setPoi] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [name, setName] = useState('')
  const [category, setCategory] = useState('Scenic')
  const [stateCode, setStateCode] = useState('')
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [website, setWebsite] = useState('')
  const [notes, setNotes] = useState('')

  const [newPhotoFile, setNewPhotoFile] = useState(null)
  const [newPhotoPreview, setNewPhotoPreview] = useState('')
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false)
  const [compressing, setCompressing] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    return () => {
      if (newPhotoPreview) URL.revokeObjectURL(newPhotoPreview)
    }
  }, [newPhotoPreview])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setLoadError('')
      try {
        const data = await getPoiById(poiId)
        if (cancelled) return
        setPoi(data)
        setName(data.name || '')
        setCategory(data.category || 'Scenic')
        setStateCode(data.state || '')
        setLat(data.lat != null ? String(data.lat) : '')
        setLng(data.lng != null ? String(data.lng) : '')
        setWebsite(data.website || '')
        setNotes(data.notes || '')
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load POI for edit:', err)
          setLoadError('Could not load this POI for editing.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [poiId])

  const catMeta = getPoiCategoryMeta(category)

  const handleLatChange = (value) => {
    if (value.includes(',')) {
      const parts = value.split(',').map((p) => p.trim())
      const parsedLat = Number(parts[0])
      const parsedLng = Number(parts[1])
      if (Number.isFinite(parsedLat) && Number.isFinite(parsedLng)) {
        setLat(String(parsedLat))
        setLng(String(parsedLng))
        return
      }
    }
    setLat(value)
  }

  const handlePhotoChange = async (e) => {
    const rawFile = e.target.files?.[0]
    if (!rawFile) return
    setCompressing(true)
    setError('')
    try {
      const compressed = await compressImageToWebp(rawFile, 'poi_photo.webp')
      if (newPhotoPreview) URL.revokeObjectURL(newPhotoPreview)
      setNewPhotoFile(compressed)
      setNewPhotoPreview(URL.createObjectURL(compressed))
      setRemoveExistingPhoto(false)
    } catch (err) {
      console.error('Photo processing error:', err)
      setError('Could not read that image file. Try JPG, PNG, or WebP.')
    } finally {
      setCompressing(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const nLat = Number(lat)
    const nLng = Number(lng)
    if (!name.trim()) {
      setError('Please enter a name for this POI.')
      return
    }
    if (
      lat === '' ||
      lng === '' ||
      !Number.isFinite(nLat) ||
      !Number.isFinite(nLng) ||
      nLat < -90 ||
      nLat > 90 ||
      nLng < -180 ||
      nLng > 180
    ) {
      setError('Click the map to set a pin or enter valid latitude & longitude.')
      return
    }

    setSubmitting(true)
    try {
      await updatePoi(poiId, {
        name,
        category,
        state: stateCode,
        lat: nLat,
        lng: nLng,
        website,
        photo: newPhotoFile,
        removePhoto: removeExistingPhoto,
        notes,
      })
      navigate(`/pois/${poiId}`, { replace: true })
    } catch (err) {
      console.error('Update POI failed:', err)
      const websiteErr = err?.response?.data?.website?.message
      if (websiteErr) {
        setError(`Website URL looks invalid: ${websiteErr}`)
      } else {
        setError(err?.message || 'Failed to save changes.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    setError('')
    try {
      await deletePoi(poiId)
      navigate('/pois', { replace: true })
    } catch (err) {
      console.error('Delete POI failed:', err)
      setError(err?.message || 'Could not delete this POI.')
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  if (loading) {
    return (
      <div className="thread-loading">
        <span className="spinner" aria-hidden="true" />
        <span>Loading POI&hellip;</span>
      </div>
    )
  }

  if (loadError || !poi) {
    return (
      <div className="composer-shell stack">
        <Link to="/pois" className="btn btn-secondary" style={{ width: 'fit-content' }}>
          &larr; Back to POIs
        </Link>
        <aside className="callout">{loadError || 'POI not found.'}</aside>
      </div>
    )
  }

  if (user?.id !== poi.user) {
    return (
      <div className="composer-shell stack">
        <Link to={`/pois/${poiId}`} className="btn btn-secondary" style={{ width: 'fit-content' }}>
          &larr; Back to POI
        </Link>
        <aside className="callout">
          Only the rider who logged this POI can edit or delete it.
        </aside>
      </div>
    )
  }

  const activePhotoUrl = newPhotoPreview
    ? newPhotoPreview
    : !removeExistingPhoto && poi.photo
      ? pb.files.getURL(poi, poi.photo)
      : ''

  return (
    <div className="composer-shell stack">
      <div className="thread-topbar">
        <Link to={`/pois/${poiId}`} className="btn btn-secondary">
          &larr; Back to POI
        </Link>
      </div>

      <section className="hero-panel">
        <div className="hero-content">
          <span className="eyebrow">● Edit Location // Iter Viae</span>
          <h1 className="display-title hero-title">
            Update <span className="text-accent">POI.</span>
          </h1>
          <p className="hero-lead" style={{ marginBottom: 0 }}>
            Adjust the map pin, road notes, photo, or website link for{' '}
            <strong>{poi.name}</strong>.
          </p>
        </div>
      </section>

      <form className="card stack" onSubmit={handleSubmit}>
        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <div className="field">
          <label className="label" htmlFor="edit-poi-name">
            Place Name
          </label>
          <input
            id="edit-poi-name"
            type="text"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="grid-2">
          <div className="field">
            <label className="label" htmlFor="edit-poi-category">
              Category
            </label>
            <select
              id="edit-poi-category"
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              {POI_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
            {catMeta.hint && <span className="field-hint">{catMeta.hint}</span>}
          </div>

          <div className="field">
            <label className="label" htmlFor="edit-poi-state">
              State
            </label>
            <select
              id="edit-poi-state"
              className="input"
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
            >
              <option value="">Select state…</option>
              {US_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.code} &mdash; {st.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <div className="field-header">
            <label className="label">Location Pin</label>
            <span className="field-counter">Click map or drag pin to move</span>
          </div>
          <Suspense
            fallback={
              <div className="poi-picker-fallback">
                <span className="spinner" aria-hidden="true" />
                <span>Loading map picker&hellip;</span>
              </div>
            }
          >
            <PoiPinPicker
              lat={lat}
              lng={lng}
              category={category}
              onChange={(nextLat, nextLng) => {
                setLat(String(nextLat))
                setLng(String(nextLng))
              }}
            />
          </Suspense>
        </div>

        <div className="grid-2">
          <div className="field">
            <label className="label" htmlFor="edit-poi-lat">
              Latitude
            </label>
            <input
              id="edit-poi-lat"
              type="text"
              inputMode="decimal"
              className="input mono"
              value={lat}
              onChange={(e) => handleLatChange(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="edit-poi-lng">
              Longitude
            </label>
            <input
              id="edit-poi-lng"
              type="text"
              inputMode="decimal"
              className="input mono"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="edit-poi-website">
            Website <span className="field-hint">(optional)</span>
          </label>
          <input
            id="edit-poi-website"
            type="text"
            className="input"
            placeholder="https://example.com"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="field">
          <div className="field-header">
            <label className="label">Photo</label>
            {newPhotoFile && (
              <span className="field-counter">
                Replacement ready: {Math.round(newPhotoFile.size / 1024)} KB WebP
              </span>
            )}
          </div>

          <label className={`file-dropzone${activePhotoUrl ? ' has-file' : ''}`}>
            <input
              type="file"
              accept="image/*"
              className="file-input-hidden"
              onChange={handlePhotoChange}
            />
            <span className="file-dropzone-title">
              {compressing
                ? 'Compressing photo…'
                : activePhotoUrl
                  ? 'Click to replace photo'
                  : 'Upload a photo'}
            </span>
            <span className="file-dropzone-sub">
              Auto-resized to 1280px WebP before upload
            </span>
          </label>

          {activePhotoUrl && (
            <div className="thumb-preview">
              <img src={activePhotoUrl} alt={name || 'POI photo'} />
              <button
                type="button"
                className="btn btn-secondary btn-sm thumb-preview-badge"
                onClick={() => {
                  if (newPhotoPreview) URL.revokeObjectURL(newPhotoPreview)
                  setNewPhotoFile(null)
                  setNewPhotoPreview('')
                  setRemoveExistingPhoto(true)
                }}
              >
                Remove Photo
              </button>
            </div>
          )}
        </div>

        <div className="field">
          <div className="field-header">
            <label className="label" htmlFor="edit-poi-notes">
              Rider Notes
            </label>
            <span className="field-counter">Markdown supported</span>
          </div>
          <textarea
            id="edit-poi-notes"
            className="input textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="composer-actions">
          <Link to={`/pois/${poiId}`} className="btn btn-secondary">
            Cancel
          </Link>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || compressing}
          >
            {submitting ? 'Saving Changes…' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Two-step Danger Zone Delete */}
      <section className="danger-zone">
        <div className="danger-zone-info">
          <h2 className="danger-zone-title">Danger Zone</h2>
          <p className="field-hint" style={{ margin: 0 }}>
            Permanently remove this POI and its uploaded photo from Iter Viae.
          </p>
        </div>

        {!confirmDelete ? (
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmDelete(true)}
          >
            Delete POI
          </button>
        ) : (
          <div className="member-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={deleting}
              onClick={() => setConfirmDelete(false)}
            >
              Keep It
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={deleting}
              onClick={handleDelete}
            >
              {deleting ? 'Deleting…' : 'Yes, Delete Permanently'}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
