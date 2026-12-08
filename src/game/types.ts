export type GamePhase =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20;

export type GameStatus = 'MENU' | 'PLAYING' | 'GAMEOVER';

export * from './weapons';
export * from './kratos';
export * from './panelActions';
export * from './adminAbuseEvents';
import type {
  ActiveGlobalThemeState,
  ActiveRoomEvent,
  GlobalThemeId,
} from './adminAbuseEvents';
import type {
  KratosEquippedRunicsMap,
  KratosRunicSlot,
  KratosWeaponId,
} from './kratos';
import type { AnnouncementAudience, PanelRole, RoomTier } from './panelActions';
import type { ThrowableKind, WeaponCategory } from './weapons';

export type ItemId =
  | 'medkit'
  | 'burger'
  | 'ammo_crate'
  | 'relic_fang'
  | 'relic_crown'
  | 'chama_congelada'
  | 'chama_caos'
  | 'vento_draupnir'
  | 'essencia_olimpo';

export interface ItemDef {
  id: ItemId;
  name: string;
  type: 'consumable' | 'relic' | 'upgrade';
  desc: string;
  accent: string;
}

export interface InventorySlot extends ItemDef {
  qty: number;
}

export type SkillSlot =
  | 's1'
  | 's2'
  | 's3'
  | 's4'
  | 's5'
  | 's6'
  | 's7'
  | 's8'
  | 's9'
  | 's10';

export interface SkillStatus {
  cd: number;
  maxCd: number;
  unlocked: boolean;
  unlockMeters: number;
  active: boolean;
}

export interface KratosRunicStatus {
  cd: number;
  maxCd: number;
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

export * from './skins';
export * from './customSkin';
import type { CustomSkinConfig } from './customSkin';
import type { SkinId } from './skins';

export interface AuthUser {
  nick: string;
  isAdmin: boolean;
  isOwner: boolean;
  isSuperOwner?: boolean;
  googleEmail?: string | null;
  hasGoogle?: boolean;
  linkedProviders?: Partial<Record<'google' | 'github' | 'facebook' | 'discord', string>>;
}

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
  skinId?: SkinId;
  customSkin?: CustomSkinConfig;
  isAdmin?: boolean;
  isOwner?: boolean;
  colorHex: number;
  colorCss: string;
  x: number;
  y?: number;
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
  alive: boolean;
  chatMuted?: boolean;
  frozen?: boolean;
}

export interface NetLootState {
  id: string;
  x: number;
  z: number;
  itemId: ItemId;
}

