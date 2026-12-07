// Centre the active item inside a horizontal scroller without moving the page
// (scrollIntoView would also scroll the window on mobile).
export function centerActiveChild(scroller, selector = '[aria-current="page"]', smooth = true) {
  const active = scroller?.querySelector(selector)
  if (!active) return
  const target = active.offsetLeft - (scroller.clientWidth - active.offsetWidth) / 2
  scroller.scrollTo({ left: Math.max(0, target), behavior: smooth ? 'smooth' : 'auto' })
}
