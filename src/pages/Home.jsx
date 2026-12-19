/**
 * Public landing page (`/`).
 * Displays the Iter Viae split hero, Roman-moto crest, and core value pillars,
 * switching the primary CTA based on whether the visitor is signed in.
 */
import { Link } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function Home() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="stack">
      <section className="hero-panel">
        <div className="hero-split">
          <div className="hero-content">
            <span className="eyebrow">
              <span className="pulse-dot" aria-hidden="true" />
              US Route &amp; POI Atlas // Now Live
            </span>
            <h1 className="display-title hero-title">
              All Roads Lead To{' '}
              <span className="text-accent">Two Wheels.</span>
            </h1>
            <p className="hero-lead">
              A free, tracker-free US motorcycle route &amp; POI atlas built by
              a veteran and solo rider. Grab 1-tap GPX tracks for your favorite
              GPS, check peer-reviewed road reports, and skip the handlebar
              spying.
            </p>
            <div className="row">
              <Link to="/rides?view=map" className="btn btn-primary">
                Explore the Map
              </Link>
              {isAuthenticated ? (
                <Link to="/member" className="btn btn-secondary">
                  Member Home
                </Link>
              ) : (
                <Link to="/login" className="btn btn-secondary">
                  Sign In with Google
                </Link>
              )}
              <Link to="/about" className="btn btn-ghost">
                About Iter Viae
              </Link>
            </div>
          </div>

          <aside className="crest-panel" aria-label="Iter Viae emblem">
            <div className="crest-emblem">
              <BrandLogo size={76} />
            </div>
            <div>
              <div className="crest-motto">Iter Viae</div>
              <div className="crest-sub">The Way of the Road // MMXXVI</div>
            </div>
            <div className="crest-metrics">
              <div className="crest-metric">
                <span className="crest-metric-val">FREE</span>
                <span className="crest-metric-lbl">To Ride</span>
              </div>
              <div className="crest-metric">
                <span className="crest-metric-val">0</span>
                <span className="crest-metric-lbl">Trackers</span>
              </div>
              <div className="crest-metric">
                <span className="crest-metric-val">100%</span>
                <span className="crest-metric-lbl">Two Wheels</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="grid-3" aria-label="Core pillars">
        <Link
          to="/rides"
          className="card card-interactive stack-sm"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div className="card-header">
            <span className="pillar-icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                <line x1="9" y1="3" x2="9" y2="18" />
                <line x1="15" y1="6" x2="15" y2="21" />
              </svg>
            </span>
            <span className="badge badge-accent roman-numeral">I</span>
          </div>
          <h2 className="card-title">GPX Routes &amp; Map</h2>
          <p className="text-muted">
            Interactive route map with 1-tap GPX downloads (Kurviger, Garmin,
            OsmAnd, Rever), private garage planning, and peer-reviewed AARs.
          </p>
        </Link>

        <Link
          to="/pois"
          className="card card-interactive stack-sm"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div className="card-header">
            <span className="pillar-icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </span>
            <span className="badge badge-info roman-numeral">II</span>
          </div>
          <h2 className="card-title">Roadside POIs</h2>
          <p className="text-muted">
            Rider-vetted remote fuel, diners, scenic overlooks, motels, indie
            shops, and road hazards&mdash;toggleable right on the route map.
          </p>
        </Link>

        <Link
          to="/forum"
          className="card card-interactive stack-sm"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div className="card-header">
            <span className="pillar-icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
            <span className="badge badge-success roman-numeral">III</span>
          </div>
          <h2 className="card-title">Open Rider Forum</h2>
          <p className="text-muted">
            Cruisers, sport bikes, ADV, and yes&mdash;even BMW riders. Free to
            use, members-only handles for privacy, and zero drama.
          </p>
        </Link>
      </section>
    </div>
  )
}
