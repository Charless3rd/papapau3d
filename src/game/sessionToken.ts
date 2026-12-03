let memoryToken = '';

export function getStoredSessionToken(): string {
  return memoryToken;
}

export function setStoredSessionToken(token: string | null | undefined): void {
  memoryToken = (token || '').trim();
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredSessionToken();
  return {
    ...(extra || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
