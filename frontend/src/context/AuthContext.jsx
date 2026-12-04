import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, getToken, setToken } from '../lib/api'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('findora_user') || 'null')
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [loading, setLoading] = useState(Boolean(getToken()))

  useEffect(() => {
    let active = true
    if (!getToken()) {
      setLoading(false)
      return
    }
    api
      .get('/auth/me')
      .then((current) => {
        if (!active) return
        setUser(current)
        localStorage.setItem('findora_user', JSON.stringify(current))
      })
      .catch(() => {
        if (!active) return
        setToken(null)
        localStorage.removeItem('findora_user')
        setUser(null)
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null)
      localStorage.removeItem('findora_user')
      setUser(null)
    }
    window.addEventListener('findora:unauthorized', onUnauthorized)
    return () => window.removeEventListener('findora:unauthorized', onUnauthorized)
  }, [])

  const login = async (credentials) => {
    const response = await api.post('/auth/login', credentials)
    setToken(response.access_token)
    localStorage.setItem('findora_user', JSON.stringify(response.user))
    setUser(response.user)
    return response.user
  }

  const register = async (payload) => {
    const response = await api.post('/auth/register', payload)
    setToken(response.access_token)
    localStorage.setItem('findora_user', JSON.stringify(response.user))
    setUser(response.user)
    return response.user
  }

  const updateUser = (nextUser) => {
    setUser(nextUser)
    localStorage.setItem('findora_user', JSON.stringify(nextUser))
  }

  const logout = () => {
    setToken(null)
    localStorage.removeItem('findora_user')
    setUser(null)
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user && getToken()),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      updateUser,
    }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
