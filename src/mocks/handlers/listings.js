import { BRANDS, DEVICE_TYPES, NETWORK_LOCKS, modelsFor, rulesFor } from '@/config/catalog'
import { GRADE_ORDER } from '@/config/grades'
import { AUCTION_DURATIONS, minNextBid } from '@/config/auctions'
import { formatMoney } from '@/utils/format'
import { DAY, byNewest, fail, maskImei, nextId, now, paginate, parseList, publicListing, requireUser, toNumber } from '../helpers'

// ---------- Search ----------

const haystack = (l) => [l.title, l.brand, l.model, l.colour, l.storage, l.description, ...l.faults].join(' ').toLowerCase()

export function filterListings(listings, query) {
  const q = String(query.q || '').trim().toLowerCase()
  const deviceTypes = parseList(query.deviceType)
  const brands = parseList(query.brand)
  const models = parseList(query.model)
  const storages = parseList(query.storage)
  const grades = parseList(query.grade).map((g) => g.toUpperCase())
  const locks = parseList(query.lock)
  const faults = parseList(query.faults)
  const minPrice = toNumber(query.minPrice)
  const maxPrice = toNumber(query.maxPrice)

  return listings.filter((l) => {
    if (q) {
      const digits = q.replace(/\D/g, '')
      const imeiMatch = digits.length >= 4 && digits.length === q.replace(/\s/g, '').length && l.imeiFull?.includes(digits)
      const text = haystack(l)
      if (!imeiMatch && !q.split(/\s+/).every((token) => text.includes(token))) return false
    }
    if (deviceTypes.length && !deviceTypes.includes(l.deviceType)) return false
    if (brands.length && !brands.includes(l.brand)) return false
    if (models.length && !models.includes(l.model)) return false
    if (storages.length && !storages.includes(l.storage)) return false
    if (grades.length && !grades.includes(l.grade)) return false
    if (locks.length && !locks.includes(l.networkLock)) return false
    if (query.type && l.type !== query.type) return false
    if (minPrice !== null && l.price < minPrice) return false
    if (maxPrice !== null && l.price > maxPrice) return false
    if (faults.length) {
      if (faults.includes('none') && l.faults.length) return false
      if (faults.includes('any') && !l.faults.length) return false
      const named = faults.filter((f) => f !== 'none' && f !== 'any')
      if (named.length && !named.some((f) => l.faults.includes(f))) return false
    }
    return true
  })
}

const SORTS = {
  newest: byNewest,
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
  // Auctions ending soonest first, then everything else by newest.
  ending_soon: (a, b) => {
    const ea = a.auction ? new Date(a.auction.endsAt).getTime() : Infinity
    const eb = b.auction ? new Date(b.auction.endsAt).getTime() : Infinity
    return ea - eb || byNewest(a, b)
  },
  // "Best deals": furthest below the typical price for that grade/model.
  best_deals: (a, b) => a.price / (a.views + 400) - b.price / (b.views + 400),
}

// ---------- Validation for create / update ----------

const brandSlugs = BRANDS.map((b) => b.slug)
const lockValues = NETWORK_LOCKS.map((n) => n.value)
const durations = AUCTION_DURATIONS.map((d) => d.value)

