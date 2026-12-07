// Fake API server. http.js calls handle() instead of fetch() when mocks are on.
// Requests and responses use the backend's format (see gateway.js); the business
// logic lives in handlers/* and works on the in-browser database.
import { ApiError } from '@/services/http'
import { camelToSnake } from '@/services/wire/common'
import { db, persist, closeExpiredAuctions } from './db'
import { addTimeline } from './helpers'
import { releaseFunds } from './handlers/orders'
import { ROUTES } from './gateway'
import routes from './handlers'

const compiled = routes.map((route) => ({
  ...route,
  regex: new RegExp(`^${route.path.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`),
}))

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Stands in for the backend's scheduled job: when the inspection window ends
// without an accept or dispute, accept automatically and pay the seller.
function autoAcceptExpiredInspections() {
  const t = Date.now()
  db.orders
    .filter((o) => o.status === 'delivered' && o.inspectionExpiresAt && new Date(o.inspectionExpiresAt).getTime() <= t)
    .forEach((order) => {
      addTimeline(order, 'accepted', 'Accepted automatically after the inspection window')
      releaseFunds(db, order)
      addTimeline(order, 'completed', 'Funds released to the seller')
    })
}

/** Run one of the mock handlers (internal format). */
async function dispatch(method, path, { query = {}, body = {} } = {}, user, token) {
  const route = compiled.find((r) => r.method === method && r.regex.test(path))
  if (!route) throw new ApiError(`No mock handler for ${method} ${path}`, { status: 404 })
  // Numeric path params become numbers, like integer ids from the database.
  const params = Object.fromEntries(
    Object.entries(path.match(route.regex).groups || {}).map(([k, v]) => {
      const value = decodeURIComponent(v)
      return [k, /^\d+$/.test(value) ? Number(value) : value]
    }),
  )
  const result = await route.handler({ params, query, body, user, token, db })
  return result === undefined || result === null ? null : structuredClone(result)
}

// Query strings arrive as strings on a real server.
const stringify = (query) =>
  Object.fromEntries(
    Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : String(v)]),
  )

/** Laravel-style validation errors: { field: ["message"] } with API field names. */
function wireErrors(fieldErrors, renames = {}) {
  const entries = Object.entries(fieldErrors || {})
  if (!entries.length) return undefined
  return Object.fromEntries(entries.map(([k, v]) => [renames[k] || camelToSnake(k), [v]]))
}

/** @returns {Promise<{ httpStatus: number, body: object }>} */
async function handle({ method, path, query = {}, body, token }) {
  // Random 300–800ms latency so loading states are visible.
  await sleep(300 + Math.random() * 500)

  const route = ROUTES[`${method} ${path}`]
  if (!route) return { httpStatus: 404, body: { status: 'error', message: `No mock endpoint for ${method} ${path}` } }

  const userId = token ? db.sessions[token] : null
  const user = userId ? db.users.find((u) => u.id === userId) || null : null

  closeExpiredAuctions()
  autoAcceptExpiredInspections()

  // Serialise the body like a real network request would (also strips Vue proxies).
  const req = { query: stringify(query), body: body instanceof FormData ? body : JSON.parse(JSON.stringify(body ?? {})) }
  const call = (m, p, opts) => dispatch(m, p, opts, user, token)

  try {
    const payload = await route.run(req, call)
    persist()
    return { httpStatus: route.status || 200, body: { status: 'success', ...payload } }
  } catch (err) {
    persist()
    if (!(err instanceof ApiError)) throw err
    return {
      httpStatus: err.status || 400,
      body: { status: 'error', message: err.message, errors: wireErrors(err.fieldErrors, route.errors), code: err.code },
    }
  }
}

export default { handle }
