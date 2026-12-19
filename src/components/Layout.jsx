/**
 * Shared application shell rendered around every route via React Router's <Outlet />.
 * Owns the sticky navigation header, Sign In / Sign Out controls, footer,
 * and persistent Dark ("Night Ride") / Light ("Daylight") theme toggle.
 */
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import BrandLogo from './BrandLogo.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function Layout() {
  const { isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [theme, setTheme] = useState(
    () => localStorage.getItem('theme') || 'dark',
  )

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="brand-link">
            <span className="brand-mark">
              <BrandLogo size={26} />
            </span>
            <span className="brand-text">
              <span className="brand-name">Iter Viae</span>
              <span className="brand-sub">The Way of the Road</span>
            </span>
          </Link>

          <nav className="app-nav" aria-label="Main navigation">
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/rides">Rides</NavLink>
            <NavLink to="/pois">POIs</NavLink>
            <NavLink to="/forum">Forum</NavLink>
            <NavLink to="/about">About</NavLink>
            {isAuthenticated && <NavLink to="/member">Member Home</NavLink>}
          </nav>

          <div className="header-actions">
            {isAuthenticated ? (
              <button
                type="button"
                className="btn btn-secondary btn-header"
                onClick={handleLogout}
              >
                Sign Out
              </button>
            ) : (
              <Link to="/login" className="btn btn-primary btn-header">
                Sign In
              </Link>
            )}

            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              title={
                theme === 'dark'
                  ? 'Switch to Daylight mode'
                  : 'Switch to Night Ride mode'
              }
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span className="mono">ITER VIAE // MMXXVI</span>
          <span>
            Free to use &bull; Rider-built &bull; Two wheels is two wheels &bull;{' '}
            <Link to="/policy">Site Policy</Link> &bull;{' '}
            <Link to="/privacy">Privacy Policy</Link>
          </span>
        </div>
      </footer>
    </div>
  )
}
