import { createApp, watch } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'
import { vReveal } from './directives/reveal'
import { useMessagesStore } from './stores/messages'
import './assets/main.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.directive('reveal', vReveal)

// Refresh a saved session in the background; the cached user renders immediately.
const auth = useAuthStore()
auth.init()

// Unread-message badge polling runs while signed in.
const messages = useMessagesStore()
watch(
  () => auth.isAuthenticated,
  (signedIn) => (signedIn ? messages.start() : messages.stop()),
  { immediate: true },
)

// If the session expires while on a protected page, go to sign in and come back after.
// (Deliberate sign-outs handle their own navigation.)
watch(
  () => auth.isAuthenticated,
  (signedIn) => {
    const current = router.currentRoute.value
    if (!signedIn && auth.endedReason === 'expired' && current.meta.requiresAuth) {
      router.replace({ path: '/login', query: { redirect: current.fullPath, reason: 'expired' } })
    }
  },
)

// Wait for the first route so the right layout renders immediately.
router.isReady().then(() => app.mount('#app'))
