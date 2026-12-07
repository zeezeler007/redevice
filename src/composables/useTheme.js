import { computed, watchEffect } from 'vue'
import { storeToRefs } from 'pinia'
import { useUiStore } from '@/stores/ui'

let initialised = false

// Call once in App.vue with { init: true }; elsewhere just to read or toggle.
export function useTheme({ init = false } = {}) {
  const ui = useUiStore()
  const { themePref, systemDark } = storeToRefs(ui)

  const isDark = computed(() => (themePref.value ? themePref.value === 'dark' : systemDark.value))

  if (init && !initialised) {
    initialised = true
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    systemDark.value = mq.matches
    mq.addEventListener('change', (e) => (systemDark.value = e.matches))
    watchEffect(() => {
      document.documentElement.classList.toggle('dark', isDark.value)
    })
  }

  const toggle = () => ui.setThemePref(isDark.value ? 'light' : 'dark')

  return { isDark, toggle, themePref, setThemePref: ui.setThemePref }
}
