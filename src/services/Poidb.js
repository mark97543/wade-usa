/**
 * PocketBase data service for the `pois` collection (Motorcycle Points of Interest).
 *
 * Collection columns:
 *  - id (system), created (autodate), updated (autodate)
 *  - name (plain text, required)
 *  - category (select: Fuel | Food | Scenic | Camp | Hotel | Shop | Landmark | Hazard)
 *  - state (select: 2-letter US state code)
 *  - lat (number, required)
 *  - lng (number, required)
 *  - website (url, optional)
 *  - photo (file, optional single image)
 *  - notes (plain text / Markdown)
 *  - user (relation -> users)
 */
import { pb } from '../lib/pb'

/**
 * Ensure user-typed website strings include an `http://` or `https://` scheme so
 * PocketBase's URL field validator accepts shorthand inputs like `redlodgecafe.com`.
 *
 * @param {string} raw
 * @returns {string}
 */
export function normalizeWebsiteUrl(raw) {
  const trimmed = (raw || '').trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

/**
 * Build a parameterized PocketBase filter expression shared by `getPois()` and `getMapPois()`.
 * Supports:
 *  - `category`: exact category value (e.g. 'Fuel', 'Hazard')
 *  - `state`: 2-letter US state code (e.g. 'ID')
 *  - `search`: space-separated terms matched case-insensitively across `name`, `notes`, and `website`
 *
 * @param {object} [filters={}]
 * @returns {string}
 */
function buildPoisFilter(filters = {}) {
  const { search = '', state = '', category = '' } = filters
  const clauses = []
  const params = {}

  if (category) {
    clauses.push('category = {:category}')
    params.category = category
  }

  if (state) {
    // `?~` matches cleanly whether the PocketBase `state` field is single- or multi-select
    clauses.push('state ?~ {:state}')
    params.state = state
  }

  const terms = search
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6)

  terms.forEach((term, idx) => {
    const key = `q${idx}`
    clauses.push(`(name ~ {:${key}} || notes ~ {:${key}} || website ~ {:${key}})`)
    params[key] = term
  })

  if (clauses.length === 0) return ''
  return pb.filter(clauses.join(' && '), params)
}

const ALLOWED_POI_SORTS = new Set(['-created', 'name', '-name'])

/**
 * Create a new POI record using FormData (required whenever a `photo` File is attached).
 *
 * @param {{
 *   name: string,
 *   category: string,
 *   state?: string,
 *   lat: number | string,
 *   lng: number | string,
 *   website?: string,
 *   photo?: File | null,
 *   notes?: string
 * }} payload
 * @returns {Promise<object>} Newly created PocketBase POI record
 */
export async function createPoi({
  name,
  category,
  state = '',
  lat,
  lng,
  website = '',
  photo = null,
  notes = '',
}) {
  const formData = new FormData()
  formData.append('name', name.trim())
  formData.append('category', category)
  formData.append('state', state || '')
  formData.append('lat', String(Number(lat)))
  formData.append('lng', String(Number(lng)))
  formData.append('website', normalizeWebsiteUrl(website))
  formData.append('notes', notes || '')
  formData.append('user', pb.authStore.record?.id || '')

  if (photo) {
    formData.append('photo', photo)
  }

  return await pb.collection('pois').create(formData)
}

/**
 * Fetch a paginated, optionally filtered list of POIs with expanded rider handles.
 *
 * @param {number} [page=1]
 * @param {number} [perPage=9]
 * @param {object} [filters={}] - `{ search, state, category, sort }`
 * @returns {Promise<{ items: Array, page: number, totalPages: number, totalItems: number }>}
 */
export async function getPois(page = 1, perPage = 9, filters = {}) {
  try {
    const sort = ALLOWED_POI_SORTS.has(filters.sort) ? filters.sort : '-created'
    const filter = buildPoisFilter(filters)
    const options = {
      sort,
      expand: 'user',
    }
    if (filter) options.filter = filter

    return await pb.collection('pois').getList(page, perPage, options)
  } catch (error) {
    console.error('Error fetching POIs:', error)
    return { items: [], page: 1, totalPages: 1, totalItems: 0 }
  }
}

/**
 * Fetch all POIs matching server-side filters (used when filtering or sorting by
 * live peer AAR star ratings so client-side rating pagination stays accurate).
 *
 * @param {object} [filters={}]
 * @returns {Promise<Array>}
 */
export async function getAllFilteredPois(filters = {}) {
  try {
    const sort = ALLOWED_POI_SORTS.has(filters.sort) ? filters.sort : '-created'
    const filter = buildPoisFilter(filters)
    const options = {
      sort,
      expand: 'user',
    }
    if (filter) options.filter = filter

    return await pb.collection('pois').getFullList(options)
  } catch (error) {
    console.error('Error fetching filtered POIs:', error)
    return []
  }
}

/**
 * Fetch all POIs matching `filters` with only the lightweight fields needed to plot pins
 * on the interactive POIs Map and the optional POI overlay on `RidesMap`.
 *
 * @param {object} [filters={}] - `{ search, state, category }`
 * @returns {Promise<Array>}
 */
export async function getMapPois(filters = {}) {
  try {
    const filter = buildPoisFilter(filters)
    const options = {
      sort: '-created',
      expand: 'user',
      fields:
        'id,collectionId,collectionName,name,category,state,lat,lng,website,photo,created,expand.user.username',
    }
    if (filter) options.filter = filter

    return await pb.collection('pois').getFullList(options)
  } catch (error) {
    console.error('Error fetching map POIs:', error)
    return []
  }
}

/**
 * Fetch a single POI record by ID with expanded rider info.
 *
 * @param {string} id
 * @returns {Promise<object>}
 */
export async function getPoiById(id) {
  return await pb.collection('pois').getOne(id, {
    expand: 'user',
  })
}

/**
 * Update an existing POI record via FormData. Preserves the existing photo unless
 * a replacement `photo` File is uploaded or `removePhoto` is explicitly true.
 *
 * @param {string} id
 * @param {{
 *   name: string,
 *   category: string,
 *   state?: string,
 *   lat: number | string,
 *   lng: number | string,
 *   website?: string,
 *   photo?: File | null,
 *   removePhoto?: boolean,
 *   notes?: string
 * }} updates
 * @returns {Promise<object>}
 */
export async function updatePoi(
  id,
  {
    name,
    category,
    state = '',
    lat,
    lng,
    website = '',
    photo = null,
    removePhoto = false,
    notes = '',
  },
) {
  const formData = new FormData()
  formData.append('name', name.trim())
  formData.append('category', category)
  formData.append('state', state || '')
  formData.append('lat', String(Number(lat)))
  formData.append('lng', String(Number(lng)))
  formData.append('website', normalizeWebsiteUrl(website))
  formData.append('notes', notes || '')

  if (photo) {
    formData.append('photo', photo)
  } else if (removePhoto) {
    // Clearing a single-file field in PocketBase FormData requires an empty string
    formData.append('photo', '')
  }

  return await pb.collection('pois').update(id, formData)
}

/**
 * Permanently delete a POI record (and its attached photo) by ID.
 * PocketBase Delete API rules enforce owner-only deletion on the server.
 *
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function deletePoi(id) {
  return await pb.collection('pois').delete(id)
}
