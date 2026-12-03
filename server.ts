import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import type { Request, Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { SKIN_CATALOG } from './src/game/skins.ts';
import { ADMIN_WEAPON_INDEX, REGULAR_WEAPON_MAX_INDEX } from './src/game/weapons.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HALF_WORLD = 320;
const MAX_ROOMS = 64;
const MAX_PLAYERS_PER_ROOM = 16;
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'accounts.json');
const SESSION_COOKIE = 'papapau_sid';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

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

type ItemId = (typeof LOOT_ITEMS)[number];

interface StoredUser {
  nick: string;
  nickKey: string;
  salt: string;
  hash: string;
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
  adminNicks: string[];
  sessions: Record<string, StoredSession>;
  ranking: Record<string, StoredRankEntry>;
}

interface ServerChatMessage {
  id: string;
  senderId: string;
  name: string;
  colorCss: string;
  isAdmin: boolean;
  text: string;
  ts: number;
}

interface ServerPlayer {
  id: string;
  name: string;
  skinId: string;
  isAdmin: boolean;
  colorHex: number;
  colorCss: string;
  x: number;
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
  walkSpeed: number;
  biteTimer: number;
  furyActive: boolean;
  shieldActive: boolean;
  godMode: boolean;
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

interface RoomState {
  code: string;
  title: string;
  visibility: 'public' | 'private';
  hostName: string;
  kickedNicks: Map<string, number>;
  worldSeed: number;
  players: Map<string, ServerPlayer>;
  loots: ServerLoot[];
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
}

const rooms = new Map<string, RoomState>();
const socketMeta = new WeakMap<WebSocket, SocketMeta>();

function ensureStore(): AccountStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: AccountStore = { users: {}, adminNicks: [], sessions: {}, ranking: {} };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AccountStore>;
    return {
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
      adminNicks: Array.isArray(parsed.adminNicks) ? parsed.adminNicks : [],
      sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
      ranking: parsed.ranking && typeof parsed.ranking === 'object' ? parsed.ranking : {},
    };
  } catch {
    return { users: {}, adminNicks: [], sessions: {}, ranking: {} };
  }
}

const accountStore: AccountStore = ensureStore();

function saveStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const now = Date.now();
  for (const [k, s] of Object.entries(accountStore.sessions)) {
    if (!s || s.expiresAt <= now) delete accountStore.sessions[k];
  }
  const tmpPath = path.resolve(DATA_DIR, `accounts.${crypto.randomUUID()}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) return;
  fs.writeFileSync(tmpPath, JSON.stringify(accountStore, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function normalizeNickKey(raw: string): string {
  return raw.trim().toLowerCase();
}

function sanitizeNickInput(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 18);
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
    if (k) combined.set(k, n);
  }
  for (const k of getEnvAdminKeys()) {
    if (!combined.has(k)) combined.set(k, k);
  }
  return Array.from(combined.values());
}

function isNickAdmin(nickKey: string): boolean {
  if (!nickKey) return false;
  if (getEnvAdminKeys().includes(nickKey)) return true;
  return accountStore.adminNicks.some((n) => normalizeNickKey(n) === nickKey);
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
  if (!nickKey || isNickAdmin(nickKey)) {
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
    .filter((entry) => entry && entry.nick && !isNickAdmin(entry.nickKey))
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

function getSessionUserFromCookieHeader(cookieHeader: string | undefined): { nick: string; nickKey: string; isAdmin: boolean } | null {
  const cookies = parseCookies(cookieHeader);
  const token = cookies[SESSION_COOKIE];
  if (!token || token.length < 16) return null;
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
    nick: user.nick,
    nickKey: user.nickKey,
    isAdmin: isNickAdmin(user.nickKey),
  };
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

function verifyMutationRequest(req: Request): boolean {
  const xrw = req.headers['x-requested-with'];
  const origin = req.headers.origin;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) return false;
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

function getRoomSettingsPayload(room: RoomState) {
  return {
    pvpEnabled: room.pvpEnabled,
    damageMult: room.damageMult,
    speedArena: room.speedArena,
    lowGravity: room.lowGravity,
    vampirePvp: room.vampirePvp,
    chatMutedAll: room.chatMutedAll,
    visibility: room.visibility,
    hostName: room.hostName,
    title: room.title,
  };
}

function getOrCreateRoom(
  rawCode: unknown,
  createOpts?: { visibility?: 'public' | 'private'; title?: string; hostName?: string },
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
      hostName: sanitizeName(createOpts?.hostName || 'Anfitrião'),
      kickedNicks: new Map(),
      worldSeed: crypto.randomInt(100000, 9999999),
      players: new Map(),
      loots,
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

function sanitizeSkinId(raw: unknown): string {
  if (typeof raw === 'string' && VALID_SKIN_IDS.has(raw)) return raw;
  return 'papa_pau';
}

function serializePlayer(p: ServerPlayer, room?: RoomState) {
  return {
    id: p.id,
    name: p.name,
    skinId: p.skinId,
    isAdmin: p.isAdmin,
    colorHex: p.colorHex,
    colorCss: p.colorCss,
    x: Number(p.x.toFixed(2)),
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
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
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
      }))
      .sort((a, b) => b.players - a.players);
    res.json({ rooms: list });
  });

  // Automated Global Ranking (Normal Players Only — Admins Strictly Excluded)
  app.get('/api/ranking', (_req, res) => {
    res.json({ entries: getPublicRankingList() });
  });

  app.post('/api/ranking/record', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromCookieHeader(req.headers.cookie);
    if (!user) {
      res.status(401).json({ error: 'Sessão necessária.' });
      return;
    }
    if (user.isAdmin) {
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
    const user = getSessionUserFromCookieHeader(req.headers.cookie);
    const hasAnyAdmin = getEffectiveAdminList().length > 0;
    if (!user) {
      res.json({ user: null, hasAnyAdmin });
      return;
    }
    res.json({
      user: { nick: user.nick, isAdmin: user.isAdmin },
      hasAnyAdmin,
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
    accountStore.users[nickKey] = {
      nick,
      nickKey,
      salt,
      hash,
      createdAt: Date.now(),
    };

    // Bootstrap first admin if none exists yet and no static env admin password is required
    if (getEffectiveAdminList().length === 0 && !process.env.ADMIN_PASSWORD) {
      accountStore.adminNicks.push(nick);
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
      user: { nick, isAdmin: isNickAdmin(nickKey) },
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

    const rawToken = crypto.randomBytes(32).toString('hex');
    accountStore.sessions[sha256Hex(rawToken)] = {
      tokenHash: sha256Hex(rawToken),
      nickKey,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    saveStore();
    setSessionCookie(req, res, rawToken);

    res.json({
      user: { nick: user.nick, isAdmin: isNickAdmin(user.nickKey) },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE];
    if (token) {
      delete accountStore.sessions[sha256Hex(token)];
      saveStore();
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/admin/list', (req, res) => {
    const user = getSessionUserFromCookieHeader(req.headers.cookie);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: 'Acesso restrito a administradores.' });
      return;
    }
    res.json({ adminNicks: getEffectiveAdminList() });
  });

  app.post('/api/admin/claim', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromCookieHeader(req.headers.cookie);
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
    const canFirstClaim = !envPass && accountStore.adminNicks.length === 0;

    if (!canFirstClaim) {
      if (!envPass) {
        res.status(403).json({ error: 'Peça a um admin existente para adicionar seu nick à lista.' });
        return;
      }
      const suppliedBuf = Buffer.from(supplied, 'utf8');
      const envBuf = Buffer.from(envPass, 'utf8');
      if (suppliedBuf.length !== envBuf.length || !crypto.timingSafeEqual(suppliedBuf, envBuf)) {
        res.status(403).json({ error: 'Senha administrativa incorreta.' });
        return;
      }
    }

    accountStore.adminNicks.push(user.nick);
    purgeAdminFromRanking(user.nickKey);
    saveStore();
    res.json({ ok: true, isAdmin: true, adminNicks: getEffectiveAdminList() });
  });

  app.post('/api/admin/list', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromCookieHeader(req.headers.cookie);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: 'Acesso restrito a administradores.' });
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
      if (!accountStore.adminNicks.some((n) => normalizeNickKey(n) === targetKey)) {
        accountStore.adminNicks.push(targetNick);
      }
      purgeAdminFromRanking(targetKey);
      saveStore();
    } else if (action === 'remove') {
      const remaining = accountStore.adminNicks.filter((n) => normalizeNickKey(n) !== targetKey);
      if (remaining.length === 0 && getEnvAdminKeys().length === 0) {
        res.status(400).json({ error: 'Pelo menos um admin precisa permanecer na lista.' });
        return;
      }
      accountStore.adminNicks = remaining;
      saveStore();
    } else {
      res.status(400).json({ error: 'Ação inválida.' });
      return;
    }

    res.json({ ok: true, adminNicks: getEffectiveAdminList() });
  });

  let broadcastGlobalAnnouncement: (title: string, text: string, byName: string) => number = () => 0;

  app.post('/api/admin/global-announce', (req, res) => {
    if (!verifyMutationRequest(req)) {
      res.status(403).json({ error: 'Requisição bloqueada.' });
      return;
    }
    const user = getSessionUserFromCookieHeader(req.headers.cookie);
    const envPass = process.env.ADMIN_PASSWORD || '';
    const supplied = typeof req.body?.adminKey === 'string' ? req.body.adminKey.trim() : '';
    const hasPass =
      envPass.length > 0 &&
      supplied.length === envPass.length &&
      crypto.timingSafeEqual(Buffer.from(supplied, 'utf8'), Buffer.from(envPass, 'utf8'));
    if (!user?.isAdmin && !hasPass) {
      res.status(403).json({ error: 'Apenas administradores podem enviar anúncios globais.' });
      return;
    }
    const text = String(req.body?.text ?? '').replace(/[\r\n\t<>]/g, '').trim().slice(0, 140);
    const title =
      String(req.body?.title ?? 'ANÚNCIO GLOBAL').replace(/[\r\n\t<>]/g, '').trim().slice(0, 48) ||
      'ANÚNCIO GLOBAL';
    if (!text) {
      res.status(400).json({ error: 'Digite a mensagem do anúncio global.' });
      return;
    }
    const delivered = broadcastGlobalAnnouncement(title, text, user?.nick || 'Admin');
    res.json({ ok: true, delivered, roomsCount: rooms.size });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: 16384,
  });

  broadcastGlobalAnnouncement = (title: string, text: string, byName: string): number => {
    const payload = {
      type: 'net:global_announce',
      id: crypto.randomUUID(),
      title,
      text,
      byName,
      ts: Date.now(),
    };
    const encoded = JSON.stringify(payload);
    let count = 0;
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(encoded);
        count++;
      }
    }
    for (const room of rooms.values()) {
      broadcastRoom(room, {
        type: 'room:feed',
        id: crypto.randomUUID(),
        text: `[GLOBAL - ${byName}] ${text}`,
        color: '#facc15',
      });
    }
    return count;
  };

  wss.on('connection', (ws: WebSocket, req) => {
    const authed = getSessionUserFromCookieHeader(req.headers.cookie);
    socketMeta.set(ws, {
      playerId: null,
      roomCode: null,
      isAlive: true,
      authedNick: authed?.nick ?? null,
      isAdmin: Boolean(authed?.isAdmin),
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
        const displayName = meta.authedNick || sanitizeName(msg.name);
        const nickKey = normalizeNickKey(displayName);
        const requestedVis = msg.visibility === 'private' ? 'private' : 'public';
        const requestedTitle = sanitizeRoomTitle(msg.roomTitle);
        const room = getOrCreateRoom(msg.roomCode, {
          visibility: requestedVis,
          title: requestedTitle,
          hostName: displayName,
        });
        if (!room) {
          sendJson(ws, { type: 'room:error', error: 'Limite de salas atingido.' });
          return;
        }
        const nowTs = Date.now();
        for (const [kKey, exp] of room.kickedNicks.entries()) {
          if (exp <= nowTs) room.kickedNicks.delete(kKey);
        }
        const kickedUntil = nickKey ? room.kickedNicks.get(nickKey) : undefined;
        if (kickedUntil && kickedUntil > nowTs) {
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
        const freshAdmin = Boolean(meta.authedNick && isNickAdmin(normalizeNickKey(meta.authedNick)));
        const adminFlag = meta.isAdmin || freshAdmin || isNickAdmin(nickKey);

        const player: ServerPlayer = {
          id: playerId,
          name: displayName,
          skinId: sanitizeSkinId(msg.skinId),
          isAdmin: adminFlag,
          colorHex: palette.hex,
          colorCss: palette.css,
          x: Math.cos(angle) * spawnDist,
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
          walkSpeed: 0,
          biteTimer: 0,
          furyActive: false,
          shieldActive: false,
          godMode: false,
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

        sendJson(ws, {
          type: 'room:joined',
          playerId,
          roomCode: room.code,
          worldSeed: room.worldSeed,
          spawn: { x: player.x, z: player.z },
          players: Array.from(room.players.values()).map((pl) => serializePlayer(pl, room)),
          loots: room.loots,
          chatHistory: room.chatHistory,
          chatMuted: room.mutedIds.has(playerId) || (room.chatMutedAll && !adminFlag),
          settings: getRoomSettingsPayload(room),
        });

        broadcastRoom(
          room,
          {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `${player.name} entrou na arena!`,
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
        if (now - actor.lastChatAt < 380) return;
        if ((room.mutedIds.has(actor.id) || room.chatMutedAll) && !actor.isAdmin) {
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
        const nz = clamp(Number(msg.z), -HALF_WORLD, HALF_WORLD);
        if (!frozenNow && Math.hypot(nx - actor.x, nz - actor.z) <= 55) {
          actor.x = nx;
          actor.z = nz;
        }
        actor.facingAngle = clamp(Number(msg.facingAngle), -Math.PI * 2, Math.PI * 2);
        actor.aimAngle = clamp(Number(msg.aimAngle), -Math.PI * 2, Math.PI * 2);
        actor.walkSpeed = frozenNow ? 0 : clamp(Number(msg.walkSpeed), 0, 1);
        actor.biteTimer = clamp(Number(msg.biteTimer), 0, 1);
        // 59 regular weapons (0..58) for everyone + index 59 (admin_minigun) for admins
        const maxWeaponIdx = actor.isAdmin ? ADMIN_WEAPON_INDEX : REGULAR_WEAPON_MAX_INDEX;
        actor.weaponIndex = Math.floor(clamp(Number(msg.weaponIndex), 0, maxWeaponIdx));
        actor.furyActive = Boolean(msg.furyActive);
        actor.shieldActive = Boolean(msg.shieldActive);
        if (typeof msg.skinId === 'string') {
          actor.skinId = sanitizeSkinId(msg.skinId);
        }

        const nextMeters = clamp(Number(msg.meters), 1.0, 500000.0);
        if (nextMeters >= actor.meters && nextMeters - actor.meters <= 3500) {
          actor.meters = nextMeters;
        }
        actor.eaten = Math.max(actor.eaten, Math.floor(clamp(Number(msg.eaten), 0, 99999)));
        // Multiplayer is strictly a single open arena without phases
        actor.phase = 1;

        if (!actor.isAdmin && actor.meters > 1) {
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
        const minGap = actor.isAdmin && actor.weaponIndex === ADMIN_WEAPON_INDEX ? 16 : 45;
        if (now - actor.lastShotAt < minGap) return;
        actor.lastShotAt = now;

        broadcastRoom(
          room,
          {
            type: 'net:projectile',
            ownerId: actor.id,
            x: clamp(Number(msg.x), -HALF_WORLD, HALF_WORLD),
            y: clamp(Number(msg.y), 0.5, 30),
            z: clamp(Number(msg.z), -HALF_WORLD, HALF_WORLD),
            vx: clamp(Number(msg.vx), -260, 260),
            vy: clamp(Number(msg.vy), -50, 50),
            vz: clamp(Number(msg.vz), -260, 260),
            damage: clamp(Number(msg.damage), 1, 500),
            colorHex: Number(msg.colorHex) || actor.colorHex,
            explosive: Boolean(msg.explosive),
            pierce: Boolean(msg.pierce),
            radius: clamp(Number(msg.radius), 0.2, 2.5),
            life: clamp(Number(msg.life), 0.1, 3.0),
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

        dmg = clamp(dmg * room.damageMult, 1, 500);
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
          target.respawnAt = now + 3500;
          actor.kills += 1;
          actor.meters = Number((actor.meters + Math.max(1.8, target.meters * 0.28)).toFixed(1));
          if (!actor.isAdmin) {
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

      if (msg.type === 'player:skill') {
        if (!actor.alive || typeof msg.slot !== 'string') return;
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
        const envPass = process.env.ADMIN_PASSWORD || '';
        const hasValidPass =
          envPass.length > 0 &&
          typeof msg.adminKey === 'string' &&
          msg.adminKey.length === envPass.length &&
          crypto.timingSafeEqual(Buffer.from(msg.adminKey), Buffer.from(envPass));
        const freshAuthedAdmin = Boolean(meta.authedNick && isNickAdmin(normalizeNickKey(meta.authedNick)));
        const authorized = actor.isAdmin || meta.isAdmin || freshAuthedAdmin || hasValidPass;
        if (!authorized) {
          sendJson(actor.ws, { type: 'room:error', error: 'Permissão de Admin negada.' });
          return;
        }
        actor.isAdmin = true;
        meta.isAdmin = true;
        const action = typeof msg.action === 'string' ? msg.action : '';

        if (action === 'global_announce') {
          const text = String(msg.text ?? '').replace(/[\r\n\t<>]/g, '').trim().slice(0, 140);
          const title =
            String(msg.title ?? 'ANÚNCIO GLOBAL').replace(/[\r\n\t<>]/g, '').trim().slice(0, 48) ||
            'ANÚNCIO GLOBAL';
          if (!text) return;
          broadcastGlobalAnnouncement(title, text, actor.name);
          return;
        } else if (action === 'set_visibility') {
          room.visibility = msg.visibility === 'private' ? 'private' : 'public';
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text:
              room.visibility === 'public'
                ? 'ADMIN definiu a sala como PÚBLICA.'
                : 'ADMIN definiu a sala como PRIVADA (código).',
            color: '#38bdf8',
          });
          return;
        }

        if (action === 'announce') {
          const text = String(msg.text ?? '').replace(/[\r\n\t<>]/g, '').trim().slice(0, 90);
          if (!text) return;
          broadcastRoom(room, {
            type: 'net:admin_announce',
            title: `AVISO DE ${actor.name.toUpperCase()}`,
            text,
            byName: actor.name,
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `[ADMIN] ${text}`,
            color: '#fb7185',
          });
        } else if (action === 'toggle_pvp') {
          room.pvpEnabled = !room.pvpEnabled;
          const notice = room.pvpEnabled
            ? 'ADMIN LIBEROU O PVP NA ARENA!'
            : 'ADMIN ATIVOU TRÉGUA GLOBAL (PVP DESATIVADO)!';
          broadcastRoom(room, {
            type: 'net:admin_announce',
            title: room.pvpEnabled ? 'PVP ATIVO' : 'TRÉGUA NA ARENA',
            text: notice,
            byName: actor.name,
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: notice,
            color: room.pvpEnabled ? '#f87171' : '#38bdf8',
          });
        } else if (action === 'toggle_damage_mult') {
          room.damageMult = room.damageMult > 1 ? 1 : 2.5;
          const notice =
            room.damageMult > 1
              ? 'MODO CAOS: DANO PVP 2.5x ATIVADO!'
              : 'DANO PVP RESTAURADO PARA 1.0x!';
          broadcastRoom(room, {
            type: 'net:admin_announce',
            title: room.damageMult > 1 ? 'CAOS 2.5x DANO' : 'DANO NORMAL',
            text: notice,
            byName: actor.name,
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: notice,
            color: '#facc15',
          });
        } else if (action === 'loot_rain') {
          let spawned = 0;
          while (spawned < 12 && room.loots.length < 36) {
            room.loots.push(createLootEntry());
            spawned++;
          }
          broadcastRoom(room, {
            type: 'net:admin_announce',
            title: 'CHUVA DE LOOT!',
            text: `${actor.name} lançou +${spawned} caixas de suprimentos na arena!`,
            byName: actor.name,
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `ADMIN lançou +${spawned} caixas de loot!`,
            color: '#fbbf24',
          });
        } else if (action === 'global_boost') {
          for (const p of room.players.values()) {
            if (!p.alive) {
              p.alive = true;
              p.respawnAt = 0;
            }
            p.hp = p.maxHp;
            p.meters = Math.min(500, Number((p.meters + 15).toFixed(1)));
            sendJson(p.ws, {
              type: 'net:admin_sync',
              meters: p.meters,
              hp: p.hp,
              godMode: p.godMode,
              resetCooldowns: true,
            });
          }
          broadcastRoom(room, {
            type: 'net:admin_announce',
            title: 'BÊNÇÃO DO COLOSSO!',
            text: `${actor.name} curou todos os jogadores e deu +15m na arena!`,
            byName: actor.name,
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: 'ADMIN concedeu Bênção Global (+15m e Cura Total)!',
            color: '#34d399',
          });
        } else if (action === 'gather_all') {
          const list = Array.from(room.players.values());
          list.forEach((p, idx) => {
            const ang = (Math.PI * 2 * idx) / Math.max(1, list.length);
            const rad = list.length <= 1 ? 0 : 16;
            p.alive = true;
            p.respawnAt = 0;
            p.x = Number((Math.cos(ang) * rad).toFixed(2));
            p.z = Number((Math.sin(ang) * rad).toFixed(2));
            sendJson(p.ws, {
              type: 'net:admin_sync',
              x: p.x,
              z: p.z,
              hp: p.hp,
            });
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: 'ADMIN reuniu todos os jogadores no centro da arena!',
            color: '#c084fc',
          });
        } else if (action === 'reset_room') {
          room.worldSeed = crypto.randomInt(100000, 9999999);
          room.pvpEnabled = true;
          room.damageMult = 1;
          room.speedArena = false;
          room.lowGravity = false;
          room.vampirePvp = false;
          room.chatMutedAll = false;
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
            p.hp = p.maxHp;
            p.kills = 0;
            p.eaten = 0;
            p.godMode = false;
            p.x = Number((Math.cos(ang) * dist).toFixed(2));
            p.z = Number((Math.sin(ang) * dist).toFixed(2));
          }
          const playersSnapshot = Array.from(room.players.values()).map((pl) => serializePlayer(pl, room));
          broadcastRoom(room, {
            type: 'net:room_reset',
            worldSeed: room.worldSeed,
            loots: room.loots,
            players: playersSnapshot,
            settings: getRoomSettingsPayload(room),
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: 'ADMIN reiniciou a arena aberta!',
            color: '#fb7185',
          });
        } else if (action === 'set_size') {
          const target = typeof msg.targetId === 'string' ? room.players.get(msg.targetId) : actor;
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
            text: `ADMIN definiu ${target.name} para ${target.meters.toFixed(1)}m na arena!`,
            color: '#facc15',
          });
        } else if (action === 'toggle_god') {
          actor.godMode = Boolean(msg.enabled);
          if (actor.godMode) actor.hp = actor.maxHp;
          sendJson(actor.ws, {
            type: 'net:admin_sync',
            godMode: actor.godMode,
            hp: actor.hp,
          });
        } else if (action === 'heal') {
          const target = typeof msg.targetId === 'string' ? room.players.get(msg.targetId) : actor;
          if (!target) return;
          target.alive = true;
          target.respawnAt = 0;
          target.hp = target.maxHp;
          sendJson(target.ws, {
            type: 'net:admin_sync',
            hp: target.hp,
            resetCooldowns: true,
          });
          if (target.id !== actor.id) {
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: `ADMIN curou ${target.name}!`,
              color: '#34d399',
            });
          }
        } else if (action === 'smite_player' && typeof msg.targetId === 'string') {
          const target = room.players.get(msg.targetId);
          if (!target || !target.alive) return;
          target.hp = 0;
          target.alive = false;
          target.respawnAt = Date.now() + 3500;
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
            killerName: `Raio Admin (${actor.name})`,
            killerMeters: Number(actor.meters.toFixed(1)),
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `ADMIN fulminou ${target.name} com Raio Orbital!`,
            color: '#ef4444',
          });
        } else if (action === 'kick_player' && typeof msg.targetId === 'string') {
          const target = room.players.get(msg.targetId);
          if (!target || target.id === actor.id) return;
          const kickedName = target.name;
          const kickedKey = normalizeNickKey(target.name);
          if (kickedKey) {
            room.kickedNicks.set(kickedKey, Date.now() + 12000);
          }
          sendJson(target.ws, {
            type: 'room:kicked',
            reason: `Você foi expulso da sala ${room.code} por ${actor.name}.`,
          });
          removeSocketFromRoom(target.ws);
          try {
            target.ws.close(4000, 'Kicked by Admin');
          } catch {
            // Ignore close error
          }
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `${kickedName} foi expulso da sala pelo Admin.`,
            color: '#fb7185',
          });
        } else if (action === 'mp_heal_all') {
          for (const p of room.players.values()) {
            p.alive = true;
            p.respawnAt = 0;
            p.hp = p.maxHp;
            sendJson(p.ws, { type: 'net:admin_sync', hp: p.hp, resetCooldowns: true });
          }
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'ADMIN curou e reviveu toda a sala!', color: '#34d399' });
        } else if (action === 'mp_smite_all') {
          for (const p of room.players.values()) {
            if (p.id === actor.id || !p.alive) continue;
            p.hp = 0;
            p.alive = false;
            p.respawnAt = Date.now() + 3500;
            broadcastRoom(room, { type: 'net:skill', playerId: actor.id, slot: 's4', x: p.x, z: p.z, tx: p.x, tz: p.z, colorHex: 0xef4444 });
            broadcastRoom(room, {
              type: 'net:eliminated',
              victimId: p.id,
              victimName: p.name,
              killerId: actor.id,
              killerName: `Julgamento Admin (${actor.name})`,
              killerMeters: Number(actor.meters.toFixed(1)),
            });
          }
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'ADMIN lançou Chuva de Raios nos rivais!', color: '#ef4444' });
        } else if (action === 'mp_freeze_all') {
          const until = Date.now() + 6000;
          for (const p of room.players.values()) {
            if (p.id === actor.id) continue;
            p.frozenUntil = until;
            sendJson(p.ws, { type: 'net:admin_sync', frozenMs: 6000 });
          }
          broadcastRoom(room, { type: 'net:admin_announce', title: 'ARENA CONGELADA!', text: `${actor.name} congelou os rivais por 6s!`, byName: actor.name });
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'ADMIN congelou todos os rivais por 6s!', color: '#67e8f9' });
        } else if (action === 'mp_speed_arena') {
          room.speedArena = !room.speedArena;
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: room.speedArena ? 'ADMIN ativou Arena Turbo 2x!' : 'Velocidade da arena restaurada!',
            color: '#38bdf8',
          });
        } else if (action === 'mp_low_gravity') {
          room.lowGravity = !room.lowGravity;
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: room.lowGravity ? 'ADMIN ativou Gravidade Lunar na arena!' : 'Gravidade da arena restaurada!',
            color: '#a78bfa',
          });
        } else if (action === 'mp_vampire_pvp') {
          room.vampirePvp = !room.vampirePvp;
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: room.vampirePvp ? 'ADMIN ativou Modo PvP Vampiro!' : 'Modo PvP Vampiro desativado!',
            color: '#fb7185',
          });
        } else if (action === 'mp_giant_all') {
          for (const p of room.players.values()) {
            p.meters = Math.min(500, Number((p.meters + 30).toFixed(1)));
            sendJson(p.ws, { type: 'net:admin_sync', meters: p.meters });
          }
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'ADMIN ativou Gigantismo (+30m para todos)!', color: '#a3e635' });
        } else if (action === 'mp_shrink_all') {
          for (const p of room.players.values()) {
            if (p.id === actor.id) continue;
            p.meters = 2.0;
            sendJson(p.ws, { type: 'net:admin_sync', meters: 2.0 });
          }
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'ADMIN encolheu todos os rivais para 2.0m!', color: '#f472b6' });
        } else if (action === 'mp_scramble_positions') {
          for (const p of room.players.values()) {
            p.x = Number(((Math.random() - 0.5) * 420).toFixed(2));
            p.z = Number(((Math.random() - 0.5) * 420).toFixed(2));
            sendJson(p.ws, { type: 'net:admin_sync', x: p.x, z: p.z });
          }
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'ADMIN embaralhou as posições da arena!', color: '#c084fc' });
        } else if (action === 'mp_shield_all') {
          for (const p of room.players.values()) {
            p.shieldActive = true;
            sendJson(p.ws, { type: 'net:admin_sync', shieldActive: true });
          }
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'ADMIN ativou Escudo de Plasma em toda a sala!', color: '#38bdf8' });
        } else if (action === 'mp_strip_shields') {
          for (const p of room.players.values()) {
            if (p.id === actor.id) continue;
            p.shieldActive = false;
            sendJson(p.ws, { type: 'net:admin_sync', stripShield: true });
          }
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'ADMIN quebrou os escudos de todos os rivais!', color: '#fb923c' });
        } else if (action === 'mp_meteor_storm') {
          const strikes = Array.from({ length: 14 }, () => ({
            x: Number(((Math.random() - 0.5) * 380).toFixed(1)),
            z: Number(((Math.random() - 0.5) * 380).toFixed(1)),
          }));
          for (const p of room.players.values()) {
            sendJson(p.ws, { type: 'net:admin_sync', meteorStorm: strikes });
            if (p.id !== actor.id && p.alive && !p.godMode && !p.shieldActive) {
              p.hp = Math.max(1, p.hp - 35);
              sendJson(p.ws, { type: 'net:damaged', hp: p.hp, damage: 35, byName: 'Meteoro Admin' });
            }
          }
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'ADMIN invocou Tempestade de Meteoros na arena!', color: '#f97316' });
        } else if (action === 'mp_random_weapons') {
          const regularCount = REGULAR_WEAPON_MAX_INDEX + 1;
          for (const p of room.players.values()) {
            const wi = crypto.randomInt(0, regularCount);
            p.weaponIndex = wi;
            sendJson(p.ws, { type: 'net:admin_sync', weaponIndex: wi });
          }
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: `ADMIN sorteou novas armas (1..${regularCount}) para toda a arena!`, color: '#fde047' });
        } else if (action === 'mp_clear_chat') {
          room.chatHistory = [];
          broadcastRoom(room, { type: 'chat:cleared' });
          broadcastRoom(room, { type: 'room:feed', id: crypto.randomUUID(), text: 'ADMIN limpou o chat da sala.', color: '#94a3b8' });
        } else if (action === 'mp_toggle_mute') {
          if (typeof msg.targetId === 'string' && msg.targetId.length > 0) {
            const target = room.players.get(msg.targetId);
            if (!target || target.isAdmin) return;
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
          } else {
            room.chatMutedAll = !room.chatMutedAll;
            for (const p of room.players.values()) {
              if (!p.isAdmin) {
                sendJson(p.ws, { type: 'chat:muted', muted: room.chatMutedAll || room.mutedIds.has(p.id) });
              }
            }
            broadcastRoom(room, {
              type: 'room:feed',
              id: crypto.randomUUID(),
              text: room.chatMutedAll ? 'ADMIN silenciou o chat da sala!' : 'ADMIN reativou o chat da sala!',
              color: '#94a3b8',
            });
          }
        }
      }
    });

    ws.on('close', () => {
      removeSocketFromRoom(ws);
    });
  });

  // 20 Hz Authoritative Simulation & Snapshot Broadcast Loop
  const simInterval = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      if (room.players.size === 0) continue;

      for (const p of room.players.values()) {
        if (!p.alive && p.respawnAt > 0 && now >= p.respawnAt) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 16 + Math.random() * 28;
          p.alive = true;
          p.respawnAt = 0;
          p.frozenUntil = 0;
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

      broadcastRoom(room, {
        type: 'room:state',
        players: Array.from(room.players.values()).map((pl) => serializePlayer(pl, room)),
        loots: room.loots,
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Papa-Pau 3D server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    clearInterval(simInterval);
    clearInterval(pingInterval);
    wss.close();
    httpServer.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
