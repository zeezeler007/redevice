import { deliveryOption, orderTotals, sellerFee } from '@/config/fees'
import { orderNumber } from '@/utils/format'
import { FEES } from '@/config/fees'
import { addTimeline, byNewest, code, fail, listingSnapshot, nextId, now, orderView, paginate, parseList, requireUser } from '../helpers'
import { postSystemMessage } from './messages'

const ADDRESS_FIELDS = {
  fullName: 'Enter the recipient’s name.',
  phone: 'Enter a phone number for the courier.',
  line1: 'Enter the street address.',
  city: 'Enter the city.',
  state: 'Choose the state.',
}

export function findOrder(ctx) {
  const user = requireUser(ctx)
  const order = ctx.db.orders.find((o) => o.id === ctx.params.id)
  if (!order) fail(404, 'We couldn’t find that order.')
  if (order.buyerId !== user.id && order.sellerId !== user.id) fail(403, 'You don’t have access to this order.')
  return { user, order }
}

const ref = () => `TXN-${code(8)}`

// The buyer has FEES.inspectionHours after delivery to accept or dispute.
export function startInspection(order) {
  order.inspectionExpiresAt = new Date(Date.now() + FEES.inspectionHours * 3600000).toISOString()
}

// Escrow release: the seller is credited the sale and charged the selling fee.
export function releaseFunds(db, order, amount = order.amount) {
  const at = now()
  const title = order.listing.title
  db.transactions.push(
    { id: nextId(db.transactions), userId: order.sellerId, type: 'sale', direction: 'in', amount, description: `Sale · ${title}`, reference: ref(), status: 'completed', orderId: order.id, createdAt: at },
    { id: nextId(db.transactions) + 1, userId: order.sellerId, type: 'fee', direction: 'out', amount: sellerFee(amount), description: `Selling fee · ${orderNumber(order.id)}`, reference: ref(), status: 'completed', orderId: order.id, createdAt: at },
  )
  const seller = db.users.find((u) => u.id === order.sellerId)
  if (seller) seller.salesCount += 1
}

