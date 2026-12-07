import type { SkinDef } from './skinTypes';

export type KratosWeaponId =
  | 'leviathan_axe'
  | 'blades_of_chaos'
  | 'draupnir_spear'
  | 'blade_of_olympus';

export type KratosUpgradeItemId =
  | 'chama_congelada'
  | 'chama_caos'
  | 'vento_draupnir'
  | 'essencia_olimpo';

export interface KratosWeaponDef {
  id: KratosWeaponId;
  name: string;
  shortName: string;
  subtitle: string;
  upgradeItemId: KratosUpgradeItemId;
  upgradeItemName: string;
  maxLevel: number;
  levelNames: string[];
  levelCosts: number[]; // Cost to upgrade FROM index i (Nv. i+1) TO Nv. i+2
  colorHex: number;
  colorCss: string;
  glowCss: string;
  baseDamage: number;
  damagePerLevel: number;
  cooldown: number;
  meleeReach: number;
  meleeArcCos: number;
  throwable: boolean;
  projectileSpeed: number;
  projectileRadius: number;
  life: number;
  explosiveRadius: number;
  pellets: number;
  spread: number;
  pierce: boolean;
  gravity: number;
  desc: string;
}

export const KRATOS_WEAPON_ORDER: KratosWeaponId[] = [
  'leviathan_axe',
  'blades_of_chaos',
  'draupnir_spear',
  'blade_of_olympus',
];

export const KRATOS_WEAPONS: Record<KratosWeaponId, KratosWeaponDef> = {
  leviathan_axe: {
    id: 'leviathan_axe',
    name: 'Machado Leviatã',
    shortName: 'Leviatã',
    subtitle: 'Corpo a Corpo Glacial (Shift: Arremesso)',
    upgradeItemId: 'chama_congelada',
    upgradeItemName: 'Chama Congelada',
    maxLevel: 4,
    levelNames: [
      'Machado de Ferro Rúnico',
      'Machado Nórdico Forjado',
      'Machado dos Anões Huldra',
      'Machado Leviatã Divino',
    ],
    levelCosts: [1, 2, 3],
    colorHex: 0x38bdf8,
    colorCss: '#38bdf8',
    glowCss: '#bae6fd',
    baseDamage: 72,
    damagePerLevel: 34,
    cooldown: 0.44,
    meleeReach: 13.5,
    meleeArcCos: 0.25,
    throwable: true,
    projectileSpeed: 98,
    projectileRadius: 0.65,
    life: 1.55,
    explosiveRadius: 8.5,
    pellets: 1,
    spread: 0,
    pierce: false,
    gravity: 6,
    desc: 'Golpe pesado corpo a corpo com o Machado Leviatã e impacto rúnico congelante. (Shift: Arremessar Machado)',
  },
  blades_of_chaos: {
    id: 'blades_of_chaos',
    name: 'Lâminas do Caos',
    shortName: 'Lâminas Caos',
    subtitle: 'Corpo a Corpo em Arco Duplo (Shift: Investida)',
    upgradeItemId: 'chama_caos',
    upgradeItemName: 'Chama do Caos',
    maxLevel: 5,
    levelNames: [
      'Lâminas Brutas do Tártaro',
      'Lâminas das Brasas Antigas',
      'Lâminas da Fúria Espartana',
      'Lâminas Dracônicas de Prometeu',
      'Lâminas do Caos Primordial',
    ],
    levelCosts: [1, 2, 2, 3],
    colorHex: 0xff5a1f,
    colorCss: '#ff5a1f',
    glowCss: '#fde047',
    baseDamage: 48,
    damagePerLevel: 24,
    cooldown: 0.24,
    meleeReach: 15.5,
    meleeArcCos: -0.05,
    throwable: false,
    projectileSpeed: 108,
    projectileRadius: 0.54,
    life: 1.05,
    explosiveRadius: 7.2,
    pellets: 2,
    spread: 0.085,
    pierce: false,
    gravity: 0,
    desc: 'Cortes duplos corpo a corpo em arco largo com fogo espartano e correntes. (Shift: Investida Flamejante)',
  },
  draupnir_spear: {
    id: 'draupnir_spear',
    name: 'Lança Draupnir',
    shortName: 'Draupnir',
    subtitle: 'Estocadas Sônicas (Shift: Arremesso)',
    upgradeItemId: 'vento_draupnir',
    upgradeItemName: 'Vento de Draupnir',
    maxLevel: 4,
    levelNames: [
      'Lança de Bronze de Midgard',
      'Lança Prateada dos Ventos',
      'Lança de Esparta Reforjada',
      'Lança Draupnir Dourada',
    ],
    levelCosts: [1, 2, 3],
    colorHex: 0xfbbf24,
    colorCss: '#fbbf24',
    glowCss: '#fef08a',
    baseDamage: 52,
    damagePerLevel: 26,
    cooldown: 0.20,
    meleeReach: 15.0,
    meleeArcCos: 0.58,
    throwable: true,
    projectileSpeed: 175,
    projectileRadius: 0.36,
    life: 1.3,
    explosiveRadius: 6.0,
    pellets: 1,
    spread: 0.012,
    pierce: true,
    gravity: 3,
    desc: 'Estocadas rápidas corpo a corpo que perfuram inimigos com vento sônico. (Shift: Arremessar Lança)',
  },
  blade_of_olympus: {
    id: 'blade_of_olympus',
    name: 'Lâmina do Olimpo',
    shortName: 'Olimpo',
    subtitle: 'Cortes Divinos Corpo a Corpo (Shift: Impacto)',
    upgradeItemId: 'essencia_olimpo',
    upgradeItemName: 'Essência do Olimpo',
    maxLevel: 4,
    levelNames: [
      'Lâmina do Olimpo Desperta',
      'Lâmina do Olimpo Temperada',
      'Lâmina do Olimpo Radiante',
      'Lâmina do Olimpo Suprema',
    ],
    levelCosts: [1, 2, 3],
    colorHex: 0x60a5fa,
    colorCss: '#60a5fa',
    glowCss: '#e0f2fe',
    baseDamage: 96,
    damagePerLevel: 48,
    cooldown: 0.46,
    meleeReach: 19.5,
    meleeArcCos: -0.15,
    throwable: false,
    projectileSpeed: 122,
    projectileRadius: 0.9,
    life: 1.45,
    explosiveRadius: 13.5,
    pellets: 1,
    spread: 0,
    pierce: true,
    gravity: 0,
    desc: 'Cortes colossais corpo a corpo com onda de choque divina do Olimpo. (Shift: Impacto Divino)',
  },
};

