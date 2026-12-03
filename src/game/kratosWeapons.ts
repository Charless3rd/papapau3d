export type KratosWeaponId =
  | 'leviathan_axe'
  | 'blades_of_chaos'
  | 'draupnir_spear'
  | 'blade_of_olympus';

export type GowUpgradeItemId =
  | 'gow_frozen_flame'
  | 'gow_chaos_flame'
  | 'gow_gale_flame'
  | 'gow_olympus_essence';

export interface KratosWeaponDef {
  id: KratosWeaponId;
  name: string;
  shortLabel: string;
  desc: string;
  maxLevel: number;
  upgradeItemId: GowUpgradeItemId;
  upgradeItemName: string;
  /** Number of upgrade items required to advance from level `L` (1-indexed) to `L + 1` */
  upgradeCosts: number[];
  cooldown: number;
  baseDamage: number;
  damagePerLevel: number;
  meleeRange: number;
  projectileSpeed: number;
  projectileRadius: number;
  projectileLife: number;
  projectileCount: number;
  spread: number;
  explosive?: boolean;
  pierce?: boolean;
  color: string;
  glowColor: string;
  tierNames: string[];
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
    shortLabel: 'Leviatã',
    desc: 'Machado gélido dos anões Huldra. Golpes de gelo pesado e arremessos congelantes.',
    maxLevel: 4,
    upgradeItemId: 'gow_frozen_flame',
    upgradeItemName: 'Chama Congelada',
    upgradeCosts: [1, 2, 3],
    cooldown: 0.36,
    baseDamage: 118,
    damagePerLevel: 48,
    meleeRange: 8.5,
    projectileSpeed: 108,
    projectileRadius: 0.85,
    projectileLife: 1.15,
    projectileCount: 1,
    spread: 0.012,
    explosive: true,
    pierce: false,
    color: '#38bdf8',
    glowColor: '#bae6fd',
    tierNames: [
      'Nível I · Ferro Forjado',
      'Nível II · Runas de Prata',
      'Nível III · Haste Escarlate & Bronze',
      'Nível IV · Leviatã Dourado Supremo',
    ],
  },
  blades_of_chaos: {
    id: 'blades_of_chaos',
    name: 'Lâminas do Caos',
    shortLabel: 'Caos',
    desc: 'Lâminas duplas acorrentadas em fogo primordial. Cortes amplos e chicotes flamejantes.',
    maxLevel: 5,
    upgradeItemId: 'gow_chaos_flame',
    upgradeItemName: 'Chama do Caos',
    upgradeCosts: [1, 1, 2, 3],
    cooldown: 0.22,
    baseDamage: 72,
    damagePerLevel: 26,
    meleeRange: 10.5,
    projectileSpeed: 118,
    projectileRadius: 0.68,
    projectileLife: 0.62,
    projectileCount: 2,
    spread: 0.14,
    explosive: true,
    pierce: false,
    color: '#f97316',
    glowColor: '#fde047',
    tierNames: [
      'Nível I · Aço Escuro Espartano',
      'Nível II · Veio Ígneo Desperto',
      'Nível III · Guarda Dourada',
      'Nível IV · Serpentes do Caos',
      'Nível V · Dragões Primordiais',
    ],
  },
  draupnir_spear: {
    id: 'draupnir_spear',
    name: 'Lança Draupnir',
    shortLabel: 'Draupnir',
    desc: 'Lança forjada do Anel Draupnir. Dispara rajadas rápidas de lanças de vento explosivas.',
    maxLevel: 4,
    upgradeItemId: 'gow_gale_flame',
    upgradeItemName: 'Chama do Vendaval',
    upgradeCosts: [1, 2, 3],
    cooldown: 0.17,
    baseDamage: 66,
    damagePerLevel: 30,
    meleeRange: 9.2,
    projectileSpeed: 156,
    projectileRadius: 0.56,
    projectileLife: 1.45,
    projectileCount: 1,
    spread: 0.015,
    explosive: true,
    pierce: true,
    color: '#eab308',
    glowColor: '#fef08a',
    tierNames: [
      'Nível I · Bronze Segmentado',
      'Nível II · Prata dos Ventos',
      'Nível III · Estandarte Espartano',
      'Nível IV · Draupnir Ouro Radiante',
    ],
  },
  blade_of_olympus: {
    id: 'blade_of_olympus',
    name: 'Lâmina do Olimpo',
    shortLabel: 'Olimpo',
    desc: 'Espada colossal forjada por Zeus nos céus. Libera ondas cósmicas de energia divina.',
    maxLevel: 4,
    upgradeItemId: 'gow_olympus_essence',
    upgradeItemName: 'Essência do Olimpo',
    upgradeCosts: [1, 2, 3],
    cooldown: 0.44,
    baseDamage: 165,
    damagePerLevel: 72,
    meleeRange: 11.5,
    projectileSpeed: 142,
    projectileRadius: 1.05,
    projectileLife: 1.35,
    projectileCount: 1,
    spread: 0.006,
    explosive: true,
    pierce: true,
    color: '#22d3ee',
    glowColor: '#e0f2fe',
    tierNames: [
      'Nível I · Bronze do Olimpo',
      'Nível II · Prata Celestial',
      'Nível III · Guarda Alada Dourada',
      'Nível IV · Deus da Guerra Supremo',
    ],
  },
};

export type KratosLevelsMap = Record<KratosWeaponId, number>;

export function createDefaultKratosLevels(): KratosLevelsMap {
  return {
    leviathan_axe: 1,
    blades_of_chaos: 1,
    draupnir_spear: 1,
    blade_of_olympus: 1,
  };
}

export function getKratosWeaponDamage(id: KratosWeaponId, level: number): number {
  const def = KRATOS_WEAPONS[id];
  const lv = Math.max(1, Math.min(def.maxLevel, Math.floor(level || 1)));
  return Math.round(def.baseDamage + (lv - 1) * def.damagePerLevel);
}

export function getKratosUpgradeCost(id: KratosWeaponId, currentLevel: number): number | null {
  const def = KRATOS_WEAPONS[id];
  if (currentLevel >= def.maxLevel) return null;
  const idx = Math.max(0, Math.min(def.upgradeCosts.length - 1, currentLevel - 1));
  return def.upgradeCosts[idx] ?? 1;
}

export function computeKratosWeaponStats(id: KratosWeaponId, level: number) {
  const def = KRATOS_WEAPONS[id];
  const lv = Math.max(1, Math.min(def.maxLevel, Math.floor(level || 1)));
  const totalDmg = getKratosWeaponDamage(id, lv) * def.projectileCount + (def.explosive ? 38 : 0);
  const clamp = (v: number) => Math.max(12, Math.min(100, Math.round(v)));
  const damage = clamp(Math.pow(totalDmg / 360, 0.72) * 100);
  const rof = 1 / Math.max(0.08, def.cooldown * (1 - (lv - 1) * 0.06));
  const fireRate = clamp((rof / 7.5) * 100);
  const accuracy = clamp((1 - def.spread / 0.32) * 100);
  const range = clamp(((def.projectileSpeed * def.projectileLife + def.meleeRange * 4) / 260) * 100);
  return { damage, fireRate, accuracy, range };
}
