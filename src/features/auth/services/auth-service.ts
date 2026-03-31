import { apiRequest } from '@/services/api';

import type { AuthUser } from './auth-storage';

export interface LoginResponse {
  data?: {
    access_token?: string;
    refresh_token?: string;
    user?: AuthUser;
  };
}

function buildLoginPayload(login: string, password: string) {
  return {
    cpf: login.trim().replace(/\D/g, ''),
    password,
  };
}

export async function loginWithCpf(login: string, password: string) {
  return apiRequest<LoginResponse>('login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(buildLoginPayload(login, password)),
  });
}
