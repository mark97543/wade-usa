/**
 * Category thread listing (`/forum/:topicSlug`).
 * Loads paginated threads (10 per page, pinned first) for the active category slug
 * via `getPosts()` and gates the "Create Post" button behind `useAuth().canCreateThread`.
 */
import { getCategoryById } from "../../constants/forumCategories";
import { useParams } from "react-router-dom";
import { getPosts } from "../../services/Forumposts"
import { useEffect } from "react";
import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useNavigate } from "react-router-dom";



export default function ForumTopicSlug() {
    const navigate = useNavigate();
    const { topicSlug } = useParams();
    const label = getCategoryById(topicSlug)?.label;
    const [posts, setPosts] = useState([]);
    const { canCreateThread } = useAuth();
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);


    // Reset back to page 1 whenever the user switches to a different category slug
    useEffect(() => {
        setPage(1);
    }, [topicSlug]);

    // Fetch the current page of threads whenever the category or page number changes
    useEffect(() => {
        getPosts(topicSlug, page, 10).then((result) => {
            setPosts(result.items);
            setTotalPages(result.totalPages);
            setTotalItems(result.totalItems);
        });
    }, [topicSlug, page]);


    return (
        <div className="stack">
            <div className="thread-topbar">
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => { navigate("/forum") }}
                >
                    &larr; Back to Topics
                </button>
                <div className="row">
                    <span className="badge badge-muted">
                        {totalItems} {totalItems === 1 ? 'Thread' : 'Threads'}
                    </span>
                    {canCreateThread && (
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => {
                                window.location.href = `/add-thread/${topicSlug}`;
                            }}
                        >
                            Create Post
                        </button>
                    )}
                </div>
            </div>

            <section className="hero-panel">
                <div className="forum-hero-inner">
                    <div className="hero-content">
                        <span className="eyebrow">● Forum Topic // Iter Viae</span>
                        <h1 className="display-title hero-title">
                            <span className="text-accent">{label}</span>
                        </h1>
                    </div>
                </div>
            </section>

            {posts.length === 0 ? (
                <aside className="callout">
                    No threads here yet&mdash;start the first conversation in{' '}
                    <strong>{label}</strong>.
                </aside>
            ) : (
                <section className="forum-board" aria-label={`${label} threads`}>
                    {posts.map((post) => (
                        <article
                            key={post.id}
                            className="forum-row"
                            onClick={() => {
                                window.location.href = `/forum/${topicSlug}/${post.id}`;
                            }}
                        >
                            <div className="forum-row-body">
                                <div className="topic-thread-heading">
                                    {post.pinned && (
                                        <span className="badge badge-accent">Pinned</span>
                                    )}
                                    {post.locked && (
                                        <span className="badge badge-muted">Locked</span>
                                    )}
                                    <h2 className="forum-row-title">{post.title}</h2>
                                </div>
                                {post.content && (
                                    <p className="topic-thread-excerpt">{post.content}</p>
                                )}
                                {post.created && (
                                    <div className="topic-thread-meta">
                                        <span>
                                            {new Date(post.created).toLocaleString(undefined, {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric',
                                                hour: 'numeric',
                                                minute: '2-digit',
                                            })}
                                        </span>
                                    </div>
                                )}
                            </div>
                            <span className="forum-row-action" aria-hidden="true">
                                Read &rarr;
                            </span>
                        </article>
                    ))}
                </section>
            )}

            {totalPages > 1 && (
                <nav className="pagination" aria-label="Thread pagination">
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
        </div>
    )
}
