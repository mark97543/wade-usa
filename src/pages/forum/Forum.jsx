/**
 * Forum category directory (`/forum`).
 * Renders clickable rows from the shared `CATEGORIES` constant and navigates
 * into `/forum/:topicSlug`.
 */
import { useNavigate } from 'react-router-dom'
import { CATEGORIES } from '../../constants/forumCategories';


export default function Forum() {
    const navigate = useNavigate();

    return (
        <div className="stack">
            <section className="hero-panel">
                <div className="forum-hero-inner">
                    <div className="hero-content">
                        <span className="eyebrow">● Community // Iter Viae</span>
                        <h1 className="display-title hero-title">Forum</h1>
                    </div>
                </div>
            </section>

            <section className="forum-board">
                {CATEGORIES.map((cat) => (
                    <div
                        key={cat.id}
                        className="forum-row"
                        onClick={() => navigate(`/forum/${cat.id}`)}
                    >
                        <div className="forum-row-body">
                            <h2 className="forum-row-title">{cat.label}</h2>
                            <p className="forum-row-desc">{cat.description}</p>
                        </div>
                        <span className="forum-row-action" aria-hidden="true">
                            Enter &rarr;
                        </span>
                    </div>
                ))}
            </section>
        </div>
    )
}
