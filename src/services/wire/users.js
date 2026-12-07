// Users, addresses, banks — matches the backend `users` table plus the extra
// fields ReDevice needs (see docs/backend-changes-needed.md).
import { compact, num } from './common'

const PREFS = ['orderUpdates', 'messages', 'priceDrops', 'auctionAlerts', 'marketing']
const PREF_KEYS = { orderUpdates: 'order_updates', messages: 'messages', priceDrops: 'price_drops', auctionAlerts: 'auction_alerts', marketing: 'marketing' }

// ---------- Public profile (seller on a listing, other party on an order) ----------

export function decodePublicUser(w) {
  if (!w) return null
  return {
    id: w.id,
    // Shops show their business name; everyone else their username.
    name: w.business_name || w.username,
    username: w.username,
    businessName: w.business_name || null,
    avatarUrl: w.avatar_url || '',
    location: w.location || '',
    rating: num(w.rating),
    salesCount: num(w.sales_count) || 0,
    memberSince: w.member_since || w.created_at,
  }
}

export function encodePublicUser(u) {
  if (!u) return null
  return {
    id: u.id,
    username: u.name,
    business_name: u.businessName || null,
    avatar_url: u.avatarUrl || '',
    location: u.location || '',
    rating: u.rating,
    sales_count: u.salesCount,
    member_since: u.memberSince,
  }
}

// ---------- Signed-in user ----------

export function decodeUser(w) {
  if (!w) return null
  const hasBank = Boolean(w.bank_code || w.bank_account_name)
  return {
    ...decodePublicUser(w),
    email: w.email,
    role: w.role || 'user',
    phone: w.phone_number || '',
    emailVerified: Boolean(Number(w.is_verified)),
    payoutAccount: hasBank
      ? {
          bankName: w.bank_name || '',
          bankCode: w.bank_code || '',
          accountName: w.bank_account_name || '',
          last4: String(w.bank_account_number || '').slice(-4),
        }
      : null,
    notificationPrefs: Object.fromEntries(PREFS.map((k) => [k, Boolean(w.notification_prefs?.[PREF_KEYS[k]] ?? true)])),
  }
}

export function encodeUser(u) {
  if (!u) return null
  return {
    ...encodePublicUser(u),
    email: u.email,
    role: u.role || 'user',
    phone_number: u.phone || null,
    address: u.addresses?.[0] ? [u.addresses[0].line1, u.addresses[0].city, u.addresses[0].state].filter(Boolean).join(', ') : null,
    is_verified: u.emailVerified ? 1 : 0,
    bank_name: u.payoutAccount?.bankName || null,
    bank_code: u.payoutAccount?.bankCode || null,
    bank_account_name: u.payoutAccount?.accountName || null,
    // Never send the full account number back — only the last 4 digits, masked.
    bank_account_number: u.payoutAccount ? `******${u.payoutAccount.last4}` : null,
    notification_prefs: Object.fromEntries(PREFS.map((k) => [PREF_KEYS[k], Boolean(u.notificationPrefs?.[k])])),
  }
}

export const encodeNotificationsInput = (prefs) => Object.fromEntries(Object.entries(prefs).map(([k, v]) => [PREF_KEYS[k] || k, v]))
export const decodeNotificationsInput = (w) => Object.fromEntries(PREFS.map((k) => [k, w[PREF_KEYS[k]]]).filter(([, v]) => typeof v === 'boolean'))

export const encodeProfileInput = ({ name, phone, location, avatarUrl }) =>
  compact({ username: name, phone_number: phone, location, avatar_url: avatarUrl })
export const decodeProfileInput = (w) => compact({ name: w.username, phone: w.phone_number, location: w.location, avatarUrl: w.avatar_url })

// ---------- Saved addresses ----------

export const decodeAddress = (w) =>
  w && { id: w.id, label: w.label || '', fullName: w.full_name, phone: w.phone_number, line1: w.line1, line2: w.line2 || '', city: w.city, state: w.state }
export const encodeAddress = (a) =>
  a && { id: a.id, label: a.label || '', full_name: a.fullName, phone_number: a.phone, line1: a.line1, line2: a.line2 || '', city: a.city, state: a.state }

// ---------- Banks ----------

export const decodeBank = (w) => ({ name: w.name, code: String(w.code) })
export const encodeBank = (b) => ({ name: b.name, code: b.code })

