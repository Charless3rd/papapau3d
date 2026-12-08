import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import type { Request, Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { MongoClient } from 'mongodb';
import { getApp, getApps, initializeApp as initFirebaseAdminApp } from 'firebase-admin/app';
import { getAuth as getFirebaseAdminAuth, type DecodedIdToken } from 'firebase-admin/auth';
import {
  ADMIN_ABUSE_EVENTS,
  GLOBAL_THEME_EVENTS,
  type ActiveGlobalThemeState,
  type ActiveRoomEvent,
  type GlobalThemeId,
} from './src/game/adminAbuseEvents.ts';
import {
  ADMIN_MP_OPTIONS,
  OWNER_MP_OPTIONS,
  type AnnouncementAudience,
  type RoomTier,
} from './src/game/panelActions.ts';
import {
  CUSTOM_SKIN_ID,
  sanitizeCustomSkinConfig,
  type CustomSkinConfig,
} from './src/game/customSkin.ts';
import { SKIN_CATALOG } from './src/game/skins.ts';
import { KRATOS_WEAPON_ORDER, isKratosSkin, type KratosWeaponId } from './src/game/kratos.ts';
import type { BossVisualKind, NetBossState } from './src/game/types.ts';
import { ADMIN_WEAPON_INDEX, REGULAR_WEAPON_MAX_INDEX, WEAPONS } from './src/game/weapons.ts';
import {
  DISCORD_TOKEN_URL,
  DISCORD_USER_URL,
  buildDiscordAuthorizeUrl,
  formatDiscordProfile,
  resolveDiscordRedirectUri,
  sanitizeDiscordState,
} from './src/utils/discordOAuth.ts';
import {
  checkCanLinkUidToUser,
  extractLinkedProvidersSummary,
  normalizeUserLinkedProviders,
  resolveProviderForAccountLink,
  resolveProviderFromFirebaseSignIn,
  sanitizeLinkLabel,
  type LinkedProviderRecord,
  type LinkedProvidersSummary,
} from './src/utils/accountLinks.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HALF_WORLD = 320;
const MAX_ROOMS = 64;
const MAX_PLAYERS_PER_ROOM = 16;
const SUPER_OWNER_NICK = 'PapadorMaster';
const SUPER_OWNER_KEY = 'papadormaster';
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'accounts.json');
const SESSION_COOKIE = 'papapau_sid';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function resolveFirebaseProjectId(): string {
  const candidates = [
    path.resolve(__dirname, 'firebase-applet-config.json'),
    path.resolve(__dirname, '..', 'firebase-applet-config.json'),
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { projectId?: string };
        if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
          return parsed.projectId;
        }
      }
    } catch {
      // Ignore malformed config file
    }
  }
  const envPid = (process.env.FIREBASE_PROJECT_ID || '').trim();
  return envPid && envPid !== 'remixed-project-id' ? envPid : '';
}

const FIREBASE_PROJECT_ID = resolveFirebaseProjectId();
const firebaseAdminApp = FIREBASE_PROJECT_ID
  ? getApps().length
    ? getApp()
    : initFirebaseAdminApp({ projectId: FIREBASE_PROJECT_ID })
  : null;
const firebaseAdminAuth = firebaseAdminApp ? getFirebaseAdminAuth(firebaseAdminApp) : null;

type ServerOAuthProvider = 'google' | 'github' | 'facebook' | 'discord';

function mapFirebaseSignInProvider(signInProvider?: string): ServerOAuthProvider {
  if (signInProvider === 'github.com') return 'github';
  if (signInProvider === 'facebook.com') return 'facebook';
  return 'google';
}

async function verifyGoogleIdToken(idToken: unknown): Promise<DecodedIdToken | null> {
  if (!firebaseAdminAuth || typeof idToken !== 'string' || idToken.trim().length < 20) {
    return null;
  }
  try {
    const decoded = await firebaseAdminAuth.verifyIdToken(idToken.trim());
    if (!decoded.uid) {
      return null;
    }
    const signInProvider = decoded.firebase?.sign_in_provider;
    const isSocialProvider =
      signInProvider === 'github.com' || signInProvider === 'facebook.com';
    if (!isSocialProvider) {
      if (typeof decoded.email !== 'string' || !decoded.email.trim() || decoded.email_verified !== true) {
        return null;
      }
    }
    return decoded;
  } catch (err) {
    console.warn('[Auth] verifyIdToken failed:', (err as Error)?.message || err);
    return null;
  }
}

const PHASE_THRESHOLDS: Array<{ phase: GamePhase; meters: number }> = [
  { phase: 20, meters: 500000 },
  { phase: 19, meters: 300000 },
  { phase: 18, meters: 230000 },
  { phase: 17, meters: 180000 },
  { phase: 16, meters: 140000 },
  { phase: 15, meters: 110000 },
  { phase: 14, meters: 85000 },
  { phase: 13, meters: 65000 },
  { phase: 12, meters: 48000 },
  { phase: 11, meters: 35000 },
  { phase: 10, meters: 25000 },
  { phase: 9, meters: 18000 },
  { phase: 8, meters: 12000 },
  { phase: 7, meters: 8000 },
  { phase: 6, meters: 5000 },
  { phase: 5, meters: 2500 },
  { phase: 4, meters: 1000 },
  { phase: 3, meters: 500 },
  { phase: 2, meters: 100 },
  { phase: 1, meters: 1 },
];

type GamePhase =
  | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
  | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20;

const LOOT_ITEMS = ['medkit', 'burger', 'ammo_crate', 'relic_fang', 'relic_crown'] as const;
const KRATOS_UPGRADE_ITEMS = ['chama_congelada', 'chama_caos', 'vento_draupnir', 'essencia_olimpo'] as const;
const PLAYER_PALETTE = [
  { hex: 0x34d399, css: '#34d399' },
  { hex: 0x38bdf8, css: '#38bdf8' },
  { hex: 0xfacc15, css: '#facc15' },
  { hex: 0xc084fc, css: '#c084fc' },
  { hex: 0xfb7185, css: '#fb7185' },
  { hex: 0xf97316, css: '#f97316' },
  { hex: 0xa3e635, css: '#a3e635' },
  { hex: 0x2dd4bf, css: '#2dd4bf' },
];

type ItemId = (typeof LOOT_ITEMS)[number] | (typeof KRATOS_UPGRADE_ITEMS)[number];

interface StoredUser {
  nick: string;
  nickKey: string;
  salt: string;
  hash: string;
  googleUid?: string;
  googleEmail?: string;
  linkedProviders?: Partial<Record<ServerOAuthProvider, LinkedProviderRecord>>;
  createdAt: number;
}

interface StoredSession {
  tokenHash: string;
  nickKey: string;
  expiresAt: number;
}

interface StoredRankEntry {
  nick: string;
  nickKey: string;
  bestMeters: number;
  bestKills: number;
  games: number;
  seconds: number;
  updatedAt: number;
}

interface AccountStore {
  users: Record<string, StoredUser>;
  googleLinks: Record<string, string>;
  adminNicks: string[];
  ownerNicks: string[];
  sessions: Record<string, StoredSession>;
  ranking: Record<string, StoredRankEntry>;
  activeGlobalTheme?: ActiveGlobalThemeState | null;
}

interface ServerChatMessage {
  id: string;
  senderId: string;
  name: string;
  colorCss: string;
  isAdmin: boolean;
  isOwner: boolean;
  text: string;
  ts: number;
}

interface ServerPlayer {
  id: string;
  name: string;
  skinId: string;
  customSkin?: CustomSkinConfig;
  isAdmin: boolean;
  isOwner: boolean;
  colorHex: number;
  colorCss: string;
  x: number;
  y: number;
  z: number;
  facingAngle: number;
  aimAngle: number;
  meters: number;
  hp: number;
  maxHp: number;
  phase: GamePhase;
  kills: number;
  eaten: number;
  weaponIndex: number;
  kratosWeapon?: KratosWeaponId;
  kratosLevel?: number;
  walkSpeed: number;
  biteTimer: number;
  furyActive: boolean;
  shieldActive: boolean;
  godMode: boolean;
  lentAdminMinigun?: boolean;
  alive: boolean;
  respawnAt: number;
  frozenUntil: number;
  lastShotAt: number;
  lastHitAt: number;
  lastChatAt: number;
  ws: WebSocket;
}

interface ServerLoot {
  id: string;
  x: number;
  z: number;
  itemId: ItemId;
}

interface ServerBossState {
  id: string;
  name: string;
  bossKind: BossVisualKind;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  x: number;
  z: number;
  facingAngle: number;
  colorHex: number;
  phaseAccentHex?: number;
  isExuBolinha: boolean;
  isLakersCrow: boolean;
  rewardMeters: number;
  attackTimer: number;
  chargeTimer: number;
  contactTimer: number;
  lastHitAt: number;
}

interface ServerBossShot {
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  radius: number;
  life: number;
}

interface RoomState {
  code: string;
  title: string;
  visibility: 'public' | 'private';
  roomTier: RoomTier;
  roomLocked: boolean;
  slowChat: boolean;
  fastRespawn: boolean;
  hostName: string;
  kickedNicks: Map<string, number>;
  worldSeed: number;
  players: Map<string, ServerPlayer>;
  loots: ServerLoot[];
  boss: ServerBossState | null;
  bossShots: ServerBossShot[];
  activeEvent: ActiveRoomEvent | null;
  freeAdminUntil: number;
  chatHistory: ServerChatMessage[];
  mutedIds: Set<string>;
  colorCursor: number;
  createdAt: number;
  pvpEnabled: boolean;
  damageMult: number;
  speedArena: boolean;
  lowGravity: boolean;
  vampirePvp: boolean;
  chatMutedAll: boolean;
}

interface SocketMeta {
  playerId: string | null;
  roomCode: string | null;
  isAlive: boolean;
  authedNick: string | null;
  isAdmin: boolean;
  isOwner: boolean;
  isSuperOwner?: boolean;
}

const rooms = new Map<string, RoomState>();
const socketMeta = new WeakMap<WebSocket, SocketMeta>();

const GLOBAL_THEME_MAP = new Map(GLOBAL_THEME_EVENTS.map((t) => [t.id, t]));

const MONGODB_URI = process.env.MONGODB_URI || '';
const MONGO_OPTS = { serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000 };
let mongoClient: MongoClient | null = MONGODB_URI ? new MongoClient(MONGODB_URI, MONGO_OPTS) : null;
let mongoCol: any = null;

function createEmptyStore(): AccountStore {
  return {
    users: {},
    googleLinks: {},
    adminNicks: [],
    ownerNicks: [],
    sessions: {},
    ranking: {},
    activeGlobalTheme: null,
  };
}

let accountStore: AccountStore = createEmptyStore();

function backfillGoogleLinks(users: Record<string, StoredUser>, links: Record<string, string>): Record<string, string> {
  const out = { ...links };
  for (const [nickKey, u] of Object.entries(users)) {
    if (!u) continue;
    if (typeof u.googleUid === 'string' && u.googleUid && !out[u.googleUid]) {
      out[u.googleUid] = nickKey;
    }
    const normalized = normalizeUserLinkedProviders(u);
    for (const rec of Object.values(normalized)) {
      if (rec?.uid && !out[rec.uid]) {
        out[rec.uid] = nickKey;
      }
    }
  }
  return out;
}

function parseStoredData(parsed: Partial<AccountStore>): AccountStore {
  const savedTheme = parsed.activeGlobalTheme;
  const validTheme =
    savedTheme && typeof savedTheme === 'object' && GLOBAL_THEME_MAP.has(savedTheme.id)
      ? savedTheme
      : null;
  const users = parsed.users && typeof parsed.users === 'object' ? parsed.users : {};
  const rawLinks = parsed.googleLinks && typeof parsed.googleLinks === 'object' ? parsed.googleLinks : {};
  return {
    users,
    googleLinks: backfillGoogleLinks(users, rawLinks),
    adminNicks: Array.isArray(parsed.adminNicks) ? parsed.adminNicks : [],
    ownerNicks: Array.isArray(parsed.ownerNicks) ? parsed.ownerNicks : [],
    sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
    ranking: parsed.ranking && typeof parsed.ranking === 'object' ? parsed.ranking : {},
    activeGlobalTheme: validTheme,
  };
}

// Conecta no Mongo e carrega os dados. Se ja existiam dados em memoria
// (servidor ficou sem Mongo por um tempo), eles sao mesclados com o banco.
async function connectAndLoadMongo(): Promise<void> {
  if (!mongoClient) return;
  await mongoClient.connect();
  const col = mongoClient.db('papapau').collection('store');
  const doc = await col.findOne({ _id: 'main_store' as any });
  if (doc && doc.data) {
    const fromDb = parseStoredData(doc.data as Partial<AccountStore>);
    const mem = accountStore;
    const union = (a: string[], b: string[]) => {
      const seen = new Set(a.map((n) => normalizeNickKey(n)));
      return [...a, ...b.filter((n) => !seen.has(normalizeNickKey(n)))];
    };
    const mergedUsers = { ...mem.users, ...fromDb.users };
    accountStore = {
      users: mergedUsers,
      googleLinks: backfillGoogleLinks(mergedUsers, { ...mem.googleLinks, ...fromDb.googleLinks }),
      adminNicks: union(fromDb.adminNicks, mem.adminNicks),
      ownerNicks: union(fromDb.ownerNicks, mem.ownerNicks),
      sessions: { ...mem.sessions, ...fromDb.sessions },
      ranking: { ...mem.ranking, ...fromDb.ranking },
      activeGlobalTheme: fromDb.activeGlobalTheme ?? mem.activeGlobalTheme,
    };
    mongoCol = col;
    console.log('Contas carregadas do MongoDB com sucesso!');
  } else {
    mongoCol = col;
    await col.updateOne(
      { _id: 'main_store' as any },
      { $set: { data: accountStore } },
      { upsert: true }
    );
    console.log('Novo banco criado no MongoDB!');
  }
}

let mongoRetryTimer: NodeJS.Timeout | null = null;
function scheduleMongoRetry(): void {
  if (mongoRetryTimer || !MONGODB_URI) return;
  mongoRetryTimer = setTimeout(async () => {
    mongoRetryTimer = null;
    try {
      try { await mongoClient?.close(); } catch {}
      mongoClient = new MongoClient(MONGODB_URI, MONGO_OPTS);
      await connectAndLoadMongo();
      console.log('[Mongo] Reconectado em segundo plano. Persistencia ativa.');
      saveStore();
    } catch (err) {
      console.warn('[Mongo] Reconexao falhou, tentando de novo em 30s:', (err as Error)?.message || err);
      scheduleMongoRetry();
    }
  }, 30000);
}

async function initMongoStore(): Promise<void> {
  if (!mongoClient) {
    console.warn('MONGODB_URI nao configurada! Usando memoria temporaria.');
    return;
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await connectAndLoadMongo();
      return;
    } catch (err) {
      console.warn(`[Mongo] Tentativa ${attempt}/3 falhou:`, (err as Error)?.message || err);
      mongoCol = null;
      if (attempt < 3) {
        try { await mongoClient?.close(); } catch {}
        mongoClient = new MongoClient(MONGODB_URI, MONGO_OPTS);
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    }
  }
  console.error('[Mongo] Sem conexao. Rodando em memoria e tentando reconectar em segundo plano.');
  scheduleMongoRetry();
}

async function persistStoreNow(): Promise<void> {
  if (!mongoCol) return;
  try {
    await mongoCol.updateOne(
      { _id: 'main_store' as any },
      { $set: { data: accountStore } },
      { upsert: true }
    );
  } catch (err) {
    console.error('Erro ao salvar no MongoDB:', err);
  }
}

let saveTimeout: NodeJS.Timeout | null = null;
function saveStore(): void {
  const now = Date.now();
  for (const [k, s] of Object.entries(accountStore.sessions)) {
    if (!s || s.expiresAt <= now) delete accountStore.sessions[k];
  }
  if (!mongoCol) return;
  // Se ja ha um save agendado, ele vai gravar o estado mais recente.
  if (saveTimeout) return;
  saveTimeout = setTimeout(() => {
    saveTimeout = null;
    void persistStoreNow();
  }, 300);
}

// Grava imediatamente o que estiver pendente (usado ao desligar o servidor).
async function flushStore(): Promise<void> {
  if (saveTimeout) {
    clearTimeout(saveTimeout);
    saveTimeout = null;
  }
  await persistStoreNow();
}

function normalizeNickKey(raw: string): string {
  return raw.trim().toLowerCase();
}

function sanitizeNickInput(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 18);
}

function isSuperOwner(nickKey: string): boolean {
  return Boolean(nickKey && nickKey === SUPER_OWNER_KEY);
}

function getEnvOwnerKeys(): string[] {
  const raw = process.env.OWNER_NICKS || '';
  return raw
    .split(',')
    .map((s) => normalizeNickKey(s))
    .filter((s) => s.length > 0);
}

function getEffectiveOwnerList(): string[] {
  const combined = new Map<string, string>();
  combined.set(SUPER_OWNER_KEY, SUPER_OWNER_NICK);
  for (const n of accountStore.ownerNicks) {
    const k = normalizeNickKey(n);
    if (k && !combined.has(k)) combined.set(k, n);
  }
  for (const k of getEnvOwnerKeys()) {
    if (!combined.has(k)) combined.set(k, k);
  }
  return Array.from(combined.values());
}

function isNickOwner(nickKey: string): boolean {
  if (!nickKey) return false;
  if (isSuperOwner(nickKey)) return true;
  if (getEnvOwnerKeys().includes(nickKey)) return true;
  return accountStore.ownerNicks.some((n) => normalizeNickKey(n) === nickKey);
}

function getEnvAdminKeys(): string[] {
  const raw = process.env.ADMIN_NICKS || '';
  return raw
    .split(',')
    .map((s) => normalizeNickKey(s))
    .filter((s) => s.length > 0);
}

function getEffectiveAdminList(): string[] {
  const combined = new Map<string, string>();
  for (const n of accountStore.adminNicks) {
    const k = normalizeNickKey(n);
    if (k && !isNickOwner(k)) combined.set(k, n);
  }
  for (const k of getEnvAdminKeys()) {
    if (!isNickOwner(k) && !combined.has(k)) combined.set(k, k);
  }
  return Array.from(combined.values());
}

function isNickAdmin(nickKey: string): boolean {
  if (!nickKey) return false;
  if (isNickOwner(nickKey)) return true;
  if (getEnvAdminKeys().includes(nickKey)) return true;
  return accountStore.adminNicks.some((n) => normalizeNickKey(n) === nickKey);
}

function isNickStaff(nickKey: string): boolean {
  return isNickOwner(nickKey) || isNickAdmin(nickKey);
}

function purgeAdminFromRanking(nickKey: string): boolean {
  if (nickKey && accountStore.ranking[nickKey]) {
    delete accountStore.ranking[nickKey];
    return true;
  }
  return false;
}

function updateNormalPlayerRanking(
  nick: string,
  opts: { meters?: number; kills?: number; addGames?: number; addSeconds?: number },
): boolean {
  const nickKey = normalizeNickKey(nick);
  if (!nickKey || isNickStaff(nickKey)) {
    purgeAdminFromRanking(nickKey);
    return false;
  }
  const existing = accountStore.ranking[nickKey] ?? {
    nick,
    nickKey,
    bestMeters: 0,
    bestKills: 0,
    games: 0,
    seconds: 0,
    updatedAt: Date.now(),
  };
  existing.nick = nick;
  existing.nickKey = nickKey;
  if (typeof opts.meters === 'number' && Number.isFinite(opts.meters)) {
    const cleanMeters = Number(clamp(opts.meters, 0, 500000).toFixed(1));
    existing.bestMeters = Math.max(existing.bestMeters, cleanMeters);
  }
  if (typeof opts.kills === 'number' && Number.isFinite(opts.kills)) {
    const cleanKills = Math.floor(clamp(opts.kills, 0, 99999));
    existing.bestKills = Math.max(existing.bestKills, cleanKills);
  }
  if (typeof opts.addGames === 'number' && opts.addGames > 0) {
    existing.games += Math.floor(clamp(opts.addGames, 0, 10));
  }
  if (typeof opts.addSeconds === 'number' && opts.addSeconds > 0) {
    existing.seconds += Math.floor(clamp(opts.addSeconds, 0, 86400));
  }
  existing.updatedAt = Date.now();
  accountStore.ranking[nickKey] = existing;
  return true;
}

function getPublicRankingList() {
  return Object.values(accountStore.ranking)
    .filter((entry) => entry && entry.nick && !isNickStaff(entry.nickKey))
    .map((entry) => ({
      name: entry.nick,
      bestMeters: Number(entry.bestMeters.toFixed(1)),
      bestKills: entry.bestKills,
      games: entry.games,
      seconds: entry.seconds,
    }))
    .sort((a, b) => b.bestMeters - a.bestMeters || b.bestKills - a.bestKills);
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyPassword(password: string, saltHex: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(password, saltHex, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function sha256Hex(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = decodeURIComponent(part.slice(eq + 1).trim());
    out[key] = val;
  }
  return out;
}

interface PublicAuthUser {
  nick: string;
  isAdmin: boolean;
  isOwner: boolean;
  isSuperOwner: boolean;
  googleEmail: string | null;
  hasGoogle: boolean;
  linkedProviders: LinkedProvidersSummary;
}

function buildPublicAuthUser(user: StoredUser, fallbackEmail?: string | null): PublicAuthUser {
  const linkedProviders = extractLinkedProvidersSummary(user);
  const hasAnySocial = Object.keys(linkedProviders).length > 0 || Boolean(user.googleUid);
  return {
    nick: user.nick,
    isAdmin: isNickAdmin(user.nickKey),
    isOwner: isNickOwner(user.nickKey),
    isSuperOwner: isSuperOwner(user.nickKey),
    googleEmail: user.googleEmail ?? fallbackEmail ?? null,
    hasGoogle: hasAnySocial,
    linkedProviders,
  };
}

function attachProviderLinkToUser(
  user: StoredUser,
  provider: ServerOAuthProvider,
  uid: string,
  label?: string,
): void {
  const normalized = normalizeUserLinkedProviders(user);
  const cleanLabel = sanitizeLinkLabel(label);
  normalized[provider] = {
    uid,
    ...(cleanLabel ? { label: cleanLabel } : {}),
    linkedAt: Date.now(),
  };
  user.linkedProviders = normalized;
  accountStore.googleLinks[uid] = user.nickKey;
  if (!user.googleUid) {
    user.googleUid = uid;
  }
  if (cleanLabel && cleanLabel.includes('@') && !user.googleEmail) {
    user.googleEmail = cleanLabel;
  }
}

function getSessionUserFromToken(token: unknown): (PublicAuthUser & { nickKey: string }) | null {
  if (typeof token !== 'string' || token.length < 16) return null;
  const tokenHash = sha256Hex(token);
  const sess = accountStore.sessions[tokenHash];
  if (!sess || sess.expiresAt <= Date.now()) {
    if (sess) {
      delete accountStore.sessions[tokenHash];
      saveStore();
    }
    return null;
  }
  const user = accountStore.users[sess.nickKey];
  if (!user) return null;
  return {
    ...buildPublicAuthUser(user),
    nickKey: user.nickKey,
  };
}

function getBearerTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const m = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return m ? m[1].trim() : null;
}

function getSessionUserFromCookieHeader(
  cookieHeader: string | undefined,
): (PublicAuthUser & { nickKey: string }) | null {
  const cookies = parseCookies(cookieHeader);
  return getSessionUserFromToken(cookies[SESSION_COOKIE]);
}

function getSessionUserFromRequest(req: Request): (PublicAuthUser & { nickKey: string }) | null {
  const bearer = getBearerTokenFromHeader(req.headers.authorization);
  if (bearer) {
    const byBearer = getSessionUserFromToken(bearer);
    if (byBearer) return byBearer;
  }
  return getSessionUserFromCookieHeader(req.headers.cookie);
}

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const xfProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return xfProto === 'https';
}

