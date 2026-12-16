/**
 * Rides directory (`/rides`).
 * Displays a paginated 3-column route card grid (9 per page) backed by PocketBase's
 * `rides` collection via `getRides()`, showing map thumbnails, mileage, states,
 * and rider handles. Approved riders see the "Create Ride" CTA.
 */
import { useAuth } from "../../hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { getRides } from "../../services/Ridedb";
import { pb } from "../../lib/pb";

export default function Rides() {
    const navigate = useNavigate();
    const { canCreateThread } = useAuth();

    // Pagination + current page's rides
    const [rides, setRides] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);

    // Re-fetch rides from PocketBase automatically whenever `page` changes
    useEffect(() => {
        async function loadRides() {
            const result = await getRides(page, 9);
            setRides(result.items);
            setTotalPages(result.totalPages);
            setTotalItems(result.totalItems);
        }
        loadRides();
    }, [page]);

    // Total planned miles 
    const [totalMiles, setTotalMiles] = useState(0);

    useEffect(() => {
        async function loadTotalMiles() {
            const rows = await pb.collection('rides').getFullList({
                filter: 'public = true',
                fields: 'distance',
            });
            const total = Math.round(
                rows.reduce((sum, r) => sum + (Number(r.distance) || 0), 0),
            );
            setTotalMiles(total);
        }
        loadTotalMiles();
    }, []);

    return (
        <div className="stack">
            {/* Hero header with Create Ride CTA */}
            <section className="hero-panel">
                <div className="forum-hero-inner">
                    <div className="hero-content">
                        <span className="eyebrow">● Route Directory // Iter Viae</span>
                        <h1 className="display-title hero-title">
                            Open Road <span className="text-accent">Rides.</span>
                        </h1>
                        <p className="hero-lead" style={{ marginBottom: 0 }}>
                            Rider-shared GPX routes, road-atlas previews, and multi-state
                            runs built for two wheels.
                        </p>
                    </div>

                    {canCreateThread && (
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => navigate('/create-ride-slug')}
                        >
                            Create Ride
                        </button>
                    )}
                </div>
            </section>

            {/* Telemetry summary strip (total public routes & combined miles) */}
            <section className="grid-2" aria-label="Rides summary">
                <div className="stat-block">
                    <span className="stat-label">Public Routes</span>
                    <span className="stat-value">
                        {totalItems.toLocaleString()}{' '}
                        <span className="text-accent">
                            {totalItems === 1 ? 'Ride' : 'Rides'}
                        </span>
                    </span>
                </div>
                <div className="stat-block">
                    <span className="stat-label">Total Mapped Distance</span>
                    <span className="stat-value">
                        {totalMiles.toLocaleString()}{' '}
                        <span className="text-accent">
                            {totalMiles === 1 ? 'Mile' : 'Miles'}
                        </span>
                    </span>
                </div>
            </section>

            {/* Route cards grid (or empty state) */}
            {rides.length === 0 ? (
                <aside className="callout">
                    No rides logged yet&mdash;be the first rider to share a route.
                </aside>
            ) : (
                <section className="rides-grid" aria-label="Shared motorcycle rides">
                    {rides.map((ride) => (
                        <article key={ride.id} className="ride-card">
                            {/* 16:9 road-atlas thumbnail with frosted status & mileage overlays */}
                            <div className="ride-card-media" style={{ cursor: 'pointer' }} onClick={() => navigate(`/rides/${ride.id}`)}>
                                {ride.thumbnail ? (
                                    <img
                                        src={pb.files.getURL(ride, ride.thumbnail)}
                                        alt={ride.name}
                                        loading="lazy"
                                    />
                                ) : (
                                    <div className="ride-card-placeholder" aria-hidden="true">
                                        <svg
                                            width="26"
                                            height="26"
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
                                        <span>No Map Preview</span>
                                    </div>
                                )}

                                <div className="ride-card-overlays">
                                    {ride.public === false && (
                                        <span className="ride-pill-dark ride-pill-private">
                                            Private
                                        </span>
                                    )}
                                    {ride.gpx_file && (
                                        <span className="ride-pill-dark ride-pill-accent">
                                            GPX
                                        </span>
                                    )}
                                </div>

                                {Number(ride.distance) > 0 && (
                                    <span className="ride-pill-dark ride-card-distance">
                                        {ride.distance} MI
                                    </span>
                                )}
                            </div>

                            {/* Title, clamped route notes, and state pills */}
                            <div className="ride-card-body">
                                <h2 className="ride-card-title">{ride.name}</h2>

                                {ride.body && (
                                    <p className="ride-card-excerpt">{ride.body}</p>
                                )}

                                {ride.states?.length > 0 && (
                                    <div className="ride-card-states">
                                        {ride.states.map((st) => (
                                            <span key={st} className="badge badge-muted">
                                                {st}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Rider handle and posted date */}
                            <footer className="ride-card-footer">
                                <span className="ride-card-rider">
                                    @{ride.expand?.user?.username || 'Rider'}
                                </span>
                                {ride.created && (
                                    <span>
                                        {new Date(ride.created).toLocaleDateString(undefined, {
                                            month: 'short',
                                            day: 'numeric',
                                            year: 'numeric',
                                        })}
                                    </span>
                                )}
                            </footer>
                        </article>
                    ))}
                </section>
            )}

            {/* Pagination bar (only shown when results span multiple pages) */}
            {totalPages > 1 && (
                <nav className="pagination" aria-label="Rides pagination">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                    >
                        &larr; Previous
                    </button>
                    <span className="pagination-info">
                        Page <span className="pagination-current">{page}</span> of{' '}
                        {totalPages}
                    </span>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                    >
                        Next &rarr;
                    </button>
                </nav>
            )}
        </div>
    )
}
