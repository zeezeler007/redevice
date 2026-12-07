import { useUiStore } from '@/stores/ui'

// const ok = await confirm({ title, message, confirmText, danger: true })
export function useConfirm() {
  return useUiStore().confirm
}
