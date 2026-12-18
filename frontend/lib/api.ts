export function formatMMK(amount: number, lang: 'en' | 'my' = 'en'): string {
  const num = new Intl.NumberFormat('en-US').format(Math.round(amount));
  return lang === 'my' ? `${num} ကျပ်` : `${num} MMK`;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const TOKEN_KEY = 'bookhaven_token';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${url}`, {
      ...options,
      headers,
    });
  } catch (networkErr) {
    // Network error — backend down / CORS / DNS
    const err = new Error(
      'Cannot connect to server. Please check if backend is running.'
    ) as Error & { status?: number; data?: Record<string, unknown> };
    err.status = 0;
    err.data = { originalError: (networkErr as Error).message };
    throw err;
  }

  // Try to parse JSON — if it fails, capture the raw body for debugging
  let data: Record<string, unknown> = {};
  let parseFailed = false;
  try {
    data = await res.json();
  } catch {
    parseFailed = true;
    try {
      const rawText = await res.clone().text();
      data = { message: rawText.slice(0, 200) };
    } catch {
      data = {};
    }
  }

  if (!res.ok) {
    // ✅ Better fallback — include status code for debugging
    const fallback = parseFailed
      ? `Request failed (${res.status}) — non-JSON response from server`
      : `Request failed (${res.status})`;
    const message =
      typeof data.message === 'string' && data.message.length > 0
        ? data.message
        : fallback;

    const err = new Error(message) as Error & {
      status?: number;
      data?: Record<string, unknown>;
    };
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data as T;
}