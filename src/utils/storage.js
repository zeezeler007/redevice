// localStorage can throw (private mode, blocked storage), so every access is guarded.
const PREFIX = 'rd:'

export function readStorage(key, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeStorage(key) {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* ignore */
  }
}

export function clearAppStorage({ keep = [] } = {}) {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX) && !keep.includes(k.slice(PREFIX.length)))
      .forEach((k) => localStorage.removeItem(k))
  } catch {
    /* ignore */
  }
}
