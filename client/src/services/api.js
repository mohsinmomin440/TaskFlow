import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { useWorkspaceStore } from '../store/workspaceStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export function readCookieValue(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${encodeURIComponent(name)}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  const { accessToken, csrfToken, user } = useAuthStore.getState();
  const { activeWorkspaceId } = useWorkspaceStore.getState();

  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  const workspaceId = activeWorkspaceId || user?.activeWorkspace;
  if (workspaceId && !config.headers['X-Workspace-Id']) {
    config.headers['X-Workspace-Id'] = String(workspaceId);
  }

  const resolvedCsrf = readCookieValue('taskflow_csrf_token') || csrfToken;
  if (resolvedCsrf && !config.headers['X-CSRF-Token']) {
    config.headers['X-CSRF-Token'] = resolvedCsrf;
  }

  return config;
});

let refreshInFlight = null;

async function performTokenRefresh() {
  if (!refreshInFlight) {
    const csrf = readCookieValue('taskflow_csrf_token') || useAuthStore.getState().csrfToken;
    refreshInFlight = axios
      .post(
        `${API_BASE_URL}/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: csrf ? { 'X-CSRF-Token': csrf } : {},
        }
      )
      .then((res) => {
        const payload = res.data?.data;
        if (payload?.accessToken && payload?.user) {
          useAuthStore.getState().setSession({
            user: payload.user,
            accessToken: payload.accessToken,
            csrfToken: payload.csrfToken,
          });
          return payload.accessToken;
        }
        throw new Error('Malformed refresh response');
      })
      .catch((err) => {
        useAuthStore.getState().clearSession();
        useWorkspaceStore.getState().clearWorkspace();
        throw err;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || '';

    const isAuthBoundary =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/refresh');

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthBoundary) {
      originalRequest._retry = true;
      try {
        const newToken = await performTokenRefresh();
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        return Promise.reject(refreshErr);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