function setSessionCookie(req: Request, res: Response, rawToken: string): void {
  const secure = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (secure) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  const attrs = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (secure) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function isTrustedNativeOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol === 'capacitor:' || parsed.protocol === 'ionic:' || parsed.protocol === 'app:') {
      return true;
    }
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function verifyMutationRequest(req: Request): boolean {
  const xrw = req.headers['x-requested-with'];
  const origin = req.headers.origin;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host && !(isTrustedNativeOrigin(origin) && xrw === 'XMLHttpRequest')) {
        return false;
      }
    } catch {
      return false;
    }
  }
  return xrw === 'XMLHttpRequest' || Boolean(origin && host);
}

function sanitizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return 'ARENA1';
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16);
  return cleaned.length >= 2 ? cleaned : 'ARENA1';
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Papa-Pau';
  const cleaned = raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 18);
  return cleaned.length >= 1 ? cleaned : 'Papa-Pau';
}

function clamp(v: number, min: number, max: number): number {
  return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min;
}

function createLootEntry(): ServerLoot {
  return {
    id: crypto.randomUUID(),
    x: Number(((Math.random() - 0.5) * 520).toFixed(2)),
    z: Number(((Math.random() - 0.5) * 520).toFixed(2)),
    itemId: LOOT_ITEMS[Math.floor(Math.random() * LOOT_ITEMS.length)],
  };
}

function sanitizeChatText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 160);
}

function sanitizeRoomTitle(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 32);
}

function sanitizeRoomTier(raw: unknown): RoomTier {
  if (raw === 'especial' || raw === 'vip' || raw === 'evento') return raw;
  return 'normal';
}

function getRoomSettingsPayload(room: RoomState) {
  const freeAdminActive = room.freeAdminUntil > Date.now();
  return {
    pvpEnabled: room.pvpEnabled,
    damageMult: room.damageMult,
    speedArena: room.speedArena,
    lowGravity: room.lowGravity,
    vampirePvp: room.vampirePvp,
    chatMutedAll: room.chatMutedAll,
    visibility: room.visibility,
    roomTier: room.roomTier,
    roomLocked: room.roomLocked,
    slowChat: room.slowChat,
    fastRespawn: room.fastRespawn,
    hostName: room.hostName,
    title: room.title,
    activeEvent: room.activeEvent,
    globalTheme: accountStore.activeGlobalTheme ?? null,
    freeAdminActive,
    freeAdminEndsAt: freeAdminActive ? room.freeAdminUntil : 0,
  };
}

function serializeBoss(b: ServerBossState | null): NetBossState | null {
  if (!b) return null;
  return {
    id: b.id,
    name: b.name,
    bossKind: b.bossKind,
    hp: Math.max(0, Math.round(b.hp)),
    maxHp: Math.round(b.maxHp),
    radius: b.radius,
    x: Number(b.x.toFixed(2)),
    z: Number(b.z.toFixed(2)),
    facingAngle: Number(b.facingAngle.toFixed(3)),
    chargeActive: b.chargeTimer > 0,
    colorHex: b.colorHex,
    phaseAccentHex: b.phaseAccentHex,
    isExuBolinha: b.isExuBolinha,
    isLakersCrow: b.isLakersCrow,
  };
}

const MP_BOSS_PRESETS: Record<
  string,
  {
    name: string;
    bossKind: BossVisualKind;
    hp: number;
    radius: number;
    speed: number;
    colorHex: number;
    phaseAccentHex?: number;
    isExuBolinha: boolean;
    isLakersCrow: boolean;
    rewardMeters: number;
  }
> = {
  own_m_boss_crow: {
    name: 'CORVO DOS LAKERS #67',
    bossKind: 'lakers_crow',
    hp: 3600,
    radius: 9.0,
    speed: 18,
    colorHex: 0x552583,
    isExuBolinha: false,
    isLakersCrow: true,
    rewardMeters: 25,
  },
  own_m_boss_exu: {
    name: 'CHEFÃO FINAL: EXU BOLINHA',
    bossKind: 'exu_bolinha',
    hp: 5400,
    radius: 10.0,
    speed: 19,
    colorHex: 0x0c0c0e,
    isExuBolinha: true,
    isLakersCrow: false,
    rewardMeters: 35,
  },
  own_m_boss_forest: {
    name: 'CAÇADOR ALFA DA FLORESTA',
    bossKind: 'forest_alpha',
    hp: 2800,
    radius: 8.5,
    speed: 16.5,
    colorHex: 0x34d399,
    isExuBolinha: false,
    isLakersCrow: false,
    rewardMeters: 20,
  },
  own_m_boss_general: {
    name: 'GENERAL COMANDANTE',
    bossKind: 'general',
    hp: 4200,
    radius: 9.2,
    speed: 17,
    colorHex: 0xfacc15,
    isExuBolinha: false,
    isLakersCrow: false,
    rewardMeters: 28,
  },
  own_m_boss_kaiju: {
    name: 'KAIJU DESTRUIDOR',
    bossKind: 'kaiju',
    hp: 7500,
    radius: 11.5,
    speed: 18.5,
    colorHex: 0xc084fc,
    isExuBolinha: false,
    isLakersCrow: false,
    rewardMeters: 45,
  },
  own_m_boss_el_rubio: {
    name: 'BARÃO EL RUBIO',
    bossKind: 'el_rubio',
    hp: 5800,
    radius: 9.5,
    speed: 19,
    colorHex: 0x38bdf8,
    isExuBolinha: false,
    isLakersCrow: false,
    rewardMeters: 35,
  },
  own_m_boss_magma: {
    name: 'TITÃ DE MAGMA',
    bossKind: 'magma_titan',
    hp: 8200,
    radius: 11.2,
    speed: 18,
    colorHex: 0xf97316,
    isExuBolinha: false,
    isLakersCrow: false,
    rewardMeters: 50,
  },
  own_m_boss_cosmic: {
    name: 'IMPERADOR SOMBRIO',
    bossKind: 'cosmic_emperor',
    hp: 9500,
    radius: 11.5,
    speed: 20,
    colorHex: 0x818cf8,
    isExuBolinha: false,
    isLakersCrow: false,
    rewardMeters: 55,
  },
  own_m_boss_exu_omega: {
    name: 'EXU SUPREMO OMEGA',
    bossKind: 'exu_omega',
    hp: 12000,
    radius: 12.0,
    speed: 21,
    colorHex: 0xef4444,
    phaseAccentHex: 0xef4444,
    isExuBolinha: false,
    isLakersCrow: false,
    rewardMeters: 75,
  },
  own_m_boss_zeus: {
    name: 'ZEUS, REI DO OLIMPO',
    bossKind: 'zeus',
    hp: 16000,
    radius: 13.0,
    speed: 22,
    colorHex: 0xfef08a,
    isExuBolinha: false,
    isLakersCrow: false,
    rewardMeters: 100,
  },
};

function getOrCreateRoom(
  rawCode: unknown,
  createOpts?: { visibility?: 'public' | 'private'; roomTier?: RoomTier; title?: string; hostName?: string },
): RoomState | null {
  const code = sanitizeRoomCode(rawCode);
  let room = rooms.get(code);
  if (!room) {
    if (rooms.size >= MAX_ROOMS) return null;
    const loots: ServerLoot[] = [];
    for (let i = 0; i < 14; i++) loots.push(createLootEntry());
    room = {
      code,
      title: sanitizeRoomTitle(createOpts?.title) || `Arena ${code}`,
      visibility: createOpts?.visibility === 'private' ? 'private' : 'public',
      roomTier: sanitizeRoomTier(createOpts?.roomTier),
      roomLocked: false,
      slowChat: false,
      fastRespawn: false,
      hostName: sanitizeName(createOpts?.hostName || 'Anfitrião'),
      kickedNicks: new Map(),
      worldSeed: crypto.randomInt(100000, 9999999),
      players: new Map(),
      loots,
      boss: null,
      bossShots: [],
      activeEvent: null,
      freeAdminUntil: 0,
      chatHistory: [],
      mutedIds: new Set(),
      colorCursor: 0,
      createdAt: Date.now(),
      pvpEnabled: true,
      damageMult: 1,
      speedArena: false,
      lowGravity: false,
      vampirePvp: false,
      chatMutedAll: false,
    };
    rooms.set(code, room);
  }
  return room;
}

const VALID_SKIN_IDS = new Set(SKIN_CATALOG.map((skin) => skin.id));
const VALID_KRATOS_WEAPON_IDS = new Set<string>(KRATOS_WEAPON_ORDER);

function sanitizeSkinId(raw: unknown, isOwner = false): string {
  if (typeof raw === 'string') {
    if (isOwner && isKratosSkin(raw)) return raw;
    if (raw === CUSTOM_SKIN_ID || VALID_SKIN_IDS.has(raw)) return raw;
  }
  return 'papa_pau';
}

function sanitizeKratosWeapon(raw: unknown): KratosWeaponId {
  if (typeof raw === 'string' && VALID_KRATOS_WEAPON_IDS.has(raw)) {
    return raw as KratosWeaponId;
  }
  return 'leviathan_axe';
}

function serializePlayer(p: ServerPlayer, room?: RoomState) {
  const freeAdminActive = Boolean(room && room.freeAdminUntil > Date.now());
  const kratosActive = p.isOwner && isKratosSkin(p.skinId);
  return {
    id: p.id,
    name: p.name,
    skinId: p.skinId,
    ...(p.customSkin ? { customSkin: p.customSkin } : {}),
    isAdmin: p.isAdmin || p.isOwner || freeAdminActive,
    isOwner: p.isOwner,
    colorHex: p.colorHex,
    colorCss: p.colorCss,
    x: Number(p.x.toFixed(2)),
    y: Number((p.y || 0).toFixed(2)),
    z: Number(p.z.toFixed(2)),
    facingAngle: Number(p.facingAngle.toFixed(3)),
    aimAngle: Number(p.aimAngle.toFixed(3)),
    meters: Number(p.meters.toFixed(2)),
    hp: Math.round(p.hp),
    maxHp: p.maxHp,
    phase: 1 as GamePhase,
    kills: p.kills,
    eaten: p.eaten,
    weaponIndex: p.weaponIndex,
    ...(kratosActive
      ? {
          kratosWeapon: p.kratosWeapon ?? 'leviathan_axe',
          kratosLevel: p.kratosLevel ?? 1,
        }
      : {}),
    walkSpeed: Number(p.walkSpeed.toFixed(2)),
    biteTimer: Number(p.biteTimer.toFixed(2)),
    furyActive: p.furyActive,
    shieldActive: p.shieldActive,
    alive: p.alive,
    chatMuted: room ? room.mutedIds.has(p.id) : false,
    frozen: Date.now() < p.frozenUntil,
  };
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: RoomState, payload: unknown, excludeId?: string): void {
  const encoded = JSON.stringify(payload);
  for (const p of room.players.values()) {
    if (excludeId && p.id === excludeId) continue;
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(encoded);
    }
  }
}

function removeSocketFromRoom(ws: WebSocket): void {
  const meta = socketMeta.get(ws);
  if (!meta || !meta.roomCode || !meta.playerId) return;
  const room = rooms.get(meta.roomCode);
  if (room) {
    const leaving = room.players.get(meta.playerId);
    room.players.delete(meta.playerId);
    if (leaving) {
      broadcastRoom(room, {
        type: 'room:feed',
        id: crypto.randomUUID(),
        text: `${leaving.name} saiu da arena.`,
        color: '#a1a1aa',
      });
    }
    if (room.players.size === 0) {
      rooms.delete(meta.roomCode);
    }
  }
  meta.playerId = null;
  meta.roomCode = null;
}

