import api from './api.js'

/** POST /auth/login/ -> { token, user } */
export async function login(username, password) {
  const { data } = await api.post('/auth/login/', { username, password })
  return data
}

/** GET /auth/me/ -> identity of the token owner. */
export async function getMe() {
  const { data } = await api.get('/auth/me/')
  return data
}

/** POST /auth/logout/ -> the server deletes the token. */
export async function logout() {
  await api.post('/auth/logout/')
}

/** Readable message for a failed login (DRF returns non_field_errors). */
export function getLoginError(error) {
  const data = error.response?.data
  if (data?.non_field_errors) return data.non_field_errors.join(' ')
  if (data?.username || data?.password) return 'Escribe tu usuario y tu contraseña.'
  return null
}
