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
                Glad to have you on board. Track your forum activity, shared
                routes, and personal garage right from here.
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

      <section className="stack-sm">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 className="section-title" style={{ margin: 0 }}>
            Your Contributions
          </h2>
        </div>

        <div className="grid-2">
          {/* Forum Contributions: ready for PocketBase forum_threads & forum_replies queries */}
          <article className="card stack-sm">
            <div className="card-header">
              <h3 className="card-title">Forum Contributions</h3>
              <Link to="/forum" className="btn btn-secondary btn-header">
                Open Forum
              </Link>
            </div>

            <div className="grid-2">
              <div className="stat-block">
                <span className="stat-label">Threads Started</span>
                <span className="stat-value">
                  {/* TODO: Wire count from forum_threads where auther = user.id */}
                  &mdash;
                </span>
              </div>
              <div className="stat-block">
                <span className="stat-label">Replies Posted</span>
                <span className="stat-value">
                  {/* TODO: Wire count from forum_replies where auther = user.id */}
                  &mdash;
                </span>
              </div>
            </div>

            {/* TODO: Map recent user threads/replies here */}
            <p className="text-muted" style={{ fontSize: '0.88rem', margin: 0 }}>
              Your threads and forum replies will appear here.
            </p>
          </article>

          {/* Ride Contributions: ready for PocketBase rides queries (public + private) */}
          <article className="card stack-sm">
            <div className="card-header">
              <h3 className="card-title">Ride Contributions</h3>
              <Link to="/create-ride-slug" className="btn btn-primary btn-header">
                Share a Ride
              </Link>
            </div>

            <div className="grid-2">
              <div className="stat-block">
                <span className="stat-label">Routes Logged</span>
                <span className="stat-value">
                  {/* TODO: Wire count from rides where user = user.id */}
                  &mdash;
                </span>
              </div>
              <div className="stat-block">
                <span className="stat-label">Miles Mapped</span>
                <span className="stat-value">
                  {/* TODO: Wire summed distance from rides where user = user.id */}
                  &mdash;
                </span>
              </div>
            </div>

            {/* TODO: Map user's public & private rides here */}
            <p className="text-muted" style={{ fontSize: '0.88rem', margin: 0 }}>
              Your shared and private routes will appear here.
            </p>
          </article>
        </div>
      </section>
    </div>
  )
}
