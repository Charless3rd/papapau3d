export const DISCORD_AUTHORIZE_URL = 'https://discord.com/oauth2/authorize';
export const DISCORD_TOKEN_URL = 'https://discord.com/api/oauth2/token';
export const DISCORD_USER_URL = 'https://discord.com/api/users/@me';
export const DISCORD_CALLBACK_PATH = '/api/auth/discord/callback';

export function normalizeSafeOrigin(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const isLocalHost =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '[::1]';
    if (parsed.protocol === 'https:') {
      return parsed.origin;
    }
    if (parsed.protocol === 'http:' && isLocalHost) {
      return parsed.origin;
    }
    return '';
  } catch {
    return '';
  }
}

export function resolveDiscordRedirectUri(opts: {
  explicitRedirectUri?: string;
  requestOrigin?: string;
  appUrl?: string;
}): string {
  const explicit = normalizeSafeOrigin(opts.explicitRedirectUri);
  if (explicit && typeof opts.explicitRedirectUri === 'string') {
    try {
      const parsed = new URL(opts.explicitRedirectUri.trim());
      if (parsed.pathname && parsed.pathname !== '/') {
        return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
      }
      return `${parsed.origin}${DISCORD_CALLBACK_PATH}`;
    } catch {
      // Fall through to origin/appUrl resolution
    }
  }

  const origin = normalizeSafeOrigin(opts.requestOrigin);
  if (origin) {
    return `${origin}${DISCORD_CALLBACK_PATH}`;
  }

  const appOrigin = normalizeSafeOrigin(opts.appUrl);
  if (appOrigin) {
    return `${appOrigin}${DISCORD_CALLBACK_PATH}`;
  }

  return '';
}

export function buildDiscordAuthorizeUrl(opts: {
  clientId: string;
  redirectUri: string;
  state: string;
}): string {
  const params = new URLSearchParams({
    client_id: opts.clientId.trim(),
    redirect_uri: opts.redirectUri,
    response_type: 'code',
    scope: 'identify email',
    state: opts.state,
    prompt: 'consent',
  });
  return `${DISCORD_AUTHORIZE_URL}?${params.toString()}`;
}

export function sanitizeDiscordState(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim();
  return /^[A-Za-z0-9_-]{16,96}$/.test(cleaned) ? cleaned : '';
}

export function formatDiscordProfile(rawUser: unknown): {
  id: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
} | null {
  if (!rawUser || typeof rawUser !== 'object') return null;
  const u = rawUser as {
    id?: unknown;
    username?: unknown;
    global_name?: unknown;
    email?: unknown;
    verified?: unknown;
  };
  const id = typeof u.id === 'string' && /^\d{5,32}$/.test(u.id.trim()) ? u.id.trim() : '';
  if (!id) return null;

  const rawName =
    typeof u.global_name === 'string' && u.global_name.trim()
      ? u.global_name
      : typeof u.username === 'string'
        ? u.username
        : '';
  const displayName = rawName.replace(/[\r\n\t<>]/g, '').trim().slice(0, 18);
  const email =
    typeof u.email === 'string'
      ? u.email.replace(/[\r\n\t<>]/g, '').trim().slice(0, 254)
      : '';

  return {
    id,
    displayName: displayName || `Discord_${id.slice(-4)}`,
    email,
    emailVerified: u.verified === true,
  };
}

export function isTrustedOAuthMessageOrigin(
  eventOrigin: string,
  currentOrigin: string,
  configuredServerBase = '',
): boolean {
  const cleanEventOrigin = normalizeSafeOrigin(eventOrigin);
  if (!cleanEventOrigin) return false;
  if (currentOrigin && cleanEventOrigin === normalizeSafeOrigin(currentOrigin)) {
    return true;
  }
  if (configuredServerBase && cleanEventOrigin === normalizeSafeOrigin(configuredServerBase)) {
    return true;
  }
  try {
    const parsed = new URL(cleanEventOrigin);
    if (parsed.hostname.endsWith('.run.app')) return true;
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') return true;
  } catch {
    return false;
  }
  return false;
}
