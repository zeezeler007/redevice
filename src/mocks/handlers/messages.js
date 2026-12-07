import { fail, nextId, now, publicUser, requireUser } from '../helpers'

// Statuses after which the buyer has paid, so contact details may be shared.
const PAID = ['paid', 'shipped', 'delivered', 'accepted', 'completed', 'disputed', 'refunded']

export const REPORT_REASONS = ['scam', 'off_platform', 'abusive', 'spam', 'other']

// Hide phone numbers, emails and links in messages sent before payment, so deals
// can't be moved off ReDevice (where escrow can't protect the buyer).
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/gi
const URL_LIKE = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|ng|net|org|me|io|co)(?:\/\S*)?/gi
const PHONE = /\+?\d[\d\s().-]{5,}\d/g
const HIDDEN = '[contact hidden]'

export function maskContactDetails(text) {
  let masked = false
  const hide = (match) => {
    masked = true
    return HIDDEN
  }
  const out = text
    .replace(EMAIL, hide)
    .replace(URL_LIKE, hide)
    .replace(PHONE, (match) => (match.replace(/\D/g, '').length >= 7 ? hide(match) : match))
  return { text: out, masked }
}

const contactShared = (db, conv) => {
  const order = conv.orderId && db.orders.find((o) => o.id === conv.orderId)
  return Boolean(order && PAID.includes(order.status))
}

export function conversationView(conv, db, user, { withMessages = true } = {}) {
  const listing = db.listings.find((l) => l.id === conv.listingId)
  const order = conv.orderId ? db.orders.find((o) => o.id === conv.orderId) : null
  const role = user.id === conv.buyerId ? 'buyer' : 'seller'
  const other = db.users.find((u) => u.id === (role === 'buyer' ? conv.sellerId : conv.buyerId))
  const lastRead = conv.lastRead?.[user.id]
  const fromOthers = conv.messages.filter((m) => m.senderId && m.senderId !== user.id)
  const last = conv.messages[conv.messages.length - 1] || null
  return {
    id: conv.id,
    listing: listing
      ? { id: listing.id, title: listing.title, photo: listing.photos[0] || '', price: listing.price, grade: listing.grade, status: listing.status }
      : order
        ? { id: order.listingId, ...order.listing, price: order.amount }
        : null,
    orderId: conv.orderId,
    order: order ? { id: order.id, status: order.status } : null,
    role,
    other: publicUser(other) || { id: null, name: 'Deleted user', avatarUrl: '', location: '' },
    contactShared: contactShared(db, conv),
    blocked: { byMe: conv.blockedBy.includes(user.id), byThem: conv.blockedBy.some((id) => id !== user.id) },
    unreadCount: fromOthers.filter((m) => !lastRead || m.at > lastRead).length,
    lastMessage: last ? { body: last.body, senderId: last.senderId, role: last.role, at: last.at, attachments: last.attachments.length } : null,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
    ...(withMessages ? { messages: conv.messages } : {}),
  }
}

/** Add a system note to the conversation for this order (if one exists). Used by payments/orders. */
export function postSystemMessage(db, order, body) {
  const conv =
    db.conversations.find((c) => c.orderId === order.id) ||
    db.conversations.find((c) => c.listingId === order.listingId && c.buyerId === order.buyerId && !c.orderId)
  if (!conv) return
  conv.orderId = order.id
  const at = now()
  conv.messages.push({ id: nextId(conv.messages), senderId: null, role: 'system', body, attachments: [], masked: false, at })
  conv.updatedAt = at
}

function findConversation(ctx) {
  const user = requireUser(ctx)
  const conv = ctx.db.conversations.find((c) => c.id === ctx.params.id)
  if (!conv) fail(404, 'We couldn’t find that conversation.')
  if (conv.buyerId !== user.id && conv.sellerId !== user.id) fail(403, 'You’re not part of this conversation.')
  return { user, conv }
}

