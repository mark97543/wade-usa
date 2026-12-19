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
 * Fetch a paginated list of rides (newest first) with the `user` relation expanded
 * so cards can display each rider's username.
 * PocketBase List API rules (`public = true || user = @request.auth.id`) enforce
 * private route visibility automatically on the server.
 *
 * @param {number} [page=1] - 1-based page number
 * @param {number} [perPage=9] - Rides per page (multiples of 3 fill the 3-column grid evenly)
 * @returns {Promise<{ items: Array, page: number, totalPages: number, totalItems: number }>}
 */
export async function getRides(page = 1, perPage = 9) {
    try {
        const result = await pb.collection('rides').getList(page, perPage, {
            sort: '-created',
            expand: 'user',
        })
        return result
    } catch (error) {
        console.error('Error fetching rides:', error)
        return { items: [], page: 1, totalPages: 1, totalItems: 0 }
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
 * Fetch all public rides with only the lightweight fields needed to plot routes on
 * the interactive Rides Map (`polyline`, `stops` fallback, `distance`, `states`,
 * `thumbnail`, and expanded rider handle). Avoids pulling full Markdown bodies.
 *
 * @returns {Promise<Array>} Lightweight public ride records ready for map rendering
 */
export async function getMapRides() {
    try {
        return await pb.collection('rides').getFullList({
            filter: 'public = true',
            sort: '-created',
            expand: 'user',
            fields: 'id,collectionId,collectionName,name,distance,states,polyline,stops,thumbnail,created,expand.user.username',
        })
    } catch (error) {
        console.error('Error fetching map rides:', error)
        return []
    }
}