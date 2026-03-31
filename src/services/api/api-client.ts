import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '@/features/auth/services/auth-storage';

export type ApiRecord = Record<string, unknown>;

const DEFAULT_COLLECTION_KEYS = ['data', 'items', 'results', 'content', 'rows'] as const;
const UNAUTHORIZED_EVENT = 'sgo:unauthorized';

type ApiErrorKind = 'network' | 'unauthorized' | 'forbidden' | 'not_found' | 'validation' | 'server' | 'config' | 'unknown';

export class ApiError extends Error {
  status?: number;
  details: string[];
  kind: ApiErrorKind;
  title: string;

  constructor({ title, message, details = [], status, kind = 'unknown' }: { title: string; message: string; details?: string[]; status?: number; kind?: ApiErrorKind }) {
    super(message);
    this.name = 'ApiError';
    this.title = title;
    this.details = details;
    this.status = status;
    this.kind = kind;
  }
}

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function emitUnauthorized() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
}

function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

function buildUrl(endpoint: string) {
  const baseUrl = process.env.NEXT_PUBLIC_BASEURL?.replace(/\/$/, '');

  if (!baseUrl) {
    throw new Error('Defina NEXT_PUBLIC_BASEURL para carregar os dados da API.');
  }

  return `${baseUrl}/${endpoint.replace(/^\//, '')}`;
}

function getFrontendUrl() {
  return process.env.NEXT_PUBLIC_FRONTEND_URL?.replace(/\/$/, '') || 'http://localhost:3001';
}

function buildAuthUrl(path: string) {
  const baseUrl = process.env.NEXT_PUBLIC_IDENTITY?.replace(/\/$/, '');

  if (!baseUrl) {
    throw new Error('Defina NEXT_PUBLIC_IDENTITY para autenticar no sistema.');
  }

  return `${baseUrl}/${path.replace(/^\//, '')}`;
}

function buildNetworkError(requestUrl: string) {
  return new ApiError({
    title: 'Falha de conexao',
    message: `Nao foi possivel conectar com a API em ${requestUrl}.`,
    details: ['Verifique se o backend esta rodando.', `Confirme se o CORS libera ${getFrontendUrl()}.`],
    kind: 'network',
  });
}

async function parseJsonSafely(response: Response) {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function extractErrorList(payload: unknown) {
  if (!isRecord(payload) || !Array.isArray(payload.errors)) {
    return [];
  }

  return payload.errors.filter((error): error is string => typeof error === 'string' && error.trim().length > 0);
}

function getPayloadMessage(payload: unknown, fallbackMessage: string) {
  if (!isRecord(payload)) {
    return fallbackMessage;
  }

  return typeof payload.message === 'string' && payload.message.trim() ? payload.message.trim() : fallbackMessage;
}

function getStatusPresentation(status?: number) {
  switch (status) {
    case 400:
      return {
        title: 'Requisicao invalida',
        message: 'Os dados enviados nao puderam ser processados.',
        kind: 'validation' as const,
      };
    case 401:
      return {
        title: 'Sessao expirada',
        message: 'Faca login novamente para continuar.',
        kind: 'unauthorized' as const,
      };
    case 403:
      return {
        title: 'Acesso negado',
        message: 'Voce nao tem permissao para executar esta acao.',
        kind: 'forbidden' as const,
      };
    case 404:
      return {
        title: 'Recurso nao encontrado',
        message: 'O recurso solicitado nao foi encontrado na API.',
        kind: 'not_found' as const,
      };
    case 422:
      return {
        title: 'Dados invalidos',
        message: 'Revise os campos e tente novamente.',
        kind: 'validation' as const,
      };
    default:
      if (status && status >= 500) {
        return {
          title: 'Erro interno do servidor',
          message: 'O backend encontrou um problema ao processar sua solicitacao.',
          kind: 'server' as const,
        };
      }

      return {
        title: 'Falha na comunicacao',
        message: 'Nao foi possivel concluir a requisicao.',
        kind: 'unknown' as const,
      };
  }
}

function buildApiErrorFromResponse(payload: unknown, status: number, fallbackMessage: string) {
  const presentation = getStatusPresentation(status);
  const details = extractErrorList(payload);
  const payloadMessage = getPayloadMessage(payload, presentation.message);
  const message = payloadMessage === presentation.message ? fallbackMessage || presentation.message : payloadMessage;

  return new ApiError({
    title: presentation.title,
    message,
    details,
    status,
    kind: presentation.kind,
  });
}

function toApiError(error: unknown, fallbackMessage = 'Nao foi possivel concluir a operacao.') {
  if (typeof error === 'string' && error.trim()) {
    const [header, ...rest] = error
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean);

    const [maybeTitle, ...messageParts] = header.split(':').map(part => part.trim());
    const hasCustomTitle = messageParts.length > 0;

    return new ApiError({
      title: hasCustomTitle ? maybeTitle : 'Erro inesperado',
      message: hasCustomTitle ? messageParts.join(': ') : header,
      details: rest,
    });
  }

  if (isApiError(error)) {
    return error;
  }

  if (error instanceof Error) {
    return new ApiError({
      title: 'Erro inesperado',
      message: error.message || fallbackMessage,
    });
  }

  return new ApiError({
    title: 'Erro inesperado',
    message: fallbackMessage,
  });
}

