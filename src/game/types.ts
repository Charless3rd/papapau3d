export type GamePhase = 1 | 2 | 3;
export type GameStatus = 'MENU' | 'PLAYING' | 'GAMEOVER';

export type WeaponId = 'smg' | 'shotgun' | 'rocket';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  cooldown: number;
  speed: number;
  damage: number;
  count: number;
  spread: number;
  color: string;
  explosive?: boolean;
}

export type ItemId =
  | 'medkit'
  | 'burger'
  | 'ammo_crate'
  | 'relic_fang'
  | 'relic_crown';

export interface ItemDef {
  id: ItemId;
  name: string;
  type: 'consumable' | 'relic';
  desc: string;
  accent: string;
}

export interface InventorySlot extends ItemDef {
  qty: number;
}

export interface SkillStatus {
  cd: number;
  maxCd: number;
  unlocked: boolean;
  unlockMeters: number;
  active: boolean;
}

export interface BossHudSnapshot {
  active: boolean;
  name: string;
  hp: number;
  maxHp: number;
  isExuBolinha: boolean;
  isLakersCrow: boolean;
}

export type GameMode = 'solo' | 'multiplayer';

export interface FloatingLabel {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
}

export interface NetPlayerState {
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
  phase: GamePhase;
  kills: number;
  eaten: number;
  weaponIndex: number;
  walkSpeed: number;
  biteTimer: number;
  furyActive: boolean;
  shieldActive: boolean;
  alive: boolean;
}

export interface NetLootState {
  id: string;
  x: number;
  z: number;
  itemId: ItemId;
}

export interface NetProjectileEvent {
  ownerId: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  colorHex: number;
  explosive: boolean;
  radius: number;
  life: number;
}

export interface NetKillFeedEntry {
  id: string;
  text: string;
  color: string;
}

export interface RemoteTagLabel {
  id: string;
  x: number;
  y: number;
  name: string;
  meters: number;
  hpPct: number;
  colorCss: string;
  alive: boolean;
}

export interface AdminRoomSettings {
  pvpEnabled: boolean;
  damageMult: number;
}

export type AdminMpAction =
  | { action: 'announce'; text: string }
  | { action: 'toggle_pvp' }
  | { action: 'toggle_damage_mult' }
  | { action: 'loot_rain' }
  | { action: 'global_boost' }
  | { action: 'gather_all' }
  | { action: 'reset_room' }
  | { action: 'set_size'; meters: number; targetId?: string }
  | { action: 'toggle_god'; enabled: boolean }
  | { action: 'heal'; targetId?: string }
  | { action: 'smite_player'; targetId: string }
  | { action: 'kick_player'; targetId: string };

export interface MultiplayerHudState {
  mode: GameMode;
  connected: boolean;
  connecting: boolean;
  roomCode: string;
  playerId: string | null;
  playersOnline: number;
  leaderboard: NetPlayerState[];
  killFeed: NetKillFeedEntry[];
  respawnTimer: number;
  eliminatedBy: string | null;
  error: string | null;
  pvpEnabled: boolean;
  damageMult: number;
}

export interface HudSnapshot {
  status: GameStatus;
  phase: GamePhase;
  meters: number;
  hp: number;
  maxHp: number;
  eaten: number;
  kills: number;
  phase2Goal: number;
  demolishedCount: number;
  totalBuildings: number;
  furyMultiplier: number;
  stageName: string;
  nextStageLabel: string;
  growthPct: number;
  weaponIndex: number;
  weaponName: string;
  boss: BossHudSnapshot;
  skills: {
    s1: SkillStatus;
    s2: SkillStatus;
    s3: SkillStatus;
    s4: SkillStatus;
  };
  inventory: InventorySlot[];
  equippedRelic: ItemId | null;
  godMode: boolean;
  speedBoost: boolean;
  cameraMode: 'chase' | 'tactical';
  multiplayer: MultiplayerHudState;
}

export interface PhaseBannerInfo {
  title: string;
  desc: string;
  phase: GamePhase;
}

export interface RankEntry {
  name: string;
  bestMeters: number;
  bestKills: number;
  games: number;
  seconds: number;
}

export const STAGES = [
  { min: 1.0, max: 3.0, name: 'Fase 1: Faminto da Floresta' },
  { min: 3.0, max: 8.0, name: 'Fase 2: Predador do Luar' },
  { min: 8.0, max: 20.0, name: 'Fase 3: Aberração da Névoa' },
  { min: 20.0, max: 45.0, name: 'Fase 4: Terror da Madrugada' },
  { min: 45.0, max: 100.0, name: 'Fase 5: Colosso Silvestre' },
];

export const WEAPONS: WeaponDef[] = [
  {
    id: 'smg',
    name: 'METRALHADORA',
    cooldown: 0.13,
    speed: 92,
    damage: 28,
    count: 1,
    spread: 0.06,
    color: '#facc15',
  },
  {
    id: 'shotgun',
    name: 'ESCOPETA',
    cooldown: 0.56,
    speed: 78,
    damage: 24,
    count: 6,
    spread: 0.28,
    color: '#fb923c',
  },
  {
    id: 'rocket',
    name: 'BAZUCA',
    cooldown: 0.92,
    speed: 62,
    damage: 125,
    count: 1,
    spread: 0.015,
    color: '#ef4444',
    explosive: true,
  },
];

export const ITEM_CATALOG: Record<ItemId, ItemDef> = {
  medkit: {
    id: 'medkit',
    name: 'Kit Médico',
    type: 'consumable',
    desc: 'Restaura +45 de HP imediatamente.',
    accent: '#34d399',
  },
  burger: {
    id: 'burger',
    name: 'Hambúrguer de Siri',
    type: 'consumable',
    desc: 'Aumenta +3,5m no tamanho e recupera +20 HP.',
    accent: '#facc15',
  },
  ammo_crate: {
    id: 'ammo_crate',
    name: 'Caixa de Munição',
    type: 'consumable',
    desc: 'Zera o tempo de recarga das habilidades e ativa Fúria por 3s.',
    accent: '#f87171',
  },
  relic_fang: {
    id: 'relic_fang',
    name: 'Presa Sombria',
    type: 'relic',
    desc: 'Relíquia Equipável: +22% de velocidade de movimento.',
    accent: '#a78bfa',
  },
  relic_crown: {
    id: 'relic_crown',
    name: 'Coroa do Abismo',
    type: 'relic',
    desc: 'Relíquia Equipável: +35% de dano nas armas e habilidades.',
    accent: '#fbbf24',
  },
};
