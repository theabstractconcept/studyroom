// Small fetch wrapper: adds the access token, and on a 401 silently refreshes it once.
const BASE = '/api';
const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh'];

export const tokens = {
  get access() { return localStorage.getItem('sr_access'); },
  get refresh() { return localStorage.getItem('sr_refresh'); },
  set({ accessToken, refreshToken }) {
    localStorage.setItem('sr_access', accessToken);
    localStorage.setItem('sr_refresh', refreshToken);
  },
  clear() {
    localStorage.removeItem('sr_access');
    localStorage.removeItem('sr_refresh');
  },
};

let refreshing = null; // share one refresh call between parallel requests

async function refreshTokens() {
  const res = await fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: tokens.refresh }),
  });
  if (!res.ok) {
    tokens.clear();
    throw new Error('Session expired. Please log in again.');
  }
  tokens.set(await res.json());
}

export async function api(path, { method = 'GET', body } = {}, canRetry = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (tokens.access) headers.Authorization = `Bearer ${tokens.access}`;

  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  if (res.status === 401 && canRetry && tokens.refresh && !NO_REFRESH.includes(path)) {
    try {
      refreshing = refreshing || refreshTokens().finally(() => (refreshing = null));
      await refreshing;
    } catch (err) {
      window.dispatchEvent(new Event('auth:expired'));
      throw err;
    }
    return api(path, { method, body }, false);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data.message || (res.status >= 500 ? 'Cannot reach the server. Check that the backend is running and MongoDB is connected.' : 'Something went wrong')
    );
  }
  return data;
}
