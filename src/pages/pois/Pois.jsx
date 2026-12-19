/**
 * Motorcycle POIs directory (`/pois`).
 * Mirrors `/rides` with a URL-synced List / Map toggle (`?view=map`) and a live search &
 * filter bar (full-text search across name/notes/website, category filter across all 8
 * rider POI categories, US state filter, and sort order).
 */
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { getAllFilteredPois, getMapPois, getPois } from '../../services/Poidb'
import {
  getRatingSummaries,
  matchesRatingFilter,
  RATING_FILTER_OPTIONS,
  sortByHighestRated,
} from '../../services/Aardb'
import { POI_CATEGORIES, getPoiCategoryMeta } from '../../constants/poiCategories'
import { US_STATES } from '../../constants/usStates'
import { pb } from '../../lib/pb'
import StarRating from '../../components/StarRating'

const PoisMap = lazy(() => import('../../components/PoisMap'))

export default function Pois() {
  const navigate = useNavigate()
  const { canCreateThread } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const viewMode = searchParams.get('view') === 'map' ? 'map' : 'list'
  const setViewMode = (mode) => {
    if (mode === 'map') {
      setSearchParams({ view: 'map' }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  // Search & filter state (shared by List and Map views)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [stateFilter, setStateFilter] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [sortBy, setSortBy] = useState('-created')
  const [ratingSummaries, setRatingSummaries] = useState(() => new Map())

  useEffect(() => {
    let cancelled = false
    getRatingSummaries('poi').then((map) => {
      if (!cancelled) setRatingSummaries(map)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
    }, 250)
    return () => clearTimeout(timer)
  }, [searchInput])

  const activeFilters = useMemo(
    () => ({
      search: debouncedSearch,
      category: categoryFilter,
      state: stateFilter,
      sort: sortBy,
    }),
    [debouncedSearch, categoryFilter, stateFilter, sortBy],
  )

  const filterKey = JSON.stringify({
    search: activeFilters.search,
    category: activeFilters.category,
    state: activeFilters.state,
  })

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      categoryFilter ||
      stateFilter ||
      ratingFilter ||
      sortBy !== '-created',
  )

  const handleClearFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setCategoryFilter('')
    setStateFilter('')
    setRatingFilter('')
    setSortBy('-created')
    setPage(1)
  }

  // List pagination state
  const [pois, setPois] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [listLoading, setListLoading] = useState(false)

  // Map data state
  const [mapPois, setMapPois] = useState([])
  const [loadedMapKey, setLoadedMapKey] = useState(null)
  const [mapLoading, setMapLoading] = useState(false)

  // Unfiltered directory telemetry stats
  const [totalPoiCount, setTotalPoiCount] = useState(0)
  const [statesCovered, setStatesCovered] = useState(0)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, categoryFilter, stateFilter, ratingFilter, sortBy])

  useEffect(() => {
    let cancelled = false
    async function loadPois() {
      setListLoading(true)
      if (ratingFilter || sortBy === '-rating') {
        const allMatching = await getAllFilteredPois(activeFilters)
        let filtered = allMatching.filter((p) =>
          matchesRatingFilter(ratingSummaries.get(p.id), ratingFilter),
        )
        if (sortBy === '-rating') {
          filtered = sortByHighestRated(filtered, ratingSummaries)
        }
        const perPage = 9
        const pages = Math.max(1, Math.ceil(filtered.length / perPage))
        const safePage = Math.min(page, pages)
        const slice = filtered.slice((safePage - 1) * perPage, safePage * perPage)
        if (!cancelled) {
          setPois(slice)
          setTotalPages(pages)
          setTotalItems(filtered.length)
          setListLoading(false)
        }
        return
      }

      const result = await getPois(page, 9, activeFilters)
      if (!cancelled) {
        setPois(result.items)
        setTotalPages(Math.max(1, result.totalPages))
        setTotalItems(result.totalItems)
        setListLoading(false)
      }
    }
    loadPois()
    return () => {
      cancelled = true
    }
  }, [page, activeFilters, ratingFilter, sortBy, ratingSummaries])

  const filteredMapPois = useMemo(
    () =>
      mapPois.filter((p) =>
        matchesRatingFilter(ratingSummaries.get(p.id), ratingFilter),
      ),
    [mapPois, ratingSummaries, ratingFilter],
  )

  useEffect(() => {
    if (viewMode !== 'map' || loadedMapKey === filterKey) return
    let cancelled = false
    async function loadMapPois() {
      setMapLoading(true)
      const items = await getMapPois(activeFilters)
      if (!cancelled) {
        setMapPois(items)
        setLoadedMapKey(filterKey)
        setMapLoading(false)
      }
    }
    loadMapPois()
    return () => {
      cancelled = true
    }
  }, [viewMode, filterKey, loadedMapKey, activeFilters])

  useEffect(() => {
    async function loadSummary() {
      try {
        const rows = await pb.collection('pois').getFullList({
          fields: 'state',
        })
        setTotalPoiCount(rows.length)
        const uniqueStates = new Set(
          rows.map((r) => r.state).filter((st) => typeof st === 'string' && st),
        )
        setStatesCovered(uniqueStates.size)
      } catch (err) {
        console.error('Error loading POI summary:', err)
      }
    }
    loadSummary()
  }, [])

  return (
    <div className="stack">
      {/* Hero header */}
      <section className="hero-panel">
        <div className="forum-hero-inner">
          <div className="hero-content">
            <span className="eyebrow">● Rider Intel // Iter Viae</span>
            <h1 className="display-title hero-title">
              Roadside <span className="text-accent">POIs.</span>
            </h1>
            <p className="hero-lead" style={{ marginBottom: 0 }}>
              Rider-vetted fuel stops, diners, scenic pullouts, moto lodging,
              indie shops, and road hazards across the open road.
            </p>
          </div>

          {canCreateThread && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/create-poi')}
            >
              Add POI
            </button>
          )}
        </div>
      </section>

      {/* Telemetry summary strip */}
      <section className="grid-2" aria-label="POIs summary">
        <div className="stat-block">
          <span className="stat-label">Mapped Locations</span>
          <span className="stat-value">
            {totalPoiCount.toLocaleString()}{' '}
            <span className="text-accent">
              {totalPoiCount === 1 ? 'POI' : 'POIs'}
            </span>
          </span>
        </div>
        <div className="stat-block">
          <span className="stat-label">States Covered</span>
          <span className="stat-value">
            {statesCovered.toLocaleString()}{' '}
            <span className="text-accent">
              {statesCovered === 1 ? 'State' : 'States'}
            </span>
          </span>
        </div>
      </section>

      {/* Search & Filter Panel */}
      <section className="rides-filter-panel" aria-label="Search and filter POIs">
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
            placeholder="Search place name, road notes, or website…"
            aria-label="Search POIs by name, notes, or website"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              className="rides-search-clear"
              onClick={() => setSearchInput('')}
              aria-label="Clear search text"
            >
              &times;
            </button>
          )}
        </div>

        <div className="rides-filter-controls">
          <select
            className="input rides-filter-select"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {POI_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>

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

          {viewMode === 'list' && (
            <select
              className="input rides-filter-select"
              aria-label="Sort POIs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="-created">Newest First</option>
              <option value="-rating">Highest Rated</option>
              <option value="name">Name A &rarr; Z</option>
              <option value="-name">Name Z &rarr; A</option>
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
            {viewMode === 'map' ? 'Interactive POI Map' : 'POI Cards'}
          </span>
          <span className="rides-view-sub">
            {viewMode === 'map'
              ? mapLoading
                ? 'Updating map…'
                : `${filteredMapPois.length} ${filteredMapPois.length === 1 ? 'location' : 'locations'} matching • click any pin`
              : listLoading
                ? 'Searching POIs…'
                : `${totalItems} ${totalItems === 1 ? 'location' : 'locations'} • Page ${page} of ${totalPages}`}
          </span>
        </div>

        <div
          className="rides-view-toggle"
          role="tablist"
          aria-label="Browse POIs view mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            className={`rides-view-btn${viewMode === 'list' ? ' active' : ''}`}
            onClick={() => setViewMode('list')}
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
            aria-selected={viewMode === 'map'}
            className={`rides-view-btn${viewMode === 'map' ? ' active' : ''}`}
            onClick={() => setViewMode('map')}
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
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            Map
          </button>
        </div>
      </div>

      {viewMode === 'map' ? (
        <Suspense
          fallback={
            <div className="rides-map-fallback">
              <span className="spinner" aria-hidden="true" />
              <span>Loading POI map&hellip;</span>
            </div>
          }
        >
          <PoisMap
            pois={filteredMapPois}
            loading={mapLoading}
            ratingSummaries={ratingSummaries}
          />
        </Suspense>
      ) : (
        <>
          {pois.length === 0 && !listLoading ? (
            <aside className="callout rides-empty-state">
              <span>
                {hasActiveFilters
                  ? 'No POIs match your current search or filters.'
                  : 'No POIs logged yet—be the first rider to drop a pin.'}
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
            <section className="rides-grid" aria-label="Motorcycle POIs">
              {pois.map((poi) => {
                const catMeta = getPoiCategoryMeta(poi.category)
                return (
                  <article key={poi.id} className="ride-card">
                    <div
                      className="ride-card-media"
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/pois/${poi.id}`)}
                    >
                      {poi.photo ? (
                        <img
                          src={pb.files.getURL(poi, poi.photo)}
                          alt={poi.name}
                          loading="lazy"
                        />
                      ) : (
                        <div
                          className="poi-card-placeholder"
                          style={{ '--poi-color': catMeta.color }}
                          aria-hidden="true"
                        >
                          <svg
                            width="26"
                            height="26"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          <span className="poi-placeholder-tag">
                            {catMeta.label}
                          </span>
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

                      {poi.state && (
                        <span className="ride-pill-dark ride-card-distance">
                          {poi.state}
                        </span>
                      )}
                    </div>

                    <div
                      className="ride-card-body"
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/pois/${poi.id}`)}
                    >
                      <h2 className="ride-card-title">{poi.name}</h2>

                      <div className="card-rating-row">
                        <StarRating
                          value={ratingSummaries.get(poi.id)?.avgRating || 0}
                          count={ratingSummaries.get(poi.id)?.reviewCount}
                          size={13}
                          emptyLabel="No AARs yet"
                        />
                      </div>

                      {poi.notes && (
                        <p className="ride-card-excerpt">{poi.notes}</p>
                      )}

                      {poi.website && (
                        <div className="ride-card-states">
                          <span className="badge badge-muted">
                            Website Linked
                          </span>
                        </div>
                      )}
                    </div>

                    <footer className="ride-card-footer">
                      <span className="ride-card-rider">
                        @{poi.expand?.user?.username || 'Rider'}
                      </span>
                      {poi.created && (
                        <span>
                          {new Date(poi.created).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      )}
                    </footer>
                  </article>
                )
              })}
            </section>
          )}

          {totalPages > 1 && (
            <nav className="pagination" aria-label="POIs pagination">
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
