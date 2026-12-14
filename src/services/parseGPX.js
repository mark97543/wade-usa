/**
 * Client-side GPX XML parser built on the browser's native DOMParser (zero dependencies).
 * Normalizes exports from Kurviger, Rever, Gaia, and Garmin into two clean structures:
 *  - `stops`: named waypoints / route points (tagged 'stop' vs 'shaping') for storage & stop lists
 *  - `track`: downsampled road-hugging <trkpt> polyline (up to 300 points) for crisp map rendering
 */

/**
 * Safely extract numeric `{ lat, lng }` from a GPX XML point element.
 * @param {Element} el - GPX <wpt>, <rtept>, or <trkpt> element
 * @returns {{ lat: number, lng: number } | null}
 */
function readLatLng(el) {
    const lat = Number(el.getAttribute('lat'))
    const lng = Number(el.getAttribute('lon')) // GPX spec uses "lon", not "lng"
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null
    return { lat, lng }
}

/**
 * Evenly downsample an ordered point list to at most `maxPoints` while always
 * preserving the exact first and last coordinates.
 */
function samplePoints(points, maxPoints) {
    if (points.length <= maxPoints) return points
    const step = (points.length - 1) / (maxPoints - 1)
    const sampled = []
    for (let i = 0; i < maxPoints - 1; i++) {
        sampled.push(points[Math.round(i * step)])
    }
    sampled.push(points[points.length - 1])
    return sampled
}

/**
 * Parse a user-selected `.gpx` File into normalized stops and an optional road track.
 *
 * @param {File} file - Browser File object from an <input type="file">
 * @returns {Promise<{
 *   stops: Array<{ name: string, lat: number, lng: number, kind: 'stop' | 'shaping' }>,
 *   track: Array<{ lat: number, lng: number }>
 * }>}
 */
export async function parseGpx(file) {
    const text = await file.text()
    const xml = new DOMParser().parseFromString(text, 'application/xml')

    if (xml.querySelector('parsererror')) {
        throw new Error('Invalid GPX XML file')
    }

    // Extract full road-hugging track (<trkpt>) if present, downsampled for crisp canvas rendering
    const rawTrack = Array.from(xml.querySelectorAll('trkpt'))
        .map(readLatLng)
        .filter(Boolean)
    const track = samplePoints(rawTrack, 300)

    // 1. Prefer planned waypoints (<wpt>) or route points (<rtept>) — e.g. Kurviger, Rever, BaseCamp
    let nodes = Array.from(xml.querySelectorAll('wpt'))
    if (nodes.length === 0) {
        nodes = Array.from(xml.querySelectorAll('rtept'))
    }

    let stops = []

    if (nodes.length > 0) {
        stops = nodes
            .map((el, idx) => {
                const coords = readLatLng(el)
                if (!coords) return null

                const name = el.querySelector('name')?.textContent?.trim() || `Stop ${idx + 1}`
                const typeText = (
                    el.querySelector('type')?.textContent ||
                    el.querySelector('sym')?.textContent ||
                    ''
                ).toLowerCase()

                // Kurviger and Garmin BaseCamp distinguish shaping points via <type>, <sym>, or <ShapingPoint>
                const isShaping =
                    typeText.includes('shaping') || Boolean(el.querySelector('ShapingPoint'))

                return {
                    name,
                    lat: coords.lat,
                    lng: coords.lng,
                    kind: isShaping ? 'shaping' : 'stop',
                }
            })
            .filter(Boolean)
    } else if (rawTrack.length > 0) {
        // 2. Fallback when GPX only contains recorded <trkpt> breadcrumbs (no <wpt>/<rtept> tags)
        const sampled = samplePoints(rawTrack, 12)
        stops = sampled.map((pt, idx) => ({
            name: idx === 0 ? 'Start' : idx === sampled.length - 1 ? 'End' : `Point ${idx}`,
            lat: pt.lat,
            lng: pt.lng,
            kind: idx === 0 || idx === sampled.length - 1 ? 'stop' : 'shaping',
        }))
    }

    return { stops, track }
}
