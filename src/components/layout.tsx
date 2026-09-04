import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { logoutAdmin } from '../lib/auth'
import { useCart } from '../lib/CartContext'
import { AnimatedOutlet } from './motion'
import { ThemeToggle } from './ThemeToggle'
import { CartDrawer } from './CartDrawer'
import { StoreCheckout } from './StoreCheckout'
import brandLogo from '../assets/DN logo.png'

function useScrolled(threshold = 8): boolean {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])
  return scrolled
}

function ShoppingBagIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 01-8 0" />
    </svg>
  )
}

function CartIcon({ count }: { count: number }) {
  return (
    <button type="button" className="nav-cart" aria-label={`Cart (${count} items)`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
      </svg>
      {count > 0 && <span className="cart-badge">{count > 99 ? '99+' : count}</span>}
    </button>
  )
}

export function Brand() {
  return (
    <Link to="/" className="brand">
      <img src={brandLogo} alt="Diet & NutriPlus" className="brand-mark" />
      Diet &amp; NutriPlus
    </Link>
  )
}

export function PublicLayout() {
  const scrolled = useScrolled()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const { getItemCount } = useCart()
  const itemCount = getItemCount()
  const isStore = location.pathname === '/store' || location.pathname.startsWith('/store/')

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  return (
    <>
      <header className={`topbar ${scrolled ? 'topbar-scrolled' : ''}`.trim()}>
        <div className="container topbar-inner">
          <Brand />
          <nav className={`nav ${menuOpen ? 'open' : ''}`.trim()}>
            <Link to="/about">About</Link>
            <Link to="/pricing">Pricing</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/store" className="nav-store-link">
              <ShoppingBagIcon size={16} />
              NutriStore
            </Link>
          </nav>
          <div className="topbar-actions">
            {isStore && (
              <button type="button" className="nav-cart-desktop" onClick={() => setCartOpen(true)} aria-label={`Open cart (${itemCount} items)`}>
                <CartIcon count={itemCount} />
              </button>
            )}
            <button
              type="button"
              className="nav-toggle"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className={`burger ${menuOpen ? 'burger-x' : ''}`.trim()}>
                <i />
                <i />
                <i />
              </span>
            </button>
          </div>
        </div>
      </header>
      <AnimatedOutlet />
      <footer className="container footer">
        <p className="small muted">
          Diet &amp; NutriPlus — Clinical nutrition, built on evidence. Plans are
          reviewed by a licensed dietitian.{' '}
          <Link to="/contact" style={{ color: 'var(--color-primary)' }}>Contact us</Link>
        </p>
      </footer>
      {isStore && (
        <div className="floating-actions">
          <button
            type="button"
            className="store-toggle-floating"
            onClick={() => setCartOpen(true)}
            aria-label="Open NutriStore cart"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {itemCount > 0 && <span className="cart-badge">{itemCount > 99 ? '99+' : itemCount}</span>}
          </button>
          <ThemeToggle />
        </div>
      )}
      {!isStore && (
        <div className="theme-toggle-floating">
          <ThemeToggle />
        </div>
      )}
      {isStore && (
        <CartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          onCheckout={() => { setCartOpen(false); setCheckoutOpen(true) }}
        />
      )}
      {checkoutOpen && <StoreCheckout onClose={() => setCheckoutOpen(false)} />}
    </>
  )
}

export function AdminLayout() {
  const navigate = useNavigate()

  function handleLogout() {
    logoutAdmin()
    navigate('/admin', { replace: true })
  }

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <Brand />
        <NavLink
          to="/admin/clients"
          className={({ isActive }) => (isActive ? 'active' : '')}
        >
          Client Registry
        </NavLink>
        <NavLink
          to="/admin/follow-up"
          className={({ isActive }) => (isActive ? 'active' : '')}
        >
          Follow-ups
        </NavLink>
        <NavLink
          to="/admin/store"
          className={({ isActive }) => (isActive ? 'active' : '')}
        >
          NutriStore
        </NavLink>
        <button type="button" className="btn btn-ghost" onClick={handleLogout}>
          Sign out
        </button>
      </aside>
      <main className="admin-main">
        <AnimatedOutlet />
      </main>
    </div>
  )
}
