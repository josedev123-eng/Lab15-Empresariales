import { Link } from 'react-router-dom'

const money = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })

export default function ProductCard({ product, deleting, onDelete }) {
  return (
    <article className="product-card">
      <div className="product-media">
        {product.image ? (
          <img src={product.image} alt={product.name} loading="lazy" />
        ) : (
          <div className="product-noimg">Sin imagen</div>
        )}
        <span className="badge" title={product.category.description}>
          {product.category.name}
        </span>
      </div>
      <div className="product-body">
        <h3>{product.name}</h3>
        <p className="product-desc">{product.description || 'Sin descripción.'}</p>
        <div className="product-meta">
          <strong className="price">{money.format(Number(product.price))}</strong>
          <span className={product.stock > 0 ? 'stock' : 'stock stock-out'}>
            {product.stock > 0 ? `${product.stock} en stock` : 'Agotado'}
          </span>
        </div>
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
