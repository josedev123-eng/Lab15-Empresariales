import axios from 'axios'

// Single definition of the API base address. It comes from the environment
// (frontend/.env.local -> VITE_API_URL) because it changes between machines.
// Vite bundles VITE_* variables into the JavaScript the browser downloads:
// only the API address goes there, never a secret.
export const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '')

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
})

/* ------------------------------------------------------------------ *
 * Tokens: this module is the ONLY place that knows them.
 * - The access token lives in memory (a module variable): it is not in
 *   localStorage, it is not in React state and it is never logged.
 * - The refresh token is kept in sessionStorage so a page reload does not
 *   log the user out; it disappears when the tab is closed.
 * Components only see the identity (user), never a token.
 * ------------------------------------------------------------------ */
const SESSION_KEY = 'shop.session'
let accessToken = null

function readStoredSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY))
    return saved?.refresh && saved?.user ? saved : null
  } catch {
    return null
  }
}

/** Identity of the logged user (or null). It does not include any token. */
export function getSessionUser() {
  return readStoredSession()?.user ?? null
}

/** Keeps the pair returned by /auth/token/ or /auth/token/refresh/. */
function storeTokens({ access, refresh, user }) {
  accessToken = access
  const previous = readStoredSession()
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({
    refresh: refresh ?? previous?.refresh,
    user: user ?? previous?.user,
  }))
}

export function clearTokens() {
  accessToken = null
  sessionStorage.removeItem(SESSION_KEY)
}

/** POST /auth/token/ -> keeps the tokens here and returns only the user. */
export async function obtainTokens(username, password) {
  const { data } = await api.post('/auth/token/', { username, password }, { skipAuth: true })
  storeTokens(data)
  return data.user
}

/** POST /auth/logout/ -> the server blacklists the refresh token. */
export async function revokeTokens() {
  const refresh = readStoredSession()?.refresh
  try {
    if (refresh) await api.post('/auth/logout/', { refresh })
  } finally {
    clearTokens()
  }
}

// Several requests may get 401 at the same time: they share one refresh.
let refreshing = null

function refreshAccessToken() {
  if (!refreshing) {
    const refresh = readStoredSession()?.refresh
    refreshing = (refresh
      ? api.post('/auth/token/refresh/', { refresh }, { skipAuth: true }).then(({ data }) => {
        storeTokens(data)
        return data.access
      })
      : Promise.reject(new Error('No refresh token'))
    ).finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

// Request interceptor: every request carries "Authorization: Bearer <access>".
// No component adds the header by hand.
api.interceptors.request.use((config) => {
  if (accessToken && !config.skipAuth) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

// Response interceptor: expiry handling.
// 401 -> try the refresh once and repeat the request with the new token.
// If the refresh fails too, close the session and tell the app, which takes
// the user to the login screen.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const canRetry = error.response?.status === 401 && original && !original.skipAuth && !original._retried
    if (!canRetry || !readStoredSession()) return Promise.reject(error)

    original._retried = true
    // The request left with an old token while another one was already refreshed:
    // repeat it with the current token instead of refreshing again.
    const sentWith = original.headers.Authorization
    if (accessToken && sentWith && sentWith !== `Bearer ${accessToken}`) {
      original.headers.Authorization = `Bearer ${accessToken}`
      return api(original)
    }
    try {
      const access = await refreshAccessToken()
      original.headers.Authorization = `Bearer ${access}`
      return api(original)
    } catch {
      clearTokens()
      window.dispatchEvent(new Event('auth:expired'))
      return Promise.reject(error)
    }
  },
)

export default api

/** DRF pagination returns `results`; without pagination the list comes directly. */
export function unwrapList(data) {
  return data.results ?? data
}

/**
 * Turn an Axios error into readable text (shown to the user in Spanish).
 * If the API answered with DRF validation errors, they are joined together.
 */
export function getErrorMessage(error) {
  if (error.response) {
    const { data, status } = error.response
    if (status === 403) {
      return data?.detail ?? 'No tienes permiso para esta operación.'
    }
    if (data && typeof data === 'object') {
      const detalles = Object.entries(data)
        .map(([campo, mensajes]) => {
          const texto = Array.isArray(mensajes) ? mensajes.join(' ') : String(mensajes)
          return `${campo}: ${texto}`
        })
        .join(' | ')
      if (detalles) return `${detalles} (HTTP ${status})`
    }
    return `La API respondió con el código ${status}.`
  }
  if (error.code === 'ECONNABORTED') {
    return 'La API tardó demasiado en responder. Revisa que el servidor de Django esté encendido.'
  }
  if (error.code === 'ERR_NETWORK') {
    return (
      `No se pudo conectar con la API en ${API_BASE_URL}. ` +
      'Puede ser que el servidor de Django esté apagado o que este origen ' +
      'no esté autorizado en CORS: revisa la consola del navegador.'
    )
  }
  return `No se pudo conectar con la API. Revisa que el servidor de Django esté encendido en ${API_BASE_URL}.`
}
