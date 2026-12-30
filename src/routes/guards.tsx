import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Spinner } from '../components/common/ui'
import type { Role } from '../types'

export const homeFor = (role: Role) => (role === 'admin' ? '/admin' : '/staff')

/** Pembatasan di frontend hanya untuk UX — keamanan sebenarnya ada di RLS/RPC backend. */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (session.role !== role) return <Navigate to={homeFor(session.role)} replace />
  return <>{children}</>
}

export function PublicOnly({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <Spinner />
  if (session) return <Navigate to={homeFor(session.role)} replace />
  return <>{children}</>
}
