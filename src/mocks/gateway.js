// Mock API "front door": accepts requests in the backend's format (src/services/endpoints.js,
// snake_case bodies, integer ids), runs the mock logic in handlers/*, and answers in the
// backend's envelope. This is the reference for docs/api-contract.md.
//
// Each route: run(req, call) → { data, message?, count?, meta?, counts? }
//   req  = { query, body }   (wire format)
//   call = (method, internalPath, { query, body }) → result of a handler in handlers/*
import { E } from '@/services/endpoints'
import { encodePage, fromApi, toApi } from '@/services/wire/common'
import { encodeUser, decodeProfileInput, decodeNotificationsInput, encodeAddress, decodeAddress, encodeBank } from '@/services/wire/users'
import {
  encodeListing,
  decodeListingInput,
  decodeListingQuery,
  encodeImeiCheck,
  encodeSave,
  encodeSuggestion,
  encodePriceEstimate,
} from '@/services/wire/listings'
import {
  encodeOrder,
  decodeCheckoutInput,
  encodePaymentInit,
  encodePaymentVerify,
  encodeTransaction,
  encodeBalances,
  encodeDashboard,
} from '@/services/wire/orders'
import { encodeDispute, decodeDisputeInput, encodeDisputeMessage, encodeConversation, encodeConversationMessage } from '@/services/wire/disputes'

const id = (v) => (v === undefined || v === null || v === '' ? v : Number(v))
const ok = (data, extra = {}) => ({ data, ...extra })
const list = (v) => (v ? String(v).split(',').filter(Boolean) : [])
const session = (r) => ok({ user: encodeUser(r.user), token: r.token })

// Internal field name → API field name, per route, for validation errors.
const LISTING_ERRORS = { grade: 'condition_tier', faults: 'flaws_json', photos: 'image_urls', type: 'listing_type' }
const ADDRESS_ERRORS = {
  fullName: 'delivery_address.full_name',
  phone: 'delivery_address.phone_number',
  line1: 'delivery_address.line1',
  city: 'delivery_address.city',
  state: 'delivery_address.state',
}

