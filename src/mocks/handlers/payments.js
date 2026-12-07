import { orderNumber } from '@/utils/format'
import { addTimeline, code, fail, nextId, now, orderView, requireUser } from '../helpers'
import { postSystemMessage } from './messages'

function findPendingOrder(ctx, orderId) {
  const user = requireUser(ctx)
  const order = ctx.db.orders.find((o) => o.id === orderId)
  if (!order || order.buyerId !== user.id) fail(404, 'We couldn’t find that order.')
  return { user, order }
}

export default [
  {
    method: 'POST',
    path: '/payments/initialize',
    handler: (ctx) => {
      const { user, order } = findPendingOrder(ctx, ctx.body.orderId)
      if (order.status !== 'pending') fail(409, 'This order has already been paid.', {}, 'already_paid')
      const listing = ctx.db.listings.find((l) => l.id === order.listingId)
      if (!listing || listing.status !== 'active') fail(409, 'Sorry, this device is no longer available.', {}, 'listing_unavailable')
      order.paymentReference = `PSK_${code(12)}`
      return {
        reference: order.paymentReference,
        accessCode: `mock_access_${code(10).toLowerCase()}`,
        amount: order.total,
        currency: 'NGN',
        email: user.email,
      }
    },
  },
  // MOCK ONLY — stands in for Paystack's own servers recording the result of the payment popup.
  // Not part of the real API contract.
  {
    method: 'POST',
    path: '/payments/mock/complete',
    handler: ({ body, db }) => {
      if (!['success', 'failed', 'abandoned'].includes(body.outcome)) fail(400, 'Unknown outcome.')
      db.payments[body.reference] = body.outcome
      return { ok: true }
    },
  },
  {
    method: 'POST',
    path: '/payments/verify',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const order = ctx.db.orders.find((o) => o.paymentReference === ctx.body.reference && o.buyerId === user.id)
      if (!order) fail(404, 'We couldn’t find that payment.')
      if (order.status !== 'pending') return { status: 'success', order: orderView(order, ctx.db, user) }

      const outcome = ctx.db.payments[ctx.body.reference] || 'abandoned'
      if (outcome !== 'success') return { status: outcome, order: orderView(order, ctx.db, user) }

      const listing = ctx.db.listings.find((l) => l.id === order.listingId)
      if (!listing || listing.status !== 'active') {
        // Someone else bought it first: the payment is refunded straight away.
        addTimeline(order, 'refunded', 'Device sold to another buyer — payment refunded')
        return { status: 'refunded', order: orderView(order, ctx.db, user) }
      }

      listing.status = 'sold'
      addTimeline(order, 'paid')
      postSystemMessage(ctx.db, order, `Order ${orderNumber(order.id)} is paid and held in escrow. You can now share contact details.`)
      ctx.db.transactions.push({
        id: nextId(ctx.db.transactions),
        userId: user.id,
        type: 'purchase',
        direction: 'out',
        amount: order.total,
        description: `Purchase · ${order.listing.title}`,
        reference: `TXN-${code(8)}`,
        status: 'completed',
        orderId: order.id,
        createdAt: now(),
      })
      return { status: 'success', order: orderView(order, ctx.db, user) }
    },
  },
]
