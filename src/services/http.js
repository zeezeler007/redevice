// Base API client. Every service goes through `api`.
//
// Response format (the backend's):
//   success → { "status": "success", "message"?: "…", "data": …, "count"?: n, "meta"?: { total, page, per_page, last_page } }
//   error   → { "status": "error", "message": "…", "errors"?: { "field": ["…"] }, "code"?: "…" }   (+ a 4xx/5xx HTTP status)
//
// With VITE_USE_MOCKS=true requests are answered by src/mocks/server.js instead of the
// network, in exactly the same format.
import { API_URL, USE_MOCKS } from '@/config/env'

/** Normalised error thrown by every service call. */
export class ApiError extends Error {
  /**
   * @param {string} message  Human-readable message, safe to show in the UI
   * @param {{ status?: number, fieldErrors?: Record<string,string>, code?: string }} [details]
   */
  constructor(message, { status = 0, fieldErrors = {}, code } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
    this.code = code
  }
}

let authToken = null
let currentUserId = null
let onUnauthorized = null

export const setAuthToken = (token) => {
  authToken = token || null
}
// Some backend endpoints take the user's id in the body (user_id / buyer_id).
export const setCurrentUserId = (id) => {
  currentUserId = id ?? null
}
export const getCurrentUserId = () => currentUserId
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn
}

const DEFAULT_MESSAGES = {
  400: 'That request wasn’t valid.',
  401: 'Please sign in to continue.',
  403: 'You don’t have access to that.',
  404: 'We couldn’t find that.',
  409: 'That conflicts with the current state. Refresh and try again.',
  422: 'Please check the highlighted fields.',
  429: 'Too many attempts. Please wait a moment.',
  500: 'Something went wrong on our side. Please try again.',
}

// API field names → form field names, for validation errors.
// ("delivery_address.full_name" → "fullName", "battery_health" → "batteryHealth", then these renames.)
const FIELD_ALIASES = {
  conditionTier: 'grade',
  flawsJson: 'faults',
  imageUrls: 'photos',
  listingType: 'type',
  waybillNumber: 'trackingNumber',
  shippingPartner: 'carrier',
  username: 'name',
  phoneNumber: 'phone',
  attachmentUrl: 'attachment',
  passwordConfirmation: 'confirm',
  newPasswordConfirmation: 'confirm',
}
const toFormField = (key) => {
  const camel = key.split('.').pop().replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase())
  return FIELD_ALIASES[camel] || camel
}

function fieldErrorsFrom(errors) {
  if (!errors || typeof errors !== 'object') return {}
  return Object.fromEntries(Object.entries(errors).map(([key, value]) => [toFormField(key), Array.isArray(value) ? value[0] : String(value)]))
}

/** HTTP status + parsed body → the success envelope, or an ApiError. */
function handleResponse(httpStatus, body) {
  const failed = httpStatus >= 400 || body?.status === 'error'
  if (!failed) return body ?? { status: 'success', data: null }
  const status = httpStatus >= 400 ? httpStatus : 400
  throw new ApiError(body?.message || DEFAULT_MESSAGES[status] || DEFAULT_MESSAGES[500], {
    status,
    fieldErrors: fieldErrorsFrom(body?.errors),
    code: body?.code,
  })
}

export function buildQuery(query = {}) {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    params.set(key, Array.isArray(value) ? value.join(',') : String(value))
  })
  const s = params.toString()
  return s ? `?${s}` : ''
}

async function networkRequest(method, path, { query, body, signal }) {
  const headers = { Accept: 'application/json' }
  if (authToken) headers.Authorization = `Bearer ${authToken}`
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(`${API_URL}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError('Can’t reach ReDevice. Check your connection and try again.', { code: 'network' })
  }
  const parsed = res.status === 204 ? null : await res.json().catch(() => null)
  return handleResponse(res.status, parsed)
}

let mockServer = null
async function mockRequest(method, path, { query, body }) {
  if (!mockServer) mockServer = (await import('@/mocks/server.js')).default
  const { httpStatus, body: resBody } = await mockServer.handle({ method, path, query: query || {}, body, token: authToken })
  return handleResponse(httpStatus, resBody)
}

/**
 * Returns the whole success envelope: { status, message, data, count, meta }.
 * @param {'GET'|'POST'} method
 * @param {string} path  from src/services/endpoints.js
 * @param {{ query?: object, body?: any, signal?: AbortSignal }} [options]
 */
export async function request(method, path, options = {}) {
  try {
    return await (USE_MOCKS ? mockRequest : networkRequest)(method, path, options)
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    const error = err instanceof ApiError ? err : new ApiError(err?.message || DEFAULT_MESSAGES[500])
    if (error.status === 401 && authToken) onUnauthorized?.(error)
    throw error
  }
}

export const api = {
  get: (path, query, options) => request('GET', path, { ...options, query }),
  post: (path, body, options) => request('POST', path, { ...options, body }),
}

/** Run a call and rename some field errors for a specific form. */
export async function withFieldNames(promise, renames) {
  try {
    return await promise
  } catch (err) {
    if (err instanceof ApiError && err.fieldErrors) {
      err.fieldErrors = Object.fromEntries(Object.entries(err.fieldErrors).map(([k, v]) => [renames[k] || k, v]))
    }
    throw err
  }
}
