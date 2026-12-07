// Orders, payments, transactions, dashboard ↔ the backend `orders` and `transactions` tables.
import { fromApi, money, num, shippingStatus, toApi } from './common'
import { decodePublicUser, encodePublicUser } from './users'

const decodeSnapshot = (w) =>
  w && {
    title: w.title,
    deviceType: w.device_type || 'phone',
    brand: fromApi.brand(w.brand),
    model: w.model,
    storage: w.storage,
    ram: w.ram || null,
    colour: w.colour || '',
    grade: w.condition_tier,
    photo: w.primary_image_url || '',
  }
const encodeSnapshot = (s) =>
  s && {
    title: s.title,
    device_type: s.deviceType || 'phone',
    brand: toApi.brand(s.brand),
    model: s.model,
    storage: s.storage,
    ram: s.ram || null,
    colour: s.colour,
    condition_tier: s.grade,
    primary_image_url: s.photo,
  }

const decodeAddress = (w) =>
  w ? { fullName: w.full_name, phone: w.phone_number, line1: w.line1 || '', line2: w.line2 || '', city: w.city || '', state: w.state || '' } : {}
const encodeAddress = (a) =>
  a ? { full_name: a.fullName, phone_number: a.phone, line1: a.line1 || '', line2: a.line2 || '', city: a.city || '', state: a.state || '' } : null

// ---------- Order ----------

export function decodeOrder(w) {
  if (!w) return null
  return {
    id: w.id,
    listingId: w.listing_id,
    listing: decodeSnapshot(w.listing),
    buyerId: w.buyer_id,
    sellerId: w.seller_id,
    buyer: decodePublicUser(w.buyer),
    seller: decodePublicUser(w.seller),
    role: w.viewer_role,
    amount: money(w.item_amount),
    fees: money(w.buyer_fee),
    sellerFee: money(w.seller_fee),
    deliveryFee: money(w.delivery_fee),
    total: money(w.total_amount),
    deliveryMethod: w.delivery_method,
    deliveryAddress: decodeAddress(w.delivery_address),
    trackingNumber: w.waybill_number || null,
    carrier: w.shipping_partner || null,
    shippingStatus: w.shipping_status,
    paymentReference: w.paystack_reference || null,
    inspectionExpiresAt: w.inspection_expires_at || null,
    disputeId: w.dispute_id ?? null,
    status: fromApi.orderStatus(w.status),
    timeline: (w.events || []).map((e) => ({ status: fromApi.orderStatus(e.status), at: e.created_at, ...(e.note ? { note: e.note } : {}) })),
    createdAt: w.created_at,
  }
}

export function encodeOrder(o) {
  if (!o) return null
  return {
    id: o.id,
    listing_id: o.listingId,
    listing: encodeSnapshot(o.listing),
    buyer_id: o.buyerId,
    seller_id: o.sellerId,
    buyer: encodePublicUser(o.buyer),
    seller: encodePublicUser(o.seller),
    viewer_role: o.role,
    item_amount: o.amount,
    buyer_fee: o.fees,
    seller_fee: o.sellerFee,
    delivery_fee: o.deliveryFee,
    total_amount: o.total,
    delivery_method: o.deliveryMethod,
    delivery_address: encodeAddress(o.deliveryAddress),
    shipping_partner: o.carrier,
    waybill_number: o.trackingNumber,
    shipping_status: shippingStatus(o.status),
    paystack_reference: o.paymentReference,
    inspection_expires_at: o.inspectionExpiresAt || null,
    dispute_id: o.disputeId,
    status: toApi.orderStatus(o.status),
    events: o.timeline.map((e) => ({ status: toApi.orderStatus(e.status), note: e.note || null, created_at: e.at })),
    created_at: o.createdAt,
  }
}

// ---------- Checkout (POST /transactions/initialize.php) ----------

