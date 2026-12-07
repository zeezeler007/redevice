// Shared vocabulary between the app and the backend API ("the wire").
// The API uses snake_case fields, integer ids, brand names and the status names
// from the backend data model. Each wire/*.js file converts one entity both ways:
//   decodeX(wire)        → app object   (used by services)
//   encodeX(app)         → wire object  (used by the mock API so it speaks the real format)
//   encodeXInput / decodeXInput for request bodies.
import { brandByName, brandBySlug } from '@/config/catalog'

const invert = (map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k]))
const translate = (map, value) => (value in map ? map[value] : value)

// app value → API value
export const ORDER_STATUS = {
  pending: 'pending',
  paid: 'payment_secured',
  shipped: 'in_transit',
  delivered: 'delivered',
  accepted: 'accepted',
  completed: 'completed',
  disputed: 'disputed',
  cancelled: 'cancelled',
  refunded: 'refunded',
}
export const LISTING_STATUS = { draft: 'draft', active: 'active', paused: 'inactive', sold: 'sold', ended: 'ended', reserved: 'reserved' }
export const TRANSACTION_TYPE = {
  purchase: 'escrow_deposit',
  fee: 'platform_commission',
  payout: 'seller_payout',
  refund: 'refund',
  sale: 'escrow_release',
}
export const TRANSACTION_STATUS = { completed: 'success', pending: 'pending', failed: 'failed' }

export const toApi = {
  orderStatus: (v) => translate(ORDER_STATUS, v),
  listingStatus: (v) => translate(LISTING_STATUS, v),
  transactionType: (v) => translate(TRANSACTION_TYPE, v),
  transactionStatus: (v) => translate(TRANSACTION_STATUS, v),
  brand: (slug) => brandBySlug(slug)?.name || slug,
}
export const fromApi = {
  orderStatus: (v) => translate(invert(ORDER_STATUS), v),
  listingStatus: (v) => translate(invert(LISTING_STATUS), v),
  transactionType: (v) => translate(invert(TRANSACTION_TYPE), v),
  transactionStatus: (v) => translate(invert(TRANSACTION_STATUS), v),
  brand: (name) => brandByName(name)?.slug || String(name || '').toLowerCase(),
}

// Lists of statuses in query strings ("paid,shipped" → "payment_secured,in_transit").
export const listToApi = (convert, values) => (values?.length ? [].concat(values).map(convert).join(',') : undefined)

// Shipping progress shown alongside the escrow status.
export function shippingStatus(orderStatus) {
  if (['pending', 'paid'].includes(orderStatus)) return 'pending_dropoff'
  if (orderStatus === 'shipped') return 'in_transit'
  return 'delivered'
}

// Decimals may arrive as strings ("450000.00") from MySQL/Laravel.
export const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v))
export const money = (v) => Math.round(Number(v) || 0)

/** Drop undefined keys so partial updates only send what changed. */
export const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined))

export const camelToSnake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
export const snakeToCamel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase())

/** Paginated envelope → { items, total, page, pageSize, pageCount }. */
export function decodePage(res, decodeItem) {
  const items = (res.data || []).map(decodeItem)
  const meta = res.meta || {}
  const total = num(meta.total) ?? num(res.count) ?? items.length
  const pageSize = num(meta.per_page) ?? (items.length || 1)
  return {
    items,
    total,
    page: num(meta.page) ?? num(meta.current_page) ?? 1,
    pageSize,
    pageCount: num(meta.last_page) ?? Math.max(1, Math.ceil(total / pageSize)),
  }
}

/** Mock side: { items, total, page, pageSize, pageCount } → envelope parts. */
export function encodePage(page, encodeItem) {
  const data = page.items.map(encodeItem)
  return {
    count: data.length,
    data,
    meta: { total: page.total, page: page.page, per_page: page.pageSize, last_page: page.pageCount },
  }
}