function validateListing(data, { publish }) {
  const errors = {}
  if (!brandSlugs.includes(data.brand)) errors.brand = 'Choose a brand.'
  if (publish) {
    const rules = rulesFor(data.deviceType)
    if (!DEVICE_TYPES.some((d) => d.value === data.deviceType)) errors.deviceType = 'Choose the type of device.'
    if (!data.model || !modelsFor(data.brand, data.deviceType).includes(data.model)) errors.model = 'Choose a model.'
    if (!data.storage) errors.storage = 'Choose the storage size.'
    if (!data.colour) errors.colour = 'Choose a colour.'
    if (!GRADE_ORDER.includes(data.grade)) errors.grade = 'Choose a grade.'
    if (rules.networkLock && !lockValues.includes(data.networkLock)) errors.networkLock = 'Choose the network lock status.'
    if (data.batteryHealth !== null && data.batteryHealth !== undefined && (data.batteryHealth < 0 || data.batteryHealth > 100))
      errors.batteryHealth = 'Battery health is a percentage from 0 to 100.'
    const imei = String(data.imei || '')
    if (rules.imei === 'required' || (rules.imei === 'optional' && imei)) {
      if (!/^\d{15}$/.test(imei)) errors.imei = 'Enter the 15-digit IMEI (dial *#06# to find it).'
      else if (imei.endsWith('0000')) errors.imei = 'This IMEI is blacklisted and can’t be listed.'
    }
    if (!data.photos?.length) errors.photos = 'Add at least one photo.'
    if (!String(data.description || '').trim()) errors.description = 'Add a short description.'
    if (data.type === 'auction') {
      if (!(data.startPrice > 0)) errors.startPrice = 'Enter a starting price.'
      if (!durations.includes(Number(data.durationDays))) errors.durationDays = 'Choose how long the auction runs.'
    } else if (!(data.price > 0)) {
      errors.price = 'Enter a price.'
    }
  }
  if (Object.keys(errors).length) fail(422, 'Please check the highlighted fields.', errors)
}

function applyFields(listing, data) {
  const fields = ['deviceType', 'brand', 'model', 'storage', 'ram', 'colour', 'grade', 'batteryHealth', 'networkLock', 'faults', 'description', 'photos', 'type']
  fields.forEach((f) => {
    if (data[f] !== undefined) listing[f] = data[f]
  })
  if (data.imei !== undefined && /^\d{15}$/.test(String(data.imei))) {
    listing.imeiFull = String(data.imei)
    listing.imei = maskImei(listing.imeiFull)
    listing.imeiCheck = { status: listing.imeiFull.endsWith('0000') ? 'blacklisted' : 'clean', checkedAt: now() }
  }
  if (listing.deviceType === 'laptop') {
    // Laptops have no IMEI or network lock.
    listing.networkLock = null
    listing.imeiFull = ''
    listing.imei = ''
    listing.imeiCheck = { status: 'not_applicable', checkedAt: null }
  }
  const size = listing.deviceType === 'laptop' && listing.ram ? `${listing.ram}/${listing.storage || ''}` : listing.storage
  listing.title = [listing.model, size].filter(Boolean).join(' ') + (listing.colour ? ` – ${listing.colour}` : '')
  if (listing.type === 'auction') {
    const startPrice = Number(data.startPrice ?? listing.auction?.startPrice ?? 0)
    const days = Number(data.durationDays ?? 0)
    listing.auction = {
      startPrice,
      currentBid: listing.auction?.currentBid || 0,
      bidCount: listing.auction?.bidCount || 0,
      endsAt: days ? new Date(Date.now() + days * DAY).toISOString() : listing.auction?.endsAt || new Date(Date.now() + 3 * DAY).toISOString(),
      highBidderId: listing.auction?.highBidderId || null,
    }
    listing.price = listing.auction.currentBid || startPrice
  } else {
    listing.auction = null
    if (data.price !== undefined) listing.price = Number(data.price)
  }
}

function findListing(db, id) {
  const listing = db.listings.find((l) => l.id === id)
  if (!listing) fail(404, 'This listing doesn’t exist or has been removed.')
  return listing
}

function ownListing(ctx) {
  const user = requireUser(ctx)
  const listing = findListing(ctx.db, ctx.params.id)
  if (listing.sellerId !== user.id) fail(403, 'You can only change your own listings.')
  return listing
}

