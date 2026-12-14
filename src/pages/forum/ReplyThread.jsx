/**
 * Thread reply composer (`/reply-thread/:topicSlug/:threadId`).
 * Loads the parent thread for context, submits a new `forum_replies` record
 * via `postReply()`, and returns to the previous thread view.
 */
import { useParams } from "react-router-dom";
import { getThreadAndPosts } from "../../services/Forumposts";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { postReply } from "../../services/Forumposts";

export default function ReplyThread() {
    const { topicSlug, threadId } = useParams();
    const [thread, setThread] = useState(null);
    const navigate = useNavigate();
    const [data, setData] = useState({
        body: '',
        thread: threadId
    })
    const [disabled, setDisabled] = useState(false);


    useEffect(() => {
        async function loadThread() {
            const data = await getThreadAndPosts(threadId);
            setThread(data.thread);
        }
        loadThread();
    }, [threadId]);

    async function handleSubmit() {
        setDisabled(true);
        const result = await postReply(data);
        navigate(-1)
        setDisabled(false)
    }

    return (
        <div className="stack composer-shell">
            <section className="hero-panel">
                <div className="forum-hero-inner">
                    <div className="hero-content">
                        <span className="eyebrow">● Reply // Forum Thread</span>
                        <h1 className="display-title hero-title">
                            Reply to <span className="text-accent">{thread?.title}</span>
                        </h1>
                    </div>
                </div>
            </section>

            {thread?.body && (
                <aside className="callout">
                    <strong>Original post:</strong> {thread.body}
                </aside>
            )}

            <section className="card stack">
                <div className="field">
                    <div className="field-header">
                        <label className="label" htmlFor="reply-body">Response</label>
                        <span className="field-counter">
                            {data.body.length} / 5000
                        </span>
                    </div>
                    <textarea
                        className="input textarea"
                        name="reply-body"
                        id="reply-body"
                        minLength={3}
                        maxLength={5000}
                        placeholder="Write your reply..."
                        value={data.body}
                        onChange={(e) => setData({ ...data, body: e.target.value })}
                    ></textarea>
                </div>

                <div className="composer-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate(-1)}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={disabled}
                        onClick={handleSubmit}
                    >
                        Post Reply
                    </button>
                </div>
            </section>
        </div>
    )
}
