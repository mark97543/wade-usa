/**
 * Create Ride & GPX uploader page (`/create-ride-slug`).
 *
 * End-to-end flow:
 *  1. Rider enters title, states passed through, Public/Private visibility, and notes.
 *  2. Selecting a `.gpx` file parses stops + track via `parseGpx()` and renders an
 *     OpenStreetMap road-atlas thumbnail via `generateRouteThumbnail()`.
 *  3. `handleSave()` submits all fields + files as multipart FormData via `createRide()`
 *     and surfaces PocketBase unique-name validation errors cleanly.
 */
import { createRide } from "../../services/Ridedb"
import { useNavigate } from "react-router-dom"
import { useEffect, useState } from "react"
import { useAuth } from "../../hooks/useAuth";
import { parseGpx } from "../../services/parseGPX";
import { generateRouteThumbnail } from "../../services/generateRouteThumbnail";
import { US_STATES, getStateName } from "../../constants/usStates";

export default function CreateRideSlug() {
    const navigate = useNavigate()
    const [name, setName] = useState('')
    const { canCreateThread } = useAuth();
    const [error, setError] = useState('')
    const [gpxFile, setGpxFile] = useState(null)
    const [stops, setStops] = useState([])
    const [body, setBody] = useState('')
    const [states, setStates] = useState([])
    const [isPublic, setIsPublic] = useState(true)
    const [distance, setDistance] = useState('')
    const [distanceSource, setDistanceSource] = useState('')
    const [thumbnail, setThumbnail] = useState(null)
    const [thumbnailUrl, setThumbnailUrl] = useState('')
    const [generatingThumb, setGeneratingThumb] = useState(false)

    // Manage temporary blob preview URL for the generated map thumbnail and clean it up to avoid memory leaks
    useEffect(() => {
        if (!thumbnail) {
            setThumbnailUrl('')
            return
        }
        const url = URL.createObjectURL(thumbnail)
        setThumbnailUrl(url)
        return () => URL.revokeObjectURL(url)
    }, [thumbnail])

    // Add/remove 2-letter state codes for PocketBase's multi-select `rides.states` column
    const handleAddState = (e) => {
        const code = e.target.value
        if (!code) return
        setStates((prev) => (prev.includes(code) ? prev : [...prev, code]))
        e.target.value = ''
    }

    const handleRemoveState = (code) => {
        setStates((prev) => prev.filter((st) => st !== code))
    }

    const handleSave = async () => {
        setError('')
        try {
            await createRide(name, gpxFile, stops, body, thumbnail, states, isPublic, distance)
            navigate('/rides') // only navigate on success!
        } catch (err) {
            const nameErr = err?.response?.data?.name
            if (nameErr?.code === 'validation_not_unique') {
                setError('You already have a ride with that name—try a different one!')
            } else {
                setError(nameErr?.message || err?.message || 'Could not save ride.')
            }
        }
    }

    // Parse selected GPX in-browser, extract stops/track, and render static map thumbnail
    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return
        setError('')
        setGpxFile(file)
        setThumbnail(null)
        try {
            const { stops: parsedStops, track, distance: calcMiles } = await parseGpx(file)
            setStops(parsedStops)
            if (calcMiles > 0) {
                setDistance(String(calcMiles))
                setDistanceSource(track.length >= 2 ? 'track' : 'waypoints')
            } else {
                setDistanceSource('')
            }
            console.log('Parsed Stops: ', parsedStops, 'Track points:', track.length, 'Miles:', calcMiles)

            if (parsedStops.length > 0 || track.length > 0) {
                setGeneratingThumb(true)
                const thumbFile = await generateRouteThumbnail({
                    stops: parsedStops,
                    track,
                })
                setThumbnail(thumbFile)
            }
        } catch (err) {
            setError('Could not read that GPX file. Make sure it is a valid .gpx export.')
            setGpxFile(null)
            setStops([])
            setDistance('')
            setDistanceSource('')
            setThumbnail(null)
        } finally {
            setGeneratingThumb(false)
        }
    }

    return (
        <div className="stack composer-shell">
            <section className="hero-panel">
                <div className="forum-hero-inner">
                    <div className="hero-content">
                        <span className="eyebrow">● New Route // Iter Viae</span>
                        <h1 className="display-title hero-title">
                            Share Your <span className="text-accent">Ride.</span>
                        </h1>
                        <p className="hero-lead" style={{ marginBottom: 0 }}>
                            Upload a GPX export from Kurviger, Rever, Gaia, or Garmin
                            and add your route notes for fellow riders.
                        </p>
                    </div>
                </div>
            </section>

            <section className="card stack">
                {error && (
                    <div className="alert-error" role="alert">
                        {error}
                    </div>
                )}

                <div className="field">
                    <label className="label" htmlFor="rideName">
                        Ride Name
                    </label>
                    <input
                        className="input"
                        type="text"
                        id="rideName"
                        placeholder="e.g. Teton Pass Loop via Swan Valley"
                        onChange={e => setName(e.target.value)}
                    />
                </div>

                <div className="field">
                    <div className="field-header">
                        <label className="label" htmlFor="rideStates">
                            States Passed Through
                        </label>
                        <span className="field-counter">
                            {states.length} selected
                        </span>
                    </div>
                    <select
                        id="rideStates"
                        className="input"
                        defaultValue=""
                        onChange={handleAddState}
                    >
                        <option value="">Add a state...</option>
                        {US_STATES.filter((st) => !states.includes(st.code)).map((st) => (
                            <option key={st.code} value={st.code}>
                                {st.code} &mdash; {st.name}
                            </option>
                        ))}
                    </select>
                    {states.length > 0 && (
                        <div className="state-chips">
                            {states.map((code) => (
                                <button
                                    key={code}
                                    type="button"
                                    className="state-chip"
                                    title={`Remove ${getStateName(code)}`}
                                    onClick={() => handleRemoveState(code)}
                                >
                                    <span>{code} &mdash; {getStateName(code)}</span>
                                    <span aria-hidden="true">&times;</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="visibility-card">
                    <div className="visibility-info">
                        <span className="visibility-title">Route Visibility</span>
                        <span className="field-hint">
                            {isPublic
                                ? 'Public — visible to all riders on Iter Viae.'
                                : 'Private — only visible to you in your personal garage.'}
                        </span>
                    </div>
                    <div className="visibility-toggle" role="group" aria-label="Route visibility">
                        <button
                            type="button"
                            className={`visibility-opt${isPublic ? ' active' : ''}`}
                            aria-pressed={isPublic}
                            onClick={() => setIsPublic(true)}
                        >
                            Public
                        </button>
                        <button
                            type="button"
                            className={`visibility-opt${!isPublic ? ' active' : ''}`}
                            aria-pressed={!isPublic}
                            onClick={() => setIsPublic(false)}
                        >
                            Private
                        </button>
                    </div>
                </div>

                <div className="field">
                    <span className="label">GPX Route File</span>
                    <label
                        htmlFor="gpxFile"
                        className={`file-dropzone${gpxFile ? ' has-file' : ''}`}
                    >
                        <input
                            className="file-input-hidden"
                            type="file"
                            id="gpxFile"
                            accept=".gpx,application/gpx+xml,text/xml"
                            onChange={handleFileChange}
                        />
                        <span className="file-dropzone-icon" aria-hidden="true">
                            <svg
                                width="22"
                                height="22"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="17 8 12 3 7 8" />
                                <line x1="12" y1="3" x2="12" y2="15" />
                            </svg>
                        </span>
                        <span className="file-dropzone-title">
                            {gpxFile ? gpxFile.name : 'Choose a .gpx file to upload'}
                        </span>
                        <span className="file-dropzone-sub">
                            {gpxFile
                                ? `${stops.length} ${stops.length === 1 ? 'point' : 'points'} extracted • Click to replace`
                                : 'Supports Kurviger, Rever, Gaia & Garmin .gpx exports'}
                        </span>
                    </label>

                    {generatingThumb && (
                        <div className="card thread-loading" style={{ padding: '1rem' }}>
                            <span className="pulse-dot" aria-hidden="true" />
                            <span>Rendering route map thumbnail...</span>
                        </div>
                    )}

                    {thumbnailUrl && !generatingThumb && (
                        <div className="thumb-preview">
                            <img
                                src={thumbnailUrl}
                                alt="Generated route map preview"
                            />
                            <span className="badge badge-accent thumb-preview-badge">
                                Map Thumbnail Ready{Number(distance) > 0 ? ` • ${distance} mi` : ''}
                            </span>
                        </div>
                    )}

                    {stops.length > 0 && (
                        <div className="gpx-preview">
                            <span className="stat-label">
                                Parsed Route Points ({stops.length})
                            </span>
                            <div className="gpx-preview-list">
                                {stops.map((stop, idx) => (
                                    <span
                                        key={`${stop.lat}-${stop.lng}-${idx}`}
                                        className={
                                            stop.kind === 'stop'
                                                ? 'badge badge-accent'
                                                : 'badge badge-muted'
                                        }
                                    >
                                        {stop.name}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="field">
                    <div className="field-header">
                        <label className="label" htmlFor="rideDistance">
                            Total Distance (miles)
                        </label>
                        {distanceSource && (
                            <span className="field-counter">
                                {distanceSource === 'track'
                                    ? 'Auto-calculated from GPX track'
                                    : 'Straight-line estimate — adjust if needed'}
                            </span>
                        )}
                    </div>
                    <input
                        className="input mono"
                        type="number"
                        id="rideDistance"
                        min="0"
                        step="0.1"
                        placeholder="e.g. 184.5 (auto-fills from GPX)"
                        value={distance}
                        onChange={(e) => {
                            setDistance(e.target.value)
                            setDistanceSource('')
                        }}
                    />
                </div>

                <div className="field">
                    <label className="label" htmlFor="rideBody">
                        Route Description
                    </label>
                    <textarea
                        className="input textarea"
                        id="rideBody"
                        placeholder="Road highlights, longest stretch without gas, coffee stops, or surface notes..."
                        onChange={e => setBody(e.target.value)}
                    ></textarea>
                </div>

                {isPublic && (
                    <aside className="callout">
                        <strong>Privacy tip:</strong> For public routes, start from a
                        public gas station or landmark&mdash;never your home address.
                        Switch to <strong>Private</strong> above if you want to save a
                        personal home-start route.
                    </aside>
                )}

                <div className="composer-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => { navigate(-1) }}
                    >
                        Cancel
                    </button>
                    {canCreateThread ? (
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={generatingThumb}
                            onClick={handleSave}
                        >
                            Save Ride
                        </button>
                    ) : ("")}
                </div>
            </section>
        </div>
    )
}
