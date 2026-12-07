import { api, withFieldNames } from './http'
import { E } from './endpoints'
import { toApi } from './wire/common'
import { decodePriceEstimate } from './wire/listings'

export const priceGuideService = {
  /**
   * Estimated resale range for a device.
   * @param {{ brand: string, model: string, grade: string, storage?: string }} params
   * @returns {Promise<{ low: number, median: number, high: number, sampleSize: number, updatedAt: string }>}
   */
  estimate: async ({ brand, model, grade, storage }) => {
    const res = await withFieldNames(api.get(E.listings.priceEstimate, { brand: toApi.brand(brand), model, condition: grade, storage }), { condition: 'grade' })
    return decodePriceEstimate(res.data)
  },
}
