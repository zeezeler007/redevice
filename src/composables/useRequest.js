import { ref, shallowRef } from 'vue'

// Wraps an async service call with loading / error state.
// Responses from superseded calls are ignored, so fast filter changes can't show stale data.
export function useRequest(fn, { immediate = false, initialData = null } = {}) {
  const data = shallowRef(initialData)
  const loading = ref(immediate)
  const error = ref(null)
  let latest = 0

  async function run(...args) {
    const id = ++latest
    loading.value = true
    error.value = null
    try {
      const result = await fn(...args)
      if (id === latest) data.value = result
      return result
    } catch (err) {
      if (id === latest) error.value = err
      return undefined
    } finally {
      if (id === latest) loading.value = false
    }
  }

  if (immediate) run()

  return { data, loading, error, run }
}
