import { computed, onScopeDispose, ref, toValue } from 'vue'

// One shared 1s ticker for every countdown on the page.
const now = ref(Date.now())
let timer = null
let subscribers = 0

function subscribe() {
  if (subscribers++ === 0) {
    now.value = Date.now()
    timer = setInterval(() => (now.value = Date.now()), 1000)
  }
}

function unsubscribe() {
  if (--subscribers === 0) {
    clearInterval(timer)
    timer = null
  }
}

const pad = (n) => String(n).padStart(2, '0')

/** @param {import('vue').MaybeRefOrGetter<string|number|Date>} target */
export function useCountdown(target) {
  subscribe()
  onScopeDispose(unsubscribe)

  const remaining = computed(() => Math.max(0, new Date(toValue(target)).getTime() - now.value))
  const ended = computed(() => remaining.value === 0)
  const parts = computed(() => {
    const total = Math.floor(remaining.value / 1000)
    return {
      days: Math.floor(total / 86400),
      hours: Math.floor((total % 86400) / 3600),
      minutes: Math.floor((total % 3600) / 60),
      seconds: total % 60,
    }
  })
  const label = computed(() => {
    if (ended.value) return 'Ended'
    const { days, hours, minutes, seconds } = parts.value
    return days > 0 ? `${days}d ${hours}h ${pad(minutes)}m` : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  })
  // Spoken form that doesn't change every second.
  const spoken = computed(() => {
    if (ended.value) return 'Auction ended'
    const { days, hours, minutes } = parts.value
    return `Ends in ${days ? `${days} days ` : ''}${hours} hours ${minutes} minutes`
  })
  const urgent = computed(() => !ended.value && remaining.value < 3600000)

  return { remaining, ended, parts, label, spoken, urgent }
}
