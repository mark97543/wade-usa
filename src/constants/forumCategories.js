/**
 * Single source of truth for Forum categories.
 * Each `id` MUST match the exact Select option values configured on the
 * `category` field of the `forum_threads` collection in PocketBase.
 */
export const CATEGORIES = [
    { id: 'route-reports', label: 'Route Reports', description: 'Reports of recent trips and routes' },
    { id: 'trip-planning', label: 'Trip Planning', description: 'Discuss route options, ask for recommendations, and share your travel plans.' },
    { id: 'gear-and-luggage', label: 'Gear & Luggage', description: 'Share tips, ask questions, and reviews about bikes, bags, and camping equipment.' },
    { id: 'website-feedback', label: 'Website Feedback', description: 'Share feedback, suggest improvements, and report any issues you encounter while using the website.' },
    { id: 'campfire', label: 'Campfire', description: 'General Discussion' }
]

/**
 * Look up a forum category metadata object by its URL slug / PocketBase value.
 * @param {string} id - Category slug (e.g. 'campfire')
 * @returns {{ id: string, label: string, description: string } | undefined}
 */
export function getCategoryById(id) {
    return CATEGORIES.find((c) => c.id === id)
}
