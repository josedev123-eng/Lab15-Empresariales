import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { getLoginError } from '../services/authService.js'
import { getErrorMessage } from '../services/api.js'

export default function LoginPage() {
  const { login, isAuthenticated, expired } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from ?? '/'

  const [form, setForm] = useState({ username: '', password: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (isAuthenticated) return <Navigate to={from} replace />

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await login(form.username.trim(), form.password)
      navigate(from, { replace: true }) // back to the screen that asked for the login
    } catch (err) {
      setError(getLoginError(err) ?? getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="card form-card login-card">
      <div className="card-head">
        <div>
          <h2>Ingresar</h2>
          <p className="card-sub">POST /auth/token/ · JWT (access + refresh)</p>
        </div>
      </div>

      {expired && (
        <p className="notice">Tu sesión venció. Vuelve a ingresar para continuar.</p>
      )}
      {!expired && location.state?.from && (
        <p className="notice">Ingresa para continuar con {location.state.from}.</p>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>Usuario</span>
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={form.username}
            onChange={handleChange}
            placeholder="Tu usuario"
          />
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={form.password}
            onChange={handleChange}
            placeholder="Tu contraseña"
          />
        </label>

        {error && (
          <div className="alert" role="alert">
            <strong>No se pudo ingresar</strong>
            <p>{error}</p>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Ingresando…' : 'Ingresar'}
          </button>
        </div>
      </form>
    </section>
  )
}
