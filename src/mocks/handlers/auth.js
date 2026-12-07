import { code, fail, isEmail, now, nextId, requireUser, selfUser } from '../helpers'

const RESEND_COOLDOWN_S = 60

function createSession(db, user) {
  const token = `mock.${user.id}.${code(16)}`
  db.sessions[token] = user.id
  return token
}

function validatePassword(password, field = 'password') {
  if (!password) return { [field]: 'Enter a password.' }
  if (String(password).length < 8) return { [field]: 'Use at least 8 characters.' }
  return {}
}

const findByEmail = (db, email) => db.users.find((u) => u.email === String(email || '').trim().toLowerCase())

export default [
  {
    method: 'POST',
    path: '/auth/register',
    handler: ({ body, db }) => {
      const name = String(body.name || '').trim()
      const email = String(body.email || '').trim().toLowerCase()
      const errors = {
        ...(!name ? { name: 'Enter your name.' } : {}),
        ...(!isEmail(email) ? { email: 'Enter a valid email address.' } : {}),
        ...validatePassword(body.password),
      }
      if (Object.keys(errors).length) fail(422, 'Please check the highlighted fields.', errors)
      if (findByEmail(db, email)) fail(409, 'An account with this email already exists.', { email: 'An account with this email already exists.' })

      const user = {
        id: nextId(db.users),
        name,
        email,
        password: body.password,
        phone: '',
        avatarUrl: '',
        location: '',
        emailVerified: false,
        rating: null,
        salesCount: 0,
        memberSince: now(),
        payoutAccount: null,
        notificationPrefs: { orderUpdates: true, messages: true, priceDrops: false, auctionAlerts: true, marketing: false },
        addresses: [],
        verificationSentAt: now(),
      }
      db.users.push(user)
      return { user: selfUser(user), token: createSession(db, user) }
    },
  },
  {
    method: 'POST',
    path: '/auth/login',
    handler: ({ body, db }) => {
      const email = String(body.email || '').trim().toLowerCase()
      if (!isEmail(email) || !body.password) {
        fail(422, 'Please check the highlighted fields.', {
          ...(!isEmail(email) ? { email: 'Enter a valid email address.' } : {}),
          ...(!body.password ? { password: 'Enter your password.' } : {}),
        })
      }
      // Demo trigger for the error state.
      if (email === 'fail@test.com') fail(401, 'Invalid credentials.', {}, 'invalid_credentials')
      const user = findByEmail(db, email)
      if (!user || user.password !== body.password) fail(401, 'Incorrect email or password.', {}, 'invalid_credentials')
      return { user: selfUser(user), token: createSession(db, user) }
    },
  },
  {
    method: 'POST',
    path: '/auth/logout',
    handler: ({ token, db }) => {
      if (token) delete db.sessions[token]
      return null
    },
  },
  {
    method: 'GET',
    path: '/auth/me',
    handler: (ctx) => selfUser(requireUser(ctx)),
  },
  {
    method: 'POST',
    path: '/auth/verify-email',
    handler: ({ body, user, db }) => {
      const token = String(body.token || '')
      if (token === 'expired') fail(410, 'This verification link has expired. Request a new one below.', {}, 'token_expired')
      if (!token || token === 'invalid') fail(400, 'This verification link isn’t valid.', {}, 'token_invalid')
      const target = (body.email && findByEmail(db, body.email)) || user
      if (!target) fail(400, 'This verification link isn’t valid.', {}, 'token_invalid')
      target.emailVerified = true
      return { user: selfUser(target) }
    },
  },
  {
    method: 'POST',
    path: '/auth/resend-verification',
    handler: ({ body, user, db }) => {
      const target = user || findByEmail(db, body.email)
      // Don't reveal whether an email is registered.
      if (!target) return { sentAt: now(), retryAfter: RESEND_COOLDOWN_S }
      if (target.emailVerified) fail(409, 'This email is already verified.', {}, 'already_verified')
      const last = target.verificationSentAt ? new Date(target.verificationSentAt).getTime() : 0
      const wait = Math.ceil(RESEND_COOLDOWN_S - (Date.now() - last) / 1000)
      if (wait > 0) fail(429, `Please wait ${wait}s before requesting another email.`, {}, 'rate_limited')
      target.verificationSentAt = now()
      return { sentAt: target.verificationSentAt, retryAfter: RESEND_COOLDOWN_S }
    },
  },
  {
    method: 'POST',
    path: '/auth/forgot-password',
    handler: ({ body, db }) => {
      if (!isEmail(body.email)) fail(422, 'Please check the highlighted fields.', { email: 'Enter a valid email address.' })
      db.resetRequests.push({ email: String(body.email).trim().toLowerCase(), at: now() })
      // Always succeeds so the response doesn't reveal which emails exist.
      return { ok: true }
    },
  },
  {
    method: 'GET',
    path: '/auth/reset-password/validate',
    handler: ({ query }) => {
      if (query.token === 'demo') return { valid: true }
      return { valid: false, reason: query.token === 'expired' ? 'expired' : 'invalid' }
    },
  },
  {
    method: 'POST',
    path: '/auth/reset-password',
    handler: ({ body, db }) => {
      if (body.token === 'expired') fail(410, 'This reset link has expired. Request a new one.', {}, 'token_expired')
      if (body.token !== 'demo') fail(400, 'This reset link isn’t valid.', {}, 'token_invalid')
      const errors = validatePassword(body.password)
      if (Object.keys(errors).length) fail(422, 'Please check the highlighted fields.', errors)
      // Demo token resets the most recently requested account (or the demo buyer).
      const email = db.resetRequests.at(-1)?.email || 'buyer@demo.com'
      const user = findByEmail(db, email) || findByEmail(db, 'buyer@demo.com')
      user.password = body.password
      Object.keys(db.sessions).forEach((t) => {
        if (db.sessions[t] === user.id) delete db.sessions[t]
      })
      return { ok: true }
    },
  },
]
