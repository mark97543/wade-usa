/**
 * Shared Motorcycle POI category metadata matching PocketBase's `pois.category` Select options.
 * Centralizes display colors and helper hints for filters, badges, cards, and MapLibre pins.
 */
export const POI_CATEGORIES = [
  {
    value: 'Fuel',
    label: 'Fuel',
    color: '#f59e0b',
    hint: 'Remote gas, non-ethanol 91+, or 24/7 fuel stops',
  },
  {
    value: 'Food',
    label: 'Food',
    color: '#fb7185',
    hint: 'Rider-friendly diners, cafes, bakeries & pit stops',
  },
  {
    value: 'Scenic',
    label: 'Scenic',
    color: '#22c55e',
    hint: 'Overlooks, mountain passes & photo pullouts',
  },
  {
    value: 'Camp',
    label: 'Camp',
    color: '#14b8a6',
    hint: 'Moto camping, dispersed sites & campgrounds',
  },
  {
    value: 'Hotel',
    label: 'Hotel',
    color: '#38bdf8',
    hint: 'Moto-friendly motels, cabins & lodges',
  },
  {
    value: 'Shop',
    label: 'Shop',
    color: '#a855f7',
    hint: 'Indie mechanics, tire shops & gear rescue',
  },
  {
    value: 'Landmark',
    label: 'Landmark',
    color: '#eab308',
    hint: 'Historic markers, museums & roadside oddities',
  },
  {
    value: 'Hazard',
    label: 'Hazard',
    color: '#ef4444',
    hint: 'Loose gravel, blind turns, wildlife or seasonal road alerts',
  },
]

const CATEGORY_MAP = new Map(POI_CATEGORIES.map((cat) => [cat.value, cat]))

/**
 * Look up display metadata for a POI category value (falls back gracefully to Ignition Amber).
 * @param {string} value
 * @returns {{ value: string, label: string, color: string, hint: string }}
 */
export function getPoiCategoryMeta(value) {
  return (
    CATEGORY_MAP.get(value) || {
      value: value || 'Landmark',
      label: value || 'POI',
      color: '#f97316',
      hint: '',
    }
  )
}
