import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CatalogHero from '../components/CatalogHero.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { listCategories } from '../services/categoryService.js'
import { deleteProduct, listProducts } from '../services/productService.js'
import { getErrorMessage } from '../services/api.js'
import { useAuth } from '../hooks/useAuth.js'

function Skeleton() {
  return (
    <section className="card" aria-busy="true">
      <div className="card-head">
        <div className="skeleton skeleton-title" />
      </div>
      <div className="product-grid">
        {Array.from({ length: 6 }).map((_, index) => (
          <div className="product-card" key={index}>
            <div className="skeleton product-media-skel" />
            <div className="product-body">
              <div className="skeleton skeleton-cell w-40" />
              <div className="skeleton skeleton-cell w-30" style={{ marginTop: 10 }} />
            </div>
          </div>
        ))}
      </div>
      <p className="state-hint">Cargando el catálogo desde la API…</p>
    </section>
  )
}

function ErrorState({ message, onRetry }) {
  return (
    <section className="card state-card">
      <div className="state-icon error-icon">!</div>
      <h2>No se pudo cargar el catálogo</h2>
      <p className="state-message">{message}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Reintentar
      </button>
    </section>
  )
}

export default function CatalogPage() {
  const { isStaff } = useAuth()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [selected, setSelected] = useState(null) // category id, or null = all
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      // The filter categories come from the API, they are not hard-coded.
      const [cats, prods] = await Promise.all([
        listCategories(),
        listProducts({ categoryId: selected }),
      ])
      setCategories(cats)
      setProducts(prods)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [selected])

  useEffect(() => {
    load()
  }, [load])

  async function handleDelete(product) {
    if (!window.confirm(`¿Eliminar "${product.name}" del catálogo?`)) return
    setDeletingId(product.id)
    try {
      await deleteProduct(product.id)
      // Remove it from the list right away, without reloading the page.
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) return <Skeleton />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <>
      <CatalogHero />
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Catálogo de productos</h2>
            <p className="card-sub">{products.length} producto(s) · GET /catalog/products/</p>
          </div>
          {isStaff && <Link to="/productos/nuevo" className="btn btn-primary">Nuevo producto</Link>}
        </div>

        <div className="filters" role="group" aria-label="Filtrar por categoría">
          <button
            type="button"
            className={selected === null ? 'chip chip-active' : 'chip'}
            onClick={() => setSelected(null)}
          >
            Todas
          </button>
          {categories.map((category) => (
            <button
              type="button"
              key={category.id}
              className={selected === category.id ? 'chip chip-active' : 'chip'}
              onClick={() => setSelected(category.id)}
              title={category.description}
            >
              {category.name}
            </button>
          ))}
        </div>

        {products.length === 0 ? (
          <p className="empty">No hay productos en esta categoría.</p>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                deleting={deletingId === product.id}
                onDelete={handleDelete}
                canManage={isStaff}
              />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
