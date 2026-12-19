/**
 * POI Detail Page (`/pois/:poiId`).
 * Displays full location intel: compressed hero photo, color-coded category badge,
 * state, copyable GPS coordinates, 1-tap Google Maps Directions from current location,
 * optional external website link, Markdown rider notes, and a read-only locator map.
 * The rider who logged the POI sees the owner-only "Edit POI" button.
 */
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getPoiById } from '../../services/Poidb'
import { getPoiCategoryMeta } from '../../constants/poiCategories'
import { getStateName } from '../../constants/usStates'
import { useAuth } from '../../hooks/useAuth'
import { pb } from '../../lib/pb'
import MarkdownBody from '../../components/MarkdownBody'
import StarRating from '../../components/StarRating'
import AarSection, { getConditionClass } from '../../components/AarSection'

const PoiPinPicker = lazy(() => import('../../components/PoiPinPicker'))

function isSafeHttpUrl(url) {
  if (!url) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export default function PoiSlug() {
  const { poiId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [poi, setPoi] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [aarSummary, setAarSummary] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await getPoiById(poiId)
        if (!cancelled) setPoi(data)
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load POI:', err)
          setError('This POI could not be found.')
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

  if (loading) {
    return (
      <div className="thread-loading">
        <span className="spinner" aria-hidden="true" />
        <span>Loading POI details&hellip;</span>
      </div>
    )
  }

  if (error || !poi) {
    return (
      <div className="ride-detail-shell stack">
        <Link to="/pois" className="btn btn-secondary" style={{ width: 'fit-content' }}>
          &larr; Back to POIs
        </Link>
        <aside className="callout">{error || 'POI not found.'}</aside>
      </div>
    )
  }

  const catMeta = getPoiCategoryMeta(poi.category)
  const isOwner = Boolean(user?.id && poi.user === user.id)
  const coordsText = `${Number(poi.lat).toFixed(5)}, ${Number(poi.lng).toFixed(5)}`
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${poi.lat},${poi.lng}`
  const hasSafeWebsite = isSafeHttpUrl(poi.website)

  const handleCopyCoords = async () => {
    try {
      await navigator.clipboard.writeText(coordsText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  return (
    <div className="ride-detail-shell stack">
      {/* Top navigation bar */}
      <div className="thread-topbar">
        <Link to="/pois" className="btn btn-secondary">
          &larr; Back to POIs
        </Link>
        {isOwner && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate(`/edit-poi/${poi.id}`)}
          >
            Edit POI
          </button>
        )}
      </div>

      {/* Hero card */}
      <article className="ride-detail-hero">
        <div className="ride-detail-media">
          {poi.photo ? (
            <img src={pb.files.getURL(poi, poi.photo)} alt={poi.name} />
          ) : (
            <div
              className="poi-card-placeholder"
              style={{ '--poi-color': catMeta.color }}
              aria-hidden="true"
            >
              <svg
                width="38"
                height="38"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span className="poi-placeholder-tag">{catMeta.label}</span>
            </div>
          )}

          <div className="ride-card-overlays">
            <span
              className="ride-pill-dark poi-cat-pill"
              style={{ '--poi-color': catMeta.color }}
            >
              <span
                className="poi-cat-dot"
                style={{ background: catMeta.color }}
              />
              {catMeta.label}
            </span>
          </div>
        </div>

        <div className="poi-detail-header">
          <div className="thread-meta">
            <span className="thread-author">
              @{poi.expand?.user?.username || 'Rider'}
            </span>
            {poi.state && (
              <>
                <span>&bull;</span>
                <span>{getStateName(poi.state)}</span>
              </>
            )}
            {poi.created && (
              <>
                <span>&bull;</span>
                <span>
                  {new Date(poi.created).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </>
            )}
          </div>

          <h1 className="thread-title">{poi.name}</h1>

          {/* Live peer star rating & latest condition (jumps to AARs) */}
          <a href="#aars" className="hero-rating-bar">
            <StarRating
              value={aarSummary?.avgRating || 0}
              count={aarSummary?.reviewCount ?? 0}
              size={16}
              emptyLabel="No AARs yet — be the first to review"
            />
            {aarSummary?.peerVerified && (
              <span className="badge badge-success">Peer Verified</span>
            )}
            {aarSummary?.latestCondition && (
              <span
                className={`badge aar-condition-badge ${getConditionClass(aarSummary.latestCondition.status)}`}
              >
                {aarSummary.latestCondition.status}
              </span>
            )}
          </a>

          {/* Primary action row: Google Maps Directions, Copy Coords, Website */}
          <div className="poi-action-row">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              Google Maps Directions &#8599;
            </a>

            <button
              type="button"
              className="btn btn-secondary mono"
              onClick={handleCopyCoords}
              title="Copy latitude and longitude"
            >
              {copied ? 'Copied!' : coordsText}
            </button>

            {hasSafeWebsite && (
              <a
                href={poi.website}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                Visit Website &#8599;
              </a>
            )}
          </div>
        </div>
      </article>

      {/* Rider Notes */}
      {poi.notes && (
        <section className="card">
          <span className="section-label">Rider Notes</span>
          <MarkdownBody>{poi.notes}</MarkdownBody>
        </section>
      )}

      {/* Embedded road-context locator map */}
      <section className="card stack">
        <div className="field-header">
          <span className="section-label" style={{ margin: 0 }}>
            Location Map
          </span>
          <span className="field-counter">{coordsText}</span>
        </div>
        <Suspense
          fallback={
            <div className="poi-picker-fallback">
              <span className="spinner" aria-hidden="true" />
              <span>Loading map&hellip;</span>
            </div>
          }
        >
          <PoiPinPicker
            lat={poi.lat}
            lng={poi.lng}
            category={poi.category}
            readOnly
          />
        </Suspense>
      </section>

      {/* Peer-Review & After-Action Reports */}
      <AarSection
        targetType="poi"
        targetId={poi.id}
        ownerId={poi.user}
        onSummaryChange={setAarSummary}
      />
    </div>
  )
}
