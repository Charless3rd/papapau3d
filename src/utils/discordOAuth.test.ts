import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDiscordAuthorizeUrl,
  formatDiscordProfile,
  isTrustedOAuthMessageOrigin,
  normalizeSafeOrigin,
  resolveDiscordRedirectUri,
  sanitizeDiscordState,
} from './discordOAuth';

test('normalizeSafeOrigin accepts https and local http, rejects unsafe schemes', () => {
  assert.equal(normalizeSafeOrigin('https://papapau3d.onrender.com/login'), 'https://papapau3d.onrender.com');
  assert.equal(normalizeSafeOrigin('http://localhost:3000/test'), 'http://localhost:3000');
  assert.equal(normalizeSafeOrigin('http://127.0.0.1:3000'), 'http://127.0.0.1:3000');
  assert.equal(normalizeSafeOrigin('http://evil.com'), '');
  assert.equal(normalizeSafeOrigin('javascript:alert(1)'), '');
});

test('resolveDiscordRedirectUri prioritizes explicit env, then requestOrigin, then appUrl', () => {
  assert.equal(
    resolveDiscordRedirectUri({
      explicitRedirectUri: 'https://papapau3d.onrender.com/api/auth/discord/callback/',
      requestOrigin: 'http://localhost:3000',
      appUrl: 'https://ais-dev.run.app',
    }),
    'https://papapau3d.onrender.com/api/auth/discord/callback',
  );
  assert.equal(
    resolveDiscordRedirectUri({
      requestOrigin: 'https://ais-dev-test.us-east5.run.app',
      appUrl: 'http://localhost:3000',
    }),
    'https://ais-dev-test.us-east5.run.app/api/auth/discord/callback',
  );
  assert.equal(
    resolveDiscordRedirectUri({
      requestOrigin: 'javascript:alert(1)',
      appUrl: 'https://ais-pre-test.us-east5.run.app/',
    }),
    'https://ais-pre-test.us-east5.run.app/api/auth/discord/callback',
  );
});

test('buildDiscordAuthorizeUrl builds valid Discord OAuth2 URL with identify and email scopes', () => {
  const url = buildDiscordAuthorizeUrl({
    clientId: '123456789012345678',
    redirectUri: 'https://papapau3d.onrender.com/api/auth/discord/callback',
    state: 'abcdefghijklmnop123456',
  });
  const parsed = new URL(url);
  assert.equal(parsed.origin, 'https://discord.com');
  assert.equal(parsed.pathname, '/oauth2/authorize');
  assert.equal(parsed.searchParams.get('client_id'), '123456789012345678');
  assert.equal(
    parsed.searchParams.get('redirect_uri'),
    'https://papapau3d.onrender.com/api/auth/discord/callback',
  );
  assert.equal(parsed.searchParams.get('response_type'), 'code');
  assert.equal(parsed.searchParams.get('scope'), 'identify email');
  assert.equal(parsed.searchParams.get('state'), 'abcdefghijklmnop123456');
});

test('sanitizeDiscordState validates URL-safe state length and characters', () => {
  assert.equal(sanitizeDiscordState('validState_1234-ABCD'), 'validState_1234-ABCD');
  assert.equal(sanitizeDiscordState('short'), '');
  assert.equal(sanitizeDiscordState('bad<script>state123456'), '');
});

test('formatDiscordProfile sanitizes display names and rejects invalid Discord IDs', () => {
  assert.equal(formatDiscordProfile({ id: 'not-a-snowflake' }), null);
  assert.deepEqual(
    formatDiscordProfile({
      id: '987654321098765432',
      global_name: '  <Nick>\nGamer_SuperLongName123  ',
      username: 'nick',
      email: 'nick@example.com',
      verified: true,
    }),
    {
      id: '987654321098765432',
      displayName: 'NickGamer_SuperLon',
      email: 'nick@example.com',
      emailVerified: true,
    },
  );
});

test('isTrustedOAuthMessageOrigin allows same origin, configured server, .run.app, and localhost', () => {
  assert.equal(
    isTrustedOAuthMessageOrigin(
      'https://papapau3d.onrender.com',
      'https://papapau3d.onrender.com',
    ),
    true,
  );
  assert.equal(
    isTrustedOAuthMessageOrigin(
      'https://ais-dev-abc.us-east5.run.app',
      'https://ais-dev-abc.us-east5.run.app',
    ),
    true,
  );
  assert.equal(
    isTrustedOAuthMessageOrigin('https://evil.example.com', 'https://papapau3d.onrender.com'),
    false,
  );
});
