const token = import.meta.env.VITE_API_ACCESS_TOKEN;

export function apiHeaders(): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(path, {
    ...init,
    headers: { ...apiHeaders(), ...(init.headers ?? {}) },
  });
}
