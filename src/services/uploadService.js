import { api } from './http'
import { E } from './endpoints'

export const uploadService = {
  /**
   * Upload one image (listing photos, dispute evidence, attachments, avatars).
   * @param {File} file
   * @returns {Promise<{ id: number|string, url: string }>}
   */
  upload: async (file) => {
    const form = new FormData()
    form.append('file', file)
    return (await api.post(E.uploads.create, form)).data
  },
}
