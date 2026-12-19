/**
 * Site Policy & Community Terms page (`/policy`).
 * Publicly accessible plain-English rules covering:
 *  1. Members-Only Rider Handles (privacy perk hiding usernames from guests/scrapers)
 *  2. Peer-Review Quality Standard (public rides rated <= 2.0 stars with 10+ AARs are purged)
 *  3. Ride At Your Own Risk (GPX routes, POIs, and AAR road conditions disclaimer)
 *  4. Content & Photo Ownership (copyright & takedown process)
 *  5. Community Conduct & Moderation
 */
import { Link } from 'react-router-dom'

export default function Policy() {
  return (
    <div className="ride-detail-shell stack">
      <section className="hero-panel">
        <div className="hero-content">
          <span className="eyebrow">● Community Terms // Iter Viae</span>
          <h1 className="display-title hero-title">
            Site <span className="text-accent">Policy.</span>
          </h1>
          <p className="hero-lead" style={{ marginBottom: 0 }}>
            Straight-talk ground rules for keeping Iter Viae clean, rider-first,
            and worth riding.
          </p>
          <p
            className="mono text-muted"
            style={{ fontSize: '0.78rem', marginTop: '0.75rem', marginBottom: 0 }}
          >
            Effective Date: December 19, 2026 &bull; Iter Viae (wade-usa.com)
          </p>
        </div>
      </section>

      <aside className="callout">
        <strong>Built for Real Riders:</strong> Your rider handle stays hidden
        from logged-out visitors and web scrapers, junk routes get filtered out
        by peer review, and every mile on the road is still yours to ride safely.
      </aside>

      <section className="card stack">
        <div className="stack-sm">
          <span className="section-label">1. Members-Only Rider Handles (Privacy Perk)</span>
          <p className="text-muted" style={{ margin: 0 }}>
            To protect rider privacy from web scrapers, search crawlers, and
            non-members, <strong>your username is only visible to signed-in members</strong>.
            Logged-out visitors can still browse public routes, POIs, and forum
            discussions, but every post displays simply as{' '}
            <code>@Rider</code> until you sign in. Your email address is never
            shown publicly to anyone—members included.
          </p>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div className="stack-sm">
          <span className="section-label">2. Peer-Review Quality Standard (The 2-Star Purge Rule)</span>
          <p className="text-muted" style={{ margin: 0 }}>
            Iter Viae exists to surface roads actually worth riding—not dead-end
            subdivision loops, boring highway slabs, or broken tracks. Any{' '}
            <strong>public ride</strong> that receives{' '}
            <strong>10 or more peer AARs</strong> and holds an average peer
            rating of <strong>2.0 stars or lower</strong> will be purged from
            the public directory.{' '}
            <em>
              (Private rides tucked away in your personal garage are never
              affected by this rule.)
            </em>
          </p>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div className="stack-sm">
          <span className="section-label">3. Ride At Your Own Risk (GPX, POIs &amp; Road Reports)</span>
          <p className="text-muted" style={{ margin: 0 }}>
            All routes, <code>.gpx</code> files, POI coordinates, and AAR road
            condition tags (<code>Clear</code>, <code>Caution</code>,{' '}
            <code>Closed</code>) are community-submitted field notes—not
            official DOT advisories or turn-by-turn guarantees. Mountain passes
            close without warning, chip-seal and gravel appear overnight, and
            remote gas stations shut down. Always verify local conditions,
            follow posted traffic laws, and ride within your own skill and bike
            limits. By using Iter Viae, you agree that you are solely
            responsible for your own safety on the road.
          </p>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div className="stack-sm">
          <span className="section-label">4. Content &amp; Photo Ownership (Copyright &amp; Takedowns)</span>
          <ul className="info-list">
            <li className="info-list-item">
              <span className="info-list-marker">01</span>
              <div>
                <strong>Original Notes &amp; Routes:</strong>{' '}
                <span className="text-muted">
                  Write your own route notes, POI tips, and AARs—don&apos;t
                  copy-paste copyrighted descriptions from other apps or blogs.
                </span>
              </div>
            </li>
            <li className="info-list-item">
              <span className="info-list-marker">02</span>
              <div>
                <strong>Photos You Have Rights to Share:</strong>{' '}
                <span className="text-muted">
                  Only upload photos you took yourself or images clearly in the
                  public domain (such as US federal government / Wikimedia
                  public-domain photos). Don&apos;t lift photos off private
                  business websites—link their website URL instead.
                </span>
              </div>
            </li>
            <li className="info-list-item">
              <span className="info-list-marker">03</span>
              <div>
                <strong>Takedown Requests:</strong>{' '}
                <span className="text-muted">
                  If you spot content or a photo that shouldn&apos;t be here,
                  report it in the{' '}
                  <Link to="/forum/website-feedback">Website Feedback</Link>{' '}
                  forum and we&apos;ll remove it promptly.
                </span>
              </div>
            </li>
          </ul>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div className="stack-sm">
          <span className="section-label">5. Community Conduct &amp; Moderation</span>
          <p className="text-muted" style={{ margin: 0 }}>
            All two wheels are welcome here. Friendly banter is fine; bullying,
            harassment, spam, impersonation, illegal content, and commercial
            shilling are not. Iter Viae reserves the right to remove spam or
            off-policy posts and ban accounts that abuse the community.{' '}
            <strong>
              Bans are lifetime bans&mdash;Jesus forgives, I don&apos;t.
            </strong>
          </p>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div className="stack-sm">
          <span className="section-label">6. No Storage Guarantee (Keep Local Backups)</span>
          <p className="text-muted" style={{ margin: 0 }}>
            Iter Viae is an independent, community-run hobby platform provided
            &ldquo;as-is.&rdquo; While we run regular server backups and do our
            best to keep everything online, we make{' '}
            <strong>no guarantee of permanent hosting, uptime, or data storage</strong>{' '}
            for uploaded <code>.gpx</code> files, private garage trips, POIs,
            photos, or posts. Always keep your own local copies of any routes or
            photos you can&apos;t afford to lose.
          </p>
        </div>
      </section>

      <div className="thread-topbar">
        <Link to="/" className="btn btn-secondary">
          &larr; Back to Home
        </Link>
        <Link to="/privacy" className="btn btn-ghost">
          Read Privacy Policy &rarr;
        </Link>
      </div>
    </div>
  )
}
