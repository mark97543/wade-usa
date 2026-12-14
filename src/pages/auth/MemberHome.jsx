/**
 * Authenticated member welcome hub (`/member`, wrapped in <ProtectedRoute />).
 * Greets the signed-in rider with their PocketBase profile, avatar (or initials
 * fallback), membership summary, and quick links into the site.
 */
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { pb } from '../../lib/pb.js'

function getDisplayName(user) {
  if (!user) return 'Rider'
  if (user.name?.trim()) return user.name.trim()
  if (user.username?.trim()) return user.username.trim()
  if (user.email) return user.email.split('@')[0]
  return 'Rider'
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}

function formatJoinedDate(dateStr) {
  if (!dateStr) return 'Today'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return 'Today'
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function MemberHome() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const displayName = getDisplayName(user)
  const avatarUrl = user?.avatar ? pb.files.getURL(user, user.avatar) : null

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="stack">
      <section className="hero-panel">
        <div className="member-hero">
          <div className="member-identity">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={`${displayName}'s avatar`}
                className="member-avatar"
              />
            ) : (
              <div className="member-avatar member-avatar-fallback" aria-hidden="true">
                {getInitials(displayName)}
              </div>
            )}

            <div className="stack-sm" style={{ gap: '0.45rem' }}>
              <span className="eyebrow">
                <span className="pulse-dot" aria-hidden="true" />
                Member Home // Signed In
              </span>
              <h1
                className="display-title"
                style={{ fontSize: 'clamp(2.1rem, 5vw, 3.2rem)', margin: 0 }}
              >
                Welcome, <span className="text-accent">{displayName}.</span>
              </h1>
              <p className="text-muted" style={{ maxWidth: '54ch', margin: 0 }}>
                Glad to have you on board. Your rider account is live and ready
                for Phase 1&mdash;more roads, stories, and forum features are
                rolling out next.
              </p>
              <div className="row" style={{ marginTop: '0.35rem' }}>
                {user?.email && (
                  <span className="badge badge-muted">{user.email}</span>
                )}
                <span className="badge badge-success">
                  Joined {formatJoinedDate(user?.created)}
                </span>
              </div>
            </div>
          </div>

          <div className="member-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleLogout}
            >
              Sign Out
            </button>
          </div>
        </div>
      </section>

      <section className="grid-3" aria-label="Account summary">
        <div className="stat-block">
          <span className="stat-label">Rider Status</span>
          <span className="stat-value">Active Member</span>
        </div>
        <div className="stat-block">
          <span className="stat-label">Sign-In Method</span>
          <span className="stat-value">Google OAuth2</span>
        </div>
        <div className="stat-block">
          <span className="stat-label">Cost &amp; Ads</span>
          <span className="stat-value">$0 &bull; 0 Ads</span>
        </div>
      </section>

      <section className="stack-sm">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 className="section-title" style={{ margin: 0 }}>
            Your Rider Hub
          </h2>
          <span className="badge badge-accent roman-numeral">Phase I</span>
        </div>

        <div className="grid-3">
          <article className="card stack-sm">
            <div className="card-header">
              <h3 className="card-title">Rider Forum</h3>
              <span className="badge badge-info">Next Up</span>
            </div>
            <p className="text-muted">
              Swap stories, weigh in on site updates, and connect with other
              riders once the forum opens.
            </p>
          </article>

          <article className="card stack-sm">
            <div className="card-header">
              <h3 className="card-title">Moto Trips &amp; GPX</h3>
              <span className="badge badge-muted">Phase II</span>
            </div>
            <p className="text-muted">
              Save routes, fuel stops, and post-trip notes built to read cleanly
              from your phone.
            </p>
          </article>

          <article className="card card-interactive stack-sm">
            <div className="card-header">
              <h3 className="card-title">About &amp; Rules</h3>
              <span className="badge badge-success">Live</span>
            </div>
            <p className="text-muted">
              Meet Solo, see what&apos;s on the Phase 1 checklist, and check out
              the ground rules.
            </p>
            <div>
              <Link to="/about" className="btn btn-secondary">
                Read About Page
              </Link>
            </div>
          </article>
        </div>
      </section>
    </div>
  )
}
