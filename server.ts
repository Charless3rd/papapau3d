import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import type { Request, Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';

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

interface AccountStore {
  users: Record<string, StoredUser>;
  adminNicks: string[];
  sessions: Record<string, StoredSession>;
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
  lastShotAt: number;
  lastHitAt: number;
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
  worldSeed: number;
  players: Map<string, ServerPlayer>;
  loots: ServerLoot[];
  colorCursor: number;
  createdAt: number;
  pvpEnabled: boolean;
  damageMult: number;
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

function phaseFromMeters(m: number): GamePhase {
  for (const row of PHASE_THRESHOLDS) {
    if (m >= row.meters) return row.phase;
  }
  return 1;
}

function metersFromPhase(phase: number): number {
  const found = PHASE_THRESHOLDS.find((r) => r.phase === phase);
  return found ? found.meters : 1;
}

function ensureStore(): AccountStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: AccountStore = { users: {}, adminNicks: [], sessions: {} };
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
    };
  } catch {
    return { users: {}, adminNicks: [], sessions: {} };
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

function getOrCreateRoom(rawCode: unknown): RoomState | null {
  const code = sanitizeRoomCode(rawCode);
  let room = rooms.get(code);
  if (!room) {
    if (rooms.size >= MAX_ROOMS) return null;
    const loots: ServerLoot[] = [];
    for (let i = 0; i < 10; i++) loots.push(createLootEntry());
    room = {
      code,
      worldSeed: crypto.randomInt(100000, 9999999),
      players: new Map(),
      loots,
      colorCursor: 0,
      createdAt: Date.now(),
      pvpEnabled: true,
      damageMult: 1,
    };
    rooms.set(code, room);
  }
  return room;
}

const VALID_SKIN_IDS = new Set([
  'papa_pau',
  'papa_crimson',
  'papa_gold',
  'papa_cyber',
  'papa_toxic',
  'el_rubio',
  'suit_black',
  'suit_white',
  'exu_bolinha',
  'exu_caveira',
  'ze_pilintra',
  'corvo_67',
]);

function sanitizeSkinId(raw: unknown): string {
  if (typeof raw === 'string' && VALID_SKIN_IDS.has(raw)) return raw;
  return 'papa_pau';
}

function serializePlayer(p: ServerPlayer) {
  return {
    id: p.id,
    name: p.name,
    skinId: p.skinId,
    colorHex: p.colorHex,
    colorCss: p.colorCss,
    x: Number(p.x.toFixed(2)),
    z: Number(p.z.toFixed(2)),
    facingAngle: Number(p.facingAngle.toFixed(3)),
    aimAngle: Number(p.aimAngle.toFixed(3)),
    meters: Number(p.meters.toFixed(2)),
    hp: Math.round(p.hp),
    maxHp: p.maxHp,
    phase: p.phase,
    kills: p.kills,
    eaten: p.eaten,
    weaponIndex: p.weaponIndex,
    walkSpeed: Number(p.walkSpeed.toFixed(2)),
    biteTimer: Number(p.biteTimer.toFixed(2)),
    furyActive: p.furyActive,
    shieldActive: p.shieldActive,
    alive: p.alive,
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
      .map((r) => ({
        code: r.code,
        players: r.players.size,
        maxPlayers: MAX_PLAYERS_PER_ROOM,
      }))
      .sort((a, b) => b.players - a.players);
    res.json({ rooms: list });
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
        saveStore();
      }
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
        const room = getOrCreateRoom(msg.roomCode);
        if (!room) {
          sendJson(ws, { type: 'room:error', error: 'Limite de salas atingido.' });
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
        const displayName = meta.authedNick || sanitizeName(msg.name);
        const adminFlag = meta.isAdmin || isNickAdmin(normalizeNickKey(displayName));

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
          lastShotAt: 0,
          lastHitAt: 0,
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
          players: Array.from(room.players.values()).map(serializePlayer),
          loots: room.loots,
          settings: {
            pvpEnabled: room.pvpEnabled,
            damageMult: room.damageMult,
          },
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

      if (msg.type === 'player:state') {
        if (!actor.alive) return;
        const nx = clamp(Number(msg.x), -HALF_WORLD, HALF_WORLD);
        const nz = clamp(Number(msg.z), -HALF_WORLD, HALF_WORLD);
        if (Math.hypot(nx - actor.x, nz - actor.z) <= 55) {
          actor.x = nx;
          actor.z = nz;
        }
        actor.facingAngle = clamp(Number(msg.facingAngle), -Math.PI * 2, Math.PI * 2);
        actor.aimAngle = clamp(Number(msg.aimAngle), -Math.PI * 2, Math.PI * 2);
        actor.walkSpeed = clamp(Number(msg.walkSpeed), 0, 1);
        actor.biteTimer = clamp(Number(msg.biteTimer), 0, 1);
        const maxWeaponIdx = actor.isAdmin ? 6 : 5;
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

        const nextPhase = Math.floor(Number(msg.phase));
        if (nextPhase >= 1 && nextPhase <= 20) {
          if (nextPhase === 2 && actor.meters >= 99) actor.phase = 2;
          else if (nextPhase > 2 && nextPhase <= actor.phase + 1 && actor.phase >= 2) {
            actor.phase = nextPhase as GamePhase;
          }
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
        if (!actor.alive) return;
        const now = Date.now();
        const minGap = actor.isAdmin && actor.weaponIndex === 6 ? 16 : 45;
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
            vx: clamp(Number(msg.vx), -180, 180),
            vy: clamp(Number(msg.vy), -50, 50),
            vz: clamp(Number(msg.vz), -180, 180),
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
          if (actor.phase === 1) {
            actor.meters = Number((actor.meters + Math.max(1.8, target.meters * 0.28)).toFixed(1));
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
        const authorized = actor.isAdmin || meta.isAdmin || hasValidPass;
        if (!authorized) {
          sendJson(actor.ws, { type: 'room:error', error: 'Permissão de Admin negada.' });
          return;
        }
        actor.isAdmin = true;
        meta.isAdmin = true;
        const action = typeof msg.action === 'string' ? msg.action : '';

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
            if (p.phase === 1) {
              p.meters = Math.min(99, Number((p.meters + 15).toFixed(1)));
            }
            sendJson(p.ws, {
              type: 'net:admin_sync',
              meters: p.meters,
              phase: p.phase,
              hp: p.hp,
              godMode: p.godMode,
              resetCooldowns: true,
            });
          }
          broadcastRoom(room, {
            type: 'net:admin_announce',
            title: 'BÊNÇÃO DO COLOSSO!',
            text: `${actor.name} curou todos os jogadores e deu +15m na Fase 1!`,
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
          room.loots = [];
          for (let i = 0; i < 10; i++) room.loots.push(createLootEntry());
          for (const p of room.players.values()) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 14 + Math.random() * 24;
            p.alive = true;
            p.respawnAt = 0;
            p.meters = 1.0;
            p.phase = 1;
            p.hp = p.maxHp;
            p.kills = 0;
            p.eaten = 0;
            p.godMode = false;
            p.x = Number((Math.cos(ang) * dist).toFixed(2));
            p.z = Number((Math.sin(ang) * dist).toFixed(2));
          }
          const playersSnapshot = Array.from(room.players.values()).map(serializePlayer);
          broadcastRoom(room, {
            type: 'net:room_reset',
            worldSeed: room.worldSeed,
            loots: room.loots,
            players: playersSnapshot,
            settings: { pvpEnabled: room.pvpEnabled, damageMult: room.damageMult },
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: 'ADMIN reiniciou a arena online!',
            color: '#fb7185',
          });
        } else if (action === 'set_size') {
          const target = typeof msg.targetId === 'string' ? room.players.get(msg.targetId) : actor;
          if (!target) return;
          const m = clamp(Number(msg.meters), 0.5, 500000);
          target.meters = Number(m.toFixed(1));
          target.phase = phaseFromMeters(m);
          target.hp = target.maxHp;
          target.alive = true;
          target.respawnAt = 0;
          sendJson(target.ws, {
            type: 'net:admin_sync',
            meters: target.meters,
            phase: target.phase,
            hp: target.hp,
            godMode: target.godMode,
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `ADMIN definiu ${target.name} para ${target.meters.toFixed(1)}m (Fase ${target.phase})!`,
            color: '#facc15',
          });
        } else if (action === 'set_phase') {
          const target = typeof msg.targetId === 'string' ? room.players.get(msg.targetId) : actor;
          if (!target) return;
          const phaseNum = Math.floor(clamp(Number(msg.phase), 1, 20)) as GamePhase;
          target.phase = phaseNum;
          target.meters = metersFromPhase(phaseNum);
          target.hp = target.maxHp;
          target.alive = true;
          target.respawnAt = 0;
          sendJson(target.ws, {
            type: 'net:admin_sync',
            meters: target.meters,
            phase: target.phase,
            hp: target.hp,
            godMode: target.godMode,
          });
          broadcastRoom(room, {
            type: 'room:feed',
            id: crypto.randomUUID(),
            text: `ADMIN enviou ${target.name} para a Fase ${target.phase}!`,
            color: '#38bdf8',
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
          sendJson(target.ws, {
            type: 'room:error',
            error: 'Você foi expulso da sala pelo Admin.',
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
          p.hp = p.maxHp;
          p.x = Math.cos(ang) * dist;
          p.z = Math.sin(ang) * dist;
          if (p.phase === 1) {
            p.meters = Math.max(1.0, Number((p.meters * 0.72).toFixed(1)));
          }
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
        players: Array.from(room.players.values()).map(serializePlayer),
        loots: room.loots,
        settings: {
          pvpEnabled: room.pvpEnabled,
          damageMult: room.damageMult,
        },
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
