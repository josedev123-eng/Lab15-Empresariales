import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

/** Header area: the name of who is logged in and the option to leave. */
export default function UserMenu() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()

  if (!isAuthenticated) {
    return <Link to="/ingresar" className="nav-login">Ingresar</Link>
  }

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="user-menu">
      <span className="user-avatar" aria-hidden="true">{user.full_name.charAt(0).toUpperCase()}</span>
      <span className="user-name">{user.full_name}</span>
      <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>Salir</button>
    </div>
  )
}
