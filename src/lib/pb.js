/**
 * Shared PocketBase SDK singleton.
 * Always import `pb` from this file instead of instantiating `new PocketBase()`
 * so every service and component shares the same authStore session token.
 */
import PocketBase from 'pocketbase'

/** Base API URL (overridable via VITE_PB_URL in .env.local for local PocketBase dev). */
export const PB_URL =
  import.meta.env.VITE_PB_URL || 'https://api.wade-usa.com'

export const pb = new PocketBase(PB_URL)

// Disabled globally so React StrictMode's double-mount in dev does not abort
// concurrent identical GET requests with ClientResponseError 0 (isAbort).
pb.autoCancellation(false)
