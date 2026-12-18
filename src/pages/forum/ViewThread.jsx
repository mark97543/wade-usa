/**
 * Individual forum thread detail page (`/forum/:topicSlug/:threadId`).
 * Fetches the parent thread plus paginated replies (20 per page) with expanded
 * `auther` user records via `getThreadAndPosts()`.
 */
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { getThreadAndPosts } from "../../services/Forumposts";
import { useParams } from "react-router-dom";
import { getCategoryById } from "../../constants/forumCategories";
import MarkdownBody from "../../components/MarkdownBody.jsx";

export default function ViewThread() {
    const { threadId } = useParams();
    const [thread, setThread] = useState(null);
    const [posts, setPosts] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const { canCreateThread } = useAuth();
    const navigate = useNavigate();
    const category = thread ? getCategoryById(thread.category) : null;

    // Reset reply pagination to page 1 when navigating to a different thread
    useEffect(() => {
        setPage(1);
    }, [threadId]);

    // Load parent thread + current page of replies (both with `expand: 'auther'`)
    useEffect(() => {
        async function loadThread() {
            const result = await getThreadAndPosts(threadId, page, 20);
            setThread(result.thread);
            setPosts(result.posts ?? []);
            setTotalPages(result.totalPages ?? 1);
            setTotalItems(result.totalItems ?? 0);
        }
        loadThread();
    }, [threadId, page]);

    if (!thread) {
        return (
            <div className="thread-shell">
                <div className="card thread-loading">
                    <span className="pulse-dot" aria-hidden="true" />
                    <span>Loading thread...</span>
                </div>
            </div>
        )
    }


    return (
        <div className="stack thread-shell">
            <div className="thread-topbar">
                <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => navigate(-1)}
                >
                    &larr; Return to Categories
                </button>
                <div className="row">
                    {category?.label && (
                        <span className="badge badge-accent">{category.label}</span>
                    )}
                    <span className="badge badge-muted">
                        {totalItems} {totalItems === 1 ? 'Reply' : 'Replies'}
                    </span>
                </div>
            </div>

            <article className="hero-panel">
                <div className="thread-op-inner">
                    <span className="eyebrow">
                        ● {category?.label || 'Forum'} // Thread
                    </span>
                    <h1 className="thread-title">{thread.title}</h1>
                    <div className="thread-meta">
                        <span className="thread-author">
                            {thread.expand?.auther?.username || 'Unknown'}
                        </span>
                        <span className="badge badge-accent">OP</span>
                        {thread.created && (
                            <>
                                <span>&bull;</span>
                                <span>
                                    {new Date(thread.created).toLocaleString(undefined, {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                        hour: 'numeric',
                                        minute: '2-digit',
                                    })}
                                </span>
                            </>
                        )}
                    </div>
                    <div className="thread-body">
                        <MarkdownBody>{thread.body}</MarkdownBody>
                    </div>
                </div>
            </article>

            <section className="stack-sm">
                <div className="replies-header">
                    <h2 className="section-title" style={{ margin: 0 }}>
                        Replies ({totalItems})
                    </h2>
                </div>

                {posts.length === 0 ? (
                    <aside className="callout">
                        No replies yet&mdash;be the first rider to chime in.
                    </aside>
                ) : (
                    <div className="replies-list">
                        {posts.map((post) => (
                            <article key={post.id} className="reply-card">
                                <div className="reply-header">
                                    <h3 className="reply-author">
                                        {post.expand?.auther?.username || 'Unknown'}
                                    </h3>
                                    <time className="reply-time">
                                        {new Date(post.created).toLocaleString(undefined, {
                                            month: 'short',
                                            day: 'numeric',
                                            year: 'numeric',
                                            hour: 'numeric',
                                            minute: '2-digit',
                                        })}
                                    </time>
                                </div>
                                <div className="reply-body">
                                    <MarkdownBody>{post.body}</MarkdownBody>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {totalPages > 1 && (
                    <nav className="pagination" aria-label="Reply pagination">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={page <= 1}
                            onClick={() => setPage((p) => p - 1)}
                        >
                            &larr; Previous
                        </button>
                        <span className="pagination-info">
                            Page <span className="pagination-current">{page}</span> of{' '}
                            {totalPages}
                        </span>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={page >= totalPages}
                            onClick={() => setPage((p) => p + 1)}
                        >
                            Next &rarr;
                        </button>
                    </nav>
                )}
            </section>

            <div className="thread-footer-actions">
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate(-1)}
                >
                    &larr; Return to Categories
                </button>
                {canCreateThread && (
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate(`/reply-thread/${thread.topic}/${thread.id}`)}
                    >
                        Post Reply
                    </button>
                )}
            </div>
        </div>
    )
}