export function createDefaultKratosLevels(): Record<KratosWeaponId, number> {
  return {
    leviathan_axe: 1,
    blades_of_chaos: 1,
    draupnir_spear: 1,
    blade_of_olympus: 1,
  };
}

export function getKratosWeaponStats(id: KratosWeaponId, level: number) {
  const def = KRATOS_WEAPONS[id];
  const clamped = Math.max(1, Math.min(def.maxLevel, Math.floor(level || 1)));
  const bonus = clamped - 1;
  return {
    def,
    level: clamped,
    levelName: def.levelNames[clamped - 1] ?? def.name,
    damage: Math.round(def.baseDamage + def.damagePerLevel * bonus),
    cooldown: Math.max(0.11, def.cooldown * (1 - bonus * 0.08)),
    meleeReach: def.meleeReach + bonus * 1.4,
    explosiveRadius: def.explosiveRadius + bonus * 1.4,
    projectileSpeed: def.projectileSpeed + bonus * 12,
    nextCost: clamped < def.maxLevel ? def.levelCosts[clamped - 1] ?? 1 : null,
  };
}

export const OWNER_KRATOS_SKINS: SkinDef[] = [
  {
    id: 'kratos_grego',
    name: 'Kratos Jovem (Grego)',
    category: 'chefes',
    archetype: 'king',
    desc: 'Exclusivo Owner: O Fantasma de Esparta clássico com Velocino de Ouro, tatuagem rubra, saiote espartano e arsenal divino de God of War.',
    primaryCss: '#dcd8d2',
    secondaryCss: '#8f1b18',
    accentCss: '#d4a63f',
    eyeCss: '#f59e0b',
    shirtCss: '#3b1512',
    hairCss: '#181412',
    humanFace: true,
    hatStyle: 'none',
    eyewear: 'none',
    backAccessory: 'none',
    headgearExtra: 'none',
    pattern: 'solid',
    facialHair: 'goatee',
    hairStyle: 'none',
    bodyVariant: 'gladiator',
    surfaceStyle: 'organic',
    materialFinish: 'matte',
    uniqueProp: 'none',
    ownerOnly: true,
  },
  {
    id: 'kratos_nordico',
    name: 'Kratos Velho (Nórdico)',
    category: 'chefes',
    archetype: 'king',
    desc: 'Exclusivo Owner: O Deus da Guerra em Midgard com barba nórdica espessa, armadura de couro com pele, ombreira rúnica e arsenal evoluível de Ragnarök.',
    primaryCss: '#d6d2cc',
    secondaryCss: '#5c341f',
    accentCss: '#b68942',
    eyeCss: '#38bdf8',
    shirtCss: '#3a2519',
    hairCss: '#231c18',
    humanFace: true,
    hatStyle: 'none',
    eyewear: 'none',
    backAccessory: 'none',
    headgearExtra: 'none',
    pattern: 'solid',
    facialHair: 'full_beard',
    hairStyle: 'none',
    bodyVariant: 'gladiator',
    surfaceStyle: 'organic',
    materialFinish: 'matte',
    uniqueProp: 'none',
    ownerOnly: true,
  },
];

