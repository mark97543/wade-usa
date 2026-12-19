/**
 * Interactive Motorcycle POIs Explorer Map (`PoisMap`).
 * Renders all matching POIs from PocketBase as color-coded category pins with automatic
 * clustering when zoomed out, user GPS location centering, hover tooltips, and a floating
 * POI preview card with one-tap Google Maps Directions.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as maplibregl from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { POI_CATEGORIES, getPoiCategoryMeta } from '../constants/poiCategories'
import { pb } from '../lib/pb'
import StarRating from './StarRating'

maplibregl.setWorkerUrl(
  typeof window !== 'undefined'
    ? new URL(maplibreWorkerUrl, window.location.origin).href
    : maplibreWorkerUrl,
)

// TODO (Self-Hosted PMTiles): Swap alongside RidesMap.jsx when lower48.pmtiles is live.
const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'
const LOWER_48_CENTER = [-98.5795, 39.8283]
const LOWER_48_ZOOM = 3.7

// Build a MapLibre `match` expression mapping every POI category to its signature color
const CATEGORY_COLOR_EXPRESSION = [
  'match',
  ['get', 'category'],
  ...POI_CATEGORIES.flatMap((cat) => [cat.value, cat.color]),
  '#f97316',
]

export default function PoisMap({ pois = [], loading = false, ratingSummaries = null }) {
  const navigate = useNavigate()

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const mapLoadedRef = useRef(false)
  const userMarkerRef = useRef(null)
  const userCoordsRef = useRef(null)

  const [selectedPoiId, setSelectedPoiId] = useState(null)
  const [hoverTip, setHoverTip] = useState(null)
  const [geoStatus, setGeoStatus] = useState('idle')

  const { poisGeoJson, poisById, plottedCount } = useMemo(() => {
    const features = []
    const lookup = new Map()

    pois.forEach((poi) => {
      const lat = Number(poi.lat)
      const lng = Number(poi.lng)
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return

      features.push({
        type: 'Feature',
        properties: {
          poiId: poi.id,
          name: poi.name,
          category: poi.category || 'Landmark',
          state: poi.state || '',
        },
        geometry: {
          type: 'Point',
          coordinates: [lng, lat],
        },
      })
      lookup.set(poi.id, poi)
    })

    return {
      poisGeoJson: { type: 'FeatureCollection', features },
      poisById: lookup,
      plottedCount: features.length,
    }
  }, [pois])

  const geoDataRef = useRef(poisGeoJson)
  geoDataRef.current = poisGeoJson

  const selectedPoi = selectedPoiId ? poisById.get(selectedPoiId) : null
  const selectedMeta = selectedPoi
    ? getPoiCategoryMeta(selectedPoi.category)
    : null

  const locateUser = useCallback((flyTo = true) => {
    const map = mapRef.current
    if (!map) return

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
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    )
  }, [])

  const handleFitAllPois = useCallback(() => {
    const map = mapRef.current
    if (!map) return

    const features = geoDataRef.current.features
    if (features.length === 0) {
      map.flyTo({ center: LOWER_48_CENTER, zoom: LOWER_48_ZOOM, duration: 900 })
      return
    }
    if (features.length === 1) {
      map.flyTo({
        center: features[0].geometry.coordinates,
        zoom: 11,
        duration: 900,
      })
      return
    }

    const bounds = new maplibregl.LngLatBounds()
    features.forEach((f) => bounds.extend(f.geometry.coordinates))
    map.fitBounds(bounds, {
      padding: { top: 72, right: 48, bottom: 96, left: 48 },
      maxZoom: 11,
      duration: 900,
    })
  }, [])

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

    map.on('load', () => {
      mapLoadedRef.current = true

      map.addSource('pois', {
        type: 'geojson',
        data: geoDataRef.current,
        cluster: true,
        clusterMaxZoom: 11,
        clusterRadius: 44,
      })

      // 1. Clustered count bubbles when zoomed out
      map.addLayer({
        id: 'poi-clusters',
        type: 'circle',
        source: 'pois',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#f97316',
          'circle-stroke-color': '#0c0e11',
          'circle-stroke-width': 2.5,
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            16,
            10,
            20,
            50,
            25,
          ],
        },
      })

      map.addLayer({
        id: 'poi-cluster-count',
        type: 'symbol',
        source: 'pois',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-size': 12,
          'text-font': ['Noto Sans Bold'],
        },
        paint: {
          'text-color': '#0c0e11',
        },
      })

      // 2. Individual color-coded POI pins
      map.addLayer({
        id: 'poi-points',
        type: 'circle',
        source: 'pois',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-radius': 7.5,
          'circle-color': CATEGORY_COLOR_EXPRESSION,
          'circle-stroke-color': '#0c0e11',
          'circle-stroke-width': 2.4,
        },
      })

      // 3. Selected POI highlight halo
      map.addLayer({
        id: 'poi-selected-ring',
        type: 'circle',
        source: 'pois',
        filter: ['==', ['get', 'poiId'], ''],
        paint: {
          'circle-radius': 13,
          'circle-color': 'transparent',
          'circle-stroke-color': '#fbbf24',
          'circle-stroke-width': 3,
        },
      })

      // Click cluster to zoom into its pins
      map.on('click', 'poi-clusters', async (e) => {
        const feature = e.features?.[0]
        if (!feature) return
        const clusterId = feature.properties.cluster_id
        const source = map.getSource('pois')
        try {
          const zoom = await source.getClusterExpansionZoom(clusterId)
          map.easeTo({
            center: feature.geometry.coordinates,
            zoom: Math.min(zoom + 0.5, 14),
            duration: 600,
          })
        } catch {
          // Ignore if cluster already split
        }
      })

      map.on('mouseenter', 'poi-clusters', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'poi-clusters', () => {
        map.getCanvas().style.cursor = ''
      })

      map.on('mousemove', 'poi-points', (e) => {
        const feature = e.features?.[0]
        if (!feature) return
        map.getCanvas().style.cursor = 'pointer'
        setHoverTip({
          name: feature.properties.name,
          category: feature.properties.category,
          x: e.point.x,
          y: e.point.y,
        })
      })

      map.on('mouseleave', 'poi-points', () => {
        map.getCanvas().style.cursor = ''
        setHoverTip(null)
      })

      map.on('click', 'poi-points', (e) => {
        const feature = e.features?.[0]
        if (!feature) return
        setSelectedPoiId(feature.properties.poiId)
      })

      map.on('click', (e) => {
        const hits = map.queryRenderedFeatures(e.point, {
          layers: ['poi-points', 'poi-clusters'],
        })
        if (hits.length === 0) {
          setSelectedPoiId(null)
        }
      })
    })

    locateUser(true)

    return () => {
      mapLoadedRef.current = false
      userMarkerRef.current?.remove()
      userMarkerRef.current = null
      map.remove()
      mapRef.current = null
    }
  }, [locateUser])

  // Sync GeoJSON when filtered POIs change
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapLoadedRef.current) return
    const source = map.getSource('pois')
    if (source) source.setData(poisGeoJson)
  }, [poisGeoJson])

  // Sync selected highlight ring
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapLoadedRef.current) return
    if (map.getLayer('poi-selected-ring')) {
      map.setFilter('poi-selected-ring', [
        '==',
        ['get', 'poiId'],
        selectedPoiId || '',
      ])
    }
  }, [selectedPoiId])

  return (
    <section className="rides-map-shell" aria-label="Interactive motorcycle POIs map">
      <div ref={mapContainerRef} className="rides-map-canvas" />

      <div className="rides-map-toolbar">
        <span className="rides-map-pill">
          <span className="rides-map-dot" aria-hidden="true" />
          {loading
            ? 'Loading POIs…'
            : `${plottedCount} ${plottedCount === 1 ? 'POI' : 'POIs'} Plotted`}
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
            onClick={handleFitAllPois}
            title="Zoom to fit all plotted POIs"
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
            Fit All POIs
          </button>
        )}
      </div>

      {hoverTip && !selectedPoi && (
        <div
          className="rides-map-tooltip"
          style={{
            left: `${hoverTip.x + 14}px`,
            top: `${Math.max(12, hoverTip.y - 36)}px`,
          }}
        >
          <span
            className="poi-cat-dot"
            style={{ background: getPoiCategoryMeta(hoverTip.category).color }}
            aria-hidden="true"
          />
          <strong>{hoverTip.name}</strong>
          <span className="rides-map-tooltip-mi">{hoverTip.category}</span>
        </div>
      )}

      {!selectedPoi && !loading && plottedCount > 0 && (
        <div className="rides-map-hint">
          Click any color-coded pin to inspect the POI or launch directions
        </div>
      )}

      {selectedPoi && (
        <article
          className="rides-map-popup"
          role="dialog"
          aria-label={`Selected POI: ${selectedPoi.name}`}
        >
          <button
            type="button"
            className="rides-map-popup-close"
            onClick={() => setSelectedPoiId(null)}
            aria-label="Close POI preview"
          >
            &times;
          </button>

          <div
            className="rides-map-popup-media"
            onClick={() => navigate(`/pois/${selectedPoi.id}`)}
          >
            {selectedPoi.photo ? (
              <img
                src={pb.files.getURL(selectedPoi, selectedPoi.photo)}
                alt={selectedPoi.name}
              />
            ) : (
              <div
                className="poi-card-placeholder"
                style={{ '--poi-color': selectedMeta?.color }}
                aria-hidden="true"
              >
                <span className="poi-placeholder-tag">{selectedPoi.category}</span>
              </div>
            )}

            <div className="ride-card-overlays">
              <span
                className="ride-pill-dark poi-cat-pill"
                style={{ '--poi-color': selectedMeta?.color }}
              >
                <span
                  className="poi-cat-dot"
                  style={{ background: selectedMeta?.color }}
                />
                {selectedPoi.category}
              </span>
            </div>
          </div>

          <div className="rides-map-popup-body">
            <div className="rides-map-popup-meta">
              <span className="ride-card-rider">
                @{selectedPoi.expand?.user?.username || 'Rider'}
              </span>
              {selectedPoi.state && (
                <span className="badge badge-muted">{selectedPoi.state}</span>
              )}
            </div>

            <h3 className="rides-map-popup-title">{selectedPoi.name}</h3>

            {ratingSummaries?.get(selectedPoi.id)?.avgRating > 0 && (
              <div className="card-rating-row">
                <StarRating
                  value={ratingSummaries.get(selectedPoi.id).avgRating}
                  count={ratingSummaries.get(selectedPoi.id).reviewCount}
                  size={13}
                />
              </div>
            )}

            <div className="rides-map-popup-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate(`/pois/${selectedPoi.id}`)}
              >
                View POI &rarr;
              </button>
              <a
                className="btn btn-secondary btn-sm"
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedPoi.lat},${selectedPoi.lng}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Directions &#8599;
              </a>
            </div>
          </div>
        </article>
      )}
    </section>
  )
}
