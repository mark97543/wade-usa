// Functions for the Forum section of site
import { pb } from '../lib/pb'

// Get the Posts from the collection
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

// Creat a new Thread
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

//Pull Thread and associated posts (paginated replies)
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

//Post a Reply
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