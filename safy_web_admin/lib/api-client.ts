import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';

export const ACCESS_TOKEN_KEY = 'safy_access_token';
export const REFRESH_TOKEN_KEY = 'safy_refresh_token';
export const TENANT_ID_KEY = 'safy_tenant_id';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// ── Helpers to get/set tokens from Cookies / LocalStorage ───────────────────
export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return Cookies.get(ACCESS_TOKEN_KEY) || localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return Cookies.get(REFRESH_TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getStoredTenantId(): string | null {
  if (typeof window === 'undefined') return null;
  return Cookies.get(TENANT_ID_KEY) || localStorage.getItem(TENANT_ID_KEY);
}

export function setStoredAuthTokens(accessToken: string, refreshToken?: string, tenantId?: string) {
  if (typeof window === 'undefined') return;
  Cookies.set(ACCESS_TOKEN_KEY, accessToken, { expires: 7, secure: false, sameSite: 'lax' });
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);

  if (refreshToken) {
    Cookies.set(REFRESH_TOKEN_KEY, refreshToken, { expires: 30, secure: false, sameSite: 'lax' });
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }

  if (tenantId) {
    Cookies.set(TENANT_ID_KEY, tenantId, { expires: 30, secure: false, sameSite: 'lax' });
    localStorage.setItem(TENANT_ID_KEY, tenantId);
  }
}

export function clearStoredAuthTokens() {
  if (typeof window === 'undefined') return;
  Cookies.remove(ACCESS_TOKEN_KEY);
  Cookies.remove(REFRESH_TOKEN_KEY);
  Cookies.remove(TENANT_ID_KEY);
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(TENANT_ID_KEY);
}

// ── Request Interceptor: Inject JWT & Tenant ────────────────────────────────
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const isAuthRoute =
      config.url?.includes('/auth/login') || config.url?.includes('/auth/refresh');

    if (!isAuthRoute) {
      const accessToken = getStoredAccessToken();
      const tenantId = getStoredTenantId();

      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
      if (tenantId) {
        config.headers['x-tenant-id'] = tenantId;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response Interceptor: 401 Catch, Refresh Queue & Replay ────────────────
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: AxiosError | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Ignore if not a 401 error, if no request config, or if this is the refresh request itself
    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest.url?.includes('/auth/refresh')
    ) {
      return Promise.reject(error);
    }

    if (originalRequest._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // Queue concurrent requests while token is refreshing
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          if (token && typeof token === 'string') {
            originalRequest.headers.Authorization = `Bearer ${token}`;
          }
          return apiClient(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    const currentRefreshToken = getStoredRefreshToken();

    if (!currentRefreshToken) {
      isRefreshing = false;
      clearStoredAuthTokens();
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }

    try {
      // Isolated axios call to prevent recursive interceptor loops
      const refreshResponse = await axios.post(
        `${API_BASE_URL}/auth/refresh`,
        { refreshToken: currentRefreshToken },
        { headers: { 'Content-Type': 'application/json' } }
      );

      const { accessToken, refreshToken: newRefreshToken } = refreshResponse.data;

      setStoredAuthTokens(accessToken, newRefreshToken);

      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      processQueue(null, accessToken);

      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError as AxiosError, null);
      clearStoredAuthTokens();
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);
