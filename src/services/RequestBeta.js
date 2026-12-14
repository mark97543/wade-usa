/**
 * PocketBase service for Founding 100 closed-beta access requests (`request_beta`).
 * Schema & privacy rules: see src/collections/request_beta.md.
 * (Create is public; List/View/Update/Delete stay locked to Superusers only.)
 */
import { pb } from '../lib/pb'

/**
 * Submit a new beta access request with the rider's Google email and desired username.
 *
 * @param {string} gmail - Rider's Google account email to add to OAuth Test Users
 * @param {string} username - Requested road name / handle
 * @returns {Promise<object | null>} Created request record, or null on failure
 */
export async function RequestBeta(gmail, username) {
    try {
        const record = await pb.collection('request_beta').create({
            email: gmail,
            username: username,
            status: 'pending',
        })
        return record
    } catch (error) {
        console.error(error)
        return null
    }
}
