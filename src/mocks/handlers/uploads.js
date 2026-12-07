import { code, fail } from '../helpers'

const MAX_EDGE = 900

// Shrink the image and turn it into a data URL so it survives a refresh in localStorage.
function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('unreadable'))
    }
    img.src = url
  })
}

export default [
  {
    method: 'POST',
    path: '/uploads',
    handler: async ({ body }) => {
      const file = body instanceof FormData ? body.get('file') : null
      if (!file || typeof file === 'string') fail(422, 'Choose a file to upload.', { file: 'Choose a file to upload.' })
      if (!file.type.startsWith('image/')) fail(422, 'Only images can be uploaded.', { file: 'Only images can be uploaded.' })
      if (file.size > 10 * 1024 * 1024) fail(422, 'Images must be under 10MB.', { file: 'Images must be under 10MB.' })
      try {
        return { id: `upl_${code(10)}`, url: await toDataUrl(file) }
      } catch {
        fail(422, 'We couldn’t read that image. Try a JPG or PNG.', { file: 'We couldn’t read that image.' })
      }
    },
  },
]
