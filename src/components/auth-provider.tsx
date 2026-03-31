'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';

import { apiRequest, getUnauthorizedEventName } from '@/src/lib/api';
import { type AuthStateSnapshot, type AuthUser, clearSession, readStoredAuthState, storeSession, subscribeToAuthState } from '@/src/lib/auth';

interface LoginResponse {
  data?: {
    access_token?: string;
    refresh_token?: string;
    user?: AuthUser;
  };
}

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  login: (login: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PUBLIC_ROUTES = new Set(['/login']);

const EMPTY_AUTH_STATE: AuthStateSnapshot = {
  isAuthenticated: false,
  user: null,
};

function subscribeToHydration(_callback: () => void) {
  return () => {};
}

function buildLoginPayload(login: string, password: string) {
  const normalizedCpf = login.trim().replace(/\D/g, '');

  return {
    cpf: normalizedCpf,
    password,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  );
  const authState = useSyncExternalStore(subscribeToAuthState, readStoredAuthState, () => EMPTY_AUTH_STATE);
  const isLoading = !isHydrated;

  useEffect(() => {
    function handleUnauthorized() {
      clearSession();
      router.replace('/login');
    }

    window.addEventListener(getUnauthorizedEventName(), handleUnauthorized);

    return () => {
      window.removeEventListener(getUnauthorizedEventName(), handleUnauthorized);
    };
  }, [router]);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const isPublicRoute = pathname ? PUBLIC_ROUTES.has(pathname) : false;

    if (!authState.isAuthenticated && !isPublicRoute) {
      router.replace('/login');
      return;
    }

    if (authState.isAuthenticated && pathname === '/login') {
      router.replace('/');
    }
  }, [authState.isAuthenticated, isLoading, pathname, router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: authState.isAuthenticated,
      isLoading,
      user: authState.user,
      async login(login, password) {
        const payload = await apiRequest<LoginResponse>('login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(buildLoginPayload(login, password)),
        });

        const accessToken = payload?.data?.access_token;
        const refreshToken = payload?.data?.refresh_token;
        const nextUser = payload?.data?.user;

        if (!accessToken || !refreshToken || !nextUser) {
          throw new Error('Resposta de login invalida.');
        }

        storeSession(accessToken, refreshToken, nextUser);
        router.replace('/');
      },
      logout() {
        clearSession();
        router.replace('/login');
      },
    }),
    [authState.isAuthenticated, authState.user, isLoading, router]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }

  return context;
}
