export const DISPUTE_REASONS = [
  { value: 'not_as_described', label: 'Not as described' },
  { value: 'not_received', label: 'Not received' },
  { value: 'damaged_in_transit', label: 'Damaged in transit' },
  { value: 'wrong_item', label: 'Wrong item' },
  { value: 'other', label: 'Other' },
]

export const DISPUTE_OUTCOMES = [
  { value: 'refund', label: 'Full refund' },
  { value: 'return', label: 'Return the device for a refund' },
  { value: 'partial_refund', label: 'Partial refund' },
]

export const labelFor = (list, value) => list.find((o) => o.value === value)?.label || value
