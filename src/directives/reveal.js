// v-reveal: fade a section up when it scrolls into view (once).
let observer

function getObserver() {
  observer ||= new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      })
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  )
  return observer
}

export const vReveal = {
  mounted(el) {
    // Components that render nothing give us a comment node.
    if (!(el instanceof Element) || typeof IntersectionObserver === 'undefined') return
    el.classList.add('reveal')
    getObserver().observe(el)
  },
  unmounted(el) {
    observer?.unobserve(el)
  },
}
