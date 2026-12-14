/**
 * Route guard wrapper using React Router's nested <Outlet /> pattern.
 * Redirects unauthenticated visitors to `/login` while preserving their target
 * URL in `location.state.from` so Login can bounce them back after Google OAuth2.
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
