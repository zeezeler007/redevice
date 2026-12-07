import { CURRENCY } from '@/config/currency'

const money = new Intl.NumberFormat(CURRENCY.locale, {
  style: 'currency',
  currency: CURRENCY.code,
  maximumFractionDigits: 0,
})

export const formatMoney = (amount) => money.format(Number(amount) || 0)

export const formatDate = (value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  value ? new Intl.DateTimeFormat(CURRENCY.locale, opts).format(new Date(value)) : ''

export const formatDateTime = (value) =>
  formatDate(value, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export function formatRelative(value) {
  const diff = (new Date(value).getTime() - Date.now()) / 1000
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit)
  }
  return 'just now'
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')

// Human-friendly references for numeric ids from the API.
export const orderNumber = (id) => (id === null || id === undefined ? '' : `RD-${String(id).padStart(5, '0')}`)
export const disputeNumber = (id) => (id === null || id === undefined ? '' : `DSP-${String(id).padStart(4, '0')}`)

// "RD-00012", "rd12" or "12" → 12 (for search boxes and forms).
export const parseOrderNumber = (value) => {
  const digits = String(value || '').replace(/\D/g, '')
  return digits ? Number(digits) : null
}