export const OWNER_KRATOS_SKIN_IDS = new Set<string>(OWNER_KRATOS_SKINS.map((s) => s.id));

export function isKratosSkin(skinId: string | undefined | null): boolean {
  return Boolean(skinId && OWNER_KRATOS_SKIN_IDS.has(skinId));
}

export type KratosRunicSlot = 'r1' | 'r2' | 'r3' | 'r4';
export type KratosRunicCategory = 'light' | 'heavy';
export type KratosRunicArchetype =
  | 'wave'
  | 'slam'
  | 'spin'
  | 'beam'
  | 'barrage'
  | 'dash'
  | 'vortex'
  | 'siphon'
  | 'throw'
  | 'rain';

export interface KratosRunicOption {
  id: string;
  weaponId: KratosWeaponId;
  category: KratosRunicCategory;
  name: string;
  shortName: string;
  desc: string;
  cd: number;
  damageMult: number;
  stunDuration: number;
  knockbackMult: number;
  colorHex: number;
  colorCss: string;
  archetype: KratosRunicArchetype;
}

export interface KratosRunicMeta {
  slot: KratosRunicSlot;
  id?: string;
  category?: KratosRunicCategory;
  name: string;
  shortName: string;
  desc: string;
  cd: number;
  damageMult?: number;
  stunDuration?: number;
  knockbackMult?: number;
  colorHex: number;
  colorCss: string;
  archetype?: KratosRunicArchetype;
}

export type KratosEquippedRunicsMap = Record<KratosWeaponId, { light: string; heavy: string }>;

const KRATOS_RUNICS_STORAGE_KEY = 'papapau3d_kratos_runics_v1';

