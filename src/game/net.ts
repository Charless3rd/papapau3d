import { getServerBase } from './serverConfig';
import type {
  ActiveGlobalThemeState,
  ActiveRoomEvent,
  AdminMpAction,
  AdminRoomSettings,
  AnnouncementAudience,
  CustomSkinConfig,
  GamePhase,
  GlobalAnnouncementBanner,
  ItemId,
  KratosWeaponId,
  NetBossState,
  NetChatMessage,
  NetLootState,
  NetPlayerState,
  NetProjectileEvent,
  RoomTier,
  RoomVisibility,
  SkinId,
  ThrowableKind,
} from './types';

export interface RoomJoinedPayload {
  playerId: string;
  roomCode: string;
  worldSeed: number;
  spawn: { x: number; z: number };
  players: NetPlayerState[];
  loots: NetLootState[];
  boss?: NetBossState | null;
  chatHistory?: NetChatMessage[];
  chatMuted?: boolean;
  settings?: AdminRoomSettings;
}

export interface AdminSyncPayload {
  meters?: number;
  hp?: number;
  maxHp?: number;
  x?: number;
  z?: number;
  godMode?: boolean;
  resetCooldowns?: boolean;
  weaponIndex?: number;
  shieldActive?: boolean;
  stripShield?: boolean;
  frozenMs?: number;
  invisMs?: number;
  fxConfetti?: boolean;
  fxPulse?: boolean;
  meteorStorm?: Array<{ x: number; z: number }>;
  lentAdminMinigun?: boolean;
}

export interface NetCallbacks {
  onJoined: (data: RoomJoinedPayload) => void;
  onState: (
    players: NetPlayerState[],
    loots: NetLootState[],
    settings?: AdminRoomSettings,
    boss?: NetBossState | null,
  ) => void;
  onProjectile: (proj: NetProjectileEvent) => void;
  onDetonateSticky?: (ownerId: string, x?: number, z?: number) => void;
  onDamaged: (hp: number, damage: number, byName: string) => void;
  onBlocked: (x: number, z: number, reason?: string) => void;
  onEliminated: (victimId: string, victimName: string, killerId: string, killerName: string, killerMeters: number) => void;
  onRespawned: (x: number, z: number, meters: number, hp: number) => void;
  onLootGranted: (itemId: ItemId, x: number, z: number) => void;
  onSkillFx: (playerId: string, slot: string, x: number, z: number, tx: number, tz: number, colorHex: number) => void;
  onAdminAnnounce: (title: string, text: string, byName: string) => void;
  onGlobalAnnounce: (banner: GlobalAnnouncementBanner) => void;
  onKicked: (reason: string) => void;
  onAdminSync: (data: AdminSyncPayload) => void;
  onBossSpawn?: (boss: NetBossState, byName?: string) => void;
  onBossDefeated?: (bossName: string, killerName: string, rewardMeters: number) => void;
  onAdminAbuseEvent?: (event: ActiveRoomEvent | null, soundKind?: string) => void;
  onGlobalTheme?: (theme: ActiveGlobalThemeState | null) => void;
  onRoomReset: (data: {
    worldSeed: number;
    loots: NetLootState[];
    players: NetPlayerState[];
    boss?: NetBossState | null;
    settings: AdminRoomSettings;
  }) => void;
  onChatMessage: (message: NetChatMessage) => void;
  onChatCleared: () => void;
  onMuteState: (muted: boolean) => void;
  onFeed: (id: string, text: string, color: string) => void;
  onError: (message: string) => void;
  onConnectionChange: (connected: boolean, connecting: boolean) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private callbacks: NetCallbacks;
  private active = false;
  private roomCode = 'ARENA1';
  private playerName = 'Papa-Pau';
  private skinId: SkinId = 'papa_pau';
  private customSkin?: CustomSkinConfig;
  private visibility: RoomVisibility = 'public';
  private roomTier: RoomTier = 'normal';
  private roomTitle = '';
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private openedOnce = false;
  private authToken = '';

  constructor(callbacks: NetCallbacks) {
    this.callbacks = callbacks;
  }

  public setAuthToken(token: string): void {
    this.authToken = token.trim();
  }

  public connect(
    roomCode: string,
    playerName: string,
    skinId: SkinId = 'papa_pau',
    visibility: RoomVisibility = 'public',
    roomTitle = '',
    roomTier: RoomTier = 'normal',
    customSkin?: CustomSkinConfig,
  ): void {
    this.disconnect();
    this.active = true;
    this.roomCode = roomCode.trim().toUpperCase() || 'ARENA1';
    this.playerName = playerName.trim() || 'Papa-Pau';
    this.skinId = skinId;
    this.customSkin = customSkin;
    this.visibility = visibility;
    this.roomTier = roomTier;
    this.roomTitle = roomTitle.trim();
    this.reconnectAttempts = 0;
    this.openedOnce = false;
    this.openSocket();
  }

