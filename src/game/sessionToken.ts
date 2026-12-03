const SESSION_TOKEN_STORAGE_KEY = 'papapau3d_session_token_v1';

let memoryToken = '';

try {
  const saved = localStorage.getItem(SESSION_TOKEN_STORAGE_KEY);
  if (saved) memoryToken = saved.trim();
} catch {
  // Ignore storage error
}

export function getStoredSessionToken(): string {
  return memoryToken;
}

export function setStoredSessionToken(token: string | null | undefined): void {
  memoryToken = (token || '').trim();
  try {
    if (memoryToken) {
      localStorage.setItem(SESSION_TOKEN_STORAGE_KEY, memoryToken);
    } else {
      localStorage.removeItem(SESSION_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredSessionToken();
  return {
    ...(extra || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
