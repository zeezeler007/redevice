import { api } from './http'
import { E } from './endpoints'
import { decodeUser } from './wire/users'

/** @typedef {import('@/mocks/models').User} User */

const session = (data) => ({ user: decodeUser(data.user), token: data.token })

export const authService = {
  /** @returns {Promise<{ user: User, token: string }>} */
  register: async ({ name, email, password }) =>
    session((await api.post(E.auth.register, { username: name, email, password, password_confirmation: password })).data),

  /** @returns {Promise<{ user: User, token: string }>} */
  login: async ({ email, password }) => session((await api.post(E.auth.login, { email, password })).data),

  logout: () => api.post(E.auth.logout),

  /** @returns {Promise<User>} */
  me: async () => decodeUser((await api.get(E.auth.me)).data),

  /** @returns {Promise<{ user: User }>} */
  verifyEmail: async ({ token, email }) => ({ user: decodeUser((await api.post(E.auth.verifyEmail, { token, email })).data.user) }),

  /** @returns {Promise<{ sentAt: string, retryAfter: number }>} */
  resendVerification: async (email) => {
    const { data } = await api.post(E.auth.resendVerification, { email })
    return { sentAt: data.sent_at, retryAfter: data.retry_after }
  },

  forgotPassword: (email) => api.post(E.auth.forgotPassword, { email }),

  /** @returns {Promise<{ valid: boolean, reason?: 'expired'|'invalid' }>} */
  validateResetToken: async (token) => (await api.get(E.auth.validateResetToken, { token })).data,

  resetPassword: ({ token, password }) => api.post(E.auth.resetPassword, { token, password, password_confirmation: password }),
}
