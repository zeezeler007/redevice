// In-memory mock database, persisted to localStorage after every request
// so created listings, orders and so on survive a refresh.
import { readStorage, writeStorage } from '@/utils/storage'
import { createSeed, SEED_VERSION } from './seed'

function load() {
  const saved = readStorage('mockdb')
  if (saved?.version === SEED_VERSION) return saved
  const fresh = createSeed()
  writeStorage('mockdb', fresh)
  return fresh
}

export const db = load()

export function persist() {
  writeStorage('mockdb', db)
}

export function resetDb() {
  const fresh = createSeed()
  Object.keys(db).forEach((key) => delete db[key])
  Object.assign(db, fresh)
  persist()
}

// Auctions past their end time become "ended".
export function closeExpiredAuctions() {
  const t = Date.now()
  db.listings.forEach((l) => {
    if (l.type === 'auction' && l.status === 'active' && new Date(l.auction.endsAt).getTime() <= t) l.status = 'ended'
  })
}
