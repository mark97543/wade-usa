/**
 * Offscreen HTML5 Canvas static map thumbnail generator for uploaded GPX routes.
 *
 * Runs once in the browser during ride creation so the resulting ~50 KB WebP/PNG
 * image is stored directly in PocketBase (`rides.thumbnail`), avoiding repeated
 * external map tile requests when riders browse the `/rides` directory.
 *
 * Uses standard Web Mercator (EPSG:3857) projection with fractional zoom scaling
 * so routes always fill the 640x360 frame cleanly with high road-label detail.
 */
const WIDTH = 640
const HEIGHT = 360
const TILE_SIZE = 256
const PADDING = 28
const MAX_ZOOM = 15
const MIN_ZOOM = 2

/** Convert longitude (-180..180) to Web Mercator world pixel X at `zoom`. */
function lngToWorldX(lng, zoom) {
    return ((lng + 180) / 360) * TILE_SIZE * Math.pow(2, zoom)
}

/** Convert latitude (-85.05..85.05) to Web Mercator world pixel Y at `zoom`. */
function latToWorldY(lat, zoom) {
    const clamped = Math.max(-85.0511, Math.min(85.0511, lat))
    const rad = (clamped * Math.PI) / 180
    return (
        ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) *
        TILE_SIZE *
        Math.pow(2, zoom)
    )
}

/** Calculate the exact continuous (fractional) zoom that fits `bounds` inside the padded canvas. */
function pickExactZoom(bounds) {
    if (bounds.minLat === bounds.maxLat && bounds.minLng === bounds.maxLng) {
        return 13
    }

    const availW = WIDTH - PADDING * 2
    const availH = HEIGHT - PADDING * 2

    const spanX0 = Math.abs(lngToWorldX(bounds.maxLng, 0) - lngToWorldX(bounds.minLng, 0))
    const spanY0 = Math.abs(latToWorldY(bounds.minLat, 0) - latToWorldY(bounds.maxLat, 0))

    const zX = spanX0 > 0 ? Math.log2(availW / spanX0) : MAX_ZOOM
    const zY = spanY0 > 0 ? Math.log2(availH / spanY0) : MAX_ZOOM

    return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.min(zX, zY)))
}

function loadTile(url) {
    return new Promise((resolve, reject) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        const timer = setTimeout(() => reject(new Error('Tile timeout')), 6000)
        img.onload = () => {
            clearTimeout(timer)
            resolve(img)
        }
        img.onerror = (err) => {
            clearTimeout(timer)
            reject(err)
        }
        img.src = url
    })
}

function drawFallbackBackdrop(ctx) {
    ctx.fillStyle = '#e8e5dc'
    ctx.fillRect(0, 0, WIDTH, HEIGHT)

    ctx.strokeStyle = 'rgba(20, 23, 28, 0.06)'
    ctx.lineWidth = 1
    for (let x = 0; x <= WIDTH; x += 32) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, HEIGHT)
        ctx.stroke()
    }
    for (let y = 0; y <= HEIGHT; y += 32) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(WIDTH, y)
        ctx.stroke()
    }
}

function drawPin(ctx, x, y, fill, ring, radius = 6) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, radius + 3, 0, Math.PI * 2)
    ctx.fillStyle = ring
    ctx.fill()

    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.restore()
}

function canvasToFile(canvas) {
    return new Promise((resolve) => {
        canvas.toBlob(
            (blob) => {
                if (blob) {
                    const ext = blob.type === 'image/png' ? 'png' : 'webp'
                    resolve(new File([blob], `route-thumbnail.${ext}`, { type: blob.type }))
                    return
                }
                canvas.toBlob((pngBlob) => {
                    if (!pngBlob) {
                        resolve(null)
                        return
                    }
                    resolve(new File([pngBlob], 'route-thumbnail.png', { type: 'image/png' }))
                }, 'image/png')
            },
            'image/webp',
            0.88,
        )
    })
}

/**
 * Renders a 640x360 illustrated OpenStreetMap road-atlas thumbnail onto an offscreen canvas.
 * - Uses fractional zoom fitting so the route always fills the frame nicely with crisp road detail.
 * - Uses the road-hugging <trkpt> `track` when available, or falls back to a dashed line through `stops`.
 */
