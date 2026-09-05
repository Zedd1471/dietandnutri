// Rotating ambient backgrounds. Any image dropped into src/assets named
// bg-light-* or bg-dark-* (jpeg/jpg/png/webp) joins the rotation automatically
// — no code changes needed. One image per theme is picked per page load
// (never the same as last visit) and preloaded to avoid a flash.

const lightModules = import.meta.glob('../assets/bg-light-*.{jpeg,jpg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const darkModules = import.meta.glob('../assets/bg-dark-*.{jpeg,jpg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

function pick(urls: string[], storageKey: string): string | null {
  if (urls.length === 0) return null
  if (urls.length === 1) return urls[0]
  const last = sessionStorage.getItem(storageKey)
  const pool = last ? urls.filter((u) => u !== last) : urls
  const chosen = pool[Math.floor(Math.random() * pool.length)]
  try {
    sessionStorage.setItem(storageKey, chosen)
  } catch {
    // Private mode — rotation still works, just may repeat.
  }
  return chosen
}

export function applyRotatingBackground(): void {
  const light = pick(Object.values(lightModules), 'dietplus.bg.light')
  const dark = pick(Object.values(darkModules), 'dietplus.bg.dark')
  if (light) {
    new Image().src = light
    document.body.style.setProperty('--bg-light', `url("${light}")`)
  }
  if (dark) {
    new Image().src = dark
    document.body.style.setProperty('--bg-dark', `url("${dark}")`)
  }
}
