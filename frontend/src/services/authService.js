import api, { obtainTokens, revokeTokens } from './api.js'

/** POST /auth/token/ -> the API client keeps the tokens; this returns the user. */
export function login(username, password) {
  return obtainTokens(username, password)
}

/** GET /auth/me/ -> identity of the token owner. */
export async function getMe() {
  const { data } = await api.get('/auth/me/')
  return data
}

/** POST /auth/logout/ -> the refresh token goes to the server blacklist. */
export function logout() {
  return revokeTokens()
}

/** Readable message for a failed login (simplejwt answers 401 with detail). */
export function getLoginError(error) {
  const { status, data } = error.response ?? {}
  if (status === 401 && data?.detail) return data.detail
  if (data?.username || data?.password) return 'Escribe tu usuario y tu contraseña.'
  return null
}
