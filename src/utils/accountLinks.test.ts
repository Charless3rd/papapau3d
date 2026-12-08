import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkCanLinkUidToUser,
  extractLinkedProvidersSummary,
  normalizeUserLinkedProviders,
  resolveProviderForAccountLink,
  resolveProviderFromFirebaseSignIn,
} from './accountLinks';

test('resolveProviderFromFirebaseSignIn maps firebase provider IDs accurately', () => {
  assert.equal(resolveProviderFromFirebaseSignIn('github.com'), 'github');
  assert.equal(resolveProviderFromFirebaseSignIn('facebook.com'), 'facebook');
  assert.equal(resolveProviderFromFirebaseSignIn('google.com'), 'google');
  assert.equal(resolveProviderFromFirebaseSignIn(undefined), 'google');
});

test('resolveProviderForAccountLink honors linked Firebase identities when requestedProvider matches', () => {
  assert.equal(
    resolveProviderForAccountLink({
      signInProvider: 'google.com',
      identities: { 'google.com': ['g-1'], 'github.com': ['gh-1'] },
      requestedProvider: 'github',
    }),
    'github',
  );
  assert.equal(
    resolveProviderForAccountLink({
      signInProvider: 'google.com',
      identities: { 'google.com': ['g-1'] },
      requestedProvider: 'github',
    }),
    'google',
  );
});

test('normalizeUserLinkedProviders preserves legacy googleUid and merges multi-provider links', () => {
  const legacyOnly = extractLinkedProvidersSummary({
    googleUid: 'fb-uid-123',
    googleEmail: 'user@gmail.com',
  });
  assert.deepEqual(legacyOnly, { google: 'user@gmail.com' });

  const legacyDiscord = extractLinkedProvidersSummary({
    googleUid: 'discord:999888777',
    googleEmail: 'gamer@discord.gg',
  });
  assert.deepEqual(legacyDiscord, { discord: 'gamer@discord.gg' });

  const multi = normalizeUserLinkedProviders({
    googleUid: 'fb-uid-123',
    googleEmail: 'user@gmail.com',
    linkedProviders: {
      github: { uid: 'gh-uid-1', label: 'octocat@github.com', linkedAt: 100 },
      discord: { uid: 'discord:555', label: 'Hero#1234', linkedAt: 200 },
      facebook: { uid: 'fb-social-2', linkedAt: 300 },
    },
  });
  assert.equal(Object.keys(multi).length, 4);
  assert.deepEqual(
    extractLinkedProvidersSummary({
      googleUid: 'fb-uid-123',
      googleEmail: 'user@gmail.com',
      linkedProviders: multi,
    }),
    {
      google: 'user@gmail.com',
      github: 'octocat@github.com',
      facebook: 'Conectada',
      discord: 'Hero#1234',
    },
  );
});

test('checkCanLinkUidToUser blocks linking a social UID already bound to another account', () => {
  assert.deepEqual(
    checkCanLinkUidToUser({ existingLinkedNickKey: 'otheruser', currentNickKey: 'myuser' }),
    { ok: false, reason: 'already_linked_other' },
  );
  assert.deepEqual(
    checkCanLinkUidToUser({ existingLinkedNickKey: 'myuser', currentNickKey: 'myuser' }),
    { ok: true },
  );
  assert.deepEqual(checkCanLinkUidToUser({ currentNickKey: 'myuser' }), { ok: true });
});
