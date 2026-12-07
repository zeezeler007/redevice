// Small helpers shared by listing cards, the detail page and the spec table.
import { deviceArt } from '@/utils/deviceArt'

export const LOCK_LABELS = {
  unlocked: 'Unlocked',
  carrier: 'Carrier locked',
  locked: 'Activation locked',
}

export const coverPhoto = (listing) => listing.photos?.[0] || deviceArt({ brand: listing.brand, colour: listing.colour, type: listing.deviceType })

// "16GB RAM · 512GB" for laptops and tablets with RAM, otherwise just the storage.
export const sizeLabel = (listing) => (listing.ram && listing.deviceType !== 'phone' ? `${listing.ram} RAM · ${listing.storage}` : listing.storage)

// "IMEI CHECKED ✓ · UNLOCKED · BATTERY 89%"
export function metaLine(listing) {
  const imei = listing.imeiCheck?.status
  return [
    imei === 'not_applicable' ? null : imei === 'clean' ? 'IMEI checked ✓' : imei === 'blacklisted' ? 'IMEI blacklisted' : 'IMEI check pending',
    listing.networkLock ? LOCK_LABELS[listing.networkLock] || listing.networkLock : null,
    listing.batteryHealth === null || listing.batteryHealth === undefined ? 'Battery unknown' : `Battery ${listing.batteryHealth}%`,
  ]
    .filter(Boolean)
    .join(' · ')
}
