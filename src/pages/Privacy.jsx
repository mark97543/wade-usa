/**
 * Privacy Policy page (`/privacy`).
 * Publicly accessible plain-English privacy disclosure covering Google OAuth2 sign-in,
 * optional browser geolocation, GPX/POI uploads, local storage, third-party map tiles,
 * and account/data deletion — formatted for riders and Google OAuth verification review.
 */
import { Link } from 'react-router-dom'

export default function Privacy() {
  return (
    <div className="ride-detail-shell stack">
      <section className="hero-panel">
        <div className="hero-content">
          <span className="eyebrow">● Legal &amp; Trust // Iter Viae</span>
          <h1 className="display-title hero-title">
            Privacy <span className="text-accent">Policy.</span>
          </h1>
          <p className="hero-lead" style={{ marginBottom: 0 }}>
            Plain English, zero legalese traps. Built by a rider, not a data
            broker.
          </p>
          <p className="mono text-muted" style={{ fontSize: '0.78rem', marginTop: '0.75rem', marginBottom: 0 }}>
            Effective Date: December 19, 2026 &bull; Domain: wade-usa.com
          </p>
        </div>
      </section>

      <aside className="callout">
        <strong>The Short Version:</strong> Iter Viae is free to use with{' '}
        <strong>no third-party ad networks or tracking spyware</strong>, and we{' '}
        <strong>never sell or share</strong> your email or personal data with
        data brokers or third parties.
      </aside>

      <section className="card stack">
        <div className="stack-sm">
          <span className="section-label">1. Information We Collect</span>
          <ul className="info-list">
            <li className="info-list-item">
              <span className="info-list-marker">01</span>
              <div>
                <strong>Google Sign-In (OAuth2):</strong>{' '}
                <span className="text-muted">
                  When you sign in with Google, Iter Viae requests only basic
                  account identity scopes (<code>openid</code>, <code>email</code>,
                  and <code>profile</code>) to receive your email address, display
                  name, and avatar URL. We never request access to your Gmail,
                  Google Drive, Contacts, Calendar, or other Google data. Your
                  email address stays private and is never displayed publicly on
                  posts, rides, or POIs.
                </span>
              </div>
            </li>
            <li className="info-list-item">
              <span className="info-list-marker">02</span>
              <div>
                <strong>Members-Only Rider Handles:</strong>{' '}
                <span className="text-muted">
                  We store the rider handle (<code>username</code>) you choose,
                  plus the email and optional intro note submitted via the Beta
                  Request form. As a built-in privacy perk, your rider handle is{' '}
                  <strong>only visible to signed-in members</strong>—logged-out
                  visitors and web crawlers only see <code>@Rider</code> on
                  posts, routes, POIs, and AARs.
                </span>
              </div>
            </li>
            <li className="info-list-item">
              <span className="info-list-marker">03</span>
              <div>
                <strong>Content You Voluntarily Post:</strong>{' '}
                <span className="text-muted">
                  Forum threads and replies, uploaded <code>.gpx</code> route
                  files, route titles/descriptions, stop coordinates, POI pins,
                  notes, website links, and uploaded POI photos. Public routes and
                  POIs are visible to site visitors. Rides set to{' '}
                  <strong>Private</strong> are restricted by server-side access
                  rules so only your signed-in account can view them.{' '}
                  <em>
                    Tip: For public routes, start your GPX at a gas station or
                    highway intersection rather than your home driveway.
                  </em>
                </span>
              </div>
            </li>
            <li className="info-list-item">
              <span className="info-list-marker">04</span>
              <div>
                <strong>Optional Browser Location (GPS):</strong>{' '}
                <span className="text-muted">
                  When you open the interactive Rides or POIs map or click{' '}
                  &ldquo;My Location&rdquo; / &ldquo;Use My Location,&rdquo; your
                  browser may ask for permission to read your current coordinates.
                  That location is used strictly inside your browser to center the
                  map or pre-fill a POI pin you choose to submit. Iter Viae never
                  tracks, logs, or stores your live GPS location on our servers.
                </span>
              </div>
            </li>
          </ul>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div className="stack-sm">
          <span className="section-label">2. How We Use Information &amp; Google User Data</span>
          <p className="text-muted" style={{ margin: 0 }}>
            We use your information strictly to operate Iter Viae: signing you in,
            attributing public rides/POIs/forum posts to your chosen rider handle,
            protecting your private routes, moderating abuse, and sending
            essential site-only emails (such as beta approval or account support).
            We do <strong>not</strong> sell, rent, transfer, or share personal
            information or Google user data with advertisers, data brokers, or
            unrelated third parties, nor do we use it to train AI models or serve
            targeted ads.
          </p>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div className="stack-sm">
          <span className="section-label">3. Cookies &amp; Browser Storage</span>
          <p className="text-muted" style={{ margin: 0 }}>
            Iter Viae does <strong>not</strong> use third-party advertising
            cookies, tracking pixels, or behavioral analytics. Your browser&apos;s{' '}
            <code>localStorage</code> is used solely for functional essentials:
            keeping your PocketBase authentication session active and remembering
            your Night Ride / Daylight theme preference.
          </p>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div className="stack-sm">
          <span className="section-label">4. Hosting, Map Tiles &amp; External Links</span>
          <p className="text-muted" style={{ margin: 0 }}>
            Iter Viae (<code>wade-usa.com</code>) and its PocketBase database (
            <code>api.wade-usa.com</code>) run on dedicated self-hosted server
            infrastructure over HTTPS. Interactive maps and route thumbnails load
            public map tiles directly from OpenFreeMap / OpenStreetMap tile
            servers, which receive standard web requests (such as IP address and
            map region) from your browser. Links to Google Maps Directions or
            external POI websites open third-party sites governed by their own
            privacy policies.
          </p>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div className="stack-sm">
          <span className="section-label">5. Your Control, Retention &amp; Deletion</span>
          <p className="text-muted" style={{ margin: 0 }}>
            You can edit or permanently delete your own rides and POIs directly
            from the site at any time. You can also revoke Iter Viae&apos;s Google
            Sign-In access anytime from your{' '}
            <a
              href="https://myaccount.google.com/permissions"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Account Permissions
            </a>{' '}
            page. If you would like your entire Iter Viae account and associated
            records permanently deleted, reach out to Solo via the{' '}
            <Link to="/forum/website-feedback">Website Feedback</Link> forum (or
            reply to your beta welcome email) and we will remove your account
            promptly.
          </p>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div className="stack-sm">
          <span className="section-label">6. Age Requirement &amp; Updates</span>
          <p className="text-muted" style={{ margin: 0 }}>
            Iter Viae is intended for users aged 13 and older (or 16+ where
            required by local law) and does not knowingly collect information from
            children. If we make meaningful updates to this policy, we will update
            the effective date above and post a heads-up in the Forum.
          </p>
        </div>
      </section>

      <div className="thread-topbar">
        <Link to="/" className="btn btn-secondary">
          &larr; Back to Home
        </Link>
        <Link to="/policy" className="btn btn-ghost">
          Read Site Policy &rarr;
        </Link>
      </div>
    </div>
  )
}
