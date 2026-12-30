import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../services/api'
import type { Session } from '../types'

interface AuthValue {
  session: Session | null
  loading: boolean
  refresh: () => Promise<void>
  setSession: (s: Session | null) => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      setSession(await api.getSession())
    } catch {
      setSession(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    return api.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setSession(null)
      else if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') refresh()
    })
  }, [refresh])

  const signOut = useCallback(async () => {
    await api.signOut()
    setSession(null)
  }, [])

  return <AuthContext.Provider value={{ session, loading, refresh, setSession, signOut }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus di dalam AuthProvider')
  return ctx
}

/** Sesi yang pasti ada (dipakai di dalam layout terproteksi). */
// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  const { session } = useAuth()
  if (!session) throw new Error('Tidak ada sesi')
  return session
}
