export type WeaponCategory =
  | 'pistols'
  | 'smgs'
  | 'shotguns'
  | 'assault_rifles'
  | 'lmgs'
  | 'snipers'
  | 'heavy'
  | 'throwables';

export type ThrowableKind =
  | 'sticky'
  | 'frag'
  | 'smoke'
  | 'mine'
  | 'molotov'
  | 'emp'
  | 'cluster';

export interface WeaponCategoryMeta {
  id: WeaponCategory;
  label: string;
  shortLabel: string;
  accent: string;
}

export const WEAPON_CATEGORIES: WeaponCategoryMeta[] = [
  { id: 'pistols', label: 'Pistolas', shortLabel: 'Pistolas', accent: '#38bdf8' },
  { id: 'smgs', label: 'Submetralhadoras', shortLabel: 'SMGs', accent: '#facc15' },
  { id: 'shotguns', label: 'Escopetas', shortLabel: 'Escopetas', accent: '#fb923c' },
  { id: 'assault_rifles', label: 'Rifles de Assalto', shortLabel: 'Rifles', accent: '#34d399' },
  { id: 'lmgs', label: 'Metralhadoras Leves', shortLabel: 'M. Leves', accent: '#f472b6' },
  { id: 'snipers', label: 'Rifles de Precisão', shortLabel: 'Precisão', accent: '#a7f3d0' },
  { id: 'heavy', label: 'Armas Pesadas', shortLabel: 'Pesadas', accent: '#f43f5e' },
  { id: 'throwables', label: 'Arremessáveis', shortLabel: 'Arremess.', accent: '#fb923c' },
];

export type WeaponId =
  // Pistolas (16)
  | 'pistola_mk2'
  | 'pistola_combate'
  | 'pistola_50'
  | 'pistola_ap'
  | 'pistola_sns_mk2'
  | 'pistola_pesada'
  | 'pistola_vintage'
  | 'pistola_sinalizadora'
  | 'pistola_choque'
  | 'pistola_automatica'
  | 'revolver_pesado_mk2'
  | 'revolver_dupla_acao'
  | 'revolver_marinha'
  | 'pistola_perico'
  | 'pistola_precisao'
  | 'up_n_atomizer'
  | 'pistola_plasma'
  // Submetralhadoras (8)
  | 'micro_smg'
  | 'smg_mk2'
  | 'smg_assalto'
  | 'pdw_combate'
  | 'mini_smg'
  | 'sufocante'
  | 'smg_tatica'
  | 'smg_vetora'
  // Escopetas (10)
  | 'escopeta_cano_serrado'
  | 'escopeta_pump_mk2'
  | 'escopeta_assalto'
  | 'escopeta_bullpup'
  | 'escopeta_pesada'
  | 'escopeta_cano_duplo'
  | 'escopeta_tambor'
  | 'escopeta_combate'
  | 'mosquete'
  | 'escopeta_termica'
  // Rifles de assalto (11)
  | 'rifle_assalto_mk2'
  | 'carabina_mk2'
  | 'rifle_avancado'
  | 'rifle_bullpup_mk2'
  | 'carabina_especial_mk2'
  | 'rifle_compacto'
  | 'rifle_militar'
  | 'rifle_pesado'
  | 'rifle_servico'
  | 'rifle_batalha'
  | 'carabina_el_strickler'
  // Metralhadoras leves (3)
  | 'metralhadora'
  | 'metralhadora_combate_mk2'
  | 'arauto_infernal'
  // Rifles de precisão (5)
  | 'rifle_precisao'
  | 'rifle_precisao_pesado_mk2'
  | 'rifle_elite_mk2'
  | 'fuzil_precisao'
  | 'rifle_magnetico'
  // Armas pesadas (10 + Admin Minigun)
  | 'lanca_foguetes'
  | 'lanca_granadas'
  | 'lanca_granadas_compacto'
  | 'lanca_misseis_teleguiado'
  | 'minigun'
  | 'arauto_da_viuva'
  | 'canhao_eletrico'
  | 'lanca_fogos_artificio'
  | 'lanca_pem_compacto'
  | 'lanca_chamas'
  // Arremessáveis (7)
  | 'bomba_adesiva'
  | 'granada_fragmentacao'
  | 'granada_fumaca'
  | 'mina_proximidade'
  | 'coquetel_molotov'
  | 'granada_pem'
  | 'granada_cacho'
  | 'admin_minigun';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  category: WeaponCategory;
  cooldown: number;
  speed: number;
  damage: number;
  count: number;
  spread: number;
  color: string;
  explosive?: boolean;
  pierce?: boolean;
  homing?: boolean;
  emp?: boolean;
  knockback?: number;
  firework?: boolean;
  spinBarrels?: boolean;
  life?: number;
  radius?: number;
  adminOnly?: boolean;
  hitscan?: boolean;
  ballisticGravity?: number;
  airBurstDist?: number;
  throwableKind?: ThrowableKind;
  explosiveRadius?: number;
  burnDuration?: number;
  smokeDuration?: number;
  flamePool?: boolean;
}

