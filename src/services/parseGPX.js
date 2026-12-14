function readLatLng(el) {
    const lat = Number(el.getAttribute('lat'))
    const lng = Number(el.getAttribute('lon')) // GPX uses "lon", not "lng"
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null
    return { lat, lng }
}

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

export async function parseGpx(file) {
    const text = await file.text()
    const xml = new DOMParser().parseFromString(text, 'application/xml')

    if (xml.querySelector('parsererror')) {
        throw new Error('Invalid GPX XML file')
    }

    // Extract full road-hugging track (<trkpt>) if present, downsampled for crisp rendering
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
        // 2. Fallback when GPX only contains recorded <trkpt> breadcrumbs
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