export const KRATOS_RUNIC_POOL: Record<KratosWeaponId, KratosRunicOption[]> = {
  leviathan_axe: [
    // 5 Ataques Rúnicos Leves — Machado Leviatã (God of War 2018 & Ragnarök)
    {
      id: 'skadi_edge',
      weaponId: 'leviathan_axe',
      category: 'light',
      name: 'Gume de Skadi',
      shortName: 'Gume Skadi',
      desc: 'Arremessa o Machado Leviatã ricocheteando em múltiplos inimigos à frente com dano glacial.',
      cd: 7.0,
      damageMult: 2.05,
      stunDuration: 2.0,
      knockbackMult: 1.25,
      colorHex: 0x38bdf8,
      colorCss: '#38bdf8',
      archetype: 'throw',
    },
    {
      id: 'njord_tempest',
      weaponId: 'leviathan_axe',
      category: 'light',
      name: 'Tempestade de Njörd',
      shortName: 'Temp. Njörd',
      desc: 'Giro frenético 360° com o Machado Leviatã formando um redemoinho de gelo cortante.',
      cd: 7.5,
      damageMult: 2.25,
      stunDuration: 2.4,
      knockbackMult: 1.45,
      colorHex: 0x0ea5e9,
      colorCss: '#38bdf8',
      archetype: 'spin',
    },
    {
      id: 'hel_touch',
      weaponId: 'leviathan_axe',
      category: 'light',
      name: 'Toque de Hel',
      shortName: 'Toque Hel',
      desc: 'Pulso rápido de geada em curta distância que interrompe e atordoa inimigos instantaneamente.',
      cd: 5.5,
      damageMult: 1.85,
      stunDuration: 3.2,
      knockbackMult: 1.35,
      colorHex: 0x7dd3fc,
      colorCss: '#7dd3fc',
      archetype: 'wave',
    },
    {
      id: 'wrath_frost_ancient',
      weaponId: 'leviathan_axe',
      category: 'light',
      name: 'Ira do Ancestral de Gelo',
      shortName: 'Ira Ancestral',
      desc: 'Dispara um feixe contínuo de energia congelante pura em linha reta contra os alvos.',
      cd: 8.0,
      damageMult: 2.4,
      stunDuration: 2.3,
      knockbackMult: 1.15,
      colorHex: 0xbae6fd,
      colorCss: '#bae6fd',
      archetype: 'beam',
    },
    {
      id: 'winters_bite',
      weaponId: 'leviathan_axe',
      category: 'light',
      name: 'Presa Invernal',
      shortName: 'Presa Inv.',
      desc: 'Avanço direto e estocada glacial perfurante com explosão de gelo no impacto.',
      cd: 6.5,
      damageMult: 2.1,
      stunDuration: 2.2,
      knockbackMult: 1.5,
      colorHex: 0x22d3ee,
      colorCss: '#22d3ee',
      archetype: 'dash',
    },
    // 5 Ataques Rúnicos Pesados — Machado Leviatã
    {
      id: 'ivaldi_anvil',
      weaponId: 'leviathan_axe',
      category: 'heavy',
      name: 'Bigorna de Ivaldi',
      shortName: 'Bigorna Ivaldi',
      desc: 'Salto e golpe esmagador no chão gerando explosão criogênica devastadora em 360°.',
      cd: 11.0,
      damageMult: 3.05,
      stunDuration: 3.4,
      knockbackMult: 1.85,
      colorHex: 0x0284c7,
      colorCss: '#7dd3fc',
      archetype: 'slam',
    },
    {
      id: 'breath_of_thamur',
      weaponId: 'leviathan_axe',
      category: 'heavy',
      name: 'Sopro de Thamur',
      shortName: 'Sopro Thamur',
      desc: 'Invoca uma tempestade colossal de estilhaços de gelo que devasta toda a arena.',
      cd: 13.5,
      damageMult: 3.45,
      stunDuration: 3.6,
      knockbackMult: 1.9,
      colorHex: 0x67e8f9,
      colorCss: '#67e8f9',
      archetype: 'rain',
    },
    {
      id: 'mists_of_helheim',
      weaponId: 'leviathan_axe',
      category: 'heavy',
      name: 'Névoas de Helheim',
      shortName: 'Névoas Hel',
      desc: 'Crava o machado no solo criando um vórtice gélido contínuo de congelamento em área.',
      cd: 11.5,
      damageMult: 2.95,
      stunDuration: 3.8,
      knockbackMult: 1.2,
      colorHex: 0x06b6d4,
      colorCss: '#67e8f9',
      archetype: 'vortex',
    },
    {
      id: 'river_of_knives',
      weaponId: 'leviathan_axe',
      category: 'heavy',
      name: 'Rio de Facas',
      shortName: 'Rio de Facas',
      desc: 'Finca o machado enviando uma enxurrada linear de estacas de gelo cortantes à frente.',
      cd: 10.5,
      damageMult: 2.9,
      stunDuration: 2.9,
      knockbackMult: 1.75,
      colorHex: 0x38bdf8,
      colorCss: '#bae6fd',
      archetype: 'barrage',
    },
    {
      id: 'leviathan_roar',
      weaponId: 'leviathan_axe',
      category: 'heavy',
      name: 'Rugido do Leviatã',
      shortName: 'Rugido Lev.',
      desc: 'Arremesso carregado de força máxima que detona com onda de choque glacial e retorna.',
      cd: 11.5,
      damageMult: 3.15,
      stunDuration: 3.1,
      knockbackMult: 1.8,
      colorHex: 0x0ea5e9,
      colorCss: '#e0f2fe',
      archetype: 'throw',
    },
  ],

  blades_of_chaos: [
    // 5 Ataques Rúnicos Leves — Lâminas do Caos (God of War 2018 & Ragnarök)
    {
      id: 'cyclone_of_chaos',
      weaponId: 'blades_of_chaos',
      category: 'light',
      name: 'Ciclone do Caos',
      shortName: 'Ciclone Caos',
      desc: 'Gira as Lâminas do Caos em círculo 360° incendiando e repelindo todos os inimigos próximos.',
      cd: 7.0,
      damageMult: 2.15,
      stunDuration: 2.2,
      knockbackMult: 1.5,
      colorHex: 0xff5a1f,
      colorCss: '#fb923c',
      archetype: 'spin',
    },
    {
      id: 'flames_of_anguish',
      weaponId: 'blades_of_chaos',
      category: 'light',
      name: 'Chamas da Angústia',
      shortName: 'Chamas Ang.',
      desc: 'Provoca uma erupção ígnea rápida diretamente sob os inimigos à frente com queimadura.',
      cd: 6.5,
      damageMult: 2.1,
      stunDuration: 2.4,
      knockbackMult: 1.3,
      colorHex: 0xf97316,
      colorCss: '#fdba74',
      archetype: 'wave',
    },
    {
      id: 'hades_retribution',
      weaponId: 'blades_of_chaos',
      category: 'light',
      name: 'Retribuição de Hades',
      shortName: 'Retr. Hades',
      desc: 'Prende cargas explosivas do Tártaro nos inimigos próximos que detonam em sequência.',
      cd: 7.5,
      damageMult: 2.25,
      stunDuration: 2.5,
      knockbackMult: 1.4,
      colorHex: 0xef4444,
      colorCss: '#f87171',
      archetype: 'barrage',
    },
    {
      id: 'helios_flare',
      weaponId: 'blades_of_chaos',
      category: 'light',
      name: 'Sinalizador de Hélios',
      shortName: 'Sinal. Hélios',
      desc: 'Dispara um projétil solar de fogo concentrado que explode com impacto focalizado.',
      cd: 6.0,
      damageMult: 2.0,
      stunDuration: 2.1,
      knockbackMult: 1.35,
      colorHex: 0xfbbf24,
      colorCss: '#fde047',
      archetype: 'beam',
    },
    {
      id: 'rampage_of_furies',
      weaponId: 'blades_of_chaos',
      category: 'light',
      name: 'Fúria das Fúrias',
      shortName: 'Fúria Fúrias',
      desc: 'Avança desferindo uma sequência frenética de cortes flamejantes com corte cruzado final.',
      cd: 7.0,
      damageMult: 2.3,
      stunDuration: 2.3,
      knockbackMult: 1.55,
      colorHex: 0xfb7185,
      colorCss: '#fda4af',
      archetype: 'dash',
    },
    // 5 Ataques Rúnicos Pesados — Lâminas do Caos
    {
      id: 'prometheus_flame',
      weaponId: 'blades_of_chaos',
      category: 'heavy',
      name: 'Chama de Prometeu',
      shortName: 'Chama Prom.',
      desc: 'Finca as lâminas no solo evocando uma explosão circular massiva de fogo primordial.',
      cd: 11.0,
      damageMult: 3.1,
      stunDuration: 3.2,
      knockbackMult: 1.85,
      colorHex: 0xea580c,
      colorCss: '#fdba74',
      archetype: 'slam',
    },
    {
      id: 'tartarus_rage',
      weaponId: 'blades_of_chaos',
      category: 'heavy',
      name: 'Fúria do Tártaro',
      shortName: 'Fúria Tártaro',
      desc: 'Golpe duplo descendente carregado de magma que cria uma onda de choque infernal.',
      cd: 11.5,
      damageMult: 3.2,
      stunDuration: 3.3,
      knockbackMult: 1.9,
      colorHex: 0xdc2626,
      colorCss: '#fca5a5',
      archetype: 'slam',
    },
    {
      id: 'atlas_eruption',
      weaponId: 'blades_of_chaos',
      category: 'heavy',
      name: 'Erupção de Atlas',
      shortName: 'Erup. Atlas',
      desc: 'Golpeia o solo fazendo irromper pilares vulcânicos explosivos na arena à frente.',
      cd: 12.0,
      damageMult: 3.25,
      stunDuration: 3.1,
      knockbackMult: 1.75,
      colorHex: 0xf97316,
      colorCss: '#fed7aa',
      archetype: 'wave',
    },
    {
      id: 'nemean_crush',
      weaponId: 'blades_of_chaos',
      category: 'heavy',
      name: 'Esmagamento Nemeu',
      shortName: 'Esmag. Nemeu',
      desc: 'Soco brutal imbuído em fogo que quebra defesas e causa atordoamento extremo em área.',
      cd: 10.5,
      damageMult: 2.95,
      stunDuration: 4.0,
      knockbackMult: 2.1,
      colorHex: 0xf59e0b,
      colorCss: '#fde047',
      archetype: 'slam',
    },
    {
      id: 'meteoric_slam',
      weaponId: 'blades_of_chaos',
      category: 'heavy',
      name: 'Batida Meteórica',
      shortName: 'Batida Met.',
      desc: 'Evoca uma chuva de meteoros flamejantes do céu que bombardeiam todos os inimigos.',
      cd: 13.0,
      damageMult: 3.45,
      stunDuration: 3.4,
      knockbackMult: 1.85,
      colorHex: 0xff4500,
      colorCss: '#fb923c',
      archetype: 'rain',
    },
  ],

  draupnir_spear: [
    // 5 Ataques Rúnicos Leves — Lança Draupnir (God of War Ragnarök)
    {
      id: 'huldra_charge',
      weaponId: 'draupnir_spear',
      category: 'light',
      name: 'Carga de Huldra',
      shortName: 'Carga Huldra',
      desc: 'Investida veloz em linha reta perfurando o alvo e absorvendo energia elemental.',
      cd: 6.5,
      damageMult: 2.1,
      stunDuration: 2.1,
      knockbackMult: 1.45,
      colorHex: 0xfbbf24,
      colorCss: '#fbbf24',
      archetype: 'dash',
    },
    {
      id: 'thousand_soldiers',
      weaponId: 'draupnir_spear',
      category: 'light',
      name: 'Investida de Mil Soldados',
      shortName: 'Mil Soldados',
      desc: 'Rajada relâmpago de estocadas sônicas contínuas que perfuram múltiplos inimigos.',
      cd: 7.0,
      damageMult: 2.25,
      stunDuration: 2.2,
      knockbackMult: 1.3,
      colorHex: 0xfde047,
      colorCss: '#fde047',
      archetype: 'beam',
    },
    {
      id: 'mountain_splitter',
      weaponId: 'draupnir_spear',
      category: 'light',
      name: 'Divisor de Montanha',
      shortName: 'Div. Montanha',
      desc: 'Dispara ondas cortantes de vento sônico de longo alcance através da arena.',
      cd: 7.0,
      damageMult: 2.15,
      stunDuration: 2.0,
      knockbackMult: 1.5,
      colorHex: 0xf59e0b,
      colorCss: '#fcd34d',
      archetype: 'wave',
    },
    {
      id: 'whisper_of_world',
      weaponId: 'draupnir_spear',
      category: 'light',
      name: 'Sussurro do Mundo',
      shortName: 'Sussurro',
      desc: 'Cria um vórtice de vento que puxa inimigos próximos ao centro antes de arremessá-los.',
      cd: 7.5,
      damageMult: 2.05,
      stunDuration: 2.9,
      knockbackMult: 1.6,
      colorHex: 0xfef08a,
      colorCss: '#fef08a',
      archetype: 'vortex',
    },
    {
      id: 'gale_force',
      weaponId: 'draupnir_spear',
      category: 'light',
      name: 'Força do Vendaval',
      shortName: 'Vendaval',
      desc: 'Rajada concentrada de lanças e vento sônico em leque frontal com forte repulsão.',
      cd: 6.5,
      damageMult: 2.1,
      stunDuration: 2.3,
      knockbackMult: 1.75,
      colorHex: 0xfbbf24,
      colorCss: '#fde68a',
      archetype: 'barrage',
    },
    // 5 Ataques Rúnicos Pesados — Lança Draupnir
    {
      id: 'artillery_ancients',
      weaponId: 'draupnir_spear',
      category: 'heavy',
      name: 'Artilharia dos Antigos',
      shortName: 'Artilharia',
      desc: 'Arremessa a lança aos céus fazendo chover dezenas de cópias explosivas de Draupnir.',
      cd: 12.0,
      damageMult: 3.3,
      stunDuration: 3.2,
      knockbackMult: 1.8,
      colorHex: 0xf59e0b,
      colorCss: '#fde047',
      archetype: 'rain',
    },
    {
      id: 'honour_fallen',
      weaponId: 'draupnir_spear',
      category: 'heavy',
      name: 'Honra dos Caídos',
      shortName: 'Honra Caídos',
      desc: 'Salto heroico e golpe no solo que detona lanças douradas em explosão radial massiva.',
      cd: 11.0,
      damageMult: 3.1,
      stunDuration: 3.4,
      knockbackMult: 1.9,
      colorHex: 0xfbbf24,
      colorCss: '#fef08a',
      archetype: 'slam',
    },
    {
      id: 'vindsvalr_windstorm',
      weaponId: 'draupnir_spear',
      category: 'heavy',
      name: 'Tempestade de Vindsvalr',
      shortName: 'Vindsvalr',
      desc: 'Libera múltiplos ciclones sônicos que varrem e cortam todos os inimigos ao redor.',
      cd: 11.5,
      damageMult: 3.05,
      stunDuration: 3.5,
      knockbackMult: 1.75,
      colorHex: 0xfcd34d,
      colorCss: '#fef9c3',
      archetype: 'vortex',
    },
    {
      id: 'finger_of_ruin',
      weaponId: 'draupnir_spear',
      category: 'heavy',
      name: 'Dedo da Ruína',
      shortName: 'Dedo Ruína',
      desc: 'Gera um tornado titânico de Draupnir que esmaga e arremessa tudo à sua frente.',
      cd: 12.5,
      damageMult: 3.35,
      stunDuration: 3.6,
      knockbackMult: 2.15,
      colorHex: 0xd97706,
      colorCss: '#fbbf24',
      archetype: 'wave',
    },
    {
      id: 'violent_maelstrom',
      weaponId: 'draupnir_spear',
      category: 'heavy',
      name: 'Maelstrom Violento',
      shortName: 'Maelstrom',
      desc: 'Dispara um leque giratório de lanças douradas explosivas em todas as direções.',
      cd: 10.5,
      damageMult: 2.95,
      stunDuration: 3.0,
      knockbackMult: 1.85,
      colorHex: 0xfbbf24,
      colorCss: '#fde047',
      archetype: 'barrage',
    },
  ],

  blade_of_olympus: [
    // 5 Ataques Rúnicos Leves — Lâmina do Olimpo (God of War II, III & Valhalla)
    {
      id: 'divine_retribution',
      weaponId: 'blade_of_olympus',
      category: 'light',
      name: 'Retribuição Divina',
      shortName: 'Retribuição',
      desc: 'Desfere uma rajada cortante de energia azul divina do Olimpo contra os inimigos à frente.',
      cd: 7.0,
      damageMult: 2.2,
      stunDuration: 2.2,
      knockbackMult: 1.45,
      colorHex: 0x60a5fa,
      colorCss: '#60a5fa',
      archetype: 'wave',
    },
    {
      id: 'divine_fury',
      weaponId: 'blade_of_olympus',
      category: 'light',
      name: 'Fúria Divina',
      shortName: 'Fúria Divina',
      desc: 'Avança rapidamente cortando tudo no caminho com golpes celestiais da Lâmina do Olimpo.',
      cd: 7.0,
      damageMult: 2.25,
      stunDuration: 2.3,
      knockbackMult: 1.55,
      colorHex: 0x38bdf8,
      colorCss: '#7dd3fc',
      archetype: 'dash',
    },
    {
      id: 'olympus_fissure',
      weaponId: 'blade_of_olympus',
      category: 'light',
      name: 'Fenda do Olimpo',
      shortName: 'Fenda Olimpo',
      desc: 'Arco amplo em 360° de luz olímpica que parte e atordoa os oponentes próximos.',
      cd: 7.5,
      damageMult: 2.3,
      stunDuration: 2.6,
      knockbackMult: 1.5,
      colorHex: 0x93c5fd,
      colorCss: '#93c5fd',
      archetype: 'spin',
    },
    {
      id: 'zeus_bolt_sweep',
      weaponId: 'blade_of_olympus',
      category: 'light',
      name: 'Fúria de Zeus',
      shortName: 'Fúria Zeus',
      desc: 'Dispara raios divinos concentrados através da Lâmina do Olimpo perfurando alvos em linha.',
      cd: 6.8,
      damageMult: 2.15,
      stunDuration: 2.4,
      knockbackMult: 1.35,
      colorHex: 0xe0f2fe,
      colorCss: '#e0f2fe',
      archetype: 'beam',
    },
    {
      id: 'sovereign_thrust',
      weaponId: 'blade_of_olympus',
      category: 'light',
      name: 'Estocada de Atena',
      shortName: 'Estoc. Atena',
      desc: 'Estocada relâmpago carregada de poder divino com onda de choque elétrica frontal.',
      cd: 6.2,
      damageMult: 2.1,
      stunDuration: 2.5,
      knockbackMult: 1.6,
      colorHex: 0x3b82f6,
      colorCss: '#60a5fa',
      archetype: 'barrage',
    },
    // 5 Ataques Rúnicos Pesados — Lâmina do Olimpo
    {
      id: 'divine_reckoning',
      weaponId: 'blade_of_olympus',
      category: 'heavy',
      name: 'Acerto de Contas Divino',
      shortName: 'Acerto Divino',
      desc: 'Crava a Lâmina do Olimpo no chão gerando um vórtice colossal de raios e vento divino.',
      cd: 12.5,
      damageMult: 3.45,
      stunDuration: 3.6,
      knockbackMult: 1.95,
      colorHex: 0x3b82f6,
      colorCss: '#93c5fd',
      archetype: 'vortex',
    },
    {
      id: 'divine_sacrifice',
      weaponId: 'blade_of_olympus',
      category: 'heavy',
      name: 'Sacrifício Divino',
      shortName: 'Sacrifício',
      desc: 'Gera a Esfera de Poder Sagrado ao redor de Kratos causando dano massivo e drenando vida.',
      cd: 13.0,
      damageMult: 3.15,
      stunDuration: 3.3,
      knockbackMult: 1.7,
      colorHex: 0x60a5fa,
      colorCss: '#bae6fd',
      archetype: 'siphon',
    },
    {
      id: 'wrath_of_titans',
      weaponId: 'blade_of_olympus',
      category: 'heavy',
      name: 'Ira dos Titãs',
      shortName: 'Ira Titãs',
      desc: 'Golpe titânico descendente capaz de partir o chão em uma onda de choque esmagadora.',
      cd: 11.5,
      damageMult: 3.3,
      stunDuration: 3.8,
      knockbackMult: 2.15,
      colorHex: 0x2563eb,
      colorCss: '#60a5fa',
      archetype: 'slam',
    },
    {
      id: 'rage_of_olympus',
      weaponId: 'blade_of_olympus',
      category: 'heavy',
      name: 'Ascensão do Olimpo',
      shortName: 'Ascensão',
      desc: 'Explosão radial suprema de energia olímpica que oblitera inimigos e projéteis próximos.',
      cd: 12.0,
      damageMult: 3.35,
      stunDuration: 3.5,
      knockbackMult: 2.0,
      colorHex: 0x93c5fd,
      colorCss: '#e0f2fe',
      archetype: 'slam',
    },
    {
      id: 'olympus_storm',
      weaponId: 'blade_of_olympus',
      category: 'heavy',
      name: 'Tempestade do Olimpo',
      shortName: 'Temp. Olimpo',
      desc: 'Invoca múltiplos pilares de energia celestial caindo do céu sobre toda a área de combate.',
      cd: 13.5,
      damageMult: 3.55,
      stunDuration: 3.5,
      knockbackMult: 1.9,
      colorHex: 0x38bdf8,
      colorCss: '#bae6fd',
      archetype: 'rain',
    },
  ],
};

