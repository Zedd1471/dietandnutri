import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { getToken, logoutAdmin } from '../lib/auth'
import { isApiAvailable, api } from '../lib/api'
import { followUpDaysLabel, type FollowUpClient } from '../lib/followUps'
import { useCart } from '../lib/CartContext'
import { AnimatedOutlet } from './motion'
import { ThemeToggle } from './ThemeToggle'
import { CartDrawer } from './CartDrawer'
import { StoreCheckout } from './StoreCheckout'
import { FloatingDock, AboutIcon, PlansIcon, ContactIcon, StoreIcon, type DockItem } from './FloatingDock'
import {
  BellIcon,
  ClientsIcon,
  FollowIcon,
  LogOutIcon,
  OrdersIcon,
  OverviewIcon,
  SearchIcon,
  SettingsIcon,
  StoreIcon as SideStoreIcon,
} from './icons'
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

const ADMIN_NAV = [
  { to: '/admin/overview', label: 'Overview', Icon: OverviewIcon },
  { to: '/admin/clients', label: 'Client Registry', Icon: ClientsIcon },
  { to: '/admin/follow-up', label: 'Follow-ups', Icon: FollowIcon },
  { to: '/admin/store', label: 'NutriStore', Icon: SideStoreIcon },
  { to: '/admin/orders', label: 'Orders', Icon: OrdersIcon },
  { to: '/admin/settings', label: 'Settings', Icon: SettingsIcon },
] as const

function readAdminProfile(): { name: string; email: string } {
  try {
    const token = getToken()
    if (!token) return { name: 'Admin', email: '' }
    const payload = JSON.parse(atob(token.split('.')[1])) as { name?: string; email?: string }
    return { name: payload.name || 'Admin', email: payload.email || '' }
  } catch {
    return { name: 'Admin', email: '' }
  }
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'A'
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase()
}

const FOLLOW_STATUS_ORDER: Record<FollowUpClient['status'], number> = {
  overdue: 0,
  due: 1,
  upcoming: 2,
}

export function AdminLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const profile = useMemo(readAdminProfile, [])
  const [searchTerm, setSearchTerm] = useState('')
  const [online, setOnline] = useState<boolean | null>(null)
  const [followUps, setFollowUps] = useState<FollowUpClient[]>([])
  const [bellOpen, setBellOpen] = useState(false)
  const bellRef = useRef<HTMLDivElement>(null)

  const dateLabel = useMemo(
    () =>
      new Date().toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    [],
  )

  useEffect(() => {
    let active = true
    void isApiAvailable().then((ok) => {
      if (active) setOnline(ok)
    })
    return () => {
      active = false
    }
  }, [])

  const loadFollowUps = useCallback(async () => {
    try {
      const res = await api<{ followUps: FollowUpClient[] }>('/admin/follow-ups')
      setFollowUps(res.followUps ?? [])
    } catch {
      setFollowUps([])
    }
  }, [])

  useEffect(() => {
    void loadFollowUps()
  }, [loadFollowUps])

  useEffect(() => {
    setBellOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!bellOpen) return
    function onPointerDown(e: PointerEvent) {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setBellOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [bellOpen])

  const openCount = followUps.filter((f) => f.status !== 'upcoming').length
  const bellItems = [...followUps]
    .sort(
      (a, b) =>
        FOLLOW_STATUS_ORDER[a.status] - FOLLOW_STATUS_ORDER[b.status] ||
        a.daysUntilFollowUp - b.daysUntilFollowUp,
    )
    .slice(0, 5)

  function handleLogout() {
    logoutAdmin()
    navigate('/admin', { replace: true })
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault()
    const term = searchTerm.trim()
    navigate(term ? `/admin/clients?q=${encodeURIComponent(term)}` : '/admin/clients')
  }

  function toggleBell() {
    setBellOpen((open) => {
      if (!open) void loadFollowUps()
      return !open
    })
  }

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <Brand />
        <p className="sidebar-label" aria-hidden="true">
          Clinic
        </p>
        <nav className="sidebar-nav" aria-label="Admin sections">
          {ADMIN_NAV.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button type="button" className="btn btn-ghost" onClick={handleLogout}>
          <LogOutIcon size={16} />
          Sign out
        </button>
      </aside>
      <div className="admin-body">
        <header className="admin-topbar">
          <form className="topbar-search" role="search" onSubmit={handleSearch}>
            <SearchIcon size={16} className="topbar-search-icon" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search clients…"
              aria-label="Search clients by name or email"
            />
          </form>
          <div className="topbar-spacer" />
          <span
            className={`topbar-pill${online ? ' is-live' : ''}`}
            data-state={online === null ? 'checking' : online ? 'live' : 'sandbox'}
          >
            {online === null ? 'Checking…' : online ? 'Live' : 'Sandbox'}
          </span>
          <time className="topbar-date">{dateLabel}</time>
          <div className="topbar-bell" ref={bellRef}>
            <button
              type="button"
              className="topbar-icon-btn"
              aria-label={
                openCount > 0
                  ? `Reminders: ${openCount} follow-up${openCount === 1 ? '' : 's'} need attention`
                  : 'Reminders: no urgent follow-ups'
              }
              aria-expanded={bellOpen}
              onClick={toggleBell}
            >
              <BellIcon size={18} />
              {openCount > 0 && (
                <span className="topbar-badge" aria-hidden="true">
                  {openCount > 9 ? '9+' : openCount}
                </span>
              )}
            </button>
            {bellOpen && (
              <div className="bell-pop" role="region" aria-label="Follow-up reminders">
                <div className="bell-pop-head">
                  <b>Follow-ups</b>
                  <Link to="/admin/follow-up" className="dash-link">
                    View all
                  </Link>
                </div>
                {bellItems.length === 0 ? (
                  <p className="bell-pop-empty">No open follow-ups right now.</p>
                ) : (
                  <ul className="bell-pop-list">
                    {bellItems.map((f) => (
                      <li key={f.clientId} data-status={f.status}>
                        <span className="activity-avatar" aria-hidden="true">
                          {f.fullName.charAt(0)}
                        </span>
                        <span className="bell-pop-body">
                          <b>{f.fullName}</b>
                          <small>{followUpDaysLabel(f.daysUntilFollowUp)}</small>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <div className="topbar-profile">
            <span className="topbar-avatar" aria-hidden="true">
              {initialsOf(profile.name)}
            </span>
            <span className="topbar-who">
              <b>{profile.name}</b>
              <small>{profile.email}</small>
            </span>
          </div>
        </header>
        <main className="admin-main">
          <AnimatedOutlet />
        </main>
      </div>
      <div className="theme-toggle-floating">
        <ThemeToggle />
      </div>
    </div>
  )
}
