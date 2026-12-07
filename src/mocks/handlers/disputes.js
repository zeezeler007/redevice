import { DISPUTE_OUTCOMES, DISPUTE_REASONS } from '@/config/disputes'
import { addTimeline, byNewest, code, disputeView, fail, nextId, now, parseList, requireUser } from '../helpers'
import { releaseFunds } from './orders'

function findDispute(ctx) {
  const user = requireUser(ctx)
  const dispute = ctx.db.disputes.find((d) => d.id === ctx.params.id)
  if (!dispute) fail(404, 'We couldn’t find that dispute.')
  const order = ctx.db.orders.find((o) => o.id === dispute.orderId)
  if (order.buyerId !== user.id && order.sellerId !== user.id) fail(403, 'You don’t have access to this dispute.')
  return { user, dispute, order }
}

const roleOf = (user, order) => (user.id === order.buyerId ? 'buyer' : 'seller')

export default [
  {
    method: 'GET',
    path: '/disputes',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const statuses = parseList(ctx.query.status)
      const orderIds = new Set(ctx.db.orders.filter((o) => o.buyerId === user.id || o.sellerId === user.id).map((o) => o.id))
      return ctx.db.disputes
        .filter((d) => orderIds.has(d.orderId))
        .filter((d) => !statuses.length || statuses.includes(d.status))
        .sort(byNewest)
        .map((d) => disputeView(d, ctx.db, user))
    },
  },
  {
    method: 'POST',
    path: '/disputes',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const { orderId, reason, description, desiredOutcome, evidence = [] } = ctx.body
      const order = ctx.db.orders.find((o) => o.id === orderId)
      if (!order || order.buyerId !== user.id) fail(404, 'We couldn’t find that order.')
      if (order.disputeId) fail(409, 'There’s already a dispute open for this order.', {}, 'dispute_exists')
      if (!['paid', 'shipped', 'delivered'].includes(order.status)) fail(409, 'This order can no longer be disputed.', {}, 'invalid_status')

      const errors = {}
      if (!DISPUTE_REASONS.some((r) => r.value === reason)) errors.reason = 'Choose a reason.'
      if (String(description || '').trim().length < 20) errors.description = 'Describe the problem in at least 20 characters.'
      if (!DISPUTE_OUTCOMES.some((o) => o.value === desiredOutcome)) errors.desiredOutcome = 'Choose the outcome you’d like.'
      if (Object.keys(errors).length) fail(422, 'Please check the highlighted fields.', errors)

      const at = now()
      const dispute = {
        id: nextId(ctx.db.disputes),
        orderId,
        openedBy: user.id,
        reason,
        description: String(description).trim(),
        desiredOutcome,
        evidence,
        status: 'open',
        messages: [
          { id: 1, authorId: user.id, role: 'buyer', authorName: user.name, body: String(description).trim(), attachments: evidence, at },
          {
            id: 2,
            authorId: 'admin',
            role: 'admin',
            authorName: 'ReDevice Resolution Team',
            body: 'We’ve paused the payment to the seller while this is sorted out. The seller has 48 hours to respond.',
            attachments: [],
            at,
          },
        ],
        timeline: [{ status: 'open', at }],
        resolution: null,
        createdAt: at,
      }
      ctx.db.disputes.push(dispute)
      order.disputeId = dispute.id
      addTimeline(order, 'disputed')
      return disputeView(dispute, ctx.db, user)
    },
  },
  {
    method: 'GET',
    path: '/disputes/:id',
    handler: (ctx) => {
      const { user, dispute } = findDispute(ctx)
      return disputeView(dispute, ctx.db, user)
    },
  },
  {
    method: 'POST',
    path: '/disputes/:id/messages',
    handler: (ctx) => {
      const { user, dispute, order } = findDispute(ctx)
      if (['resolved', 'closed'].includes(dispute.status)) fail(409, 'This dispute is closed.', {}, 'dispute_closed')
      const body = String(ctx.body.body || '').trim()
      const attachments = ctx.body.attachments || []
      if (!body && !attachments.length) fail(422, 'Write a message or attach a photo.', { body: 'Write a message.' })
      const message = { id: nextId(dispute.messages), authorId: user.id, role: roleOf(user, order), authorName: user.name, body, attachments, at: now() }
      dispute.messages.push(message)
      return message
    },
  },
  // MOCK ONLY — simulates a ReDevice admin resolving the case. Not part of the real API contract.
  {
    method: 'POST',
    path: '/disputes/:id/mock/resolve',
    handler: (ctx) => {
      const { user, dispute, order } = findDispute(ctx)
      if (dispute.status === 'resolved') fail(409, 'This dispute is already resolved.')
      const outcome = ctx.body.outcome || (dispute.desiredOutcome === 'partial_refund' ? 'partial_refund' : 'refund')
      const at = now()
      let refund = 0
      if (outcome === 'refund') refund = order.total
      if (outcome === 'partial_refund') refund = Math.round(Number(ctx.body.amount) || order.amount * 0.1)

      if (refund) {
        ctx.db.transactions.push({
          id: nextId(ctx.db.transactions),
          userId: order.buyerId,
          type: 'refund',
          direction: 'in',
          amount: refund,
          description: `Refund · ${order.listing.title}`,
          reference: `TXN-${code(8)}`,
          status: 'completed',
          orderId: order.id,
          createdAt: at,
        })
      }
      if (outcome === 'refund') {
        addTimeline(order, 'refunded')
      } else {
        releaseFunds(ctx.db, order, outcome === 'partial_refund' ? Math.max(0, order.amount - refund) : order.amount)
        addTimeline(order, 'completed', 'Funds released after dispute')
      }

      const notes = {
        refund: 'The buyer will receive a full refund. The seller should arrange collection of the device.',
        partial_refund: 'The buyer keeps the device and receives a partial refund. The rest is released to the seller.',
        release: 'The device matched the listing. The payment has been released to the seller.',
      }
      if (dispute.status === 'open') dispute.timeline.push({ status: 'under_review', at })
      dispute.timeline.push({ status: 'resolved', at })
      dispute.status = 'resolved'
      dispute.resolution = { outcome, amount: refund, note: notes[outcome], at }
      dispute.messages.push({
        id: nextId(dispute.messages),
        authorId: 'admin',
        role: 'admin',
        authorName: 'ReDevice Resolution Team',
        body: `Case resolved. ${notes[outcome]}`,
        attachments: [],
        at,
      })
      return disputeView(dispute, ctx.db, user)
    },
  },
]
