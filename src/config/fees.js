// ⚠️ PLACEHOLDER NUMBERS — finance and legal must confirm every value before launch.
// The mock API uses the same functions, so the UI and the "server" always agree.

export const FEES = {
  // Taken from the sale price when escrow is released to the seller.
  sellerFeeRate: 0.06,
  sellerFeeMin: 500,
  // Buyer protection: covers escrow and payment processing. Added at checkout.
  buyerProtection: { rate: 0.015, flat: 100, cap: 2500 },
  payout: {
    minimum: 5000,
    fee: 0,
    timing: '1–2 business days',
  },
  // Hours the buyer has to accept or dispute after delivery before funds auto-release.
  inspectionHours: 24,
}

export const DELIVERY_OPTIONS = [
  { id: 'standard', label: 'Standard delivery', detail: '3–5 business days, tracked', price: 3500 },
  { id: 'express', label: 'Express delivery', detail: '1–2 business days, tracked', price: 6500 },
  { id: 'pickup', label: 'Collect from seller', detail: 'Arrange a safe meeting point', price: 0 },
]

export const deliveryOption = (id) => DELIVERY_OPTIONS.find((d) => d.id === id) || DELIVERY_OPTIONS[0]

export function buyerProtectionFee(price) {
  const { rate, flat, cap } = FEES.buyerProtection
  return Math.min(cap, Math.round(price * rate + flat))
}

export function sellerFee(price) {
  return Math.max(FEES.sellerFeeMin, Math.round(price * FEES.sellerFeeRate))
}

export function sellerPayout(price) {
  return Math.max(0, price - sellerFee(price))
}

// What the buyer pays for one item.
export function orderTotals(price, deliveryFee = 0) {
  const fees = buyerProtectionFee(price)
  return { amount: price, fees, deliveryFee, total: price + fees + deliveryFee }
}

// "24 hours", for copy across the site.
export const INSPECTION_WINDOW = `${FEES.inspectionHours} hours`
