/**
 * Global authentication context backed by PocketBase's `authStore` and Google OAuth2.
 * Wrap the app in <AuthProvider> (see src/main.jsx) and call `useAuth()` anywhere
 * you need session state, `loginWithGoogle`, or `logout`.
 */
import { createContext, useContext, useEffect, useState } from 'react'
import { pb } from '../lib/pb.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Initialize synchronously from localStorage-backed pb.authStore to avoid a login flash
  const [user, setUser] = useState(() =>
    pb.authStore.isValid ? pb.authStore.record : null,
  )

  useEffect(() => {
    // Keep React state synced whenever login, logout, or authRefresh updates pb.authStore
    const unsubscribe = pb.authStore.onChange((_token, record) => {
      setUser(pb.authStore.isValid ? record : null)
    })

    // Silently refresh valid tokens on mount so updated user fields (e.g. approved/banned/username)
    // pull down from the server; only clear auth on explicit 401/403 rejection.
    if (pb.authStore.isValid) {
      pb.collection('users')
        .authRefresh({ requestKey: null })
        .catch((err) => {
          if (err?.status === 401 || err?.status === 403) {
            pb.authStore.clear()
          }
        })
    }

    return unsubscribe
  }, [])

  /** Opens PocketBase's Google OAuth2 popup flow and returns the signed-in user record. */
  const loginWithGoogle = async () => {
    const authData = await pb
      .collection('users')
      .authWithOAuth2({ provider: 'google' })
    setUser(authData.record)
    return authData.record
  }

  /** Clears the local PocketBase session token and user state. */
  const logout = () => {
    pb.authStore.clear()
    setUser(null)
  }

  const value = {
    user,
    isAuthenticated: Boolean(user),
    loginWithGoogle,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/**
 * Access global auth session helpers (`user`, `isAuthenticated`, `loginWithGoogle`, `logout`).
 * Must be called inside <AuthProvider>.
 */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}
