import { Navigate } from 'react-router-dom'
import { useSession } from './SessionProvider.jsx'

// Shows the page only to signed-in creators. Everyone else goes to /login.
export default function ProtectedRoute({ children }) {
  const { user, loading } = useSession()
  if (loading) return <p className="muted">Loading...</p>
  if (!user) return <Navigate to="/login" replace />
  return children
}