  public disconnect(): void {
    this.active = false;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onclose = null;
      this.ws.onerror = null;
      try {
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    this.callbacks.onConnectionChange(false, false);
  }

  private openSocket(): void {
    if (!this.active) return;

    const configuredServer = getServerBase();
    this.callbacks.onConnectionChange(false, true);
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = configuredServer
      ? `${configuredServer.replace(/^http/i, 'ws')}/ws`
      : `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      if (!this.active || this.ws !== ws) return;
      this.reconnectAttempts = 0;
      this.openedOnce = true;
      this.callbacks.onConnectionChange(true, false);
      this.send({
        type: 'room:join',
        roomCode: this.roomCode,
        name: this.playerName,
        skinId: this.skinId,
        ...(this.customSkin ? { customSkin: this.customSkin } : {}),
        visibility: this.visibility,
        roomTitle: this.roomTitle,
        roomTier: this.roomTier,
        ...(this.authToken ? { authToken: this.authToken } : {}),
      });
    };

    ws.onmessage = (ev) => {
      if (!this.active || this.ws !== ws) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      switch (msg.type) {
        case 'room:joined':
          this.callbacks.onJoined(msg as unknown as RoomJoinedPayload);
          break;
        case 'room:state':
          this.callbacks.onState(
            (msg.players as NetPlayerState[]) || [],
            (msg.loots as NetLootState[]) || [],
            msg.settings as AdminRoomSettings | undefined,
            (msg.boss as NetBossState | null | undefined) ?? null,
          );
          break;
        case 'net:projectile':
          this.callbacks.onProjectile(msg as unknown as NetProjectileEvent);
          break;
        case 'net:detonate_sticky':
          this.callbacks.onDetonateSticky?.(
            String(msg.ownerId || ''),
            typeof msg.x === 'number' ? msg.x : undefined,
            typeof msg.z === 'number' ? msg.z : undefined,
          );
          break;
        case 'net:damaged':
          this.callbacks.onDamaged(
            Number(msg.hp),
            Number(msg.damage),
            String(msg.byName || 'Rival'),
          );
          break;
        case 'net:blocked':
          this.callbacks.onBlocked(
            Number(msg.x),
            Number(msg.z),
            typeof msg.reason === 'string' ? msg.reason : undefined,
          );
          break;
        case 'net:eliminated':
          this.callbacks.onEliminated(
            String(msg.victimId),
            String(msg.victimName),
            String(msg.killerId),
            String(msg.killerName),
            Number(msg.killerMeters || 1),
          );
          break;
        case 'net:respawned':
          this.callbacks.onRespawned(
            Number(msg.x),
            Number(msg.z),
            Number(msg.meters),
            Number(msg.hp),
          );
          break;
        case 'loot:granted':
          this.callbacks.onLootGranted(
            msg.itemId as ItemId,
            Number(msg.x),
            Number(msg.z),
          );
          break;
        case 'net:skill':
          this.callbacks.onSkillFx(
            String(msg.playerId),
            String(msg.slot),
            Number(msg.x),
            Number(msg.z),
            Number(msg.tx),
            Number(msg.tz),
            Number(msg.colorHex),
          );
          break;
        case 'net:admin_announce':
          this.callbacks.onAdminAnnounce(
            String(msg.title || 'ADMIN'),
            String(msg.text || ''),
            String(msg.byName || 'Admin'),
          );
          break;
        case 'net:global_announce':
          this.callbacks.onGlobalAnnounce({
            id: String(msg.id || Date.now()),
            title: String(msg.title || 'ANÚNCIO GLOBAL'),
            text: String(msg.text || ''),
            byName: String(msg.byName || 'Owner'),
            isOwner: Boolean(msg.isOwner),
            audience: (msg.audience as AnnouncementAudience | undefined) ?? 'all',
            audienceLabel: typeof msg.audienceLabel === 'string' ? msg.audienceLabel : undefined,
            ts: Number(msg.ts || Date.now()),
          });
          break;
        case 'room:kicked': {
          const reason = String(msg.reason || 'Você foi expulso da sala pelo Admin.');
          this.disconnect();
          this.callbacks.onKicked(reason);
          break;
        }
        case 'net:admin_sync':
          this.callbacks.onAdminSync(msg as unknown as AdminSyncPayload);
          break;
        case 'net:boss_spawn':
          if (msg.boss && typeof msg.boss === 'object') {
            this.callbacks.onBossSpawn?.(
              msg.boss as NetBossState,
              typeof msg.byName === 'string' ? msg.byName : undefined,
            );
          }
          break;
        case 'net:boss_defeated':
          this.callbacks.onBossDefeated?.(
            String(msg.bossName || 'Chefão'),
            String(msg.killerName || 'Equipe'),
            Number(msg.rewardMeters || 0),
          );
          break;
        case 'net:admin_abuse_event':
          this.callbacks.onAdminAbuseEvent?.(
            (msg.event as ActiveRoomEvent | null | undefined) ?? null,
            typeof msg.soundKind === 'string' ? msg.soundKind : undefined,
          );
          break;
        case 'net:global_theme':
          this.callbacks.onGlobalTheme?.(
            (msg.theme as ActiveGlobalThemeState | null | undefined) ?? null,
          );
          break;
        case 'net:room_reset':
          this.callbacks.onRoomReset({
            worldSeed: Number(msg.worldSeed),
            loots: (msg.loots as NetLootState[]) || [],
            players: (msg.players as NetPlayerState[]) || [],
            boss: (msg.boss as NetBossState | null | undefined) ?? null,
            settings: (msg.settings as AdminRoomSettings) || {
              pvpEnabled: true,
              damageMult: 1,
              speedArena: false,
              lowGravity: false,
              vampirePvp: false,
              chatMutedAll: false,
            },
          });
          break;
        case 'chat:message':
          if (msg.message && typeof msg.message === 'object') {
            this.callbacks.onChatMessage(msg.message as NetChatMessage);
          }
          break;
        case 'chat:cleared':
          this.callbacks.onChatCleared();
          break;
        case 'chat:muted':
          this.callbacks.onMuteState(Boolean(msg.muted));
          break;
        case 'room:feed':
          this.callbacks.onFeed(
            String(msg.id),
            String(msg.text),
            String(msg.color || '#e4e4e7'),
          );
          break;
        case 'room:error':
          this.callbacks.onError(String(msg.error || 'Erro na sala multiplayer.'));
          break;
      }
    };

    ws.onclose = (ev) => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.callbacks.onConnectionChange(false, false);
      if (ev.code === 4000) {
        this.active = false;
        this.callbacks.onKicked('Você foi expulso da sala pelo Admin.');
        return;
      }
      if (this.active && !this.openedOnce && this.reconnectAttempts >= 2) {
        this.active = false;
        this.callbacks.onError(
          'Servidor multiplayer indisponível neste host. Use o Modo Solo ou configure um servidor Node em VITE_SERVER_URL.',
        );
        return;
      }
      if (this.active && this.reconnectAttempts < 6) {
        const delay = Math.min(4000, 600 * Math.pow(1.6, this.reconnectAttempts));
        this.reconnectAttempts++;
        this.reconnectTimer = window.setTimeout(() => this.openSocket(), delay);
      }
    };

    ws.onerror = () => {
      // Handled via onclose reconnect
    };
  }

  private send(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public sendPlayerState(state: {
    x: number;
    y?: number;
    z: number;
    facingAngle: number;
    aimAngle: number;
    meters: number;
    phase: GamePhase;
    eaten: number;
    weaponIndex: number;
    kratosWeapon?: KratosWeaponId;
    kratosLevel?: number;
    walkSpeed: number;
    biteTimer: number;
    furyActive: boolean;
    shieldActive: boolean;
    skinId?: SkinId;
    customSkin?: CustomSkinConfig;
  }): void {
    this.send({ type: 'player:state', ...state });
  }

  public sendShoot(proj: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    damage: number;
    colorHex: number;
    explosive: boolean;
    pierce?: boolean;
    hitscan?: boolean;
    gravity?: number;
    firework?: boolean;
    airBurstDist?: number;
    tracerLen?: number;
    homing?: boolean;
    kratosWeapon?: KratosWeaponId;
    kratosLevel?: number;
    throwableKind?: ThrowableKind;
    explosiveRadius?: number;
    burnDuration?: number;
    smokeDuration?: number;
    radius: number;
    life: number;
  }): void {
    this.send({ type: 'combat:shoot', ...proj });
  }

  public sendDetonateSticky(): void {
    this.send({ type: 'combat:detonate_sticky' });
  }

  public sendHit(targetId: string, damage: number, kind: 'chomp' | 'weapon'): void {
    this.send({ type: 'combat:hit', targetId, damage, kind });
  }

  public sendBossHit(damage: number): void {
    this.send({ type: 'combat:hit_boss', damage });
  }

  public sendHealItem(amount: number): void {
    this.send({ type: 'player:heal_item', amount });
  }

  public sendSkill(slot: string, tx?: number, tz?: number): void {
    this.send({ type: 'player:skill', slot, tx, tz });
  }

  public sendClaimLoot(lootId: string): void {
    this.send({ type: 'loot:claim', lootId });
  }

  public sendChat(text: string): void {
    this.send({ type: 'chat:send', text });
  }

  public sendAdminAbuseEvent(eventId: string, adminKey = '', ownerKey = ''): void {
    this.send({
      type: 'admin:action',
      action: 'admin_abuse',
      eventId,
      ...(adminKey ? { adminKey } : {}),
      ...(ownerKey ? { ownerKey } : {}),
      ...(this.authToken ? { authToken: this.authToken } : {}),
    });
  }

  public sendAdminAction(adminKey: string, payload: AdminMpAction, ownerKey = ''): void {
    this.send({
      type: 'admin:action',
      ...(adminKey ? { adminKey } : {}),
      ...(ownerKey ? { ownerKey } : {}),
      ...(this.authToken ? { authToken: this.authToken } : {}),
      ...payload,
    });
  }
}
