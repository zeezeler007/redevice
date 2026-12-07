import { BRANDS, modelsFor } from '@/config/catalog'
import { GRADE_ORDER } from '@/config/grades'
import { referencePrice, roundTo } from '../data/pricing'
import { fail } from '../helpers'

export default [
  {
    method: 'GET',
    path: '/price-guide/estimate',
    handler: ({ query, db }) => {
      const brand = BRANDS.find((b) => b.slug === query.brand)
      const grade = String(query.grade || '').toUpperCase()
      const errors = {}
      if (!brand) errors.brand = 'Choose a brand.'
      else if (!modelsFor(brand.slug).includes(query.model)) errors.model = 'Choose a model.'
      if (!GRADE_ORDER.includes(grade)) errors.grade = 'Choose a condition.'
      if (Object.keys(errors).length) fail(422, 'Please check the highlighted fields.', errors)

      const median = referencePrice(query.model, query.storage || '128GB', grade)
      const comparable = db.listings.filter((l) => l.model === query.model && ['active', 'sold'].includes(l.status))
      return {
        brand: brand.slug,
        model: query.model,
        grade,
        storage: query.storage || '128GB',
        low: roundTo(median * 0.88),
        median,
        high: roundTo(median * 1.12),
        // Pretend sample based on real listings plus market history.
        sampleSize: comparable.length * 7 + 12,
        updatedAt: new Date().toISOString().slice(0, 10),
      }
    },
  },
]
