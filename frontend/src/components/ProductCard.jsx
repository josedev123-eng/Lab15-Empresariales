import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getProductPhoto } from '../constants/stockPhotos.js'
import AddToCartButton from './AddToCartButton.jsx'

const money = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })

export default function ProductCard({ product, deleting, onDelete }) {
  // If the internet photo fails to load, fall back to the image stored by the API.
  const [photo, setPhoto] = useState(getProductPhoto(product))

  return (
    <article className="product-card">
      <div className="product-media">
        {photo ? (
          <img
            src={photo}
            alt={product.name}
            loading="lazy"
            onError={() => photo !== product.image && setPhoto(product.image)}
          />
        ) : (
          <div className="product-noimg">Sin imagen</div>
        )}
        <span className="badge" title={product.category.description}>
          {product.category.name}
        </span>
      </div>
      <div className="product-body">
        <h3><Link to={`/productos/${product.id}`} className="product-link">{product.name}</Link></h3>
        <p className="product-desc">{product.description || 'Sin descripción.'}</p>
        <div className="product-meta">
          <strong className="price">{money.format(Number(product.price))}</strong>
          <span className={product.stock > 0 ? 'stock' : 'stock stock-out'}>
            {product.stock > 0 ? `${product.stock} en stock` : 'Agotado'}
          </span>
        </div>
        <AddToCartButton product={product} className="btn btn-primary btn-block" />
        <div className="product-actions">
          <Link to={`/productos/${product.id}/editar`} className="btn btn-ghost">Editar</Link>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onDelete(product)}
            disabled={deleting}
          >
            {deleting ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </div>
    </article>
  )
}
