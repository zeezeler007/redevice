export const AUCTION_DURATIONS = [
  { value: 1, label: '1 day' },
  { value: 3, label: '3 days' },
  { value: 5, label: '5 days' },
  { value: 7, label: '7 days' },
]

// Smallest bid that will be accepted next.
export function minNextBid(auction) {
  if (!auction?.bidCount) return auction?.startPrice || 0
  const current = auction.currentBid
  const increment = Math.max(1000, Math.ceil((current * 0.02) / 500) * 500)
  return current + increment
}
