import { createContext, useContext, useEffect, useState } from 'react'
import { pb } from '../lib/pb.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    pb.authStore.isValid ? pb.authStore.record : null,
  )

  useEffect(() => {
    const unsubscribe = pb.authStore.onChange((_token, record) => {
      setUser(pb.authStore.isValid ? record : null)
    })

    // Refresh existing session silently on load; clear only if rejected by server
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

  const loginWithGoogle = async () => {
    const authData = await pb
      .collection('users')
      .authWithOAuth2({ provider: 'google' })
    setUser(authData.record)
    return authData.record
  }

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

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}
