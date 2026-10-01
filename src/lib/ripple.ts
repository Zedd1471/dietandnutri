const RIPPLE_SELECTOR = '.btn, .modal-close, .qty-btn'

export function installButtonRipple() {
  document.addEventListener(
    'pointerdown',
    (e) => {
      const target = e.target as HTMLElement | null
      const el = target?.closest?.(RIPPLE_SELECTOR)
      if (!el) return
      if (el instanceof HTMLButtonElement && el.disabled) return

      const rect = el.getBoundingClientRect()
      const size = Math.hypot(rect.width, rect.height)
      const span = document.createElement('span')
      span.className = 'btn-ripple'
      span.style.width = `${size}px`
      span.style.height = `${size}px`
      span.style.left = `${e.clientX - rect.left}px`
      span.style.top = `${e.clientY - rect.top}px`
      el.appendChild(span)

      span.addEventListener('animationend', () => span.remove(), { once: true })
      window.setTimeout(() => span.remove(), 700)
    },
    { passive: true },
  )
}
