/**
 * Rides directory (`/rides`).
 * Supports two browse modes via a URL-synced List / Map toggle (`?view=map`), both driven
 * by the same live search & filter bar (full-text search across title/body/stops, US state
 * location filter, mileage distance brackets, sort order, and Private/Public scope for
 * signed-in riders).
 *  - List mode: paginated 3-column route card grid (9 per page) backed by `getRides()`
 *  - Map mode: lazy-loaded interactive MapLibre explorer (`RidesMap`) backed by `getMapRides()`
 * Approved riders see the "Create Ride" CTA.
 */
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { getAllFilteredRides, getMapRides, getRides } from "../../services/Ridedb";
import {
    getRatingSummaries,
    matchesRatingFilter,
    RATING_FILTER_OPTIONS,
    sortByHighestRated,
} from "../../services/Aardb";
import { US_STATES } from "../../constants/usStates";
import { pb } from "../../lib/pb";
import StarRating from "../../components/StarRating";

// Lazy-load MapLibre so riders browsing List mode or the Forum only download map assets on demand
const RidesMap = lazy(() => import("../../components/RidesMap"));

const DISTANCE_OPTIONS = [
    { value: "", label: "Any Distance" },
    { value: "under-100", label: "Under 100 mi" },
    { value: "100-250", label: "100 – 250 mi" },
    { value: "250-500", label: "250 – 500 mi" },
    { value: "500-plus", label: "500+ mi" },
];

