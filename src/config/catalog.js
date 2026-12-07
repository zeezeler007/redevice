// Device types, brands and models offered in navigation, filters and the listing form.

export const DEVICE_TYPES = [
  { value: 'phone', label: 'Phones', singular: 'Phone' },
  { value: 'tablet', label: 'Tablets', singular: 'Tablet' },
  { value: 'laptop', label: 'Laptops', singular: 'Laptop' },
]

export const deviceTypeLabel = (value, { plural = false } = {}) => {
  const t = DEVICE_TYPES.find((d) => d.value === value)
  return t ? (plural ? t.label : t.singular) : value
}

// `slug` is used in our URLs (/search?brand=apple); the API uses `name` ("Apple").
export const BRANDS = [
  {
    slug: 'apple',
    name: 'Apple',
    models: {
      phone: ['iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15', 'iPhone 14 Pro', 'iPhone 14', 'iPhone 13', 'iPhone 12', 'iPhone 11', 'iPhone SE (2022)'],
      tablet: ['iPad Pro 12.9" (6th gen)', 'iPad Air (5th gen)', 'iPad (10th gen)', 'iPad mini (6th gen)'],
      laptop: ['MacBook Pro 14" M3', 'MacBook Pro 13" M2', 'MacBook Air M2', 'MacBook Air M1'],
    },
  },
  {
    slug: 'samsung',
    name: 'Samsung',
    models: {
      phone: ['Galaxy S24 Ultra', 'Galaxy S24', 'Galaxy S23', 'Galaxy S22', 'Galaxy Z Flip5', 'Galaxy Note 20 Ultra', 'Galaxy A54', 'Galaxy A34'],
      tablet: ['Galaxy Tab S9', 'Galaxy Tab S8', 'Galaxy Tab A9+'],
      laptop: ['Galaxy Book3'],
    },
  },
  { slug: 'google', name: 'Google', models: { phone: ['Pixel 8 Pro', 'Pixel 8', 'Pixel 7a', 'Pixel 7', 'Pixel 6'], tablet: ['Pixel Tablet'] } },
  { slug: 'oneplus', name: 'OnePlus', models: { phone: ['OnePlus 12', 'OnePlus 11', 'OnePlus 10 Pro', 'Nord 3'], tablet: ['OnePlus Pad'] } },
  { slug: 'motorola', name: 'Motorola', models: { phone: ['Edge 40', 'Razr 40', 'Moto G84', 'Moto G54'] } },
  {
    slug: 'xiaomi',
    name: 'Xiaomi',
    models: { phone: ['Xiaomi 13T Pro', 'Xiaomi 13', 'Redmi Note 13 Pro', 'Poco X6'], tablet: ['Xiaomi Pad 6', 'Redmi Pad SE'] },
  },
  { slug: 'lg', name: 'LG', models: { phone: ['LG Velvet', 'LG Wing', 'LG V60 ThinQ', 'LG G8'], laptop: ['LG gram 14'] } },
  {
    slug: 'hp',
    name: 'HP',
    models: { laptop: ['HP EliteBook 840 G8', 'HP Spectre x360 14', 'HP Pavilion 15', 'HP ProBook 450 G9'] },
  },
  { slug: 'dell', name: 'Dell', models: { laptop: ['Dell XPS 13', 'Dell Latitude 5420', 'Dell Inspiron 15'] } },
  {
    slug: 'lenovo',
    name: 'Lenovo',
    models: { tablet: ['Lenovo Tab P11'], laptop: ['ThinkPad X1 Carbon Gen 10', 'ThinkPad T14', 'IdeaPad 5'] },
  },
]

export const brandBySlug = (slug) => BRANDS.find((b) => b.slug === slug)
export const brandByName = (name) => BRANDS.find((b) => b.name.toLowerCase() === String(name || '').toLowerCase())

/** Brands that make a device type (all brands when no type). */
export const brandsFor = (type) => (type ? BRANDS.filter((b) => b.models[type]?.length) : BRANDS)

/** Models for a brand, optionally limited to one device type. */
export function modelsFor(slug, type) {
  const brand = brandBySlug(slug)
  if (!brand) return []
  return type ? brand.models[type] || [] : Object.values(brand.models).flat()
}

/** Which device type a model belongs to. */
export function deviceTypeOf(slug, model) {
  const brand = brandBySlug(slug)
  return Object.entries(brand?.models || {}).find(([, list]) => list.includes(model))?.[0] || null
}

export const STORAGE_OPTIONS = ['32GB', '64GB', '128GB', '256GB', '512GB', '1TB', '2TB']

export const RAM_OPTIONS = ['2GB', '3GB', '4GB', '6GB', '8GB', '12GB', '16GB', '32GB', '64GB']

export const COLOUR_OPTIONS = ['Black', 'White', 'Silver', 'Gold', 'Blue', 'Green', 'Purple', 'Red', 'Graphite', 'Titanium']

export const FAULT_OPTIONS = [
  'Cracked screen',
  'Cracked back glass',
  'Water damage',
  'Dead pixels / lines',
  'Battery needs replacing',
  'Face ID / fingerprint not working',
  'Camera fault',
  'Speaker / mic fault',
  'Charging port fault',
  'Keyboard / trackpad fault',
  'Hinge damage',
  'iCloud / account locked',
  'Does not power on',
]

export const NETWORK_LOCKS = [
  { value: 'unlocked', label: 'Unlocked' },
  { value: 'carrier', label: 'Carrier locked' },
  { value: 'locked', label: 'Account / activation locked' },
]

// Rules per device type: phones need an IMEI; cellular tablets may have one; laptops don't.
export const DEVICE_RULES = {
  phone: { imei: 'required', networkLock: true, ram: false, battery: 'required' },
  tablet: { imei: 'optional', networkLock: true, ram: true, battery: 'required' },
  laptop: { imei: 'none', networkLock: false, ram: true, battery: 'optional' },
}
export const rulesFor = (type) => DEVICE_RULES[type] || DEVICE_RULES.phone
