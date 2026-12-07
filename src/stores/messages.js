import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { messageService } from '@/services/messageService'
import { useAuthStore } from './auth'
import { useToast } from '@/composables/useToast'

// How often the unread badge checks for new messages (only while the tab is visible).
// Swap for WebSockets/SSE later without changing the components.
export const POLL_MS = 20000

export const useMessagesStore = defineStore('messages', () => {
  const unread = ref(0)
  let timer = null

  async function refreshUnread() {
    try {
      unread.value = (await messageService.unreadCount()).count
    } catch {
      // A failed poll just keeps the last count.
    }
  }

  function start() {
    stop()
    refreshUnread()
    timer = setInterval(() => {
      if (document.visibilityState === 'visible') refreshUnread()
    }, POLL_MS)
  }

  function stop() {
    clearInterval(timer)
    timer = null
    unread.value = 0
  }

  return { unread, refreshUnread, start, stop }
})

/** Open the chat for a listing or order, sending guests to sign in first. */
export function useStartConversation() {
  const auth = useAuthStore()
  const router = useRouter()
  const route = useRoute()
  const toast = useToast()
  const starting = ref(false)

  async function start(target) {
    if (!auth.isAuthenticated) {
      toast.info('Sign in to message the seller', 'You’ll come straight back here.')
      return router.push({ path: '/login', query: { redirect: route.fullPath } })
    }
    starting.value = true
    try {
      const conversation = await messageService.start(target)
      router.push(`/dashboard/messages/${conversation.id}`)
    } catch (err) {
      toast.error('Couldn’t open the conversation', err.message)
    } finally {
      starting.value = false
    }
  }

  return { start, starting }
}
