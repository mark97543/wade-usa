/**
 * PocketBase data service for After-Action Reviews (`ride_aars` collection).
 * One unified collection serves BOTH Rides (`ride` relation) and POIs (`poi_aars` relation).
 *
 * Exact PocketBase collection columns:
 *  - id (system), created (autodate), updated (autodate)
 *  - ride (relation -> rides, optional when reviewing a POI)
 *  - poi_aars (relation -> pois, optional when reviewing a Ride)
 *  - user (relation -> users, required)
 *  - rating (number 1..5, required)
 *  - condtion (select: Clear | Caution | Closed — exact DB spelling)
 *  - ridden_date (date, optional)
 *  - body (plain text / Markdown, required)
 *  - photo (file, optional single image)
 */
import { pb } from '../lib/pb'

export const AAR_CONDITIONS = ['Clear', 'Caution', 'Closed']

export const RATING_FILTER_OPTIONS = [
  { value: '', label: 'Any Rating' },
  { value: 'reviewed', label: 'Peer-Reviewed Only' },
  { value: '4', label: '4★ & Up' },
  { value: '3', label: '3★ & Up' },
  { value: '2', label: '2★ & Up' },
]

/**
 * Evaluate whether a ride/POI summary satisfies a selected star-rating filter.
 */
export function matchesRatingFilter(summary, ratingFilter) {
  if (!ratingFilter) return true
  if (ratingFilter === 'reviewed') {
    return (summary?.reviewCount || 0) > 0
  }
  const minStars = Number(ratingFilter)
  if (!Number.isFinite(minStars)) return true
  return (summary?.avgRating || 0) >= minStars
}

/**
 * Sort records by highest peer star rating (tie-breaking by review count, then newest).
 */
export function sortByHighestRated(items, summaries) {
  return [...items].sort((a, b) => {
    const sA = summaries.get(a.id)
    const sB = summaries.get(b.id)
    const diff = (sB?.avgRating || 0) - (sA?.avgRating || 0)
    if (diff !== 0) return diff
    const countDiff = (sB?.reviewCount || 0) - (sA?.reviewCount || 0)
    if (countDiff !== 0) return countDiff
    return new Date(b.created || 0).getTime() - new Date(a.created || 0).getTime()
  })
}

/**
 * Compute peer-review summary stats from a list of AAR records (assumed newest-first).
 * Uses each unique rider's *most recent* rating when averaging so seasonal repeat reports
 * update road intel without double-counting the same rider's star vote.
 *
 * @param {Array<object>} aars - AAR records sorted newest-first
 * @param {string} [ownerUserId=''] - Creator's user ID for peer-verification check
 * @returns {{
 *   avgRating: number | null,
 *   reviewCount: number,
 *   uniqueRiders: number,
 *   peerVerified: boolean,
 *   latestCondition: { status: string, date: string } | null
 * }}
 */
export function summarizeAars(aars = [], ownerUserId = '') {
  if (!Array.isArray(aars) || aars.length === 0) {
    return {
      avgRating: null,
      reviewCount: 0,
      uniqueRiders: 0,
      peerVerified: false,
      latestCondition: null,
    }
  }

  // Sort copy newest-first by ridden_date || created so latest vote/condition always wins
  const sorted = [...aars].sort((a, b) => {
    const tA = new Date(a.created || a.ridden_date || 0).getTime()
    const tB = new Date(b.created || b.ridden_date || 0).getTime()
    return tB - tA
  })

  const latestRatingByUser = new Map()
  let peerVerified = false
  let latestCondition = null

  for (const aar of sorted) {
    const uid = aar.user || aar.id
    const numRating = Number(aar.rating)
    if (!latestRatingByUser.has(uid) && numRating >= 1 && numRating <= 5) {
      latestRatingByUser.set(uid, numRating)
    }

    if (ownerUserId && aar.user && aar.user !== ownerUserId) {
      peerVerified = true
    }

    if (!latestCondition && aar.condtion) {
      latestCondition = {
        status: aar.condtion,
        date: aar.ridden_date || aar.created || '',
      }
    }
  }

  const ratings = Array.from(latestRatingByUser.values())
  const avgRating =
    ratings.length > 0
      ? Math.round(
          (ratings.reduce((sum, r) => sum + r, 0) / ratings.length) * 10,
        ) / 10
      : null

  return {
    avgRating,
    reviewCount: sorted.length,
    uniqueRiders: latestRatingByUser.size,
    peerVerified,
    latestCondition,
  }
}

