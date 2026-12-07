import { api } from './http'
import { E } from './endpoints'
import { decodeConversation, decodeConversationMessage } from './wire/disputes'

/** @typedef {import('@/mocks/models').Conversation} Conversation */

export const messageService = {
  /** Conversations for the signed-in user, newest first (without messages). @returns {Promise<Conversation[]>} */
  list: async ({ orderId } = {}) => (await api.get(E.messages.conversations, { order_id: orderId })).data.map(decodeConversation),

  /** Total unread messages, for the header badge. @returns {Promise<{ count: number }>} */
  unreadCount: async () => ({ count: Number((await api.get(E.messages.unreadCount)).data.unread_count) || 0 }),

  /**
   * Open (or create) the conversation about a listing (before buying) or an order (after paying).
   * @param {{ listingId?: number, orderId?: number }} target
   * @returns {Promise<Conversation>}
   */
  start: async ({ listingId, orderId }) =>
    decodeConversation((await api.post(E.messages.start, { listing_id: listingId ?? null, order_id: orderId ?? null })).data),

  /** @returns {Promise<Conversation>} including messages */
  get: async (id) => decodeConversation((await api.get(E.messages.show, { id })).data),

  /** attachments: URLs from uploadService.upload */
  send: async (id, { body, attachments = [] }) =>
    decodeConversationMessage((await api.post(E.messages.send, { conversation_id: id, body, attachments })).data),

  markRead: (id) => api.post(E.messages.read, { conversation_id: id }),

  /** reason: scam | off_platform | abusive | spam | other */
  report: (id, { reason, details }) => api.post(E.messages.report, { conversation_id: id, reason, details }),

  block: async (id) => decodeConversation((await api.post(E.messages.block, { conversation_id: id })).data),
  unblock: async (id) => decodeConversation((await api.post(E.messages.unblock, { conversation_id: id })).data),
}
