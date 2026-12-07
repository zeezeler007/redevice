import { nextTick, onBeforeUnmount, watch } from 'vue'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

let openCount = 0

// While `activeRef` is true: keeps Tab inside `containerRef`, calls onEscape on
// Escape, locks page scroll, and restores focus to the opener afterwards.
export function useFocusTrap(containerRef, activeRef, { onEscape, initialFocus } = {}) {
  let previouslyFocused = null
  let boundEl = null

  function onKeydown(e) {
    const el = containerRef.value
    if (!el) return
    if (e.key === 'Escape') {
      e.stopPropagation()
      onEscape?.()
      return
    }
    if (e.key !== 'Tab') return
    const items = [...el.querySelectorAll(FOCUSABLE)].filter((n) => n.getClientRects().length > 0)
    if (!items.length) {
      e.preventDefault()
      el.focus()
      return
    }
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  function lockScroll(lock) {
    openCount = Math.max(0, openCount + (lock ? 1 : -1))
    document.documentElement.style.overflow = openCount > 0 ? 'hidden' : ''
  }

  async function activate() {
    previouslyFocused = document.activeElement
    lockScroll(true)
    await nextTick()
    const el = containerRef.value
    if (!el) return
    boundEl = el
    el.addEventListener('keydown', onKeydown)
    const target = (initialFocus && el.querySelector(initialFocus)) || el.querySelector(FOCUSABLE) || el
    target.focus({ preventScroll: true })
  }

  function deactivate() {
    lockScroll(false)
    boundEl?.removeEventListener('keydown', onKeydown)
    boundEl = null
    if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus({ preventScroll: true })
    previouslyFocused = null
  }

  watch(
    activeRef,
    (active, wasActive) => {
      if (active) activate()
      else if (wasActive) deactivate()
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    if (activeRef.value) deactivate()
  })
}
