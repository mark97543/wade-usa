/**
 * PocketBase data service for the `rides` collection (routes, GPX files & thumbnails).
 *
 * Collection columns:
 *  - id (system), created (autodate), updated (autodate)
 *  - name (plain text, unique index)
 *  - user (relation -> users)
 *  - body (plain text route description)
 *  - gpx_file (file, raw uploaded .gpx)
 *  - stops (json array of parsed { name, lat, lng, kind } points)
 *  - thumbnail (file, auto-generated 640x360 OpenStreetMap route image)
 *  - states (multi-select US state codes)
 *  - public (bool: true = public directory, false = personal private garage)
 *  - distance (number, total route length in miles)
 *  - polyline (plain text, Google-encoded route polyline for map rendering)
 */
import { pb } from '../lib/pb'

/**
 * Create a new ride record using FormData (required whenever File fields are attached).
 * Throws PocketBase ClientResponseError on validation/unique-index failure so the caller
 * can display specific field errors (e.g. `err.response.data.name.code === 'validation_not_unique'`).
 *
 * @param {string} name - Ride title (trimmed before save)
 * @param {File | null} gpxFile - Raw uploaded .gpx file
 * @param {Array<{ name: string, lat: number, lng: number, kind: string }>} [stops=[]] - Parsed stops/shaping points
 * @param {string} [body=''] - Route description & road notes
 * @param {File | null} [thumbnail=null] - Generated map thumbnail image
 * @param {string[]} [states=[]] - Two-letter US state codes passed through
 * @param {boolean} [isPublic=true] - Whether the ride is publicly visible
 * @param {number | string} [distance=0] - Total route distance in miles
 * @returns {Promise<object>} Newly created PocketBase ride record
 */
export async function createRide(
    name,
    gpxFile,
    stops = [],
    body = '',
    thumbnail = null,
    states = [],
    isPublic = true,
    distance = 0,
    polyline = '',
) {
    // PocketBase SDK automatically handles multipart/form-data when passed a FormData instance
    const formData = new FormData()
    formData.append('name', name.trim())
    formData.append('user', pb.authStore.record?.id)
    formData.append('stops', JSON.stringify(stops)) // JSON columns must be stringified in FormData
    formData.append('body', body)
    formData.append('public', String(Boolean(isPublic)))
    formData.append('distance', String(Number(distance) || 0))
    formData.append('polyline', polyline || '')

    // Multi-select fields in FormData expect one entry per selected value under the same key
    states.forEach((st) => {
        formData.append('states', st)
    })

    if (gpxFile) {
        formData.append('gpx_file', gpxFile)
    }
    if (thumbnail) {
        formData.append('thumbnail', thumbnail)
    }

    const record = await pb.collection('rides').create(formData)
    return record
}



/**
 * Build a parameterized PocketBase filter expression shared by `getRides()` and `getMapRides()`.
 * Supports:
 *  - `visibility`: `'public'` (default), `'private'` (caller's own), or `'all'` (public + caller's own)
 *  - `state`: 2-letter US state code matched against the multi-select `states` column
 *  - `distance`: `'under-100' | '100-250' | '250-500' | '500-plus'`
 *  - `search`: space-separated terms matched case-insensitively across `name`, `body`, and `stops`
 *
 * @param {object} [filters={}]
 * @returns {string} Safe PocketBase filter string
 */
function buildRidesFilter(filters = {}) {
    const {
        search = '',
        state = '',
        distance = '',
        visibility = 'public',
    } = filters

    const clauses = []
    const params = {}
    const authUserId = pb.authStore.record?.id

    // Visibility scope (server API rules also enforce `public = true || user = @request.auth.id`)
    if (visibility === 'private' && authUserId) {
        clauses.push('public = false && user = {:authUid}')
        params.authUid = authUserId
    } else if (visibility === 'all' && authUserId) {
        clauses.push('(public = true || user = {:authUid})')
        params.authUid = authUserId
    } else {
        clauses.push('public = true')
    }

    // Location (US state multi-select)
    if (state) {
        clauses.push('states ?~ {:state}')
        params.state = state
    }

    // Distance range (miles)
    if (distance === 'under-100') {
        clauses.push('distance < 100')
    } else if (distance === '100-250') {
        clauses.push('distance >= 100 && distance <= 250')
    } else if (distance === '250-500') {
        clauses.push('distance > 250 && distance <= 500')
    } else if (distance === '500-plus') {
        clauses.push('distance > 500')
    }

    // Full-text search across title, Markdown body, and stop names (AND across terms)
    const terms = search
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 6)

    terms.forEach((term, idx) => {
        const key = `q${idx}`
        clauses.push(`(name ~ {:${key}} || body ~ {:${key}} || stops ~ {:${key}})`)
        params[key] = term
    })

    return pb.filter(clauses.join(' && '), params)
}

const ALLOWED_RIDE_SORTS = new Set(['-created', 'distance', '-distance'])

/**
 * Fetch a paginated, optionally filtered list of rides with the `user` relation expanded
 * so cards can display each rider's username.
 *
 * @param {number} [page=1] - 1-based page number
 * @param {number} [perPage=9] - Rides per page (multiples of 3 fill the 3-column grid evenly)
 * @param {object} [filters={}] - Optional `{ search, state, distance, visibility, sort }`
 * @returns {Promise<{ items: Array, page: number, totalPages: number, totalItems: number }>}
 */