export function createDefaultKratosEquippedRunics(): KratosEquippedRunicsMap {
  return {
    leviathan_axe: { light: 'njord_tempest', heavy: 'ivaldi_anvil' },
    blades_of_chaos: { light: 'cyclone_of_chaos', heavy: 'prometheus_flame' },
    draupnir_spear: { light: 'thousand_soldiers', heavy: 'artillery_ancients' },
    blade_of_olympus: { light: 'divine_retribution', heavy: 'divine_reckoning' },
  };
}

export function sanitizeKratosEquippedRunics(raw: unknown): KratosEquippedRunicsMap {
  const defaults = createDefaultKratosEquippedRunics();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;
  for (const wId of KRATOS_WEAPON_ORDER) {
    const entry = obj[wId];
    if (!entry || typeof entry !== 'object') continue;
    const eObj = entry as Record<string, unknown>;
    const pool = KRATOS_RUNIC_POOL[wId];
    if (typeof eObj.light === 'string' && pool.some((r) => r.id === eObj.light && r.category === 'light')) {
      defaults[wId].light = eObj.light;
    }
    if (typeof eObj.heavy === 'string' && pool.some((r) => r.id === eObj.heavy && r.category === 'heavy')) {
      defaults[wId].heavy = eObj.heavy;
    }
  }
  return defaults;
}