export interface NetBossState {
  id: string;
  name: string;
  bossKind: BossVisualKind;
  hp: number;
  maxHp: number;
  radius: number;
  x: number;
  z: number;
  facingAngle: number;
  chargeActive: boolean;
  colorHex: number;
  phaseAccentHex?: number;
  isExuBolinha: boolean;
  isLakersCrow: boolean;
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

export type RoomVisibility = 'public' | 'private';

export interface PublicRoomInfo {
  code: string;
  title: string;
  hostName: string;
  players: number;
  maxPlayers: number;
  pvpEnabled: boolean;
  damageMult: number;
  speedArena: boolean;
  lowGravity: boolean;
  vampirePvp: boolean;
  roomTier?: RoomTier;
  roomLocked?: boolean;
}

export interface ChatBubbleLabel {
  id: string;
  playerId: string;
  x: number;
  y: number;
  text: string;
  isAdmin: boolean;
  isOwner?: boolean;
  colorCss: string;
  alpha: number;
}

export interface GlobalAnnouncementBanner {
  id: string;
  title: string;
  text: string;
  byName: string;
  isOwner?: boolean;
  audience?: AnnouncementAudience;
  audienceLabel?: string;
  ts: number;
}

export interface NetChatMessage {
  id: string;
  senderId: string;
  name: string;
  colorCss: string;
  isAdmin: boolean;
  isOwner?: boolean;
  text: string;
  ts: number;
}

export interface AdminRoomSettings {
  pvpEnabled: boolean;
  damageMult: number;
  speedArena: boolean;
  lowGravity: boolean;
  vampirePvp: boolean;
  chatMutedAll: boolean;
  visibility?: RoomVisibility;
  hostName?: string;
  roomTier?: RoomTier;
  roomLocked?: boolean;
  slowChat?: boolean;
  fastRespawn?: boolean;
  activeEvent?: ActiveRoomEvent | null;
  globalTheme?: ActiveGlobalThemeState | null;
  freeAdminActive?: boolean;
  freeAdminEndsAt?: number;
}

export type AdminMpAction =
  | { action: 'panel_action'; role: PanelRole; actionId: string; targetId?: string }
  | { action: 'admin_abuse'; eventId: string }
  | { action: 'set_global_theme'; themeId: GlobalThemeId | null }
  | { action: 'announce'; text: string }
  | { action: 'global_announce'; title?: string; text: string; audience?: AnnouncementAudience }
  | { action: 'set_visibility'; visibility: RoomVisibility }
  | { action: 'set_room_tier'; tier: RoomTier }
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
  | { action: 'kick_player'; targetId: string }
  | { action: 'mp_heal_all' }
  | { action: 'mp_smite_all' }
  | { action: 'mp_freeze_all' }
  | { action: 'mp_speed_arena' }
  | { action: 'mp_low_gravity' }
  | { action: 'mp_vampire_pvp' }
  | { action: 'mp_giant_all' }
  | { action: 'mp_shrink_all' }
  | { action: 'mp_scramble_positions' }
  | { action: 'mp_shield_all' }
  | { action: 'mp_strip_shields' }
  | { action: 'mp_meteor_storm' }
  | { action: 'mp_random_weapons' }
  | { action: 'mp_clear_chat' }
  | { action: 'mp_toggle_mute'; targetId?: string };

export interface MultiplayerHudState {
  mode: GameMode;
  connected: boolean;
  connecting: boolean;
  roomCode: string;
  visibility: RoomVisibility;
  roomTier: RoomTier;
  roomLocked: boolean;
  slowChat: boolean;
  fastRespawn: boolean;
  hostName: string;
  playerId: string | null;
  playersOnline: number;
  leaderboard: NetPlayerState[];
  killFeed: NetKillFeedEntry[];
  chatMessages: NetChatMessage[];
  chatMuted: boolean;
  respawnTimer: number;
  eliminatedBy: string | null;
  error: string | null;
  pvpEnabled: boolean;
  damageMult: number;
  speedArena: boolean;
  lowGravity: boolean;
  vampirePvp: boolean;
  chatMutedAll: boolean;
  activeEvent?: ActiveRoomEvent | null;
  freeAdminActive?: boolean;
  freeAdminEndsAt?: number;
}

export type PhaseObjectiveMode =
  | 'survival'
  | 'kills_boss'
  | 'demolish'
  | 'hunt_fleet'
  | 'devour_swarm'
  | 'survival_waves'
  | 'boss_rush';

export type CameraMode =
  | 'gta_very_close'
  | 'gta_close'
  | 'gta_medium'
  | 'gta_far'
  | 'gta_ultra_far'
  | 'first_person'
  | 'fixed_rear'
  | 'fixed_iso'
  | 'fixed_top';

export interface CameraModeMeta {
  id: CameraMode;
  label: string;
  shortLabel: string;
  group: 'gta' | 'fps' | 'fixed';
  desc: string;
}

export const CAMERA_MODE_ORDER: CameraMode[] = [
  'gta_medium',
  'gta_far',
  'gta_ultra_far',
  'first_person',
  'gta_very_close',
  'gta_close',
  'fixed_rear',
  'fixed_iso',
  'fixed_top',
];

export const CAMERA_MODE_META: Record<CameraMode, CameraModeMeta> = {
  gta_very_close: {
    id: 'gta_very_close',
    label: 'GTA Bem Perto',
    shortLabel: 'Bem Perto',
    group: 'gta',
    desc: 'Câmera bem colada no ombro estilo GTA para ação e mira direta.',
  },
  gta_close: {
    id: 'gta_close',
    label: 'GTA Perto',
    shortLabel: 'Perto',
    group: 'gta',
    desc: 'Câmera próxima estilo GTA atrás do ombro com rotação 360°.',
  },
  gta_medium: {
    id: 'gta_medium',
    label: 'GTA Média',
    shortLabel: 'Média',
    group: 'gta',
    desc: 'Câmera padrão equilibrada estilo GTA com rotação e zoom.',
  },
  gta_far: {
    id: 'gta_far',
    label: 'GTA Longe',
    shortLabel: 'Longe',
    group: 'gta',
    desc: 'Câmera afastada estilo GTA para visão ampla da arena.',
  },
  gta_ultra_far: {
    id: 'gta_ultra_far',
    label: 'GTA Panorâmica',
    shortLabel: 'Panorâmica',
    group: 'gta',
    desc: 'Câmera bem afastada estilo GTA para enxergar chefões e toda a arena.',
  },
  first_person: {
    id: 'first_person',
    label: '1ª Pessoa',
    shortLabel: '1ª Pessoa',
    group: 'fps',
    desc: 'Visão em primeira pessoa com arma na mão e mira central.',
  },
  fixed_rear: {
    id: 'fixed_rear',
    label: 'Fixa Traseira',
    shortLabel: 'Fixa Trás',
    group: 'fixed',
    desc: 'Câmera fixa atrás das costas que acompanha sua direção.',
  },
  fixed_iso: {
    id: 'fixed_iso',
    label: 'Fixa Isométrica',
    shortLabel: 'Fixa Iso',
    group: 'fixed',
    desc: 'Ângulo tático diagonal fixo sem giro manual.',
  },
  fixed_top: {
    id: 'fixed_top',
    label: 'Fixa Aérea (GTA 1/2)',
    shortLabel: 'Fixa Topo',
    group: 'fixed',
    desc: 'Visão fixa de cima para baixo estilo GTA clássico.',
  },
};

export interface HudSnapshot {
  status: GameStatus;
  phase: GamePhase;
  skinId: SkinId;
  meters: number;
  hp: number;
  maxHp: number;
  eaten: number;
  kills: number;
  phase2Goal: number;
  demolishedCount: number;
  totalBuildings: number;
  phaseProgress: number;
  phaseGoal: number;
  phaseObjectiveLabel: string;
  furyMultiplier: number;
  stageName: string;
  nextStageLabel: string;
  growthPct: number;
  weaponIndex: number;
  weaponName: string;
  weaponCategory: WeaponCategory;
  weaponsUnlocked: boolean;
  isKratos: boolean;
  kratosWeaponId: KratosWeaponId;
  kratosLevels: Record<KratosWeaponId, number>;
  kratosEquippedRunics: KratosEquippedRunicsMap;
  kratosRunics: Record<KratosRunicSlot, KratosRunicStatus>;
  spartanRageLeft: number;
  playerGrounded: boolean;
  unlockedNextPhase: GamePhase | null;
  phasePromptOpen: boolean;
  boss: BossHudSnapshot;
  skills: Record<SkillSlot, SkillStatus>;
  inventory: InventorySlot[];
  equippedRelic: ItemId | null;
  godMode: boolean;
  speedBoost: boolean;
  adminUnlocked: boolean;
  ownerUnlocked: boolean;
  lentAdminMinigun?: boolean;
  panelToggles: Record<string, boolean>;
  superDamage: boolean;
  megaMagnet: boolean;
  infiniteFury: boolean;
  infiniteShield: boolean;
  skillsAllUnlocked: boolean;
  oneHitKill: boolean;
  autoAim: boolean;
  vampireMode: boolean;
  lowGravity: boolean;
  giantBite: boolean;
  timeSlowLeft: number;
  invisibleLeft: number;
  unlimitedDash: boolean;
  weaponsPhase1: boolean;
  cameraMode: CameraMode;
  pointerLocked: boolean;
  adsActive: boolean;
  adsZoomMult: number;
  isSniperScoped: boolean;
  sniperRangeMeters: number | null;
  hitmarker: { active: boolean; kill: boolean };
  crosshairBloom: number;
  frozenCursor: { active: boolean; x: number; y: number } | null;
  cursorReleased?: boolean;
  fps: number;
  activeStickyCount: number;
  activeMineCount: number;
  smokeObscured?: boolean;
  globalTheme: ActiveGlobalThemeState | null;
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

export type BossVisualKind =
  | 'forest_alpha'
  | 'general'
  | 'kaiju'
  | 'el_rubio'
  | 'magma_titan'
  | 'cosmic_emperor'
  | 'leviathan'
  | 'sphinx'
  | 'glacial'
  | 'cyber_samurai'
  | 'toxic_mutant'
  | 'crystal_golem'
  | 'lunar_sentinel'
  | 'mars_warlord'
  | 'asteroid_destroyer'
  | 'pulsar_avatar'
  | 'portal_guardian'
  | 'solar_titan'
  | 'exu_omega'
  | 'zeus'
  | 'lakers_crow'
  | 'exu_bolinha';

export interface PhaseMetaEntry {
  title: string;
  subtitle: string;
  metersLabel: string;
  meters: number;
  goal: number;
  objectiveMode: PhaseObjectiveMode;
  objectiveLabel: string;
  bossName: string;
  bossKind: BossVisualKind;
  accentHex: string;
}

export const PHASE_META: Record<GamePhase, PhaseMetaEntry> = {
  1: { title: 'Floresta Noturna', subtitle: 'Cace presas e enfrente o Caçador Alfa da Floresta', metersLabel: '1m–100m', meters: 1, goal: 100, objectiveMode: 'survival', objectiveLabel: 'evolução', bossName: 'Caçador Alfa da Floresta', bossKind: 'forest_alpha', accentHex: '#34d399' },
  2: { title: 'Base Militar', subtitle: 'Armas pesadas contra o exército e o General Comandante', metersLabel: '100m', meters: 100, goal: 35, objectiveMode: 'kills_boss', objectiveLabel: 'inimigos armados', bossName: 'General Comandante', bossKind: 'general', accentHex: '#facc15' },
  3: { title: 'Metrópole Godzilla', subtitle: 'Demula arranha-céus e enfrente o Kaiju Destruidor', metersLabel: '500m', meters: 500, goal: 14, objectiveMode: 'demolish', objectiveLabel: 'prédios demolidos', bossName: 'Kaiju Destruidor', bossKind: 'kaiju', accentHex: '#c084fc' },
  4: { title: 'Ilha Cayo Perico', subtitle: 'Abata a frota da ilha e derrote o barão El Rubio', metersLabel: '1000m', meters: 1000, goal: 18, objectiveMode: 'hunt_fleet', objectiveLabel: 'frota e guardas', bossName: 'El Rubio', bossKind: 'el_rubio', accentHex: '#38bdf8' },
  5: { title: 'Vulcão Abissal', subtitle: 'Duelo titânico na cratera contra o Titã de Magma', metersLabel: '2500m', meters: 2500, goal: 1, objectiveMode: 'boss_rush', objectiveLabel: 'chefão derrotado', bossName: 'Titã de Magma', bossKind: 'magma_titan', accentHex: '#f97316' },
  6: { title: 'Base Orbital', subtitle: 'Resista ao cerco espacial contra o Imperador Sombrio', metersLabel: '5000m', meters: 5000, goal: 22, objectiveMode: 'survival_waves', objectiveLabel: 'ondas espaciais', bossName: 'Imperador Sombrio', bossKind: 'cosmic_emperor', accentHex: '#818cf8' },
  7: { title: 'Cidadela Submarina', subtitle: 'Devore o enxame e enfrente o Leviatã Abissal', metersLabel: '8000m', meters: 8000, goal: 28, objectiveMode: 'devour_swarm', objectiveLabel: 'enxame abissal', bossName: 'Leviatã Abissal', bossKind: 'leviathan', accentHex: '#2dd4bf' },
  8: { title: 'Deserto Cibernético', subtitle: 'Intercepte a frota das dunas e a Esfinge Quântica', metersLabel: '12000m', meters: 12000, goal: 20, objectiveMode: 'hunt_fleet', objectiveLabel: 'frota cibernética', bossName: 'Esfinge Quântica', bossKind: 'sphinx', accentHex: '#fbbf24' },
  9: { title: 'Glaciar Ártico', subtitle: 'Confronto direto contra o Colosso Glacial na tempestade', metersLabel: '18000m', meters: 18000, goal: 1, objectiveMode: 'boss_rush', objectiveLabel: 'colosso derrotado', bossName: 'Colosso Glacial', bossKind: 'glacial', accentHex: '#67e8f9' },
  10: { title: 'Metrópole Neon Tóquio', subtitle: 'Derrube 15 torres holográficas e o Mecha Kaiju Zero', metersLabel: '25000m', meters: 25000, goal: 15, objectiveMode: 'demolish', objectiveLabel: 'torres neon', bossName: 'Mecha Kaiju Zero', bossKind: 'cyber_samurai', accentHex: '#f472b6' },
  11: { title: 'Pântano Tóxico', subtitle: 'Frenesi contra mutantes e o Mutante Alfa Tóxico', metersLabel: '35000m', meters: 35000, goal: 30, objectiveMode: 'devour_swarm', objectiveLabel: 'mutantes eliminados', bossName: 'Mutante Alfa Tóxico', bossKind: 'toxic_mutant', accentHex: '#a3e635' },
  12: { title: 'Cânion de Cristal', subtitle: 'Duelo contra o Golem de Quartzo entre monólitos prismáticos', metersLabel: '48000m', meters: 48000, goal: 1, objectiveMode: 'boss_rush', objectiveLabel: 'golem derrotado', bossName: 'Golem de Quartzo', bossKind: 'crystal_golem', accentHex: '#e879f9' },
  13: { title: 'Estação Lunar', subtitle: 'Sobreviva às ondas lunares e ao Sentinela Lunar', metersLabel: '65000m', meters: 65000, goal: 24, objectiveMode: 'survival_waves', objectiveLabel: 'defesa lunar', bossName: 'Sentinela Lunar', bossKind: 'lunar_sentinel', accentHex: '#cbd5e1' },
  14: { title: 'Colônia em Marte', subtitle: 'Destrua a frota vermelha e o Arquiteto Marciano', metersLabel: '85000m', meters: 85000, goal: 22, objectiveMode: 'hunt_fleet', objectiveLabel: 'frota marciana', bossName: 'Arquiteto Marciano', bossKind: 'mars_warlord', accentHex: '#fb7185' },
  15: { title: 'Cinturão de Asteroides', subtitle: 'Esmague o enxame sideral e o Destruidor Sideral', metersLabel: '110000m', meters: 110000, goal: 32, objectiveMode: 'devour_swarm', objectiveLabel: 'enxame espacial', bossName: 'Destruidor Sideral', bossKind: 'asteroid_destroyer', accentHex: '#94a3b8' },
  16: { title: 'Núcleo de Nêutrons', subtitle: 'Cerco de plasma contra o Avatar Pulsar', metersLabel: '140000m', meters: 140000, goal: 26, objectiveMode: 'survival_waves', objectiveLabel: 'ondas pulsar', bossName: 'Avatar Pulsar', bossKind: 'pulsar_avatar', accentHex: '#38bdf8' },
  17: { title: 'Vórtice Dimensional', subtitle: 'Batalha dimensional contra o Guardião do Portal', metersLabel: '180000m', meters: 180000, goal: 1, objectiveMode: 'boss_rush', objectiveLabel: 'guardião derrotado', bossName: 'Guardião do Portal', bossKind: 'portal_guardian', accentHex: '#a78bfa' },
  18: { title: 'Forja das Estrelas', subtitle: 'Destrua 16 reatores solares e o Titã Solar', metersLabel: '230000m', meters: 230000, goal: 16, objectiveMode: 'demolish', objectiveLabel: 'reatores solares', bossName: 'Titã Solar', bossKind: 'solar_titan', accentHex: '#fde047' },
  19: { title: 'Fortaleza do Caos', subtitle: 'Sobreviva à legião do abismo e a Exu Supremo Omega', metersLabel: '300000m', meters: 300000, goal: 28, objectiveMode: 'survival_waves', objectiveLabel: 'legião do caos', bossName: 'Exu Supremo Omega', bossKind: 'exu_omega', accentHex: '#ef4444' },
  20: { title: 'Trono da Eternidade', subtitle: 'Confronto Final Supremo contra Zeus, Rei do Olimpo', metersLabel: '500000m', meters: 500000, goal: 1, objectiveMode: 'boss_rush', objectiveLabel: 'zeus derrotado', bossName: 'Zeus, Rei do Olimpo', bossKind: 'zeus', accentHex: '#fef08a' },
};

export const STAGES = [
  { min: 1.0, max: 3.0, name: 'Fase 1: Faminto da Floresta' },
  { min: 3.0, max: 8.0, name: 'Fase 2: Predador do Luar' },
  { min: 8.0, max: 20.0, name: 'Fase 3: Aberração da Névoa' },
  { min: 20.0, max: 45.0, name: 'Fase 4: Terror da Madrugada' },
  { min: 45.0, max: 100.0, name: 'Fase 5: Colosso Silvestre' },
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
  chama_congelada: {
    id: 'chama_congelada',
    name: 'Chama Congelada',
    type: 'upgrade',
    desc: 'Material de Forja (Ragnarök): Evolui o Machado Leviatã na Mochila.',
    accent: '#38bdf8',
  },
  chama_caos: {
    id: 'chama_caos',
    name: 'Chama do Caos',
    type: 'upgrade',
    desc: 'Material de Forja (Ragnarök): Evolui as Lâminas do Caos na Mochila.',
    accent: '#fb923c',
  },
  vento_draupnir: {
    id: 'vento_draupnir',
    name: 'Vento de Draupnir',
    type: 'upgrade',
    desc: 'Material de Forja (Ragnarök): Evolui a Lança Draupnir na Mochila.',
    accent: '#facc15',
  },
  essencia_olimpo: {
    id: 'essencia_olimpo',
    name: 'Essência do Olimpo',
    type: 'upgrade',
    desc: 'Relíquia Divina: Evolui a Lâmina do Olimpo na Mochila.',
    accent: '#60a5fa',
  },
};


