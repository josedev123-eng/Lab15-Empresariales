import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import * as authService from '../services/authService.js'
import { clearSession, loadSession, saveSession } from '../services/authStorage.js'

export const AuthContext = createContext(null)

/**
 * Who is logged in. The identity comes from the login response and is kept in
 * React state and in localStorage, so it is read once at startup instead of
 * asking the API on every screen.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => loadSession())

  const login = useCallback(async (username, password) => {
    const data = await authService.login(username, password)
    saveSession(data)
    setSession(data)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch {
      // Even if the server is down, the session is closed in the browser.
    }
    clearSession()
    setSession(null)
  }, [])

  // The API answered 401 (expired token) or another tab logged out.
  useEffect(() => {
    const sync = () => setSession(loadSession())
    window.addEventListener('auth:expired', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('auth:expired', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const value = useMemo(() => ({
    user: session?.user ?? null,
    token: session?.token ?? null,
    isAuthenticated: Boolean(session),
    login,
    logout,
  }), [session, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
