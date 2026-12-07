// Every backend URL in one place, relative to VITE_API_URL.
// Paths follow the backend's style (/api/<resource>/<action>.php). The three marked
// "from backend doc" come straight from the backend's data model document.
// If the Laravel routes end up different (e.g. no ".php"), change them here only.
export const E = {
  auth: {
    register: '/api/auth/register.php',
    login: '/api/auth/login.php',
    logout: '/api/auth/logout.php',
    me: '/api/auth/me.php',
    verifyEmail: '/api/auth/verify-email.php',
    resendVerification: '/api/auth/resend-verification.php',
    forgotPassword: '/api/auth/forgot-password.php',
    validateResetToken: '/api/auth/validate-reset-token.php',
    resetPassword: '/api/auth/reset-password.php',
  },
  listings: {
    list: '/api/listings/get.php', // from backend doc
    show: '/api/listings/show.php',
    similar: '/api/listings/similar.php',
    create: '/api/listings/create.php',
    update: '/api/listings/update.php',
    delete: '/api/listings/delete.php',
    bid: '/api/listings/bid.php',
    save: '/api/listings/save.php',
    unsave: '/api/listings/unsave.php',
    mine: '/api/listings/mine.php',
    saved: '/api/listings/saved.php',
    checkImei: '/api/listings/check-imei.php',
    suggestions: '/api/listings/suggestions.php',
    priceEstimate: '/api/listings/price-estimate.php',
  },
  orders: {
    list: '/api/orders/get.php',
    show: '/api/orders/show.php',
    ship: '/api/orders/ship.php',
    confirmDelivery: '/api/orders/confirm-delivery.php',
    accept: '/api/orders/accept.php',
    cancel: '/api/orders/cancel.php',
  },
  transactions: {
    initialize: '/api/transactions/initialize.php', // from backend doc
    verify: '/api/transactions/verify.php',
    list: '/api/transactions/get.php',
    summary: '/api/transactions/summary.php',
    payout: '/api/transactions/payout.php',
    mockComplete: '/api/transactions/mock-complete.php', // mock only
  },
  users: {
    updateBank: '/api/users/update-bank.php', // from backend doc
    updateProfile: '/api/users/update-profile.php',
    updateEmail: '/api/users/update-email.php',
    changePassword: '/api/users/change-password.php',
    updateNotifications: '/api/users/update-notifications.php',
    addresses: '/api/users/addresses.php',
    addAddress: '/api/users/add-address.php',
    deleteAddress: '/api/users/delete-address.php',
    deleteAccount: '/api/users/delete-account.php',
    dashboard: '/api/users/dashboard.php',
  },
  banks: { list: '/api/banks/get.php' },
  disputes: {
    list: '/api/disputes/get.php',
    show: '/api/disputes/show.php',
    create: '/api/disputes/create.php',
    reply: '/api/disputes/reply.php',
    mockResolve: '/api/disputes/mock-resolve.php', // mock only
  },
  messages: {
    conversations: '/api/messages/conversations.php',
    unreadCount: '/api/messages/unread-count.php',
    start: '/api/messages/start.php',
    show: '/api/messages/show.php',
    send: '/api/messages/send.php',
    read: '/api/messages/read.php',
    report: '/api/messages/report.php',
    block: '/api/messages/block.php',
    unblock: '/api/messages/unblock.php',
  },
  support: { createTicket: '/api/support/create-ticket.php' },
  uploads: { create: '/api/uploads/create.php' },
}
