import { ApiError } from '@/services/http'

export const DAY = 86400000

export const now = () => new Date().toISOString()

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const code = (length = 6) =>
  Array.from({ length }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')

// Integer ids, like an auto-increment column.
export const nextId = (list) => (list || []).reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1

/** Throw an API error from a handler. */
export function fail(status, message, fieldErrors = {}, errorCode) {
  throw new ApiError(message, { status, fieldErrors, code: errorCode })
}

export function requireUser(ctx) {
  if (!ctx.user) fail(401, 'Please sign in to continue.')
  return ctx.user
}

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim())

export const parseList = (value) =>
  value === undefined || value === null || value === ''
    ? []
    : String(value)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

export const toNumber = (value, fallback = null) => {
  const n = Number(value)
  return value === '' || value === undefined || value === null || Number.isNaN(n) ? fallback : n
}

export function paginate(items, query = {}, defaultSize = 12) {
  const pageSize = Math.min(48, Math.max(1, toNumber(query.pageSize, defaultSize)))
  const total = items.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(pageCount, Math.max(1, toNumber(query.page, 1)))
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize, pageCount }
}

export const maskImei = (imei = '') => (imei.length >= 6 ? `${imei.slice(0, 2)}${'•'.repeat(imei.length - 6)}${imei.slice(-4)}` : imei)

export const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt)

// ---------- Shapes returned to the client ----------

export function publicUser(user) {
  if (!user) return null
  const { id, name, avatarUrl, location, rating, salesCount, memberSince } = user
  return { id, name, avatarUrl, location, rating, salesCount, memberSince }
}

export function selfUser(user) {
  if (!user) return null
  const { password, addresses, verificationSentAt, ...rest } = user
  return rest
}

export function publicListing(listing, db, viewer) {
  const { imeiFull, ...rest } = listing
  return {
    ...rest,
    seller: publicUser(db.users.find((u) => u.id === listing.sellerId)),
    saved: viewer ? (db.saves[viewer.id] || []).includes(listing.id) : false,
    isOwner: viewer?.id === listing.sellerId,
  }
}

export function listingSnapshot(listing) {
  const { title, deviceType, brand, model, storage, ram, colour, grade } = listing
  return { title, deviceType, brand, model, storage, ram, colour, grade, photo: listing.photos[0] || '' }
}

export function orderView(order, db, viewer) {
  return {
    ...order,
    buyer: publicUser(db.users.find((u) => u.id === order.buyerId)),
    seller: publicUser(db.users.find((u) => u.id === order.sellerId)),
    role: viewer?.id === order.buyerId ? 'buyer' : 'seller',
  }
}

export function disputeView(dispute, db, viewer) {
  const order = db.orders.find((o) => o.id === dispute.orderId)
  return {
    ...dispute,
    order: order ? { id: order.id, listing: order.listing, total: order.total, amount: order.amount, status: order.status } : null,
    conversationId: db.conversations?.find((c) => c.orderId === dispute.orderId)?.id || null,
    role: viewer?.id === order?.buyerId ? 'buyer' : 'seller',
  }
}

export function addTimeline(entity, status, note) {
  entity.timeline.push({ status, at: now(), ...(note ? { note } : {}) })
  entity.status = status
}
