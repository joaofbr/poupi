import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { FullScreenLoader } from '@/components/ui/FullScreenLoader'
import { returnPathFrom } from './returnPath'

export function PublicOnlyRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'initializing') return <FullScreenLoader />
  if (status === 'authenticated') return <Navigate to={returnPathFrom(location.state)} replace />
  return <Outlet />
}
