import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../hooks/useCart.js'
import { useAuth } from '../hooks/useAuth.js'
import { createOrder } from '../services/orderService.js'
import { getErrorMessage } from '../services/api.js'
import { getProductPhoto } from '../constants/stockPhotos.js'
import { money } from '../constants/money.js'

/** Error text for a rejected order (e.g. the last unit was already sold). */
function getOrderError(err) {
  const items = err.response?.data?.items
  if (Array.isArray(items)) return items.map((item) => (typeof item === 'string' ? item : JSON.stringify(item))).join(' ')
  return getErrorMessage(err)
}

export default function CartPage() {
  const { lines, count, total, setQuantity, removeItem, clear } = useCart()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleConfirm() {
    if (!isAuthenticated) {
      navigate('/ingresar', { state: { from: '/carrito' } })
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const order = await createOrder(lines)
      clear()
      navigate('/mis-pedidos', { state: { createdOrderId: order.id } })
    } catch (err) {
      // The cart is kept so the user can fix the quantity and try again.
      setError(getOrderError(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (lines.length === 0) {
    return (
      <section className="card state-card">
        <div className="state-icon cart-icon">0</div>
        <h2>Tu carrito está vacío</h2>
        <p className="state-message">Agrega productos desde el catálogo; el carrito se guarda aunque recargues la página.</p>
        <Link to="/" className="btn btn-primary">Ir al catálogo</Link>
      </section>
    )
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Carrito</h2>
          <p className="card-sub">{count} artículo(s) · guardado en este navegador</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={clear}>Vaciar carrito</button>
      </div>

      <div className="cart-lines">
        {lines.map((line) => {
          const photo = getProductPhoto({ name: line.name, image: line.image })
          return (
            <article key={line.productId} className="cart-line">
              <div className="cart-thumb">
                {photo ? <img src={photo} alt={line.name} /> : <span>Sin imagen</span>}
              </div>
              <div className="cart-info">
                <Link to={`/productos/${line.productId}`} className="product-link"><strong>{line.name}</strong></Link>
                <span className="muted">{money.format(line.price)} c/u · {line.stock} disponibles</span>
              </div>
              <label className="cart-qty">
                <span>Cantidad</span>
                <input
                  type="number"
                  min="1"
                  max={line.stock}
                  value={line.quantity}
                  onChange={(event) => setQuantity(line.productId, Number(event.target.value) || 1)}
                />
              </label>
              <strong className="cart-subtotal">{money.format(line.price * line.quantity)}</strong>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => removeItem(line.productId)}>
                Quitar
              </button>
            </article>
          )
        })}
      </div>

      <div className="cart-summary">
        <div>
          <p className="cart-total">Total estimado: <strong>{money.format(total)}</strong></p>
          <p className="cart-note">
            Este total es provisional: al confirmar, el servidor toma los precios vigentes,
            calcula el total definitivo y verifica que haya existencias.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={handleConfirm} disabled={submitting}>
          {submitting ? 'Enviando pedido…' : isAuthenticated ? 'Confirmar pedido' : 'Ingresar para confirmar'}
        </button>
      </div>

      {error && (
        <div className="alert" role="alert">
          <strong>La API rechazó el pedido</strong>
          <p>{error}</p>
        </div>
      )}
    </section>
  )
}
