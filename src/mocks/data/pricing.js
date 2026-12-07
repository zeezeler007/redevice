// Mock-only reference prices (Grade A, 128GB, in Naira). The real backend owns this data.
export const BASE_PRICES = {
  'iPhone 15 Pro Max': 1450000,
  'iPhone 15 Pro': 1250000,
  'iPhone 15': 980000,
  'iPhone 14 Pro': 950000,
  'iPhone 14': 720000,
  'iPhone 13': 560000,
  'iPhone 12': 400000,
  'iPhone 11': 290000,
  'iPhone SE (2022)': 210000,
  'Galaxy S24 Ultra': 1300000,
  'Galaxy S24': 820000,
  'Galaxy S23': 640000,
  'Galaxy S22': 430000,
  'Galaxy Z Flip5': 700000,
  'Galaxy Note 20 Ultra': 420000,
  'Galaxy A54': 290000,
  'Galaxy A34': 230000,
  'Pixel 8 Pro': 900000,
  'Pixel 8': 650000,
  'Pixel 7a': 380000,
  'Pixel 7': 420000,
  'Pixel 6': 260000,
  'OnePlus 12': 820000,
  'OnePlus 11': 560000,
  'OnePlus 10 Pro': 400000,
  'Nord 3': 300000,
  'Edge 40': 350000,
  'Razr 40': 420000,
  'Moto G84': 210000,
  'Moto G54': 160000,
  'Xiaomi 13T Pro': 620000,
  'Xiaomi 13': 520000,
  'Redmi Note 13 Pro': 260000,
  'Poco X6': 230000,
  'LG Velvet': 170000,
  'LG Wing': 260000,
  'LG V60 ThinQ': 210000,
  'LG G8': 150000,
  'LG gram 14': 520000,
  // Tablets
  'iPad Pro 12.9" (6th gen)': 1150000,
  'iPad Air (5th gen)': 520000,
  'iPad (10th gen)': 380000,
  'iPad mini (6th gen)': 420000,
  'Galaxy Tab S9': 620000,
  'Galaxy Tab S8': 450000,
  'Galaxy Tab A9+': 190000,
  'Pixel Tablet': 380000,
  'OnePlus Pad': 330000,
  'Xiaomi Pad 6': 290000,
  'Redmi Pad SE': 140000,
  'Lenovo Tab P11': 210000,
  // Laptops
  'MacBook Pro 14" M3': 2150000,
  'MacBook Pro 13" M2': 1350000,
  'MacBook Air M2': 1150000,
  'MacBook Air M1': 850000,
  'Galaxy Book3': 780000,
  'HP EliteBook 840 G8': 620000,
  'HP Spectre x360 14': 1050000,
  'HP Pavilion 15': 420000,
  'HP ProBook 450 G9': 480000,
  'Dell XPS 13': 950000,
  'Dell Latitude 5420': 450000,
  'Dell Inspiron 15': 380000,
  'ThinkPad X1 Carbon Gen 10': 1250000,
  'ThinkPad T14': 620000,
  'IdeaPad 5': 450000,
}

export const STORAGE_FACTOR = { '32GB': 0.82, '64GB': 0.9, '128GB': 1, '256GB': 1.12, '512GB': 1.25, '1TB': 1.38, '2TB': 1.5 }
export const GRADE_FACTOR = { A: 1, B: 0.86, C: 0.72, D: 0.52, PARTS: 0.25 }

export const roundTo = (value, step = 5000) => Math.round(value / step) * step

export function referencePrice(model, storage = '128GB', grade = 'A') {
  const base = BASE_PRICES[model] || 250000
  return roundTo(base * (STORAGE_FACTOR[storage] || 1) * (GRADE_FACTOR[grade] ?? 1))
}

// Paystack bank codes (subset). The real list comes from Paystack's "List Banks" API.
export const BANKS = [
  { name: 'Access Bank', code: '044' },
  { name: 'Fidelity Bank', code: '070' },
  { name: 'First Bank of Nigeria', code: '011' },
  { name: 'First City Monument Bank', code: '214' },
  { name: 'Guaranty Trust Bank', code: '058' },
  { name: 'Kuda Microfinance Bank', code: '50211' },
  { name: 'Moniepoint Microfinance Bank', code: '50515' },
  { name: 'OPay', code: '999992' },
  { name: 'Stanbic IBTC Bank', code: '221' },
  { name: 'Sterling Bank', code: '232' },
  { name: 'United Bank for Africa', code: '033' },
  { name: 'Wema Bank', code: '035' },
  { name: 'Zenith Bank', code: '057' },
]
