import { api, getCurrentUserId } from './http'
import { E } from './endpoints'
import { decodeDashboard } from './wire/orders'
import { decodeAddress, decodeBank, decodeUser, encodeAddress, encodeNotificationsInput, encodeProfileInput } from './wire/users'

/** @typedef {import('@/mocks/models').User} User */

export const accountService = {
  /** Everything the dashboard overview needs in one call. */
  dashboard: async () => decodeDashboard((await api.get(E.users.dashboard)).data),

  /** @returns {Promise<User>} */
  updateProfile: async (profile) => decodeUser((await api.post(E.users.updateProfile, encodeProfileInput(profile))).data),

  /** Changing the email marks it unverified and sends a new link. @returns {Promise<User>} */
  updateEmail: async (email) => decodeUser((await api.post(E.users.updateEmail, { email })).data),

  changePassword: ({ currentPassword, newPassword }) =>
    api.post(E.users.changePassword, { current_password: currentPassword, new_password: newPassword, new_password_confirmation: newPassword }),

  /**
   * Step 1 of adding a payout account: look up the account holder's name with Paystack.
   * @returns {Promise<{ accountName: string, accountNumber: string, bankCode: string }>}
   */
  resolveBankAccount: async ({ bankCode, accountNumber }) => {
    const { data } = await api.post(E.users.updateBank, { user_id: getCurrentUserId(), action: 'verify', account_number: accountNumber, bank_code: bankCode })
    return { accountName: data.account_name, accountNumber: data.account_number, bankCode: data.bank_code }
  },

  /** Step 2: save it. Only the last 4 digits come back. @returns {Promise<User>} */
  updatePayoutAccount: async ({ bankCode, accountNumber }) => {
    const { data } = await api.post(E.users.updateBank, { user_id: getCurrentUserId(), action: 'save', account_number: accountNumber, bank_code: bankCode })
    return decodeUser(data.user)
  },

  /** @returns {Promise<User>} */
  updateNotifications: async (prefs) => decodeUser((await api.post(E.users.updateNotifications, encodeNotificationsInput(prefs))).data),

  addresses: async () => (await api.get(E.users.addresses)).data.map(decodeAddress),
  addAddress: async (address) => decodeAddress((await api.post(E.users.addAddress, encodeAddress(address))).data),
  removeAddress: (id) => api.post(E.users.deleteAddress, { id }),

  deleteAccount: (password) => api.post(E.users.deleteAccount, { password }),

  /** Banks with their Paystack codes. @returns {Promise<{ name: string, code: string }[]>} */
  banks: async () => (await api.get(E.banks.list)).data.map(decodeBank),
}
