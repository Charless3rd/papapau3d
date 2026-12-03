const SESSION_TOKEN_KEY = 'papapau3d_session_token_v1';
let memoryToken = '';

export function getStoredSessionToken(): string {
  if (memoryToken) return memoryToken;
  try {
    const saved = localStorage.getItem(SESSION_TOKEN_KEY) || '';
    memoryToken = saved.trim();
    return memoryToken;
  } catch {
    return memoryToken;
  }
}

export function setStoredSessionToken(token: string | null | undefined): void {
  const clean = (token || '').trim();
  memoryToken = clean;
  try {
    if (clean) {
      localStorage.setItem(SESSION_TOKEN_KEY, clean);
    } else {
      localStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors inside restricted iframes
  }
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredSessionToken();
  return {
    ...(extra || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