export default function Rides() {
    const navigate = useNavigate();
    const { canCreateThread, isAuthenticated } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();

    // Browse mode synced with `?view=map` so browser Back returns riders to the same view
    const viewMode = searchParams.get("view") === "map" ? "map" : "list";
    const setViewMode = (mode) => {
        if (mode === "map") {
            setSearchParams({ view: "map" }, { replace: true });
        } else {
            setSearchParams({}, { replace: true });
        }
    };

    // Search & filter state (shared by List and Map views)
    const [searchInput, setSearchInput] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [stateFilter, setStateFilter] = useState("");
    const [distanceFilter, setDistanceFilter] = useState("");
    const [ratingFilter, setRatingFilter] = useState("");
    const [visibilityFilter, setVisibilityFilter] = useState("public");
    const [sortBy, setSortBy] = useState("-created");
    const [ratingSummaries, setRatingSummaries] = useState(() => new Map());

    // Fetch lightweight AAR peer-rating summaries across all rides once on mount
    useEffect(() => {
        let cancelled = false;
        getRatingSummaries("ride").then((map) => {
            if (!cancelled) setRatingSummaries(map);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    // Debounce text input slightly so PocketBase isn't queried on every single keystroke
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
        }, 250);
        return () => clearTimeout(timer);
    }, [searchInput]);

    // If a signed-in user logs out, reset visibility back to public
    useEffect(() => {
        if (!isAuthenticated && visibilityFilter !== "public") {
            setVisibilityFilter("public");
        }
    }, [isAuthenticated, visibilityFilter]);

    const activeFilters = useMemo(
        () => ({
            search: debouncedSearch,
            state: stateFilter,
            distance: distanceFilter,
            visibility: isAuthenticated ? visibilityFilter : "public",
            sort: sortBy,
        }),
        [debouncedSearch, stateFilter, distanceFilter, visibilityFilter, isAuthenticated, sortBy],
    );

    const filterKey = JSON.stringify({
        search: activeFilters.search,
        state: activeFilters.state,
        distance: activeFilters.distance,
        visibility: activeFilters.visibility,
    });

    const hasActiveFilters = Boolean(
        searchInput.trim() ||
        stateFilter ||
        distanceFilter ||
        ratingFilter ||
        (isAuthenticated && visibilityFilter !== "public") ||
        sortBy !== "-created",
    );

    const handleClearFilters = () => {
        setSearchInput("");
        setDebouncedSearch("");
        setStateFilter("");
        setDistanceFilter("");
        setRatingFilter("");
        setVisibilityFilter("public");
        setSortBy("-created");
        setPage(1);
    };

    // Pagination + current page's rides (List mode)
    const [rides, setRides] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [listLoading, setListLoading] = useState(false);

    // Lightweight full ride list for the interactive Map mode (re-fetched when filters change)
    const [mapRides, setMapRides] = useState([]);
    const [loadedMapKey, setLoadedMapKey] = useState(null);
    const [mapLoading, setMapLoading] = useState(false);

    // Overall directory summary totals (unfiltered public rides)
    const [publicCount, setPublicCount] = useState(0);
    const [totalMiles, setTotalMiles] = useState(0);

    // Reset back to page 1 whenever any filter or sort changes
    useEffect(() => {
        setPage(1);
    }, [debouncedSearch, stateFilter, distanceFilter, ratingFilter, visibilityFilter, sortBy]);

    // Fetch filtered, paginated rides for List view
    useEffect(() => {
        let cancelled = false;

        async function loadRides() {
            setListLoading(true);
            if (ratingFilter || sortBy === "-rating") {
                const allMatching = await getAllFilteredRides(activeFilters);
                let filtered = allMatching.filter((r) =>
                    matchesRatingFilter(ratingSummaries.get(r.id), ratingFilter),
                );
                if (sortBy === "-rating") {
                    filtered = sortByHighestRated(filtered, ratingSummaries);
                }
                const perPage = 9;
                const pages = Math.max(1, Math.ceil(filtered.length / perPage));
                const safePage = Math.min(page, pages);
                const slice = filtered.slice((safePage - 1) * perPage, safePage * perPage);
                if (!cancelled) {
                    setRides(slice);
                    setTotalPages(pages);
                    setTotalItems(filtered.length);
                    setListLoading(false);
                }
                return;
            }

            const result = await getRides(page, 9, activeFilters);
            if (!cancelled) {
                setRides(result.items);
                setTotalPages(Math.max(1, result.totalPages));
                setTotalItems(result.totalItems);
                setListLoading(false);
            }
        }
        loadRides();

        return () => {
            cancelled = true;
        };
    }, [page, activeFilters, ratingFilter, sortBy, ratingSummaries]);

    const filteredMapRides = useMemo(
        () =>
            mapRides.filter((r) =>
                matchesRatingFilter(ratingSummaries.get(r.id), ratingFilter),
            ),
        [mapRides, ratingSummaries, ratingFilter],
    );

    // Fetch lightweight polylines for Map view whenever opened or filters change
    useEffect(() => {
        if (viewMode !== "map" || loadedMapKey === filterKey) return;
        let cancelled = false;

        async function loadMapRides() {
            setMapLoading(true);
            const items = await getMapRides(activeFilters);
            if (!cancelled) {
                setMapRides(items);
                setLoadedMapKey(filterKey);
                setMapLoading(false);
            }
        }
        loadMapRides();

        return () => {
            cancelled = true;
        };
    }, [viewMode, filterKey, loadedMapKey, activeFilters]);

    // Fetch overall public route count & total mapped miles for the top telemetry strip
    useEffect(() => {
        async function loadSummaryStats() {
            const rows = await pb.collection('rides').getFullList({
                filter: 'public = true',
                fields: 'distance',
            });
            setPublicCount(rows.length);
            const total = Math.round(
                rows.reduce((sum, r) => sum + (Number(r.distance) || 0), 0),
            );
            setTotalMiles(total);
        }
        loadSummaryStats();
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
                        {publicCount.toLocaleString()}{' '}
                        <span className="text-accent">
                            {publicCount === 1 ? 'Ride' : 'Rides'}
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

            {/* Full-text search & route filters (applies to both List and Map views) */}
            <section className="rides-filter-panel" aria-label="Search and filter routes">
                <div className="rides-search-wrap">
                    <svg
                        className="rides-search-icon"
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
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                        type="search"
                        className="input rides-search-input"
                        placeholder="Search title, description, or stops…"
                        aria-label="Search routes by title, description, or stops"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                    {searchInput && (
                        <button
                            type="button"
                            className="rides-search-clear"
                            onClick={() => setSearchInput("")}
                            aria-label="Clear search text"
                        >
                            &times;
                        </button>
                    )}
                </div>

                <div className="rides-filter-controls">
                    <select
                        className="input rides-filter-select"
                        aria-label="Filter by state"
                        value={stateFilter}
                        onChange={(e) => setStateFilter(e.target.value)}
                    >
                        <option value="">All States</option>
                        {US_STATES.map((st) => (
                            <option key={st.code} value={st.code}>
                                {st.code} &mdash; {st.name}
                            </option>
                        ))}
                    </select>

                    <select
                        className="input rides-filter-select"
                        aria-label="Filter by distance"
                        value={distanceFilter}
                        onChange={(e) => setDistanceFilter(e.target.value)}
                    >
                        {DISTANCE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>

                    <select
                        className="input rides-filter-select"
                        aria-label="Filter by star rating"
                        value={ratingFilter}
                        onChange={(e) => setRatingFilter(e.target.value)}
                    >
                        {RATING_FILTER_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>

                    {isAuthenticated && (
                        <select
                            className="input rides-filter-select"
                            aria-label="Filter by visibility"
                            value={visibilityFilter}
                            onChange={(e) => setVisibilityFilter(e.target.value)}
                        >
                            <option value="public">Public Rides</option>
                            <option value="private">My Private Rides</option>
                            <option value="all">Public + My Private</option>
                        </select>
                    )}

                    {viewMode === "list" && (
                        <select
                            className="input rides-filter-select"
                            aria-label="Sort routes"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                        >
                            <option value="-created">Newest First</option>
                            <option value="-rating">Highest Rated</option>
                            <option value="distance">Shortest First</option>
                            <option value="-distance">Longest First</option>
                        </select>
                    )}

                    {hasActiveFilters && (
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm rides-filter-reset"
                            onClick={handleClearFilters}
                        >
                            Clear Filters
                        </button>
                    )}
                </div>
            </section>

            {/* Browse view switcher: List grid vs Interactive Map */}
            <div className="rides-view-bar">
                <div className="rides-view-label">
                    <span className="section-label" style={{ margin: 0 }}>
                        {viewMode === "map" ? "Interactive Map Explorer" : "Route Cards"}
                    </span>
                    <span className="rides-view-sub">
                        {viewMode === "map"
                            ? mapLoading
                                ? "Updating map…"
                                : `${filteredMapRides.length} ${filteredMapRides.length === 1 ? "route" : "routes"} matching • click any amber line`
                            : listLoading
                                ? "Searching routes…"
                                : `${totalItems} ${totalItems === 1 ? "route" : "routes"} • Page ${page} of ${totalPages}`}
                    </span>
                </div>

                <div
                    className="rides-view-toggle"
                    role="tablist"
                    aria-label="Browse rides view mode"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={viewMode === "list"}
                        className={`rides-view-btn${viewMode === "list" ? " active" : ""}`}
                        onClick={() => setViewMode("list")}
                    >
                        <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <rect x="3" y="3" width="7" height="7" rx="1" />
                            <rect x="14" y="3" width="7" height="7" rx="1" />
                            <rect x="3" y="14" width="7" height="7" rx="1" />
                            <rect x="14" y="14" width="7" height="7" rx="1" />
                        </svg>
                        List
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={viewMode === "map"}
                        className={`rides-view-btn${viewMode === "map" ? " active" : ""}`}
                        onClick={() => setViewMode("map")}
                    >
                        <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                            <line x1="9" y1="3" x2="9" y2="18" />
                            <line x1="15" y1="6" x2="15" y2="21" />
                        </svg>
                        Map
                    </button>
                </div>
            </div>

            {viewMode === "map" ? (
                <Suspense
                    fallback={
                        <div className="rides-map-fallback">
                            <span className="spinner" aria-hidden="true" />
                            <span>Loading interactive map&hellip;</span>
                        </div>
                    }
                >
                    <RidesMap
                        rides={filteredMapRides}
                        loading={mapLoading}
                        ratingSummaries={ratingSummaries}
                    />
                </Suspense>
            ) : (
                <>
                    {/* Route cards grid (or empty state) */}
                    {rides.length === 0 && !listLoading ? (
                        <aside className="callout rides-empty-state">
                            <span>
                                {hasActiveFilters
                                    ? "No rides match your current search or filters."
                                    : "No rides logged yet—be the first rider to share a route."}
                            </span>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={handleClearFilters}
                                >
                                    Clear Filters
                                </button>
                            )}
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

                                    {/* Title, clamped route notes, peer rating, and state pills */}
                                    <div className="ride-card-body">
                                        <h2 className="ride-card-title">{ride.name}</h2>

                                        <div className="card-rating-row">
                                            <StarRating
                                                value={ratingSummaries.get(ride.id)?.avgRating || 0}
                                                count={ratingSummaries.get(ride.id)?.reviewCount}
                                                size={13}
                                                emptyLabel="No AARs yet"
                                            />
                                        </div>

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
                </>
            )}
        </div>
    )
}
