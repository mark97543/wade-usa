/**
 * Individual ride detail page (`/rides/:rideSlug`).
 * Loads a single PocketBase `rides` record via `getRideById()` (with expanded `user`),
 * displays the road-atlas thumbnail, mileage/state telemetry, route notes, a mobile-ready
 * stops table with live Google Maps turn-by-turn links, GPX download, and owner-only Edit CTA.
 */
import { getRideById } from '../../services/Ridedb'
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { pb } from '../../lib/pb';
import { useAuth } from "../../hooks/useAuth";
import { useNavigate } from 'react-router-dom';


export default function RideSlug() {
    const [ride, setRide] = useState(null);
    const { rideSlug: id } = useParams();
    const { user, canCreateThread } = useAuth();
    const navigate = useNavigate();

    // Load ride record + expanded author profile whenever the URL record ID changes
    useEffect(() => {
        const fetchRide = async () => {
            const rideData = await getRideById(id);
            setRide(rideData);
        };
        fetchRide();
    }, [id]);

    if (!ride) {
        return (
            <div className="ride-detail-shell">
                <div className="card thread-loading">
                    <span className="pulse-dot" aria-hidden="true" />
                    <span>Loading ride...</span>
                </div>
            </div>
        )
    }

    console.log(ride)

    return (
        <div className="stack ride-detail-shell">
            {/* Top navigation & primary route actions */}
            <div className="thread-topbar">
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => window.history.back()}
                >
                    &larr; Back to Rides
                </button>

                <div className="row">
                    {canCreateThread && user?.id === ride.user && (
                        <button type="button" className="btn btn-secondary" onClick={() => navigate(`/edit-ride-slug/${id}`)}>
                            Edit Ride
                        </button>
                    )}
                    {ride.gpx_file && (
                        <a
                            href={pb.files.getURL(ride, ride.gpx_file, { download: true })}
                            className="btn btn-primary"
                        >
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="7 10 12 15 17 10" />
                                <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                            <span>Download GPX</span>
                        </a>
                    )}
                </div>
            </div>

            {/* Road-atlas map banner + ride title & metadata */}
            <article className="ride-detail-hero">
                <div className="ride-detail-media">
                    {ride.thumbnail ? (
                        <img
                            src={pb.files.getURL(ride, ride.thumbnail)}
                            alt={`${ride.name} route map`}
                        />
                    ) : (
                        <div className="ride-card-placeholder" aria-hidden="true">
                            <svg
                                width="32"
                                height="32"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                                <line x1="9" y1="3" x2="9" y2="18" />
                                <line x1="15" y1="6" x2="15" y2="21" />
                            </svg>
                            <span>No Map Preview Available</span>
                        </div>
                    )}

                    <div className="ride-card-overlays">
                        {ride.public === false && (
                            <span className="ride-pill-dark ride-pill-private">
                                Private Route
                            </span>
                        )}
                        {ride.gpx_file && (
                            <span className="ride-pill-dark ride-pill-accent">
                                GPX Attached
                            </span>
                        )}
                    </div>

                    {Number(ride.distance) > 0 && (
                        <span className="ride-pill-dark ride-card-distance">
                            {ride.distance} MI
                        </span>
                    )}
                </div>

                <div className="ride-detail-header">
                    <span className="eyebrow">● Route Brief // Iter Viae</span>
                    <h1 className="thread-title">{ride.name}</h1>

                    <div className="thread-meta">
                        <span className="thread-author">
                            @{ride.expand?.user?.username || 'Rider'}
                        </span>
                        {ride.created && (
                            <>
                                <span>&bull;</span>
                                <span>
                                    Posted{' '}
                                    {new Date(ride.created).toLocaleString(undefined, {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                        hour: 'numeric',
                                        minute: '2-digit',
                                    })}
                                </span>
                            </>
                        )}
                        {ride.updated && ride.updated !== ride.created && (
                            <>
                                <span>&bull;</span>
                                <span>
                                    Updated{' '}
                                    {new Date(ride.updated).toLocaleDateString(undefined, {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                    })}
                                </span>
                            </>
                        )}
                    </div>
                </div>
            </article>

            {/* Cockpit telemetry strip */}
            <section className="grid-3" aria-label="Ride metrics">
                <div className="stat-block">
                    <span className="stat-label">Total Distance</span>
                    <span className="stat-value">
                        {ride.distance || 0} <span className="text-accent">MI</span>
                    </span>
                </div>

                <div className="stat-block">
                    <span className="stat-label">States</span>
                    <div className="row" style={{ marginTop: '0.25rem', gap: '0.35rem' }}>
                        {ride.states?.length > 0 ? (
                            ride.states.map((st) => (
                                <span key={st} className="badge badge-accent">
                                    {st}
                                </span>
                            ))
                        ) : (
                            <span className="stat-value">&mdash;</span>
                        )}
                    </div>
                </div>

                <div className="stat-block">
                    <span className="stat-label">Route Points</span>
                    <span className="stat-value">
                        {ride.stops?.length || 0}{' '}
                        <span className="text-accent">
                            {ride.stops?.length === 1 ? 'Point' : 'Points'}
                        </span>
                    </span>
                </div>
            </section>

            {/* Route notes / description */}
            {ride.body && (
                <section className="card stack-sm">
                    <h2 className="card-title">Route Description</h2>
                    <p className="thread-body" style={{ borderTop: 0, paddingTop: 0 }}>
                        {ride.body}
                    </p>
                </section>
            )}

            {/* Stops & waypoints table with 1-tap Google Maps navigation */}
            {ride.stops?.length > 0 && (
                <section className="card stack-sm">
                    <div className="card-header" style={{ marginBottom: 0 }}>
                        <h2 className="card-title">Stops &amp; Waypoints</h2>
                        <span className="badge badge-info">
                            Tap Coordinates to Navigate
                        </span>
                    </div>

                    <div className="table-wrap">
                        <table className="ride-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Stop</th>
                                    <th>Type</th>
                                    <th>Coordinates (Navigate)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ride.stops.map((stop, idx) => (
                                    <tr key={`${stop.lat}-${stop.lng}-${idx}`}>
                                        <td className="ride-table-index">
                                            {String(idx + 1).padStart(2, '0')}
                                        </td>
                                        <td className="ride-table-stop">{stop.name}</td>
                                        <td>
                                            <span
                                                className={
                                                    stop.kind === 'stop'
                                                        ? 'badge badge-accent'
                                                        : 'badge badge-muted'
                                                }
                                            >
                                                {stop.kind}
                                            </span>
                                        </td>
                                        <td>
                                            <a
                                                className="ride-nav-link"
                                                href={`https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lng}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                <span>
                                                    {stop.lat}, {stop.lng}
                                                </span>
                                                <span aria-hidden="true">&#8599;</span>
                                            </a>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </div>
    );
}
