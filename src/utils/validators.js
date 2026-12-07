// Client-side checks that mirror the API's rules (see docs/api-contract.md).
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim())

export const MIN_PASSWORD = 8

export function emailError(value) {
  if (!String(value || '').trim()) return 'Enter your email address.'
  if (!isEmail(value)) return 'Enter a valid email address, like name@example.com.'
  return ''
}

export function passwordError(value) {
  if (!value) return 'Enter a password.'
  if (value.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`
  return ''
}
