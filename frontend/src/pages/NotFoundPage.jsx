import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="card state-card">
      <div className="state-icon error-icon">?</div>
      <h2>Página no encontrada</h2>
      <p className="state-message">La dirección no corresponde a ninguna pantalla de la tienda.</p>
      <Link to="/" className="btn btn-primary">Ir al catálogo</Link>
    </section>
  )
}
