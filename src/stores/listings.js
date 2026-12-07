import { defineStore } from 'pinia'
import { reactive, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { listingService } from '@/services/listingService'
import { useAuthStore } from './auth'
import { useToast } from '@/composables/useToast'

// Saved ("hearted") state shared by every card and detail page,
// so toggling in one place updates everywhere without refetching.
export const useListingsStore = defineStore('listings', () => {
  const overrides = reactive(new Map()) // listingId → { saved, saves }
  const pending = reactive(new Set())

  const isSaved = (listing) => (overrides.has(listing.id) ? overrides.get(listing.id).saved : Boolean(listing.saved))
  const saveCount = (listing) => (overrides.has(listing.id) ? overrides.get(listing.id).saves : listing.saves)

  function reset() {
    overrides.clear()
  }

  // Saved state belongs to the signed-in user.
  const auth = useAuthStore()
  watch(() => auth.user?.id, reset)

  return { overrides, pending, isSaved, saveCount, reset }
})

// Composable so the router/toast are resolved inside a component.
export function useSaveListing() {
  const store = useListingsStore()
  const auth = useAuthStore()
  const router = useRouter()
  const route = useRoute()
  const toast = useToast()

  async function toggle(listing) {
    if (!auth.isAuthenticated) {
      toast.info('Sign in to save devices', 'Saved devices are kept in your account.')
      router.push({ path: '/login', query: { redirect: route.fullPath } })
      return
    }
    if (store.pending.has(listing.id)) return
    const wasSaved = store.isSaved(listing)
    const previous = { saved: wasSaved, saves: store.saveCount(listing) }
    // Optimistic update, rolled back if the request fails.
    store.overrides.set(listing.id, { saved: !wasSaved, saves: previous.saves + (wasSaved ? -1 : 1) })
    store.pending.add(listing.id)
    try {
      const res = wasSaved ? await listingService.unsave(listing.id) : await listingService.save(listing.id)
      store.overrides.set(listing.id, res)
    } catch (err) {
      store.overrides.set(listing.id, previous)
      toast.error('Couldn’t update saved devices', err.message)
    } finally {
      store.pending.delete(listing.id)
    }
  }

  return { toggle, isSaved: store.isSaved, saveCount: store.saveCount }
}
