/**
 * Catch-all 404 page (`*`).
 * Reads `useLocation().pathname` to display the unmatched route as a GPS readout.
 */
import { Link, useLocation } from 'react-router-dom'

export default function NotFound() {
  const { pathname } = useLocation()

  return (
    <section className="hero-panel notfound-panel">
      <div className="notfound-inner">
        <div className="notfound-sign" aria-hidden="true">
          <svg
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2L22 12L12 22L2 12L12 2Z" />
            <path d="M12 16V9" />
            <path d="M9 9H15" />
          </svg>
        </div>

        <span className="eyebrow roman-numeral">
          CDIV // Off The Map
        </span>

        <p className="notfound-code" aria-hidden="true">
          404
        </p>

        <h1 className="display-title" style={{ fontSize: '2.25rem', margin: 0 }}>
          Dead End Road
        </h1>

        <p className="text-muted" style={{ maxWidth: '46ch', margin: 0 }}>
          Looks like you ran out of pavement. Either this road hasn&apos;t been
          built yet, or your GPS just tried to route a street bike down a goat
          trail.
        </p>

        <div className="notfound-path" aria-label="Requested path">
          <span className="text-accent">GPS //</span>
          <span>{pathname}</span>
        </div>

        <div className="row" style={{ justifyContent: 'center', marginTop: '0.5rem' }}>
          <Link to="/" className="btn btn-primary">
            Back to Home
          </Link>
          <Link to="/about" className="btn btn-secondary">
            About Iter Viae
          </Link>
        </div>
      </div>
    </section>
  )
}
