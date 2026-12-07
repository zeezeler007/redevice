import { api } from './http'
import { E } from './endpoints'
import { listingService } from './listingService'
import { decodeSuggestion } from './wire/listings'

export const searchService = {
  /** Same filters as listingService.list. */
  search: (params) => listingService.list(params),

  /**
   * Type-ahead suggestions for the search bar.
   * @returns {Promise<{ type: 'brand'|'model', label: string, deviceType: string, query: object, count?: number }[]>}
   */
  suggest: async (q) => (await api.get(E.listings.suggestions, { q })).data.map(decodeSuggestion),
}
