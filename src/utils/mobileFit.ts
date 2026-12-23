// Phones: the A4 page previews (794px wide) are shrunk to fit the screen.
// This keeps --a4-fit on <html> up to date; only the phone-width CSS reads it,
// so the desktop layout never changes.
const A4_WIDTH = 794
const SIDE_GUTTER = 16

function update() {
  // clientWidth, not innerWidth: a phone's innerWidth grows when anything on the page is too wide
  const fit = Math.min(1, (document.documentElement.clientWidth - SIDE_GUTTER) / A4_WIDTH)
  document.documentElement.style.setProperty('--a4-fit', fit.toFixed(4))
}

export function installMobileFit() {
  update()
  window.addEventListener('resize', update)
  window.addEventListener('orientationchange', update)
}

/** How much an element is scaled on screen (1 on desktop; below 1 when a phone shrinks the A4 page). */
export function screenScale(el: HTMLElement): number {
  const h = el.offsetHeight
  if (!h) return 1
  const s = el.getBoundingClientRect().height / h
  return s > 0 ? s : 1
}
