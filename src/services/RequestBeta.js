
import { pb } from '../lib/pb'

//Send Request to the db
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