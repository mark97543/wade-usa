/**
 * Create POI page (`/create-poi`, protected route).
 * Lets approved riders drop a motorcycle Point of Interest using:
 *  - Click-to-drop / draggable MapLibre pin picker (or "Use My Location" GPS)
 *  - Smart coordinate inputs (supports pasting "lat, lng" straight from Google Maps)
 *  - Category (8 rider categories), US State, optional Website URL, Markdown notes
 *  - Automatic client-side WebP photo compression (max 1280px) before upload
 */
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { createPoi } from '../../services/Poidb'
import { compressImageToWebp } from '../../services/compressImage'
import { POI_CATEGORIES, getPoiCategoryMeta } from '../../constants/poiCategories'
import { US_STATES } from '../../constants/usStates'

const PoiPinPicker = lazy(() => import('../../components/PoiPinPicker'))

export default function CreatePoi() {
  const navigate = useNavigate()
  const { canCreateThread } = useAuth()

  const [name, setName] = useState('')
  const [category, setCategory] = useState('Scenic')
  const [stateCode, setStateCode] = useState('')
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [website, setWebsite] = useState('')
  const [notes, setNotes] = useState('')

  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('')
  const [compressing, setCompressing] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl)
    }
  }, [photoPreviewUrl])

  const catMeta = getPoiCategoryMeta(category)

  // Allow riders to paste "46.63472, -114.58111" directly from Google Maps into the Lat box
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
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl)
      setPhotoFile(compressed)
      setPhotoPreviewUrl(URL.createObjectURL(compressed))
    } catch (err) {
      console.error('Photo processing error:', err)
      setError('Could not read that image file. Try a standard JPG, PNG, or WebP.')
    } finally {
      setCompressing(false)
    }
  }

  const handleClearPhoto = () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl)
    setPhotoFile(null)
    setPhotoPreviewUrl('')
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
      setError('Click the map to drop a pin or enter valid latitude & longitude.')
      return
    }

    setSubmitting(true)
    try {
      const created = await createPoi({
        name,
        category,
        state: stateCode,
        lat: nLat,
        lng: nLng,
        website,
        photo: photoFile,
        notes,
      })
      navigate(`/pois/${created.id}`, { replace: true })
    } catch (err) {
      console.error('Create POI failed:', err)
      const websiteErr = err?.response?.data?.website?.message
      if (websiteErr) {
        setError(`Website URL looks invalid: ${websiteErr}`)
      } else {
        setError(err?.message || 'Failed to save POI. Please double-check your inputs.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!canCreateThread) {
    return (
      <div className="composer-shell stack">
        <Link to="/pois" className="btn btn-secondary" style={{ width: 'fit-content' }}>
          &larr; Back to POIs
        </Link>
        <aside className="callout">
          Your account needs approval and a rider handle before posting new POIs.
        </aside>
      </div>
    )
  }

  return (
    <div className="composer-shell stack">
      <div className="thread-topbar">
        <Link to="/pois" className="btn btn-secondary">
          &larr; Back to POIs
        </Link>
      </div>

      <section className="hero-panel">
        <div className="hero-content">
          <span className="eyebrow">● New Location // Iter Viae</span>
          <h1 className="display-title hero-title">
            Drop a <span className="text-accent">POI Pin.</span>
          </h1>
          <p className="hero-lead" style={{ marginBottom: 0 }}>
            Share a rider-approved gas stop, diner, overlook, motel, indie shop,
            or road hazard with the community.
          </p>
        </div>
      </section>

      <form className="card stack" onSubmit={handleSubmit}>
        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        {/* Name */}
        <div className="field">
          <label className="label" htmlFor="poi-name">
            Place Name
          </label>
          <input
            id="poi-name"
            type="text"
            className="input"
            placeholder="e.g., Lolo Pass Visitor Center, Kooskia Café, Red Lodge Tire & Moto"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        {/* Category + State */}
        <div className="grid-2">
          <div className="field">
            <label className="label" htmlFor="poi-category">
              Category
            </label>
            <select
              id="poi-category"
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
            <label className="label" htmlFor="poi-state">
              State
            </label>
            <select
              id="poi-state"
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

        {/* Click-to-drop Map Pin Picker */}
        <div className="field">
          <div className="field-header">
            <label className="label">Location Pin</label>
            <span className="field-counter">
              Click map, drag pin, or paste &ldquo;lat, lng&rdquo;
            </span>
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

        {/* Numeric Lat / Lng inputs */}
        <div className="grid-2">
          <div className="field">
            <label className="label" htmlFor="poi-lat">
              Latitude
            </label>
            <input
              id="poi-lat"
              type="text"
              inputMode="decimal"
              className="input mono"
              placeholder="46.63472 (or paste lat, lng)"
              value={lat}
              onChange={(e) => handleLatChange(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="poi-lng">
              Longitude
            </label>
            <input
              id="poi-lng"
              type="text"
              inputMode="decimal"
              className="input mono"
              placeholder="-114.58111"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Website (optional) */}
        <div className="field">
          <label className="label" htmlFor="poi-website">
            Website <span className="field-hint">(optional)</span>
          </label>
          <input
            id="poi-website"
            type="text"
            className="input"
            placeholder="https://example.com"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        {/* Photo upload (auto-compressed WebP) */}
        <div className="field">
          <div className="field-header">
            <label className="label">
              Photo <span className="field-hint">(optional)</span>
            </label>
            {photoFile && (
              <span className="field-counter">
                Ready: {Math.round(photoFile.size / 1024)} KB WebP
              </span>
            )}
          </div>

          <label className={`file-dropzone${photoFile ? ' has-file' : ''}`}>
            <input
              type="file"
              accept="image/*"
              className="file-input-hidden"
              onChange={handlePhotoChange}
            />
            <span className="file-dropzone-icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </span>
            <span className="file-dropzone-title">
              {compressing
                ? 'Compressing photo for fast mobile loads…'
                : photoFile
                  ? 'Click to swap photo'
                  : 'Upload a photo of this stop'}
            </span>
            <span className="file-dropzone-sub">
              Auto-resized to 1280px WebP before upload
            </span>
          </label>

          {photoPreviewUrl && (
            <div className="thumb-preview">
              <img src={photoPreviewUrl} alt="Selected POI preview" />
              <button
                type="button"
                className="btn btn-secondary btn-sm thumb-preview-badge"
                onClick={handleClearPhoto}
              >
                Remove Photo
              </button>
            </div>
          )}
        </div>

        {/* Rider Notes (Markdown) */}
        <div className="field">
          <div className="field-header">
            <label className="label" htmlFor="poi-notes">
              Rider Notes
            </label>
            <span className="field-counter">Markdown supported</span>
          </div>
          <textarea
            id="poi-notes"
            className="input textarea"
            placeholder="Parking surface (paved vs gravel), non-ethanol fuel pumps, hours, best menu item, or hazard warning details…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="composer-actions">
          <Link to="/pois" className="btn btn-secondary">
            Cancel
          </Link>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || compressing}
          >
            {submitting ? 'Saving POI…' : 'Publish POI'}
          </button>
        </div>
      </form>
    </div>
  )
}