export function loadKratosEquippedRunics(): KratosEquippedRunicsMap {
  try {
    const raw = localStorage.getItem(KRATOS_RUNICS_STORAGE_KEY);
    if (!raw) return createDefaultKratosEquippedRunics();
    return sanitizeKratosEquippedRunics(JSON.parse(raw));
  } catch {
    return createDefaultKratosEquippedRunics();
  }
}

export function saveKratosEquippedRunics(map: KratosEquippedRunicsMap): void {
  try {
    localStorage.setItem(KRATOS_RUNICS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getKratosWeaponRunicPool(
  weaponId: KratosWeaponId,
  category?: KratosRunicCategory,
): KratosRunicOption[] {
  const pool = KRATOS_RUNIC_POOL[weaponId] ?? [];
  return category ? pool.filter((r) => r.category === category) : pool;
}

export function getKratosRunicById(
  weaponId: KratosWeaponId,
  runicId: string,
): KratosRunicOption | null {
  return (KRATOS_RUNIC_POOL[weaponId] ?? []).find((r) => r.id === runicId) ?? null;
}

const SPARTAN_RAGE_META: KratosRunicMeta = {
  slot: 'r4',
  name: 'Fúria Espartana',
  shortName: 'Fúria',
  desc: 'Explosão espartana inicial + 6s de Fúria: +50% de dano, recargas menores e cura por acerto.',
  cd: 16.0,
  colorHex: 0xef4444,
  colorCss: '#f87171',
};

const WEAPON_TECHNIQUE_META: Record<KratosWeaponId, KratosRunicMeta> = {
  leviathan_axe: {
    slot: 'r3',
    name: 'Arremesso do Leviatã',
    shortName: 'Arremesso',
    desc: 'Arremessa o Machado Leviatã em alta velocidade com explosão gélida no impacto.',
    cd: 1.0,
    colorHex: 0xbae6fd,
    colorCss: '#bae6fd',
  },
  blades_of_chaos: {
    slot: 'r3',
    name: 'Investida das Correntes',
    shortName: 'Investida',
    desc: 'Avança cortando tudo em um raio completo com as chamas das Lâminas do Caos.',
    cd: 1.15,
    colorHex: 0xfde047,
    colorCss: '#fde047',
  },
  draupnir_spear: {
    slot: 'r3',
    name: 'Arremesso de Draupnir',
    shortName: 'Arremesso',
    desc: 'Arremessa a Lança Draupnir perfurando e explodindo no alvo.',
    cd: 0.9,
    colorHex: 0xfef08a,
    colorCss: '#fef08a',
  },
  blade_of_olympus: {
    slot: 'r3',
    name: 'Impacto do Olimpo',
    shortName: 'Impacto',
    desc: 'Salto e golpe de choque divino em 360° com a Lâmina do Olimpo.',
    cd: 1.25,
    colorHex: 0xe0f2fe,
    colorCss: '#e0f2fe',
  },
};

export function getKratosRunicDef(
  weaponId: KratosWeaponId,
  slot: KratosRunicSlot,
  equippedMap?: KratosEquippedRunicsMap,
): KratosRunicMeta {
  if (slot === 'r4') return SPARTAN_RAGE_META;
  if (slot === 'r3') return WEAPON_TECHNIQUE_META[weaponId];

  const defaults = createDefaultKratosEquippedRunics();
  const eq = equippedMap?.[weaponId] ?? defaults[weaponId];
  const category: KratosRunicCategory = slot === 'r1' ? 'light' : 'heavy';
  const targetId = category === 'light' ? eq.light : eq.heavy;
  const pool = getKratosWeaponRunicPool(weaponId, category);
  const found = pool.find((r) => r.id === targetId) ?? pool[0];
  return {
    slot,
    id: found.id,
    category: found.category,
    name: found.name,
    shortName: found.shortName,
    desc: found.desc,
    cd: found.cd,
    damageMult: found.damageMult,
    stunDuration: found.stunDuration,
    knockbackMult: found.knockbackMult,
    colorHex: found.colorHex,
    colorCss: found.colorCss,
    archetype: found.archetype,
  };
}

