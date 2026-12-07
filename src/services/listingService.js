import { api } from './http'
import { E } from './endpoints'
import { decodePage, fromApi, listToApi, toApi } from './wire/common'
import { decodeImeiCheck, decodeListing, decodeSave, encodeListingInput, encodeListingQuery } from './wire/listings'

/** @typedef {import('@/mocks/models').Listing} Listing */
/** @typedef {import('@/mocks/models').Paginated} Paginated */

export const listingService = {
  /**
   * Public listings (active only).
   * @param {{ q?, deviceType?, brand?, model?, storage?, grade?, minPrice?, maxPrice?, type?, faults?, lock?, sort?, page?, pageSize? }} params
   * @returns {Promise<Paginated>}
   */
  list: async (params = {}) => decodePage(await api.get(E.listings.list, encodeListingQuery(params)), decodeListing),

  /** @returns {Promise<Listing>} */
  get: async (id) => decodeListing((await api.get(E.listings.show, { id })).data),

  /** @returns {Promise<Listing[]>} */
  similar: async (id) => (await api.get(E.listings.similar, { id })).data.map(decodeListing),

  /**
   * Create a listing. Send status: 'draft' to save without full validation.
   * Auctions send startPrice + durationDays instead of price.
   * @returns {Promise<Listing>}
   */
  create: async (data) => decodeListing((await api.post(E.listings.create, encodeListingInput(data))).data),

  /** Partial update. Send { status } alone to pause/activate. @returns {Promise<Listing>} */
  update: async (id, data) => decodeListing((await api.post(E.listings.update, { id, ...encodeListingInput(data) })).data),

  remove: (id) => api.post(E.listings.delete, { id }),

  /** @returns {Promise<Listing>} */
  placeBid: async (id, amount) => decodeListing((await api.post(E.listings.bid, { listing_id: id, amount })).data),

  /** @returns {Promise<{ saved: boolean, saves: number }>} */
  save: async (id) => decodeSave((await api.post(E.listings.save, { listing_id: id })).data),
  unsave: async (id) => decodeSave((await api.post(E.listings.unsave, { listing_id: id })).data),

  /** The signed-in seller's own listings, plus a count per status for the tabs. */
  mine: async ({ status, q, page, pageSize } = {}) => {
    const res = await api.get(E.listings.mine, { status: listToApi(toApi.listingStatus, status), q, page, per_page: pageSize })
    const counts = Object.fromEntries(Object.entries(res.counts || {}).map(([k, v]) => [fromApi.listingStatus(k), Number(v)]))
    return { ...decodePage(res, decodeListing), counts }
  },

  /** @returns {Promise<Listing[]>} */
  saved: async () => (await api.get(E.listings.saved)).data.map(decodeListing),

  /** @returns {Promise<{ status: 'clean'|'blacklisted', checkedAt: string, imei: string, message: string }>} */
  checkImei: async (imei) => decodeImeiCheck((await api.post(E.listings.checkImei, { imei })).data),
}