export default [
  {
    method: 'GET',
    path: '/listings',
    handler: ({ query, db, user }) => {
      // Demo trigger for the error state.
      if (String(query.q || '').trim().toLowerCase() === 'error') fail(500, 'Search is temporarily unavailable. Please try again.')
      const visible = db.listings.filter((l) => l.status === 'active')
      const results = filterListings(visible, query).sort(SORTS[query.sort] || SORTS.newest)
      const page = paginate(results, query)
      return { ...page, items: page.items.map((l) => publicListing(l, db, user)) }
    },
  },
  {
    method: 'GET',
    path: '/listings/:id',
    handler: ({ params, db, user }) => {
      const listing = findListing(db, params.id)
      const isOwner = user?.id === listing.sellerId
      if (listing.status === 'draft' && !isOwner) fail(404, 'This listing doesn’t exist or has been removed.')
      if (!isOwner) listing.views += 1
      return publicListing(listing, db, user)
    },
  },
  {
    method: 'GET',
    path: '/listings/:id/similar',
    handler: ({ params, db, user }) => {
      const listing = findListing(db, params.id)
      const score = (l) => (l.model === listing.model ? 3 : 0) + (l.brand === listing.brand ? 2 : 0) + (l.grade === listing.grade ? 1 : 0)
      return db.listings
        .filter((l) => l.id !== listing.id && l.status === 'active')
        .sort((a, b) => score(b) - score(a) || byNewest(a, b))
        .slice(0, 8)
        .map((l) => publicListing(l, db, user))
    },
  },
  {
    method: 'POST',
    path: '/listings',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const data = ctx.body
      const publish = data.status !== 'draft'
      validateListing(data, { publish })
      const listing = {
        id: nextId(ctx.db.listings),
        deviceType: 'phone',
        ram: null,
        sellerId: user.id,
        faults: [],
        photos: [],
        description: '',
        batteryHealth: null,
        networkLock: 'unlocked',
        imei: '',
        imeiFull: '',
        imeiCheck: { status: 'pending', checkedAt: null },
        type: 'buy_now',
        price: 0,
        auction: null,
        status: publish ? 'active' : 'draft',
        views: 0,
        saves: 0,
        createdAt: now(),
      }
      applyFields(listing, data)
      ctx.db.listings.unshift(listing)
      return publicListing(listing, ctx.db, user)
    },
  },
  {
    method: 'PATCH',
    path: '/listings/:id',
    handler: (ctx) => {
      const listing = ownListing(ctx)
      const data = ctx.body
      const changingFields = Object.keys(data).some((k) => k !== 'status')

      if (listing.status === 'sold' && changingFields) fail(409, 'Sold listings can’t be edited because a buyer has already paid for this device.', {}, 'listing_locked')
      if (listing.type === 'auction' && listing.auction?.bidCount && changingFields)
        fail(409, 'This auction already has bids, so its details are locked.', {}, 'listing_locked')

      if (data.status) {
        const allowed = { active: ['draft', 'paused', 'ended'], paused: ['active'], draft: ['draft'] }
        if (!allowed[data.status]?.includes(listing.status) && data.status !== listing.status)
          fail(409, `A ${listing.status} listing can’t be set to ${data.status}.`, {}, 'invalid_status')
      }

      const nextStatus = data.status || listing.status
      const merged = {
        ...listing,
        imei: listing.imeiFull,
        startPrice: listing.auction?.startPrice,
        // An existing auction keeps its end time unless a new duration is sent.
        durationDays: listing.auction ? AUCTION_DURATIONS[1].value : undefined,
        ...data,
      }
      validateListing(merged, { publish: nextStatus === 'active' })
      if (changingFields) applyFields(listing, data)
      // Relisting an ended auction starts a fresh one.
      if (data.status === 'active' && listing.status === 'ended' && listing.type === 'auction') {
        listing.auction = { ...listing.auction, currentBid: 0, bidCount: 0, highBidderId: null, endsAt: new Date(Date.now() + (Number(data.durationDays) || 3) * DAY).toISOString() }
        listing.price = listing.auction.startPrice
      }
      listing.status = nextStatus
      return publicListing(listing, ctx.db, ctx.user)
    },
  },
  {
    method: 'DELETE',
    path: '/listings/:id',
    handler: (ctx) => {
      const listing = ownListing(ctx)
      if (listing.status === 'sold') fail(409, 'Sold listings are kept for your order records and can’t be deleted.', {}, 'listing_locked')
      ctx.db.listings = ctx.db.listings.filter((l) => l.id !== listing.id)
      return null
    },
  },
  {
    method: 'POST',
    path: '/listings/:id/bids',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const listing = findListing(ctx.db, ctx.params.id)
      if (listing.type !== 'auction') fail(409, 'This listing isn’t an auction.')
      if (listing.sellerId === user.id) fail(403, 'You can’t bid on your own listing.')
      if (listing.status !== 'active') fail(409, 'This auction has ended.', {}, 'auction_ended')
      const amount = Number(ctx.body.amount)
      const min = minNextBid(listing.auction)
      if (!(amount >= min)) fail(422, 'Your bid is too low.', { amount: `Bid at least ${formatMoney(min)}.` })
      listing.auction.currentBid = amount
      listing.auction.bidCount += 1
      listing.auction.highBidderId = user.id
      listing.price = amount
      return publicListing(listing, ctx.db, user)
    },
  },
  {
    method: 'POST',
    path: '/listings/:id/save',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const listing = findListing(ctx.db, ctx.params.id)
      const saved = (ctx.db.saves[user.id] ||= [])
      if (!saved.includes(listing.id)) {
        saved.push(listing.id)
        listing.saves += 1
      }
      return { saved: true, saves: listing.saves }
    },
  },
  {
    method: 'DELETE',
    path: '/listings/:id/save',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const listing = findListing(ctx.db, ctx.params.id)
      const saved = ctx.db.saves[user.id] || []
      if (saved.includes(listing.id)) {
        ctx.db.saves[user.id] = saved.filter((id) => id !== listing.id)
        listing.saves = Math.max(0, listing.saves - 1)
      }
      return { saved: false, saves: listing.saves }
    },
  },
  {
    method: 'GET',
    path: '/me/listings',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const statuses = parseList(ctx.query.status)
      const q = String(ctx.query.q || '').trim().toLowerCase()
      const mine = ctx.db.listings
        .filter((l) => l.sellerId === user.id)
        .filter((l) => !statuses.length || statuses.includes(l.status))
        .filter((l) => !q || l.title.toLowerCase().includes(q))
        .sort(byNewest)
      const counts = Object.fromEntries(
        ['active', 'paused', 'draft', 'sold', 'ended'].map((s) => [s, ctx.db.listings.filter((l) => l.sellerId === user.id && l.status === s).length]),
      )
      const page = paginate(mine, ctx.query, 10)
      return { ...page, items: page.items.map((l) => publicListing(l, ctx.db, user)), counts }
    },
  },
  {
    method: 'GET',
    path: '/me/saved',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const ids = ctx.db.saves[user.id] || []
      return ctx.db.listings.filter((l) => ids.includes(l.id)).map((l) => publicListing(l, ctx.db, user))
    },
  },
  {
    method: 'POST',
    path: '/imei/check',
    handler: ({ body }) => {
      const imei = String(body.imei || '').replace(/\s/g, '')
      if (!/^\d{15}$/.test(imei)) fail(422, 'Please check the IMEI.', { imei: 'Enter the 15-digit IMEI (dial *#06# to find it).' })
      const blacklisted = imei.endsWith('0000')
      return {
        status: blacklisted ? 'blacklisted' : 'clean',
        checkedAt: now(),
        imei: maskImei(imei),
        message: blacklisted
          ? 'This IMEI is reported lost or stolen and can’t be listed.'
          : 'Not reported lost or stolen. No outstanding finance found.',
      }
    },
  },
]
