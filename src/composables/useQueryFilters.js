import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/**
 * Two-way sync between filters and the URL query string.
 *
 * const { filters, update, clear, activeCount } = useQueryFilters({
 *   q: { type: 'string' },
 *   grade: { type: 'array' },
 *   minPrice: { type: 'number' },
 *   sort: { type: 'string', default: 'newest', ui: false },
 *   page: { type: 'number', default: 1, ui: false },
 * })
 *
 * `ui: false` keys don't count as active filters and survive clear().
 */
export function useQueryFilters(schema) {
  const route = useRoute()
  const router = useRouter()

  function parse(raw, def) {
    const value = Array.isArray(raw) ? raw[0] : raw
    if (def.type === 'array') return value ? String(value).split(',').filter(Boolean) : []
    if (def.type === 'number') {
      const n = Number(value)
      return value === undefined || value === '' || Number.isNaN(n) ? (def.default ?? null) : n
    }
    return value ?? def.default ?? ''
  }

  const filters = computed(() =>
    Object.fromEntries(Object.entries(schema).map(([key, def]) => [key, parse(route.query[key], def)])),
  )

  function isEmpty(value, def) {
    if (Array.isArray(value)) return value.length === 0
    return value === null || value === undefined || value === '' || value === def.default
  }

  function serialize(values) {
    const query = {}
    Object.entries(schema).forEach(([key, def]) => {
      const value = values[key]
      if (isEmpty(value, def)) return
      query[key] = Array.isArray(value) ? value.join(',') : String(value)
    })
    return query
  }

  /** Merge a patch into the current filters. Changing anything but `page` goes back to page 1. */
  function update(patch) {
    const next = { ...filters.value, ...patch }
    if (!('page' in patch) && 'page' in schema) next.page = schema.page.default ?? 1
    return router.push({ path: route.path, query: serialize(next) })
  }

  /** Clear every UI filter (keeps sort and the search text unless asked). */
  function clear({ keepSearch = true } = {}) {
    const next = { ...filters.value }
    Object.entries(schema).forEach(([key, def]) => {
      if (def.ui === false || (keepSearch && key === 'q')) return
      next[key] = def.type === 'array' ? [] : (def.default ?? null)
    })
    if ('page' in schema) next.page = schema.page.default ?? 1
    return router.push({ path: route.path, query: serialize(next) })
  }

  const activeCount = computed(() =>
    Object.entries(schema).reduce((count, [key, def]) => {
      if (def.ui === false || key === 'q') return count
      const value = filters.value[key]
      if (Array.isArray(value)) return count + value.length
      return count + (isEmpty(value, def) ? 0 : 1)
    }, 0),
  )

  return { filters, update, clear, activeCount, serialize }
}
