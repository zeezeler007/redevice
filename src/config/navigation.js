import {
  LayoutDashboard,
  List,
  CirclePlus,
  Package,
  Receipt,
  Scale,
  Settings,
  MessageCircle,
} from 'lucide-vue-next'
import { BRANDS, DEVICE_TYPES } from './catalog'

// Category bar pills. `query` is matched against the /search query string.
export const CATEGORY_LINKS = [
  { label: 'All devices', to: { path: '/search' }, query: {} },
  ...DEVICE_TYPES.map((t) => ({ label: t.label, to: { path: '/search', query: { device: t.value } }, query: { device: t.value } })),
  { divider: true },
  ...BRANDS.map((b) => ({ label: b.name, to: { path: '/search', query: { brand: b.slug } }, query: { brand: b.slug } })),
  { divider: true },
  { label: 'Damaged & parts', to: { path: '/search', query: { grade: 'PARTS' } }, query: { grade: 'PARTS' } },
  { label: 'Auctions', to: { path: '/search', query: { type: 'auction' } }, query: { type: 'auction' } },
  { label: 'Price guide', to: { path: '/', hash: '#worth' } },
]

// Query keys the category bar cares about when deciding which pill is active.
export const CATEGORY_KEYS = ['device', 'brand', 'grade', 'type']

export const DASHBOARD_NAV = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, exact: true },
  { label: 'My listings', to: '/dashboard/listings', icon: List, exclude: ['/dashboard/listings/new'] },
  { label: 'Create listing', to: '/dashboard/listings/new', icon: CirclePlus, exact: true },
  { label: 'Orders', to: '/dashboard/orders', icon: Package },
  { label: 'Messages', to: '/dashboard/messages', icon: MessageCircle, badge: 'messages' },
  { label: 'Transactions', to: '/dashboard/transactions', icon: Receipt },
  { label: 'Disputes', to: '/dashboard/disputes', icon: Scale, also: ['/dispute'] },
  { label: 'Account', to: '/dashboard/account', icon: Settings },
]

export const FOOTER_COLUMNS = [
  {
    title: 'Shop by make',
    links: [
      { label: 'Apple', to: '/search?brand=apple' },
      { label: 'Samsung', to: '/search?brand=samsung' },
      { label: 'Google', to: '/search?brand=google' },
      { label: 'OnePlus', to: '/search?brand=oneplus' },
      { label: 'Tablets', to: '/search?device=tablet' },
      { label: 'Laptops', to: '/search?device=laptop' },
    ],
  },
  {
    title: 'Selling',
    links: [
      { label: 'What’s my phone worth?', to: '/#worth' },
      { label: 'Sell a broken, cracked, water-damaged or locked device', to: '/dashboard/listings/new' },
      { label: 'Sell for parts', to: '/dashboard/listings/new' },
      { label: 'Bulk price check', to: '/#worth' },
      { label: 'Fees & payouts', to: '/fees' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'FAQ', to: '/faq' },
      { label: 'Support', to: '/support' },
      { label: 'Returns', to: '/returns' },
    ],
  },
]

export const LEGAL_LINKS = [
  { label: 'About', to: '/faq' },
  { label: 'Terms', to: '/terms' },
  { label: 'Privacy', to: '/privacy' },
  { label: 'Prohibited items', to: '/terms#prohibited-items' },
  { label: 'Returns', to: '/returns' },
  { label: 'Copyright', to: '/copyright' },
]

// Placeholder handles — replace with the real accounts.
export const SOCIAL_LINKS = [
  { label: 'Instagram', href: 'https://instagram.com/' },
  { label: 'X', href: 'https://x.com/' },
  { label: 'TikTok', href: 'https://tiktok.com/' },
  { label: 'YouTube', href: 'https://youtube.com/' },
]
