import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../auth/SessionProvider.jsx'

// Top bar. Signed-in creators get navigation, their name and "Log out".
export default function Header() {
  const { user, signOut } = useSession()
  const navigate = useNavigate()

  function handleLogout() {
    signOut()
    navigate('/login')
  }

  return (
    <header className="header">
      <Link to={user ? '/dashboard' : '/login'} className="brand">Mini Gumroad</Link>
      {user && (
        <nav className="nav">
          <Link to="/dashboard">Products</Link>
          <Link to="/sales" data-testid="nav-sales">Sales</Link>
          <span className="muted" data-testid="user-name">{user.name}</span>
          <button type="button" data-testid="logout-button" onClick={handleLogout}>
            Log out
          </button>
        </nav>
      )}
    </header>
  )
}
