import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { authApi } from '@/api/auth'
import { setUnauthorizedHandler } from '@/api/client'
import { isUnauthorizedError } from '@/lib/apiError'
import { tokenStorage } from '@/lib/tokenStorage'
import type { LoginRequest, RegisterRequest, User } from './types'

type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated'

interface AuthContextValue {
  status: AuthStatus
  user: User | null
  login: (payload: LoginRequest) => Promise<void>
  register: (payload: RegisterRequest) => Promise<{ pendingApproval: boolean }>
  logout: () => void
  updateUser: (user: User) => void
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('initializing')
  const [user, setUser] = useState<User | null>(null)
  const queryClient = useQueryClient()

  const logout = useCallback(() => {
    const refreshToken = tokenStorage.getCachedRefresh()
    if (refreshToken) {
      void authApi.logout(refreshToken).catch(() => undefined)
    }
    void tokenStorage.clear()
    queryClient.clear()
    setUser(null)
    setStatus('unauthenticated')
  }, [queryClient])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    let cancelled = false
    void (async () => {
      const token = await tokenStorage.load()
      if (!token) {
        if (!cancelled) setStatus('unauthenticated')
        return
      }
      try {
        const current = await authApi.me()
        if (cancelled) return
        setUser(current)
        setStatus('authenticated')
      } catch (error) {
        if (cancelled) return
        if (isUnauthorizedError(error)) {
          await tokenStorage.clear()
        }
        setUser(null)
        setStatus('unauthenticated')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [logout])

  const login = useCallback(
    async (payload: LoginRequest) => {
      const result = await authApi.login(payload)
      await tokenStorage.set(result.token, result.refreshToken)
      queryClient.clear()
      setUser(result.user)
      setStatus('authenticated')
    },
    [queryClient],
  )

  const register = useCallback(
    async (payload: RegisterRequest) => {
      const { pendingApproval, session } = await authApi.register(payload)
      if (session) {
        await tokenStorage.set(session.token, session.refreshToken)
        queryClient.clear()
        setUser(session.user)
        setStatus('authenticated')
      }
      return { pendingApproval }
    },
    [queryClient],
  )

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, register, logout, updateUser: setUser }),
    [status, user, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
