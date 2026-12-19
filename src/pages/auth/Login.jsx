/**
 * Sign-in page (`/login`).
 * Triggers PocketBase's Google OAuth2 popup flow via AuthContext and offers
 * new visitors a direct path to `/beta-request` for the Founding 100 beta.
 */
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import BrandLogo from '../../components/BrandLogo.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function Login() {
  const { isAuthenticated, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const redirectTo = location.state?.from?.pathname || '/member'

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const handleGoogleLogin = async () => {
    setError('')
    setLoading(true)
    try {
      await loginWithGoogle()
      navigate(redirectTo, { replace: true })
    } catch (err) {
      const msg =
        err?.message ||
        'Sign-in did not complete. Make sure pop-ups are allowed and try again.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="hero-panel auth-panel">
      <div className="auth-inner">
        <div className="auth-emblem">
          <BrandLogo size={54} />
        </div>

        <span className="eyebrow">● Rider Sign-In</span>

        <h1 className="display-title" style={{ fontSize: '2.5rem', margin: 0 }}>
          Roll Into Iter Viae
        </h1>

        <p className="text-muted" style={{ maxWidth: '42ch', margin: 0 }}>
          Sign in with Google to unlock member rider handles (hidden as{' '}
          <code>@Rider</code> to guests &amp; scrapers), post routes, drop POIs,
          and log peer AARs.
        </p>

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <button
          type="button"
          className="btn btn-google"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.09A12 12 0 0 0 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.61H1.28a12 12 0 0 0 0 10.78l4-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.61l4 3.09C6.23 6.86 8.88 4.75 12 4.75z"
            />
          </svg>
          <span>{loading ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        <div className="auth-divider">
          <span>New Rider?</span>
        </div>

        <div className="auth-beta">
          <button
            type="button"
            className="btn btn-primary btn-beta"
            onClick={() => {
              window.location.href = '/beta-request'
            }}
          >
            Join the Beta
          </button>
          <p className="auth-beta-note">
            Request access for our first 100-rider beta.
          </p>
        </div>

        <p className="text-muted" style={{ fontSize: '0.84rem', margin: 0 }}>
          Just looking around? <Link to="/">Home</Link> &bull;{' '}
          <Link to="/policy">Site Policy</Link> &bull;{' '}
          <Link to="/privacy">Privacy Policy</Link>
        </p>
      </div>
    </section>
  )
}