export function encodeCheckoutInput({ buyerId, listingId, deliveryMethod, deliveryFee, deliveryAddress, saveAddress }) {
  return {
    buyer_id: buyerId,
    listing_id: listingId,
    delivery_fee: deliveryFee,
    delivery_method: deliveryMethod,
    delivery_address: encodeAddress(deliveryAddress),
    save_address: Boolean(saveAddress),
  }
}
export function decodeCheckoutInput(w) {
  return {
    listingId: w.listing_id,
    deliveryMethod: w.delivery_method || 'standard',
    deliveryAddress: decodeAddress(w.delivery_address),
    saveAddress: Boolean(w.save_address),
  }
}

export const CHECKOUT_FIELD_ERRORS = {
  'delivery_address.full_name': 'fullName',
  'delivery_address.phone_number': 'phone',
  'delivery_address.line1': 'line1',
  'delivery_address.city': 'city',
  'delivery_address.state': 'state',
}

export const decodePaymentInit = (w) => ({
  reference: w.reference,
  accessCode: w.access_code,
  authorizationUrl: w.authorization_url,
  amount: money(w.total_amount),
  orderId: w.order_id,
  email: w.email,
})
export const encodePaymentInit = (p, order) => ({
  authorization_url: `https://checkout.paystack.com/${p.accessCode}`,
  access_code: p.accessCode,
  reference: p.reference,
  total_amount: p.amount,
  order_id: order.id,
  email: p.email,
})

export const decodePaymentVerify = (w) => ({ status: w.payment_status, order: decodeOrder(w.order) })
export const encodePaymentVerify = (r) => ({ payment_status: r.status, order: encodeOrder(r.order) })

// ---------- Transactions ----------

export const decodeTransaction = (w) => ({
  id: w.id,
  userId: w.user_id,
  orderId: w.order_id ?? undefined,
  type: fromApi.transactionType(w.type),
  direction: w.direction,
  amount: money(w.amount),
  reference: w.reference,
  description: w.description || '',
  status: fromApi.transactionStatus(w.status),
  createdAt: w.created_at,
})
export const encodeTransaction = (t) => ({
  id: t.id,
  user_id: t.userId,
  order_id: t.orderId ?? null,
  type: toApi.transactionType(t.type),
  direction: t.direction,
  amount: t.amount,
  reference: t.reference,
  description: t.description,
  status: toApi.transactionStatus(t.status),
  created_at: t.createdAt,
})

export const decodeBalances = (w) => ({ available: money(w.available_balance), inEscrow: money(w.escrow_balance), totalEarned: money(w.total_earned) })
export const encodeBalances = (b) => ({ available_balance: b.available, escrow_balance: b.inEscrow, total_earned: b.totalEarned })

// ---------- Dashboard ----------

const decodeAction = (w) => ({
  type: w.type,
  label: w.label,
  orderId: w.order_id ?? undefined,
  listingId: w.listing_id ?? undefined,
  conversationId: w.conversation_id ?? undefined,
  title: w.title,
  at: w.created_at,
})
const encodeAction = (a) => ({
  type: a.type,
  label: a.label,
  order_id: a.orderId ?? null,
  listing_id: a.listingId ?? null,
  conversation_id: a.conversationId ?? null,
  title: a.title,
  created_at: a.at,
})

export const decodeDashboard = (w) => ({
  stats: {
    activeListings: num(w.stats.active_listings) || 0,
    pendingOrders: num(w.stats.pending_orders) || 0,
    inEscrow: money(w.stats.in_escrow),
    availableForPayout: money(w.stats.available_for_payout),
    openDisputes: num(w.stats.open_disputes) || 0,
  },
  recentOrders: (w.recent_orders || []).map(decodeOrder),
  recentTransactions: (w.recent_transactions || []).map(decodeTransaction),
  needsAction: (w.needs_action || []).map(decodeAction),
})
export const encodeDashboard = (d) => ({
  stats: {
    active_listings: d.stats.activeListings,
    pending_orders: d.stats.pendingOrders,
    in_escrow: d.stats.inEscrow,
    available_for_payout: d.stats.availableForPayout,
    open_disputes: d.stats.openDisputes,
  },
  recent_orders: d.recentOrders.map(encodeOrder),
  recent_transactions: d.recentTransactions.map(encodeTransaction),
  needs_action: d.needsAction.map(encodeAction),
})

