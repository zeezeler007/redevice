// Disputes ↔ the backend `disputes` table, and conversations (buyer ↔ seller messages).
import { fromApi, money, num, toApi } from './common'
import { decodePublicUser, encodePublicUser } from './users'

// Backend dispute statuses fold the outcome into the status.
// app { status, resolution.outcome } ↔ API status
function disputeStatusToApi(d) {
  if (d.status !== 'resolved') return d.status // open | under_review | closed
  return { refund: 'resolved_refund', release: 'resolved_payout', partial_refund: 'resolved_partial' }[d.resolution?.outcome] || 'resolved_payout'
}
function disputeStatusFromApi(status) {
  const outcome = { resolved_refund: 'refund', resolved_payout: 'release', resolved_partial: 'partial_refund' }[status]
  return outcome ? { status: 'resolved', outcome } : { status, outcome: null }
}

const decodeOrderSummary = (w) =>
  w && {
    id: w.id,
    total: money(w.total_amount),
    amount: money(w.item_amount),
    status: fromApi.orderStatus(w.status),
    listing: {
      title: w.listing?.title,
      grade: w.listing?.condition_tier,
      photo: w.listing?.primary_image_url || '',
    },
  }
const encodeOrderSummary = (o) =>
  o && {
    id: o.id,
    total_amount: o.total,
    item_amount: o.amount,
    status: toApi.orderStatus(o.status),
    listing: { title: o.listing.title, condition_tier: o.listing.grade, primary_image_url: o.listing.photo },
  }

const decodeDisputeMessage = (w) => ({
  id: w.id,
  authorId: w.author_id,
  role: w.role,
  authorName: w.author_name,
  body: w.body || '',
  attachments: w.attachments || [],
  at: w.created_at,
})
const encodeDisputeMessage = (m) => ({
  id: m.id,
  author_id: m.authorId === 'admin' ? null : m.authorId,
  role: m.role,
  author_name: m.authorName,
  body: m.body,
  attachments: m.attachments,
  created_at: m.at,
})

export function decodeDispute(w) {
  if (!w) return null
  const { status, outcome } = disputeStatusFromApi(w.status)
  const evidence = w.evidence_urls?.length ? w.evidence_urls : w.evidence_url ? [w.evidence_url] : []
  return {
    id: w.id,
    orderId: w.order_id,
    order: decodeOrderSummary(w.order),
    openedBy: w.raised_by,
    role: w.viewer_role,
    reason: w.reason_code,
    description: w.reason,
    desiredOutcome: w.desired_outcome,
    evidence,
    status,
    resolution: outcome ? { outcome, amount: money(w.refund_amount), note: w.admin_notes || '', at: w.resolved_at } : null,
    messages: (w.messages || []).map(decodeDisputeMessage),
    timeline: (w.events || []).map((e) => ({ status: e.status, at: e.created_at })),
    conversationId: w.conversation_id ?? null,
    createdAt: w.created_at,
  }
}

export function encodeDispute(d) {
  if (!d) return null
  return {
    id: d.id,
    order_id: d.orderId,
    order: encodeOrderSummary(d.order),
    raised_by: d.openedBy,
    viewer_role: d.role,
    reason_code: d.reason,
    reason: d.description,
    desired_outcome: d.desiredOutcome,
    evidence_url: d.evidence[0] || null,
    evidence_urls: d.evidence,
    status: disputeStatusToApi(d),
    admin_notes: d.resolution?.note || null,
    refund_amount: d.resolution?.amount ?? null,
    resolved_at: d.resolution?.at || null,
    messages: d.messages.map(encodeDisputeMessage),
    events: d.timeline.map((e) => ({ status: e.status, created_at: e.at })),
    conversation_id: d.conversationId ?? null,
    created_at: d.createdAt,
  }
}

export const encodeDisputeInput = ({ orderId, reason, description, desiredOutcome, evidence = [] }) => ({
  order_id: orderId,
  reason_code: reason,
  reason: description,
  desired_outcome: desiredOutcome,
  evidence_url: evidence[0] || null,
  evidence_urls: evidence,
})
export const decodeDisputeInput = (w) => ({
  orderId: w.order_id,
  reason: w.reason_code,
  description: w.reason,
  desiredOutcome: w.desired_outcome,
  evidence: w.evidence_urls?.length ? w.evidence_urls : w.evidence_url ? [w.evidence_url] : [],
})
export const DISPUTE_FIELD_ERRORS = { reason: 'description', reason_code: 'reason' }

export { decodeDisputeMessage, encodeDisputeMessage }

// ---------- Conversations ----------

const decodeConversationMessage = (w) => ({
  id: w.id,
  senderId: w.sender_id,
  role: w.role,
  body: w.body || '',
  attachments: w.attachments || [],
  masked: Boolean(w.masked),
  at: w.created_at,
})
const encodeConversationMessage = (m) => ({
  id: m.id,
  sender_id: m.senderId,
  role: m.role,
  body: m.body,
  attachments: m.attachments,
  masked: m.masked,
  created_at: m.at,
})

export function decodeConversation(w) {
  if (!w) return null
  return {
    id: w.id,
    listing: w.listing
      ? {
          id: w.listing.id,
          title: w.listing.title,
          photo: w.listing.primary_image_url || '',
          price: money(w.listing.price),
          grade: w.listing.condition_tier,
          status: fromApi.listingStatus(w.listing.status),
        }
      : null,
    orderId: w.order_id ?? null,
    order: w.order ? { id: w.order.id, status: fromApi.orderStatus(w.order.status) } : null,
    role: w.viewer_role,
    other: decodePublicUser(w.other_user),
    contactShared: Boolean(w.contact_shared),
    blocked: { byMe: Boolean(w.blocked_by_me), byThem: Boolean(w.blocked_by_them) },
    unreadCount: num(w.unread_count) || 0,
    lastMessage: w.last_message
      ? { body: w.last_message.body, senderId: w.last_message.sender_id, role: w.last_message.role, at: w.last_message.created_at, attachments: num(w.last_message.attachments_count) || 0 }
      : null,
    createdAt: w.created_at,
    updatedAt: w.updated_at,
    ...(w.messages ? { messages: w.messages.map(decodeConversationMessage) } : {}),
  }
}

export function encodeConversation(c) {
  if (!c) return null
  return {
    id: c.id,
    listing: c.listing
      ? {
          id: c.listing.id,
          title: c.listing.title,
          primary_image_url: c.listing.photo,
          price: c.listing.price,
          condition_tier: c.listing.grade,
          status: toApi.listingStatus(c.listing.status),
        }
      : null,
    order_id: c.orderId,
    order: c.order ? { id: c.order.id, status: toApi.orderStatus(c.order.status) } : null,
    viewer_role: c.role,
    other_user: encodePublicUser(c.other),
    contact_shared: c.contactShared,
    blocked_by_me: c.blocked.byMe,
    blocked_by_them: c.blocked.byThem,
    unread_count: c.unreadCount,
    last_message: c.lastMessage
      ? { body: c.lastMessage.body, sender_id: c.lastMessage.senderId, role: c.lastMessage.role, created_at: c.lastMessage.at, attachments_count: c.lastMessage.attachments }
      : null,
    created_at: c.createdAt,
    updated_at: c.updatedAt,
    ...(c.messages ? { messages: c.messages.map(encodeConversationMessage) } : {}),
  }
}

export { decodeConversationMessage, encodeConversationMessage }