export default [
  {
    method: 'GET',
    path: '/conversations',
    handler: (ctx) => {
      const user = requireUser(ctx)
      return ctx.db.conversations
        .filter((c) => c.buyerId === user.id || c.sellerId === user.id)
        .filter((c) => !ctx.query.orderId || c.orderId === ctx.query.orderId)
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .map((c) => conversationView(c, ctx.db, user, { withMessages: false }))
    },
  },
  {
    method: 'GET',
    path: '/conversations/unread-count',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const count = ctx.db.conversations
        .filter((c) => c.buyerId === user.id || c.sellerId === user.id)
        .reduce((sum, c) => sum + conversationView(c, ctx.db, user, { withMessages: false }).unreadCount, 0)
      return { count }
    },
  },
  {
    method: 'POST',
    path: '/conversations',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const { db } = ctx
      const { listingId, orderId } = ctx.body
      let conv

      if (orderId) {
        const order = db.orders.find((o) => o.id === orderId)
        if (!order || (order.buyerId !== user.id && order.sellerId !== user.id)) fail(404, 'We couldn’t find that order.')
        if (!PAID.includes(order.status)) fail(409, 'You can message the other person once the order is paid.', {}, 'order_unpaid')
        conv =
          db.conversations.find((c) => c.orderId === order.id) ||
          db.conversations.find((c) => c.listingId === order.listingId && c.buyerId === order.buyerId && !c.orderId)
        if (conv) conv.orderId = order.id
        else {
          conv = { id: nextId(db.conversations), listingId: order.listingId, orderId: order.id, buyerId: order.buyerId, sellerId: order.sellerId }
        }
      } else {
        const listing = db.listings.find((l) => l.id === listingId)
        if (!listing || listing.status === 'draft') fail(404, 'This listing doesn’t exist or has been removed.')
        if (listing.sellerId === user.id) fail(403, 'This is your own listing.', {}, 'own_listing')
        conv = db.conversations.find((c) => c.listingId === listing.id && c.buyerId === user.id)
        if (!conv) conv = { id: nextId(db.conversations), listingId: listing.id, orderId: null, buyerId: user.id, sellerId: listing.sellerId }
      }

      if (!conv.messages) {
        Object.assign(conv, { messages: [], lastRead: {}, blockedBy: [], reports: [], createdAt: now(), updatedAt: now() })
        db.conversations.push(conv)
      }
      return conversationView(conv, db, user)
    },
  },
  {
    method: 'GET',
    path: '/conversations/:id',
    handler: (ctx) => {
      const { user, conv } = findConversation(ctx)
      return conversationView(conv, ctx.db, user)
    },
  },
  {
    method: 'POST',
    path: '/conversations/:id/messages',
    handler: (ctx) => {
      const { user, conv } = findConversation(ctx)
      if (conv.blockedBy.length) fail(409, 'Messages are turned off in this conversation.', {}, 'conversation_blocked')
      const raw = String(ctx.body.body || '').trim()
      const attachments = Array.isArray(ctx.body.attachments) ? ctx.body.attachments.slice(0, 4) : []
      if (!raw && !attachments.length) fail(422, 'Write a message or attach a photo.', { body: 'Write a message.' })
      if (raw.length > 2000) fail(422, 'Messages can be up to 2,000 characters.', { body: 'Keep it under 2,000 characters.' })
      const { text, masked } = contactShared(ctx.db, conv) ? { text: raw, masked: false } : maskContactDetails(raw)
      const at = now()
      const message = {
        id: nextId(conv.messages),
        senderId: user.id,
        role: user.id === conv.buyerId ? 'buyer' : 'seller',
        body: text,
        attachments,
        masked,
        at,
      }
      conv.messages.push(message)
      conv.updatedAt = at
      conv.lastRead[user.id] = at
      return message
    },
  },
  {
    method: 'POST',
    path: '/conversations/:id/read',
    handler: (ctx) => {
      const { user, conv } = findConversation(ctx)
      conv.lastRead[user.id] = now()
      return { ok: true }
    },
  },
  {
    method: 'POST',
    path: '/conversations/:id/report',
    handler: (ctx) => {
      const { user, conv } = findConversation(ctx)
      if (!REPORT_REASONS.includes(ctx.body.reason)) fail(422, 'Choose a reason.', { reason: 'Choose a reason.' })
      conv.reports.push({ by: user.id, reason: ctx.body.reason, details: String(ctx.body.details || '').slice(0, 1000), at: now() })
      return { ok: true }
    },
  },
  {
    method: 'POST',
    path: '/conversations/:id/block',
    handler: (ctx) => {
      const { user, conv } = findConversation(ctx)
      if (!conv.blockedBy.includes(user.id)) conv.blockedBy.push(user.id)
      return conversationView(conv, ctx.db, user)
    },
  },
  {
    method: 'DELETE',
    path: '/conversations/:id/block',
    handler: (ctx) => {
      const { user, conv } = findConversation(ctx)
      conv.blockedBy = conv.blockedBy.filter((id) => id !== user.id)
      return conversationView(conv, ctx.db, user)
    },
  },
]
