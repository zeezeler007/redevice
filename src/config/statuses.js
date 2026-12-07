// Label + tone for every status shown by <StatusPill>.
// Tones: success | warning | danger | info | neutral | highlight
export const STATUSES = {
  // Orders / escrow
  pending: { label: 'Pending', tone: 'warning' },
  paid: { label: 'Paid · Held in escrow', tone: 'info' },
  escrow: { label: 'Held in escrow', tone: 'info' },
  shipped: { label: 'Shipped', tone: 'info' },
  delivered: { label: 'Delivered', tone: 'info' },
  accepted: { label: 'Accepted', tone: 'success' },
  released: { label: 'Released', tone: 'success' },
  completed: { label: 'Completed', tone: 'success' },
  disputed: { label: 'Disputed', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  refunded: { label: 'Refunded', tone: 'neutral' },
  // Listings
  draft: { label: 'Draft', tone: 'neutral' },
  active: { label: 'Active', tone: 'success' },
  paused: { label: 'Paused', tone: 'warning' },
  sold: { label: 'Sold', tone: 'info' },
  ended: { label: 'Ended', tone: 'neutral' },
  reserved: { label: 'Reserved', tone: 'warning' },
  // Transactions
  failed: { label: 'Failed', tone: 'danger' },
  // Disputes
  open: { label: 'Open', tone: 'warning' },
  under_review: { label: 'Under review', tone: 'info' },
  resolved: { label: 'Resolved', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
  // IMEI checks
  clean: { label: 'IMEI clean', tone: 'success' },
  blacklisted: { label: 'Blacklisted', tone: 'danger' },
  not_applicable: { label: 'No IMEI (laptop)', tone: 'neutral' },
  // Auctions
  live: { label: 'Live auction', tone: 'highlight' },
}

export const statusMeta = (status) =>
  STATUSES[status] || { label: String(status || '').replace(/_/g, ' '), tone: 'neutral' }
