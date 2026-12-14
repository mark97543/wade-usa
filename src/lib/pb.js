import PocketBase from 'pocketbase'

export const PB_URL =
  import.meta.env.VITE_PB_URL || 'https://api.wade-usa.com'

export const pb = new PocketBase(PB_URL)

pb.autoCancellation(false)