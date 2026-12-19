/**
 * Interactive Rides Explorer Map (`RidesMap`).
 * Renders all public motorcycle routes from PocketBase as clickable, road-hugging
 * Ignition Amber polylines on a MapLibre GL vector road-atlas canvas.
 *
 * Features:
 *  - Decodes stored Google Encoded Polylines (`ride.polyline`), falling back to `ride.stops`
 *    if an older route has not had its polyline populated yet.
 *  - Wide invisible hit-target layer (`routes-hitbox`) + glowing start dots so routes are
 *    effortless to tap on mobile or select at zoomed-out Lower-48 scale.
 *  - Clean floating Route Card popup with thumbnail, mileage, states, "Zoom to Route",
 *    and "View Route" navigation.
 *  - Automatically centers on and marks the rider's current location via browser geolocation
 *    (gracefully defaulting to the Lower 48 if location access is declined).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as maplibregl from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { decodePolyline } from '../services/parseGPX'
import { pb } from '../lib/pb'

// MapLibre v6 resolves its Web Worker dynamically via `import.meta.url`, which Vite's
// bundler skips. Point it explicitly at the Vite-emitted worker asset so vector tiles
// (roads/state borders) and GeoJSON route polylines both decode in production.
maplibregl.setWorkerUrl(
  typeof window !== 'undefined'
    ? new URL(maplibreWorkerUrl, window.location.origin).href
    : maplibreWorkerUrl,
)

// TODO (Self-Hosted PMTiles): When `lower48.pmtiles` is hosted on your VPS
// (e.g. https://maps.wade-usa.com/lower48.pmtiles), register the `pmtiles` protocol
// with `maplibregl.addProtocol('pmtiles', ...)` and swap this single style URL.
const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'

// Default view framed on the contiguous Lower 48 United States
const LOWER_48_CENTER = [-98.5795, 39.8283]
const LOWER_48_ZOOM = 3.7

/**
 * Convert a ride record into ordered GeoJSON `[lng, lat]` coordinates, preferring
 * the compact `polyline` string and falling back to `stops` when unavailable.
 */
function getRideCoordinates(ride) {
  if (ride.polyline) {
    const decoded = decodePolyline(ride.polyline)
    if (decoded.length >= 2) {
      return decoded.map((pt) => [pt.lng, pt.lat])
    }
  }
  if (Array.isArray(ride.stops) && ride.stops.length >= 2) {
    const valid = ride.stops.filter(
      (s) => typeof s?.lat === 'number' && typeof s?.lng === 'number',
    )
    if (valid.length >= 2) {
      return valid.map((pt) => [pt.lng, pt.lat])
    }
  }
  return []
}

