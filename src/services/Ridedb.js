import { pb } from '../lib/pb'


//DB Name: rides 
//DB Columns: id(auto genrated), name (plain text), created (auto), updated (auto), user (Relation to user table)

//Add new trip
export async function createRide(name, gpxFile, stops = [], body) {
    const formData = new FormData()
    formData.append('name', name.trim())
    formData.append('user', pb.authStore.record?.id)
    formData.append('stops', JSON.stringify(stops)) // JSON fields get stringified in FormData
    formData.append('body', body)
    if (gpxFile) {
        formData.append('gpx_file', gpxFile)
    }

    const record = await pb.collection('rides').create(formData)
    return record
}