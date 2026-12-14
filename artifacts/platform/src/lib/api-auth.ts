const TOKEN_STORAGE_KEY = "startbox-api-token";

export function setApiToken(token: string): void {
  try {
    if (token.trim()) window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token.trim());
    else window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {}
}

export function apiHeaders(): Record<string, string> {
  try {
    const token = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(path, {
    ...init,
    headers: { ...apiHeaders(), ...(init.headers ?? {}) },
  });
}
