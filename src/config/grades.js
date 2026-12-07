// Plain-English grade definitions, shared by badges, filters and the homepage.
export const GRADES = {
  A: {
    label: 'Grade A',
    short: 'A',
    name: 'Like new',
    description: 'No visible marks at arm’s length. Everything works. Battery health 85% or higher.',
  },
  B: {
    label: 'Grade B',
    short: 'B',
    name: 'Light wear',
    description: 'Light scratches you notice up close. Everything works. Battery health 80% or higher.',
  },
  C: {
    label: 'Grade C',
    short: 'C',
    name: 'Heavy wear',
    description: 'Obvious scuffs, scratches or small dents. Everything works, battery may be tired.',
  },
  D: {
    label: 'Grade D',
    short: 'D',
    name: 'Damaged, works',
    description: 'Cracks or a fault listed by the seller, but the phone powers on and is usable.',
  },
  PARTS: {
    label: 'For parts',
    short: 'Parts',
    name: 'Repair or spares',
    description: 'Major faults, may not power on or may be locked. Bought for repair or spare parts.',
  },
}

export const GRADE_ORDER = ['A', 'B', 'C', 'D', 'PARTS']
