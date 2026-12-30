// Poll politely: only while the tab is visible, less often when nobody touches
// the page (every 4th tick after 2 min idle, every 12th after 10 min), and at
// once when the user comes back. Returns a stop function.
let lastActive = Date.now()
if (typeof window !== 'undefined') {
  const bump = () => { lastActive = Date.now() }
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll']) window.addEventListener(ev, bump, { passive: true, capture: true })
}
export function politePoll(fn, ms) {
  let n = 0
  const visible = () => document.visibilityState !== 'hidden'
  const skip = () => { const idle = Date.now() - lastActive; return idle > 600000 ? 12 : idle > 120000 ? 4 : 1 }
  const t = setInterval(() => { if (visible() && (++n % skip()) === 0) fn() }, ms)
  const back = () => { if (visible()) { lastActive = Date.now(); n = 0; fn() } }
  document.addEventListener('visibilitychange', back)
  return () => { clearInterval(t); document.removeEventListener('visibilitychange', back) }
}
