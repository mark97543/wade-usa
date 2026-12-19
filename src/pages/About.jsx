/**
 * About page (`/about`).
 * Introduces Iter Viae and Solo, outlines community Ground Rules (free, 0 ads,
 * no spam, zero bullying, all two wheels welcome), and directs riders to the Forum for updates.
 */
import { Link } from 'react-router-dom'

export default function About() {
  return (
    <div className="stack">
      <section className="hero-panel">
        <div className="hero-content">
          <span className="eyebrow">● About // Iter Viae</span>
          <h1 className="display-title hero-title">Welcome to Iter Viae</h1>
          <p className="hero-lead">
            Pull up a chair and grab a coffee&mdash;I promise to keep this
            shorter than the last safety briefing I sat through.
          </p>
          <p className="text-muted">
            <strong>Iter Viae</strong> is Latin for{' '}
            <em>&ldquo;The Way of the Road&rdquo;</em> (or{' '}
            <em>&ldquo;The Road Taken&rdquo;</em>). Coming from a massive nerd
            on two wheels, it sounded a lot cooler than{' '}
            <em>&ldquo;Guy With a Motorcycle and Too Much Free Time.&rdquo;</em>
          </p>
        </div>
      </section>

      <section className="grid-2">
        <article className="card stack-sm">
          <div className="card-header">
            <h2 className="card-title">Who&apos;s Behind This?</h2>
            <span className="badge badge-accent">Road Name: Solo</span>
          </div>
          <p className="text-muted">
            My road name is <strong>Solo</strong>&mdash;yes, I appreciate the
            irony of a guy named Solo building a social site. I&apos;m an Army
            veteran who prefers riding alone, loves tinkering with web
            development for fun (don&apos;t judge&mdash;it&apos;s still cheaper
            than chrome), and still loves the camaraderie of the riding
            community.
          </p>
          <p className="text-muted">
            Most motorcycle sites online right now look like they haven&apos;t
            been updated since dial-up. So I built this to scratch two itches: a
            clean place to swap stories, share moto trips, and maybe grab a
            coffee if our routes ever cross.
          </p>
        </article>

        <article className="card stack-sm">
          <div className="card-header">
            <h2 className="card-title">Ground Rules</h2>
            <span className="badge badge-success">No Nonsense</span>
          </div>
          <ul className="info-list">
            <li className="info-list-item">
              <span className="info-list-marker">01</span>
              <div>
                <strong>Free to use.</strong>{' '}
                <span className="text-muted">
                  Built as a rider passion project, not a subscription trap. If
                  server costs ever outgrow one guy&apos;s wallet, we&apos;ll
                  look to voluntary rider support or relevant moto sponsors
                  before anything else.
                </span>
              </div>
            </li>
            <li className="info-list-item">
              <span className="info-list-marker">02</span>
              <div>
                <strong>No ad clutter or spyware.</strong>{' '}
                <span className="text-muted">
                  No pop-up ad networks, no invasive trackers, and we&apos;ll
                  never sell your personal data.
                </span>
              </div>
            </li>
            <li className="info-list-item">
              <span className="info-list-marker">03</span>
              <div>
                <strong>No spam emails.</strong>{' '}
                <span className="text-muted">
                  Every email&mdash;whether automated or human-written&mdash;is
                  strictly for site business (like beta approval or account
                  updates), never marketing or pushing a product.
                </span>
              </div>
            </li>
            <li className="info-list-item">
              <span className="info-list-marker">04</span>
              <div>
                <strong>Zero bullying.</strong>{' '}
                <span className="text-muted">
                  Friendly trash talk is fine; being a jerk isn&apos;t.
                </span>
              </div>
            </li>
            <li className="info-list-item">
              <span className="info-list-marker">05</span>
              <div>
                <strong>Two wheels is two wheels.</strong>{' '}
                <span className="text-muted">
                  Cruisers, sport bikes, ADV rigs&mdash;and yes,{' '}
                  <em>even you BMW riders</em> (we won&apos;t ask what the
                  dealership charged for your last oil change). All are welcome
                  here.
                </span>
              </div>
            </li>
            <li className="info-list-item">
              <span className="info-list-marker">06</span>
              <div>
                <strong>Members-only rider handles.</strong>{' '}
                <span className="text-muted">
                  Logged-out visitors and web scrapers only see{' '}
                  <code>@Rider</code> on posts, routes, and POIs&mdash;actual
                  rider handles unlock exclusively for signed-in members.
                </span>
              </div>
            </li>
          </ul>
        </article>
      </section>

      <section className="cta-banner">
        <div className="stack-sm" style={{ gap: '0.25rem' }}>
          <span className="eyebrow">● Site Updates &amp; Feedback</span>
          <h2 className="card-title">Follow What&apos;s Rolling Out Next</h2>
          <p className="text-muted">
            All build updates, new features, and bug reports live in the
            Forum&mdash;drop by anytime to see what&apos;s new or pitch an idea.
          </p>
        </div>
        <Link to="/forum" className="btn btn-primary">
          Visit the Forum
        </Link>
      </section>

      <aside className="callout">
        <strong>Side note on the URL:</strong> I&apos;m launching this on my
        personal domain first, so don&apos;t judge the domain choice lol. If
        enough riders actually start using it, I&apos;ll migrate it to its own
        permanent home.
      </aside>
    </div>
  )
}
