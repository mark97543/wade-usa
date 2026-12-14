import { createRide } from "../services/Ridedb"
import { useNavigate } from "react-router-dom"
import { useState } from "react"
import { useAuth } from "../hooks/useAuth";
import { parseGpx } from "../services/parseGPX";

export default function CreateRideSlug() {
    const navigate = useNavigate()
    const [name, setName] = useState('')
    const { canCreateThread } = useAuth();
    const [error, setError] = useState('')
    const [gpxFile, setGpxFile] = useState(null)
    const [stops, setStops] = useState([])
    const [body, setBody] = useState('')

    const handleSave = async () => {
        setError('')
        try {
            await createRide(name, gpxFile, stops, body)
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

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return
        setError('')
        setGpxFile(file)
        try {
            const parsed = await parseGpx(file)
            setStops(parsed)
            console.log('Parsed Stops: ', parsed)
        } catch (err) {
            setError('Could not read that GPX file. Make sure it is a valid .gpx export.')
            setStops([])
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

                <aside className="callout">
                    <strong>Privacy tip:</strong> Start routes from a public gas
                    station or landmark&mdash;never your home address.
                </aside>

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
