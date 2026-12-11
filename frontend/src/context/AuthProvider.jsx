
import {
  useCallback,
  useEffect,
  useState,
} from 'react'

import { AuthContext } from './AuthContext'

import {
  getCurrentUser,
  loginUser,
  logoutUser,
} from '../services/authService'

const TOKEN_KEY = 'crbs_token'

function normalizeUser(user) {
  if (!user) return null

  return {
    ...user,
    role: user.role ?? user.user_role,
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => sessionStorage.getItem(TOKEN_KEY),
  )

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')

  const clearSession = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
    setSessionError('')
  }, [])

  useEffect(() => {
    let active = true

    async function restoreSession() {
      if (!token || user) {
        setLoading(false)
        return
      }

      try {
        const response = await getCurrentUser(token)

        if (active) {
          const restoredUser = normalizeUser(response.user ?? response)

          setUser(restoredUser)
          setSessionError('')
        }
      } catch (error) {
        if (!active) return

        if (error.status === 401) {
          clearSession()
        } else {
          setSessionError(
            'Unable to verify your session. Please check your connection and sign in again.',
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    restoreSession()

    return () => {
      active = false
    }
  }, [token, user, clearSession])

  const login = useCallback(async (credentials) => {
    const response = await loginUser(credentials)

    if (!response?.token || !response?.user) {
      throw new Error('Invalid login response from server.')
    }

    sessionStorage.setItem(TOKEN_KEY, response.token)

    setUser(normalizeUser(response.user))
    setSessionError('')
    setToken(response.token)

    return response.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutUser()
    } finally {
      clearSession()
    }
  }, [clearSession])

  const value = {
    user,
    token,
    loading,
    sessionError,
    isAuthenticated: Boolean(token && user),
    login,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
