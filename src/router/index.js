import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { safeRedirect } from '@/utils/redirect'

const routes = [
  // ---- Public
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/public/HomePage.vue'),
    meta: { title: 'Used phones, honestly graded', description: 'Buy and sell used, damaged and for-parts phones. Every IMEI checked, payment held in escrow until you accept.' },
  },
  { path: '/search', name: 'search', component: () => import('@/pages/public/SearchPage.vue'), meta: { title: 'Search devices' } },
  { path: '/listing/:id', name: 'listing', component: () => import('@/pages/public/ListingPage.vue'), meta: { title: 'Listing' } },
  { path: '/faq', name: 'faq', component: () => import('@/pages/public/FaqPage.vue'), meta: { title: 'FAQ', description: 'Answers about buying, selling, grading, escrow, shipping and disputes on ReDevice.' } },
  { path: '/support', name: 'support', component: () => import('@/pages/public/SupportPage.vue'), meta: { title: 'Support', description: 'Contact ReDevice support by email or the contact form. We reply within 24 hours.' } },

  // ---- Legal & info
  { path: '/terms', name: 'terms', component: () => import('@/pages/legal/TermsPage.vue'), meta: { layout: 'legal', title: 'Terms and conditions', lastUpdated: '2026-10-01', eyebrow: 'Legal' } },
  { path: '/fees', name: 'fees', component: () => import('@/pages/legal/FeesPage.vue'), meta: { layout: 'legal', title: 'Fees & payouts', lastUpdated: '2026-10-01', eyebrow: 'Selling', description: 'ReDevice fees for buyers and sellers, payout timing and a worked example.' } },
  { path: '/privacy', name: 'privacy', component: () => import('@/pages/legal/PrivacyPage.vue'), meta: { layout: 'legal', title: 'Privacy policy', lastUpdated: '2026-10-01', eyebrow: 'Legal' } },
  { path: '/returns', name: 'returns', component: () => import('@/pages/legal/ReturnsPage.vue'), meta: { layout: 'legal', title: 'Returns', lastUpdated: '2026-10-01', eyebrow: 'Buying' } },
  { path: '/copyright', name: 'copyright', component: () => import('@/pages/legal/CopyrightPage.vue'), meta: { layout: 'legal', title: 'Copyright', lastUpdated: '2026-10-01', eyebrow: 'Legal' } },

  // ---- Auth
  { path: '/register', name: 'register', component: () => import('@/pages/auth/RegisterPage.vue'), meta: { layout: 'auth', guestOnly: true, title: 'Create account' } },
  { path: '/login', name: 'login', component: () => import('@/pages/auth/LoginPage.vue'), meta: { layout: 'auth', guestOnly: true, title: 'Sign in' } },
  { path: '/verify-email', name: 'verify-email', component: () => import('@/pages/auth/VerifyEmailPage.vue'), meta: { layout: 'auth', title: 'Verify your email' } },
  { path: '/forgot-password', name: 'forgot-password', component: () => import('@/pages/auth/ForgotPasswordPage.vue'), meta: { layout: 'auth', guestOnly: true, title: 'Forgot password' } },
  { path: '/reset-password', name: 'reset-password', component: () => import('@/pages/auth/ResetPasswordPage.vue'), meta: { layout: 'auth', title: 'Reset password' } },

  // ---- Checkout
  { path: '/checkout/:listingId', name: 'checkout', component: () => import('@/pages/checkout/CheckoutPage.vue'), meta: { requiresAuth: true, title: 'Checkout' } },
  { path: '/order/:id/success', name: 'order-success', component: () => import('@/pages/checkout/OrderSuccessPage.vue'), meta: { requiresAuth: true, title: 'Order placed' } },

  // ---- Dashboard
  { path: '/dashboard', name: 'dashboard', component: () => import('@/pages/dashboard/DashboardPage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Dashboard' } },
  { path: '/dashboard/listings', name: 'my-listings', component: () => import('@/pages/dashboard/MyListingsPage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'My listings' } },
  { path: '/dashboard/listings/new', name: 'create-listing', component: () => import('@/pages/dashboard/CreateListingPage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Create listing' } },
  { path: '/dashboard/listings/:id/edit', name: 'edit-listing', component: () => import('@/pages/dashboard/EditListingPage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Edit listing' } },
  { path: '/dashboard/orders', name: 'orders', component: () => import('@/pages/dashboard/OrdersPage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Orders' } },
  { path: '/dashboard/orders/:id', name: 'order', component: () => import('@/pages/dashboard/OrderDetailPage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Order details' } },
  { path: '/dashboard/transactions', name: 'transactions', component: () => import('@/pages/dashboard/TransactionsPage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Transactions' } },
  { path: '/dashboard/disputes', name: 'disputes', component: () => import('@/pages/dashboard/DisputesPage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Disputes' } },
  { path: '/dispute/new', name: 'dispute-new', component: () => import('@/pages/dashboard/NewDisputePage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Open a dispute' } },
  { path: '/dispute/:id', name: 'dispute', component: () => import('@/pages/dashboard/DisputePage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Dispute' } },
  { path: '/dashboard/messages/:id?', name: 'messages', component: () => import('@/pages/dashboard/MessagesPage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Messages' } },
  { path: '/dashboard/account', name: 'account', component: () => import('@/pages/dashboard/AccountPage.vue'), meta: { layout: 'dashboard', requiresAuth: true, title: 'Account' } },

  // ---- 404
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/pages/NotFound.vue'), meta: { title: 'Page not found' } },
]

// Component gallery for reviewing the UI kit (development only).
if (import.meta.env.DEV) {
  routes.unshift({
    path: '/dev/components',
    name: 'dev-components',
    component: () => import('@/pages/dev/ComponentGallery.vue'),
    meta: { title: 'Component gallery' },
  })
}

const DEFAULT_DESCRIPTION =
  'ReDevice — buy and sell used, damaged and for-parts phones. Every IMEI checked, honest grading, escrow payments by Paystack.'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    // Offset clears the sticky header.
    if (to.hash) return { el: to.hash, top: 130, behavior: 'smooth' }
    // Filter/query changes on the same page keep the scroll position.
    if (to.path === from.path) return false
    return { top: 0 }
  },
})

// Auth guards: protected pages send guests to sign in (and back afterwards);
// sign-in and sign-up pages send signed-in users to their dashboard.
router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return safeRedirect(to.query.redirect)
  }
})

router.afterEach((to) => {
  const title = to.meta.title
  document.title = title ? `${title} · ReDevice` : 'ReDevice'
  document.querySelector('meta[name="description"]')?.setAttribute('content', to.meta.description || DEFAULT_DESCRIPTION)
})

export default router
