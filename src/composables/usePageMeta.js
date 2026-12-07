import { watchEffect, toValue } from 'vue'

// For pages whose title depends on loaded data (e.g. a listing).
export function usePageMeta(title, description) {
  watchEffect(() => {
    const t = toValue(title)
    if (t) document.title = `${t} · ReDevice`
    const d = toValue(description)
    if (d) document.querySelector('meta[name="description"]')?.setAttribute('content', d)
  })
}
