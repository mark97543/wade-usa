export async function parseGpx(file) {
    const text = await file.text()
    const xml = new DOMParser().parseFromString(text, 'application/xml')

    if (xml.querySelector('parsererror')) {
        throw new Error('Invalid GPX XML file')
    }

    // 1. Prefer planned waypoints (<wpt>) or route points (<rtept>) — e.g. Kurviger, Rever, BaseCamp
    let nodes = Array.from(xml.querySelectorAll('wpt'))
    if (nodes.length === 0) {
        nodes = Array.from(xml.querySelectorAll('rtept'))
    }

    if (nodes.length > 0) {
        return nodes.map((el, idx) => {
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
                lat: Number(el.getAttribute('lat')),
                lng: Number(el.getAttribute('lon')), // Note: GPX uses "lon", not "lng"!
                kind: isShaping ? 'shaping' : 'stop',
            }
        })
    }

    // 2. Fallback for recorded tracks (<trkpt>): keep start, end, and ~10 evenly spaced points
    const trkpts = Array.from(xml.querySelectorAll('trkpt'))
    if (trkpts.length === 0) return []

    const step = Math.max(1, Math.floor(trkpts.length / 10))
    const sampled = trkpts.filter((_, i) => i === 0 || i === trkpts.length - 1 || i % step === 0)

    return sampled.map((el, idx) => ({
        name: idx === 0 ? 'Start' : idx === sampled.length - 1 ? 'End' : `Point ${idx}`,
        lat: Number(el.getAttribute('lat')),
        lng: Number(el.getAttribute('lon')),
        kind: idx === 0 || idx === sampled.length - 1 ? 'stop' : 'shaping',
    }))
}