/**
 * Closed-beta access request page (`/beta-request`).
 * Collects a rider's Google email and desired road name and stores them in
 * PocketBase's `request_beta` collection for manual Google Test User approval.
 */
import { useState } from "react"
import { RequestBeta } from "../../services/RequestBeta"


export default function BetaRequest() {
    const [gmail, setGmail] = useState("")
    const [username, setUsername] = useState("")
    const [success, setSuccess] = useState(false)



    function handleSubmit(e) {
        e.preventDefault()
        //Add the gmail, and username to a database
        RequestBeta(gmail, username)
        //Succsess
        setSuccess(true)
    }

    if (success) {
        return (
            <section className="hero-panel auth-panel">
                <div className="auth-inner">
                    <div className="success-icon" aria-hidden="true">
                        <svg
                            width="32"
                            height="32"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polyline points="20 6 9 17 4 12" />
                        </svg>
                    </div>

                    <span className="eyebrow">● Request Logged // Founding 100</span>

                    <h1 className="display-title" style={{ fontSize: '2.5rem', margin: 0 }}>
                        You&apos;re On The List!
                    </h1>

                    <p className="text-muted" style={{ maxWidth: '42ch', margin: 0 }}>
                        Thanks for throwing your helmet in the ring. I&apos;ll get your
                        Google account added to the beta and shoot you a quick email as
                        soon as the gate is open&mdash;strictly site business, zero spam.
                    </p>

                    <span className="badge badge-success">
                        Status // Queued for Approval
                    </span>
                </div>
            </section>
        )
    }


    return (
        <div className="stack beta-shell">
            <section className="hero-panel">
                <div className="hero-content">
                    <span className="eyebrow">● Founding 100 // Closed Beta</span>
                    <h1 className="display-title hero-title">
                        Join The <span className="text-accent">Beta.</span>
                    </h1>
                    <p className="hero-lead" style={{ marginBottom: 0 }}>
                        Open to the first <strong>100 riders</strong>&mdash;not because
                        I&apos;m running a velvet-rope motorcycle club, but because
                        Google caps test apps at 100 users until full verification
                        clears. Drop your info below and I&apos;ll get you added.
                    </p>
                </div>
            </section>

            <section className="card stack">
                <div className="field">
                    <label className="label" htmlFor="gmail">
                        Google Email (Gmail)
                    </label>
                    <input
                        className="input"
                        type="email"
                        id="gmail"
                        placeholder="rider@gmail.com"
                        onChange={(e) => setGmail(e.target.value)}
                    />
                    <span className="field-hint">
                        Use the exact Google account you&apos;ll sign in with.
                    </span>
                </div>

                <div className="field">
                    <label className="label" htmlFor="username">
                        Desired Username / Road Name
                    </label>
                    <input
                        className="input"
                        type="text"
                        id="username"
                        placeholder="e.g. Solo, GravelKing, TwoWheelTim"
                        onChange={(e) => setUsername(e.target.value)}
                    />
                    <span className="field-hint">
                        So you don&apos;t have to show up under your government name.
                    </span>
                </div>

                <div className="composer-actions">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleSubmit}
                    >
                        Request Beta Access
                    </button>
                </div>
            </section>

            <aside className="callout">
                <strong>Zero spam promise:</strong> Every email from Iter Viae is
                strictly for site business (like telling you you&apos;re in)&mdash;never
                ads, never newsletters, never pushing a product.
            </aside>
        </div>
    )
}
