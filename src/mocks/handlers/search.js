import { BRANDS, deviceTypeLabel } from '@/config/catalog'

export default [
  {
    method: 'GET',
    path: '/search/suggestions',
    handler: ({ query, db }) => {
      const q = String(query.q || '').trim().toLowerCase()
      if (q.length < 2) return []
      const brands = BRANDS.filter((b) => b.name.toLowerCase().includes(q)).map((b) => ({
        type: 'brand',
        label: b.name,
        query: { brand: b.slug },
      }))
      const models = BRANDS.flatMap((b) => Object.entries(b.models).flatMap(([type, list]) => list.map((m) => ({ brand: b, model: m, type }))))
        .filter(({ model }) => model.toLowerCase().includes(q))
        .map(({ brand, model, type }) => ({
          type: 'model',
          label: model,
          deviceType: deviceTypeLabel(type),
          query: { brand: brand.slug, model },
          count: db.listings.filter((l) => l.status === 'active' && l.model === model).length,
        }))
      return [...brands, ...models].slice(0, 8)
    },
  },
]
