// Only follow redirects to paths inside the app (blocks //evil.com and absolute URLs).
export function safeRedirect(value, fallback = '/dashboard') {
  const path = Array.isArray(value) ? value[0] : value
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) return fallback
  return path
}
