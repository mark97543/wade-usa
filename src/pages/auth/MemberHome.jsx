/**
 * Authenticated member welcome hub (`/member`, wrapped in <ProtectedRoute />).
 * Greets the signed-in rider with their PocketBase profile, avatar (or initials
 * fallback), live Forum Contributions (`forum_threads` + `forum_replies`), and
 * Ride Contributions (both public and private routes in their personal garage).
 */
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { getUserForumActivity } from '../../services/Forumposts.js'
import { getUserRides } from '../../services/Ridedb.js'
import { getCategoryById } from '../../constants/forumCategories.js'
import { pb } from '../../lib/pb.js'

function getDisplayName(user) {
  if (!user) return 'Rider'
  if (user.username?.trim()) return user.username.trim()
  if (user.name?.trim()) return user.name.trim()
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

function formatDate(dateStr) {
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

  const [loading, setLoading] = useState(true)
  const [forumStats, setForumStats] = useState({
    threadCount: 0,
    replyCount: 0,
    recentThreads: [],
    recentReplies: [],
  })
  const [rideStats, setRideStats] = useState({
    rides: [],
    totalRides: 0,
    totalMiles: 0,
  })

  const displayName = getDisplayName(user)
  const avatarUrl = user?.avatar ? pb.files.getURL(user, user.avatar) : null

  // Load this rider's forum activity and personal/public rides in parallel
  useEffect(() => {
    if (!user?.id) return
    let active = true

    async function loadContributions() {
      setLoading(true)
      const [forumData, rideData] = await Promise.all([
        getUserForumActivity(user.id),
        getUserRides(user.id),
      ])
      if (!active) return
      setForumStats(forumData)
      setRideStats(rideData)
      setLoading(false)
    }

    loadContributions()
    return () => {
      active = false
    }
  }, [user?.id])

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
                  Joined {formatDate(user?.created)}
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
          {/* Forum Contributions */}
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
                  {loading ? '—' : forumStats.threadCount}
                </span>
              </div>
              <div className="stat-block">
                <span className="stat-label">Replies Posted</span>
                <span className="stat-value">
                  {loading ? '—' : forumStats.replyCount}
                </span>
              </div>
            </div>

            {!loading && forumStats.recentThreads.length > 0 && (
              <div className="stack-sm" style={{ gap: '0.45rem' }}>
                <span className="stat-label">Recent Threads</span>
                <div className="contrib-list">
                  {forumStats.recentThreads.map((thread) => (
                    <Link
                      key={thread.id}
                      to={`/forum/${thread.category}/${thread.id}`}
                      className="contrib-item"
                    >
                      <div className="contrib-item-main">
                        <span className="contrib-item-title">{thread.title}</span>
                        <span className="contrib-item-meta">
                          {getCategoryById(thread.category)?.label || thread.category} &bull;{' '}
                          {formatDate(thread.created)}
                        </span>
                      </div>
                      <span className="contrib-item-meta" aria-hidden="true">
                        &rarr;
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {!loading && forumStats.recentReplies.length > 0 && (
              <div className="stack-sm" style={{ gap: '0.45rem' }}>
                <span className="stat-label">Recent Replies</span>
                <div className="contrib-list">
                  {forumStats.recentReplies.map((reply) => {
                    const parent = reply.expand?.thread
                    const href = parent
                      ? `/forum/${parent.category}/${parent.id}`
                      : '/forum'
                    return (
                      <Link key={reply.id} to={href} className="contrib-item">
                        <div className="contrib-item-main">
                          <span className="contrib-item-title">
                            {parent?.title || 'Forum Thread'}
                          </span>
                          <span className="contrib-item-meta">
                            {formatDate(reply.created)}
                          </span>
                        </div>
                        <span className="contrib-item-meta" aria-hidden="true">
                          &rarr;
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}

            {!loading &&
              forumStats.threadCount === 0 &&
              forumStats.replyCount === 0 && (
                <p className="text-muted" style={{ fontSize: '0.88rem', margin: 0 }}>
                  No forum posts yet&mdash;jump into the Forum to introduce
                  yourself!
                </p>
              )}
          </article>

          {/* Ride Contributions (Public + Private Garage) */}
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
                  {loading ? '—' : rideStats.totalRides}
                </span>
              </div>
              <div className="stat-block">
                <span className="stat-label">Miles Mapped</span>
                <span className="stat-value">
                  {loading ? (
                    '—'
                  ) : (
                    <>
                      {rideStats.totalMiles.toLocaleString()}{' '}
                      <span className="text-accent">MI</span>
                    </>
                  )}
                </span>
              </div>
            </div>

            {!loading && rideStats.rides.length > 0 ? (
              <div className="stack-sm" style={{ gap: '0.45rem' }}>
                <span className="stat-label">Your Routes (Public &amp; Private)</span>
                <div className="contrib-list">
                  {rideStats.rides.map((ride) => (
                    <Link
                      key={ride.id}
                      to={`/rides/${ride.id}`}
                      className="contrib-item"
                    >
                      <div className="contrib-item-main">
                        <span className="contrib-item-title">{ride.name}</span>
                        <span className="contrib-item-meta">
                          {Number(ride.distance) > 0 ? `${ride.distance} mi` : 'No distance'}
                          {ride.states?.length > 0 ? ` • ${ride.states.join(', ')}` : ''}
                        </span>
                      </div>
                      <div className="contrib-item-badges">
                        <span
                          className={
                            ride.public === false
                              ? 'badge badge-muted'
                              : 'badge badge-success'
                          }
                        >
                          {ride.public === false ? 'Private' : 'Public'}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              !loading && (
                <p className="text-muted" style={{ fontSize: '0.88rem', margin: 0 }}>
                  No routes logged yet&mdash;upload your first GPX route to
                  start your garage.
                </p>
              )
            )}
          </article>
        </div>
      </section>
    </div>
  )
}
