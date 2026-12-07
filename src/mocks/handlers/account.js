import { BANKS } from '../data/pricing'
import { byNewest, fail, isEmail, now, nextId, orderView, requireUser, selfUser } from '../helpers'
import { balances } from './transactions'
import { conversationView } from './messages'

export default [
  {
    method: 'GET',
    path: '/me/dashboard',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const { db } = ctx
      const myListings = db.listings.filter((l) => l.sellerId === user.id)
      const myOrders = db.orders.filter((o) => (o.buyerId === user.id || o.sellerId === user.id) && o.status !== 'pending').sort(byNewest)
      const { available, inEscrow } = balances(db, user.id)
      const orderIds = new Set(myOrders.map((o) => o.id))

      // Things the user should do next.
      const needsAction = [
        ...myOrders
          .filter((o) => o.sellerId === user.id && o.status === 'paid')
          .map((o) => ({ type: 'ship', label: 'Ship this order', orderId: o.id, title: o.listing.title, at: o.createdAt })),
        ...myOrders
          .filter((o) => o.buyerId === user.id && o.status === 'delivered')
          .map((o) => ({ type: 'accept', label: 'Inspect and accept', orderId: o.id, title: o.listing.title, at: o.createdAt })),
        ...myOrders
          .filter((o) => o.buyerId === user.id && o.status === 'shipped')
          .map((o) => ({ type: 'confirm', label: 'Confirm delivery', orderId: o.id, title: o.listing.title, at: o.createdAt })),
        ...db.conversations
          .filter((c) => c.buyerId === user.id || c.sellerId === user.id)
          .map((c) => conversationView(c, db, user, { withMessages: false }))
          .filter((c) => c.unreadCount > 0)
          .map((c) => ({ type: 'message', label: `Reply to ${c.other.name}`, conversationId: c.id, title: c.listing?.title || 'Conversation', at: c.updatedAt })),
        ...myListings
          .filter((l) => l.status === 'draft')
          .map((l) => ({ type: 'draft', label: 'Finish your draft', listingId: l.id, title: l.title || 'Untitled draft', at: l.createdAt })),
      ]

      return {
        stats: {
          activeListings: myListings.filter((l) => l.status === 'active').length,
          pendingOrders: myOrders.filter((o) => ['paid', 'shipped', 'delivered'].includes(o.status)).length,
          inEscrow,
          availableForPayout: available,
          openDisputes: db.disputes.filter((d) => orderIds.has(d.orderId) && ['open', 'under_review'].includes(d.status)).length,
        },
        recentOrders: myOrders.slice(0, 4).map((o) => orderView(o, db, user)),
        recentTransactions: db.transactions.filter((t) => t.userId === user.id).sort(byNewest).slice(0, 5),
        needsAction,
      }
    },
  },
  {
    method: 'PATCH',
    path: '/me/profile',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const { name, phone, location, avatarUrl } = ctx.body
      if (name !== undefined && !String(name).trim()) fail(422, 'Please check the highlighted fields.', { name: 'Enter your name.' })
      if (phone && !/^\+?[\d\s()-]{7,20}$/.test(phone)) fail(422, 'Please check the highlighted fields.', { phone: 'Enter a valid phone number.' })
      if (name !== undefined) user.name = String(name).trim()
      if (phone !== undefined) user.phone = String(phone).trim()
      if (location !== undefined) user.location = String(location).trim()
      if (avatarUrl !== undefined) user.avatarUrl = avatarUrl
      return selfUser(user)
    },
  },
  {
    method: 'PATCH',
    path: '/me/email',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const email = String(ctx.body.email || '').trim().toLowerCase()
      if (!isEmail(email)) fail(422, 'Please check the highlighted fields.', { email: 'Enter a valid email address.' })
      if (ctx.db.users.some((u) => u.email === email && u.id !== user.id)) fail(409, 'That email is already in use.', { email: 'That email is already in use.' })
      if (email !== user.email) {
        user.email = email
        user.emailVerified = false
        user.verificationSentAt = now()
      }
      return selfUser(user)
    },
  },
  {
    method: 'POST',
    path: '/me/password',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const { currentPassword, newPassword } = ctx.body
      if (currentPassword !== user.password) fail(422, 'Please check the highlighted fields.', { currentPassword: 'Your current password is incorrect.' })
      if (!newPassword || String(newPassword).length < 8) fail(422, 'Please check the highlighted fields.', { newPassword: 'Use at least 8 characters.' })
      user.password = newPassword
      return null
    },
  },
  // Step 1: look up the account holder's name (Paystack "Resolve Account Number" in production).
  {
    method: 'POST',
    path: '/me/payout-account/resolve',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const { bankCode, accountNumber } = ctx.body
      const bank = BANKS.find((b) => b.code === bankCode)
      const errors = {}
      if (!bank) errors.bankCode = 'Choose your bank.'
      if (!/^\d{10}$/.test(String(accountNumber || ''))) errors.accountNumber = 'Enter your 10-digit NUBAN account number.'
      // Demo trigger: account numbers starting with 000 can't be resolved.
      else if (String(accountNumber).startsWith('000')) errors.accountNumber = 'We couldn’t find that account. Check the number and bank.'
      if (Object.keys(errors).length) fail(422, 'Please check the highlighted fields.', errors)
      return { accountName: user.name.toUpperCase(), accountNumber: String(accountNumber), bankCode, bankName: bank.name }
    },
  },
  // Step 2: save it. The server resolves the name again rather than trusting the browser.
  {
    method: 'PUT',
    path: '/me/payout-account',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const { bankCode, accountNumber } = ctx.body
      const bank = BANKS.find((b) => b.code === bankCode)
      const errors = {}
      if (!bank) errors.bankCode = 'Choose your bank.'
      if (!/^\d{10}$/.test(String(accountNumber || ''))) errors.accountNumber = 'Enter your 10-digit NUBAN account number.'
      if (Object.keys(errors).length) fail(422, 'Please check the highlighted fields.', errors)
      user.payoutAccount = { bankName: bank.name, bankCode, accountName: user.name.toUpperCase(), last4: String(accountNumber).slice(-4) }
      return selfUser(user)
    },
  },
  {
    method: 'PUT',
    path: '/me/notifications',
    handler: (ctx) => {
      const user = requireUser(ctx)
      Object.keys(user.notificationPrefs).forEach((key) => {
        if (typeof ctx.body[key] === 'boolean') user.notificationPrefs[key] = ctx.body[key]
      })
      return selfUser(user)
    },
  },
  {
    method: 'GET',
    path: '/me/addresses',
    handler: (ctx) => requireUser(ctx).addresses,
  },
  {
    method: 'POST',
    path: '/me/addresses',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const address = { label: ctx.body.label || 'Address', ...ctx.body, id: nextId(user.addresses) }
      user.addresses.push(address)
      return address
    },
  },
  {
    method: 'DELETE',
    path: '/me/addresses/:id',
    handler: (ctx) => {
      const user = requireUser(ctx)
      user.addresses = user.addresses.filter((a) => a.id !== ctx.params.id)
      return null
    },
  },
  {
    method: 'DELETE',
    path: '/me',
    handler: (ctx) => {
      const user = requireUser(ctx)
      if (ctx.body.password !== user.password) fail(422, 'Please check the highlighted fields.', { password: 'Your password is incorrect.' })
      const busy = ctx.db.orders.some((o) => (o.buyerId === user.id || o.sellerId === user.id) && ['paid', 'shipped', 'delivered', 'disputed'].includes(o.status))
      if (busy) fail(409, 'You have orders in progress. Finish or resolve them before deleting your account.', {}, 'orders_in_progress')
      ctx.db.users = ctx.db.users.filter((u) => u.id !== user.id)
      ctx.db.listings = ctx.db.listings.filter((l) => l.sellerId !== user.id || l.status === 'sold')
      Object.keys(ctx.db.sessions).forEach((t) => {
        if (ctx.db.sessions[t] === user.id) delete ctx.db.sessions[t]
      })
      return null
    },
  },
  {
    method: 'GET',
    path: '/banks',
    handler: () => BANKS,
  },
]