async function startServer(): Promise<void> {
  await initMongoStore();
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (origin) {
      let allowed = false;
      try {
        if (new URL(origin).host === host || isTrustedNativeOrigin(origin)) {
          allowed = true;
        }
      } catch {
        allowed = false;
      }
      if (allowed) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      }
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    if (process.env.NODE_ENV !== 'production') {
      res.json({ buildId: 'dev', builtAt: null });
      return;
    }
    const candidates = [
      process.env.DIST_DIR ? path.resolve(process.env.DIST_DIR) : '',
      path.resolve(__dirname, 'dist'),
      path.resolve(__dirname, '..', 'dist'),
    ].filter(Boolean);
    const versionFile = candidates
      .map((dir) => path.join(dir, 'version.json'))
      .find((file) => fs.existsSync(file));
    if (versionFile) {
      try {
        const parsed = JSON.parse(fs.readFileSync(versionFile, 'utf8')) as {
          buildId?: string;
          builtAt?: string;
        };
        res.json({
          buildId: parsed.buildId || 'dev',
          builtAt: parsed.builtAt || null,
        });
        return;
      } catch {
        // Fallback below
      }
    }
    res.json({ buildId: 'dev', builtAt: null });
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values())
      .filter((r) => r.visibility === 'public' && r.players.size > 0)
      .map((r) => ({
        code: r.code,
        title: r.title || `Arena ${r.code}`,
        hostName: r.hostName || Array.from(r.players.values())[0]?.name || 'Anfitrião',
        players: r.players.size,
        maxPlayers: MAX_PLAYERS_PER_ROOM,
        pvpEnabled: r.pvpEnabled,
        damageMult: r.damageMult,
        speedArena: r.speedArena,
        lowGravity: r.lowGravity,
        vampirePvp: r.vampirePvp,
        roomTier: r.roomTier,
        roomLocked: r.roomLocked,
      }))
      .sort((a, b) => b.players - a.players);
    res.json({ rooms: list });
  });

  // Automated Global Ranking (Normal Players Only — Admins & Owners Strictly Excluded)
  app.get('/api/ranking', (_req, res) => {
    res.json({ entries: getPublicRankingList() });
  });

  app.post('/api/ranking/record', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Sessão necessária.' });
      return;
    }
    if (user.isAdmin || user.isOwner) {
      if (purgeAdminFromRanking(user.nickKey)) saveStore();
      res.json({ ok: true, excluded: true, entries: getPublicRankingList() });
      return;
    }
    if (Boolean(req.body?.adminUsed)) {
      res.json({ ok: true, excluded: true, entries: getPublicRankingList() });
      return;
    }

    const meters = Number(req.body?.meters ?? 0);
    const kills = Number(req.body?.kills ?? 0);
    const addSeconds = Number(req.body?.addSeconds ?? 0);
    const completedRun = Boolean(req.body?.completedRun);

    const updated = updateNormalPlayerRanking(user.nick, {
      meters,
      kills,
      addGames: completedRun ? 1 : 0,
      addSeconds,
    });
    if (updated) saveStore();
    res.json({ ok: true, excluded: !updated, entries: getPublicRankingList() });
  });

  // Persistent Browser Account Auth Endpoints
  app.get('/api/auth/me', (req, res) => {
    const user = getSessionUserFromRequest(req);
    const hasAnyAdmin = getEffectiveAdminList().length > 0;
    const hasAnyOwner = getEffectiveOwnerList().length > 0;
    if (!user) {
      res.json({ user: null, hasAnyAdmin, hasAnyOwner });
      return;
    }
    res.json({
      user: {
        nick: user.nick,
        isAdmin: user.isAdmin,
        isOwner: user.isOwner,
        isSuperOwner: user.isSuperOwner,
        googleEmail: user.googleEmail,
        hasGoogle: user.hasGoogle,
        linkedProviders: user.linkedProviders,
      },
      hasAnyAdmin,
      hasAnyOwner,
    });
  });

  app.post('/api/auth/register', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const nick = sanitizeNickInput(req.body?.nick);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (nick.length < 2) {
      res.status(400).json({ error: 'O nick precisa ter pelo menos 2 caracteres.' });
      return;
    }
    if (password.length < 4 || password.length > 64) {
      res.status(400).json({ error: 'A senha precisa ter entre 4 e 64 caracteres.' });
      return;
    }

    const nickKey = normalizeNickKey(nick);
    if (accountStore.users[nickKey]) {
      res.status(409).json({ error: 'Este nick já está cadastrado. Faça login.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    const createdUser: StoredUser = {
      nick,
      nickKey,
      salt,
      hash,
      createdAt: Date.now(),
    };
    accountStore.users[nickKey] = createdUser;

    if (isNickStaff(nickKey)) {
      purgeAdminFromRanking(nickKey);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    accountStore.sessions[sha256Hex(rawToken)] = {
      tokenHash: sha256Hex(rawToken),
      nickKey,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    saveStore();
    setSessionCookie(req, res, rawToken);

    res.status(201).json({
      user: buildPublicAuthUser(createdUser),
      sessionToken: rawToken,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const nick = sanitizeNickInput(req.body?.nick);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const nickKey = normalizeNickKey(nick);
    const user = accountStore.users[nickKey];
    if (!user || !verifyPassword(password, user.salt, user.hash)) {
      res.status(401).json({ error: 'Nick ou senha inválidos.' });
      return;
    }

    if (isNickStaff(nickKey)) {
      purgeAdminFromRanking(nickKey);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    accountStore.sessions[sha256Hex(rawToken)] = {
      tokenHash: sha256Hex(rawToken),
      nickKey,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    saveStore();
    setSessionCookie(req, res, rawToken);

    res.json({
      user: buildPublicAuthUser(user),
      sessionToken: rawToken,
    });
  });

  app.post('/api/auth/google', async (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const decoded = await verifyGoogleIdToken(req.body?.idToken);
    if (!decoded) {
      res.status(401).json({ error: 'Token Google inválido ou expirado. Tente novamente.' });
      return;
    }

    const linkedNickKey = accountStore.googleLinks[decoded.uid];
    const existingUser = linkedNickKey ? accountStore.users[linkedNickKey] : undefined;
    if (existingUser) {
      const provider = resolveProviderFromFirebaseSignIn(decoded.firebase?.sign_in_provider);
      const label = decoded.email || (typeof decoded.name === 'string' ? decoded.name : '');
      attachProviderLinkToUser(existingUser, provider, decoded.uid, label);
      if (isNickStaff(existingUser.nickKey)) {
        purgeAdminFromRanking(existingUser.nickKey);
      }
      const rawToken = crypto.randomBytes(32).toString('hex');
      accountStore.sessions[sha256Hex(rawToken)] = {
        tokenHash: sha256Hex(rawToken),
        nickKey: existingUser.nickKey,
        expiresAt: Date.now() + SESSION_TTL_MS,
      };
      saveStore();
      setSessionCookie(req, res, rawToken);

      res.json({
        status: 'authenticated',
        user: buildPublicAuthUser(existingUser, decoded.email ?? null),
        sessionToken: rawToken,
      });
      return;
    }

    res.json({
      status: 'needs_profile',
      google: {
        email: decoded.email || '',
        displayName: typeof decoded.name === 'string' ? decoded.name : '',
        provider: mapFirebaseSignInProvider(decoded.firebase?.sign_in_provider),
      },
    });
  });

  app.post('/api/auth/google/complete', async (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const rawDiscordToken =
      typeof req.body?.discordToken === 'string' ? req.body.discordToken.trim() : '';
    let verifiedUid = '';
    let verifiedEmail = '';
    let verifiedProvider: ServerOAuthProvider = 'google';
    let verifiedLabel = '';

    if (rawDiscordToken) {
      pruneDiscordMaps();
      const discordRec = pendingDiscordProfiles.get(rawDiscordToken);
      if (!discordRec || discordRec.expiresAt <= Date.now()) {
        pendingDiscordProfiles.delete(rawDiscordToken);
        res.status(401).json({ error: 'Sessão Discord expirada. Entre novamente pelo Discord.' });
        return;
      }
      verifiedUid = discordRec.uid;
      verifiedEmail = discordRec.email;
      verifiedProvider = 'discord';
      verifiedLabel = discordRec.email || discordRec.displayName;
    } else {
      const decoded = await verifyGoogleIdToken(req.body?.idToken);
      if (!decoded) {
        res.status(401).json({ error: 'Sessão Google inválida ou expirada. Faça login novamente.' });
        return;
      }
      verifiedUid = decoded.uid;
      verifiedEmail = decoded.email || '';
      verifiedProvider = resolveProviderFromFirebaseSignIn(decoded.firebase?.sign_in_provider);
      verifiedLabel = verifiedEmail || (typeof decoded.name === 'string' ? decoded.name : '');
    }

    const existingLinkedKey = accountStore.googleLinks[verifiedUid];
    if (existingLinkedKey && accountStore.users[existingLinkedKey]) {
      const existingLinkedUser = accountStore.users[existingLinkedKey];
      attachProviderLinkToUser(existingLinkedUser, verifiedProvider, verifiedUid, verifiedLabel);
      if (rawDiscordToken) pendingDiscordProfiles.delete(rawDiscordToken);
      const rawToken = crypto.randomBytes(32).toString('hex');
      accountStore.sessions[sha256Hex(rawToken)] = {
        tokenHash: sha256Hex(rawToken),
        nickKey: existingLinkedUser.nickKey,
        expiresAt: Date.now() + SESSION_TTL_MS,
      };
      saveStore();
      setSessionCookie(req, res, rawToken);
      res.json({
        user: buildPublicAuthUser(existingLinkedUser, verifiedEmail || null),
        sessionToken: rawToken,
      });
      return;
    }

    const nick = sanitizeNickInput(req.body?.nick);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (nick.length < 2) {
      res.status(400).json({ error: 'O nick precisa ter pelo menos 2 caracteres.' });
      return;
    }
    if (password.length < 4 || password.length > 64) {
      res.status(400).json({ error: 'A senha precisa ter entre 4 e 64 caracteres.' });
      return;
    }

    const nickKey = normalizeNickKey(nick);
    const existingNickUser = accountStore.users[nickKey];
    if (existingNickUser) {
      const normalizedLinks = normalizeUserLinkedProviders(existingNickUser);
      const existingSameProviderUid = normalizedLinks[verifiedProvider]?.uid;
      if (existingSameProviderUid && existingSameProviderUid !== verifiedUid) {
        res.status(409).json({ error: 'Este nick já está vinculado a outra conta desse provedor.' });
        return;
      }
      if (!verifyPassword(password, existingNickUser.salt, existingNickUser.hash)) {
        res.status(409).json({
          error: 'Este nick já está em uso. Escolha outro ou digite a senha atual da conta para vinculá-la.',
        });
        return;
      }
      attachProviderLinkToUser(existingNickUser, verifiedProvider, verifiedUid, verifiedLabel);
    } else {
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashPassword(password, salt);
      const newUser: StoredUser = {
        nick,
        nickKey,
        salt,
        hash,
        createdAt: Date.now(),
      };
      accountStore.users[nickKey] = newUser;
      attachProviderLinkToUser(newUser, verifiedProvider, verifiedUid, verifiedLabel);
    }

    if (rawDiscordToken) {
      pendingDiscordProfiles.delete(rawDiscordToken);
    }

    const savedUser = accountStore.users[nickKey];
    if (isNickStaff(nickKey)) {
      purgeAdminFromRanking(nickKey);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    accountStore.sessions[sha256Hex(rawToken)] = {
      tokenHash: sha256Hex(rawToken),
      nickKey,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    saveStore();
    setSessionCookie(req, res, rawToken);

    res.status(201).json({
      user: buildPublicAuthUser(savedUser, verifiedEmail || null),
      sessionToken: rawToken,
    });
  });

  app.post('/api/auth/link', async (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const sessionUser = getSessionUserFromRequest(req);
    if (!sessionUser) {
      res.status(401).json({ error: 'Faça login na sua conta para vincular outro provedor.' });
      return;
    }
    const storedUser = accountStore.users[sessionUser.nickKey];
    if (!storedUser) {
      res.status(401).json({ error: 'Conta não encontrada.' });
      return;
    }

    const rawDiscordToken =
      typeof req.body?.discordToken === 'string' ? req.body.discordToken.trim() : '';
    let verifiedUid = '';
    let provider: ServerOAuthProvider = 'google';
    let label = '';

    if (rawDiscordToken) {
      pruneDiscordMaps();
      const discordRec = pendingDiscordProfiles.get(rawDiscordToken);
      if (!discordRec || discordRec.expiresAt <= Date.now()) {
        pendingDiscordProfiles.delete(rawDiscordToken);
        res.status(401).json({ error: 'Sessão do Discord expirada. Tente vincular novamente.' });
        return;
      }
      verifiedUid = discordRec.uid;
      provider = 'discord';
      label = discordRec.email || discordRec.displayName;
    } else {
      const decoded = await verifyGoogleIdToken(req.body?.idToken);
      if (!decoded) {
        res.status(401).json({ error: 'Sessão de autenticação inválida ou expirada.' });
        return;
      }
      verifiedUid = decoded.uid;
      provider = resolveProviderForAccountLink({
        signInProvider: decoded.firebase?.sign_in_provider,
        identities: decoded.firebase?.identities,
        requestedProvider: req.body?.provider,
      });
      label = decoded.email || (typeof decoded.name === 'string' ? decoded.name : '');
    }

    const existingOwnerNickKey = accountStore.googleLinks[verifiedUid];
    const check = checkCanLinkUidToUser({
      existingLinkedNickKey: existingOwnerNickKey,
      currentNickKey: storedUser.nickKey,
    });
    if (!check.ok) {
      const otherNick = accountStore.users[existingOwnerNickKey]?.nick || existingOwnerNickKey;
      res.status(409).json({
        error: `Esta conta já está vinculada ao nick "${otherNick}".`,
      });
      return;
    }

    const currentNormalized = normalizeUserLinkedProviders(storedUser);
    const oldProviderEntry = currentNormalized[provider];
    if (
      oldProviderEntry?.uid &&
      oldProviderEntry.uid !== verifiedUid &&
      accountStore.googleLinks[oldProviderEntry.uid] === storedUser.nickKey
    ) {
      delete accountStore.googleLinks[oldProviderEntry.uid];
    }

    attachProviderLinkToUser(storedUser, provider, verifiedUid, label);
    if (rawDiscordToken) {
      pendingDiscordProfiles.delete(rawDiscordToken);
    }
    saveStore();

    res.json({
      ok: true,
      provider,
      user: buildPublicAuthUser(storedUser),
    });
  });

  app.post('/api/auth/unlink', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const sessionUser = getSessionUserFromRequest(req);
    if (!sessionUser) {
      res.status(401).json({ error: 'Faça login na sua conta para desvincular.' });
      return;
    }
    const storedUser = accountStore.users[sessionUser.nickKey];
    if (!storedUser) {
      res.status(401).json({ error: 'Conta não encontrada.' });
      return;
    }
    const rawProvider = req.body?.provider;
    if (
      rawProvider !== 'google' &&
      rawProvider !== 'github' &&
      rawProvider !== 'facebook' &&
      rawProvider !== 'discord'
    ) {
      res.status(400).json({ error: 'Provedor inválido.' });
      return;
    }
    const providerToUnlink: ServerOAuthProvider = rawProvider;

    const normalized = normalizeUserLinkedProviders(storedUser);
    const removed = normalized[providerToUnlink];
    if (removed) {
      delete normalized[providerToUnlink];
      const stillUsedByAnotherProvider = Object.values(normalized).some(
        (entry) => entry?.uid === removed.uid,
      );
      if (
        !stillUsedByAnotherProvider &&
        accountStore.googleLinks[removed.uid] === storedUser.nickKey
      ) {
        delete accountStore.googleLinks[removed.uid];
      }
      if (storedUser.googleUid === removed.uid) {
        const remainingFirst = Object.values(normalized).find((entry) => entry?.uid);
        storedUser.googleUid = remainingFirst?.uid;
        if (!remainingFirst) {
          storedUser.googleEmail = undefined;
        }
      }
    }
    storedUser.linkedProviders = normalized;
    saveStore();

    res.json({
      ok: true,
      user: buildPublicAuthUser(storedUser),
    });
  });

  // Discord OAuth2 state/result stores
  interface DiscordStateRecord {
    state: string;
    pollKey: string;
    redirectUri: string;
    mode: 'login' | 'link';
    handoffId?: string;
    createdAt: number;
    expiresAt: number;
  }
  type DiscordResultPayload =
    | {
        status: 'authenticated';
        user: PublicAuthUser;
        sessionToken: string;
      }
    | {
        status: 'needs_profile';
        discordToken: string;
        email: string;
        displayName: string;
      }
    | {
        status: 'error';
        message: string;
      };
  interface DiscordResultRecord {
    resultCode: string;
    pollKey: string;
    expiresAt: number;
    payload: DiscordResultPayload;
  }
  interface DiscordProfileRecord {
    uid: string;
    email: string;
    displayName: string;
    expiresAt: number;
  }

  const DISCORD_STATE_TTL_MS = 10 * 60 * 1000;
  const DISCORD_RESULT_TTL_MS = 5 * 60 * 1000;
  const pendingDiscordStates = new Map<string, DiscordStateRecord>();
  const pendingDiscordResults = new Map<string, DiscordResultRecord>();
  const pendingDiscordProfiles = new Map<string, DiscordProfileRecord>();

  function pruneDiscordMaps(now = Date.now()): void {
    for (const [k, rec] of pendingDiscordStates.entries()) {
      if (rec.expiresAt <= now) pendingDiscordStates.delete(k);
    }
    for (const [k, rec] of pendingDiscordResults.entries()) {
      if (rec.expiresAt <= now) pendingDiscordResults.delete(k);
    }
    for (const [k, rec] of pendingDiscordProfiles.entries()) {
      if (rec.expiresAt <= now) pendingDiscordProfiles.delete(k);
    }
    while (pendingDiscordStates.size >= 500) {
      const oldest = pendingDiscordStates.keys().next().value;
      if (!oldest) break;
      pendingDiscordStates.delete(oldest);
    }
    while (pendingDiscordResults.size >= 500) {
      const oldest = pendingDiscordResults.keys().next().value;
      if (!oldest) break;
      pendingDiscordResults.delete(oldest);
    }
    while (pendingDiscordProfiles.size >= 500) {
      const oldest = pendingDiscordProfiles.keys().next().value;
      if (!oldest) break;
      pendingDiscordProfiles.delete(oldest);
    }
  }

  function renderDiscordCallbackHtml(opts: {
    title: string;
    message: string;
    isError?: boolean;
    openerPayload?: Record<string, unknown>;
  }): string {
    const safeTitle = opts.title.replace(/[<>&"]/g, '');
    const safeMessage = opts.message.replace(/[<>&"]/g, '');
    const serializedPayload = opts.openerPayload
      ? JSON.stringify(opts.openerPayload).replace(/</g, '\\u003c')
      : 'null';
    return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle}</title>
  <style>
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #09090b; color: #f4f4f5; font-family: system-ui, -apple-system, sans-serif; padding: 16px; }
    .card { max-width: 380px; width: 100%; background: #18181b; border: 1px solid ${opts.isError ? 'rgba(248,113,113,0.4)' : 'rgba(88,101,242,0.5)'}; border-radius: 16px; padding: 24px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
    h1 { margin: 0 0 8px; font-size: 18px; color: ${opts.isError ? '#fca5a5' : '#a5b4fc'}; }
    p { margin: 0 0 18px; font-size: 14px; color: #d4d4d8; line-height: 1.5; }
    button { background: #5865F2; color: #fff; border: 0; border-radius: 10px; padding: 10px 18px; font-size: 13px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${safeTitle}</h1>
    <p>${safeMessage}</p>
    <button type="button" onclick="window.close()">Fechar esta janela</button>
  </div>
  <script>
    (function () {
      var payload = ${serializedPayload};
      if (payload && window.opener && !window.opener.closed) {
        try {
          window.opener.postMessage(payload, '*');
        } catch (e) {}
        setTimeout(function () {
          try { window.close(); } catch (e) {}
        }, 180);
      }
    })();
  </script>
</body>
</html>`;
  }

  app.get('/api/auth/discord/url', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const clientId = (process.env.DISCORD_CLIENT_ID || '').trim();
    const clientSecret = (process.env.DISCORD_CLIENT_SECRET || '').trim();
    if (!clientId || !clientSecret) {
      res.status(503).json({
        error:
          'Login com Discord ainda não foi configurado no servidor (DISCORD_CLIENT_ID / DISCORD_CLIENT_SECRET).',
      });
      return;
    }

    const requestOrigin = typeof req.query?.origin === 'string' ? req.query.origin : '';
    const redirectUri = resolveDiscordRedirectUri({
      explicitRedirectUri: process.env.DISCORD_REDIRECT_URI,
      requestOrigin,
      appUrl: process.env.APP_URL,
    });
    if (!redirectUri) {
      res.status(400).json({ error: 'Origem inválida para autenticação com Discord.' });
      return;
    }

    const handoffId = sanitizeHandoffId(req.query?.handoffId);
    if (handoffId) {
      pruneExpiredHandoffs();
      const handoff = googleHandoffs.get(handoffId);
      if (!handoff || handoff.status !== 'pending') {
        res.status(404).json({ error: 'Solicitação de login expirada. Tente novamente no aplicativo.' });
        return;
      }
    }

    const now = Date.now();
    pruneDiscordMaps(now);
    const mode: 'login' | 'link' = req.query?.mode === 'link' ? 'link' : 'login';
    const state = crypto.randomBytes(24).toString('base64url');
    const pollKey = crypto.randomBytes(24).toString('base64url');
    pendingDiscordStates.set(state, {
      state,
      pollKey,
      redirectUri,
      mode,
      ...(handoffId ? { handoffId } : {}),
      createdAt: now,
      expiresAt: now + DISCORD_STATE_TTL_MS,
    });

    res.json({
      url: buildDiscordAuthorizeUrl({ clientId, redirectUri, state }),
      pollKey,
      redirectUri,
    });
  });

  app.get(['/api/auth/discord/callback', '/api/auth/discord/callback/'], async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    pruneDiscordMaps(now);
    pruneExpiredHandoffs(now);

    const stateParam = sanitizeDiscordState(req.query?.state);
    const stateRec = stateParam ? pendingDiscordStates.get(stateParam) : undefined;
    if (stateParam) pendingDiscordStates.delete(stateParam);

    const rawError = typeof req.query?.error === 'string' ? req.query.error.trim() : '';
    const rawCode = typeof req.query?.code === 'string' ? req.query.code.trim() : '';

    const failCallback = (message: string) => {
      const resultCode = crypto.randomBytes(24).toString('base64url');
      if (stateRec) {
        pendingDiscordResults.set(resultCode, {
          resultCode,
          pollKey: stateRec.pollKey,
          expiresAt: Date.now() + DISCORD_RESULT_TTL_MS,
          payload: { status: 'error', message },
        });
      }
      res.status(400).send(
        renderDiscordCallbackHtml({
          title: 'Login com Discord',
          message,
          isError: true,
          openerPayload: stateRec ? { type: 'DISCORD_OAUTH_RESULT', resultCode } : undefined,
        }),
      );
    };

    if (rawError) {
      failCallback(
        rawError === 'access_denied'
          ? 'Login com Discord cancelado.'
          : 'Não foi possível autorizar o acesso no Discord.',
      );
      return;
    }

    if (!stateRec || stateRec.expiresAt <= now || !rawCode) {
      failCallback('Sessão do Discord inválida ou expirada. Tente novamente.');
      return;
    }

    const clientId = (process.env.DISCORD_CLIENT_ID || '').trim();
    const clientSecret = (process.env.DISCORD_CLIENT_SECRET || '').trim();
    if (!clientId || !clientSecret) {
      failCallback('Configuração do Discord ausente no servidor.');
      return;
    }

    try {
      const tokenRes = await fetch(DISCORD_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'authorization_code',
          code: rawCode,
          redirect_uri: stateRec.redirectUri,
        }).toString(),
      });
      const tokenData = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        token_type?: string;
      };
      if (!tokenRes.ok || !tokenData.access_token) {
        failCallback('O Discord não confirmou o código de acesso. Tente novamente.');
        return;
      }

      const userRes = await fetch(DISCORD_USER_URL, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: 'application/json',
        },
      });
      const userData = await userRes.json().catch(() => null);
      const profile = formatDiscordProfile(userData);
      if (!userRes.ok || !profile) {
        failCallback('Não foi possível obter os dados da sua conta Discord.');
        return;
      }

      const uidKey = `discord:${profile.id}`;
      const linkedNickKey = accountStore.googleLinks[uidKey];
      const existingUser = linkedNickKey ? accountStore.users[linkedNickKey] : undefined;
      const handoff = stateRec.handoffId ? googleHandoffs.get(stateRec.handoffId) : undefined;
      const isLinkFlow = stateRec.mode === 'link' || handoff?.mode === 'link';

      if (existingUser && !isLinkFlow) {
        attachProviderLinkToUser(
          existingUser,
          'discord',
          uidKey,
          profile.email || profile.displayName,
        );
        if (isNickStaff(existingUser.nickKey)) {
          purgeAdminFromRanking(existingUser.nickKey);
        }
        const rawToken = crypto.randomBytes(32).toString('hex');
        accountStore.sessions[sha256Hex(rawToken)] = {
          tokenHash: sha256Hex(rawToken),
          nickKey: existingUser.nickKey,
          expiresAt: Date.now() + SESSION_TTL_MS,
        };
        saveStore();

        const userPayload = buildPublicAuthUser(existingUser, profile.email || null);

        if (stateRec.handoffId) {
          if (handoff && handoff.status === 'pending') {
            handoff.status = 'authenticated';
            handoff.sessionToken = rawToken;
            handoff.user = userPayload;
          }
          res.send(
            renderDiscordCallbackHtml({
              title: 'Discord conectado!',
              message: `Você entrou como ${existingUser.nick}. Volte para o aplicativo Papa-Pau 3D — ele já vai entrar automaticamente.`,
            }),
          );
          return;
        }

        const resultCode = crypto.randomBytes(24).toString('base64url');
        pendingDiscordResults.set(resultCode, {
          resultCode,
          pollKey: stateRec.pollKey,
          expiresAt: Date.now() + DISCORD_RESULT_TTL_MS,
          payload: {
            status: 'authenticated',
            user: userPayload,
            sessionToken: rawToken,
          },
        });

        res.send(
          renderDiscordCallbackHtml({
            title: 'Discord conectado!',
            message: 'Login concluído. Você já pode voltar para o Papa-Pau 3D.',
            openerPayload: { type: 'DISCORD_OAUTH_RESULT', resultCode },
          }),
        );
        return;
      }

      const discordToken = crypto.randomBytes(24).toString('base64url');
      pendingDiscordProfiles.set(discordToken, {
        uid: uidKey,
        email: profile.email,
        displayName: profile.displayName,
        expiresAt: Date.now() + DISCORD_STATE_TTL_MS,
      });

      if (stateRec.handoffId) {
        if (handoff && handoff.status === 'pending') {
          handoff.status = 'needs_profile';
          handoff.idToken = `discord:${discordToken}`;
          handoff.google = {
            uid: uidKey,
            email: profile.email,
            displayName: profile.displayName,
            firestoreNick: null,
            provider: 'discord',
          };
        }
        res.send(
          renderDiscordCallbackHtml({
            title: isLinkFlow ? 'Discord verificado para vincular!' : 'Discord verificado!',
            message: isLinkFlow
              ? 'Volte para o Papa-Pau 3D para concluir a vinculação da conta.'
              : 'Volte para o Papa-Pau 3D para escolher seu Nick e Senha e entrar na arena.',
          }),
        );
        return;
      }

      const resultCode = crypto.randomBytes(24).toString('base64url');
      pendingDiscordResults.set(resultCode, {
        resultCode,
        pollKey: stateRec.pollKey,
        expiresAt: Date.now() + DISCORD_RESULT_TTL_MS,
        payload: {
          status: 'needs_profile',
          discordToken,
          email: profile.email,
          displayName: profile.displayName,
        },
      });

      res.send(
        renderDiscordCallbackHtml({
          title: 'Discord conectado!',
          message: isLinkFlow
            ? 'Conta verificada. Volte para o Papa-Pau 3D — vinculando automaticamente.'
            : 'Conta verificada. Volte para o Papa-Pau 3D para escolher seu Nick e Senha.',
          openerPayload: { type: 'DISCORD_OAUTH_RESULT', resultCode },
        }),
      );
    } catch {
      failCallback('Erro ao se comunicar com o Discord. Tente novamente.');
    }
  });

  app.post('/api/auth/discord/exchange', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    pruneDiscordMaps();

    const resultCode = typeof req.body?.resultCode === 'string' ? req.body.resultCode.trim() : '';
    const pollKey = typeof req.body?.pollKey === 'string' ? req.body.pollKey.trim() : '';

    let matchedKey = '';
    let matchedRec: DiscordResultRecord | undefined;
    if (resultCode && pendingDiscordResults.has(resultCode)) {
      matchedKey = resultCode;
      matchedRec = pendingDiscordResults.get(resultCode);
    } else if (pollKey) {
      for (const [k, rec] of pendingDiscordResults.entries()) {
        if (rec.pollKey === pollKey) {
          matchedKey = k;
          matchedRec = rec;
          break;
        }
      }
    }

    if (!matchedRec) {
      const stillPending =
        Boolean(pollKey) &&
        Array.from(pendingDiscordStates.values()).some((rec) => rec.pollKey === pollKey);
      if (stillPending) {
        res.json({ status: 'pending' });
        return;
      }
      res.status(404).json({ error: 'Sessão de login com Discord expirada. Tente novamente.' });
      return;
    }

    pendingDiscordResults.delete(matchedKey);
    const payload = matchedRec.payload;
    if (payload.status === 'error') {
      res.status(400).json({ status: 'error', error: payload.message });
      return;
    }
    if (payload.status === 'authenticated') {
      setSessionCookie(req, res, payload.sessionToken);
      res.json({
        status: 'authenticated',
        user: payload.user,
        sessionToken: payload.sessionToken,
      });
      return;
    }
    res.json({
      status: 'needs_profile',
      discordToken: payload.discordToken,
      discord: {
        email: payload.email,
        displayName: payload.displayName,
        provider: 'discord',
      },
    });
  });

  // External-browser Google login handoff (used by Android APK & Windows EXE shells
  // where embedded WebView/BrowserWindow popups are blocked).
  interface GoogleHandoffRecord {
    id: string;
    provider: ServerOAuthProvider;
    mode: 'login' | 'link';
    createdAt: number;
    expiresAt: number;
    status: 'pending' | 'authenticated' | 'needs_profile';
    idToken?: string;
    sessionToken?: string;
    user?: PublicAuthUser;
    google?: {
      uid: string;
      email: string;
      displayName: string;
      firestoreNick: string | null;
      provider?: ServerOAuthProvider;
    };
  }
  const HANDOFF_TTL_MS = 5 * 60 * 1000;
  const MAX_HANDOFFS = 500;
  const googleHandoffs = new Map<string, GoogleHandoffRecord>();

  function pruneExpiredHandoffs(now = Date.now()): void {
    for (const [id, rec] of googleHandoffs.entries()) {
      if (rec.expiresAt <= now) {
        googleHandoffs.delete(id);
      }
    }
    while (googleHandoffs.size >= MAX_HANDOFFS) {
      const oldestKey = googleHandoffs.keys().next().value;
      if (!oldestKey) break;
      googleHandoffs.delete(oldestKey);
    }
  }

  function sanitizeHandoffId(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    const cleaned = raw.trim();
    return /^[A-Za-z0-9_-]{16,64}$/.test(cleaned) ? cleaned : '';
  }

  app.post('/api/auth/google/handoff/start', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const now = Date.now();
    pruneExpiredHandoffs(now);
    const handoffId = crypto.randomBytes(24).toString('base64url');
    const rawProvider = req.body?.provider;
    const provider: ServerOAuthProvider =
      rawProvider === 'github' || rawProvider === 'facebook' || rawProvider === 'discord'
        ? rawProvider
        : 'google';
    const mode: 'login' | 'link' = req.body?.mode === 'link' ? 'link' : 'login';
    const expiresAt = now + HANDOFF_TTL_MS;
    googleHandoffs.set(handoffId, {
      id: handoffId,
      provider,
      mode,
      createdAt: now,
      expiresAt,
      status: 'pending',
    });
    res.status(201).json({ handoffId, expiresAt, provider, mode });
  });

  app.get('/api/auth/google/handoff/info', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    pruneExpiredHandoffs();
    const handoffId = sanitizeHandoffId(req.query?.handoffId);
    const rec = handoffId ? googleHandoffs.get(handoffId) : undefined;
    if (!rec) {
      res.status(404).json({ valid: false, error: 'Solicitação de login expirada ou inválida.' });
      return;
    }
    res.json({
      valid: true,
      status: rec.status,
      expiresAt: rec.expiresAt,
      provider: rec.provider,
      mode: rec.mode,
    });
  });

  app.post('/api/auth/google/handoff/complete', async (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    pruneExpiredHandoffs();
    const handoffId = sanitizeHandoffId(req.body?.handoffId);
    const rec = handoffId ? googleHandoffs.get(handoffId) : undefined;
    if (!rec) {
      res.status(404).json({ error: 'Sessão de login expirada. Gere um novo login no aplicativo.' });
      return;
    }
    if (rec.status !== 'pending') {
      res.status(409).json({ error: 'Este login já foi concluído. Volte para o aplicativo.' });
      return;
    }

    const rawIdToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
    const decoded = await verifyGoogleIdToken(rawIdToken);
    if (!decoded) {
      res.status(401).json({ error: 'Token Google inválido ou expirado. Tente novamente.' });
      return;
    }

    const linkedNickKey = accountStore.googleLinks[decoded.uid];
    const existingUser = linkedNickKey ? accountStore.users[linkedNickKey] : undefined;
    if (existingUser && rec.mode !== 'link') {
      const provider = resolveProviderFromFirebaseSignIn(decoded.firebase?.sign_in_provider);
      const label = decoded.email || (typeof decoded.name === 'string' ? decoded.name : '');
      attachProviderLinkToUser(existingUser, provider, decoded.uid, label);
      if (isNickStaff(existingUser.nickKey)) {
        purgeAdminFromRanking(existingUser.nickKey);
      }
      const rawToken = crypto.randomBytes(32).toString('hex');
      accountStore.sessions[sha256Hex(rawToken)] = {
        tokenHash: sha256Hex(rawToken),
        nickKey: existingUser.nickKey,
        expiresAt: Date.now() + SESSION_TTL_MS,
      };
      saveStore();

      rec.status = 'authenticated';
      rec.sessionToken = rawToken;
      rec.user = buildPublicAuthUser(existingUser, decoded.email ?? null);

      res.json({
        status: 'authenticated',
        nick: existingUser.nick,
      });
      return;
    }

    const rawFsNick = sanitizeNickInput(req.body?.firestoreNick);
    rec.status = 'needs_profile';
    rec.idToken = rawIdToken;
    rec.google = {
      uid: decoded.uid,
      email: decoded.email || '',
      displayName: typeof decoded.name === 'string' ? decoded.name : '',
      firestoreNick: rawFsNick.length >= 2 ? rawFsNick : null,
      provider: mapFirebaseSignInProvider(decoded.firebase?.sign_in_provider),
    };

    res.json({
      status: 'needs_profile',
      email: decoded.email || '',
    });
  });

  app.get('/api/auth/google/handoff/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    pruneExpiredHandoffs();
    const handoffId = sanitizeHandoffId(req.query?.handoffId);
    const rec = handoffId ? googleHandoffs.get(handoffId) : undefined;
    if (!rec) {
      res.status(404).json({
        status: 'expired',
        error: 'Tempo esgotado para o login no navegador. Tente novamente.',
      });
      return;
    }
    if (rec.status === 'pending') {
      res.json({ status: 'pending' });
      return;
    }
    if (rec.status === 'authenticated' && rec.user && rec.sessionToken) {
      const { user, sessionToken } = rec;
      googleHandoffs.delete(handoffId);
      setSessionCookie(req, res, sessionToken);
      res.json({
        status: 'authenticated',
        user,
        sessionToken,
      });
      return;
    }
    if (rec.status === 'needs_profile' && rec.idToken && rec.google) {
      const { idToken, google } = rec;
      googleHandoffs.delete(handoffId);
      res.json({
        status: 'needs_profile',
        idToken,
        google,
      });
      return;
    }
    res.json({ status: 'pending' });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const cookies = parseCookies(req.headers.cookie);
    const token = getBearerTokenFromHeader(req.headers.authorization) || cookies[SESSION_COOKIE];
    if (token) {
      delete accountStore.sessions[sha256Hex(token)];
      saveStore();
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/admin/list', (req, res) => {
    const user = getSessionUserFromRequest(req);
    if (!user || !user.isOwner) {
      res.status(403).json({ error: 'Apenas Owners podem gerenciar a lista de Admins.' });
      return;
    }
    res.json({ adminNicks: getEffectiveAdminList() });
  });

  app.post('/api/admin/claim', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Faça login primeiro.' });
      return;
    }
    if (user.isAdmin) {
      res.json({ ok: true, isAdmin: true, adminNicks: getEffectiveAdminList() });
      return;
    }

    const envPass = process.env.ADMIN_PASSWORD || '';
    const supplied = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!envPass) {
      res.status(403).json({ error: 'Apenas Owners podem adicionar novos Admins.' });
      return;
    }
    const suppliedBuf = Buffer.from(supplied, 'utf8');
    const envBuf = Buffer.from(envPass, 'utf8');
    if (suppliedBuf.length !== envBuf.length || !crypto.timingSafeEqual(suppliedBuf, envBuf)) {
      res.status(403).json({ error: 'Senha administrativa incorreta.' });
      return;
    }

    if (!accountStore.adminNicks.some((n) => normalizeNickKey(n) === user.nickKey)) {
      accountStore.adminNicks.push(user.nick);
    }
    purgeAdminFromRanking(user.nickKey);
    saveStore();
    res.json({ ok: true, isAdmin: true, adminNicks: getEffectiveAdminList() });
  });

  app.post('/api/admin/list', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromRequest(req);
    if (!user || !user.isOwner) {
      res.status(403).json({ error: 'Apenas Owners podem gerenciar a lista de Admins.' });
      return;
    }
    const action = req.body?.action;
    const targetNick = sanitizeNickInput(req.body?.nick);
    const targetKey = normalizeNickKey(targetNick);
    if (!targetNick || targetNick.length < 2) {
      res.status(400).json({ error: 'Nick inválido.' });
      return;
    }

    if (action === 'add') {
      if (isNickOwner(targetKey)) {
        res.status(400).json({ error: `${targetNick} já é Owner.` });
        return;
      }
      if (!accountStore.adminNicks.some((n) => normalizeNickKey(n) === targetKey)) {
        accountStore.adminNicks.push(targetNick);
      }
      purgeAdminFromRanking(targetKey);
      saveStore();
    } else if (action === 'remove') {
      if (!isSuperOwner(user.nickKey)) {
        res.status(403).json({ error: 'Apenas PapadorMaster (Owner Geral) pode remover Admins.' });
        return;
      }
      if (isNickOwner(targetKey)) {
        res.status(403).json({ error: 'Use a lista de Owners para remover um Owner.' });
        return;
      }
      accountStore.adminNicks = accountStore.adminNicks.filter(
        (n) => normalizeNickKey(n) !== targetKey,
      );
      saveStore();
    } else {
      res.status(400).json({ error: 'Ação inválida.' });
      return;
    }

    res.json({ ok: true, adminNicks: getEffectiveAdminList() });
  });

  // Owner Management & Owner-Only Global Announcements
  app.get('/api/owner/list', (req, res) => {
    const user = getSessionUserFromRequest(req);
    if (!user || !user.isOwner) {
      res.status(403).json({ error: 'Acesso exclusivo para Owners.' });
      return;
    }
    res.json({
      ownerNicks: getEffectiveOwnerList(),
      adminNicks: getEffectiveAdminList(),
    });
  });

  app.post('/api/owner/claim', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Faça login primeiro.' });
      return;
    }
    if (user.isOwner) {
      res.json({
        ok: true,
        isOwner: true,
        isAdmin: true,
        isSuperOwner: user.isSuperOwner,
        ownerNicks: getEffectiveOwnerList(),
      });
      return;
    }

    const envOwnerPass = process.env.OWNER_PASSWORD || '';
    const supplied = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!envOwnerPass) {
      res.status(403).json({ error: 'Peça a um Owner (ou PapadorMaster) para adicionar seu nick.' });
      return;
    }
    const suppliedBuf = Buffer.from(supplied, 'utf8');
    const envBuf = Buffer.from(envOwnerPass, 'utf8');
    if (suppliedBuf.length !== envBuf.length || !crypto.timingSafeEqual(suppliedBuf, envBuf)) {
      res.status(403).json({ error: 'Chave Owner incorreta.' });
      return;
    }

    if (!accountStore.ownerNicks.some((n) => normalizeNickKey(n) === user.nickKey)) {
      accountStore.ownerNicks.push(user.nick);
    }
    purgeAdminFromRanking(user.nickKey);
    saveStore();
    res.json({
      ok: true,
      isOwner: true,
      isAdmin: true,
      isSuperOwner: isSuperOwner(user.nickKey),
      ownerNicks: getEffectiveOwnerList(),
    });
  });

  app.post('/api/owner/list', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromRequest(req);
    if (!user || !user.isOwner) {
      res.status(403).json({ error: 'Acesso exclusivo para Owners.' });
      return;
    }
    const action = req.body?.action;
    const targetNick = sanitizeNickInput(req.body?.nick);
    const targetKey = normalizeNickKey(targetNick);
    if (!targetNick || targetNick.length < 2) {
      res.status(400).json({ error: 'Nick inválido.' });
      return;
    }

    if (action === 'add') {
      if (targetKey !== SUPER_OWNER_KEY && !accountStore.ownerNicks.some((n) => normalizeNickKey(n) === targetKey)) {
        accountStore.ownerNicks.push(targetNick);
      }
      accountStore.adminNicks = accountStore.adminNicks.filter(
        (n) => normalizeNickKey(n) !== targetKey,
      );
      purgeAdminFromRanking(targetKey);
      saveStore();
    } else if (action === 'remove') {
      if (!isSuperOwner(user.nickKey)) {
        res.status(403).json({ error: 'Apenas PapadorMaster (Owner Geral) pode remover Owners.' });
        return;
      }
      if (isSuperOwner(targetKey)) {
        res.status(403).json({ error: 'PapadorMaster (Owner Geral) não pode ser removido.' });
        return;
      }
      accountStore.ownerNicks = accountStore.ownerNicks.filter(
        (n) => normalizeNickKey(n) !== targetKey,
      );
      saveStore();
    } else {
      res.status(400).json({ error: 'Ação inválida.' });
      return;
    }

    res.json({
      ok: true,
      ownerNicks: getEffectiveOwnerList(),
      adminNicks: getEffectiveAdminList(),
    });
  });

  let broadcastGlobalAnnouncement: (
    title: string,
    text: string,
    byName: string,
    audience?: AnnouncementAudience,
  ) => { delivered: number; roomsCount: number } = () => ({ delivered: 0, roomsCount: 0 });

  let applyGlobalThemeUpdate: (
    themeId: GlobalThemeId | null,
    byName: string,
  ) => { theme: ActiveGlobalThemeState | null; delivered: number } = () => ({
    theme: accountStore.activeGlobalTheme ?? null,
    delivered: 0,
  });

  const handleOwnerGlobalAnnounce = (req: Request, res: Response) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromRequest(req);
    const envOwnerPass = process.env.OWNER_PASSWORD || '';
    const supplied = typeof req.body?.ownerKey === 'string' ? req.body.ownerKey.trim() : '';
    const hasOwnerPass =
      envOwnerPass.length > 0 &&
      supplied.length === envOwnerPass.length &&
      crypto.timingSafeEqual(Buffer.from(supplied, 'utf8'), Buffer.from(envOwnerPass, 'utf8'));
    if (!user?.isOwner && !hasOwnerPass) {
      res.status(403).json({ error: 'Anúncios globais são exclusivos do Painel Owner!' });
      return;
    }
    const rawAudience = req.body?.audience;
    const audience: AnnouncementAudience =
      rawAudience === 'special' || rawAudience === 'public' || rawAudience === 'private'
        ? rawAudience
        : 'all';
    const text = String(req.body?.text ?? '').replace(/[\r\n\t<>]/g, '').trim().slice(0, 140);
    const title =
      String(req.body?.title ?? 'ANÚNCIO OWNER').replace(/[\r\n\t<>]/g, '').trim().slice(0, 48) ||
      'ANÚNCIO OWNER';
    if (!text) {
      res.status(400).json({ error: 'Digite a mensagem do anúncio.' });
      return;
    }
    const stats = broadcastGlobalAnnouncement(title, text, user?.nick || 'Owner', audience);
    res.json({ ok: true, delivered: stats.delivered, roomsCount: stats.roomsCount, audience });
  };

  app.post('/api/owner/global-announce', handleOwnerGlobalAnnounce);
  app.post('/api/admin/global-announce', handleOwnerGlobalAnnounce);

  app.get('/api/global-theme', (_req, res) => {
    res.json({ theme: accountStore.activeGlobalTheme ?? null });
  });

  app.post('/api/owner/global-theme', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromRequest(req);
    const envOwnerPass = process.env.OWNER_PASSWORD || '';
    const supplied = typeof req.body?.ownerKey === 'string' ? req.body.ownerKey.trim() : '';
    const hasOwnerPass =
      envOwnerPass.length > 0 &&
      supplied.length === envOwnerPass.length &&
      crypto.timingSafeEqual(Buffer.from(supplied, 'utf8'), Buffer.from(envOwnerPass, 'utf8'));
    if (!user?.isOwner && !hasOwnerPass) {
      res.status(403).json({ error: 'Eventos temáticos globais são exclusivos dos Owners!' });
      return;
    }
    const rawId = req.body?.themeId;
    let nextId: GlobalThemeId | null = null;
    if (typeof rawId === 'string' && rawId.trim() !== '' && rawId !== 'none') {
      if (!GLOBAL_THEME_MAP.has(rawId as GlobalThemeId)) {
        res.status(400).json({ error: 'Tema de evento inválido.' });
        return;
      }
      nextId = rawId as GlobalThemeId;
    }
    const result = applyGlobalThemeUpdate(nextId, user?.nick || 'Owner');
    res.json({ ok: true, theme: result.theme, delivered: result.delivered });
  });

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 16384,
  });

  httpServer.on('upgrade', (request, socket, head) => {
    const reqPath = (request.url || '').split('?')[0];
    if (reqPath === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    if (!process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const candidates = [
      process.env.DIST_DIR ? path.resolve(process.env.DIST_DIR) : '',
      path.resolve(__dirname, 'dist'),
      path.resolve(__dirname, '..', 'dist'),
    ].filter(Boolean);
    const distDir = candidates.find((dir) => fs.existsSync(path.join(dir, 'index.html')));
    if (distDir) {
      app.use(
        express.static(distDir, {
          setHeaders: (res, filePath) => {
            if (
              filePath.endsWith('index.html') ||
              filePath.endsWith('version.json') ||
              filePath.endsWith('sw.js') ||
              filePath.endsWith('registerSW.js') ||
              filePath.endsWith('manifest.webmanifest')
            ) {
              res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            }
          },
        }),
      );
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const AUDIENCE_LABELS: Record<AnnouncementAudience, string> = {
    all: 'TODAS AS SALAS',
    special: 'SALAS ESPECIAIS',
    public: 'SALAS PÚBLICAS',
    private: 'SALAS PRIVADAS',
  };

  function doesRoomMatchAudience(room: RoomState, audience: AnnouncementAudience): boolean {
    if (audience === 'all') return true;
    if (audience === 'special') return room.roomTier !== 'normal';
    if (audience === 'public') return room.visibility === 'public';
    if (audience === 'private') return room.visibility === 'private';
    return true;
  }

  function createTypedLootEntry(itemId: ItemId): ServerLoot {
    return {
      id: crypto.randomUUID(),
      x: Number(((Math.random() - 0.5) * 520).toFixed(2)),
      z: Number(((Math.random() - 0.5) * 520).toFixed(2)),
      itemId,
    };
  }

  function pickWeaponIndexById(weaponId: string, fallback = 0): number {
    const idx = WEAPONS.findIndex((w) => w.id === weaponId);
    return idx >= 0 ? idx : fallback;
  }

  function pickRandomRegularWeaponByCategory(cat: string): number {
    const matches: number[] = [];
    WEAPONS.forEach((w, idx) => {
      if (!w.adminOnly && w.category === cat) matches.push(idx);
    });
    if (matches.length === 0) return 0;
    return matches[crypto.randomInt(0, matches.length)];
  }

  const VALID_ADMIN_MP_IDS = new Set(ADMIN_MP_OPTIONS.map((o) => o.id));
  const VALID_OWNER_MP_IDS = new Set(OWNER_MP_OPTIONS.map((o) => o.id));
  const ADMIN_ABUSE_MAP = new Map(ADMIN_ABUSE_EVENTS.map((ev) => [ev.id, ev]));

  function spawnRoomBoss(room: RoomState, presetKey: string, byName: string): ServerBossState | null {
    const preset = MP_BOSS_PRESETS[presetKey];
    if (!preset) return null;
    const ang = Math.random() * Math.PI * 2;
    const bx = clamp(Math.cos(ang) * 48, -HALF_WORLD + 24, HALF_WORLD - 24);
    const bz = clamp(Math.sin(ang) * 48, -HALF_WORLD + 24, HALF_WORLD - 24);
    const boss: ServerBossState = {
      id: crypto.randomUUID(),
      name: preset.name,
      bossKind: preset.bossKind,
      hp: preset.hp,
      maxHp: preset.hp,
      radius: preset.radius,
      speed: preset.speed,
      x: bx,
      z: bz,
      facingAngle: 0,
      colorHex: preset.colorHex,
      phaseAccentHex: preset.phaseAccentHex,
      isExuBolinha: preset.isExuBolinha,
      isLakersCrow: preset.isLakersCrow,
      rewardMeters: preset.rewardMeters,
      attackTimer: 1.5,
      chargeTimer: 0,
      contactTimer: 0,
      lastHitAt: 0,
    };
    room.boss = boss;
    room.bossShots = [];
    const serialized = serializeBoss(boss);
    broadcastRoom(room, {
      type: 'net:boss_spawn',
      boss: serialized,
      byName,
    });
    broadcastRoom(room, {
      type: 'net:admin_announce',
      title: `BOSS INVADIU A SALA!`,
      text: `${preset.name} foi invocado por ${byName}! Unam forças para derrotá-lo!`,
      byName,
    });
    broadcastRoom(room, {
      type: 'room:feed',
      id: crypto.randomUUID(),
      text: `👹 BOSS NA ARENA: ${preset.name} invocado por ${byName}!`,
      color: '#ef4444',
    });
    return boss;
  }

  function defeatRoomBoss(room: RoomState, killerName: string, killerPlayer?: ServerPlayer): void {
    const defeated = room.boss;
    if (!defeated) return;
    room.boss = null;
    room.bossShots = [];

    const bonusMeters = defeated.rewardMeters || 25;
    if (killerPlayer) {
      killerPlayer.kills += 1;
      killerPlayer.meters = Math.min(500000, Number((killerPlayer.meters + bonusMeters).toFixed(1)));
      killerPlayer.hp = killerPlayer.maxHp;
      sendJson(killerPlayer.ws, {
        type: 'net:admin_sync',
        meters: killerPlayer.meters,
        hp: killerPlayer.hp,
      });
    }
    for (const p of room.players.values()) {
      if (killerPlayer && p.id === killerPlayer.id) continue;
      if (p.alive) {
        p.meters = Math.min(500000, Number((p.meters + Math.round(bonusMeters * 0.4)).toFixed(1)));
        p.hp = p.maxHp;
        sendJson(p.ws, {
          type: 'net:admin_sync',
          meters: p.meters,
          hp: p.hp,
        });
      }
    }
    // Drop 4 celebratory loots around the defeated boss (plus GoW forge items when an Owner is present)
    const hasOwnerInRoom = Array.from(room.players.values()).some((pl) => pl.isOwner);
    for (let i = 0; i < 4 && room.loots.length < 48; i++) {
      const a = (Math.PI * 2 * i) / 4;
      room.loots.push({
        id: crypto.randomUUID(),
        x: clamp(Number((defeated.x + Math.cos(a) * 10).toFixed(2)), -HALF_WORLD + 10, HALF_WORLD - 10),
        z: clamp(Number((defeated.z + Math.sin(a) * 10).toFixed(2)), -HALF_WORLD + 10, HALF_WORLD - 10),
        itemId: i === 0 ? 'relic_crown' : i === 1 ? 'relic_fang' : 'burger',
      });
    }
    if (hasOwnerInRoom) {
      for (let i = 0; i < KRATOS_UPGRADE_ITEMS.length && room.loots.length < 52; i++) {
        const a = (Math.PI * 2 * i) / KRATOS_UPGRADE_ITEMS.length + 0.4;
        room.loots.push({
          id: crypto.randomUUID(),
          x: clamp(Number((defeated.x + Math.cos(a) * 14).toFixed(2)), -HALF_WORLD + 10, HALF_WORLD - 10),
          z: clamp(Number((defeated.z + Math.sin(a) * 14).toFixed(2)), -HALF_WORLD + 10, HALF_WORLD - 10),
          itemId: KRATOS_UPGRADE_ITEMS[i],
        });
      }
    }
    broadcastRoom(room, {
      type: 'net:boss_defeated',
      bossName: defeated.name,
      killerName,
      rewardMeters: bonusMeters,
    });
    broadcastRoom(room, {
      type: 'room:feed',
      id: crypto.randomUUID(),
      text: `🏆 ${killerName} finalizou ${defeated.name}! (+${bonusMeters}m e caixas raras!)`,
      color: '#fde047',
    });
  }

  broadcastGlobalAnnouncement = (
    title: string,
    text: string,
    byName: string,
    audience: AnnouncementAudience = 'all',
  ): { delivered: number; roomsCount: number } => {
    const audienceLabel = AUDIENCE_LABELS[audience] ?? 'TODAS AS SALAS';
    const payload = {
      type: 'net:global_announce',
      id: crypto.randomUUID(),
      title,
      text,
      byName,
      isOwner: true,
      audience,
      audienceLabel,
      ts: Date.now(),
    };
    const encoded = JSON.stringify(payload);
    let delivered = 0;
    for (const client of wss.clients) {
      if (client.readyState !== WebSocket.OPEN) continue;
      if (audience === 'all') {
        client.send(encoded);
        delivered++;
      } else {
        const meta = socketMeta.get(client);
        const room = meta?.roomCode ? rooms.get(meta.roomCode) : undefined;
        if (room && doesRoomMatchAudience(room, audience)) {
          client.send(encoded);
          delivered++;
        }
      }
    }
    let roomsCount = 0;
    for (const room of rooms.values()) {
      if (!doesRoomMatchAudience(room, audience)) continue;
      roomsCount++;
      broadcastRoom(room, {
        type: 'room:feed',
        id: crypto.randomUUID(),
        text: `[OWNER ${audienceLabel} - ${byName}] ${text}`,
        color: '#facc15',
      });
    }
    return { delivered, roomsCount };
  };

  applyGlobalThemeUpdate = (
    themeId: GlobalThemeId | null,
    byName: string,
  ): { theme: ActiveGlobalThemeState | null; delivered: number } => {
    let nextTheme: ActiveGlobalThemeState | null = null;
    if (themeId) {
      const def = GLOBAL_THEME_MAP.get(themeId);
      if (def) {
        nextTheme = {
          id: def.id,
          name: def.name,
          badge: def.badge,
          theme: def.theme,
          particleMode: def.particleMode,
          accent: def.accent,
          activatedAt: Date.now(),
          byName,
        };
      }
    }
    accountStore.activeGlobalTheme = nextTheme;
    saveStore();

    const encoded = JSON.stringify({
      type: 'net:global_theme',
      theme: nextTheme,
    });
    let delivered = 0;
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(encoded);
        delivered++;
      }
    }

    for (const room of rooms.values()) {
      broadcastRoom(room, {
        type: 'net:admin_announce',
        title: nextTheme ? `EVENTO TEMÁTICO: ${nextTheme.name.toUpperCase()}` : 'EVENTO TEMÁTICO ENCERRADO',
        text: nextTheme
          ? `${byName} ativou o tema ${nextTheme.name} para todo o servidor!`
          : `${byName} desativou o evento temático global. Jogo restaurado ao normal!`,
        byName,
      });
      broadcastRoom(room, {
        type: 'room:feed',
        id: crypto.randomUUID(),
        text: nextTheme
          ? `🎉 EVENTO TEMÁTICO ATIVO (${byName}): ${nextTheme.name}!`
          : `🔄 ${byName} desativou o evento temático global.`,
        color: nextTheme ? nextTheme.accent : '#94a3b8',
      });
      broadcastRoom(room, {
        type: 'room:state',
        players: Array.from(room.players.values()).map((pl) => serializePlayer(pl, room)),
        loots: room.loots,
        boss: serializeBoss(room.boss),
        settings: getRoomSettingsPayload(room),
      });
    }

    return { theme: nextTheme, delivered };
  };

  wss.on('connection', (ws: WebSocket, req) => {
    const authed = getSessionUserFromCookieHeader(req.headers.cookie);
    socketMeta.set(ws, {
      playerId: null,
      roomCode: null,
      isAlive: true,
      authedNick: authed?.nick ?? null,
      isAdmin: Boolean(authed?.isAdmin),
      isOwner: Boolean(authed?.isOwner),
    });

    ws.on('pong', () => {
      const meta = socketMeta.get(ws);
      if (meta) meta.isAlive = true;
    });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      const meta = socketMeta.get(ws);
      if (!meta) return;

      if (msg.type === 'room:join') {
        removeSocketFromRoom(ws);
        const tokenUser = getSessionUserFromToken(msg.authToken);
        if (tokenUser) {
          meta.authedNick = tokenUser.nick;
          meta.isAdmin = tokenUser.isAdmin;
          meta.isOwner = tokenUser.isOwner;
        }
        const displayName = meta.authedNick || sanitizeName(msg.name);
        const nickKey = normalizeNickKey(displayName);
        const freshOwner = Boolean(meta.authedNick && isNickOwner(normalizeNickKey(meta.authedNick)));
        const ownerFlag = meta.isOwner || freshOwner;
        const freshAdmin = Boolean(meta.authedNick && isNickAdmin(normalizeNickKey(meta.authedNick)));
        const adminFlag = ownerFlag || meta.isAdmin || freshAdmin;

        const requestedVis = msg.visibility === 'private' ? 'private' : 'public';
        const requestedTitle = sanitizeRoomTitle(msg.roomTitle);
        let requestedTier: RoomTier = sanitizeRoomTier(msg.roomTier);
        if (!ownerFlag && (requestedTier === 'vip' || requestedTier === 'evento')) {
          requestedTier = 'especial';
        }
        const room = getOrCreateRoom(msg.roomCode, {
          visibility: requestedVis,
          roomTier: requestedTier,
          title: requestedTitle,
          hostName: displayName,
        });
        if (!room) {
          sendJson(ws, { type: 'room:error', error: 'Limite de salas atingido.' });
          return;
        }
        if (room.roomLocked && !ownerFlag) {
          sendJson(ws, { type: 'room:error', error: `A sala ${room.code} está trancada pelo Owner.` });
          return;
        }
        const nowTs = Date.now();
        for (const [kKey, exp] of room.kickedNicks.entries()) {
          if (exp <= nowTs) room.kickedNicks.delete(kKey);
        }
        const kickedUntil = nickKey ? room.kickedNicks.get(nickKey) : undefined;
        if (kickedUntil && kickedUntil > nowTs && !ownerFlag) {
          sendJson(ws, {
            type: 'room:kicked',
            reason: `Você foi expulso da sala ${room.code}. Aguarde alguns segundos antes de tentar entrar novamente.`,
          });
          return;
        }
        if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
          sendJson(ws, { type: 'room:error', error: `Sala ${room.code} está cheia.` });
          return;
        }

        const playerId = crypto.randomUUID();
        const palette = PLAYER_PALETTE[room.colorCursor % PLAYER_PALETTE.length];
        room.colorCursor++;

        const angle = Math.random() * Math.PI * 2;
        const spawnDist = 14 + Math.random() * 24;

        const joinSkinId = sanitizeSkinId(msg.skinId, ownerFlag);
        const kratosActive = ownerFlag && isKratosSkin(joinSkinId);
        const player: ServerPlayer = {
          id: playerId,
          name: displayName,
          skinId: joinSkinId,
          customSkin:
            joinSkinId === CUSTOM_SKIN_ID && msg.customSkin
              ? sanitizeCustomSkinConfig(msg.customSkin)
              : undefined,
          isAdmin: adminFlag,
          isOwner: ownerFlag,
          colorHex: palette.hex,
          colorCss: palette.css,
          x: Math.cos(angle) * spawnDist,
          y: 0,
          z: Math.sin(angle) * spawnDist,
          facingAngle: 0,
          aimAngle: 0,
          meters: 1.0,
          hp: 100,
          maxHp: 100,
          phase: 1,
          kills: 0,
          eaten: 0,
          weaponIndex: 0,
          ...(kratosActive ? { kratosWeapon: 'leviathan_axe', kratosLevel: 1 } : {}),
          walkSpeed: 0,
          biteTimer: 0,
          furyActive: false,
          shieldActive: false,
          godMode: false,
          lentAdminMinigun: false,
          alive: true,
          respawnAt: 0,
          frozenUntil: 0,
          lastShotAt: 0,
          lastHitAt: 0,
          lastChatAt: 0,
          ws,
        };

        room.players.set(playerId, player);
        meta.playerId = playerId;
        meta.roomCode = room.code;
        meta.isAdmin = adminFlag;
        meta.isOwner = ownerFlag;

        sendJson(ws, {
          type: 'room:joined',
          playerId,
          roomCode: room.code,
          worldSeed: room.worldSeed,
          spawn: { x: player.x, z: player.z },
          players: Array.from(room.players.values()).map((pl) => serializePlayer(pl, room)),
          loots: room.loots,
          boss: serializeBoss(room.boss),
          chatHistory: room.chatHistory,
          chatMuted: room.mutedIds.has(playerId) || (room.chatMutedAll && !adminFlag),
          settings: getRoomSettingsPayload(room),
        });

        broadcastRoom(
          room,
          {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `${ownerFlag ? '👑 ' : ''}${player.name} entrou na arena!`,
            color: player.colorCss,
          },
          playerId,
        );
        return;
      }

      if (!meta.roomCode || !meta.playerId) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const actor = room.players.get(meta.playerId);
      if (!actor) return;

      if (msg.type === 'chat:send') {
        const now = Date.now();
        const cooldownMs = room.slowChat && !actor.isAdmin && !actor.isOwner ? 3000 : 380;
        if (now - actor.lastChatAt < cooldownMs) return;
        if ((room.mutedIds.has(actor.id) || room.chatMutedAll) && !actor.isAdmin && !actor.isOwner) {
          sendJson(actor.ws, {
            type: 'chat:muted',
            muted: true,
          });
          return;
        }
        const text = sanitizeChatText(msg.text);
        if (!text) return;
        actor.lastChatAt = now;
        const chatMsg: ServerChatMessage = {
          id: crypto.randomUUID(),
          senderId: actor.id,
          name: actor.name,
          colorCss: actor.colorCss,
          isAdmin: actor.isAdmin,
          isOwner: actor.isOwner,
          text,
          ts: now,
        };
        room.chatHistory.push(chatMsg);
        if (room.chatHistory.length > 40) {
          room.chatHistory.shift();
        }
        broadcastRoom(room, {
          type: 'chat:message',
          message: chatMsg,
        });
        return;
      }

      if (msg.type === 'player:state') {
        if (!actor.alive) return;
        const frozenNow = Date.now() < actor.frozenUntil;
        const nx = clamp(Number(msg.x), -HALF_WORLD, HALF_WORLD);
        const ny = clamp(Number(msg.y ?? 0), 0, 120);
        const nz = clamp(Number(msg.z), -HALF_WORLD, HALF_WORLD);
        if (!frozenNow && Math.hypot(nx - actor.x, nz - actor.z) <= 55) {
          actor.x = nx;
          actor.y = ny;
          actor.z = nz;
        }
        actor.facingAngle = clamp(Number(msg.facingAngle), -Math.PI * 2, Math.PI * 2);
        actor.aimAngle = clamp(Number(msg.aimAngle), -Math.PI * 2, Math.PI * 2);
        actor.walkSpeed = frozenNow ? 0 : clamp(Number(msg.walkSpeed), 0, 1);
        actor.biteTimer = clamp(Number(msg.biteTimer), 0, 1);
        // 59 regular weapons (0..58) for everyone & Admins + index 59 (admin_minigun) for Owners or lent players
        const maxWeaponIdx = actor.isOwner || actor.lentAdminMinigun ? ADMIN_WEAPON_INDEX : REGULAR_WEAPON_MAX_INDEX;
        actor.weaponIndex = Math.floor(clamp(Number(msg.weaponIndex), 0, maxWeaponIdx));
        actor.furyActive = Boolean(msg.furyActive);
        actor.shieldActive = Boolean(msg.shieldActive);
        if (typeof msg.skinId === 'string') {
          actor.skinId = sanitizeSkinId(msg.skinId, actor.isOwner);
        }
        if (actor.skinId === CUSTOM_SKIN_ID) {
          if (msg.customSkin && typeof msg.customSkin === 'object') {
            actor.customSkin = sanitizeCustomSkinConfig(msg.customSkin);
          }
        } else {
          actor.customSkin = undefined;
        }
        if (actor.isOwner && isKratosSkin(actor.skinId)) {
          actor.kratosWeapon = sanitizeKratosWeapon(msg.kratosWeapon ?? actor.kratosWeapon);
          actor.kratosLevel = Math.floor(clamp(Number(msg.kratosLevel ?? actor.kratosLevel ?? 1), 1, 5));
        } else {
          actor.kratosWeapon = undefined;
          actor.kratosLevel = undefined;
        }

        const nextMeters = clamp(Number(msg.meters), 1.0, 500000.0);
        if (nextMeters >= actor.meters && nextMeters - actor.meters <= 3500) {
          actor.meters = nextMeters;
        }
        actor.eaten = Math.max(actor.eaten, Math.floor(clamp(Number(msg.eaten), 0, 99999)));
        actor.phase = 1;

        if (!actor.isAdmin && !actor.isOwner && actor.meters > 1) {
          updateNormalPlayerRanking(actor.name, { meters: actor.meters, kills: actor.kills });
        }
        return;
      }

      if (msg.type === 'player:heal_item') {
        if (!actor.alive) return;
        const heal = clamp(Number(msg.amount), 0, 60);
        actor.hp = Math.min(actor.maxHp, actor.hp + heal);
        return;
      }

      if (msg.type === 'combat:shoot') {
        if (!actor.alive || Date.now() < actor.frozenUntil) return;
        const now = Date.now();
        const minGap = (actor.isOwner || actor.lentAdminMinigun) && actor.weaponIndex === ADMIN_WEAPON_INDEX ? 16 : 45;
        if (now - actor.lastShotAt < minGap) return;
        actor.lastShotAt = now;

        const kratosShoot = actor.isOwner && isKratosSkin(actor.skinId) && msg.kratosWeapon;
        broadcastRoom(
          room,
          {
            type: 'net:projectile',
            ownerId: actor.id,
            x: clamp(Number(msg.x), -HALF_WORLD, HALF_WORLD),
            y: clamp(Number(msg.y), 0.2, 160),
            z: clamp(Number(msg.z), -HALF_WORLD, HALF_WORLD),
            vx: clamp(Number(msg.vx), -650, 650),
            vy: clamp(Number(msg.vy), -320, 320),
            vz: clamp(Number(msg.vz), -650, 650),
            damage: clamp(Number(msg.damage), 1, 800),
            colorHex: Number(msg.colorHex) || actor.colorHex,
            explosive: Boolean(msg.explosive),
            pierce: Boolean(msg.pierce),
            hitscan: Boolean(msg.hitscan),
            gravity: clamp(Number(msg.gravity ?? 0), 0, 150),
            firework: Boolean(msg.firework),
            airBurstDist: clamp(Number(msg.airBurstDist ?? 0), 0, 120),
            tracerLen: clamp(Number(msg.tracerLen ?? 0), 0, 260),
            homing: Boolean(msg.homing),
            ...(typeof msg.throwableKind === 'string' &&
            ['sticky', 'frag', 'smoke', 'mine', 'molotov', 'emp', 'cluster'].includes(msg.throwableKind)
              ? {
                  throwableKind: msg.throwableKind,
                  explosiveRadius: clamp(Number(msg.explosiveRadius ?? 8), 3, 24),
                  burnDuration: clamp(Number(msg.burnDuration ?? 0), 0, 12),
                  smokeDuration: clamp(Number(msg.smokeDuration ?? 0), 0, 14),
                }
              : {}),
            ...(kratosShoot
              ? {
                  kratosWeapon: sanitizeKratosWeapon(msg.kratosWeapon),
                  kratosLevel: Math.floor(clamp(Number(msg.kratosLevel ?? 1), 1, 5)),
                }
              : {}),
            radius: clamp(Number(msg.radius), 0.12, 2.5),
            life: clamp(Number(msg.life), 0.04, 5.0),
          },
          actor.id,
        );
        return;
      }

      if (msg.type === 'combat:detonate_sticky') {
        if (!actor.alive || Date.now() < actor.frozenUntil) return;
        broadcastRoom(
          room,
          {
            type: 'net:detonate_sticky',
            ownerId: actor.id,
            x: actor.x,
            z: actor.z,
          },
          actor.id,
        );
        return;
      }

      if (msg.type === 'combat:hit') {
        if (!actor.alive || typeof msg.targetId !== 'string') return;
        const target = room.players.get(msg.targetId);
        if (!target || !target.alive || target.id === actor.id) return;
        const now = Date.now();
        if (now - actor.lastHitAt < 70) return;
        actor.lastHitAt = now;

        if (!room.pvpEnabled) {
          sendJson(actor.ws, {
            type: 'net:blocked',
            targetId: target.id,
            x: target.x,
            z: target.z,
            reason: 'truce',
          });
          return;
        }

        if (target.shieldActive || target.godMode) {
          sendJson(actor.ws, {
            type: 'net:blocked',
            targetId: target.id,
            x: target.x,
            z: target.z,
            reason: target.godMode ? 'god' : 'shield',
          });
          return;
        }

        const kind = msg.kind === 'chomp' ? 'chomp' : 'weapon';
        const dist = Math.hypot(actor.x - target.x, actor.z - target.z);
        let dmg = clamp(Number(msg.damage), 1, 220);

        if (kind === 'chomp') {
          if (dist > 28) return;
          if (actor.meters >= target.meters * 1.15 || actor.furyActive) {
            dmg = Math.max(dmg, 100);
          } else {
            dmg = Math.min(dmg, 24);
          }
        }

        dmg = clamp(dmg * room.damageMult, 1, 800);
        target.hp = Math.max(0, target.hp - dmg);
        if (room.vampirePvp && actor.alive) {
          actor.hp = Math.min(actor.maxHp, actor.hp + Math.round(dmg * 0.35));
        }
        sendJson(target.ws, {
          type: 'net:damaged',
          hp: target.hp,
          damage: Math.round(dmg),
          byName: actor.name,
        });

        if (target.hp <= 0) {
          target.alive = false;
          target.respawnAt = now + (room.fastRespawn ? 1800 : 3500);
          actor.kills += 1;
          actor.meters = Number((actor.meters + Math.max(1.8, target.meters * 0.28)).toFixed(1));
          if (!actor.isAdmin && !actor.isOwner) {
            updateNormalPlayerRanking(actor.name, { meters: actor.meters, kills: actor.kills });
            saveStore();
          }
          broadcastRoom(room, {
            type: 'net:eliminated',
            victimId: target.id,
            victimName: target.name,
            killerId: actor.id,
            killerName: actor.name,
            killerMeters: Number(actor.meters.toFixed(1)),
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `${actor.name} devorou/eliminou ${target.name}!`,
            color: actor.colorCss,
          });
        }
        return;
      }

      if (msg.type === 'combat:hit_boss') {
        if (!actor.alive || !room.boss || room.boss.hp <= 0) return;
        const rawDmg = clamp(Number(msg.damage), 1, 3500);
        const dmg = Math.max(1, Math.round(rawDmg * Math.max(1, room.damageMult * 0.65)));
        room.boss.hp = Math.max(0, room.boss.hp - dmg);
        room.boss.lastHitAt = Date.now();
        if (room.vampirePvp && actor.alive) {
          actor.hp = Math.min(actor.maxHp, actor.hp + Math.min(18, Math.round(dmg * 0.08)));
        }
        if (room.boss.hp <= 0) {
          defeatRoomBoss(room, actor.name, actor);
        }
        return;
      }

      if (msg.type === 'player:skill') {
        if (!actor.alive || typeof msg.slot !== 'string') return;
        const isKratosRunicSlot =
          msg.slot === 'r1' || msg.slot === 'r2' || msg.slot === 'r3' || msg.slot === 'r4';
        if (!isKratosRunicSlot) return;
        if (!actor.isOwner) return;
        broadcastRoom(
          room,
          {
            type: 'net:skill',
            playerId: actor.id,
            slot: msg.slot,
            x: actor.x,
            z: actor.z,
            tx: clamp(Number(msg.tx ?? actor.x), -HALF_WORLD, HALF_WORLD),
            tz: clamp(Number(msg.tz ?? actor.z), -HALF_WORLD, HALF_WORLD),
            colorHex: actor.colorHex,
          },
          actor.id,
        );
        return;
      }

      if (msg.type === 'loot:claim') {
        if (!actor.alive || typeof msg.lootId !== 'string') return;
        const idx = room.loots.findIndex((l) => l.id === msg.lootId);
        if (idx === -1) return;
        const loot = room.loots[idx];
        if (Math.hypot(actor.x - loot.x, actor.z - loot.z) > 20) return;

        room.loots.splice(idx, 1);
        room.loots.push(createLootEntry());
        sendJson(actor.ws, {
          type: 'loot:granted',
          itemId: loot.itemId,
          x: loot.x,
          z: loot.z,
        });
        return;
      }

      if (msg.type === 'admin:action') {
        const tokenUser = getSessionUserFromToken(msg.authToken);
        if (tokenUser) {
          meta.authedNick = tokenUser.nick;
          meta.isAdmin = tokenUser.isAdmin;
          meta.isOwner = tokenUser.isOwner;
        }

        const envAdminPass = process.env.ADMIN_PASSWORD || '';
        const hasValidAdminPass =
          envAdminPass.length > 0 &&
          typeof msg.adminKey === 'string' &&
          msg.adminKey.length === envAdminPass.length &&
          crypto.timingSafeEqual(Buffer.from(msg.adminKey), Buffer.from(envAdminPass));

        const envOwnerPass = process.env.OWNER_PASSWORD || '';
        const hasValidOwnerPass =
          envOwnerPass.length > 0 &&
          typeof msg.ownerKey === 'string' &&
          msg.ownerKey.length === envOwnerPass.length &&
          crypto.timingSafeEqual(Buffer.from(msg.ownerKey), Buffer.from(envOwnerPass));

        const freshAuthedOwner = Boolean(meta.authedNick && isNickOwner(normalizeNickKey(meta.authedNick)));
        const freshAuthedAdmin = Boolean(meta.authedNick && isNickAdmin(normalizeNickKey(meta.authedNick)));
        const freeAdminInRoom = room.freeAdminUntil > Date.now();

        const authorizedOwner = actor.isOwner || meta.isOwner || freshAuthedOwner || hasValidOwnerPass;
        const permanentAdmin =
          authorizedOwner || actor.isAdmin || meta.isAdmin || freshAuthedAdmin || hasValidAdminPass;
        const authorizedAdmin = permanentAdmin || freeAdminInRoom;

        if (!authorizedAdmin) {
          sendJson(actor.ws, { type: 'room:error', error: 'Permissão de Admin negada. Faça login com conta Admin ou aguarde um evento Free Admin.' });
          return;
        }
        if (authorizedOwner) {
          actor.isOwner = true;
          actor.isAdmin = true;
          meta.isOwner = true;
          meta.isAdmin = true;
        } else if (permanentAdmin) {
          actor.isAdmin = true;
          meta.isAdmin = true;
        }

        const action = typeof msg.action === 'string' ? msg.action : '';
        const requestedRole = msg.role === 'owner' ? 'owner' : 'admin';
        const actionId = typeof msg.actionId === 'string' ? msg.actionId : '';

        // Owner-only gate for legacy OP/announce actions, Admin Abuse events, and any own_m_* / role=owner
        const OWNER_ONLY_LEGACY_ACTIONS = new Set([
          'admin_abuse',
          'set_global_theme',
          'global_announce',
          'announce',
          'set_room_tier',
          'reset_room',
          'set_size',
          'toggle_god',
          'smite_player',
          'kick_player',
          'mp_smite_all',
          'mp_shrink_all',
          'mp_freeze_all',
          'mp_meteor_storm',
        ]);

        if (
          requestedRole === 'owner' ||
          actionId.startsWith('own_') ||
          OWNER_ONLY_LEGACY_ACTIONS.has(action)
        ) {
          if (!authorizedOwner) {
            sendJson(actor.ws, { type: 'room:error', error: 'Ação exclusiva do Painel Owner!' });
            return;
          }
        }

        const getValidTarget = (): ServerPlayer | null => {
          if (typeof msg.targetId !== 'string' || !msg.targetId) {
            sendJson(actor.ws, { type: 'room:error', error: 'Selecione um jogador alvo no painel primeiro.' });
            return null;
          }
          const t = room.players.get(msg.targetId) ?? null;
          if (!t) {
            sendJson(actor.ws, { type: 'room:error', error: 'Jogador alvo não está mais na sala.' });
            return null;
          }
          // Regular admins cannot target Owners
          if (t.isOwner && !authorizedOwner) {
            sendJson(actor.ws, { type: 'room:error', error: 'Admins não podem alterar Owners.' });
            return null;
          }
          return t;
        };

        if (action === 'admin_abuse') {
          const eventId = typeof msg.eventId === 'string' ? msg.eventId : '';
          const evDef = ADMIN_ABUSE_MAP.get(eventId);
          if (!evDef) return;
          const now = Date.now();

          if (eventId === 'ev_stop_events') {
            room.activeEvent = null;
            room.freeAdminUntil = 0;
            room.pvpEnabled = true;
            room.damageMult = 1;
            room.speedArena = false;
            room.lowGravity = false;
            room.vampirePvp = false;
            room.fastRespawn = false;
            for (const p of room.players.values()) {
              p.lentAdminMinigun = false;
              if (!p.isOwner && p.weaponIndex === ADMIN_WEAPON_INDEX) {
                p.weaponIndex = 0;
                sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: 0, lentAdminMinigun: false });
              }
            }
            broadcastRoom(room, { type: 'net:admin_abuse_event', event: null, soundKind: 'stop' });
            broadcastRoom(room, {
              type: 'net:admin_announce',
              title: 'EVENTOS ENCERRADOS',
              text: `${actor.name} restaurou o clima e as regras normais da sala.`,
              byName: actor.name,
            });
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: `🔄 ${actor.name} encerrou todos os eventos Admin Abuse.`,
              color: '#94a3b8',
            });
            broadcastRoom(room, {
              type: 'room:state',
              players: Array.from(room.players.values()).map((pl) => serializePlayer(pl, room)),
              loots: room.loots,
              boss: serializeBoss(room.boss),
              settings: getRoomSettingsPayload(room),
            });
            return;
          }

          const activeEv: ActiveRoomEvent = {
            id: evDef.id,
            name: evDef.name,
            theme: evDef.theme,
            particleMode: evDef.particleMode,
            freeAdmin: Boolean(evDef.grantsFreeAdmin),
            startedAt: now,
            endsAt: now + evDef.durationSec * 1000,
            byName: actor.name,
          };
          room.activeEvent = activeEv;

          if (evDef.grantsFreeAdmin) {
            room.freeAdminUntil = activeEv.endsAt;
          }

          const grantLootBatch = (qty: number, itemPool?: ItemId[]) => {
            let added = 0;
            while (added < qty && room.loots.length < 48) {
              const chosen = itemPool
                ? itemPool[added % itemPool.length]
                : LOOT_ITEMS[Math.floor(Math.random() * LOOT_ITEMS.length)];
              room.loots.push(createTypedLootEntry(chosen));
              added++;
            }
          };

          const setAllWeapon = (weaponId: string) => {
            const wi = pickWeaponIndexById(weaponId, 0);
            for (const p of room.players.values()) {
              p.weaponIndex = wi;
              sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: wi });
            }
          };

          switch (evDef.id) {
            case 'ev_halloween':
              room.vampirePvp = true;
              grantLootBatch(14, ['relic_fang', 'relic_crown', 'burger']);
              break;
            case 'ev_natal':
              grantLootBatch(16);
              for (const p of room.players.values()) {
                p.alive = true;
                p.respawnAt = 0;
                p.hp = p.maxHp;
                p.meters = Math.min(500000, Number((p.meters + 20).toFixed(1)));
                sendJson(p.ws, { type: 'net:admin_sync', meters: p.meters, hp: p.hp, fxConfetti: true });
              }
              break;
            case 'ev_ano_novo':
              setAllWeapon('lanca_fogos_artificio');
              for (const p of room.players.values()) {
                p.meters = Math.min(500000, Number((p.meters + 30).toFixed(1)));
                sendJson(p.ws, { type: 'net:admin_sync', meters: p.meters, fxConfetti: true });
              }
              break;
            case 'ev_pascoa':
              room.lowGravity = true;
              grantLootBatch(24, ['burger', 'medkit', 'relic_crown', 'relic_fang']);
              break;
            case 'ev_carnaval':
              room.speedArena = true;
              for (const p of room.players.values()) {
                const wi = crypto.randomInt(0, REGULAR_WEAPON_MAX_INDEX + 1);
                p.weaponIndex = wi;
                sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: wi, fxConfetti: true });
              }
              break;
            case 'ev_dia_mortos':
              room.damageMult = 2.5;
              room.vampirePvp = true;
              grantLootBatch(14, ['relic_crown', 'relic_fang']);
              break;
            case 'ev_sao_joao':
              setAllWeapon('lanca_fogos_artificio');
              for (const p of room.players.values()) {
                p.alive = true;
                p.respawnAt = 0;
                p.hp = p.maxHp;
                sendJson(p.ws, { type: 'net:admin_sync', hp: p.hp, fxConfetti: true });
              }
              break;
            case 'ev_sexta_13':
              room.damageMult = 5;
              room.pvpEnabled = true;
              spawnRoomBoss(room, 'own_m_boss_exu', actor.name);
              break;
            case 'ev_cyber_semana':
              room.speedArena = true;
              setAllWeapon('canhao_eletrico');
              break;
            case 'ev_free_admin':
              for (const p of room.players.values()) {
                sendJson(p.ws, { type: 'net:admin_sync', fxConfetti: true });
              }
              break;
            case 'ev_free_minigun':
              for (const p of room.players.values()) {
                p.weaponIndex = ADMIN_WEAPON_INDEX;
                p.lentAdminMinigun = true;
                sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: ADMIN_WEAPON_INDEX, lentAdminMinigun: true });
              }
              break;
            case 'ev_god_bless':
              for (const p of room.players.values()) {
                p.alive = true;
                p.respawnAt = 0;
                p.hp = p.maxHp;
                p.shieldActive = true;
                p.meters = Math.min(500000, Number((p.meters + 100).toFixed(1)));
                sendJson(p.ws, { type: 'net:admin_sync', meters: p.meters, hp: p.hp, shieldActive: true, resetCooldowns: true });
              }
              break;
            case 'ev_truce_party':
              room.pvpEnabled = false;
              grantLootBatch(24);
              for (const p of room.players.values()) {
                p.alive = true;
                p.respawnAt = 0;
                p.hp = p.maxHp;
                sendJson(p.ws, { type: 'net:admin_sync', hp: p.hp, fxConfetti: true });
              }
              break;
            case 'ev_colossus_war':
              for (const p of room.players.values()) {
                p.meters = Math.max(300, p.meters);
                sendJson(p.ws, { type: 'net:admin_sync', meters: p.meters });
              }
              break;
            case 'ev_tiny_arena':
              room.speedArena = true;
              for (const p of room.players.values()) {
                if (!p.isOwner && p.id !== actor.id) {
                  p.meters = 1.5;
                  sendJson(p.ws, { type: 'net:admin_sync', meters: 1.5 });
                }
              }
              break;
            case 'ev_hyper_evolucao':
              grantLootBatch(18, ['burger']);
              for (const p of room.players.values()) {
                p.meters = Math.min(500000, Number((p.meters + 50).toFixed(1)));
                sendJson(p.ws, { type: 'net:admin_sync', meters: p.meters });
              }
              break;
            case 'ev_fast_respawn_brawl':
              room.pvpEnabled = true;
              room.fastRespawn = true;
              room.speedArena = true;
              room.damageMult = 2.5;
              break;
            case 'ev_zero_gravity_relics':
              room.lowGravity = true;
              grantLootBatch(20, ['relic_fang', 'relic_crown']);
              break;
            case 'ev_blood_moon':
              room.damageMult = 5;
              room.vampirePvp = true;
              break;
            case 'ev_blizzard':
              room.lowGravity = true;
              for (const p of room.players.values()) {
                if (p.id === actor.id || p.isOwner) continue;
                p.frozenUntil = now + 4000;
                sendJson(p.ws, { type: 'net:admin_sync', frozenMs: 4000 });
              }
              break;
            case 'ev_meteor_apocalypse': {
              const strikes = Array.from({ length: 24 }, () => ({
                x: Number(((Math.random() - 0.5) * 400).toFixed(1)),
                z: Number(((Math.random() - 0.5) * 400).toFixed(1)),
              }));
              for (const p of room.players.values()) {
                sendJson(p.ws, { type: 'net:admin_sync', meteorStorm: strikes });
                if (p.id !== actor.id && p.alive && !p.godMode && !p.shieldActive) {
                  p.hp = Math.max(1, p.hp - 40);
                  sendJson(p.ws, { type: 'net:damaged', hp: p.hp, damage: 40, byName: 'Meteoro Evento' });
                }
              }
              break;
            }
            case 'ev_nuke_party': {
              room.damageMult = 10;
              const strikes = Array.from({ length: 28 }, () => ({
                x: Number(((Math.random() - 0.5) * 420).toFixed(1)),
                z: Number(((Math.random() - 0.5) * 420).toFixed(1)),
              }));
              for (const p of room.players.values()) {
                sendJson(p.ws, { type: 'net:admin_sync', meteorStorm: strikes });
                if (p.id !== actor.id && p.alive && !p.godMode) {
                  p.hp = Math.max(1, Math.round(p.hp * 0.25));
                  sendJson(p.ws, { type: 'net:damaged', hp: p.hp, damage: 75, byName: 'Nuke Evento' });
                }
              }
              break;
            }
            case 'ev_lunar_gravity':
              room.lowGravity = true;
              room.speedArena = true;
              break;
            case 'ev_lightning_storm':
              for (const p of room.players.values()) {
                if (p.id === actor.id || !p.alive || p.godMode) continue;
                p.hp = Math.max(1, p.hp - 50);
                broadcastRoom(room, { type: 'net:skill', playerId: actor.id, slot: 's4', x: p.x, z: p.z, tx: p.x, tz: p.z, colorHex: 0x38bdf8 });
                sendJson(p.ws, { type: 'net:damaged', hp: p.hp, damage: 50, byName: 'Tempestade de Raios' });
              }
              break;
            case 'ev_toxic_outbreak':
              room.damageMult = 2.5;
              grantLootBatch(12, ['medkit', 'ammo_crate']);
              break;
            case 'ev_eclipse_total':
              for (const p of room.players.values()) {
                sendJson(p.ws, { type: 'net:admin_sync', invisMs: 12000 });
              }
              break;
            case 'ev_war_atomizer':
              room.lowGravity = true;
              setAllWeapon('up_n_atomizer');
              break;
            case 'ev_war_rpg':
              room.damageMult = 2.5;
              room.fastRespawn = true;
              setAllWeapon('lanca_foguetes');
              break;
            case 'ev_war_railgun':
              setAllWeapon('canhao_eletrico');
              break;
            case 'ev_war_homing':
              setAllWeapon('lanca_misseis_teleguiado');
              break;
            case 'ev_war_sniper':
              room.damageMult = 5;
              setAllWeapon('rifle_precisao_pesado_mk2');
              break;
            case 'ev_war_random':
              for (const p of room.players.values()) {
                const wi = Math.min(REGULAR_WEAPON_MAX_INDEX, Math.max(25, crypto.randomInt(25, REGULAR_WEAPON_MAX_INDEX + 1)));
                p.weaponIndex = wi;
                sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: wi, fxConfetti: true });
              }
              break;
            case 'ev_war_sticky':
              room.fastRespawn = true;
              setAllWeapon('bomba_adesiva');
              break;
            case 'ev_war_granadas':
              room.fastRespawn = true;
              for (const p of room.players.values()) {
                const wi = pickRandomRegularWeaponByCategory('throwables');
                p.weaponIndex = wi;
                sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: wi, fxConfetti: true });
              }
              break;
            case 'ev_tema_grego':
              applyGlobalThemeUpdate('grecia_olimpo', actor.name);
              room.speedArena = true;
              for (const p of room.players.values()) {
                p.shieldActive = true;
                sendJson(p.ws, { type: 'net:admin_sync', shieldActive: true, fxPulse: true });
              }
              break;
            case 'ev_tema_nordico':
              applyGlobalThemeUpdate('mitologia_nordica', actor.name);
              room.lowGravity = true;
              room.damageMult = 2.5;
              break;
            case 'ev_tema_roma':
              applyGlobalThemeUpdate('roma_imperio', actor.name);
              room.damageMult = 2.5;
              grantLootBatch(14, ['relic_crown', 'medkit']);
              break;
            case 'ev_tema_steampunk':
              applyGlobalThemeUpdate('steampunk_vapor', actor.name);
              room.speedArena = true;
              setAllWeapon('rifle_magnetico');
              break;
            case 'ev_tema_atlantida':
              applyGlobalThemeUpdate('atlantida_abismo', actor.name);
              room.lowGravity = true;
              setAllWeapon('pistola_plasma');
              break;
            case 'ev_tema_medieval':
              applyGlobalThemeUpdate('era_medieval', actor.name);
              grantLootBatch(16, ['relic_crown', 'relic_fang', 'burger']);
              break;
            case 'ev_boss_lakers':
              spawnRoomBoss(room, 'own_m_boss_crow', actor.name);
              break;
            case 'ev_boss_exu':
              spawnRoomBoss(room, 'own_m_boss_exu', actor.name);
              break;
            case 'ev_boss_kaiju':
              spawnRoomBoss(room, 'own_m_boss_kaiju', actor.name);
              break;
            case 'ev_boss_magma':
              spawnRoomBoss(room, 'own_m_boss_magma', actor.name);
              break;
            case 'ev_boss_exu_omega':
              spawnRoomBoss(room, 'own_m_boss_exu_omega', actor.name);
              break;
            case 'ev_boss_zeus':
              spawnRoomBoss(room, 'own_m_boss_zeus', actor.name);
              break;
          }

          broadcastRoom(room, {
            type: 'net:admin_abuse_event',
            event: activeEv,
            soundKind: evDef.grantsFreeAdmin ? 'free_admin' : 'event',
          });
          broadcastRoom(room, {
            type: 'net:admin_announce',
            title: `EVENTO OWNER: ${evDef.name.toUpperCase()}`,
            text: evDef.desc,
            byName: actor.name,
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `🎉 ADMIN ABUSE (${actor.name}): ${evDef.name}!`,
            color: evDef.accent,
          });
          broadcastRoom(room, {
            type: 'room:state',
            players: Array.from(room.players.values()).map((pl) => serializePlayer(pl, room)),
            loots: room.loots,
            boss: serializeBoss(room.boss),
            settings: getRoomSettingsPayload(room),
          });
          return;
        }

        // ─── Legacy / Explicit Actions (Owner-protected where applicable) ───
        if (action === 'set_global_theme') {
          const rawId = msg.themeId;
          let nextId: GlobalThemeId | null = null;
          if (typeof rawId === 'string' && rawId.trim() !== '' && rawId !== 'none') {
            if (!GLOBAL_THEME_MAP.has(rawId as GlobalThemeId)) return;
            nextId = rawId as GlobalThemeId;
          }
          applyGlobalThemeUpdate(nextId, actor.name);
          return;
        }

        if (action === 'global_announce') {
          const rawAudience = msg.audience;
          const audience: AnnouncementAudience =
            rawAudience === 'special' || rawAudience === 'public' || rawAudience === 'private'
              ? rawAudience
              : 'all';
          const text = String(msg.text ?? '').replace(/[\r\n\t<>]/g, '').trim().slice(0, 140);
          const title =
            String(msg.title ?? 'ANÚNCIO OWNER').replace(/[\r\n\t<>]/g, '').trim().slice(0, 48) ||
            'ANÚNCIO OWNER';
          if (!text) return;
          broadcastGlobalAnnouncement(title, text, actor.name, audience);
          return;
        }

        if (action === 'announce') {
          const text = String(msg.text ?? '').replace(/[\r\n\t<>]/g, '').trim().slice(0, 90);
          if (!text) return;
          broadcastRoom(room, {
            type: 'net:admin_announce',
            title: `AVISO OWNER: ${actor.name.toUpperCase()}`,
            text,
            byName: actor.name,
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `[OWNER] ${text}`,
            color: '#facc15',
          });
          return;
        }

        if (action === 'set_visibility') {
          room.visibility = msg.visibility === 'private' ? 'private' : 'public';
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text:
              room.visibility === 'public'
                ? 'Sala definida como PÚBLICA.'
                : 'Sala definida como PRIVADA (código).',
            color: '#38bdf8',
          });
          return;
        }

        if (action === 'set_room_tier') {
          room.roomTier = sanitizeRoomTier(msg.roomTier);
          const labels: Record<RoomTier, string> = {
            normal: 'NORMAL',
            especial: 'ESPECIAL',
            vip: 'VIP OWNER',
            evento: 'EVENTO OFICIAL',
          };
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `👑 OWNER marcou esta sala como ${labels[room.roomTier]}!`,
            color: '#facc15',
          });
          return;
        }

        if (action === 'set_size') {
          const target = typeof msg.targetId === 'string' && msg.targetId ? getValidTarget() : actor;
          if (!target) return;
          const m = clamp(Number(msg.meters), 0.5, 500000);
          target.meters = Number(m.toFixed(1));
          target.phase = 1;
          target.hp = target.maxHp;
          target.alive = true;
          target.respawnAt = 0;
          sendJson(target.ws, {
            type: 'net:admin_sync',
            meters: target.meters,
            hp: target.hp,
            godMode: target.godMode,
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `👑 OWNER definiu ${target.name} para ${target.meters.toFixed(1)}m na arena!`,
            color: '#facc15',
          });
          return;
        }

        // ─── Unified 140-Option Dispatcher (`panel_action`) ───
        const resolvedId = action === 'panel_action' ? actionId : '';
        if (action === 'panel_action') {
          if (requestedRole === 'owner') {
            if (!VALID_OWNER_MP_IDS.has(resolvedId)) return;
          } else {
            if (!VALID_ADMIN_MP_IDS.has(resolvedId)) return;
          }
        }

        // Map legacy names to equivalent unified actions so older hooks still work safely
        const effectiveAction =
          resolvedId ||
          (action === 'toggle_pvp'
            ? 'adm_m_pvp_toggle'
            : action === 'toggle_damage_mult'
              ? authorizedOwner
                ? 'own_m_dmg_25x'
                : 'adm_m_dmg_150'
              : action === 'loot_rain'
                ? authorizedOwner
                  ? 'own_m_loot_12'
                  : 'adm_m_loot_6'
                : action === 'global_boost'
                  ? authorizedOwner
                    ? 'own_m_bless_15'
                    : 'adm_m_bless_10m'
                  : action === 'gather_all'
                    ? 'adm_m_gather_circle'
                    : action === 'reset_room'
                      ? 'own_m_reset_room'
                      : action === 'toggle_god'
                        ? 'own_m_god_toggle'
                        : action === 'heal'
                          ? typeof msg.targetId === 'string' && msg.targetId
                            ? 'adm_m_target_heal'
                            : 'adm_m_heal_self'
                          : action === 'smite_player'
                            ? 'own_m_target_smite'
                            : action === 'kick_player'
                              ? 'own_m_target_kick'
                              : action === 'mp_heal_all'
                                ? 'own_m_heal_all'
                                : action === 'mp_smite_all'
                                  ? 'own_m_smite_all'
                                  : action === 'mp_freeze_all'
                                    ? 'own_m_freeze_all'
                                    : action === 'mp_speed_arena'
                                      ? 'adm_m_speed_arena'
                                      : action === 'mp_low_gravity'
                                        ? 'adm_m_low_grav'
                                        : action === 'mp_vampire_pvp'
                                          ? 'adm_m_vampire_pvp'
                                          : action === 'mp_giant_all'
                                            ? 'own_m_giant_all'
                                            : action === 'mp_shrink_all'
                                              ? 'own_m_shrink_all'
                                              : action === 'mp_scramble_positions'
                                                ? 'adm_m_scramble_pos'
                                                : action === 'mp_shield_all'
                                                  ? 'own_m_shield_all'
                                                  : action === 'mp_strip_shields'
                                                    ? 'own_m_strip_shields'
                                                    : action === 'mp_meteor_storm'
                                                      ? 'own_m_meteor_storm'
                                                      : action === 'mp_random_weapons'
                                                        ? 'adm_m_rnd_all'
                                                        : action === 'mp_clear_chat'
                                                          ? 'adm_m_clear_chat'
                                                          : action === 'mp_toggle_mute'
                                                            ? typeof msg.targetId === 'string' && msg.targetId
                                                              ? 'adm_m_target_mute'
                                                              : 'adm_m_mute_all'
                                                            : '');

        if (!effectiveAction) return;

        switch (effectiveAction) {
          // ======================== ADMIN MP (70) ========================
          case 'adm_m_vis_public':
          case 'own_m_vis_public': {
            room.visibility = 'public';
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `${actor.name} tornou a sala PÚBLICA.`, color: '#38bdf8' });
            break;
          }
          case 'adm_m_vis_private':
          case 'own_m_vis_private': {
            room.visibility = 'private';
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `${actor.name} tornou a sala PRIVADA (código).`, color: '#38bdf8' });
            break;
          }
          case 'adm_m_pvp_toggle':
          case 'own_m_pvp_toggle': {
            room.pvpEnabled = !room.pvpEnabled;
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: room.pvpEnabled ? `${actor.name} liberou o PvP na arena.` : `${actor.name} ativou Trégua (PvP pausado).`,
              color: room.pvpEnabled ? '#f87171' : '#38bdf8',
            });
            break;
          }
          case 'adm_m_mute_all':
          case 'own_m_mute_all': {
            room.chatMutedAll = !room.chatMutedAll;
            for (const p of room.players.values()) {
              if (!p.isAdmin && !p.isOwner) {
                sendJson(p.ws, { type: 'chat:muted', muted: room.chatMutedAll || room.mutedIds.has(p.id) });
              }
            }
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: room.chatMutedAll ? `${actor.name} silenciou o chat da sala.` : `${actor.name} liberou o chat da sala.`,
              color: '#94a3b8',
            });
            break;
          }
          case 'adm_m_clear_chat':
          case 'own_m_clear_chat': {
            room.chatHistory = [];
            broadcastRoom(room, { type: 'chat:cleared' });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `${actor.name} limpou o chat da sala.`, color: '#94a3b8' });
            break;
          }
          case 'adm_m_slow_chat': {
            room.slowChat = !room.slowChat;
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: room.slowChat ? 'Admin ativou Chat Modo Lento (3s).' : 'Chat Modo Lento desativado.',
              color: '#38bdf8',
            });
            break;
          }
          case 'adm_m_heal_self': {
            actor.alive = true;
            actor.respawnAt = 0;
            actor.hp = Math.min(actor.maxHp, actor.hp + Math.max(50, Math.round(actor.maxHp * 0.5)));
            sendJson(actor.ws, { type: 'net:admin_sync', hp: actor.hp });
            break;
          }
          case 'adm_m_tp_center_self':
          case 'own_m_tp_center': {
            actor.x = 0;
            actor.z = 0;
            sendJson(actor.ws, { type: 'net:admin_sync', x: 0, z: 0 });
            break;
          }
          case 'adm_m_tp_north_self': {
            actor.x = 0;
            actor.z = -180;
            sendJson(actor.ws, { type: 'net:admin_sync', x: 0, z: -180 });
            break;
          }
          case 'adm_m_tp_south_self': {
            actor.x = 0;
            actor.z = 180;
            sendJson(actor.ws, { type: 'net:admin_sync', x: 0, z: 180 });
            break;
          }
          case 'adm_m_tp_east_self': {
            actor.x = 180;
            actor.z = 0;
            sendJson(actor.ws, { type: 'net:admin_sync', x: 180, z: 0 });
            break;
          }
          case 'adm_m_tp_west_self': {
            actor.x = -180;
            actor.z = 0;
            sendJson(actor.ws, { type: 'net:admin_sync', x: -180, z: 0 });
            break;
          }
          case 'adm_m_loot_3':
          case 'adm_m_loot_6': {
            const qty = effectiveAction === 'adm_m_loot_6' ? 6 : 3;
            let added = 0;
            while (added < qty && room.loots.length < 36) {
              room.loots.push(createLootEntry());
              added++;
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `Admin dropou +${added} caixas de suprimentos.`, color: '#fbbf24' });
            break;
          }
          case 'adm_m_loot_medkits':
          case 'adm_m_loot_burgers':
          case 'adm_m_loot_ammo': {
            const item: ItemId =
              effectiveAction === 'adm_m_loot_medkits'
                ? 'medkit'
                : effectiveAction === 'adm_m_loot_burgers'
                  ? 'burger'
                  : 'ammo_crate';
            let added = 0;
            while (added < 5 && room.loots.length < 38) {
              room.loots.push(createTypedLootEntry(item));
              added++;
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `Admin supriu +${added} caixas na arena!`, color: '#34d399' });
            break;
          }
          case 'adm_m_loot_relics': {
            let added = 0;
            while (added < 2 && room.loots.length < 38) {
              room.loots.push(createTypedLootEntry(added % 2 === 0 ? 'relic_fang' : 'relic_crown'));
              added++;
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `Admin colocou +${added} relíquias na arena.`, color: '#c084fc' });
            break;
          }
          case 'adm_m_clear_loots':
          case 'own_m_clear_loots': {
            room.loots = [];
            for (let i = 0; i < 6; i++) room.loots.push(createLootEntry());
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `${actor.name} limpou o excesso de caixas no chão.`, color: '#94a3b8' });
            break;
          }
          case 'adm_m_heal_all_50': {
            for (const p of room.players.values()) {
              if (!p.alive) continue;
              p.hp = Math.min(p.maxHp, p.hp + 50);
              sendJson(p.ws, { type: 'net:admin_sync', hp: p.hp });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'Admin curou +50 HP dos jogadores vivos.', color: '#34d399' });
            break;
          }
          case 'adm_m_revive_all': {
            for (const p of room.players.values()) {
              if (!p.alive) {
                p.alive = true;
                p.respawnAt = 0;
                p.hp = p.maxHp;
                sendJson(p.ws, { type: 'net:admin_sync', hp: p.hp, x: p.x, z: p.z });
              }
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'Admin reviveu jogadores caídos na arena!', color: '#34d399' });
            break;
          }
          case 'adm_m_bless_5m':
          case 'adm_m_bless_10m': {
            const gain = effectiveAction === 'adm_m_bless_10m' ? 10 : 5;
            const cap = effectiveAction === 'adm_m_bless_10m' ? 150 : 120;
            for (const p of room.players.values()) {
              if (p.meters < cap) {
                p.meters = Math.min(cap, Number((p.meters + gain).toFixed(1)));
                sendJson(p.ws, { type: 'net:admin_sync', meters: p.meters });
              }
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `Admin concedeu bônus justo de +${gain}m na arena.`, color: '#a3e635' });
            break;
          }
          case 'adm_m_shield_self':
          case 'own_m_shield_self': {
            actor.shieldActive = true;
            sendJson(actor.ws, { type: 'net:admin_sync', shieldActive: true });
            break;
          }
          case 'adm_m_scramble_loots': {
            room.loots = room.loots.map((l) => createTypedLootEntry(l.itemId));
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'Admin reposicionou as caixas de loot.', color: '#fbbf24' });
            break;
          }
          case 'adm_m_respawn_fast': {
            room.fastRespawn = !room.fastRespawn;
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: room.fastRespawn ? 'Admin ativou Respawn Ágil (1.8s)!' : 'Respawn voltou ao tempo padrão (3.5s).',
              color: '#38bdf8',
            });
            break;
          }
          case 'adm_m_speed_arena':
          case 'own_m_speed_arena': {
            room.speedArena = !room.speedArena;
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: room.speedArena ? `${actor.name} ativou Arena Turbo 2x!` : 'Velocidade da arena restaurada!',
              color: '#38bdf8',
            });
            break;
          }
          case 'adm_m_low_grav':
          case 'own_m_low_grav': {
            room.lowGravity = !room.lowGravity;
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: room.lowGravity ? `${actor.name} ativou Gravidade Lunar na arena!` : 'Gravidade da arena restaurada!',
              color: '#a78bfa',
            });
            break;
          }
          case 'adm_m_vampire_pvp':
          case 'own_m_vampire_pvp': {
            room.vampirePvp = !room.vampirePvp;
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: room.vampirePvp ? `${actor.name} ativou Modo PvP Vampiro!` : 'Modo PvP Vampiro desativado!',
              color: '#fb7185',
            });
            break;
          }
          case 'adm_m_dmg_075':
          case 'adm_m_dmg_100':
          case 'adm_m_dmg_125':
          case 'adm_m_dmg_150': {
            room.damageMult =
              effectiveAction === 'adm_m_dmg_075'
                ? 0.75
                : effectiveAction === 'adm_m_dmg_125'
                  ? 1.25
                  : effectiveAction === 'adm_m_dmg_150'
                    ? 1.5
                    : 1;
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: `Admin definiu Dano PvP para ${room.damageMult}x.`,
              color: '#facc15',
            });
            break;
          }
          case 'adm_m_freeze_2s': {
            const until = Date.now() + 2000;
            for (const p of room.players.values()) {
              if (p.id === actor.id || p.isOwner) continue;
              p.frozenUntil = until;
              sendJson(p.ws, { type: 'net:admin_sync', frozenMs: 2000 });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'Admin aplicou Pausa Tática de 2s na arena.', color: '#67e8f9' });
            break;
          }
          case 'adm_m_gather_circle':
          case 'own_m_gather_all': {
            const list = Array.from(room.players.values());
            list.forEach((p, idx) => {
              const ang = (Math.PI * 2 * idx) / Math.max(1, list.length);
              const rad = list.length <= 1 ? 0 : 16;
              p.alive = true;
              p.respawnAt = 0;
              p.x = Number((Math.cos(ang) * rad).toFixed(2));
              p.z = Number((Math.sin(ang) * rad).toFixed(2));
              sendJson(p.ws, { type: 'net:admin_sync', x: p.x, z: p.z, hp: p.hp });
            });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `${actor.name} reuniu todos os jogadores no centro.`, color: '#c084fc' });
            break;
          }
          case 'adm_m_spread_ring': {
            const list = Array.from(room.players.values());
            list.forEach((p, idx) => {
              const ang = (Math.PI * 2 * idx) / Math.max(1, list.length);
              const rad = 110;
              p.x = Number((Math.cos(ang) * rad).toFixed(2));
              p.z = Number((Math.sin(ang) * rad).toFixed(2));
              sendJson(p.ws, { type: 'net:admin_sync', x: p.x, z: p.z });
            });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'Admin espalhou os jogadores em anel pela arena.', color: '#38bdf8' });
            break;
          }
          case 'adm_m_scramble_pos':
          case 'own_m_scramble': {
            for (const p of room.players.values()) {
              p.x = Number(((Math.random() - 0.5) * 400).toFixed(2));
              p.z = Number(((Math.random() - 0.5) * 400).toFixed(2));
              sendJson(p.ws, { type: 'net:admin_sync', x: p.x, z: p.z });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `${actor.name} embaralhou as posições da arena!`, color: '#c084fc' });
            break;
          }
          case 'adm_m_reset_rules': {
            room.pvpEnabled = true;
            room.damageMult = 1;
            room.speedArena = false;
            room.lowGravity = false;
            room.vampirePvp = false;
            room.slowChat = false;
            room.fastRespawn = false;
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'Admin restaurou as regras padrão da sala.', color: '#38bdf8' });
            break;
          }
          case 'adm_m_rnd_all':
          case 'own_m_rnd_weapons': {
            const regularCount = REGULAR_WEAPON_MAX_INDEX + 1;
            for (const p of room.players.values()) {
              const wi = crypto.randomInt(0, regularCount);
              p.weaponIndex = wi;
              sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: wi });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `${actor.name} sorteou armas comuns para toda a arena!`, color: '#fde047' });
            break;
          }
          case 'adm_m_all_pistols':
          case 'adm_m_all_smgs':
          case 'adm_m_all_shotguns':
          case 'adm_m_all_rifles':
          case 'adm_m_all_lmgs':
          case 'adm_m_all_snipers':
          case 'adm_m_all_throwables': {
            const catMap: Record<string, string> = {
              adm_m_all_pistols: 'pistols',
              adm_m_all_smgs: 'smgs',
              adm_m_all_shotguns: 'shotguns',
              adm_m_all_rifles: 'assault_rifles',
              adm_m_all_lmgs: 'lmgs',
              adm_m_all_snipers: 'snipers',
              adm_m_all_throwables: 'throwables',
            };
            const cat = catMap[effectiveAction];
            for (const p of room.players.values()) {
              const wi = pickRandomRegularWeaponByCategory(cat);
              p.weaponIndex = wi;
              sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: wi });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `Admin iniciou modo de armas (${cat.replace('_', ' ')})!`, color: '#fde047' });
            break;
          }
          case 'adm_m_all_sticky': {
            const wi = pickWeaponIndexById('bomba_adesiva', 0);
            for (const p of room.players.values()) {
              p.weaponIndex = wi;
              sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: wi });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `💣 ${actor.name} iniciou Guerra de Bombas Adesivas (C4)!`, color: '#f97316' });
            break;
          }
          case 'adm_m_self_pistol': {
            const wi = pickWeaponIndexById('pistola_50', 2);
            actor.weaponIndex = wi;
            sendJson(actor.ws, { type: 'net:admin_sync', weaponIndex: wi });
            break;
          }
          case 'adm_m_self_smg': {
            const wi = pickWeaponIndexById('smg_mk2', 17);
            actor.weaponIndex = wi;
            sendJson(actor.ws, { type: 'net:admin_sync', weaponIndex: wi });
            break;
          }
          case 'adm_m_self_shotgun': {
            const wi = pickWeaponIndexById('escopeta_combate', 30);
            actor.weaponIndex = wi;
            sendJson(actor.ws, { type: 'net:admin_sync', weaponIndex: wi });
            break;
          }
          case 'adm_m_self_rifle': {
            const wi = pickWeaponIndexById('carabina_mk2', 33);
            actor.weaponIndex = wi;
            sendJson(actor.ws, { type: 'net:admin_sync', weaponIndex: wi });
            break;
          }
          case 'adm_m_self_sniper': {
            const wi = pickWeaponIndexById('rifle_precisao', 46);
            actor.weaponIndex = wi;
            sendJson(actor.ws, { type: 'net:admin_sync', weaponIndex: wi });
            break;
          }
          case 'adm_m_self_sticky': {
            const wi = pickWeaponIndexById('bomba_adesiva', 0);
            actor.weaponIndex = wi;
            sendJson(actor.ws, { type: 'net:admin_sync', weaponIndex: wi });
            break;
          }
          case 'adm_m_self_molotov': {
            const wi = pickWeaponIndexById('coquetel_molotov', 0);
            actor.weaponIndex = wi;
            sendJson(actor.ws, { type: 'net:admin_sync', weaponIndex: wi });
            break;
          }
          case 'adm_m_fx_confetti': {
            broadcastRoom(room, { type: 'net:admin_sync', fxConfetti: true, x: actor.x, z: actor.z });
            break;
          }
          case 'adm_m_fx_pulse': {
            broadcastRoom(room, { type: 'net:admin_sync', fxPulse: true, x: actor.x, z: actor.z });
            break;
          }
          case 'adm_m_sky_night':
          case 'adm_m_sky_sunset':
          case 'adm_m_sky_arctic':
          case 'adm_m_sky_neon':
          case 'adm_m_sky_emerald':
          case 'adm_m_sky_blood':
          case 'adm_m_cam_chase':
          case 'adm_m_cam_fps':
          case 'adm_m_cam_tactical':
          case 'adm_m_fog_dense':
          case 'adm_m_fog_clear': {
            // Handled locally on the admin's own 3D client without disrupting others
            break;
          }
          case 'adm_m_target_heal': {
            const target = getValidTarget();
            if (!target) return;
            target.alive = true;
            target.respawnAt = 0;
            target.hp = target.maxHp;
            sendJson(target.ws, { type: 'net:admin_sync', hp: target.hp, resetCooldowns: true });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `Admin curou ${target.name}.`, color: '#34d399' });
            break;
          }
          case 'adm_m_target_revive': {
            const target = getValidTarget();
            if (!target) return;
            target.alive = true;
            target.respawnAt = 0;
            target.hp = target.maxHp;
            sendJson(target.ws, { type: 'net:admin_sync', hp: target.hp, x: target.x, z: target.z });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `Admin reviveu ${target.name}.`, color: '#34d399' });
            break;
          }
          case 'adm_m_target_mute':
          case 'own_m_target_mute': {
            const target = getValidTarget();
            if (!target) return;
            if ((target.isAdmin || target.isOwner) && !authorizedOwner) {
              sendJson(actor.ws, { type: 'room:error', error: 'Admins não podem silenciar outros Admins ou Owners.' });
              return;
            }
            const willMute = !room.mutedIds.has(target.id);
            if (willMute) room.mutedIds.add(target.id);
            else room.mutedIds.delete(target.id);
            sendJson(target.ws, { type: 'chat:muted', muted: willMute });
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: willMute ? `${target.name} foi silenciado no chat.` : `${target.name} voltou a falar no chat.`,
              color: '#94a3b8',
            });
            break;
          }
          case 'adm_m_target_bring':
          case 'own_m_target_bring': {
            const target = getValidTarget();
            if (!target) return;
            target.x = clamp(actor.x + 8, -HALF_WORLD, HALF_WORLD);
            target.z = clamp(actor.z + 8, -HALF_WORLD, HALF_WORLD);
            sendJson(target.ws, { type: 'net:admin_sync', x: target.x, z: target.z });
            break;
          }
          case 'adm_m_target_goto': {
            const target = getValidTarget();
            if (!target) return;
            actor.x = clamp(target.x + 8, -HALF_WORLD, HALF_WORLD);
            actor.z = clamp(target.z + 8, -HALF_WORLD, HALF_WORLD);
            sendJson(actor.ws, { type: 'net:admin_sync', x: actor.x, z: actor.z });
            break;
          }
          case 'adm_m_target_boost5': {
            const target = getValidTarget();
            if (!target) return;
            target.meters = Math.min(150, Number((target.meters + 5).toFixed(1)));
            sendJson(target.ws, { type: 'net:admin_sync', meters: target.meters });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `Admin deu +5m de ajuda para ${target.name}.`, color: '#a3e635' });
            break;
          }
          case 'adm_m_target_rnd_gun': {
            const target = getValidTarget();
            if (!target) return;
            const wi = crypto.randomInt(0, REGULAR_WEAPON_MAX_INDEX + 1);
            target.weaponIndex = wi;
            sendJson(target.ws, { type: 'net:admin_sync', weaponIndex: wi });
            break;
          }
          case 'adm_m_target_shield': {
            const target = getValidTarget();
            if (!target) return;
            target.shieldActive = true;
            sendJson(target.ws, { type: 'net:admin_sync', shieldActive: true });
            break;
          }

          // ======================== OWNER MP (70) ========================
          case 'own_m_tier_especial':
          case 'own_m_tier_vip':
          case 'own_m_tier_evento':
          case 'own_m_tier_normal': {
            const tierMap: Record<string, RoomTier> = {
              own_m_tier_especial: 'especial',
              own_m_tier_vip: 'vip',
              own_m_tier_evento: 'evento',
              own_m_tier_normal: 'normal',
            };
            room.roomTier = tierMap[effectiveAction];
            const labels: Record<RoomTier, string> = {
              normal: 'NORMAL',
              especial: 'SALA ESPECIAL',
              vip: 'SALA VIP OWNER',
              evento: 'SALA EVENTO',
            };
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: `👑 OWNER definiu a sala como ${labels[room.roomTier]}!`,
              color: '#facc15',
            });
            break;
          }
          case 'own_m_lock_room': {
            room.roomLocked = !room.roomLocked;
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: room.roomLocked ? '🔒 OWNER trancou entradas na sala.' : '🔓 OWNER destrancou entradas na sala.',
              color: '#fbbf24',
            });
            break;
          }
          case 'own_m_reset_room': {
            room.worldSeed = crypto.randomInt(100000, 9999999);
            room.pvpEnabled = true;
            room.damageMult = 1;
            room.speedArena = false;
            room.lowGravity = false;
            room.vampirePvp = false;
            room.chatMutedAll = false;
            room.slowChat = false;
            room.fastRespawn = false;
            room.boss = null;
            room.bossShots = [];
            room.activeEvent = null;
            room.freeAdminUntil = 0;
            room.mutedIds.clear();
            room.loots = [];
            for (let i = 0; i < 14; i++) room.loots.push(createLootEntry());
            for (const p of room.players.values()) {
              const ang = Math.random() * Math.PI * 2;
              const dist = 14 + Math.random() * 24;
              p.alive = true;
              p.respawnAt = 0;
              p.frozenUntil = 0;
              p.meters = 1.0;
              p.phase = 1;
              p.maxHp = 100;
              p.hp = 100;
              p.kills = 0;
              p.eaten = 0;
              p.godMode = false;
              p.lentAdminMinigun = false;
              if (!p.isOwner && p.weaponIndex === ADMIN_WEAPON_INDEX) {
                p.weaponIndex = 0;
              }
              p.x = Number((Math.cos(ang) * dist).toFixed(2));
              p.z = Number((Math.sin(ang) * dist).toFixed(2));
            }
            const playersSnapshot = Array.from(room.players.values()).map((pl) => serializePlayer(pl, room));
            broadcastRoom(room, {
              type: 'net:room_reset',
              worldSeed: room.worldSeed,
              loots: room.loots,
              players: playersSnapshot,
              boss: null,
              settings: getRoomSettingsPayload(room),
            });
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: '👑 OWNER reiniciou a arena aberta!',
              color: '#fb7185',
            });
            break;
          }
          case 'own_m_god_toggle': {
            actor.godMode = typeof msg.enabled === 'boolean' ? msg.enabled : !actor.godMode;
            if (actor.godMode) actor.hp = actor.maxHp;
            sendJson(actor.ws, { type: 'net:admin_sync', godMode: actor.godMode, hp: actor.hp });
            break;
          }
          case 'own_m_minigun_admin': {
            actor.weaponIndex = ADMIN_WEAPON_INDEX;
            sendJson(actor.ws, { type: 'net:admin_sync', weaponIndex: ADMIN_WEAPON_INDEX });
            break;
          }
          case 'own_m_size_100':
          case 'own_m_size_500':
          case 'own_m_size_5000':
          case 'own_m_size_50k':
          case 'own_m_size_500k': {
            const sizeMap: Record<string, number> = {
              own_m_size_100: 100,
              own_m_size_500: 500,
              own_m_size_5000: 5000,
              own_m_size_50k: 50000,
              own_m_size_500k: 500000,
            };
            actor.meters = sizeMap[effectiveAction];
            actor.alive = true;
            actor.respawnAt = 0;
            actor.hp = actor.maxHp;
            sendJson(actor.ws, { type: 'net:admin_sync', meters: actor.meters, hp: actor.hp });
            break;
          }
          case 'own_m_hp_titan': {
            actor.maxHp = 100000;
            actor.hp = 100000;
            actor.alive = true;
            sendJson(actor.ws, { type: 'net:admin_sync', maxHp: 100000, hp: 100000 });
            break;
          }
          case 'own_m_heal_self': {
            actor.alive = true;
            actor.respawnAt = 0;
            actor.hp = actor.maxHp;
            sendJson(actor.ws, { type: 'net:admin_sync', hp: actor.hp, resetCooldowns: true });
            break;
          }
          case 'own_m_invis_self': {
            sendJson(actor.ws, { type: 'net:admin_sync', invisMs: 15000 });
            break;
          }
          case 'own_m_dmg_1x':
          case 'own_m_dmg_25x':
          case 'own_m_dmg_5x':
          case 'own_m_dmg_10x': {
            const multMap: Record<string, number> = {
              own_m_dmg_1x: 1,
              own_m_dmg_25x: 2.5,
              own_m_dmg_5x: 5,
              own_m_dmg_10x: 10,
            };
            room.damageMult = multMap[effectiveAction];
            broadcastRoom(room, {
              type: 'net:admin_announce',
              title: `DANO ${room.damageMult}x OWNER`,
              text: `Multiplicador de dano PvP definido para ${room.damageMult}x!`,
              byName: actor.name,
            });
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: `👑 OWNER definiu Dano PvP para ${room.damageMult}x!`,
              color: '#facc15',
            });
            break;
          }
          case 'own_m_shield_all': {
            for (const p of room.players.values()) {
              p.shieldActive = true;
              sendJson(p.ws, { type: 'net:admin_sync', shieldActive: true });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: '👑 OWNER ativou Escudo de Plasma em toda a sala!', color: '#38bdf8' });
            break;
          }
          case 'own_m_strip_shields': {
            for (const p of room.players.values()) {
              if (p.id === actor.id) continue;
              p.shieldActive = false;
              sendJson(p.ws, { type: 'net:admin_sync', stripShield: true });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: '👑 OWNER quebrou os escudos de todos os rivais!', color: '#fb923c' });
            break;
          }
          case 'own_m_freeze_all': {
            const until = Date.now() + 8000;
            for (const p of room.players.values()) {
              if (p.id === actor.id) continue;
              p.frozenUntil = until;
              sendJson(p.ws, { type: 'net:admin_sync', frozenMs: 8000 });
            }
            broadcastRoom(room, { type: 'net:admin_announce', title: 'ARENA CONGELADA!', text: `${actor.name} congelou os rivais por 8s!`, byName: actor.name });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: '👑 OWNER congelou todos os rivais por 8s!', color: '#67e8f9' });
            break;
          }
          case 'own_m_unfreeze_all': {
            for (const p of room.players.values()) {
              p.frozenUntil = 0;
              sendJson(p.ws, { type: 'net:admin_sync', frozenMs: 0 });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: '👑 OWNER descongelou toda a arena.', color: '#38bdf8' });
            break;
          }
          case 'own_m_smite_all': {
            for (const p of room.players.values()) {
              if (p.id === actor.id || !p.alive) continue;
              p.hp = 0;
              p.alive = false;
              p.respawnAt = Date.now() + (room.fastRespawn ? 1800 : 3500);
              broadcastRoom(room, { type: 'net:skill', playerId: actor.id, slot: 's4', x: p.x, z: p.z, tx: p.x, tz: p.z, colorHex: 0xef4444 });
              broadcastRoom(room, {
                type: 'net:eliminated',
                victimId: p.id,
                victimName: p.name,
                killerId: actor.id,
                killerName: `Raio Owner (${actor.name})`,
                killerMeters: Number(actor.meters.toFixed(1)),
              });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: '👑 OWNER lançou Chuva de Raios nos rivais!', color: '#ef4444' });
            break;
          }
          case 'own_m_meteor_storm': {
            const strikes = Array.from({ length: 18 }, () => ({
              x: Number(((Math.random() - 0.5) * 380).toFixed(1)),
              z: Number(((Math.random() - 0.5) * 380).toFixed(1)),
            }));
            for (const p of room.players.values()) {
              sendJson(p.ws, { type: 'net:admin_sync', meteorStorm: strikes });
              if (p.id !== actor.id && p.alive && !p.godMode && !p.shieldActive) {
                p.hp = Math.max(1, p.hp - 45);
                sendJson(p.ws, { type: 'net:damaged', hp: p.hp, damage: 45, byName: 'Meteoro Owner' });
              }
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: '👑 OWNER invocou Tempestade de Meteoros!', color: '#f97316' });
            break;
          }
          case 'own_m_nuke_room': {
            const strikes = Array.from({ length: 24 }, () => ({
              x: Number(((Math.random() - 0.5) * 420).toFixed(1)),
              z: Number(((Math.random() - 0.5) * 420).toFixed(1)),
            }));
            for (const p of room.players.values()) {
              sendJson(p.ws, { type: 'net:admin_sync', meteorStorm: strikes });
              if (p.id !== actor.id && p.alive && !p.godMode) {
                p.hp = Math.max(1, Math.round(p.hp * 0.25));
                sendJson(p.ws, { type: 'net:damaged', hp: p.hp, damage: 80, byName: 'Nuke Owner' });
              }
            }
            broadcastRoom(room, { type: 'net:admin_announce', title: 'NUKE SUPREMO!', text: `${actor.name} detonou Nuke na arena!`, byName: actor.name });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: '☢️ OWNER detonou Nuke Supremo na arena!', color: '#f43f5e' });
            break;
          }
          case 'own_m_bless_15': {
            for (const p of room.players.values()) {
              p.alive = true;
              p.respawnAt = 0;
              p.hp = p.maxHp;
              p.meters = Math.min(500000, Number((p.meters + 15).toFixed(1)));
              sendJson(p.ws, { type: 'net:admin_sync', meters: p.meters, hp: p.hp, resetCooldowns: true });
            }
            broadcastRoom(room, { type: 'net:admin_announce', title: 'BÊNÇÃO OWNER!', text: `${actor.name} curou todos e deu +15m!`, byName: actor.name });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: '👑 OWNER concedeu Bênção (+15m e Cura Total)!', color: '#34d399' });
            break;
          }
          case 'own_m_giant_all':
          case 'own_m_colossus_all': {
            const add = effectiveAction === 'own_m_colossus_all' ? 250 : 50;
            for (const p of room.players.values()) {
              p.meters = Math.min(500000, Number((p.meters + add).toFixed(1)));
              sendJson(p.ws, { type: 'net:admin_sync', meters: p.meters });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `👑 OWNER deu +${add}m para todos os jogadores!`, color: '#a3e635' });
            break;
          }
          case 'own_m_shrink_all': {
            for (const p of room.players.values()) {
              if (p.id === actor.id || p.isOwner) continue;
              p.meters = 1.0;
              sendJson(p.ws, { type: 'net:admin_sync', meters: 1.0 });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: '👑 OWNER encolheu todos os rivais para 1.0m!', color: '#f472b6' });
            break;
          }
          case 'own_m_heal_all': {
            for (const p of room.players.values()) {
              p.alive = true;
              p.respawnAt = 0;
              p.hp = p.maxHp;
              sendJson(p.ws, { type: 'net:admin_sync', hp: p.hp, resetCooldowns: true });
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: '👑 OWNER curou e reviveu toda a sala!', color: '#34d399' });
            break;
          }
          case 'own_m_loot_12':
          case 'own_m_loot_24': {
            const targetQty = effectiveAction === 'own_m_loot_24' ? 24 : 12;
            let spawned = 0;
            while (spawned < targetQty && room.loots.length < 48) {
              room.loots.push(createLootEntry());
              spawned++;
            }
            broadcastRoom(room, { type: 'net:admin_announce', title: 'CHUVA DE LOOT OWNER!', text: `${actor.name} lançou +${spawned} caixas na arena!`, byName: actor.name });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `👑 OWNER lançou +${spawned} caixas de loot!`, color: '#fbbf24' });
            break;
          }
          case 'own_m_relic_rain': {
            let spawned = 0;
            const pool: ItemId[] = [
              'relic_fang',
              'relic_crown',
              'chama_congelada',
              'chama_caos',
              'vento_draupnir',
              'essencia_olimpo',
            ];
            while (spawned < 14 && room.loots.length < 52) {
              room.loots.push(createTypedLootEntry(pool[spawned % pool.length]));
              spawned++;
            }
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `👑 OWNER invocou +${spawned} relíquias e chamas de forja!`, color: '#c084fc' });
            break;
          }
          case 'own_m_all_atomizer':
          case 'own_m_all_rpg':
          case 'own_m_all_homing':
          case 'own_m_all_railgun':
          case 'own_m_all_minigun':
          case 'own_m_all_fireworks':
          case 'own_m_all_emp':
          case 'own_m_all_snipers':
          case 'own_m_all_pistols':
          case 'own_m_all_sticky':
          case 'own_m_all_flamethrower':
          case 'own_m_all_gauss':
          case 'own_m_all_cluster': {
            const idMap: Record<string, string> = {
              own_m_all_atomizer: 'up_n_atomizer',
              own_m_all_rpg: 'lanca_foguetes',
              own_m_all_homing: 'lanca_misseis_teleguiado',
              own_m_all_railgun: 'canhao_eletrico',
              own_m_all_minigun: 'minigun',
              own_m_all_fireworks: 'lanca_fogos_artificio',
              own_m_all_emp: 'lanca_pem_compacto',
              own_m_all_snipers: 'rifle_precisao_pesado_mk2',
              own_m_all_pistols: 'pistola_50',
              own_m_all_sticky: 'bomba_adesiva',
              own_m_all_flamethrower: 'lanca_chamas',
              own_m_all_gauss: 'rifle_magnetico',
              own_m_all_cluster: 'granada_cacho',
            };
            const wi = pickWeaponIndexById(idMap[effectiveAction], 0);
            for (const p of room.players.values()) {
              p.weaponIndex = wi;
              sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: wi });
            }
            const wName = WEAPONS[wi]?.name ?? 'Arma Especial';
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `👑 OWNER equipou ${wName} em toda a sala!`, color: '#fde047' });
            break;
          }
          case 'own_m_target_kick':
          case 'own_m_target_ban_room': {
            const target = getValidTarget();
            if (!target) return;
            if (target.id === actor.id) {
              sendJson(actor.ws, { type: 'room:error', error: 'Você não pode expulsar a si mesmo.' });
              return;
            }
            const banSeconds = effectiveAction === 'own_m_target_ban_room' ? 600 : 30;
            const kickedName = target.name;
            const kickedKey = normalizeNickKey(target.name);
            if (kickedKey) {
              room.kickedNicks.set(kickedKey, Date.now() + banSeconds * 1000);
            }
            sendJson(target.ws, {
              type: 'room:kicked',
              reason:
                effectiveAction === 'own_m_target_ban_room'
                  ? `Você foi banido da sala ${room.code} por 10 minutos pelo Owner ${actor.name}.`
                  : `Você foi expulso da sala ${room.code} pelo Owner ${actor.name}.`,
            });
            removeSocketFromRoom(target.ws);
            try {
              target.ws.close(4000, 'Removed by Owner');
            } catch {
              // Ignore close error
            }
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text:
                effectiveAction === 'own_m_target_ban_room'
                  ? `🔨 ${kickedName} foi banido da sala por 10min pelo Owner.`
                  : `👢 ${kickedName} foi expulso da sala pelo Owner.`,
              color: '#fb7185',
            });
            break;
          }
          case 'own_m_target_smite': {
            const target = getValidTarget();
            if (!target || !target.alive) return;
            target.hp = 0;
            target.alive = false;
            target.respawnAt = Date.now() + (room.fastRespawn ? 1800 : 3500);
            broadcastRoom(room, {
              type: 'net:skill',
              playerId: actor.id,
              slot: 's4',
              x: target.x,
              z: target.z,
              tx: target.x,
              tz: target.z,
              colorHex: 0xef4444,
            });
            broadcastRoom(room, {
              type: 'net:eliminated',
              victimId: target.id,
              victimName: target.name,
              killerId: actor.id,
              killerName: `Raio Owner (${actor.name})`,
              killerMeters: Number(actor.meters.toFixed(1)),
            });
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: `⚡ OWNER fulminou ${target.name} com Raio Orbital!`,
              color: '#ef4444',
            });
            break;
          }
          case 'own_m_target_shrink': {
            const target = getValidTarget();
            if (!target) return;
            target.meters = 1.0;
            sendJson(target.ws, { type: 'net:admin_sync', meters: 1.0 });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `👑 OWNER encolheu ${target.name} para 1.0m!`, color: '#f472b6' });
            break;
          }
          case 'own_m_target_giant':
          case 'own_m_target_mega': {
            const target = getValidTarget();
            if (!target) return;
            const gain = effectiveAction === 'own_m_target_mega' ? 500 : 50;
            target.meters = Math.min(500000, Number((target.meters + gain).toFixed(1)));
            sendJson(target.ws, { type: 'net:admin_sync', meters: target.meters });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `👑 OWNER deu +${gain}m para ${target.name}!`, color: '#a3e635' });
            break;
          }
          case 'own_m_target_heal': {
            const target = getValidTarget();
            if (!target) return;
            target.alive = true;
            target.respawnAt = 0;
            target.hp = target.maxHp;
            sendJson(target.ws, { type: 'net:admin_sync', hp: target.hp, resetCooldowns: true });
            break;
          }
          case 'own_m_target_god': {
            const target = getValidTarget();
            if (!target) return;
            target.godMode = !target.godMode;
            if (target.godMode) target.hp = target.maxHp;
            sendJson(target.ws, { type: 'net:admin_sync', godMode: target.godMode, hp: target.hp });
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: target.godMode ? `👑 OWNER deu Modo Deus para ${target.name}!` : `👑 OWNER removeu Modo Deus de ${target.name}.`,
              color: '#facc15',
            });
            break;
          }
          case 'own_m_target_minigun': {
            const target = getValidTarget();
            if (!target) return;
            target.weaponIndex = ADMIN_WEAPON_INDEX;
            target.lentAdminMinigun = true;
            sendJson(target.ws, { type: 'net:admin_sync', weaponIndex: ADMIN_WEAPON_INDEX, lentAdminMinigun: true });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `👑 OWNER emprestou a Minigun Suprema para ${target.name}!`, color: '#f43f5e' });
            break;
          }
          case 'own_m_target_freeze': {
            const target = getValidTarget();
            if (!target) return;
            target.frozenUntil = Date.now() + 10000;
            sendJson(target.ws, { type: 'net:admin_sync', frozenMs: 10000 });
            broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `❄️ OWNER congelou ${target.name} por 10s!`, color: '#67e8f9' });
            break;
          }
          case 'own_m_boss_crow':
          case 'own_m_boss_exu':
          case 'own_m_boss_forest':
          case 'own_m_boss_general':
          case 'own_m_boss_kaiju':
          case 'own_m_boss_el_rubio':
          case 'own_m_boss_magma':
          case 'own_m_boss_cosmic':
          case 'own_m_boss_exu_omega':
          case 'own_m_boss_zeus': {
            spawnRoomBoss(room, effectiveAction, actor.name);
            break;
          }
          case 'own_m_boss_smite': {
            if (!room.boss) {
              sendJson(actor.ws, { type: 'room:error', error: 'Nenhum Chefão ativo nesta sala agora.' });
              return;
            }
            room.boss.hp = Math.max(1, Math.round(room.boss.hp * 0.5));
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: `⚡ OWNER cortou 50% do HP de ${room.boss.name}!`,
              color: '#facc15',
            });
            break;
          }
          case 'own_m_boss_kill': {
            if (!room.boss) {
              sendJson(actor.ws, { type: 'room:error', error: 'Nenhum Chefão ativo nesta sala agora.' });
              return;
            }
            defeatRoomBoss(room, actor.name, actor);
            break;
          }
        }

        broadcastRoom(room, {
          type: 'room:state',
          players: Array.from(room.players.values()).map((pl) => serializePlayer(pl, room)),
          loots: room.loots,
          boss: serializeBoss(room.boss),
          settings: getRoomSettingsPayload(room),
        });
      }
    });

    ws.on('close', () => {
      removeSocketFromRoom(ws);
    });
  });

  // 20 Hz Authoritative Simulation & Snapshot Broadcast Loop
  const simInterval = setInterval(() => {
    const now = Date.now();
    const dt = 0.05;
    for (const room of rooms.values()) {
      if (room.players.size === 0) continue;

      if (room.freeAdminUntil > 0 && now >= room.freeAdminUntil) {
        room.freeAdminUntil = 0;
        broadcastRoom(room, {
          type: 'room:feed',
          id: crypto.randomUUID(),
          text: '⏰ Evento FREE ADMIN encerrado! Permissões voltaram ao padrão.',
          color: '#fb7185',
        });
      }

      if (room.activeEvent && room.activeEvent.endsAt > 0 && now >= room.activeEvent.endsAt) {
        const endedName = room.activeEvent.name;
        room.activeEvent = null;
        broadcastRoom(room, { type: 'net:admin_abuse_event', event: null, soundKind: 'stop' });
        broadcastRoom(room, {
          type: 'room:feed',
          id: crypto.randomUUID(),
          text: `🔔 Evento "${endedName}" chegou ao fim.`,
          color: '#94a3b8',
        });
      }

      for (const p of room.players.values()) {
        if (!p.alive && p.respawnAt > 0 && now >= p.respawnAt) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 16 + Math.random() * 28;
          p.alive = true;
          p.respawnAt = 0;
          p.frozenUntil = 0;
          p.lentAdminMinigun = false;
          if (!p.isOwner && p.weaponIndex === ADMIN_WEAPON_INDEX) {
            p.weaponIndex = 0;
          }
          p.hp = p.maxHp;
          p.x = Math.cos(ang) * dist;
          p.z = Math.sin(ang) * dist;
          p.meters = Math.max(1.0, Number((p.meters * 0.78).toFixed(1)));
          sendJson(p.ws, {
            type: 'net:respawned',
            x: p.x,
            z: p.z,
            meters: p.meters,
            hp: p.hp,
          });
        }
      }

      // Authoritative Room Boss Simulation (visible & fightable by everyone in the room)
      if (room.boss) {
        const b = room.boss;
        let nearest: ServerPlayer | null = null;
        let nearestDist = Infinity;
        for (const p of room.players.values()) {
          if (!p.alive) continue;
          const d = Math.hypot(p.x - b.x, p.z - b.z);
          if (d < nearestDist) {
            nearestDist = d;
            nearest = p;
          }
        }
        if (nearest && nearestDist > 0.1) {
          const dx = nearest.x - b.x;
          const dz = nearest.z - b.z;
          const spdMult = b.chargeTimer > 0 ? 1.85 : 1.0;
          if (b.chargeTimer > 0) b.chargeTimer = Math.max(0, b.chargeTimer - dt);
          b.x = clamp(b.x + (dx / nearestDist) * b.speed * spdMult * dt, -HALF_WORLD + b.radius, HALF_WORLD - b.radius);
          b.z = clamp(b.z + (dz / nearestDist) * b.speed * spdMult * dt, -HALF_WORLD + b.radius, HALF_WORLD - b.radius);
          b.facingAngle = Math.atan2(dx, dz);

          b.attackTimer -= dt;
          if (b.attackTimer <= 0 && nearestDist < 190) {
            b.attackTimer = 1.65;
            b.chargeTimer = 0.7;
            const spread = b.isExuBolinha || b.bossKind === 'zeus' || b.bossKind === 'exu_omega' ? 3 : 2;
            const shotSpd = 42;
            const shotColor = b.phaseAccentHex || b.colorHex || 0xef4444;
            for (let sp = -spread; sp <= spread; sp++) {
              const ang = b.facingAngle + sp * 0.22;
              const sx = b.x + Math.sin(ang) * b.radius * 0.9;
              const sz = b.z + Math.cos(ang) * b.radius * 0.9;
              const vx = Math.sin(ang) * shotSpd;
              const vz = Math.cos(ang) * shotSpd;
              room.bossShots.push({ x: sx, z: sz, vx, vz, damage: 18, radius: 1.0, life: 2.8 });
              broadcastRoom(room, {
                type: 'net:projectile',
                ownerId: '__boss__',
                x: Number(sx.toFixed(2)),
                y: 3.0,
                z: Number(sz.toFixed(2)),
                vx: Number(vx.toFixed(2)),
                vy: 0,
                vz: Number(vz.toFixed(2)),
                damage: 18,
                colorHex: shotColor,
                explosive: false,
                pierce: false,
                radius: 0.95,
                life: 2.8,
              });
            }
          }

          if (b.contactTimer > 0) b.contactTimer = Math.max(0, b.contactTimer - dt);
          if (b.contactTimer <= 0 && nearestDist < b.radius + 3.2 && !nearest.godMode && !nearest.shieldActive) {
            b.contactTimer = 0.85;
            const dmg = 16;
            nearest.hp = Math.max(0, nearest.hp - dmg);
            sendJson(nearest.ws, {
              type: 'net:damaged',
              hp: nearest.hp,
              damage: dmg,
              byName: b.name,
            });
            if (nearest.hp <= 0) {
              nearest.alive = false;
              nearest.respawnAt = now + (room.fastRespawn ? 1800 : 3500);
              broadcastRoom(room, {
                type: 'net:eliminated',
                victimId: nearest.id,
                victimName: nearest.name,
                killerId: b.id,
                killerName: b.name,
                killerMeters: 0,
              });
            }
          }
        }
      }

      if (room.bossShots.length > 0) {
        for (let i = room.bossShots.length - 1; i >= 0; i--) {
          const s = room.bossShots[i];
          s.x += s.vx * dt;
          s.z += s.vz * dt;
          s.life -= dt;
          if (s.life <= 0 || Math.abs(s.x) > HALF_WORLD || Math.abs(s.z) > HALF_WORLD) {
            room.bossShots.splice(i, 1);
            continue;
          }
          for (const p of room.players.values()) {
            if (!p.alive || p.godMode || p.shieldActive) continue;
            const pRad = Math.max(1.2, Math.min(8, 1.0 + p.meters * 0.04));
            if (Math.hypot(p.x - s.x, p.z - s.z) < pRad + s.radius) {
              p.hp = Math.max(0, p.hp - s.damage);
              sendJson(p.ws, {
                type: 'net:damaged',
                hp: p.hp,
                damage: s.damage,
                byName: room.boss?.name || 'Chefão',
              });
              if (p.hp <= 0) {
                p.alive = false;
                p.respawnAt = now + (room.fastRespawn ? 1800 : 3500);
                broadcastRoom(room, {
                  type: 'net:eliminated',
                  victimId: p.id,
                  victimName: p.name,
                  killerId: room.boss?.id || '__boss__',
                  killerName: room.boss?.name || 'Chefão',
                  killerMeters: 0,
                });
              }
              room.bossShots.splice(i, 1);
              break;
            }
          }
        }
      }

      broadcastRoom(room, {
        type: 'room:state',
        players: Array.from(room.players.values()).map((pl) => serializePlayer(pl, room)),
        loots: room.loots,
        boss: serializeBoss(room.boss),
        settings: getRoomSettingsPayload(room),
      });
    }
  }, 50);

  // Dead-socket heartbeat reaper
  const pingInterval = setInterval(() => {
    for (const ws of wss.clients) {
      const meta = socketMeta.get(ws);
      if (!meta) continue;
      if (!meta.isAlive) {
        removeSocketFromRoom(ws);
        ws.terminate();
        continue;
      }
      meta.isAlive = false;
      ws.ping();
    }
  }, 15000);

  const listenHost = process.env.HOST || '0.0.0.0';
  httpServer.listen(PORT, listenHost, () => {
    console.log(`Papa-Pau 3D server listening on http://${listenHost}:${PORT}`);
  });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    clearInterval(simInterval);
    clearInterval(pingInterval);
    wss.close();
    // Garante que contas/admins pendentes sejam gravados no Mongo antes de sair.
    const forceExit = setTimeout(() => process.exit(0), 5000);
    flushStore().finally(() => {
      clearTimeout(forceExit);
      httpServer.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 1000).unref();
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
