"use client"

import { usePathname, useRouter } from "next/navigation"
import { createContext, useContext, useEffect, useMemo, useState } from "react"

import { apiRequest, getUnauthorizedEventName } from "@/lib/api"
import { clearSession, hasStoredSession, readStoredUser, storeSession, type AuthUser } from "@/lib/auth"

interface LoginResponse {
  data?: {
    access_token?: string
    refresh_token?: string
    user?: AuthUser
  }
}

interface AuthContextValue {
  isAuthenticated: boolean
  isLoading: boolean
  user: AuthUser | null
  login: (login: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const PUBLIC_ROUTES = new Set(["/login"])

function buildLoginPayload(login: string, password: string) {
  const normalizedCpf = login.trim().replace(/\D/g, "")

  return {
    cpf: normalizedCpf,
    password,
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState<AuthUser | null>(null)

  useEffect(() => {
    const sessionExists = hasStoredSession()
    const storedUser = readStoredUser()

    setIsAuthenticated(sessionExists)
    setUser(storedUser)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    function handleUnauthorized() {
      clearSession()
      setIsAuthenticated(false)
      setUser(null)
      router.replace("/login")
    }

    window.addEventListener(getUnauthorizedEventName(), handleUnauthorized)

    return () => {
      window.removeEventListener(getUnauthorizedEventName(), handleUnauthorized)
    }
  }, [router])

  useEffect(() => {
    if (isLoading) {
      return
    }

    const isPublicRoute = pathname ? PUBLIC_ROUTES.has(pathname) : false

    if (!isAuthenticated && !isPublicRoute) {
      router.replace("/login")
      return
    }

    if (isAuthenticated && pathname === "/login") {
      router.replace("/")
    }
  }, [isAuthenticated, isLoading, pathname, router])

  const value = useMemo<AuthContextValue>(() => ({
    isAuthenticated,
    isLoading,
    user,
    async login(login, password) {
      const payload = await apiRequest<LoginResponse>("login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildLoginPayload(login, password)),
      })

      const accessToken = payload?.data?.access_token
      const refreshToken = payload?.data?.refresh_token
      const nextUser = payload?.data?.user

      if (!accessToken || !refreshToken || !nextUser) {
        throw new Error("Resposta de login invalida.")
      }

      storeSession(accessToken, refreshToken, nextUser)
      setIsAuthenticated(true)
      setUser(nextUser)
      router.replace("/")
    },
    logout() {
      clearSession()
      setIsAuthenticated(false)
      setUser(null)
      router.replace("/login")
    },
  }), [isAuthenticated, isLoading, router, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.")
  }

  return context
}
