import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as authService from '../services/authService.js'
import { getSessionUser } from '../services/api.js'

export const AuthContext = createContext(null)

/**
 * Who is logged in. React only keeps the identity (name, is_staff): the
 * tokens stay inside the API client module (services/api.js).
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getSessionUser())
  const [expired, setExpired] = useState(false)
  const navigate = useNavigate()

  const login = useCallback(async (username, password) => {
    const loggedUser = await authService.login(username, password)
    setUser(loggedUser)
    setExpired(false)
    return loggedUser
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch {
      // Even if the server is down, the session is closed in the browser.
    }
    setUser(null)
  }, [])

  // The access token expired and the refresh failed too: back to the login.
  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      setExpired(true)
      navigate('/ingresar', { replace: true, state: { from: window.location.pathname } })
    }
    window.addEventListener('auth:expired', onExpired)
    return () => window.removeEventListener('auth:expired', onExpired)
  }, [navigate])

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    isStaff: Boolean(user?.is_staff),
    expired,
    login,
    logout,
  }), [user, expired, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