export async function generateRouteThumbnail({ stops = [], track = [] }) {
    // TODO (Phase 3 - Internal Valhalla):
    // When internal Valhalla is live (costing: 'motorcycle'), if `track` is empty
    // (or when creating a route from waypoints without a GPX track), call Valhalla's
    // `/route` endpoint with `stops` to snap the polyline onto real roads instead of
    // falling back to straight dashed waypoint-to-waypoint lines.
    const hasTrack = track.length >= 2
    const pathPoints = hasTrack ? track : stops
    const allPoints = [...pathPoints, ...stops].filter(
        (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng),
    )

    if (allPoints.length === 0) return null

    const bounds = allPoints.reduce(
        (acc, p) => ({
            minLat: Math.min(acc.minLat, p.lat),
            maxLat: Math.max(acc.maxLat, p.lat),
            minLng: Math.min(acc.minLng, p.lng),
            maxLng: Math.max(acc.maxLng, p.lng),
        }),
        { minLat: Infinity, maxLat: -Infinity, minLng: Infinity, maxLng: -Infinity },
    )

    const exactZoom = pickExactZoom(bounds)
    const tileZoom = Math.min(MAX_ZOOM, Math.ceil(exactZoom))
    const tileDisplaySize = TILE_SIZE * Math.pow(2, exactZoom - tileZoom)

    const minWorldX = lngToWorldX(bounds.minLng, exactZoom)
    const maxWorldX = lngToWorldX(bounds.maxLng, exactZoom)
    const minWorldY = latToWorldY(bounds.maxLat, exactZoom)
    const maxWorldY = latToWorldY(bounds.minLat, exactZoom)

    const centerX = (minWorldX + maxWorldX) / 2
    const centerY = (minWorldY + maxWorldY) / 2
    const originX = centerX - WIDTH / 2
    const originY = centerY - HEIGHT / 2

    const toCanvas = (pt) => ({
        x: lngToWorldX(pt.lng, exactZoom) - originX,
        y: latToWorldY(pt.lat, exactZoom) - originY,
    })

    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT
    const ctx = canvas.getContext('2d')

    drawFallbackBackdrop(ctx)

    // Load crisp illustrated OpenStreetMap road-atlas tiles at tileZoom (no API key needed)
    const maxTileIndex = Math.pow(2, tileZoom)
    const startTileX = Math.floor(originX / tileDisplaySize)
    const endTileX = Math.floor((originX + WIDTH) / tileDisplaySize)
    const startTileY = Math.max(0, Math.floor(originY / tileDisplaySize))
    const endTileY = Math.min(maxTileIndex - 1, Math.floor((originY + HEIGHT) / tileDisplaySize))

    const tileJobs = []
    for (let tx = startTileX; tx <= endTileX; tx++) {
        const wrappedX = ((tx % maxTileIndex) + maxTileIndex) % maxTileIndex
        for (let ty = startTileY; ty <= endTileY; ty++) {
            // TODO (Phase 3 - Self-Hosted Tiles / Valhalla):
            // Swap this URL to our internal tile server (e.g. tiles.wade-usa.com)
            // once self-hosted map tiles are deployed alongside Valhalla.
            const url = `https://tile.openstreetmap.org/${tileZoom}/${wrappedX}/${ty}.png`
            const drawX = tx * tileDisplaySize - originX
            const drawY = ty * tileDisplaySize - originY
            tileJobs.push(
                loadTile(url).then((img) => ({ img, drawX, drawY })),
            )
        }
    }

    const tileResults = await Promise.allSettled(tileJobs)
    let loadedTiles = 0
    ctx.save()
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.filter = 'contrast(104%) saturate(108%)'
    for (const res of tileResults) {
        if (res.status === 'fulfilled') {
            ctx.drawImage(
                res.value.img,
                res.value.drawX,
                res.value.drawY,
                tileDisplaySize + 0.5,
                tileDisplaySize + 0.5,
            )
            loadedTiles++
        }
    }
    ctx.restore()

    // Draw bold high-contrast route line (dark outline + Ignition Amber core)
    if (pathPoints.length >= 2) {
        const coords = pathPoints.map(toCanvas)

        ctx.save()
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'

        if (!hasTrack) {
            ctx.setLineDash([10, 7])
        }

        const tracePath = () => {
            ctx.beginPath()
            ctx.moveTo(coords[0].x, coords[0].y)
            for (let i = 1; i < coords.length; i++) {
                ctx.lineTo(coords[i].x, coords[i].y)
            }
        }

        // Dark road-atlas casing so orange pops cleanly against roads & terrain
        tracePath()
        ctx.strokeStyle = '#14171c'
        ctx.lineWidth = hasTrack ? 7.5 : 6.5
        ctx.stroke()

        // Bright Ignition Amber route core
        tracePath()
        ctx.strokeStyle = '#f97316'
        ctx.lineWidth = hasTrack ? 4 : 3.2
        ctx.stroke()
        ctx.restore()
    }

    // Draw stop pins (start = green, intermediate = amber, end = dark/amber ring)
    const primaryStops = stops.filter((s) => s.kind === 'stop')
    const pinsToDraw =
        primaryStops.length > 0
            ? primaryStops
            : stops.length > 0
              ? stops
              : [pathPoints[0], pathPoints[pathPoints.length - 1]].filter(Boolean)

    pinsToDraw.forEach((pt, idx) => {
        const { x, y } = toCanvas(pt)
        if (idx === 0) {
            drawPin(ctx, x, y, '#22c55e', '#14171c', 6.5)
        } else if (idx === pinsToDraw.length - 1) {
            drawPin(ctx, x, y, '#ffffff', '#ea580c', 6.5)
        } else {
            drawPin(ctx, x, y, '#f97316', '#14171c', 4.5)
        }
    })

    // Crisp attribution badge
    if (loadedTiles > 0) {
        ctx.fillStyle = 'rgba(20, 23, 28, 0.72)'
        ctx.fillRect(WIDTH - 122, HEIGHT - 22, 116, 16)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
        ctx.font = '600 10px monospace'
        ctx.textAlign = 'right'
        ctx.fillText('© OpenStreetMap', WIDTH - 12, HEIGHT - 10)
    }

    return canvasToFile(canvas)
}
