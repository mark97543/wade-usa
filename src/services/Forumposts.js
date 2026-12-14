// Functions for the Forum section of site
import { pb } from '../lib/pb'

// Get the Posts from the collection
export async function getPosts(forum_category) {
    try {
        const records = await pb.collection('forum_threads').getFullList({
            sort: '-pinned,-created',
            filter: forum_category
                ? pb.filter('category = {:category}', { category: forum_category })
                : '',
        });
        return records;
    } catch (error) {
        console.error('Error fetching posts:', error);
        return [];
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

//Pull Thread and associated posts
export async function getThreadAndPosts(threadId) {
    try {
        const [thread, posts] = await Promise.all([
            pb.collection('forum_threads').getOne(threadId, { expand: 'auther' }),
            pb.collection('forum_replies').getFullList({
                filter: pb.filter('thread = {:threadId}', { threadId }),
                sort: 'created',
                expand: 'auther',
            }),
        ]);
        return { thread, posts };
    } catch (error) {
        console.error('Error fetching thread:', error);
        return { thread: null, posts: [] };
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