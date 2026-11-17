import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { listCategories } from '../services/categoryService.js'
import { createProduct, getProduct, updateProduct } from '../services/productService.js'
import { getErrorMessage } from '../services/api.js'

const EMPTY = { name: '', description: '', price: '', stock: '0', category_id: '' }

/** Sirve para dar de alta (/productos/nuevo) y para editar (/productos/:id/editar). */
export default function ProductForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState(EMPTY)
  const [image, setImage] = useState(null)
  const [currentImage, setCurrentImage] = useState('')
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Categorías (y el producto, si se edita) se cargan con los servicios.
  useEffect(() => {
    let active = true
    async function load() {
      try {
        const cats = await listCategories()
        const product = editing ? await getProduct(id) : null
        if (!active) return
        setCategories(cats)
        if (product) {
          setForm({
            name: product.name,
            description: product.description,
            price: product.price,
            stock: String(product.stock),
            category_id: String(product.category.id),
          })
          setCurrentImage(product.image || '')
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id, editing])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    const body = new FormData()
    Object.entries(form).forEach(([key, value]) => body.append(key, value))
    if (image) body.append('image', image)
    try {
      if (editing) await updateProduct(id, body)
      else await createProduct(body)
      navigate('/') // vuelve al catálogo, que se vuelve a cargar con el cambio
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <section className="card form-card" aria-busy="true">
        <div className="skeleton skeleton-title" />
        <p className="state-hint">Cargando el formulario…</p>
      </section>
    )
  }

  return (
    <section className="card form-card">
      <div className="card-head">
        <div>
          <h2>{editing ? 'Editar producto' : 'Nuevo producto'}</h2>
          <p className="card-sub">
            {editing ? `PATCH /catalog/products/${id}/` : 'POST /catalog/products/'}
          </p>
        </div>
        <Link to="/" className="btn btn-ghost">Volver al catálogo</Link>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>Nombre</span>
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Ej. Audífonos Bluetooth"
          />
        </label>

        <label className="field">
          <span>Descripción</span>
          <textarea
            name="description"
            rows="3"
            value={form.description}
            onChange={handleChange}
            placeholder="Descripción del producto"
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span>Precio (S/)</span>
            <input
              type="number"
              name="price"
              min="0"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              placeholder="0.00"
            />
          </label>
          <label className="field">
            <span>Existencias</span>
            <input
              type="number"
              name="stock"
              min="0"
              step="1"
              value={form.stock}
              onChange={handleChange}
            />
          </label>
        </div>

        <label className="field">
          <span>Categoría</span>
          <select name="category_id" value={form.category_id} onChange={handleChange}>
            <option value="">Selecciona una categoría…</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Imagen {editing && '(opcional: si no eliges otra se conserva la actual)'}</span>
          <input
            type="file"
            accept="image/*"
            onChange={(event) => setImage(event.target.files[0] ?? null)}
          />
          {editing && currentImage && !image && (
            <img className="form-thumb" src={currentImage} alt="Imagen actual" />
          )}
        </label>

        {error && (
          <div className="alert" role="alert">
            <strong>La API rechazó el envío</strong>
            <p>{error}</p>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Guardando…' : editing ? 'Guardar cambios' : 'Guardar producto'}
          </button>
        </div>
      </form>
    </section>
  )
}