export async function getRides(page = 1, perPage = 9, filters = {}) {
    try {
        const sort = ALLOWED_RIDE_SORTS.has(filters.sort) ? filters.sort : '-created'
        const result = await pb.collection('rides').getList(page, perPage, {
            filter: buildRidesFilter(filters),
            sort,
            expand: 'user',
        })
        return result
    } catch (error) {
        console.error('Error fetching rides:', error)
        return { items: [], page: 1, totalPages: 1, totalItems: 0 }
    }
}

/**
 * Fetch all rides matching server-side filters (used when filtering or sorting by
 * live peer AAR star ratings so client-side rating pagination stays accurate).
 *
 * @param {object} [filters={}]
 * @returns {Promise<Array>}
 */
export async function getAllFilteredRides(filters = {}) {
    try {
        const sort = ALLOWED_RIDE_SORTS.has(filters.sort) ? filters.sort : '-created'
        return await pb.collection('rides').getFullList({
            filter: buildRidesFilter(filters),
            sort,
            expand: 'user',
        })
    } catch (error) {
        console.error('Error fetching filtered rides:', error)
        return []
    }
}

/**
 * Fetch a single ride by its unique ID (used for the detail page).
 * This is not public; users must be authenticated to view ride details.
 *
 * @param {string} id - Ride record ID
 * @returns {Promise<object>} Single ride record with all fields and expanded relations
 * @throws {ClientResponseError} If the ride is not found or user is unauthorized
 */
export async function getRideById(id) {
    // Pass id, expand user
    const result = await pb.collection('rides').getOne(id, {
        expand: 'user',
    })
    return result
}

/**
 * Update an existing ride record via FormData.
 * Only replaces `gpx_file`, `thumbnail`, `stops`, and `distance` when a new GPX file
 * is uploaded, preserving existing files and route data during text/state/visibility edits.
 *
 * @param {string} id - PocketBase ride record ID
 * @param {{
 *   name: string,
 *   body?: string,
 *   states?: string[],
 *   isPublic?: boolean,
 *   gpxFile?: File | null,
 *   stops?: Array,
 *   thumbnail?: File | null,
 *   distance?: number | string
 * }} updates
 * @returns {Promise<object>} Updated PocketBase ride record
 */
export async function updateRide(
    id,
    {
        name,
        body = '',
        states = [],
        isPublic = true,
        gpxFile = null,
        stops = [],
        thumbnail = null,
        distance = 0,
        polyline = '',
    },
) {
    const formData = new FormData()
    formData.append('name', name.trim())
    formData.append('body', body)
    formData.append('public', String(Boolean(isPublic)))

    // In PocketBase FormData, an empty string clears a multi-select; otherwise append each value
    if (states.length === 0) {
        formData.append('states', '')
    } else {
        states.forEach((st) => {
            formData.append('states', st)
        })
    }

    // Only overwrite route files & parsed GPX metrics when the rider uploads a replacement GPX
    if (gpxFile) {
        formData.append('gpx_file', gpxFile)
        formData.append('stops', JSON.stringify(stops))
        formData.append('distance', String(Number(distance) || 0))
        formData.append('polyline', polyline || '')
        if (thumbnail) {
            formData.append('thumbnail', thumbnail)
        }
    }

    const record = await pb.collection('rides').update(id, formData)
    return record
}

/**
 * Permanently delete a ride record (and its attached GPX/thumbnail files) by ID.
 * PocketBase Delete API rules enforce owner-only deletion on the server.
 *
 * @param {string} id - PocketBase ride record ID
 * @returns {Promise<boolean>}
 */
export async function deleteRide(id) {
    return await pb.collection('rides').delete(id)
}

/**
 * Fetch all rides (both public and private) created by a specific rider,
 * along with total route count and summed miles for their MemberHome garage.
 *
 * @param {string} userId - PocketBase `users` record ID
 * @returns {Promise<{ rides: Array, totalRides: number, totalMiles: number }>}
 */
export async function getUserRides(userId) {
    if (!userId) {
        return { rides: [], totalRides: 0, totalMiles: 0 }
    }
    try {
        const rides = await pb.collection('rides').getFullList({
            filter: pb.filter('user = {:uid}', { uid: userId }),
            sort: '-created',
        })
        const totalMiles = Math.round(
            rides.reduce((sum, r) => sum + (Number(r.distance) || 0), 0),
        )
        return {
            rides,
            totalRides: rides.length,
            totalMiles,
        }
    } catch (error) {
        console.error('Error fetching user rides:', error)
        return { rides: [], totalRides: 0, totalMiles: 0 }
    }
}

/**
 * Fetch all rides matching `filters` with only the lightweight fields needed to plot routes on
 * the interactive Rides Map (`polyline`, `stops` fallback, `distance`, `states`,
 * `thumbnail`, and expanded rider handle). Avoids pulling full Markdown bodies.
 *
 * @param {object} [filters={}] - Optional `{ search, state, distance, visibility }`
 * @returns {Promise<Array>} Lightweight ride records ready for map rendering
 */
export async function getMapRides(filters = {}) {
    try {
        return await pb.collection('rides').getFullList({
            filter: buildRidesFilter(filters),
            sort: '-created',
            expand: 'user',
            fields: 'id,collectionId,collectionName,name,distance,states,polyline,stops,thumbnail,public,created,expand.user.username',
        })
    } catch (error) {
        console.error('Error fetching map rides:', error)
        return []
    }
}