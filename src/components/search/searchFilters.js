import { NETWORK_LOCKS, brandBySlug, deviceTypeLabel, modelsFor } from '@/config/catalog'
import { GRADES } from '@/config/grades'
import { formatMoney } from '@/utils/format'

// URL schema for /search (see useQueryFilters).
export const SEARCH_SCHEMA = {
  q: { type: 'string' },
  device: { type: 'array' },
  brand: { type: 'array' },
  model: { type: 'array' },
  storage: { type: 'array' },
  grade: { type: 'array' },
  type: { type: 'string' },
  minPrice: { type: 'number' },
  maxPrice: { type: 'number' },
  faults: { type: 'array' },
  lock: { type: 'array' },
  sort: { type: 'string', default: 'newest', ui: false },
  page: { type: 'number', default: 1, ui: false },
}

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'ending_soon', label: 'Ending soon' },
  { value: 'best_deals', label: 'Best deals' },
]

const lockLabel = (v) => NETWORK_LOCKS.find((n) => n.value === v)?.label || v
const faultLabel = (v) => (v === 'none' ? 'No faults' : v === 'any' ? 'Has faults' : v)

// Removable chips for the active filters: [{ key, value, label }]
export function activeChips(filters) {
  const chips = []
  const each = (key, label) => filters[key].forEach((value) => chips.push({ key, value, label: label(value) }))
  each('device', (v) => deviceTypeLabel(v, { plural: true }))
  each('brand', (v) => brandBySlug(v)?.name || v)
  each('model', (v) => v)
  each('storage', (v) => v)
  each('grade', (v) => GRADES[v]?.label || v)
  if (filters.type) chips.push({ key: 'type', value: filters.type, label: filters.type === 'auction' ? 'Auctions' : 'Buy now' })
  if (filters.minPrice !== null || filters.maxPrice !== null) {
    const min = filters.minPrice !== null ? formatMoney(filters.minPrice) : 'Any'
    const max = filters.maxPrice !== null ? formatMoney(filters.maxPrice) : 'Any'
    chips.push({ key: 'price', value: null, label: `${min} – ${max}` })
  }
  each('faults', faultLabel)
  each('lock', lockLabel)
  return chips
}

// Patch that removes one chip.
export function removeChip(filters, chip) {
  if (chip.key === 'price') return { minPrice: null, maxPrice: null }
  if (chip.key === 'type') return { type: '' }
  const next = { [chip.key]: filters[chip.key].filter((v) => v !== chip.value) }
  // Dropping a brand also drops that brand's models.
  if (chip.key === 'brand') {
    const models = modelsFor(chip.value)
    next.model = filters.model.filter((m) => !models.includes(m))
  }
  return next
}

export function pageTitle(filters) {
  if (filters.q) return `“${filters.q}”`
  if (filters.type === 'auction') return 'Live auctions'
  if (filters.grade.length === 1 && filters.grade[0] === 'PARTS') return 'Damaged & parts'
  if (filters.model.length === 1) return filters.model[0]
  if (filters.brand.length === 1) return brandBySlug(filters.brand[0])?.name || 'All devices'
  if (filters.device.length === 1) return deviceTypeLabel(filters.device[0], { plural: true })
  return 'All devices'
}
