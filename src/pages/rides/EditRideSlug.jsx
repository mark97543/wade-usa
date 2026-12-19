/**
 * Edit Ride page (`/edit-ride-slug/:rideSlug`).
 * Loads an existing PocketBase `rides` record, verifies ownership (`user.id === ride.user`),
 * pre-fills all fields, allows optional GPX replacement (re-parsing stops/distance and
 * re-rendering the map thumbnail), and saves updates via `updateRide()`.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { deleteRide, getRideById, updateRide } from '../../services/Ridedb'
import { parseGpx } from '../../services/parseGPX'
import { generateRouteThumbnail } from '../../services/generateRouteThumbnail'
import { US_STATES, getStateName } from '../../constants/usStates'
import { useAuth } from '../../hooks/useAuth'
import { pb } from '../../lib/pb'

export default function EditRideSlug() {
    const { rideSlug: id } = useParams()
    const navigate = useNavigate()
    const { user, canCreateThread } = useAuth()

    const [ride, setRide] = useState(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [confirmDelete, setConfirmDelete] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [error, setError] = useState('')

    // Editable form state
    const [name, setName] = useState('')
    const [body, setBody] = useState('')
    const [states, setStates] = useState([])
    const [isPublic, setIsPublic] = useState(true)

    // Existing vs. replacement GPX state
    const [gpxFile, setGpxFile] = useState(null)
    const [stops, setStops] = useState([])
    const [distance, setDistance] = useState('')
    const [distanceSource, setDistanceSource] = useState('')
    const [polyline, setPolyline] = useState('')
    const [thumbnail, setThumbnail] = useState(null)
    const [thumbnailUrl, setThumbnailUrl] = useState('')
    const [generatingThumb, setGeneratingThumb] = useState(false)

    // Fetch existing ride and populate form fields on mount / ID change
    useEffect(() => {
        let active = true
        async function loadRide() {
            setLoading(true)
            setError('')
            try {
                const data = await getRideById(id)
                if (!active) return
                setRide(data)
                setName(data.name || '')
                setBody(data.body || '')
                setStates(Array.isArray(data.states) ? data.states : [])
                setIsPublic(data.public !== false)
                setStops(Array.isArray(data.stops) ? data.stops : [])
                setDistance(data.distance ? String(data.distance) : '')
                setPolyline(data.polyline || '')
                if (data.thumbnail) {
                    setThumbnailUrl(pb.files.getURL(data, data.thumbnail))
                }
            } catch (err) {
                if (active) {
                    setError(err?.message || 'Could not load that ride.')
                }
            } finally {
                if (active) setLoading(false)
            }
        }
        loadRide()
        return () => {
            active = false
        }
    }, [id])

    // Swap preview URL to the newly generated blob thumbnail when a replacement GPX is chosen
    useEffect(() => {
        if (!thumbnail) return
        const url = URL.createObjectURL(thumbnail)
        setThumbnailUrl(url)
        return () => URL.revokeObjectURL(url)
    }, [thumbnail])

    const handleAddState = (e) => {
        const code = e.target.value
        if (!code) return
        setStates((prev) => (prev.includes(code) ? prev : [...prev, code]))
        e.target.value = ''
    }

    const handleRemoveState = (code) => {
        setStates((prev) => prev.filter((st) => st !== code))
    }

    // Optional replacement GPX: re-parse stops/distance and re-render map thumbnail
    const handleFileChange = async (e) => {
        const file = e.target.files?.[0]
        if (!file) return
        setError('')
        setGpxFile(file)
        setThumbnail(null)
        try {
            const {
                stops: parsedStops,
                track,
                distance: calcMiles,
                polyline: encodedLine,
            } = await parseGpx(file)
            setStops(parsedStops)
            setPolyline(encodedLine)
            if (calcMiles > 0) {
                setDistance(String(calcMiles))
                setDistanceSource(track.length >= 2 ? 'track' : 'waypoints')
            } else {
                setDistanceSource('')
            }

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
        } finally {
            setGeneratingThumb(false)
        }
    }

    const handleSave = async () => {
        setError('')
        setSaving(true)
        try {
            await updateRide(id, {
                name,
                body,
                states,
                isPublic,
                gpxFile,
                stops,
                thumbnail,
                distance,
                polyline,
            })
            navigate(`/rides/${id}`, { replace: true })
        } catch (err) {
            const nameErr = err?.response?.data?.name
            if (nameErr?.code === 'validation_not_unique') {
                setError('You already have a ride with that name—try a different one!')
            } else {
                setError(nameErr?.message || err?.message || 'Could not update ride.')
            }
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async () => {
        setError('')
        setDeleting(true)
        try {
            await deleteRide(id)
            navigate('/rides', { replace: true })
        } catch (err) {
            setError(err?.message || 'Could not delete ride.')
            setConfirmDelete(false)
        } finally {
            setDeleting(false)
        }
    }

    if (loading) {
        return (
            <div className="composer-shell">
                <div className="card thread-loading">
                    <span className="pulse-dot" aria-hidden="true" />
                    <span>Loading ride...</span>
                </div>
            </div>
        )
    }

    // Owner-only UI guard (PocketBase Update API rules enforce this on the server too)
    if (!ride || !canCreateThread || user?.id !== ride.user) {
        return (
            <section className="hero-panel auth-panel">
                <div className="auth-inner">
                    <span className="eyebrow">● Access Restricted</span>
                    <h1 className="display-title" style={{ fontSize: '2.25rem', margin: 0 }}>
                        Cannot Edit Ride
                    </h1>
                    <p className="text-muted" style={{ margin: 0 }}>
                        {error || 'Only the rider who created this route can edit it.'}
                    </p>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate(`/rides/${id}`)}
                    >
                        Back to Ride
                    </button>
                </div>
            </section>
        )
    }

    return (
        <div className="stack composer-shell">
            <section className="hero-panel">
                <div className="forum-hero-inner">
                    <div className="hero-content">
                        <span className="eyebrow">● Edit Route // Iter Viae</span>
                        <h1 className="display-title hero-title">
                            Edit <span className="text-accent">{ride.name}</span>
                        </h1>
                        <p className="hero-lead" style={{ marginBottom: 0 }}>
                            Update your route details, states, visibility, or upload a
                            replacement GPX file.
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
                        value={name}
                        placeholder="e.g. Teton Pass Loop via Swan Valley"
                        onChange={(e) => {
                            setName(e.target.value)
                            setError('')
                        }}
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
                                    <span>
                                        {code} &mdash; {getStateName(code)}
                                    </span>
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
                    <span className="label">GPX Route File (Optional Replacement)</span>
                    <label
                        htmlFor="gpxFile"
                        className={`file-dropzone${gpxFile || ride.gpx_file ? ' has-file' : ''}`}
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
                            {gpxFile
                                ? gpxFile.name
                                : ride.gpx_file
                                  ? `Current GPX attached • Click to replace`
                                  : 'Choose a .gpx file to upload'}
                        </span>
                        <span className="file-dropzone-sub">
                            {gpxFile
                                ? `New GPX ready (${stops.length} points) • Will replace existing file on save`
                                : 'Leave untouched to keep your existing GPX & map thumbnail'}
                        </span>
                    </label>

                    {generatingThumb && (
                        <div className="card thread-loading" style={{ padding: '1rem' }}>
                            <span className="pulse-dot" aria-hidden="true" />
                            <span>Rendering updated route map thumbnail...</span>
                        </div>
                    )}

                    {thumbnailUrl && !generatingThumb && (
                        <div className="thumb-preview">
                            <img src={thumbnailUrl} alt="Route map preview" />
                            <span className="badge badge-accent thumb-preview-badge">
                                {gpxFile ? 'Updated Map Thumbnail' : 'Current Map Thumbnail'}
                                {Number(distance) > 0 ? ` • ${distance} mi` : ''}
                            </span>
                        </div>
                    )}

                    {stops.length > 0 && (
                        <div className="gpx-preview">
                            <span className="stat-label">
                                Route Points ({stops.length})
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

                {Number(distance) > 0 && (
                    <div className="stat-block">
                        <span className="stat-label">
                            Calculated Distance
                            {distanceSource
                                ? ` (${distanceSource === 'track' ? 'GPX Track' : 'Waypoints Estimate'})`
                                : ''}
                        </span>
                        <span className="stat-value">
                            {distance} <span className="text-accent">MI</span>
                        </span>
                    </div>
                )}

                <div className="field">
                    <div className="field-header">
                        <label className="label" htmlFor="rideBody">
                            Route Description
                        </label>
                        <span className="field-counter">
                            Markdown supported (**bold**, - bullets)
                        </span>
                    </div>
                    <textarea
                        className="input textarea"
                        id="rideBody"
                        value={body}
                        placeholder="Road highlights, longest stretch without gas, coffee stops, or surface notes..."
                        onChange={(e) => setBody(e.target.value)}
                    ></textarea>
                </div>

                {isPublic && (
                    <aside className="callout">
                        <strong>Privacy tip:</strong> For public routes, start from a
                        public gas station or landmark&mdash;never your home address.
                        Switch to <strong>Private</strong> above if this is a personal
                        home-start route.
                    </aside>
                )}

                <div className="composer-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate(`/rides/${id}`)}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={saving || deleting || generatingThumb}
                        onClick={handleSave}
                    >
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </section>

            {/* Danger Zone: separated from Save to prevent accidental taps */}
            <section className="danger-zone" aria-label="Delete ride">
                <div className="danger-zone-info">
                    <h2 className="danger-zone-title">Delete Ride</h2>
                    <span className="field-hint">
                        Permanently removes this ride, its GPX file, and its map thumbnail.
                    </span>
                </div>

                {confirmDelete ? (
                    <div className="row">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={deleting}
                            onClick={() => setConfirmDelete(false)}
                        >
                            Keep Ride
                        </button>
                        <button
                            type="button"
                            className="btn btn-danger"
                            disabled={deleting}
                            onClick={handleDelete}
                        >
                            {deleting ? 'Deleting...' : 'Confirm Delete'}
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        className="btn btn-danger"
                        disabled={saving}
                        onClick={() => setConfirmDelete(true)}
                    >
                        Delete Ride
                    </button>
                )}
            </section>
        </div>
    )
}
