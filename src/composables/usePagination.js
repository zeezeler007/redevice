import { computed, ref, toValue, watch } from 'vue'

// Client-side pagination for lists already in memory.
export function usePagination(items, pageSize = 10) {
  const page = ref(1)
  const total = computed(() => toValue(items)?.length || 0)
  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / toValue(pageSize))))
  const pageItems = computed(() => {
    const size = toValue(pageSize)
    return (toValue(items) || []).slice((page.value - 1) * size, page.value * size)
  })

  // Stay in range when the list shrinks (e.g. after filtering or deleting).
  watch(pageCount, (count) => {
    if (page.value > count) page.value = count
  })

  return { page, total, pageCount, pageItems }
}
