import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HALF_WORLD = 140;
const MAX_ROOMS = 64;
const MAX_PLAYERS_PER_ROOM = 16;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '88702144';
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

interface ServerPlayer {
  id: string;
  name: string;
  colorHex: number;
  colorCss: string;
  x: number;
  z: number;
  facingAngle: number;
  aimAngle: number;
  meters: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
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
}

const rooms = new Map<string, RoomState>();
const socketMeta = new WeakMap<WebSocket, SocketMeta>();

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
    x: Number(((Math.random() - 0.5) * 210).toFixed(2)),
    z: Number(((Math.random() - 0.5) * 210).toFixed(2)),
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

function serializePlayer(p: ServerPlayer) {
  return {
    id: p.id,
    name: p.name,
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
  app.use(express.json({ limit: '16kb' }));
  app.use('/api', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    next();
  });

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

  wss.on('connection', (ws: WebSocket) => {
    socketMeta.set(ws, { playerId: null, roomCode: null, isAlive: true });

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
        const player: ServerPlayer = {
          id: playerId,
          name: sanitizeName(msg.name),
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
        // Guard against absurd single-tick teleports
        if (Math.hypot(nx - actor.x, nz - actor.z) <= 55) {
          actor.x = nx;
          actor.z = nz;
        }
        actor.facingAngle = clamp(Number(msg.facingAngle), -Math.PI * 2, Math.PI * 2);
        actor.aimAngle = clamp(Number(msg.aimAngle), -Math.PI * 2, Math.PI * 2);
        actor.walkSpeed = clamp(Number(msg.walkSpeed), 0, 1);
        actor.biteTimer = clamp(Number(msg.biteTimer), 0, 1);
        actor.weaponIndex = Math.floor(clamp(Number(msg.weaponIndex), 0, 2));
        actor.furyActive = Boolean(msg.furyActive);
        actor.shieldActive = Boolean(msg.shieldActive);

        const nextMeters = clamp(Number(msg.meters), 1.0, 500.0);
        // Allow gradual NPC growth synced up to capped step per update
        if (nextMeters >= actor.meters && nextMeters - actor.meters <= 15) {
          actor.meters = nextMeters;
        }
        const nextEaten = Math.max(actor.eaten, Math.floor(clamp(Number(msg.eaten), 0, 99999)));
        actor.eaten = nextEaten;

        const nextPhase = Number(msg.phase);
        if (nextPhase === 1 || nextPhase === 2 || nextPhase === 3) {
          if (nextPhase === 2 && actor.meters >= 99) actor.phase = 2;
          else if (nextPhase === 3 && actor.phase >= 2) actor.phase = 3;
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
        if (now - actor.lastShotAt < 75) return;
        actor.lastShotAt = now;

        broadcastRoom(
          room,
          {
            type: 'net:projectile',
            ownerId: actor.id,
            x: clamp(Number(msg.x), -HALF_WORLD, HALF_WORLD),
            y: clamp(Number(msg.y), 0.5, 25),
            z: clamp(Number(msg.z), -HALF_WORLD, HALF_WORLD),
            vx: clamp(Number(msg.vx), -150, 150),
            vy: clamp(Number(msg.vy), -50, 50),
            vz: clamp(Number(msg.vz), -150, 150),
            damage: clamp(Number(msg.damage), 1, 160),
            colorHex: Number(msg.colorHex) || actor.colorHex,
            explosive: Boolean(msg.explosive),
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
        if (now - actor.lastHitAt < 90) return;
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
        let dmg = clamp(Number(msg.damage), 1, 140);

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
            actor.meters = Math.min(100, actor.meters + Math.max(1.8, target.meters * 0.28));
            if (actor.meters >= 100) {
              actor.phase = 2;
              actor.hp = actor.maxHp;
            }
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
        if (msg.adminKey !== ADMIN_PASSWORD) {
          sendJson(actor.ws, { type: 'room:error', error: 'Senha de Admin inválida.' });
          return;
        }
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
            text: `ADMIN reuniu todos os jogadores no centro da arena!`,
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
            text: `ADMIN reiniciou a arena online!`,
            color: '#fb7185',
          });
        } else if (action === 'set_size') {
          const target = typeof msg.targetId === 'string' ? room.players.get(msg.targetId) : actor;
          if (!target) return;
          const m = clamp(Number(msg.meters), 0.5, 500);
          target.meters = Number(m.toFixed(1));
          target.phase = m >= 500 ? 3 : m >= 100 ? 2 : 1;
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
            text: `ADMIN definiu ${target.name} para ${target.meters.toFixed(1)}m!`,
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
