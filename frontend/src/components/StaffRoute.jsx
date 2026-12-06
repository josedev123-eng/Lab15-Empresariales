import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

/**
 * Screens for shop staff (is_staff): create and edit products or exams.
 * Hiding them is only for the user's convenience; the API answers 403 to
 * any customer that calls those endpoints directly (IsStaffOrReadOnly).
 */
export default function StaffRoute() {
  const { isAuthenticated, isStaff } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to="/ingresar" replace state={{ from: location.pathname }} />
  }
  if (!isStaff) {
    return (
      <section className="card">
        <h2>Solo para el personal de la tienda</h2>
        <p className="card-sub">Tu cuenta puede comprar, pero no modificar el catálogo.</p>
        <Link to="/" className="btn btn-primary">Volver al catálogo</Link>
      </section>
    )
  }
  return <Outlet />
}
