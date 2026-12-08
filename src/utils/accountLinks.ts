export type AccountProviderId = 'google' | 'github' | 'facebook' | 'discord';

export interface LinkedProviderRecord {
  uid: string;
  label?: string;
  linkedAt?: number;
}

export type LinkedProvidersSummary = Partial<Record<AccountProviderId, string>>;

export interface LinkableStoredUser {
  nick: string;
  nickKey: string;
  googleUid?: string;
  googleEmail?: string;
  linkedProviders?: Partial<Record<AccountProviderId, LinkedProviderRecord>>;
}

export function resolveProviderFromFirebaseSignIn(
  signInProvider?: string,
): Exclude<AccountProviderId, 'discord'> {
  if (signInProvider === 'github.com') return 'github';
  if (signInProvider === 'facebook.com') return 'facebook';
  return 'google';
}

const FIREBASE_PROVIDER_KEY_BY_ID: Record<Exclude<AccountProviderId, 'discord'>, string> = {
  google: 'google.com',
  github: 'github.com',
  facebook: 'facebook.com',
};

export function resolveProviderForAccountLink(opts: {
  signInProvider?: string;
  identities?: Record<string, unknown>;
  requestedProvider?: unknown;
}): Exclude<AccountProviderId, 'discord'> {
  if (
    opts.requestedProvider === 'google' ||
    opts.requestedProvider === 'github' ||
    opts.requestedProvider === 'facebook'
  ) {
    const firebaseKey = FIREBASE_PROVIDER_KEY_BY_ID[opts.requestedProvider];
    const identityEntries = opts.identities?.[firebaseKey];
    if (
      opts.signInProvider === firebaseKey ||
      (Array.isArray(identityEntries) && identityEntries.length > 0)
    ) {
      return opts.requestedProvider;
    }
  }
  return resolveProviderFromFirebaseSignIn(opts.signInProvider);
}

export function sanitizeLinkLabel(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 120);
}

export function normalizeUserLinkedProviders(
  user: Pick<LinkableStoredUser, 'googleUid' | 'googleEmail' | 'linkedProviders'>,
): Partial<Record<AccountProviderId, LinkedProviderRecord>> {
  const out: Partial<Record<AccountProviderId, LinkedProviderRecord>> = {};
  if (user.linkedProviders && typeof user.linkedProviders === 'object') {
    for (const provider of ['google', 'github', 'facebook', 'discord'] as const) {
      const rec = user.linkedProviders[provider];
      if (rec && typeof rec.uid === 'string' && rec.uid.trim()) {
        out[provider] = {
          uid: rec.uid.trim(),
          ...(rec.label ? { label: sanitizeLinkLabel(rec.label) } : {}),
          ...(typeof rec.linkedAt === 'number' ? { linkedAt: rec.linkedAt } : {}),
        };
      }
    }
  }
  if (typeof user.googleUid === 'string' && user.googleUid.trim()) {
    const legacyUid = user.googleUid.trim();
    const legacyProvider: AccountProviderId = legacyUid.startsWith('discord:')
      ? 'discord'
      : 'google';
    if (!out[legacyProvider]) {
      const alreadyHasUid = Object.values(out).some((entry) => entry?.uid === legacyUid);
      if (!alreadyHasUid) {
        out[legacyProvider] = {
          uid: legacyUid,
          ...(user.googleEmail ? { label: sanitizeLinkLabel(user.googleEmail) } : {}),
        };
      }
    }
  }
  return out;
}

export function extractLinkedProvidersSummary(
  user: Pick<LinkableStoredUser, 'googleUid' | 'googleEmail' | 'linkedProviders'>,
): LinkedProvidersSummary {
  const normalized = normalizeUserLinkedProviders(user);
  const summary: LinkedProvidersSummary = {};
  for (const provider of ['google', 'github', 'facebook', 'discord'] as const) {
    const rec = normalized[provider];
    if (rec) {
      summary[provider] = rec.label || 'Conectada';
    }
  }
  return summary;
}

export function checkCanLinkUidToUser(opts: {
  existingLinkedNickKey?: string;
  currentNickKey: string;
}): { ok: true } | { ok: false; reason: 'already_linked_other' } {
  if (
    opts.existingLinkedNickKey &&
    opts.existingLinkedNickKey !== opts.currentNickKey
  ) {
    return { ok: false, reason: 'already_linked_other' };
  }
  return { ok: true };
}
