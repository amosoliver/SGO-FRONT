export const ACCESS_TOKEN_KEY = 'sgo_access_token';
export const REFRESH_TOKEN_KEY = 'sgo_refresh_token';
export const USER_KEY = 'sgo_user';
export const AUTH_STATE_EVENT = 'sgo:auth-state-changed';

export interface AuthUser {
  id?: string | number;
  nome?: string;
  email?: string;
}

export interface AuthStateSnapshot {
  isAuthenticated: boolean;
  user: AuthUser | null;
}

const SERVER_AUTH_STATE: AuthStateSnapshot = {
  isAuthenticated: false,
  user: null,
};

let cachedAuthStateKey = '';
let cachedAuthState: AuthStateSnapshot = SERVER_AUTH_STATE;

function emitAuthStateChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_STATE_EVENT));
  }
}

function parseStoredUser(raw: string | null) {
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function readStoredUser() {
  if (typeof window === 'undefined') {
    return null;
  }

  return parseStoredUser(window.localStorage.getItem(USER_KEY));
}

export function hasStoredSession() {
  if (typeof window === 'undefined') {
    return false;
  }

  return Boolean(window.localStorage.getItem(ACCESS_TOKEN_KEY));
}

export function readStoredAuthState(): AuthStateSnapshot {
  if (typeof window === 'undefined') {
    return SERVER_AUTH_STATE;
  }

  const accessToken = window.localStorage.getItem(ACCESS_TOKEN_KEY) ?? '';
  const refreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY) ?? '';
  const userRaw = window.localStorage.getItem(USER_KEY) ?? '';
  const snapshotKey = `${accessToken}::${refreshToken}::${userRaw}`;

  if (snapshotKey === cachedAuthStateKey) {
    return cachedAuthState;
  }

  cachedAuthStateKey = snapshotKey;
  cachedAuthState = {
    isAuthenticated: Boolean(accessToken),
    user: parseStoredUser(userRaw),
  };

  return cachedAuthState;
}

export function subscribeToAuthState(callback: () => void) {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.storageArea === window.localStorage && (event.key === null || event.key === ACCESS_TOKEN_KEY || event.key === REFRESH_TOKEN_KEY || event.key === USER_KEY)) {
      callback();
    }
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(AUTH_STATE_EVENT, callback);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(AUTH_STATE_EVENT, callback);
  };
}

export function storeSession(accessToken: string, refreshToken: string, user: AuthUser) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  emitAuthStateChange();
}

export function clearSession() {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  emitAuthStateChange();
}
