// Shared model for the create and edit listing forms.
import { uploadService } from '@/services/uploadService'
import { rulesFor } from '@/config/catalog'

export const STEPS = [
  { id: 'device', label: 'Device' },
  { id: 'condition', label: 'Condition' },
  { id: 'photos', label: 'Photos' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'review', label: 'Review' },
]

// Which step each API field lives on, for jumping to server errors.
export const FIELD_STEP = {
  deviceType: 0, brand: 0, model: 0, storage: 0, ram: 0, colour: 0, imei: 0,
  grade: 1, batteryHealth: 1, networkLock: 1, faults: 1, description: 1,
  photos: 2,
  type: 3, price: 3, startPrice: 3, durationDays: 3,
}

export function emptyForm(prefill = {}) {
  return {
    deviceType: 'phone',
    brand: '',
    model: '',
    storage: '',
    ram: '',
    colour: '',
    imei: '',
    imeiLocked: false, // already checked on an existing listing
    maskedImei: '',
    imeiCheck: null, // { status, message, imei }
    grade: '',
    batteryHealth: '',
    batteryUnknown: false,
    networkLock: 'unlocked',
    faults: [],
    description: '',
    photos: [], // [{ id, url, file? }]
    type: 'buy_now',
    price: '',
    startPrice: '',
    durationDays: 3,
    ...prefill,
  }
}

export function fromListing(l) {
  const checked = l.imeiCheck?.status === 'clean'
  return emptyForm({
    deviceType: l.deviceType || 'phone',
    brand: l.brand || '',
    model: l.model || '',
    storage: l.storage || '',
    ram: l.ram || '',
    colour: l.colour || '',
    imeiLocked: checked,
    maskedImei: l.imei || '',
    imeiCheck: checked ? { status: 'clean', imei: l.imei, message: 'Checked when the listing was created.' } : null,
    grade: l.grade || '',
    batteryHealth: l.batteryHealth ?? '',
    batteryUnknown: l.batteryHealth === null && Boolean(l.grade),
    networkLock: l.networkLock || (l.deviceType === 'laptop' ? null : 'unlocked'),
    faults: [...(l.faults || [])],
    description: l.description || '',
    photos: (l.photos || []).map((url, i) => ({ id: `existing-${i}`, url })),
    type: l.type || 'buy_now',
    price: l.type === 'buy_now' && l.price ? l.price : '',
    startPrice: l.auction?.startPrice || '',
    durationDays: 3,
  })
}

const clean = (errors) => Object.fromEntries(Object.entries(errors).filter(([, v]) => v))

export const validators = {
  device: (f) => {
    const imeiRule = rulesFor(f.deviceType).imei
    // Tablets only need an IMEI if they have a SIM slot; laptops never do.
    const skipImei = f.imeiLocked || imeiRule === 'none' || (imeiRule === 'optional' && !f.imei)
    return clean({
      deviceType: !f.deviceType && 'Choose the type of device.',
      brand: !f.brand && 'Choose a brand.',
      model: !f.model && 'Choose a model.',
      storage: !f.storage && 'Choose the storage size.',
      ram: rulesFor(f.deviceType).ram && !f.ram && 'Choose the RAM size.',
      colour: !f.colour && 'Choose a colour.',
      imei: skipImei
        ? ''
        : !/^\d{15}$/.test(f.imei)
          ? 'Enter the 15-digit IMEI (dial *#06# to find it).'
          : f.imeiCheck?.status === 'blacklisted'
            ? 'This IMEI is reported lost or stolen and can’t be listed.'
            : f.imeiCheck?.status !== 'clean'
              ? 'Run the IMEI check before continuing.'
              : '',
    })
  },
  condition: (f) =>
    clean({
      grade: !f.grade && 'Choose a grade.',
      batteryHealth:
        !f.batteryUnknown &&
        (f.batteryHealth === '' ? rulesFor(f.deviceType).battery === 'required' : Number(f.batteryHealth) < 0 || Number(f.batteryHealth) > 100)
          ? 'Enter battery health from 0 to 100, or tick “Unknown”.'
          : '',
      faults: ['D', 'PARTS'].includes(f.grade) && !f.faults.length ? 'List at least one fault for Grade D or For parts.' : '',
      description: f.description.trim().length < 20 ? 'Describe the condition in at least 20 characters.' : '',
    }),
  photos: (f) => clean({ photos: !f.photos.length && 'Add at least one photo.' }),
  pricing: (f) =>
    f.type === 'auction'
      ? clean({ startPrice: !(Number(f.startPrice) > 0) && 'Enter a starting price.' })
      : clean({ price: !(Number(f.price) > 0) && 'Enter a price.' }),
}

export const validateAll = (f) => ({ ...validators.device(f), ...validators.condition(f), ...validators.photos(f), ...validators.pricing(f) })

/** Upload any new photos and swap them for their hosted URLs (in place, so they aren't re-uploaded). */
export async function uploadNewPhotos(form) {
  form.photos = await Promise.all(
    form.photos.map(async (p) => {
      if (!p.file) return p
      const { url } = await uploadService.upload(p.file)
      if (p.url.startsWith('blob:')) URL.revokeObjectURL(p.url)
      return { id: p.id, url }
    }),
  )
}

export function toPayload(f, { includeDuration = true } = {}) {
  const rules = rulesFor(f.deviceType)
  const payload = {
    deviceType: f.deviceType,
    brand: f.brand,
    model: f.model,
    storage: f.storage,
    ram: rules.ram ? f.ram || null : null,
    colour: f.colour,
    grade: f.grade || undefined,
    batteryHealth: f.batteryUnknown || f.batteryHealth === '' ? null : Number(f.batteryHealth),
    networkLock: rules.networkLock ? f.networkLock : null,
    faults: [...f.faults],
    description: f.description.trim(),
    photos: f.photos.map((p) => p.url),
    type: f.type,
  }
  if (!f.imeiLocked && f.imei && rules.imei !== 'none') payload.imei = f.imei
  if (f.type === 'auction') {
    payload.startPrice = Number(f.startPrice) || 0
    if (includeDuration) payload.durationDays = Number(f.durationDays)
  } else {
    payload.price = Number(f.price) || 0
  }
  return payload
}

// Listing-shaped object for the review preview.
export function previewListing(f) {
  const price = f.type === 'auction' ? Number(f.startPrice) || 0 : Number(f.price) || 0
  return {
    id: 'preview',
    title: `${f.model} ${f.storage} – ${f.colour}`,
    deviceType: f.deviceType,
    ram: f.ram || null,
    brand: f.brand,
    model: f.model,
    storage: f.storage,
    colour: f.colour,
    grade: f.grade || 'C',
    batteryHealth: f.batteryUnknown || f.batteryHealth === '' ? null : Number(f.batteryHealth),
    networkLock: rulesFor(f.deviceType).networkLock ? f.networkLock : null,
    imei: f.imeiCheck?.imei || f.maskedImei || '',
    imeiCheck:
      f.deviceType === 'laptop' || (!f.imeiCheck && rulesFor(f.deviceType).imei === 'optional' && !f.imei)
        ? { status: 'not_applicable', checkedAt: null }
        : { status: f.imeiCheck?.status || 'pending', checkedAt: f.imeiCheck ? new Date().toISOString() : null },
    faults: f.faults,
    description: f.description,
    photos: f.photos.map((p) => p.url),
    type: f.type,
    price,
    auction: f.type === 'auction' ? { startPrice: price, currentBid: 0, bidCount: 0, endsAt: new Date(Date.now() + f.durationDays * 86400000).toISOString() } : null,
    status: 'active',
    saved: false,
    isOwner: true,
  }
}
