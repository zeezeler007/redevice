import { useUiStore } from '@/stores/ui'

// success('Saved', 'Your changes are live', { action: { label: 'View', to: '/x' } })
export function useToast() {
  const ui = useUiStore()
  const show = (type) => (title, message = '', extra = {}) => ui.pushToast({ type, title, message, ...extra })
  return {
    toast: ui.pushToast,
    success: show('success'),
    error: show('error'),
    info: show('info'),
    warning: show('warning'),
    dismiss: ui.dismissToast,
  }
}
