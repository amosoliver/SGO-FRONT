export const ACCESS_TOKEN_KEY = "sgo_access_token"
export const REFRESH_TOKEN_KEY = "sgo_refresh_token"
export const USER_KEY = "sgo_user"

export interface AuthUser {
  id?: string | number
  nome?: string
  email?: string
}

export function readStoredUser() {
  if (typeof window === "undefined") {
    return null
  }

  const raw = window.localStorage.getItem(USER_KEY)

  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function hasStoredSession() {
  if (typeof window === "undefined") {
    return false
  }

  return Boolean(window.localStorage.getItem(ACCESS_TOKEN_KEY))
}

export function storeSession(accessToken: string, refreshToken: string, user: AuthUser) {
  if (typeof window === "undefined") {
    return
  }

  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  window.localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  if (typeof window === "undefined") {
    return
  }

  window.localStorage.removeItem(ACCESS_TOKEN_KEY)
  window.localStorage.removeItem(REFRESH_TOKEN_KEY)
  window.localStorage.removeItem(USER_KEY)
}
