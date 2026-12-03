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

export type WeaponId =
  | 'micro_smg'
  | 'smg'
  | 'shotgun'
  | 'minigun'
  | 'plasma'
  | 'rocket'
  | 'admin_minigun';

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
  pierce?: boolean;
  adminOnly?: boolean;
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

export interface BossHudSnapshot {
  active: boolean;
  name: string;
  hp: number;
  maxHp: number;
  isExuBolinha: boolean;
  isLakersCrow: boolean;
}

export type GameMode = 'solo' | 'multiplayer';

export type SkinId =
  | 'papa_pau'
  | 'papa_crimson'
  | 'papa_gold'
  | 'papa_cyber'
  | 'papa_toxic'
  | 'el_rubio'
  | 'suit_black'
  | 'suit_white'
  | 'exu_bolinha'
  | 'exu_caveira'
  | 'ze_pilintra'
  | 'corvo_67';

export interface SkinDef {
  id: SkinId;
  name: string;
  category: 'papa' | 'chefes' | 'terno';
  desc: string;
  primaryCss: string;
  secondaryCss: string;
  accentCss: string;
  eyeCss: string;
}

export interface AuthUser {
  nick: string;
  isAdmin: boolean;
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
  pierce?: boolean;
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
  | { action: 'set_phase'; phase: GamePhase; targetId?: string }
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

export type PhaseObjectiveMode =
  | 'survival'
  | 'kills_boss'
  | 'demolish'
  | 'hunt_fleet'
  | 'devour_swarm'
  | 'survival_waves'
  | 'boss_rush';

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
  unlockedNextPhase: GamePhase | null;
  phasePromptOpen: boolean;
  boss: BossHudSnapshot;
  skills: Record<SkillSlot, SkillStatus>;
  inventory: InventorySlot[];
  equippedRelic: ItemId | null;
  godMode: boolean;
  speedBoost: boolean;
  adminUnlocked: boolean;
  superDamage: boolean;
  megaMagnet: boolean;
  infiniteFury: boolean;
  infiniteShield: boolean;
  skillsAllUnlocked: boolean;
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

export interface PhaseMetaEntry {
  title: string;
  subtitle: string;
  metersLabel: string;
  meters: number;
  goal: number;
  objectiveMode: PhaseObjectiveMode;
  objectiveLabel: string;
  bossName: string;
  accentHex: string;
}

export const PHASE_META: Record<GamePhase, PhaseMetaEntry> = {
  1: { title: 'Floresta Noturna', subtitle: 'Cace presas e evolua na floresta 3D', metersLabel: '1m–100m', meters: 1, goal: 100, objectiveMode: 'survival', objectiveLabel: 'evolução', bossName: 'Caçador Alfa', accentHex: '#34d399' },
  2: { title: 'Base Militar', subtitle: 'Armas pesadas contra o Corvo #67 e Exu Bolinha', metersLabel: '100m', meters: 100, goal: 35, objectiveMode: 'kills_boss', objectiveLabel: 'inimigos armados', bossName: 'Exu Bolinha', accentHex: '#facc15' },
  3: { title: 'Metrópole Godzilla', subtitle: 'Demula arranha-céus e esmague tanques', metersLabel: '500m', meters: 500, goal: 14, objectiveMode: 'demolish', objectiveLabel: 'prédios demolidos', bossName: 'Corvo Metropolitano', accentHex: '#c084fc' },
  4: { title: 'Ilha Cayo Perico', subtitle: 'Abata helicópteros, aviões e guardas da ilha + Barão', metersLabel: '1000m', meters: 1000, goal: 18, objectiveMode: 'hunt_fleet', objectiveLabel: 'frota e guardas', bossName: 'Barão da Ilha', accentHex: '#38bdf8' },
  5: { title: 'Vulcão Abissal', subtitle: 'Duelo Titânico imediato na cratera contra o Titã de Magma', metersLabel: '2500m', meters: 2500, goal: 1, objectiveMode: 'boss_rush', objectiveLabel: 'chefão derrotado', bossName: 'Titã de Magma', accentHex: '#f97316' },
  6: { title: 'Base Orbital', subtitle: 'Resista ao cerco de ondas orbitais e mechas espaciais', metersLabel: '5000m', meters: 5000, goal: 22, objectiveMode: 'survival_waves', objectiveLabel: 'ondas espaciais', bossName: 'Imperador Sombrio', accentHex: '#818cf8' },
  7: { title: 'Cidadela Submarina', subtitle: 'Devore ou abata o enxame abissal nas ruínas de Atlântida', metersLabel: '8000m', meters: 8000, goal: 28, objectiveMode: 'devour_swarm', objectiveLabel: 'enxame abissal', bossName: 'Leviatã Abissal', accentHex: '#2dd4bf' },
  8: { title: 'Deserto Cibernético', subtitle: 'Intercepte tanques e caças cibernéticos nas dunas neon', metersLabel: '12000m', meters: 12000, goal: 20, objectiveMode: 'hunt_fleet', objectiveLabel: 'frota cibernética', bossName: 'Esfinge Quântica', accentHex: '#fbbf24' },
  9: { title: 'Glaciar Ártico', subtitle: 'Confronto direto contra o Colosso Glacial na tempestade', metersLabel: '18000m', meters: 18000, goal: 1, objectiveMode: 'boss_rush', objectiveLabel: 'colosso derrotado', bossName: 'Colosso Glacial', accentHex: '#67e8f9' },
  10: { title: 'Metrópole Neon Tóquio', subtitle: 'Modo Kaiju: derrube 15 torres holográficas gigantes', metersLabel: '25000m', meters: 25000, goal: 15, objectiveMode: 'demolish', objectiveLabel: 'torres neon', bossName: 'Mecha Kaiju Zero', accentHex: '#f472b6' },
  11: { title: 'Pântano Tóxico', subtitle: 'Frenesi devorador contra hordas de mutantes radioativos', metersLabel: '35000m', meters: 35000, goal: 30, objectiveMode: 'devour_swarm', objectiveLabel: 'mutantes eliminados', bossName: 'Mutante Alfa', accentHex: '#a3e635' },
  12: { title: 'Cânion de Cristal', subtitle: 'Duelo contra o Golem de Quartzo entre monólitos prismáticos', metersLabel: '48000m', meters: 48000, goal: 1, objectiveMode: 'boss_rush', objectiveLabel: 'golem derrotado', bossName: 'Golem de Quartzo', accentHex: '#e879f9' },
  13: { title: 'Estação Lunar', subtitle: 'Sobreviva às ondas de ataque e drones em baixa gravidade', metersLabel: '65000m', meters: 65000, goal: 24, objectiveMode: 'survival_waves', objectiveLabel: 'defesa lunar', bossName: 'Sentinela Lunar', accentHex: '#cbd5e1' },
  14: { title: 'Colônia em Marte', subtitle: 'Destrua a frota de invasão vermelha nos domos de Marte', metersLabel: '85000m', meters: 85000, goal: 22, objectiveMode: 'hunt_fleet', objectiveLabel: 'frota marciana', bossName: 'Arquiteto Marciano', accentHex: '#fb7185' },
  15: { title: 'Cinturão de Asteroides', subtitle: 'Esmague o enxame minerador em gravidade zero', metersLabel: '110000m', meters: 110000, goal: 32, objectiveMode: 'devour_swarm', objectiveLabel: 'enxame espacial', bossName: 'Destruidor Sideral', accentHex: '#94a3b8' },
  16: { title: 'Núcleo de Nêutrons', subtitle: 'Cerco intenso de ondas de plasma ao redor dos pulsares', metersLabel: '140000m', meters: 140000, goal: 26, objectiveMode: 'survival_waves', objectiveLabel: 'ondas pulsar', bossName: 'Avatar Pulsar', accentHex: '#38bdf8' },
  17: { title: 'Vórtice Dimensional', subtitle: 'Batalha de chefe contra o Guardião do Portal', metersLabel: '180000m', meters: 180000, goal: 1, objectiveMode: 'boss_rush', objectiveLabel: 'guardião derrotado', bossName: 'Guardião do Portal', accentHex: '#a78bfa' },
  18: { title: 'Forja das Estrelas', subtitle: 'Destrua 16 reatores solares dos Anéis de Dyson', metersLabel: '230000m', meters: 230000, goal: 16, objectiveMode: 'demolish', objectiveLabel: 'reatores solares', bossName: 'Titã Solar', accentHex: '#fde047' },
  19: { title: 'Fortaleza do Caos', subtitle: 'Sobreviva à legião suprema do abismo antes do trono final', metersLabel: '300000m', meters: 300000, goal: 28, objectiveMode: 'survival_waves', objectiveLabel: 'legião do caos', bossName: 'Exu Supremo Omega', accentHex: '#ef4444' },
  20: { title: 'Trono da Eternidade', subtitle: 'Confronto Final Supremo contra o Imperador Eterno #67', metersLabel: '500000m', meters: 500000, goal: 1, objectiveMode: 'boss_rush', objectiveLabel: 'imperador final', bossName: 'Imperador Eterno #67', accentHex: '#fef08a' },
};

export const STAGES = [
  { min: 1.0, max: 3.0, name: 'Fase 1: Faminto da Floresta' },
  { min: 3.0, max: 8.0, name: 'Fase 2: Predador do Luar' },
  { min: 8.0, max: 20.0, name: 'Fase 3: Aberração da Névoa' },
  { min: 20.0, max: 45.0, name: 'Fase 4: Terror da Madrugada' },
  { min: 45.0, max: 100.0, name: 'Fase 5: Colosso Silvestre' },
];

export const WEAPONS: WeaponDef[] = [
  {
    id: 'micro_smg',
    name: 'MICRO-SMG',
    cooldown: 0.068,
    speed: 98,
    damage: 17,
    count: 1,
    spread: 0.085,
    color: '#38bdf8',
  },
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
    id: 'minigun',
    name: 'MINIGUN ROTATIVA',
    cooldown: 0.055,
    speed: 104,
    damage: 19,
    count: 2,
    spread: 0.11,
    color: '#fbbf24',
  },
  {
    id: 'plasma',
    name: 'CANHÃO DE PLASMA',
    cooldown: 0.34,
    speed: 112,
    damage: 88,
    count: 1,
    spread: 0.015,
    color: '#22d3ee',
    pierce: true,
  },
  {
    id: 'rocket',
    name: 'BAZUCA',
    cooldown: 0.92,
    speed: 62,
    damage: 130,
    count: 1,
    spread: 0.015,
    color: '#ef4444',
    explosive: true,
  },
  {
    id: 'admin_minigun',
    name: 'MINIGUN ADMIN',
    cooldown: 0.022,
    speed: 142,
    damage: 34,
    count: 5,
    spread: 0.14,
    color: '#f43f5e',
    pierce: true,
    adminOnly: true,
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

export const SKIN_CATALOG: SkinDef[] = [
  {
    id: 'papa_pau',
    name: 'Papa-Pau Clássico',
    category: 'papa',
    desc: 'A forma original da floresta noturna com olhos verde-limão.',
    primaryCss: '#8e9093',
    secondaryCss: '#18181b',
    accentCss: '#a3e635',
    eyeCss: '#bef264',
  },
  {
    id: 'papa_crimson',
    name: 'Papa-Pau Carmesim',
    category: 'papa',
    desc: 'Paleta sangue-escarlate e olhos em brasa infernal.',
    primaryCss: '#991b1b',
    secondaryCss: '#270909',
    accentCss: '#ef4444',
    eyeCss: '#fca5a5',
  },
  {
    id: 'papa_gold',
    name: 'Papa-Pau Dourado',
    category: 'papa',
    desc: 'Paleta ouro maciço imperial com brilho solar intenso.',
    primaryCss: '#eab308',
    secondaryCss: '#713f12',
    accentCss: '#fde047',
    eyeCss: '#fef08a',
  },
  {
    id: 'papa_cyber',
    name: 'Papa-Pau Cibernético',
    category: 'papa',
    desc: 'Armadura grafite e circuitos neon azul-ciano futuristas.',
    primaryCss: '#334155',
    secondaryCss: '#0f172a',
    accentCss: '#22d3ee',
    eyeCss: '#38bdf8',
  },
  {
    id: 'papa_toxic',
    name: 'Papa-Pau Radioativo',
    category: 'papa',
    desc: 'Pele mutante verde-neon com aura roxa abissal.',
    primaryCss: '#65a30d',
    secondaryCss: '#3b0764',
    accentCss: '#a3e635',
    eyeCss: '#d9f99d',
  },
  {
    id: 'el_rubio',
    name: 'El Rubio',
    category: 'chefes',
    desc: 'Barão de Cayo Perico: cabelo loiro, óculos dourados e camisa tropical.',
    primaryCss: '#e8be96',
    secondaryCss: '#f8fafc',
    accentCss: '#facc15',
    eyeCss: '#fde047',
  },
  {
    id: 'suit_black',
    name: 'Homem de Terno Preto',
    category: 'terno',
    desc: 'Agente elegante de terno preto, camisa branca, gravata rubra e óculos escuros.',
    primaryCss: '#d4a373',
    secondaryCss: '#09090b',
    accentCss: '#dc2626',
    eyeCss: '#18181b',
  },
  {
    id: 'suit_white',
    name: 'Homem de Terno Branco',
    category: 'terno',
    desc: 'Terno branco impecável com gravata dourada e óculos escuros.',
    primaryCss: '#d4a373',
    secondaryCss: '#f8fafc',
    accentCss: '#f59e0b',
    eyeCss: '#18181b',
  },
  {
    id: 'exu_bolinha',
    name: 'Exu Bolinha',
    category: 'terno',
    desc: 'Terno preto com chapéu fedora de faixa vermelha, gravata rubra e olhos de ouro.',
    primaryCss: '#4a2c18',
    secondaryCss: '#0c0c0e',
    accentCss: '#dc2626',
    eyeCss: '#facc15',
  },
  {
    id: 'exu_caveira',
    name: 'Exu Caveira',
    category: 'terno',
    desc: 'Crânio de osso branco, capa e cartola sombria com olhos rubros incandescentes.',
    primaryCss: '#e5e7eb',
    secondaryCss: '#111827',
    accentCss: '#9333ea',
    eyeCss: '#ef4444',
  },
  {
    id: 'ze_pilintra',
    name: 'Zé Pilintra',
    category: 'terno',
    desc: 'Terno branco da malandragem, chapéu panamá com fita vermelha e gravata carmesim.',
    primaryCss: '#5c3a21',
    secondaryCss: '#f8fafc',
    accentCss: '#e11d48',
    eyeCss: '#fef08a',
  },
  {
    id: 'corvo_67',
    name: 'Corvo dos Lakers #67',
    category: 'chefes',
    desc: 'Plumagem roxa e dourada com bico amarelo lendário do Corvo #67.',
    primaryCss: '#581c87',
    secondaryCss: '#eab308',
    accentCss: '#facc15',
    eyeCss: '#fef08a',
  },
];