export default function RidesMap({ rides = [], loading = false }) {
  const navigate = useNavigate()

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const mapLoadedRef = useRef(false)
  const userMarkerRef = useRef(null)
  const userCoordsRef = useRef(null)
  const hoveredIdRef = useRef(null)
  const selectedFeatureIdRef = useRef(null)

  const [selectedRideId, setSelectedRideId] = useState(null)
  const [hoverTip, setHoverTip] = useState(null)
  const [geoStatus, setGeoStatus] = useState('idle') // idle | locating | ready | denied | unsupported

  // Decode all rides once into GeoJSON features + fast lookup map
  const { linesGeoJson, pointsGeoJson, ridesById, plottedCount } = useMemo(() => {
    const lineFeatures = []
    const pointFeatures = []
    const lookup = new Map()

    rides.forEach((ride) => {
      const coords = getRideCoordinates(ride)
      if (coords.length < 2) return

      // MapLibre feature-state requires numeric IDs unless `promoteId` is configured
      const featureId = lineFeatures.length + 1
      const props = {
        rideId: ride.id,
        name: ride.name,
        distance: Number(ride.distance) || 0,
      }

      lineFeatures.push({
        type: 'Feature',
        id: featureId,
        properties: props,
        geometry: {
          type: 'LineString',
          coordinates: coords,
        },
      })

      pointFeatures.push({
        type: 'Feature',
        id: featureId,
        properties: props,
        geometry: {
          type: 'Point',
          coordinates: coords[0],
        },
      })

      lookup.set(ride.id, { ride, coords, featureId })
    })

    return {
      linesGeoJson: { type: 'FeatureCollection', features: lineFeatures },
      pointsGeoJson: { type: 'FeatureCollection', features: pointFeatures },
      ridesById: lookup,
      plottedCount: lineFeatures.length,
    }
  }, [rides])

  // Keep latest GeoJSON accessible inside the map's one-time `load` callback
  const geoDataRef = useRef({ linesGeoJson, pointsGeoJson })
  geoDataRef.current = { linesGeoJson, pointsGeoJson }

  const selectedEntry = selectedRideId ? ridesById.get(selectedRideId) : null
  const selectedRide = selectedEntry?.ride || null

  // Request user location, place/move pulsing marker, and optionally center map
  const locateUser = useCallback((flyTo = true) => {
    const map = mapRef.current
    if (!map) return

    // If we already have coordinates cached, fly straight there immediately
    if (userCoordsRef.current && flyTo) {
      map.flyTo({
        center: userCoordsRef.current,
        zoom: 7.5,
        duration: 1000,
        essential: true,
      })
      return
    }

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoStatus('unsupported')
      return
    }

    setGeoStatus('locating')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const activeMap = mapRef.current
        if (!activeMap) return

        const coords = [position.coords.longitude, position.coords.latitude]
        userCoordsRef.current = coords
        setGeoStatus('ready')

        if (!userMarkerRef.current) {
          const el = document.createElement('div')
          el.className = 'map-user-marker'
          el.setAttribute('role', 'img')
          el.setAttribute('aria-label', 'Your current location')
          el.innerHTML =
            '<span class="map-user-pulse"></span><span class="map-user-dot"></span>'

          userMarkerRef.current = new maplibregl.Marker({ element: el })
            .setLngLat(coords)
            .addTo(activeMap)
        } else {
          userMarkerRef.current.setLngLat(coords)
        }

        if (flyTo) {
          activeMap.flyTo({
            center: coords,
            zoom: 7.5,
            duration: 1100,
            essential: true,
          })
        }
      },
      () => {
        setGeoStatus('denied')
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 60000,
      },
    )
  }, [])

  // Fit the map viewport to either a specific route or every plotted route
  const fitCoordinates = useCallback((coordList, maxZoom = 11) => {
    const map = mapRef.current
    if (!map || !coordList || coordList.length === 0) return

    const bounds = new maplibregl.LngLatBounds()
    coordList.forEach((coord) => bounds.extend(coord))

    map.fitBounds(bounds, {
      padding: { top: 68, right: 48, bottom: 96, left: 48 },
      maxZoom,
      duration: 900,
    })
  }, [])

  const handleFitAllRoutes = useCallback(() => {
    const allCoords = []
    ridesById.forEach(({ coords }) => {
      coords.forEach((pt) => allCoords.push(pt))
    })
    if (allCoords.length > 0) {
      fitCoordinates(allCoords, 9)
    } else if (mapRef.current) {
      mapRef.current.flyTo({
        center: LOWER_48_CENTER,
        zoom: LOWER_48_ZOOM,
        duration: 900,
      })
    }
  }, [ridesById, fitCoordinates])

  // Initialize MapLibre GL once on mount
  useEffect(() => {
    if (!mapContainerRef.current) return

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLE_URL,
      center: LOWER_48_CENTER,
      zoom: LOWER_48_ZOOM,
      attributionControl: true,
    })

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true }),
      'top-right',
    )

    mapRef.current = map
    mapLoadedRef.current = false

    const setHoverState = (featureId, isHover) => {
      if (featureId == null || !mapLoadedRef.current) return
      map.setFeatureState({ source: 'routes', id: featureId }, { hover: isHover })
      map.setFeatureState(
        { source: 'route-starts', id: featureId },
        { hover: isHover },
      )
    }

    map.on('load', () => {
      mapLoadedRef.current = true
      const { linesGeoJson: initialLines, pointsGeoJson: initialPoints } =
        geoDataRef.current

      map.addSource('routes', {
        type: 'geojson',
        data: initialLines,
      })

      map.addSource('route-starts', {
        type: 'geojson',
        data: initialPoints,
      })

      // 1. Dark asphalt casing makes amber routes stand out sharply on light road tiles
      map.addLayer({
        id: 'routes-casing',
        type: 'line',
        source: 'routes',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#0c0e11',
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            [
              'case',
              [
                'any',
                ['boolean', ['feature-state', 'selected'], false],
                ['boolean', ['feature-state', 'hover'], false],
              ],
              8,
              5.5,
            ],
            12,
            [
              'case',
              [
                'any',
                ['boolean', ['feature-state', 'selected'], false],
                ['boolean', ['feature-state', 'hover'], false],
              ],
              11,
              8.5,
            ],
          ],
          'line-opacity': 0.9,
        },
      })

      // 2. Ignition Amber route line (brightens on hover or selection)
      map.addLayer({
        id: 'routes-line',
        type: 'line',
        source: 'routes',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            '#fbbf24',
            ['boolean', ['feature-state', 'hover'], false],
            '#fb923c',
            '#f97316',
          ],
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            [
              'case',
              [
                'any',
                ['boolean', ['feature-state', 'selected'], false],
                ['boolean', ['feature-state', 'hover'], false],
              ],
              5,
              3.2,
            ],
            12,
            [
              'case',
              [
                'any',
                ['boolean', ['feature-state', 'selected'], false],
                ['boolean', ['feature-state', 'hover'], false],
              ],
              7,
              4.8,
            ],
          ],
        },
      })

      // 3. Invisible wide hit-target so thin road lines are easy to tap on mobile
      map.addLayer({
        id: 'routes-hitbox',
        type: 'line',
        source: 'routes',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#f97316',
          'line-width': 22,
          'line-opacity': 0,
        },
      })

      // 4. Route start dots so shorter passes remain easy to spot at US-wide zoom
      map.addLayer({
        id: 'route-starts-dot',
        type: 'circle',
        source: 'route-starts',
        paint: {
          'circle-radius': [
            'case',
            [
              'any',
              ['boolean', ['feature-state', 'selected'], false],
              ['boolean', ['feature-state', 'hover'], false],
            ],
            7.5,
            5.5,
          ],
          'circle-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            '#fbbf24',
            '#f97316',
          ],
          'circle-stroke-color': '#0c0e11',
          'circle-stroke-width': 2.2,
        },
      })

      const interactiveLayers = ['routes-hitbox', 'route-starts-dot']

      const handleMove = (e) => {
        const feature = e.features?.[0]
        if (!feature) return

        map.getCanvas().style.cursor = 'pointer'

        if (hoveredIdRef.current !== null && hoveredIdRef.current !== feature.id) {
          setHoverState(hoveredIdRef.current, false)
        }
        hoveredIdRef.current = feature.id
        setHoverState(feature.id, true)

        setHoverTip({
          name: feature.properties.name,
          distance: feature.properties.distance,
          x: e.point.x,
          y: e.point.y,
        })
      }

      const handleLeave = () => {
        map.getCanvas().style.cursor = ''
        if (hoveredIdRef.current !== null) {
          setHoverState(hoveredIdRef.current, false)
          hoveredIdRef.current = null
        }
        setHoverTip(null)
      }

      const handleFeatureClick = (e) => {
        const feature = e.features?.[0]
        if (!feature) return
        setSelectedRideId(feature.properties.rideId)
      }

      interactiveLayers.forEach((layerId) => {
        map.on('mousemove', layerId, handleMove)
        map.on('mouseleave', layerId, handleLeave)
        map.on('click', layerId, handleFeatureClick)
      })

      // Clicking empty map area dismisses the active route card
      map.on('click', (e) => {
        const hits = map.queryRenderedFeatures(e.point, {
          layers: interactiveLayers,
        })
        if (hits.length === 0) {
          setSelectedRideId(null)
        }
      })
    })

    // Request user location on initial load to center and place their marker
    locateUser(true)

    return () => {
      mapLoadedRef.current = false
      userMarkerRef.current?.remove()
      userMarkerRef.current = null
      map.remove()
      mapRef.current = null
    }
  }, [locateUser])

  // Keep GeoJSON sources synced whenever `rides` loads or updates
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapLoadedRef.current) return

    const routesSource = map.getSource('routes')
    const startsSource = map.getSource('route-starts')
    if (routesSource) routesSource.setData(linesGeoJson)
    if (startsSource) startsSource.setData(pointsGeoJson)
  }, [linesGeoJson, pointsGeoJson])

  // Sync selected highlight feature-state whenever `selectedRideId` changes
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapLoadedRef.current) return

    if (selectedFeatureIdRef.current !== null) {
      map.setFeatureState(
        { source: 'routes', id: selectedFeatureIdRef.current },
        { selected: false },
      )
      map.setFeatureState(
        { source: 'route-starts', id: selectedFeatureIdRef.current },
        { selected: false },
      )
    }

    const nextFeatureId = selectedEntry?.featureId ?? null
    selectedFeatureIdRef.current = nextFeatureId

    if (nextFeatureId !== null) {
      map.setFeatureState(
        { source: 'routes', id: nextFeatureId },
        { selected: true },
      )
      map.setFeatureState(
        { source: 'route-starts', id: nextFeatureId },
        { selected: true },
      )
    }
  }, [selectedEntry])

  return (
    <section className="rides-map-shell" aria-label="Interactive motorcycle routes map">
      {/* Live MapLibre canvas */}
      <div ref={mapContainerRef} className="rides-map-canvas" />

      {/* Top-left floating toolbar: route count + quick navigation actions */}
      <div className="rides-map-toolbar">
        <span className="rides-map-pill">
          <span className="rides-map-dot" aria-hidden="true" />
          {loading
            ? 'Loading routes…'
            : `${plottedCount} ${plottedCount === 1 ? 'Route' : 'Routes'} Plotted`}
        </span>

        <button
          type="button"
          className="rides-map-ctrl-btn"
          onClick={() => locateUser(true)}
          disabled={geoStatus === 'locating'}
          title="Center map on your current location"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
          {geoStatus === 'locating'
            ? 'Locating…'
            : geoStatus === 'denied'
              ? 'Location Off'
              : 'My Location'}
        </button>

        {plottedCount > 0 && (
          <button
            type="button"
            className="rides-map-ctrl-btn"
            onClick={handleFitAllRoutes}
            title="Zoom to fit all mapped routes"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
            </svg>
            Fit All Routes
          </button>
        )}
      </div>

      {/* Lightweight desktop hover tooltip following the pointer */}
      {hoverTip && !selectedRide && (
        <div
          className="rides-map-tooltip"
          style={{
            left: `${hoverTip.x + 14}px`,
            top: `${Math.max(12, hoverTip.y - 36)}px`,
          }}
        >
          <strong>{hoverTip.name}</strong>
          {hoverTip.distance > 0 && (
            <span className="rides-map-tooltip-mi">{hoverTip.distance} mi</span>
          )}
        </div>
      )}

      {/* Subtle tap hint when no route is selected yet */}
      {!selectedRide && !loading && plottedCount > 0 && (
        <div className="rides-map-hint">
          Click any amber route line to preview &amp; open the ride
        </div>
      )}

      {/* Selected Route floating card popup */}
      {selectedRide && (
        <article
          className="rides-map-popup"
          role="dialog"
          aria-label={`Selected route: ${selectedRide.name}`}
        >
          <button
            type="button"
            className="rides-map-popup-close"
            onClick={() => setSelectedRideId(null)}
            aria-label="Close route preview"
          >
            &times;
          </button>

          <div
            className="rides-map-popup-media"
            onClick={() => navigate(`/rides/${selectedRide.id}`)}
          >
            {selectedRide.thumbnail ? (
              <img
                src={pb.files.getURL(selectedRide, selectedRide.thumbnail)}
                alt={selectedRide.name}
              />
            ) : (
              <div className="ride-card-placeholder" aria-hidden="true">
                <span>No Preview</span>
              </div>
            )}

            {selectedRide.public === false && (
              <div className="ride-card-overlays">
                <span className="ride-pill-dark ride-pill-private">Private</span>
              </div>
            )}

            {Number(selectedRide.distance) > 0 && (
              <span className="ride-pill-dark ride-card-distance">
                {selectedRide.distance} MI
              </span>
            )}
          </div>

          <div className="rides-map-popup-body">
            <div className="rides-map-popup-meta">
              <span className="ride-card-rider">
                @{selectedRide.expand?.user?.username || 'Rider'}
              </span>
              {selectedRide.states?.length > 0 && (
                <div className="rides-map-popup-states">
                  {selectedRide.states.map((st) => (
                    <span key={st} className="badge badge-muted">
                      {st}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <h3 className="rides-map-popup-title">{selectedRide.name}</h3>

            <div className="rides-map-popup-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate(`/rides/${selectedRide.id}`)}
              >
                View Route &rarr;
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fitCoordinates(selectedEntry.coords, 12)}
              >
                Zoom to Route
              </button>
            </div>
          </div>
        </article>
      )}
    </section>
  )
}
