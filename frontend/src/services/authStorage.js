// Where the session (token + identity) is kept in the browser.
// Only this module touches localStorage for the session.
const KEY = 'shop.session'

export function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return saved?.token && saved?.user ? saved : null
  } catch {
    return null
  }
}

export function saveSession(session) {
  localStorage.setItem(KEY, JSON.stringify(session))
}

export function clearSession() {
  localStorage.removeItem(KEY)
}

export function getToken() {
  return loadSession()?.token ?? null
}
