import { getCategoryById } from "../constants/forumCategories";
import { useParams } from "react-router-dom";
import { getPosts } from "../services/Forumposts"
import { useEffect } from "react";
import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useNavigate } from "react-router-dom";



export default function ForumTopicSlug() {
    const navigate = useNavigate();
    const { topicSlug } = useParams();
    const label = getCategoryById(topicSlug)?.label;
    const [posts, setPosts] = useState([]);
    const { canCreateThread } = useAuth();


    useEffect(() => {
        getPosts(topicSlug).then((posts) => {
            setPosts(posts);
        });
    }, [topicSlug]);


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
                        {posts.length} {posts.length === 1 ? 'Thread' : 'Threads'}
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
        </div>
    )
}
