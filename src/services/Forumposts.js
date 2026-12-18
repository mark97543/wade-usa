/**
 * PocketBase data service for the Forum (`forum_threads` and `forum_replies`).
 *
 * Schema references:
 *  - src/collections/forum_thread.md
 *  - src/collections/forum_replies.md
 *
 * NOTE: The user relation column on both forum collections is spelled `auther`
 * in PocketBase. All `expand` and create payloads must match that exact key.
 */
import { pb } from '../lib/pb'

/**
 * Fetch a paginated list of forum threads, optionally filtered by category slug.
 * Pinned threads sort first, followed by newest created.
 *
 * @param {string} [forum_category] - Category slug (e.g. 'campfire'), or empty for all
 * @param {number} [page=1] - 1-based page number
 * @param {number} [perPage=10] - Threads per page
 * @returns {Promise<{ items: Array, page: number, totalPages: number, totalItems: number }>}
 */
export async function getPosts(forum_category, page = 1, perPage = 10) {
    try {
        const result = await pb.collection('forum_threads').getList(page, perPage, {
            sort: '-pinned,-created',
            filter: forum_category
                ? pb.filter('category = {:category}', { category: forum_category })
                : '',
        });
        return result;
    } catch (error) {
        console.error('Error fetching posts:', error);
        return { items: [], page: 1, totalPages: 1, totalItems: 0 };
    }
}

/**
 * Create a new top-level forum thread authored by the currently signed-in rider.
 * Requires an approved, non-banned user with a non-empty `username` per PocketBase rules.
 *
 * @param {string} category - Category slug matching `forum_threads.category`
 * @param {string} title - Thread headline (3–150 chars)
 * @param {string} body - Main thread body (up to 10,000 chars)
 * @returns {Promise<object | Array>} Created thread record (or [] on error)
 */
export async function createThread(category, title, body) {
    try {
        const record = await pb.collection('forum_threads').create({
            category,
            title,
            body,
            auther: pb.authStore.record?.id
        });
        return record;
    } catch (error) {
        console.error('Error creating thread:', error);
        return [];
    }
}

/**
 * Fetch a single thread and one page of its replies in parallel, expanding `auther`
 * on both so the UI can display rider usernames without extra queries.
 *
 * @param {string} threadId - PocketBase record ID of the parent thread
 * @param {number} [page=1] - 1-based reply page number
 * @param {number} [perPage=20] - Replies per page
 * @returns {Promise<{ thread: object | null, posts: Array, page: number, totalPages: number, totalItems: number }>}
 */
export async function getThreadAndPosts(threadId, page = 1, perPage = 20) {
    try {
        const [thread, replies] = await Promise.all([
            pb.collection('forum_threads').getOne(threadId, { expand: 'auther' }),
            pb.collection('forum_replies').getList(page, perPage, {
                filter: pb.filter('thread = {:threadId}', { threadId }),
                sort: 'created',
                expand: 'auther',
            }),
        ]);
        return {
            thread,
            posts: replies.items,
            page: replies.page,
            totalPages: replies.totalPages,
            totalItems: replies.totalItems,
        };
    } catch (error) {
        console.error('Error fetching thread:', error);
        return { thread: null, posts: [], page: 1, totalPages: 1, totalItems: 0 };
    }
}

/**
 * Post a new reply to an unlocked forum thread.
 *
 * @param {{ body: string, thread: string }} payload - Reply text and parent thread ID
 * @returns {Promise<object | Array>} Created reply record (or [] on error)
 */
export async function postReply({ body, thread }) {
    try {
        const record = await pb.collection('forum_replies').create({
            body,
            auther: pb.authStore.record?.id,
            thread
        });
        return record;
    } catch (error) {
        console.error('Error creating thread:', error);
        return [];
    }
}

/**
 * Fetch a member's forum contribution summary (total counts + recent threads/replies)
 * for display on MemberHome.
 *
 * @param {string} userId - PocketBase `users` record ID
 * @returns {Promise<{ threadCount: number, replyCount: number, recentThreads: Array, recentReplies: Array }>}
 */
export async function getUserForumActivity(userId) {
    if (!userId) {
        return { threadCount: 0, replyCount: 0, recentThreads: [], recentReplies: [] };
    }
    try {
        const [threadsRes, repliesRes] = await Promise.all([
            pb.collection('forum_threads').getList(1, 5, {
                filter: pb.filter('auther = {:uid}', { uid: userId }),
                sort: '-created',
            }),
            pb.collection('forum_replies').getList(1, 5, {
                filter: pb.filter('auther = {:uid}', { uid: userId }),
                sort: '-created',
                expand: 'thread',
            }),
        ]);
        return {
            threadCount: threadsRes.totalItems,
            replyCount: repliesRes.totalItems,
            recentThreads: threadsRes.items,
            recentReplies: repliesRes.items,
        };
    } catch (error) {
        console.error('Error fetching user forum activity:', error);
        return { threadCount: 0, replyCount: 0, recentThreads: [], recentReplies: [] };
    }
}
