import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authService } from '@/services/authService'
import { setAuthToken, setCurrentUserId, setUnauthorizedHandler } from '@/services/http'
import { readStorage, writeStorage, removeStorage } from '@/utils/storage'

// The token and a snapshot of the user are kept in localStorage so a refresh
// stays signed in instantly; the user is then refreshed from the API.
export const useAuthStore = defineStore('auth', () => {
  const saved = readStorage('auth', null)
  const user = ref(saved?.user || null)
  const token = ref(saved?.token || null)
  setAuthToken(token.value)
  setCurrentUserId(user.value?.id)

  // Why the last session ended: 'user' (signed out) or 'expired' (401 from the API).
  const endedReason = ref(null)

  const isAuthenticated = computed(() => Boolean(token.value && user.value))
  const isVerified = computed(() => Boolean(user.value?.emailVerified))

  function persist() {
    setCurrentUserId(user.value?.id)
    if (token.value) writeStorage('auth', { token: token.value, user: user.value })
    else removeStorage('auth')
  }

  function setSession(nextUser, nextToken) {
    endedReason.value = null
    user.value = nextUser
    token.value = nextToken
    setAuthToken(nextToken)
    persist()
  }

  function setUser(nextUser) {
    user.value = nextUser
    persist()
  }

  function clearSession(reason = 'expired') {
    endedReason.value = reason
    user.value = null
    token.value = null
    setAuthToken(null)
    persist()
  }

  // Any 401 from the API means the session is gone.
  setUnauthorizedHandler(() => clearSession())

  /** Re-fetch the user for a saved session. Safe to call on startup. */
  async function init() {
    if (!token.value) return
    try {
      setUser(await authService.me())
    } catch {
      // 401 already cleared the session; other errors keep the cached user.
    }
  }

  async function login(credentials) {
    const { user: u, token: t } = await authService.login(credentials)
    setSession(u, t)
    return u
  }

  async function register(data) {
    const { user: u, token: t } = await authService.register(data)
    setSession(u, t)
    return u
  }

  async function logout() {
    try {
      await authService.logout()
    } catch {
      // Signing out locally is what matters.
    }
    clearSession('user')
  }

  async function verifyEmail(verifyToken, email) {
    const { user: u } = await authService.verifyEmail({ token: verifyToken, email })
    if (user.value && u.id === user.value.id) setUser(u)
    return u
  }

  const resendVerification = (email) => authService.resendVerification(email || user.value?.email)

  return {
    user,
    token,
    endedReason,
    isAuthenticated,
    isVerified,
    init,
    login,
    register,
    logout,
    verifyEmail,
    resendVerification,
    setSession,
    setUser,
    clearSession,
  }
})
