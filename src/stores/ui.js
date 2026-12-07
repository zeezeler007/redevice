import { defineStore } from 'pinia'
import { ref } from 'vue'
import { readStorage, writeStorage, removeStorage } from '@/utils/storage'

let toastId = 0

export const useUiStore = defineStore('ui', () => {
  // ---- Theme: an explicit choice is saved per viewer; otherwise follow the system.
  const themePref = ref(readStorage('theme', null)) // 'light' | 'dark' | null
  const systemDark = ref(false)

  function setThemePref(pref) {
    themePref.value = pref
    if (pref) writeStorage('theme', pref)
    else removeStorage('theme')
  }

  // ---- Toasts
  const toasts = ref([])

  function pushToast({ type = 'info', title, message = '', action = null, duration = 5000 }) {
    const id = ++toastId
    toasts.value.push({ id, type, title, message, action })
    if (duration) setTimeout(() => dismissToast(id), duration)
    return id
  }

  function dismissToast(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  // ---- Confirm dialog (one at a time), rendered by <ConfirmDialog>
  const confirmState = ref(null)

  function confirm(options) {
    return new Promise((resolve) => {
      confirmState.value = {
        title: 'Are you sure?',
        message: '',
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        danger: false,
        ...options,
        resolve,
      }
    })
  }

  function settleConfirm(result) {
    confirmState.value?.resolve(result)
    confirmState.value = null
  }

  return {
    themePref,
    systemDark,
    setThemePref,
    toasts,
    pushToast,
    dismissToast,
    confirmState,
    confirm,
    settleConfirm,
  }
})
