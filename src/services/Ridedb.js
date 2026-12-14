import { pb } from '../lib/pb'


//DB Name: rides 
//DB Columns: id(auto), name(text), created(auto), updated(auto), user(relation), body(text), gpx_file(file), stops(json), thumbnail(file), states(multi-select), public(bool)

//Add new trip
export async function createRide(
    name,
    gpxFile,
    stops = [],
    body = '',
    thumbnail = null,
    states = [],
    isPublic = true,
) {
    const formData = new FormData()
    formData.append('name', name.trim())
    formData.append('user', pb.authStore.record?.id)
    formData.append('stops', JSON.stringify(stops))
    formData.append('body', body)
    formData.append('public', String(Boolean(isPublic)))

    states.forEach((st) => {
        formData.append('states', st)
    })

    if (gpxFile) {
        formData.append('gpx_file', gpxFile)
    }
    if (thumbnail) {
        formData.append('thumbnail', thumbnail)
    }

    const record = await pb.collection('rides').create(formData)
    return record
}