export const ROUTES = {
  // ---------- Auth ----------
  [`POST ${E.auth.register}`]: {
    errors: { name: 'username' },
    run: async ({ body }, call) => session(await call('POST', '/auth/register', { body: { name: body.username, email: body.email, password: body.password } })),
  },
  [`POST ${E.auth.login}`]: { run: async ({ body }, call) => session(await call('POST', '/auth/login', { body })) },
  [`POST ${E.auth.logout}`]: { run: async (_, call) => (await call('POST', '/auth/logout'), ok(null, { message: 'Signed out.' })) },
  [`GET ${E.auth.me}`]: { run: async (_, call) => ok(encodeUser(await call('GET', '/auth/me'))) },
  [`POST ${E.auth.verifyEmail}`]: { run: async ({ body }, call) => ok({ user: encodeUser((await call('POST', '/auth/verify-email', { body })).user) }) },
  [`POST ${E.auth.resendVerification}`]: {
    run: async ({ body }, call) => {
      const r = await call('POST', '/auth/resend-verification', { body })
      return ok({ sent_at: r.sentAt, retry_after: r.retryAfter })
    },
  },
  [`POST ${E.auth.forgotPassword}`]: {
    run: async ({ body }, call) => (await call('POST', '/auth/forgot-password', { body }), ok(null, { message: 'If an account exists, a reset link has been sent.' })),
  },
  [`GET ${E.auth.validateResetToken}`]: { run: async ({ query }, call) => ok(await call('GET', '/auth/reset-password/validate', { query })) },
  [`POST ${E.auth.resetPassword}`]: { run: async ({ body }, call) => (await call('POST', '/auth/reset-password', { body }), ok(null, { message: 'Password updated.' })) },

  // ---------- Listings ----------
  [`GET ${E.listings.list}`]: {
    run: async ({ query }, call) => encodePage(await call('GET', '/listings', { query: decodeListingQuery(query) }), (l) => encodeListing(l)),
  },
  [`GET ${E.listings.show}`]: { run: async ({ query }, call) => ok(encodeListing(await call('GET', `/listings/${id(query.id)}`), { detail: true })) },
  [`GET ${E.listings.similar}`]: { run: async ({ query }, call) => ok((await call('GET', `/listings/${id(query.id)}/similar`)).map((l) => encodeListing(l))) },
  [`POST ${E.listings.create}`]: {
    status: 201,
    errors: LISTING_ERRORS,
    run: async ({ body }, call) => ok(encodeListing(await call('POST', '/listings', { body: decodeListingInput(body) }), { detail: true }), { message: 'Listing saved.' }),
  },
  [`POST ${E.listings.update}`]: {
    errors: LISTING_ERRORS,
    run: async ({ body }, call) => ok(encodeListing(await call('PATCH', `/listings/${id(body.id)}`, { body: decodeListingInput(body) }), { detail: true })),
  },
  [`POST ${E.listings.delete}`]: { run: async ({ body }, call) => (await call('DELETE', `/listings/${id(body.id)}`), ok(null, { message: 'Listing deleted.' })) },
  [`POST ${E.listings.bid}`]: {
    run: async ({ body }, call) => ok(encodeListing(await call('POST', `/listings/${id(body.listing_id)}/bids`, { body: { amount: body.amount } }), { detail: true })),
  },
  [`POST ${E.listings.save}`]: { run: async ({ body }, call) => ok(encodeSave(await call('POST', `/listings/${id(body.listing_id)}/save`))) },
  [`POST ${E.listings.unsave}`]: { run: async ({ body }, call) => ok(encodeSave(await call('DELETE', `/listings/${id(body.listing_id)}/save`))) },
  [`GET ${E.listings.mine}`]: {
    run: async ({ query }, call) => {
      const r = await call('GET', '/me/listings', { query: { status: list(query.status).map(fromApi.listingStatus).join(','), q: query.q, page: query.page, pageSize: query.per_page } })
      const counts = Object.fromEntries(Object.entries(r.counts).map(([k, v]) => [toApi.listingStatus(k), v]))
      return { ...encodePage(r, (l) => encodeListing(l)), counts }
    },
  },
  [`GET ${E.listings.saved}`]: { run: async (_, call) => ok((await call('GET', '/me/saved')).map((l) => encodeListing(l))) },
  [`POST ${E.listings.checkImei}`]: { run: async ({ body }, call) => ok(encodeImeiCheck(await call('POST', '/imei/check', { body }))) },
  [`GET ${E.listings.suggestions}`]: { run: async ({ query }, call) => ok((await call('GET', '/search/suggestions', { query })).map(encodeSuggestion)) },
  [`GET ${E.listings.priceEstimate}`]: {
    errors: { grade: 'condition' },
    run: async ({ query }, call) =>
      ok(encodePriceEstimate(await call('GET', '/price-guide/estimate', { query: { brand: fromApi.brand(query.brand), model: query.model, grade: query.condition, storage: query.storage } }))),
  },

  // ---------- Orders ----------
  [`GET ${E.orders.list}`]: {
    run: async ({ query }, call) =>
      encodePage(
        await call('GET', '/orders', { query: { role: query.role, status: list(query.status).map(fromApi.orderStatus).join(','), page: query.page, pageSize: query.per_page } }),
        encodeOrder,
      ),
  },
  [`GET ${E.orders.show}`]: { run: async ({ query }, call) => ok(encodeOrder(await call('GET', `/orders/${id(query.id)}`))) },
  [`POST ${E.orders.ship}`]: {
    errors: { trackingNumber: 'waybill_number', carrier: 'shipping_partner' },
    run: async ({ body }, call) =>
      ok(encodeOrder(await call('POST', `/orders/${id(body.order_id)}/ship`, { body: { trackingNumber: body.waybill_number, carrier: body.shipping_partner } }))),
  },
  [`POST ${E.orders.confirmDelivery}`]: { run: async ({ body }, call) => ok(encodeOrder(await call('POST', `/orders/${id(body.order_id)}/confirm-delivery`))) },
  [`POST ${E.orders.accept}`]: { run: async ({ body }, call) => ok(encodeOrder(await call('POST', `/orders/${id(body.order_id)}/accept`))) },
  [`POST ${E.orders.cancel}`]: { run: async ({ body }, call) => ok(encodeOrder(await call('POST', `/orders/${id(body.order_id)}/cancel`))) },

  // ---------- Checkout, payments, transactions ----------
  [`POST ${E.transactions.initialize}`]: {
    errors: ADDRESS_ERRORS,
    // One call: create (or reuse) the pending order, then initialise Paystack for it.
    run: async ({ body }, call) => {
      const order = await call('POST', '/orders', { body: decodeCheckoutInput(body) })
      const payment = await call('POST', '/payments/initialize', { body: { orderId: order.id } })
      return ok(encodePaymentInit(payment, order), { message: 'Paystack checkout initialized successfully.' })
    },
  },
  [`POST ${E.transactions.verify}`]: { run: async ({ body }, call) => ok(encodePaymentVerify(await call('POST', '/payments/verify', { body }))) },
  [`POST ${E.transactions.mockComplete}`]: { run: async ({ body }, call) => (await call('POST', '/payments/mock/complete', { body }), ok(null)) },
  [`GET ${E.transactions.list}`]: {
    run: async ({ query }, call) =>
      encodePage(
        await call('GET', '/transactions', {
          query: { type: query.type ? fromApi.transactionType(query.type) : undefined, from: query.from, to: query.to, page: query.page, pageSize: query.per_page },
        }),
        encodeTransaction,
      ),
  },
  [`GET ${E.transactions.summary}`]: { run: async (_, call) => ok(encodeBalances(await call('GET', '/transactions/summary'))) },
  [`POST ${E.transactions.payout}`]: { status: 201, run: async ({ body }, call) => ok(encodeTransaction(await call('POST', '/payouts', { body }))) },

  // ---------- Users ----------
  [`POST ${E.users.updateBank}`]: {
    run: async ({ body }, call) => {
      const input = { bankCode: body.bank_code, accountNumber: body.account_number }
      if (body.action === 'verify') {
        const r = await call('POST', '/me/payout-account/resolve', { body: input })
        return ok({ account_name: r.accountName, account_number: r.accountNumber, bank_code: r.bankCode }, { message: 'Account resolved successfully.' })
      }
      return ok({ user: encodeUser(await call('PUT', '/me/payout-account', { body: input })) }, { message: 'Bank details saved.' })
    },
  },
  [`POST ${E.users.updateProfile}`]: {
    errors: { name: 'username', phone: 'phone_number' },
    run: async ({ body }, call) => ok(encodeUser(await call('PATCH', '/me/profile', { body: decodeProfileInput(body) }))),
  },
  [`POST ${E.users.updateEmail}`]: { run: async ({ body }, call) => ok(encodeUser(await call('PATCH', '/me/email', { body }))) },
  [`POST ${E.users.changePassword}`]: {
    run: async ({ body }, call) =>
      (await call('POST', '/me/password', { body: { currentPassword: body.current_password, newPassword: body.new_password } }), ok(null, { message: 'Password changed.' })),
  },
  [`POST ${E.users.updateNotifications}`]: { run: async ({ body }, call) => ok(encodeUser(await call('PUT', '/me/notifications', { body: decodeNotificationsInput(body) }))) },
  [`GET ${E.users.addresses}`]: { run: async (_, call) => ok((await call('GET', '/me/addresses')).map(encodeAddress)) },
  [`POST ${E.users.addAddress}`]: { status: 201, run: async ({ body }, call) => ok(encodeAddress(await call('POST', '/me/addresses', { body: decodeAddress(body) }))) },
  [`POST ${E.users.deleteAddress}`]: { run: async ({ body }, call) => (await call('DELETE', `/me/addresses/${id(body.id)}`), ok(null)) },
  [`POST ${E.users.deleteAccount}`]: { run: async ({ body }, call) => (await call('DELETE', '/me', { body }), ok(null, { message: 'Account deleted.' })) },
  [`GET ${E.users.dashboard}`]: { run: async (_, call) => ok(encodeDashboard(await call('GET', '/me/dashboard'))) },
  [`GET ${E.banks.list}`]: { run: async (_, call) => ok((await call('GET', '/banks')).map(encodeBank)) },

  // ---------- Disputes ----------
  [`GET ${E.disputes.list}`]: { run: async ({ query }, call) => ok((await call('GET', '/disputes', { query })).map(encodeDispute)) },
  [`GET ${E.disputes.show}`]: { run: async ({ query }, call) => ok(encodeDispute(await call('GET', `/disputes/${id(query.id)}`))) },
  [`POST ${E.disputes.create}`]: {
    status: 201,
    errors: { description: 'reason', reason: 'reason_code' },
    run: async ({ body }, call) => ok(encodeDispute(await call('POST', '/disputes', { body: { ...decodeDisputeInput(body), orderId: id(body.order_id) } }))),
  },
  [`POST ${E.disputes.reply}`]: {
    status: 201,
    run: async ({ body }, call) => ok(encodeDisputeMessage(await call('POST', `/disputes/${id(body.dispute_id)}/messages`, { body: { body: body.body, attachments: body.attachments } }))),
  },
  [`POST ${E.disputes.mockResolve}`]: {
    run: async ({ body }, call) => ok(encodeDispute(await call('POST', `/disputes/${id(body.dispute_id)}/mock/resolve`, { body: { outcome: body.outcome, amount: body.amount } }))),
  },

  // ---------- Messages ----------
  [`GET ${E.messages.conversations}`]: {
    run: async ({ query }, call) => ok((await call('GET', '/conversations', { query: { orderId: id(query.order_id) } })).map(encodeConversation)),
  },
  [`GET ${E.messages.unreadCount}`]: { run: async (_, call) => ok({ unread_count: (await call('GET', '/conversations/unread-count')).count }) },
  [`POST ${E.messages.start}`]: {
    run: async ({ body }, call) => ok(encodeConversation(await call('POST', '/conversations', { body: { listingId: id(body.listing_id) || undefined, orderId: id(body.order_id) || undefined } }))),
  },
  [`GET ${E.messages.show}`]: { run: async ({ query }, call) => ok(encodeConversation(await call('GET', `/conversations/${id(query.id)}`))) },
  [`POST ${E.messages.send}`]: {
    status: 201,
    run: async ({ body }, call) =>
      ok(encodeConversationMessage(await call('POST', `/conversations/${id(body.conversation_id)}/messages`, { body: { body: body.body, attachments: body.attachments } }))),
  },
  [`POST ${E.messages.read}`]: { run: async ({ body }, call) => (await call('POST', `/conversations/${id(body.conversation_id)}/read`), ok(null)) },
  [`POST ${E.messages.report}`]: {
    run: async ({ body }, call) =>
      (await call('POST', `/conversations/${id(body.conversation_id)}/report`, { body: { reason: body.reason, details: body.details } }), ok(null, { message: 'Report received.' })),
  },
  [`POST ${E.messages.block}`]: { run: async ({ body }, call) => ok(encodeConversation(await call('POST', `/conversations/${id(body.conversation_id)}/block`))) },
  [`POST ${E.messages.unblock}`]: { run: async ({ body }, call) => ok(encodeConversation(await call('DELETE', `/conversations/${id(body.conversation_id)}/block`))) },

  // ---------- Support, uploads ----------
  [`POST ${E.support.createTicket}`]: {
    status: 201,
    errors: { orderId: 'order_id', attachment: 'attachment_url' },
    run: async ({ body }, call) => {
      const r = await call('POST', '/support/tickets', {
        body: { name: body.name, email: body.email, topic: body.topic, orderId: body.order_id ?? undefined, message: body.message, attachment: body.attachment_url ?? undefined },
      })
      return ok({ ticket_number: r.ticketNumber, created_at: r.createdAt, expected_response: r.expectedResponse })
    },
  },
  [`POST ${E.uploads.create}`]: { status: 201, run: async ({ body }, call) => ok(await call('POST', '/uploads', { body })) },
}
