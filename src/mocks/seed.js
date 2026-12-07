// Deterministic demo data. Bump SEED_VERSION whenever the shape changes so
// browsers holding an older copy in localStorage get re-seeded.
import { deviceArt } from '@/utils/deviceArt'
import { BRANDS, deviceTypeOf } from '@/config/catalog'
import { orderTotals, sellerFee, deliveryOption } from '@/config/fees'
import { referencePrice, roundTo } from './data/pricing'
import { orderNumber } from '@/utils/format'
import { DAY, maskImei, listingSnapshot } from './helpers'

export const SEED_VERSION = 5

// Small seeded PRNG so the demo data is the same on every reset.
function mulberry32(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DEFAULT_PREFS = { orderUpdates: true, messages: true, priceDrops: false, auctionAlerts: true, marketing: false }

function makeUsers(t) {
  const base = (u) => ({
    avatarUrl: '',
    emailVerified: true,
    payoutAccount: null,
    notificationPrefs: { ...DEFAULT_PREFS },
    addresses: [],
    verificationSentAt: null,
    ...u,
  })
  return [
    base({
      id: 1,
      name: 'Ada Okafor',
      email: 'buyer@demo.com',
      password: 'demo1234',
      phone: '+234 803 555 0142',
      location: 'Lekki, Lagos',
      rating: 4.9,
      salesCount: 2,
      memberSince: new Date(t - 420 * DAY).toISOString(),
      addresses: [
        {
          id: 1,
          label: 'Home',
          fullName: 'Ada Okafor',
          phone: '+234 803 555 0142',
          line1: '14 Admiralty Way',
          line2: 'Lekki Phase 1',
          city: 'Lagos',
          state: 'Lagos',
        },
      ],
    }),
    base({
      id: 2,
      name: 'Tunde Bakare',
      email: 'seller@demo.com',
      password: 'demo1234',
      phone: '+234 809 555 0177',
      location: 'Ikeja, Lagos',
      rating: 4.8,
      salesCount: 38,
      memberSince: new Date(t - 760 * DAY).toISOString(),
      payoutAccount: { bankName: 'Guaranty Trust Bank', bankCode: '058', accountName: 'TUNDE BAKARE', last4: '4821' },
    }),
    base({
      id: 3,
      name: 'Chioma’s Phone Hub',
      email: 'chioma@example.com',
      password: 'x-not-a-demo-login',
      phone: '+234 802 555 0110',
      location: 'Wuse 2, Abuja',
      rating: 4.9,
      salesCount: 212,
      memberSince: new Date(t - 1100 * DAY).toISOString(),
    }),
    base({
      id: 4,
      name: 'Kelechi Repairs',
      email: 'kelechi@example.com',
      password: 'x-not-a-demo-login',
      phone: '+234 805 555 0163',
      location: 'Port Harcourt, Rivers',
      rating: 4.6,
      salesCount: 97,
      memberSince: new Date(t - 640 * DAY).toISOString(),
    }),
    base({
      id: 5,
      name: 'Ibrahim Gadgets',
      email: 'ibrahim@example.com',
      password: 'x-not-a-demo-login',
      phone: '+234 806 555 0195',
      location: 'Kano, Kano',
      rating: 4.7,
      salesCount: 143,
      memberSince: new Date(t - 880 * DAY).toISOString(),
    }),
  ]
}

const SELLER_IDS = { s: 2, c: 3, k: 4, i: 5 }

// [brand, model, storage, colour, grade, type, seller, status, faults, networkLock]
const LISTINGS = [
  // Demo seller (seller@demo.com)
  ['apple', 'iPhone 14 Pro', '256GB', 'Purple', 'B', 'buy_now', 's', 'active'],
  ['samsung', 'Galaxy S23', '128GB', 'Green', 'A', 'buy_now', 's', 'active'],
  ['google', 'Pixel 7a', '128GB', 'Blue', 'B', 'auction', 's', 'active'],
  ['apple', 'iPhone 12', '128GB', 'Black', 'D', 'buy_now', 's', 'active', ['Cracked back glass']],
  ['oneplus', 'OnePlus 11', '256GB', 'Green', 'B', 'buy_now', 's', 'active'],
  ['apple', 'iPhone 13', '128GB', 'Blue', 'C', 'buy_now', 's', 'draft'],
  ['xiaomi', 'Redmi Note 13 Pro', '256GB', 'Black', 'A', 'buy_now', 's', 'paused'],
  ['apple', 'iPhone 15 Pro', '256GB', 'Titanium', 'A', 'buy_now', 's', 'sold'], // order: completed
  ['samsung', 'Galaxy S24', '256GB', 'Black', 'A', 'buy_now', 's', 'sold'], // order: shipped
  ['google', 'Pixel 8', '128GB', 'White', 'B', 'buy_now', 's', 'sold'], // order: paid (needs shipping)
  ['apple', 'iPhone 14', '128GB', 'Red', 'B', 'buy_now', 's', 'sold'], // order: disputed
  ['samsung', 'Galaxy Z Flip5', '256GB', 'Purple', 'A', 'buy_now', 's', 'sold'], // order: delivered
  ['motorola', 'Razr 40', '256GB', 'Black', 'C', 'auction', 's', 'ended'],
  // Other sellers
  ['apple', 'iPhone 15 Pro Max', '256GB', 'Titanium', 'A', 'buy_now', 'c', 'active'],
  ['apple', 'iPhone 15', '128GB', 'Black', 'A', 'auction', 'c', 'active'],
  ['apple', 'iPhone 14 Pro', '128GB', 'Gold', 'A', 'buy_now', 'i', 'active'],
  ['apple', 'iPhone 13', '256GB', 'Green', 'B', 'buy_now', 'i', 'active'],
  ['apple', 'iPhone 11', '64GB', 'White', 'C', 'buy_now', 'c', 'active'],
  ['apple', 'iPhone SE (2022)', '64GB', 'Red', 'B', 'buy_now', 'i', 'active'],
  ['apple', 'iPhone 12', '64GB', 'Blue', 'PARTS', 'buy_now', 'k', 'active', ['Does not power on', 'Water damage']],
  ['apple', 'iPhone 13', '128GB', 'Black', 'PARTS', 'buy_now', 'k', 'active', ['iCloud / account locked'], 'locked'],
  ['samsung', 'Galaxy S24 Ultra', '512GB', 'Titanium', 'A', 'auction', 'c', 'active'],
  ['samsung', 'Galaxy S22', '128GB', 'White', 'B', 'buy_now', 'i', 'active'],
  ['samsung', 'Galaxy A54', '128GB', 'Black', 'A', 'buy_now', 'c', 'active'],
  ['samsung', 'Galaxy A34', '128GB', 'Silver', 'C', 'buy_now', 'i', 'active', [], 'carrier'],
  ['samsung', 'Galaxy Note 20 Ultra', '256GB', 'Black', 'D', 'buy_now', 'k', 'active', ['Cracked screen', 'Dead pixels / lines']],
  ['samsung', 'Galaxy S23', '256GB', 'Black', 'PARTS', 'auction', 'k', 'active', ['Cracked screen', 'Does not power on']],
  ['google', 'Pixel 8 Pro', '256GB', 'Blue', 'A', 'buy_now', 'c', 'active'],
  ['google', 'Pixel 7', '128GB', 'Black', 'C', 'buy_now', 'i', 'active'],
  ['google', 'Pixel 6', '128GB', 'Green', 'D', 'buy_now', 'k', 'active', ['Battery needs replacing', 'Camera fault']],
  ['oneplus', 'OnePlus 12', '256GB', 'Black', 'A', 'auction', 'i', 'active'],
  ['oneplus', 'Nord 3', '128GB', 'Green', 'B', 'buy_now', 'c', 'active'],
  ['oneplus', 'OnePlus 10 Pro', '256GB', 'Black', 'PARTS', 'buy_now', 'k', 'active', ['Cracked screen', 'Charging port fault']],
  ['motorola', 'Edge 40', '256GB', 'Black', 'B', 'auction', 'c', 'active'],
  ['motorola', 'Moto G84', '256GB', 'Blue', 'A', 'buy_now', 'i', 'active'],
  ['motorola', 'Moto G54', '128GB', 'Green', 'C', 'buy_now', 'c', 'active', [], 'carrier'],
  ['xiaomi', 'Xiaomi 13T Pro', '512GB', 'Blue', 'A', 'auction', 'i', 'active'],
  ['xiaomi', 'Poco X6', '256GB', 'Black', 'B', 'buy_now', 'c', 'active'],
  ['xiaomi', 'Xiaomi 13', '256GB', 'White', 'B', 'buy_now', 'k', 'active'],
  ['lg', 'LG Velvet', '128GB', 'Red', 'C', 'buy_now', 'i', 'active'],
  ['lg', 'LG Wing', '256GB', 'Black', 'PARTS', 'auction', 'k', 'active', ['Face ID / fingerprint not working', 'Speaker / mic fault']],
  // Tablets and laptops: [..., faults, networkLock, ram]
  ['apple', 'iPad Air (5th gen)', '64GB', 'Blue', 'A', 'buy_now', 'c', 'active', [], 'unlocked', '8GB'],
  ['samsung', 'Galaxy Tab S9', '128GB', 'Graphite', 'B', 'buy_now', 'i', 'active', [], 'unlocked', '8GB'],
  ['apple', 'iPad (10th gen)', '64GB', 'Silver', 'PARTS', 'buy_now', 'k', 'active', ['Cracked screen', 'Does not power on'], 'unlocked', '4GB'],
  ['apple', 'MacBook Air M2', '256GB', 'Silver', 'A', 'buy_now', 'i', 'active', [], null, '8GB'],
  ['apple', 'MacBook Pro 14" M3', '512GB', 'Graphite', 'B', 'auction', 'c', 'active', [], null, '16GB'],
  ['hp', 'HP EliteBook 840 G8', '512GB', 'Silver', 'B', 'buy_now', 'k', 'active', [], null, '16GB'],
  ['dell', 'Dell XPS 13', '512GB', 'Silver', 'C', 'buy_now', 'c', 'active', [], null, '16GB'],
  ['lenovo', 'ThinkPad X1 Carbon Gen 10', '1TB', 'Black', 'A', 'buy_now', 'i', 'active', [], null, '16GB'],
  ['hp', 'HP Pavilion 15', '256GB', 'Silver', 'D', 'buy_now', 'k', 'active', ['Keyboard / trackpad fault', 'Hinge damage'], null, '8GB'],
]

const DESCRIPTIONS = {
  A: (b) =>
    `Excellent condition with no scratches on the screen or body. Battery health ${b}%. Never repaired, all original parts. Comes with the original box and a cable.`,
  B: (b) =>
    `Light hairline scratches on the frame that you only notice up close. The screen is perfect. Battery health ${b}%. Comes with a clear case.`,
  C: (b) =>
    `Used daily for about two years. Visible scuffs on the corners and back, and a couple of light scratches on the screen. Everything works. Battery health ${b}%.`,
  D: (b, faults) =>
    `Works fine but has damage: ${faults.join(', ').toLowerCase()}. Priced to reflect it. Everything else is tested and working${b ? `, battery health ${b}%` : ''}.`,
  PARTS: (b, faults) =>
    `Sold as-is for parts or repair: ${faults.join(', ').toLowerCase()}. No returns for the listed faults. Board and housing are in good shape.`,
}

const BATTERY_RANGE = { A: [88, 100], B: [82, 92], C: [76, 86], D: [72, 85], PARTS: null }

function makeImei(rand) {
  // 15 digits, never ending in 0000 (that suffix is the mock "blacklisted" trigger).
  let s = '35'
  for (let i = 0; i < 13; i++) s += Math.floor(rand() * 10)
  return s.endsWith('0000') ? `${s.slice(0, -1)}7` : s
}

function makeListings(t, rand) {
  const pick = (min, max) => Math.round(min + rand() * (max - min))
  let auctionIndex = 0
  return LISTINGS.map((row, index) => {
    const [brand, model, storage, colour, grade, type, sellerKey, status, faults = [], networkLock = 'unlocked', ram = null] = row
    const deviceType = deviceTypeOf(brand, model) || 'phone'
    const range = BATTERY_RANGE[grade]
    const batteryHealth = range ? pick(range[0], range[1]) : null
    const ref = referencePrice(model, storage, grade)
    const price = roundTo(ref * (0.94 + rand() * 0.1), 1000)
    // Laptops have no IMEI.
    const imeiFull = deviceType === 'laptop' ? '' : makeImei(rand)
    const createdAt = new Date(t - pick(1, 30) * DAY - pick(0, 20) * 3600000).toISOString()
    const cracked = faults.includes('Cracked screen')
    const art = { brand, colour, type: deviceType }
    const photos = [
      deviceArt({ ...art, view: 'front', cracked }),
      deviceArt({ ...art, view: 'back' }),
      deviceArt({ ...art, view: 'angle', cracked }),
    ]

    let auction = null
    let displayPrice = price
    if (type === 'auction') {
      const startPrice = roundTo(price * 0.55, 1000)
      const bidCount = status === 'ended' ? 0 : pick(0, 14)
      const currentBid = bidCount ? roundTo(startPrice + (price - startPrice) * (0.2 + rand() * 0.6), 500) : 0
      // Spread live auctions over the next 1–5 days; the demo seller's ended one finished yesterday.
      const endsAt =
        status === 'ended'
          ? new Date(t - DAY).toISOString()
          : new Date(t + (1 + (auctionIndex++ % 5)) * DAY + pick(1, 20) * 3600000).toISOString()
      auction = { startPrice, currentBid, bidCount, endsAt, highBidderId: bidCount ? 3 : null }
      displayPrice = currentBid || startPrice
    }

    return {
      id: index + 1,
      sellerId: SELLER_IDS[sellerKey],
      title: `${model} ${ram && deviceType === 'laptop' ? `${ram}/` : ''}${storage} – ${colour}`,
      deviceType,
      brand,
      model,
      storage,
      ram,
      colour,
      grade,
      batteryHealth,
      networkLock: deviceType === 'laptop' ? null : networkLock,
      imei: maskImei(imeiFull),
      imeiFull,
      imeiCheck: !imeiFull
        ? { status: 'not_applicable', checkedAt: null }
        : { status: status === 'draft' ? 'pending' : 'clean', checkedAt: status === 'draft' ? null : createdAt },
      faults,
      description: DESCRIPTIONS[grade](batteryHealth, faults),
      photos,
      type,
      price: displayPrice,
      auction,
      status,
      views: pick(40, 1800),
      saves: pick(0, 60),
      createdAt,
    }
  })
}

const BUYER_ADDRESS = {
  fullName: 'Ada Okafor',
  phone: '+234 803 555 0142',
  line1: '14 Admiralty Way',
  line2: 'Lekki Phase 1',
  city: 'Lagos',
  state: 'Lagos',
}

function makeOrders(t, listings) {
  const at = (days) => new Date(t - days * DAY).toISOString()
  const plan = [
    { id: 1, listing: 8, status: 'completed', steps: [['paid', 20], ['shipped', 19], ['delivered', 17], ['accepted', 16.5], ['completed', 16.5]] },
    { id: 2, listing: 9, status: 'shipped', steps: [['paid', 3], ['shipped', 2]] },
    { id: 3, listing: 10, status: 'paid', steps: [['paid', 1]] },
    { id: 4, listing: 11, status: 'disputed', steps: [['paid', 9], ['shipped', 8], ['delivered', 6], ['disputed', 5.8]] },
    // Delivered 5 hours ago, so it's inside the 24-hour inspection window.
    { id: 5, listing: 12, status: 'delivered', steps: [['paid', 5], ['shipped', 4], ['delivered', 0.2]] },
  ]
  const delivery = deliveryOption('standard')
  return plan.map((p) => {
    const listing = listings.find((l) => l.id === p.listing)
    const createdDays = p.steps[0][1]
    const totals = orderTotals(listing.price, delivery.price)
    const shipped = p.steps.some(([s]) => s === 'shipped')
    return {
      id: p.id,
      listingId: listing.id,
      listing: listingSnapshot(listing),
      buyerId: 1,
      sellerId: listing.sellerId,
      ...totals,
      sellerFee: sellerFee(listing.price),
      deliveryMethod: delivery.id,
      deliveryAddress: { ...BUYER_ADDRESS },
      trackingNumber: shipped ? `GIG${String(48213907 + createdDays * 131)}` : null,
      carrier: shipped ? 'GIG Logistics' : null,
      paymentReference: `PSK_${String(p.id).padStart(6, '0')}${createdDays}`,
      disputeId: p.status === 'disputed' ? 1 : null,
      inspectionExpiresAt: (() => {
        const delivered = p.steps.find(([s]) => s === 'delivered')
        return delivered ? new Date(t - delivered[1] * DAY + 24 * 3600000).toISOString() : null
      })(),
      status: p.status,
      timeline: [{ status: 'pending', at: new Date(t - createdDays * DAY - 600000).toISOString() }, ...p.steps.map(([status, days]) => ({ status, at: at(days) }))],
      createdAt: new Date(t - createdDays * DAY - 600000).toISOString(),
    }
  })
}

function makeTransactions(t, orders) {
  const at = (days) => new Date(t - days * DAY).toISOString()
  let n = 0
  const tx = (data) => ({ id: ++n, reference: `TXN-${(9100000 + n * 7919).toString(36).toUpperCase()}`, status: 'completed', ...data })
  const list = []

  // Buyer: one purchase per order, paid through Paystack.
  orders.forEach((o) => {
    const paidAt = o.timeline.find((e) => e.status === 'paid').at
    list.push(tx({ userId: 1, type: 'purchase', direction: 'out', amount: o.total, description: `Purchase · ${o.listing.title}`, orderId: o.id, createdAt: paidAt }))
  })

  // Seller: the completed order has been released.
  const done = orders.find((o) => o.status === 'completed')
  list.push(tx({ userId: 2, type: 'sale', direction: 'in', amount: done.amount, description: `Sale · ${done.listing.title}`, orderId: done.id, createdAt: at(16) }))
  list.push(tx({ userId: 2, type: 'fee', direction: 'out', amount: done.sellerFee, description: `Selling fee · ${orderNumber(done.id)}`, orderId: done.id, createdAt: at(16) }))

  // Seller: earlier sales from before the demo orders.
  ;[
    ['Galaxy S21 128GB', 310000, 48],
    ['iPhone 12 Pro 128GB', 455000, 62],
    ['Pixel 6a 128GB', 205000, 75],
    ['iPhone XR 64GB', 160000, 90],
  ].forEach(([title, amount, days]) => {
    list.push(tx({ userId: 2, type: 'sale', direction: 'in', amount, description: `Sale · ${title}`, createdAt: at(days) }))
    list.push(tx({ userId: 2, type: 'fee', direction: 'out', amount: sellerFee(amount), description: 'Selling fee', createdAt: at(days) }))
  })

  list.push(tx({ userId: 2, type: 'payout', direction: 'out', amount: 900000, description: 'Payout to GTBank •••• 4821', createdAt: at(30) }))
  list.push(tx({ userId: 2, type: 'payout', direction: 'out', amount: 150000, description: 'Payout to GTBank •••• 4821', status: 'pending', createdAt: at(2) }))

  return list
}

function makeDisputes(t, orders) {
  const order = orders.find((o) => o.status === 'disputed')
  const at = (days, hours = 0) => new Date(t - days * DAY + hours * 3600000).toISOString()
  return [
    {
      id: 1,
      orderId: order.id,
      openedBy: 1,
      reason: 'not_as_described',
      description:
        'The listing said Grade B with battery health 88%, but the phone shows 79% and there is a dent on the bottom-left corner that isn’t in the photos.',
      desiredOutcome: 'partial_refund',
      evidence: [deviceArt({ brand: 'apple', colour: 'Red', view: 'back' })],
      status: 'open',
      messages: [
        {
          id: 1,
          authorId: 1,
          role: 'buyer',
          authorName: 'Ada Okafor',
          body: 'Hi, the battery health is 79% not 88%, and there’s a dent on the corner. I’ve attached a photo. I’d be happy with a partial refund.',
          attachments: [],
          at: at(5),
        },
        {
          id: 2,
          authorId: 2,
          role: 'seller',
          authorName: 'Tunde Bakare',
          body: 'Sorry about that. It read 88% when I tested it last month. I can offer ₦20,000 back if that works for you.',
          attachments: [],
          at: at(4, 3),
        },
        {
          id: 3,
          authorId: 'admin',
          role: 'admin',
          authorName: 'ReDevice Resolution Team',
          body: 'Thanks both. We’ve received the evidence. If you can’t agree between you, an agent will review the case within 48 hours.',
          attachments: [],
          at: at(4, 6),
        },
      ],
      timeline: [{ status: 'open', at: at(5) }],
      resolution: null,
      createdAt: at(5),
    },
  ]
}

function makeConversations(t, orders) {
  const at = (days, hours = 0) => new Date(t - days * DAY + hours * 3600000).toISOString()
  const msg = (id, senderId, role, body, when, masked = false) => ({ id, senderId, role, body, attachments: [], masked, at: when })
  const paid = orders.find((o) => o.id === 3)
  const shipped = orders.find((o) => o.id === 2)
  return [
    {
      // Pre-purchase question on one of the demo seller's listings. The phone number was hidden.
      id: 1,
      listingId: 1,
      orderId: null,
      buyerId: 1,
      sellerId: 2,
      messages: [
        msg(1, 1, 'buyer', 'Hi! Is the battery original, and has the phone ever been repaired?', at(2, 1)),
        msg(2, 2, 'seller', 'Original battery, never repaired or opened. I can send a short video of it powering on if you like.', at(2, 3)),
        msg(3, 1, 'buyer', 'A video would be great. Can I call you? My number is [contact hidden]', at(1, 2), true),
      ],
      lastRead: { 1: at(1, 2), 2: at(2, 3) },
      blockedBy: [],
      reports: [],
      createdAt: at(2, 1),
      updatedAt: at(1, 2),
    },
    {
      // Order chat: paid, waiting for the seller to ship.
      id: 2,
      listingId: paid.listingId,
      orderId: paid.id,
      buyerId: 1,
      sellerId: 2,
      messages: [
        msg(4, null, 'system', `Order ${orderNumber(paid.id)} is paid and held in escrow. You can now share contact details.`, at(1)),
        msg(5, 1, 'buyer', 'Hi Tunde, just paid. When do you think you can send it? I’m in Lekki.', at(1, 1)),
      ],
      lastRead: { 1: at(1, 1) },
      blockedBy: [],
      reports: [],
      createdAt: at(1),
      updatedAt: at(1, 1),
    },
    {
      // Order chat: shipped.
      id: 3,
      listingId: shipped.listingId,
      orderId: shipped.id,
      buyerId: 1,
      sellerId: 2,
      messages: [
        msg(6, null, 'system', `Order ${orderNumber(shipped.id)} is paid and held in escrow. You can now share contact details.`, at(3)),
        msg(7, 2, 'seller', `Sent with GIG Logistics this morning, tracking ${shipped.trackingNumber}. It usually takes 2–3 days to Lagos.`, at(2, 2)),
      ],
      lastRead: { 2: at(2, 2) },
      blockedBy: [],
      reports: [],
      createdAt: at(3),
      updatedAt: at(2, 2),
    },
  ]
}

export function createSeed() {
  const t = Date.now()
  const rand = mulberry32(2026)
  const users = makeUsers(t)
  const listings = makeListings(t, rand)
  const orders = makeOrders(t, listings)
  return {
    version: SEED_VERSION,
    seededAt: new Date(t).toISOString(),
    users,
    listings,
    orders,
    transactions: makeTransactions(t, orders),
    disputes: makeDisputes(t, orders),
    conversations: makeConversations(t, orders),
    saves: { 1: [14, 22, 28] },
    sessions: {},
    payments: {},
    tickets: [],
    resetRequests: [],
  }
}

// Sanity check the catalogue covers every seeded brand.
if (import.meta.env.DEV) {
  const slugs = new Set(BRANDS.map((b) => b.slug))
  LISTINGS.forEach((row) => {
    if (!slugs.has(row[0])) console.warn(`[seed] Unknown brand "${row[0]}"`)
  })
}
