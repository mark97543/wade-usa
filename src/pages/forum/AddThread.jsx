/**
 * New forum thread composer (`/add-thread/:topicSlug`).
 * Pre-fills the category from `:topicSlug`, disables submit while saving,
 * and returns to `/forum/:topicSlug` after `createThread()` finishes.
 */
import { useParams } from "react-router-dom"
import { getCategoryById } from "../../constants/forumCategories";
import { useState } from "react";
import { createThread } from "../../services/Forumposts";
import { useNavigate } from 'react-router-dom'


export default function AddThread() {
    const navigate = useNavigate();
    const { topicSlug } = useParams();
    const label = getCategoryById(topicSlug)?.label;
    const [disable, setDisable] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        body: '',
        category: topicSlug
    })

    const handleSubmit = async (e) => {
        setDisable(true);
        e.preventDefault();
        const result = await createThread(formData.category, formData.title, formData.body);
        navigate(`/forum/${topicSlug}`);
    }

    return (
        <div className="stack composer-shell">
            <section className="hero-panel">
                <div className="forum-hero-inner">
                    <div className="hero-content">
                        <span className="eyebrow">● New Thread // Forum</span>
                        <h1 className="display-title hero-title">
                            Add Thread to <span className="text-accent">{label}</span>
                        </h1>
                    </div>
                    {label && <span className="badge badge-accent">{label}</span>}
                </div>
            </section>

            <section className="card stack">
                <div className="field">
                    <div className="field-header">
                        <label className="label" htmlFor="title">Title</label>
                        <span className="field-counter">
                            {formData.title.length} / 150
                        </span>
                    </div>
                    <input
                        className="input"
                        maxLength={150}
                        minLength={3}
                        type="text"
                        id="title"
                        placeholder="Give your thread a clear title..."
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    />
                </div>

                <div className="field">
                    <div className="field-header">
                        <label className="label" htmlFor="body">Body</label>
                        <span className="field-counter">
                            {formData.body.length} / 10000
                        </span>
                    </div>
                    <textarea
                        className="input textarea"
                        id="body"
                        minLength={3}
                        maxLength={10000}
                        placeholder="Share your route notes, gear thoughts, or question..."
                        value={formData.body}
                        onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                    />
                </div>

                <div className="composer-actions">
                    <button
                        className="btn btn-primary"
                        onClick={handleSubmit}
                        disabled={disable}
                    >
                        Save
                    </button>
                </div>
            </section>
        </div>
    )
}
