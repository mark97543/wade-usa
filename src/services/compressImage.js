/**
 * Client-side photo resizer & WebP compressor built on the browser's HTML5 Canvas API.
 * Shrinks raw 4–8 MB smartphone photos down to ~120–180 KB (max 1280px, WebP 82%) before
 * uploading to PocketBase so VPS storage stays lean and pages load fast on rural cell signal.
 */

const MAX_DIMENSION = 1280
const WEBP_QUALITY = 0.82

/**
 * Resize and compress a browser `File` image into a lightweight WebP `File`.
 * Falls back to the original file if decoding or canvas WebP encoding is unsupported.
 *
 * @param {File} file - Original image file from an <input type="file">
 * @param {string} [outputName='poi_photo.webp'] - Filename for the compressed File
 * @returns {Promise<File>}
 */
export async function compressImageToWebp(file, outputName = 'poi_photo.webp') {
  if (!file || !file.type?.startsWith('image/')) {
    return file
  }

  let bitmap = null
  let objectUrl = null

  try {
    let sourceWidth = 0
    let sourceHeight = 0
    let drawSource = null

    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file)
      sourceWidth = bitmap.width
      sourceHeight = bitmap.height
      drawSource = bitmap
    } else {
      objectUrl = URL.createObjectURL(file)
      const img = await new Promise((resolve, reject) => {
        const el = new Image()
        el.onload = () => resolve(el)
        el.onerror = () => reject(new Error('Image decode failed'))
        el.src = objectUrl
      })
      sourceWidth = img.naturalWidth || img.width
      sourceHeight = img.naturalHeight || img.height
      drawSource = img
    }

    if (!sourceWidth || !sourceHeight) return file

    // Scale down proportionally if either edge exceeds MAX_DIMENSION
    const scale = Math.min(1, MAX_DIMENSION / Math.max(sourceWidth, sourceHeight))
    const targetW = Math.max(1, Math.round(sourceWidth * scale))
    const targetH = Math.max(1, Math.round(sourceHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) return file

    ctx.drawImage(drawSource, 0, 0, targetW, targetH)

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY),
    )

    if (!blob || blob.size === 0) return file
    // Only replace if compressed output is actually smaller than the original
    if (blob.size >= file.size && file.type === 'image/webp') return file

    return new File([blob], outputName, { type: 'image/webp' })
  } catch (err) {
    console.warn('Image compression skipped, uploading original file:', err)
    return file
  } finally {
    bitmap?.close?.()
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  }
}
