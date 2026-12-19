/**
 * MapLibre GL location picker & read-only locator (`PoiPinPicker`).
 *  - Interactive mode (`readOnly={false}`): Click anywhere on the map or drag the pin
 *    to pick exact `(lat, lng)` coordinates, or tap "Use My Location" to drop a pin at
 *    your current GPS spot.
 *  - Read-only mode (`readOnly={true}`): Displays a single POI pin in road context on
 *    the POI detail page (`/pois/:poiId`).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { getPoiCategoryMeta } from '../constants/poiCategories'

maplibregl.setWorkerUrl(
  typeof window !== 'undefined'
    ? new URL(maplibreWorkerUrl, window.location.origin).href
    : maplibreWorkerUrl,
)

// TODO (Self-Hosted PMTiles): Swap alongside RidesMap.jsx when lower48.pmtiles is live.
const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'
const LOWER_48_CENTER = [-98.5795, 39.8283]

function hasValidCoords(lat, lng) {
  const nLat = Number(lat)
  const nLng = Number(lng)
  return (
    lat !== '' &&
    lng !== '' &&
    lat != null &&
    lng != null &&
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLng >= -180 &&
    nLng <= 180
  )
}

export default function PoiPinPicker({
  lat,
  lng,
  category = 'Scenic',
  onChange,
  readOnly = false,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const [geoStatus, setGeoStatus] = useState('idle')
  const categoryMeta = getPoiCategoryMeta(category)
  const colorRef = useRef(categoryMeta.color)
  colorRef.current = categoryMeta.color

  const placeOrMoveMarker = useCallback(
    (nextLat, nextLng) => {
      const map = mapRef.current
      if (!map) return

      if (!markerRef.current) {
        const el = document.createElement('div')
        el.className = 'poi-picker-pin'
        el.style.setProperty('--pin-color', colorRef.current)

        const marker = new maplibregl.Marker({
          element: el,
          draggable: !readOnly,
        })
          .setLngLat([nextLng, nextLat])
          .addTo(map)

        if (!readOnly) {
          marker.on('dragend', () => {
            const pos = marker.getLngLat()
            onChangeRef.current?.(
              Number(pos.lat.toFixed(6)),
              Number(pos.lng.toFixed(6)),
            )
          })
        }

        markerRef.current = marker
      } else {
        markerRef.current.setLngLat([nextLng, nextLat])
        markerRef.current
          .getElement()
          .style.setProperty('--pin-color', colorRef.current)
      }
    },
    [readOnly],
  )

  // Initialize MapLibre once on mount
  useEffect(() => {
    if (!containerRef.current) return

    const initialValid = hasValidCoords(lat, lng)
    const initialCenter = initialValid
      ? [Number(lng), Number(lat)]
      : LOWER_48_CENTER
    const initialZoom = initialValid ? (readOnly ? 12.5 : 11) : 3.6

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE_URL,
      center: initialCenter,
      zoom: initialZoom,
      attributionControl: true,
    })

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      'top-right',
    )

    mapRef.current = map

    if (initialValid) {
      placeOrMoveMarker(Number(lat), Number(lng))
    }

    if (!readOnly) {
      map.getCanvas().style.cursor = 'crosshair'
      map.on('click', (e) => {
        const clickedLat = Number(e.lngLat.lat.toFixed(6))
        const clickedLng = Number(e.lngLat.lng.toFixed(6))
        placeOrMoveMarker(clickedLat, clickedLng)
        onChangeRef.current?.(clickedLat, clickedLng)
      })
    }

    return () => {
      markerRef.current?.remove()
      markerRef.current = null
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly, placeOrMoveMarker])

  // Sync pin position and color when props change (e.g. manual lat/lng typing or category change)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (hasValidCoords(lat, lng)) {
      const nLat = Number(lat)
      const nLng = Number(lng)
      const prevPos = markerRef.current?.getLngLat()
      const movedSignificantly =
        !prevPos ||
        Math.abs(prevPos.lat - nLat) > 0.0005 ||
        Math.abs(prevPos.lng - nLng) > 0.0005

      placeOrMoveMarker(nLat, nLng)

      if (movedSignificantly) {
        map.easeTo({
          center: [nLng, nLat],
          zoom: Math.max(map.getZoom(), readOnly ? 12.5 : 10),
          duration: 500,
        })
      }
    } else if (markerRef.current) {
      markerRef.current.remove()
      markerRef.current = null
    }
  }, [lat, lng, category, readOnly, placeOrMoveMarker])

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoStatus('unsupported')
      return
    }
    setGeoStatus('locating')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6))
        const nextLng = Number(pos.coords.longitude.toFixed(6))
        setGeoStatus('ready')
        placeOrMoveMarker(nextLat, nextLng)
        onChangeRef.current?.(nextLat, nextLng)
        mapRef.current?.flyTo({
          center: [nextLng, nextLat],
          zoom: 13,
          duration: 900,
        })
      },
      () => {
        setGeoStatus('denied')
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  return (
    <div className={`poi-picker-shell${readOnly ? ' is-readonly' : ''}`}>
      <div ref={containerRef} className="poi-picker-canvas" />

      {!readOnly && (
        <div className="rides-map-toolbar">
          <span className="rides-map-pill">
            <span
              className="rides-map-dot"
              style={{ background: categoryMeta.color }}
              aria-hidden="true"
            />
            {hasValidCoords(lat, lng)
              ? 'Drag pin or click map to adjust'
              : 'Click map to drop pin'}
          </span>

          <button
            type="button"
            className="rides-map-ctrl-btn"
            onClick={handleUseMyLocation}
            disabled={geoStatus === 'locating'}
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
                : 'Use My Location'}
          </button>
        </div>
      )}
    </div>
  )
}
