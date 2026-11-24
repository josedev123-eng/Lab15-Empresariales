import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { listMyOrders } from '../services/orderService.js'
import { getErrorMessage } from '../services/api.js'
import { money } from '../constants/money.js'

const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' })

export default function MyOrdersPage() {
  const location = useLocation()
  const createdId = location.state?.createdOrderId
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    listMyOrders()
      .then((data) => active && setOrders(data))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <section className="card" aria-busy="true">
        <div className="skeleton skeleton-title" />
        <p className="state-hint">Cargando tus pedidos…</p>
      </section>
    )
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Mis pedidos</h2>
          <p className="card-sub">{orders.length} pedido(s) · GET /orders/ (solo los del usuario identificado)</p>
        </div>
        <Link to="/" className="btn btn-ghost">Seguir comprando</Link>
      </div>

      {createdId && (
        <div className="success" role="status">
          Pedido #{createdId} registrado. El servidor calculó el total y descontó las existencias.
        </div>
      )}

      {error && (
        <div className="alert" role="alert">
          <strong>No se pudieron cargar los pedidos</strong>
          <p>{error}</p>
        </div>
      )}

      {!error && orders.length === 0 && <p className="empty">Todavía no tienes pedidos.</p>}

      <div className="order-list">
        {orders.map((order) => (
          <article key={order.id} className={order.id === createdId ? 'order order-new' : 'order'}>
            <header className="order-head">
              <div>
                <strong>Pedido #{order.id}</strong>
                <span className="muted"> · {dateFormat.format(new Date(order.created_at))}</span>
              </div>
              <span className={`status status-${order.status}`}>{order.status_display}</span>
            </header>
            <table className="table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th className="right">Cantidad</th>
                  <th className="right">Precio</th>
                  <th className="right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.product.name}</td>
                    <td className="right">{item.quantity}</td>
                    <td className="right">{money.format(Number(item.unit_price))}</td>
                    <td className="right">{money.format(Number(item.subtotal))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="order-total">Total confirmado: <strong>{money.format(Number(order.total))}</strong></p>
          </article>
        ))}
      </div>
    </section>
  )
}