export function extractCollection(payload: unknown): ApiRecord[] {
  if (Array.isArray(payload)) {
    return payload.filter(isRecord);
  }

  if (!isRecord(payload)) {
    return [];
  }

  for (const key of DEFAULT_COLLECTION_KEYS) {
    const value = payload[key];

    if (Array.isArray(value)) {
      return value.filter(isRecord);
    }
  }

  return [];
}

export async function fetchResourceCollection(endpoint: string) {
  const payload = await apiResourceRequest<unknown>(endpoint);
  return extractCollection(payload);
}

export async function fetchCollection<T>(endpoints: string[], mapItem: (item: ApiRecord, index: number) => T | null) {
  let lastError: Error | null = null;
  const baseUrl = process.env.NEXT_PUBLIC_BASEURL?.replace(/\/$/, '');

  for (const endpoint of endpoints) {
    const requestUrl = buildUrl(endpoint);

    try {
      const response = await fetch(requestUrl, {
        cache: 'no-store',
        headers: buildRequestHeaders(),
      });

      const payload = await parseJsonSafely(response);

      if (response.status === 401) {
        emitUnauthorized();
        throw buildApiErrorFromResponse(payload, response.status, 'Sua sessao expirou. Faca login novamente.');
      }

      if (!response.ok) {
        throw buildApiErrorFromResponse(payload, response.status, `Nao foi possivel carregar os dados de ${endpoint}.`);
      }

      const items = extractCollection(payload);

      return items.map((item, index) => mapItem(item, index)).filter((item): item is T => item !== null);
    } catch (error) {
      if (error instanceof TypeError) {
        lastError = buildNetworkError(requestUrl);
        continue;
      }

      lastError = toApiError(error, `Erro desconhecido ao acessar ${baseUrl}.`);
    }
  }

  throw (
    lastError ??
    new ApiError({
      title: 'Nenhum endpoint respondeu',
      message: 'A API nao retornou dados para nenhum dos endpoints configurados.',
    })
  );
}

export function getUnauthorizedEventName() {
  return UNAUTHORIZED_EVENT;
}

export function buildRequestHeaders(extraHeaders?: HeadersInit) {
  const headers = new Headers(extraHeaders);

  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(ACCESS_TOKEN_KEY);
    const refreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    if (refreshToken) {
      headers.set('Refresh-Token', refreshToken);
    }
  }

  return headers;
}

export async function apiRequest<T>(path: string, init?: RequestInit) {
  const requestUrl = buildAuthUrl(path);
  let response: Response;

  try {
    response = await fetch(requestUrl, {
      ...init,
      headers: buildRequestHeaders(init?.headers),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw buildNetworkError(requestUrl);
    }

    throw toApiError(error);
  }

  const payload = await parseJsonSafely(response);

  if (response.status === 401) {
    emitUnauthorized();
    throw buildApiErrorFromResponse(payload, response.status, 'Sua sessao expirou. Faca login novamente.');
  }

  if (!response.ok) {
    throw buildApiErrorFromResponse(payload, response.status, 'Nao foi possivel concluir a requisicao.');
  }

  return payload as T;
}

export async function apiResourceRequest<T>(path: string, init?: RequestInit) {
  const requestUrl = buildUrl(path);
  let response: Response;

  try {
    response = await fetch(requestUrl, {
      ...init,
      headers: buildRequestHeaders(init?.headers),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw buildNetworkError(requestUrl);
    }

    throw toApiError(error);
  }

  const payload = await parseJsonSafely(response);

  if (response.status === 401) {
    emitUnauthorized();
    throw buildApiErrorFromResponse(payload, response.status, 'Sua sessao expirou. Faca login novamente.');
  }

  if (!response.ok) {
    throw buildApiErrorFromResponse(payload, response.status, 'Nao foi possivel concluir a operacao.');
  }

  return payload as T;
}

export function getErrorPresentation(error: unknown) {
  const apiError = toApiError(error);

  return {
    title: apiError.title,
    message: apiError.message,
    details: apiError.details,
    status: apiError.status,
    kind: apiError.kind,
  };
}

export function getErrorDescription(error: unknown) {
  const presentation = getErrorPresentation(error);

  return presentation.details.length > 0 ? `${presentation.message}\n${presentation.details.join('\n')}` : presentation.message;
}

export function getString(record: ApiRecord, keys: string[], fallback = '') {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }

    if (typeof value === 'number') {
      return String(value);
    }
  }

  return fallback;
}

export function getNumber(record: ApiRecord, keys: string[], fallback = 0) {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value.replace(',', '.'));

      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return fallback;
}

export function getBoolean(record: ApiRecord, keys: string[], fallback = false) {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === 'boolean') {
      return value;
    }

    if (typeof value === 'number') {
      return value === 1;
    }

    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();

      if (['true', '1', 'sim', 'ativo', 'enabled'].includes(normalized)) {
        return true;
      }

      if (['false', '0', 'nao', 'não', 'inativo', 'disabled'].includes(normalized)) {
        return false;
      }
    }
  }

  return fallback;
}

export function getRecord(record: ApiRecord, keys: string[]) {
  for (const key of keys) {
    const value = record[key];

    if (isRecord(value)) {
      return value;
    }
  }

  return null;
}

export function getDate(record: ApiRecord, keys: string[]) {
  const value = getString(record, keys);

  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(date: Date | null) {
  if (!date) {
    return 'Data não informada';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
