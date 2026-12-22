const TOKEN_STORAGE_KEY = "startbox-api-token";

export function setApiToken(token: string): void {
  try {
    if (token.trim()) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token.trim());
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {}
}

export function getStoredToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

export function apiHeaders(overrides: Record<string, string> = {}): Record<string, string> {
  try {
    const token = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    // Always return Record<string, string> - never undefined properties
    const authHeader: Record<string, string> = token
      ? { Authorization: `Bearer ${token}` }
      : {};
    // Merge: auth first, then overrides (so overrides can add non-conflicting headers)
    return { ...authHeader, ...overrides };
  } catch {
    // If something goes wrong, return at least an empty record matching the signature
    return {};
  }
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(path, {
    ...init,
    headers: {
      ...apiHeaders(init.headers as Record<string, string>),
      ...(init.headers ?? {}),
    } as HeadersInit,
  });
}
