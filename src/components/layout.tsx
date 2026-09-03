import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { logoutAdmin } from '../lib/auth'
import { AnimatedOutlet } from './motion'
import { ThemeToggle } from './ThemeToggle'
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
            <ThemeToggle />
            <Link to="/admin/login" className="btn btn-secondary" style={{ padding: '9px 16px' }}>
              Clinician Login
            </Link>
          </nav>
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
      </header>
      <AnimatedOutlet />
      <footer className="container footer">
        <p className="small muted">
          Diet &amp; NutriPlus — Clinical nutrition, built on evidence. Plans are
          reviewed by a licensed dietitian.{' '}
          <Link to="/contact" style={{ color: 'var(--color-primary)' }}>Contact us</Link>
        </p>
      </footer>
      <div className="theme-toggle-floating">
        <ThemeToggle />
      </div>
    </>
  )
}

export function AdminLayout() {
  const navigate = useNavigate()

  function handleLogout() {
    logoutAdmin()
    navigate('/admin/login', { replace: true })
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
