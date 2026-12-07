import { computed } from 'vue'
import { useRoute } from 'vue-router'

// "Sign in" link that brings the user back to the page they were on.
export function useSignInLink() {
  const route = useRoute()
  return computed(() => {
    const skip = route.path === '/' || route.meta.layout === 'auth'
    return { path: '/login', query: skip ? {} : { redirect: route.fullPath } }
  })
}
