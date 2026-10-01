import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { logoutAdmin } from '../lib/auth'
import { useCart } from '../lib/CartContext'
import { AnimatedOutlet } from './motion'
import { ThemeToggle } from './ThemeToggle'
import { CartDrawer } from './CartDrawer'
import { StoreCheckout } from './StoreCheckout'
import { FloatingDock, AboutIcon, PlansIcon, ContactIcon, StoreIcon, type DockItem } from './FloatingDock'
import brandLogo from '../assets/DN logo.png'
import shoppingBagImg from '../assets/shopping-bag.png'
import cartImg from '../assets/cart.png'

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
    <span className="nav-cart" aria-hidden="true">
      <img src={cartImg} alt="" aria-hidden="true" className="nav-cart-img" />
      {count > 0 && <span className="cart-badge">{count > 99 ? '99+' : count}</span>}
    </span>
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
  const dockItems: DockItem[] = [
    { title: 'About', to: '/about', icon: <AboutIcon /> },
    { title: 'Plans', to: '/pricing', icon: <PlansIcon /> },
    { title: 'Contact', to: '/contact', icon: <ContactIcon /> },
    { title: 'NutriStore', to: '/store', icon: <StoreIcon /> },
  ]

  useEffect(() => {
    setMenuOpen(false)
    setCartOpen(false)
    setCheckoutOpen(false)
  }, [location.pathname])

  return (
    <>
      <header className={`topbar ${scrolled ? 'topbar-scrolled' : ''}`.trim()}>
        <div className="container topbar-inner">
          <Brand />
          <FloatingDock items={dockItems} />
          <nav className={`nav ${menuOpen ? 'open' : ''}`.trim()} aria-label="Mobile">
            <NavLink to="/about" className={({ isActive }) => isActive ? 'nav-active' : ''}>About</NavLink>
            <NavLink to="/pricing" className={({ isActive }) => isActive ? 'nav-active' : ''}>Plans</NavLink>
            <NavLink to="/contact" className={({ isActive }) => isActive ? 'nav-active' : ''}>Contact</NavLink>
            <NavLink to="/store" className={({ isActive }) => `nav-store-link${isActive ? ' nav-active' : ''}`}>
              <ShoppingBagIcon size={16} />
              NutriStore
            </NavLink>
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
          Powered by ZyNode Tech
        </p>
      </footer>
      <div className="floating-actions">
        <Link to="/store" className="store-toggle-floating" aria-label="NutriStore">
          <img src={shoppingBagImg} alt="" aria-hidden="true" />
        </Link>
        <ThemeToggle />
      </div>
      {isStore && (
        <CartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          onCheckout={() => { setCartOpen(false); setCheckoutOpen(true) }}
        />
      )}
      <StoreCheckout open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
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
          to="/admin/overview"
          className={({ isActive }) => (isActive ? 'active' : '')}
        >
          Overview
        </NavLink>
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
        <NavLink
          to="/admin/orders"
          className={({ isActive }) => (isActive ? 'active' : '')}
        >
          Orders
        </NavLink>
        <NavLink
          to="/admin/settings"
          className={({ isActive }) => (isActive ? 'active' : '')}
        >
          Settings
        </NavLink>
        <button type="button" className="btn btn-ghost" onClick={handleLogout}>
          Sign out
        </button>
      </aside>
      <main className="admin-main">
        <AnimatedOutlet />
      </main>
      <div className="theme-toggle-floating">
        <ThemeToggle />
      </div>
    </div>
  )
}