export const WEAPONS: WeaponDef[] = [
  // === PISTOLAS (16) ===
  {
    id: 'pistola_mk2',
    name: 'Pistola Mk II',
    category: 'pistols',
    cooldown: 0.2,
    speed: 108,
    damage: 34,
    count: 1,
    spread: 0.03,
    color: '#38bdf8',
    radius: 0.42,
  },
  {
    id: 'pistola_combate',
    name: 'Pistola de combate',
    category: 'pistols',
    cooldown: 0.18,
    speed: 112,
    damage: 36,
    count: 1,
    spread: 0.025,
    color: '#60a5fa',
    radius: 0.42,
  },
  {
    id: 'pistola_50',
    name: 'Pistola .50',
    category: 'pistols',
    cooldown: 0.29,
    speed: 116,
    damage: 62,
    count: 1,
    spread: 0.022,
    color: '#e2e8f0',
    radius: 0.48,
  },
  {
    id: 'pistola_ap',
    name: 'Pistola AP',
    category: 'pistols',
    cooldown: 0.075,
    speed: 102,
    damage: 19,
    count: 1,
    spread: 0.075,
    color: '#facc15',
    radius: 0.4,
  },
  {
    id: 'pistola_sns_mk2',
    name: 'Pistola SNS Mk II',
    category: 'pistols',
    cooldown: 0.21,
    speed: 100,
    damage: 31,
    count: 1,
    spread: 0.04,
    color: '#94a3b8',
    radius: 0.4,
  },
  {
    id: 'pistola_pesada',
    name: 'Pistola pesada',
    category: 'pistols',
    cooldown: 0.26,
    speed: 114,
    damage: 54,
    count: 1,
    spread: 0.025,
    color: '#cbd5e1',
    radius: 0.46,
  },
  {
    id: 'pistola_vintage',
    name: 'Pistola vintage',
    category: 'pistols',
    cooldown: 0.22,
    speed: 105,
    damage: 38,
    count: 1,
    spread: 0.032,
    color: '#fbbf24',
    radius: 0.42,
  },
  {
    id: 'pistola_sinalizadora',
    name: 'Pistola sinalizadora',
    category: 'pistols',
    cooldown: 0.65,
    speed: 68,
    damage: 88,
    count: 1,
    spread: 0.035,
    color: '#f97316',
    explosive: true,
    ballisticGravity: 26,
    radius: 0.66,
    life: 1.55,
  },
  {
    id: 'pistola_choque',
    name: 'Pistola de choque',
    category: 'pistols',
    cooldown: 0.45,
    speed: 118,
    damage: 58,
    count: 1,
    spread: 0.015,
    color: '#22d3ee',
    emp: true,
    radius: 0.52,
    life: 1.0,
  },
  {
    id: 'pistola_automatica',
    name: 'Pistola automática',
    category: 'pistols',
    cooldown: 0.068,
    speed: 104,
    damage: 18,
    count: 1,
    spread: 0.08,
    color: '#fb923c',
    radius: 0.4,
  },
  {
    id: 'revolver_pesado_mk2',
    name: 'Revólver pesado Mk II',
    category: 'pistols',
    cooldown: 0.42,
    speed: 130,
    damage: 96,
    count: 1,
    spread: 0.014,
    color: '#fde047',
    pierce: true,
    radius: 0.5,
  },
  {
    id: 'revolver_dupla_acao',
    name: 'Revólver de dupla ação',
    category: 'pistols',
    cooldown: 0.3,
    speed: 120,
    damage: 68,
    count: 1,
    spread: 0.02,
    color: '#f59e0b',
    radius: 0.46,
  },
  {
    id: 'revolver_marinha',
    name: 'Revólver da Marinha',
    category: 'pistols',
    cooldown: 0.36,
    speed: 124,
    damage: 82,
    count: 1,
    spread: 0.018,
    color: '#d97706',
    radius: 0.48,
  },
  {
    id: 'pistola_perico',
    name: 'Pistola Perico',
    category: 'pistols',
    cooldown: 0.58,
    speed: 138,
    damage: 135,
    count: 1,
    spread: 0.01,
    color: '#facc15',
    pierce: true,
    radius: 0.56,
  },
  {
    id: 'pistola_precisao',
    name: 'Pistola de precisão',
    category: 'pistols',
    cooldown: 0.48,
    speed: 152,
    damage: 112,
    count: 1,
    spread: 0.008,
    color: '#a7f3d0',
    pierce: true,
    radius: 0.46,
    life: 1.75,
  },
  {
    id: 'up_n_atomizer',
    name: 'Up-n-Atomizer',
    category: 'pistols',
    cooldown: 0.72,
    speed: 88,
    damage: 115,
    count: 1,
    spread: 0.012,
    color: '#06b6d4',
    explosive: true,
    emp: true,
    knockback: 42,
    radius: 0.82,
    life: 1.35,
  },
  {
    id: 'pistola_plasma',
    name: 'Pistola de Plasma',
    category: 'pistols',
    cooldown: 0.24,
    speed: 144,
    damage: 74,
    count: 1,
    spread: 0.012,
    color: '#38bdf8',
    pierce: true,
    radius: 0.52,
    life: 1.45,
  },

  // === SUBMETRALHADORAS (8) ===
  {
    id: 'micro_smg',
    name: 'Micro SMG',
    category: 'smgs',
    cooldown: 0.068,
    speed: 100,
    damage: 18,
    count: 1,
    spread: 0.085,
    color: '#38bdf8',
    radius: 0.4,
  },
  {
    id: 'smg_mk2',
    name: 'SMG Mk II',
    category: 'smgs',
    cooldown: 0.078,
    speed: 108,
    damage: 24,
    count: 1,
    spread: 0.055,
    color: '#facc15',
    radius: 0.42,
  },
  {
    id: 'smg_assalto',
    name: 'SMG de assalto',
    category: 'smgs',
    cooldown: 0.072,
    speed: 110,
    damage: 23,
    count: 1,
    spread: 0.05,
    color: '#fbbf24',
    radius: 0.42,
  },
  {
    id: 'pdw_combate',
    name: 'PDW de combate',
    category: 'smgs',
    cooldown: 0.082,
    speed: 112,
    damage: 25,
    count: 1,
    spread: 0.045,
    color: '#34d399',
    radius: 0.42,
  },
  {
    id: 'mini_smg',
    name: 'Mini SMG',
    category: 'smgs',
    cooldown: 0.055,
    speed: 104,
    damage: 16,
    count: 1,
    spread: 0.095,
    color: '#f472b6',
    radius: 0.38,
  },
  {
    id: 'sufocante',
    name: 'Sufocante',
    category: 'smgs',
    cooldown: 0.085,
    speed: 116,
    damage: 26,
    count: 1,
    spread: 0.04,
    color: '#10b981',
    radius: 0.42,
  },
  {
    id: 'smg_tatica',
    name: 'Submetralhadora tática',
    category: 'smgs',
    cooldown: 0.064,
    speed: 114,
    damage: 22,
    count: 1,
    spread: 0.06,
    color: '#22d3ee',
    radius: 0.42,
  },
  {
    id: 'smg_vetora',
    name: 'SMG Vetora Tática',
    category: 'smgs',
    cooldown: 0.048,
    speed: 126,
    damage: 21,
    count: 1,
    spread: 0.032,
    color: '#67e8f9',
    radius: 0.41,
  },

  // === ESCOPETAS (10) ===
  {
    id: 'escopeta_cano_serrado',
    name: 'Escopeta de cano serrado',
    category: 'shotguns',
    cooldown: 0.5,
    speed: 78,
    damage: 25,
    count: 6,
    spread: 0.32,
    color: '#fb923c',
    radius: 0.45,
    life: 0.85,
  },
  {
    id: 'escopeta_pump_mk2',
    name: 'Escopeta pump Mk II',
    category: 'shotguns',
    cooldown: 0.56,
    speed: 86,
    damage: 28,
    count: 6,
    spread: 0.24,
    color: '#f59e0b',
    radius: 0.46,
    life: 1.05,
  },
  {
    id: 'escopeta_assalto',
    name: 'Escopeta de assalto',
    category: 'shotguns',
    cooldown: 0.28,
    speed: 84,
    damage: 21,
    count: 5,
    spread: 0.28,
    color: '#facc15',
    radius: 0.44,
    life: 0.95,
  },
  {
    id: 'escopeta_bullpup',
    name: 'Escopeta bullpup',
    category: 'shotguns',
    cooldown: 0.46,
    speed: 84,
    damage: 24,
    count: 6,
    spread: 0.26,
    color: '#fbbf24',
    radius: 0.45,
    life: 1.0,
  },
  {
    id: 'escopeta_pesada',
    name: 'Escopeta pesada',
    category: 'shotguns',
    cooldown: 0.34,
    speed: 110,
    damage: 88,
    count: 2,
    spread: 0.08,
    color: '#f97316',
    pierce: true,
    radius: 0.56,
    life: 1.2,
  },
  {
    id: 'escopeta_cano_duplo',
    name: 'Escopeta de cano duplo',
    category: 'shotguns',
    cooldown: 0.64,
    speed: 80,
    damage: 26,
    count: 8,
    spread: 0.34,
    color: '#ea580c',
    radius: 0.48,
    life: 0.85,
  },
  {
    id: 'escopeta_tambor',
    name: 'Escopeta de tambor',
    category: 'shotguns',
    cooldown: 0.24,
    speed: 82,
    damage: 19,
    count: 5,
    spread: 0.3,
    color: '#fde047',
    radius: 0.44,
    life: 0.95,
  },
  {
    id: 'escopeta_combate',
    name: 'Escopeta de combate',
    category: 'shotguns',
    cooldown: 0.36,
    speed: 88,
    damage: 24,
    count: 6,
    spread: 0.22,
    color: '#34d399',
    radius: 0.46,
    life: 1.05,
  },
  {
    id: 'mosquete',
    name: 'Mosquete',
    category: 'shotguns',
    cooldown: 0.82,
    speed: 146,
    damage: 162,
    count: 1,
    spread: 0.008,
    color: '#fef08a',
    pierce: true,
    radius: 0.62,
    life: 1.55,
  },
  {
    id: 'escopeta_termica',
    name: 'Escopeta Térmica',
    category: 'shotguns',
    cooldown: 0.44,
    speed: 96,
    damage: 32,
    count: 6,
    spread: 0.22,
    color: '#fb7185',
    knockback: 18,
    radius: 0.48,
    life: 1.0,
  },

  // === RIFLES DE ASSALTO (11) ===
  {
    id: 'rifle_assalto_mk2',
    name: 'Rifle de assalto Mk II',
    category: 'assault_rifles',
    cooldown: 0.11,
    speed: 122,
    damage: 34,
    count: 1,
    spread: 0.04,
    color: '#34d399',
    radius: 0.44,
  },
  {
    id: 'carabina_mk2',
    name: 'Carabina Mk II',
    category: 'assault_rifles',
    cooldown: 0.1,
    speed: 126,
    damage: 33,
    count: 1,
    spread: 0.032,
    color: '#60a5fa',
    radius: 0.44,
  },
  {
    id: 'rifle_avancado',
    name: 'Rifle avançado',
    category: 'assault_rifles',
    cooldown: 0.095,
    speed: 124,
    damage: 32,
    count: 1,
    spread: 0.036,
    color: '#a3e635',
    radius: 0.44,
  },
  {
    id: 'rifle_bullpup_mk2',
    name: 'Rifle bullpup Mk II',
    category: 'assault_rifles',
    cooldown: 0.088,
    speed: 126,
    damage: 31,
    count: 1,
    spread: 0.038,
    color: '#2dd4bf',
    radius: 0.43,
  },
  {
    id: 'carabina_especial_mk2',
    name: 'Carabina especial Mk II',
    category: 'assault_rifles',
    cooldown: 0.096,
    speed: 130,
    damage: 36,
    count: 1,
    spread: 0.028,
    color: '#38bdf8',
    radius: 0.45,
  },
  {
    id: 'rifle_compacto',
    name: 'Rifle compacto',
    category: 'assault_rifles',
    cooldown: 0.105,
    speed: 116,
    damage: 31,
    count: 1,
    spread: 0.05,
    color: '#fbbf24',
    radius: 0.43,
  },
  {
    id: 'rifle_militar',
    name: 'Rifle militar',
    category: 'assault_rifles',
    cooldown: 0.115,
    speed: 128,
    damage: 38,
    count: 1,
    spread: 0.03,
    color: '#4ade80',
    radius: 0.45,
  },
  {
    id: 'rifle_pesado',
    name: 'Rifle pesado',
    category: 'assault_rifles',
    cooldown: 0.135,
    speed: 130,
    damage: 44,
    count: 1,
    spread: 0.034,
    color: '#f59e0b',
    radius: 0.48,
  },
  {
    id: 'rifle_servico',
    name: 'Rifle de serviço',
    category: 'assault_rifles',
    cooldown: 0.102,
    speed: 128,
    damage: 36,
    count: 1,
    spread: 0.03,
    color: '#93c5fd',
    radius: 0.44,
  },
  {
    id: 'rifle_batalha',
    name: 'Rifle de batalha',
    category: 'assault_rifles',
    cooldown: 0.14,
    speed: 132,
    damage: 46,
    count: 1,
    spread: 0.028,
    color: '#84cc16',
    radius: 0.48,
  },
  {
    id: 'carabina_el_strickler',
    name: 'Carabina El Strickler',
    category: 'assault_rifles',
    cooldown: 0.09,
    speed: 145,
    damage: 42,
    count: 1,
    spread: 0.018,
    color: '#22d3ee',
    pierce: true,
    radius: 0.48,
  },

  // === METRALHADORAS LEVES (3) ===
  {
    id: 'metralhadora',
    name: 'Metralhadora',
    category: 'lmgs',
    cooldown: 0.088,
    speed: 112,
    damage: 28,
    count: 1,
    spread: 0.065,
    color: '#facc15',
    radius: 0.46,
  },
  {
    id: 'metralhadora_combate_mk2',
    name: 'Metralhadora de combate Mk II',
    category: 'lmgs',
    cooldown: 0.078,
    speed: 118,
    damage: 32,
    count: 1,
    spread: 0.055,
    color: '#fb923c',
    radius: 0.48,
  },
  {
    id: 'arauto_infernal',
    name: 'Arauto Infernal',
    category: 'lmgs',
    cooldown: 0.072,
    speed: 136,
    damage: 36,
    count: 1,
    spread: 0.04,
    color: '#f472b6',
    pierce: true,
    radius: 0.52,
  },

  // === RIFLES DE PRECISÃO (4) ===
  {
    id: 'rifle_precisao',
    name: 'Rifle de precisão',
    category: 'snipers',
    cooldown: 0.72,
    speed: 168,
    damage: 148,
    count: 1,
    spread: 0.004,
    color: '#a7f3d0',
    pierce: true,
    radius: 0.52,
    life: 1.9,
  },
  {
    id: 'rifle_precisao_pesado_mk2',
    name: 'Rifle de precisão pesado Mk II',
    category: 'snipers',
    cooldown: 0.92,
    speed: 185,
    damage: 192,
    count: 1,
    spread: 0.002,
    color: '#facc15',
    pierce: true,
    explosive: true,
    radius: 0.65,
    life: 2.0,
  },
  {
    id: 'rifle_elite_mk2',
    name: 'Rifle de elite Mk II',
    category: 'snipers',
    cooldown: 0.42,
    speed: 166,
    damage: 118,
    count: 1,
    spread: 0.005,
    color: '#34d399',
    pierce: true,
    radius: 0.5,
    life: 1.85,
  },
  {
    id: 'fuzil_precisao',
    name: 'Fuzil de precisão',
    category: 'snipers',
    cooldown: 0.66,
    speed: 174,
    damage: 158,
    count: 1,
    spread: 0.003,
    color: '#67e8f9',
    pierce: true,
    radius: 0.54,
    life: 1.95,
  },
  {
    id: 'rifle_magnetico',
    name: 'Rifle Gauss Magnético',
    category: 'snipers',
    cooldown: 0.82,
    speed: 220,
    damage: 218,
    count: 1,
    spread: 0.001,
    color: '#38bdf8',
    pierce: true,
    emp: true,
    radius: 0.58,
    life: 2.1,
  },

  // === ARMAS PESADAS (10 + MINIGUN ADMIN) ===
  {
    id: 'lanca_foguetes',
    name: 'Lança-foguetes',
    category: 'heavy',
    cooldown: 0.92,
    speed: 64,
    damage: 142,
    count: 1,
    spread: 0.015,
    color: '#ef4444',
    explosive: true,
    radius: 0.92,
    life: 1.6,
  },
  {
    id: 'lanca_granadas',
    name: 'Lança-granadas',
    category: 'heavy',
    cooldown: 0.52,
    speed: 70,
    damage: 102,
    count: 1,
    spread: 0.05,
    color: '#84cc16',
    explosive: true,
    ballisticGravity: 42,
    radius: 0.85,
    life: 2.1,
  },
  {
    id: 'lanca_granadas_compacto',
    name: 'Lança-granadas compacto',
    category: 'heavy',
    cooldown: 0.44,
    speed: 62,
    damage: 90,
    count: 1,
    spread: 0.06,
    color: '#a3e635',
    explosive: true,
    ballisticGravity: 44,
    radius: 0.78,
    life: 1.95,
  },
  {
    id: 'lanca_misseis_teleguiado',
    name: 'Lança-mísseis teleguiado',
    category: 'heavy',
    cooldown: 0.88,
    speed: 74,
    damage: 148,
    count: 1,
    spread: 0.02,
    color: '#fb923c',
    explosive: true,
    homing: true,
    radius: 0.9,
    life: 1.85,
  },
  {
    id: 'minigun',
    name: 'Minigun',
    category: 'heavy',
    cooldown: 0.052,
    speed: 110,
    damage: 20,
    count: 2,
    spread: 0.1,
    color: '#fbbf24',
    spinBarrels: true,
    radius: 0.48,
  },
  {
    id: 'arauto_da_viuva',
    name: 'Arauto da Viúva',
    category: 'heavy',
    cooldown: 0.056,
    speed: 128,
    damage: 24,
    count: 2,
    spread: 0.075,
    color: '#22d3ee',
    pierce: true,
    spinBarrels: true,
    radius: 0.5,
  },
  {
    id: 'canhao_eletrico',
    name: 'Canhão elétrico',
    category: 'heavy',
    cooldown: 0.95,
    speed: 180,
    damage: 195,
    count: 1,
    spread: 0.003,
    color: '#c084fc',
    pierce: true,
    explosive: true,
    emp: true,
    radius: 0.86,
    life: 1.8,
  },
  {
    id: 'lanca_fogos_artificio',
    name: 'Lança-fogos de artifício',
    category: 'heavy',
    cooldown: 0.76,
    speed: 62,
    damage: 122,
    count: 2,
    spread: 0.12,
    color: '#f472b6',
    explosive: true,
    firework: true,
    airBurstDist: 24,
    radius: 0.82,
    life: 0.9,
  },
  {
    id: 'lanca_pem_compacto',
    name: 'Lança-PEM compacto',
    category: 'heavy',
    cooldown: 0.68,
    speed: 78,
    damage: 98,
    count: 1,
    spread: 0.03,
    color: '#38bdf8',
    explosive: true,
    emp: true,
    radius: 0.88,
    life: 1.35,
  },
  {
    id: 'lanca_chamas',
    name: 'Lança-Chamas Pesado',
    category: 'heavy',
    cooldown: 0.075,
    speed: 52,
    damage: 28,
    count: 2,
    spread: 0.16,
    color: '#f97316',
    flamePool: true,
    burnDuration: 3.5,
    radius: 0.72,
    life: 0.52,
  },

  // === ARREMESSÁVEIS (7) ===
  {
    id: 'bomba_adesiva',
    name: 'Bomba Adesiva C4',
    category: 'throwables',
    throwableKind: 'sticky',
    cooldown: 0.36,
    speed: 48,
    damage: 245,
    count: 1,
    spread: 0.015,
    color: '#f43f5e',
    explosive: true,
    explosiveRadius: 12.5,
    ballisticGravity: 32,
    radius: 0.65,
    life: 999,
  },
  {
    id: 'granada_fragmentacao',
    name: 'Granada Fragmentada',
    category: 'throwables',
    throwableKind: 'frag',
    cooldown: 0.52,
    speed: 50,
    damage: 195,
    count: 1,
    spread: 0.02,
    color: '#84cc16',
    explosive: true,
    explosiveRadius: 11.5,
    ballisticGravity: 34,
    radius: 0.62,
    life: 1.45,
  },
  {
    id: 'granada_fumaca',
    name: 'Granada de Fumaça',
    category: 'throwables',
    throwableKind: 'smoke',
    cooldown: 0.65,
    speed: 48,
    damage: 12,
    count: 1,
    spread: 0.02,
    color: '#94a3b8',
    explosiveRadius: 13.5,
    smokeDuration: 9.5,
    ballisticGravity: 34,
    radius: 0.62,
    life: 1.3,
  },
  {
    id: 'mina_proximidade',
    name: 'Mina de Proximidade',
    category: 'throwables',
    throwableKind: 'mine',
    cooldown: 0.55,
    speed: 34,
    damage: 230,
    count: 1,
    spread: 0.015,
    color: '#f59e0b',
    explosive: true,
    explosiveRadius: 10.5,
    ballisticGravity: 38,
    radius: 0.72,
    life: 45,
  },
  {
    id: 'coquetel_molotov',
    name: 'Coquetel Molotov',
    category: 'throwables',
    throwableKind: 'molotov',
    cooldown: 0.58,
    speed: 46,
    damage: 96,
    count: 1,
    spread: 0.025,
    color: '#fb923c',
    flamePool: true,
    burnDuration: 7.5,
    explosiveRadius: 10,
    ballisticGravity: 34,
    radius: 0.62,
    life: 2.2,
  },
  {
    id: 'granada_pem',
    name: 'Granada PEM Tática',
    category: 'throwables',
    throwableKind: 'emp',
    cooldown: 0.6,
    speed: 49,
    damage: 145,
    count: 1,
    spread: 0.02,
    color: '#38bdf8',
    explosive: true,
    emp: true,
    explosiveRadius: 14.5,
    ballisticGravity: 34,
    radius: 0.62,
    life: 1.35,
  },
  {
    id: 'granada_cacho',
    name: 'Granada de Cacho',
    category: 'throwables',
    throwableKind: 'cluster',
    cooldown: 0.72,
    speed: 46,
    damage: 148,
    count: 1,
    spread: 0.02,
    color: '#facc15',
    explosive: true,
    explosiveRadius: 9.5,
    ballisticGravity: 34,
    radius: 0.65,
    life: 1.35,
  },
  {
    id: 'admin_minigun',
    name: 'Minigun Admin',
    category: 'heavy',
    cooldown: 0.022,
    speed: 148,
    damage: 36,
    count: 5,
    spread: 0.13,
    color: '#f43f5e',
    pierce: true,
    spinBarrels: true,
    adminOnly: true,
    radius: 0.56,
  },
];

export const REGULAR_WEAPON_MAX_INDEX = WEAPONS.filter((w) => !w.adminOnly).length - 1;
export const ADMIN_WEAPON_INDEX = WEAPONS.findIndex((w) => w.adminOnly === true);
export const HEAVY_FALLBACK_WEAPON_INDEX = Math.max(
  0,
  WEAPONS.findIndex((w) => w.id === 'minigun'),
);

const PROJECTILE_LAUNCHER_IDS = new Set<WeaponId>([
  'pistola_sinalizadora',
  'pistola_choque',
  'up_n_atomizer',
  'lanca_foguetes',
  'lanca_granadas',
  'lanca_granadas_compacto',
  'lanca_misseis_teleguiado',
  'lanca_fogos_artificio',
  'lanca_pem_compacto',
  'lanca_chamas',
  'bomba_adesiva',
  'granada_fragmentacao',
  'granada_fumaca',
  'mina_proximidade',
  'coquetel_molotov',
  'granada_pem',
  'granada_cacho',
]);

export function isHitscanFirearm(w: WeaponDef): boolean {
  if (typeof w.hitscan === 'boolean') return w.hitscan;
  return !PROJECTILE_LAUNCHER_IDS.has(w.id);
}
