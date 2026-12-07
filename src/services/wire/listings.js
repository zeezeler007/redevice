// Listings ↔ the backend `listings` + `listing_images` tables.
import { compact, fromApi, money, num, toApi } from './common'
import { decodePublicUser, encodePublicUser } from './users'

// ---------- Listing (list item and detail) ----------

export function decodeListing(w) {
  if (!w) return null
  const images = [...(w.images || [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
  const photos = images.length ? images.map((i) => i.image_url) : w.primary_image_url ? [w.primary_image_url] : []
  return {
    id: w.id,
    sellerId: w.seller_id,
    seller: decodePublicUser(w.seller),
    title: w.title,
    deviceType: w.device_type || 'phone',
    brand: fromApi.brand(w.brand),
    model: w.model,
    storage: w.storage,
    ram: w.ram || null,
    colour: w.colour || '',
    grade: w.condition_tier,
    batteryHealth: num(w.battery_health),
    networkLock: w.network_lock || null,
    imei: w.imei_masked || '',
    imeiCheck: { status: w.imei_status || 'pending', checkedAt: w.imei_checked_at || null },
    faults: Array.isArray(w.flaws_json) ? w.flaws_json : [],
    description: w.description || '',
    photos,
    type: w.listing_type || 'buy_now',
    price: money(w.price),
    auction: w.auction
      ? {
          startPrice: money(w.auction.start_price),
          currentBid: money(w.auction.current_bid),
          bidCount: num(w.auction.bid_count) || 0,
          endsAt: w.auction.ends_at,
          highBidderId: w.auction.high_bidder_id ?? null,
        }
      : null,
    status: fromApi.listingStatus(w.status),
    views: num(w.views) || 0,
    saves: num(w.saves_count) || 0,
    createdAt: w.created_at,
    saved: Boolean(w.is_saved),
    isOwner: Boolean(w.is_owner),
  }
}

/** Mock side. `detail` adds the full image gallery. */
export function encodeListing(l, { detail = false } = {}) {
  if (!l) return null
  return {
    id: l.id,
    seller_id: l.sellerId,
    seller: encodePublicUser(l.seller),
    title: l.title,
    device_type: l.deviceType,
    brand: toApi.brand(l.brand),
    model: l.model,
    storage: l.storage,
    ram: l.ram || null,
    colour: l.colour,
    condition_tier: l.grade,
    price: l.price,
    battery_health: l.batteryHealth,
    network_lock: l.networkLock,
    imei_masked: l.imei || null,
    imei_status: l.imeiCheck?.status,
    imei_checked_at: l.imeiCheck?.checkedAt || null,
    flaws_json: l.faults,
    description: l.description,
    primary_image_url: l.photos[0] || null,
    ...(detail ? { images: l.photos.map((url, i) => ({ id: i + 1, image_url: url, is_primary: i === 0 ? 1 : 0 })) } : {}),
    listing_type: l.type,
    auction: l.auction
      ? {
          start_price: l.auction.startPrice,
          current_bid: l.auction.currentBid,
          bid_count: l.auction.bidCount,
          ends_at: l.auction.endsAt,
          high_bidder_id: l.auction.highBidderId,
        }
      : null,
    status: toApi.listingStatus(l.status),
    views: l.views,
    saves_count: l.saves,
    is_saved: l.saved,
    is_owner: l.isOwner,
    created_at: l.createdAt,
  }
}

// ---------- Create / update ----------

export function encodeListingInput(d) {
  return compact({
    status: d.status === undefined ? undefined : toApi.listingStatus(d.status),
    device_type: d.deviceType,
    brand: d.brand === undefined ? undefined : toApi.brand(d.brand),
    model: d.model,
    storage: d.storage,
    ram: d.ram,
    colour: d.colour,
    condition_tier: d.grade,
    battery_health: d.batteryHealth,
    network_lock: d.networkLock,
    imei: d.imei,
    flaws_json: d.faults,
    description: d.description,
    image_urls: d.photos,
    listing_type: d.type,
    price: d.price,
    start_price: d.startPrice,
    duration_days: d.durationDays,
  })
}

export function decodeListingInput(w) {
  return compact({
    status: w.status === undefined ? undefined : fromApi.listingStatus(w.status),
    deviceType: w.device_type,
    brand: w.brand === undefined ? undefined : fromApi.brand(w.brand),
    model: w.model,
    storage: w.storage,
    ram: w.ram,
    colour: w.colour,
    grade: w.condition_tier,
    batteryHealth: w.battery_health,
    networkLock: w.network_lock,
    imei: w.imei,
    faults: w.flaws_json,
    description: w.description,
    photos: w.image_urls,
    type: w.listing_type,
    price: w.price,
    startPrice: w.start_price,
    durationDays: w.duration_days,
  })
}

// Form field names when the API reports validation errors on these fields.
export const LISTING_FIELD_ERRORS = {
  condition_tier: 'grade',
  flaws_json: 'faults',
  image_urls: 'photos',
  listing_type: 'type',
}

// ---------- Search filters (GET /listings/get.php) ----------

export function encodeListingQuery(f = {}) {
  return compact({
    q: f.q || undefined,
    device_type: f.deviceType?.length ? [].concat(f.deviceType).join(',') : undefined,
    brand: f.brand?.length ? [].concat(f.brand).map(toApi.brand).join(',') : undefined,
    model: f.model?.length ? [].concat(f.model).join(',') : undefined,
    storage: f.storage?.length ? [].concat(f.storage).join(',') : undefined,
    condition: f.grade?.length ? [].concat(f.grade).join(',') : undefined,
    min_price: f.minPrice ?? undefined,
    max_price: f.maxPrice ?? undefined,
    listing_type: f.type || undefined,
    flaws: f.faults?.length ? [].concat(f.faults).join(',') : undefined,
    network_lock: f.lock?.length ? [].concat(f.lock).join(',') : undefined,
    sort: f.sort || undefined,
    page: f.page || undefined,
    per_page: f.pageSize || undefined,
  })
}

const split = (v) => (v ? String(v).split(',').filter(Boolean) : undefined)

export function decodeListingQuery(q = {}) {
  return compact({
    q: q.q,
    deviceType: split(q.device_type),
    brand: split(q.brand)?.map(fromApi.brand),
    model: split(q.model),
    storage: split(q.storage),
    grade: split(q.condition),
    minPrice: q.min_price,
    maxPrice: q.max_price,
    type: q.listing_type,
    faults: split(q.flaws),
    lock: split(q.network_lock),
    sort: q.sort,
    page: q.page,
    pageSize: q.per_page,
  })
}

// ---------- Small responses ----------

export const decodeImeiCheck = (w) => ({ status: w.imei_status, imei: w.imei_masked, checkedAt: w.checked_at, message: w.message })
export const encodeImeiCheck = (r) => ({ imei_status: r.status, imei_masked: r.imei, checked_at: r.checkedAt, message: r.message })

export const decodeSave = (w) => ({ saved: Boolean(w.is_saved), saves: num(w.saves_count) || 0 })
export const encodeSave = (r) => ({ is_saved: r.saved, saves_count: r.saves })

export const decodeSuggestion = (w) => ({
  type: w.type,
  label: w.label,
  deviceType: w.device_type || '',
  query: compact({ brand: w.brand ? fromApi.brand(w.brand) : undefined, model: w.model || undefined }),
  count: num(w.count) ?? undefined,
})
export const encodeSuggestion = (s) => ({
  type: s.type,
  label: s.label,
  device_type: s.deviceType || null,
  brand: s.query?.brand ? toApi.brand(s.query.brand) : null,
  model: s.query?.model || null,
  count: s.count ?? null,
})

export const decodePriceEstimate = (w) => ({
  brand: fromApi.brand(w.brand),
  model: w.model,
  grade: w.condition_tier,
  storage: w.storage,
  low: money(w.low_price),
  median: money(w.median_price),
  high: money(w.high_price),
  sampleSize: num(w.sample_size) || 0,
  updatedAt: w.updated_at,
})
export const encodePriceEstimate = (r) => ({
  brand: toApi.brand(r.brand),
  model: r.model,
  condition_tier: r.grade,
  storage: r.storage,
  low_price: r.low,
  median_price: r.median,
  high_price: r.high,
  sample_size: r.sampleSize,
  updated_at: r.updatedAt,
})
