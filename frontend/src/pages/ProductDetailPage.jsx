import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getProduct } from '../services/productService.js'
import { getErrorMessage } from '../services/api.js'
import { getProductPhoto } from '../constants/stockPhotos.js'
import { money } from '../constants/money.js'
import AddToCartButton from '../components/AddToCartButton.jsx'
import { useCart } from '../hooks/useCart.js'

export default function ProductDetailPage() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState('')
  const { quantityOf } = useCart()

  useEffect(() => {
    let active = true
    setProduct(null)
    setError('')
    getProduct(id)
      .then((data) => active && setProduct(data))
      .catch((err) => active && setError(getErrorMessage(err)))
    return () => {
      active = false
    }
  }, [id])

  if (error) {
    return (
      <section className="card state-card">
        <div className="state-icon error-icon">!</div>
        <h2>No se encontró el producto</h2>
        <p className="state-message">{error}</p>
        <Link to="/" className="btn btn-primary">Volver al catálogo</Link>
      </section>
    )
  }

  if (!product) {
    return (
      <section className="card" aria-busy="true">
        <div className="skeleton skeleton-title" />
        <p className="state-hint">Cargando el producto…</p>
      </section>
    )
  }

  const photo = getProductPhoto(product)

  return (
    <section className="card detail">
      <div className="detail-media">
        {photo ? <img src={photo} alt={product.name} /> : <div className="product-noimg">Sin imagen</div>}
      </div>
      <div className="detail-body">
        <Link to="/" className="back-link">← Catálogo</Link>
        <span className="badge badge-static" title={product.category.description}>{product.category.name}</span>
        <h2>{product.name}</h2>
        <p className="product-desc">{product.description || 'Sin descripción.'}</p>
        <p className="detail-price">{money.format(Number(product.price))}</p>
        <p className={product.stock > 0 ? 'stock' : 'stock stock-out'}>
          {product.stock > 0 ? `${product.stock} unidades disponibles` : 'Agotado'}
        </p>
        <div className="detail-actions">
          <AddToCartButton product={product} />
          {quantityOf(product.id) > 0 && (
            <Link to="/carrito" className="btn btn-ghost">Ver carrito ({quantityOf(product.id)})</Link>
          )}
        </div>
      </div>
    </section>
  )
}