export default [
  {
    method: 'POST',
    path: '/orders',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const { listingId, deliveryMethod = 'standard', deliveryAddress = {}, saveAddress } = ctx.body
      const listing = ctx.db.listings.find((l) => l.id === listingId)
      if (!listing) fail(404, 'This listing doesn’t exist or has been removed.')
      if (listing.sellerId === user.id) fail(403, 'You can’t buy your own listing.')
      if (listing.status !== 'active') fail(409, 'Sorry, this device is no longer available.', {}, 'listing_unavailable')
      if (listing.type !== 'buy_now') fail(409, 'Auctions are paid for after they end.', {}, 'listing_unavailable')

      const errors = Object.fromEntries(
        Object.entries(ADDRESS_FIELDS)
          .filter(([key]) => deliveryMethod !== 'pickup' || ['fullName', 'phone'].includes(key))
          .filter(([key]) => !String(deliveryAddress[key] || '').trim())
          .map(([key, message]) => [key, message]),
      )
      if (Object.keys(errors).length) fail(422, 'Please check your delivery details.', errors)

      // Reuse an unpaid order for the same item instead of creating duplicates.
      const existing = ctx.db.orders.find((o) => o.buyerId === user.id && o.listingId === listing.id && o.status === 'pending')
      const delivery = deliveryOption(deliveryMethod)
      const totals = orderTotals(listing.price, delivery.price)
      const order = existing || {
        id: nextId(ctx.db.orders),
        listingId: listing.id,
        buyerId: user.id,
        sellerId: listing.sellerId,
        trackingNumber: null,
        carrier: null,
        paymentReference: null,
        disputeId: null,
        inspectionExpiresAt: null,
        status: 'pending',
        timeline: [{ status: 'pending', at: now() }],
        createdAt: now(),
      }
      Object.assign(order, {
        listing: listingSnapshot(listing),
        ...totals,
        sellerFee: sellerFee(listing.price),
        deliveryMethod: delivery.id,
        deliveryAddress: { ...deliveryAddress },
      })
      if (!existing) ctx.db.orders.push(order)

      if (saveAddress && deliveryMethod !== 'pickup') {
        const key = `${deliveryAddress.line1}|${deliveryAddress.city}`.toLowerCase()
        if (!user.addresses.some((a) => `${a.line1}|${a.city}`.toLowerCase() === key)) {
          user.addresses.push({ id: nextId(user.addresses), label: 'Saved address', ...deliveryAddress })
        }
      }
      return orderView(order, ctx.db, user)
    },
  },
  {
    method: 'GET',
    path: '/orders',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const role = ctx.query.role === 'seller' ? 'seller' : 'buyer'
      const statuses = parseList(ctx.query.status)
      const list = ctx.db.orders
        .filter((o) => (role === 'buyer' ? o.buyerId : o.sellerId) === user.id)
        // Unpaid checkouts aren't real orders yet.
        .filter((o) => o.status !== 'pending')
        .filter((o) => !statuses.length || statuses.includes(o.status))
        .sort(byNewest)
      const page = paginate(list, ctx.query, 10)
      return { ...page, items: page.items.map((o) => orderView(o, ctx.db, user)) }
    },
  },
  {
    method: 'GET',
    path: '/orders/:id',
    handler: (ctx) => {
      const { user, order } = findOrder(ctx)
      return orderView(order, ctx.db, user)
    },
  },
  {
    method: 'POST',
    path: '/orders/:id/ship',
    handler: (ctx) => {
      const { user, order } = findOrder(ctx)
      if (order.sellerId !== user.id) fail(403, 'Only the seller can mark this order as shipped.')
      if (order.status !== 'paid') fail(409, 'This order can’t be marked as shipped right now.', {}, 'invalid_status')
      const trackingNumber = String(ctx.body.trackingNumber || '').trim()
      if (trackingNumber.length < 6) fail(422, 'Please check the tracking number.', { trackingNumber: 'Enter the courier’s tracking number.' })
      order.trackingNumber = trackingNumber
      order.carrier = String(ctx.body.carrier || '').trim() || 'Courier'
      addTimeline(order, 'shipped')
      postSystemMessage(ctx.db, order, `${orderNumber(order.id)} marked as shipped with ${order.carrier} · tracking ${order.trackingNumber}.`)
      return orderView(order, ctx.db, user)
    },
  },
  {
    method: 'POST',
    path: '/orders/:id/confirm-delivery',
    handler: (ctx) => {
      const { user, order } = findOrder(ctx)
      if (order.buyerId !== user.id) fail(403, 'Only the buyer can confirm delivery.')
      if (order.status !== 'shipped') fail(409, 'This order isn’t on its way yet.', {}, 'invalid_status')
      addTimeline(order, 'delivered')
      startInspection(order)
      return orderView(order, ctx.db, user)
    },
  },
  {
    method: 'POST',
    path: '/orders/:id/accept',
    handler: (ctx) => {
      const { user, order } = findOrder(ctx)
      if (order.buyerId !== user.id) fail(403, 'Only the buyer can accept the device.')
      if (!['delivered', 'shipped'].includes(order.status)) fail(409, 'This order can’t be accepted right now.', {}, 'invalid_status')
      if (order.status === 'shipped') {
        addTimeline(order, 'delivered')
        startInspection(order)
      }
      addTimeline(order, 'accepted')
      releaseFunds(ctx.db, order)
      addTimeline(order, 'completed', 'Funds released to the seller')
      return orderView(order, ctx.db, user)
    },
  },
  {
    method: 'POST',
    path: '/orders/:id/cancel',
    handler: (ctx) => {
      const { user, order } = findOrder(ctx)
      if (order.buyerId !== user.id) fail(403, 'Only the buyer can cancel this order.')
      if (order.status !== 'pending') fail(409, 'Paid orders can’t be cancelled. Open a dispute if something is wrong.', {}, 'invalid_status')
      addTimeline(order, 'cancelled')
      return orderView(order, ctx.db, user)
    },
  },
]