/**
 * Fetch all AARs for a specific Ride or POI, newest first, with expanded rider info.
 *
 * @param {{ rideId?: string, poiId?: string }} target
 * @returns {Promise<Array<object>>}
 */
export async function getAarsForTarget({ rideId = '', poiId = '' }) {
  if (!rideId && !poiId) return []
  try {
    const filter = rideId
      ? pb.filter('ride = {:id}', { id: rideId })
      : pb.filter('poi_aars = {:id}', { id: poiId })

    return await pb.collection('ride_aars').getFullList({
      filter,
      sort: '-created',
      expand: 'user',
    })
  } catch (error) {
    console.error('Error fetching AARs:', error)
    return []
  }
}

/**
 * Fetch lightweight AAR rows across all Rides or all POIs and build a `Map<id, summary>`
 * for directory star badges, star-rating filters, and "Highest Rated" sorting.
 *
 * @param {'ride' | 'poi'} targetType
 * @returns {Promise<Map<string, ReturnType<typeof summarizeAars>>>}
 */
export async function getRatingSummaries(targetType = 'ride') {
  const field = targetType === 'poi' ? 'poi_aars' : 'ride'
  const grouped = new Map()

  try {
    const rows = await pb.collection('ride_aars').getFullList({
      filter: `${field} != ""`,
      sort: '-created',
      fields: `id,${field},user,rating,condtion,ridden_date,created`,
    })

    for (const row of rows) {
      const targetId = row[field]
      if (!targetId) continue
      if (!grouped.has(targetId)) grouped.set(targetId, [])
      grouped.get(targetId).push(row)
    }

    const summaries = new Map()
    grouped.forEach((items, targetId) => {
      summaries.set(targetId, summarizeAars(items))
    })
    return summaries
  } catch (error) {
    console.error('Error fetching rating summaries:', error)
    return new Map()
  }
}

/**
 * Create a new AAR attached to either a Ride (`rideId`) or a POI (`poiId`).
 * Uses multipart FormData to support optional compressed WebP road-condition photos.
 *
 * @param {{
 *   rideId?: string,
 *   poiId?: string,
 *   rating: number,
 *   condition: string,
 *   riddenDate?: string,
 *   body: string,
 *   photo?: File | null
 * }} payload
 * @returns {Promise<object>}
 */
export async function createAar({
  rideId = '',
  poiId = '',
  rating,
  condition = 'Clear',
  riddenDate = '',
  body,
  photo = null,
}) {
  const formData = new FormData()
  if (rideId) formData.append('ride', rideId)
  if (poiId) formData.append('poi_aars', poiId)
  formData.append('user', pb.authStore.record?.id || '')
  formData.append('rating', String(Math.min(5, Math.max(1, Number(rating) || 5))))
  formData.append('condtion', condition || 'Clear')
  if (riddenDate) {
    // PocketBase date columns accept ISO date strings (YYYY-MM-DD 00:00:00.000Z)
    formData.append('ridden_date', `${riddenDate} 12:00:00.000Z`)
  }
  formData.append('body', (body || '').trim())
  if (photo) {
    formData.append('photo', photo)
  }

  return await pb.collection('ride_aars').create(formData, {
    expand: 'user',
  })
}

/**
 * Update an existing AAR record (owner-only). Preserves existing photo unless a new
 * `photo` File is provided or `removePhoto` is explicitly true.
 *
 * @param {string} id
 * @param {{
 *   rating: number,
 *   condition: string,
 *   riddenDate?: string,
 *   body: string,
 *   photo?: File | null,
 *   removePhoto?: boolean
 * }} updates
 * @returns {Promise<object>}
 */
export async function updateAar(
  id,
  { rating, condition = 'Clear', riddenDate = '', body, photo = null, removePhoto = false },
) {
  const formData = new FormData()
  formData.append('rating', String(Math.min(5, Math.max(1, Number(rating) || 5))))
  formData.append('condtion', condition || 'Clear')
  formData.append(
    'ridden_date',
    riddenDate ? `${riddenDate} 12:00:00.000Z` : '',
  )
  formData.append('body', (body || '').trim())

  if (photo) {
    formData.append('photo', photo)
  } else if (removePhoto) {
    formData.append('photo', '')
  }

  return await pb.collection('ride_aars').update(id, formData, {
    expand: 'user',
  })
}

/**
 * Permanently delete an AAR record (owner-only via PocketBase Delete rule).
 * @param {string} id
 */
export async function deleteAar(id) {
  return await pb.collection('ride_aars').delete(id)
}
