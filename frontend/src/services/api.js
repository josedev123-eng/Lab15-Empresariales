import axios from 'axios'
import { clearSession, getToken } from './authStorage.js'

// Single definition of the API base address.
// Ningún componente escribe la URL a mano ni importa Axios: solo los servicios
// of this folder use this client.
export const API_BASE_URL = 'http://127.0.0.1:8000'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
})

// Every request that needs an identity carries "Authorization: Token <key>".
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Token ${token}`
  return config
})

// A 401 means the token is no longer valid: forget the session and tell the app.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && getToken()) {
      clearSession()
      window.dispatchEvent(new Event('auth:expired'))
    }
    return Promise.reject(error)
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
      '(http://localhost:5173) no esté autorizado en CORS: revisa la consola del navegador.'
    )
  }
  return `No se pudo conectar con la API. Revisa que el servidor de Django esté encendido en ${API_BASE_URL}.`
}
