import type {
  SkinBackAccessory,
  SkinBodyVariant,
  SkinDef,
  SkinEyewear,
  SkinFacialHair,
  SkinHairStyle,
  SkinHatStyle,
  SkinHeadgearExtra,
  SkinMaterialFinish,
  SkinPattern,
  SkinSurfaceStyle,
  SkinUniqueProp,
  SkinWingStyle,
} from './skinTypes';

export const CUSTOM_SKIN_ID = 'custom_player';
export const CUSTOM_SKIN_STORAGE_KEY = 'papapau3d_custom_skin_v1';

export interface CustomSkinConfig {
  primaryCss: string;
  secondaryCss: string;
  shirtCss: string;
  accentCss: string;
  eyeCss: string;
  hairCss: string;
  humanFace: boolean;
  bodyVariant: SkinBodyVariant;
  hairStyle: SkinHairStyle;
  facialHair: SkinFacialHair;
  hatStyle: SkinHatStyle;
  eyewear: SkinEyewear;
  backAccessory: SkinBackAccessory;
  wingStyle: SkinWingStyle;
  hasHalo: boolean;
  headgearExtra: SkinHeadgearExtra;
  surfaceStyle: SkinSurfaceStyle;
  materialFinish: SkinMaterialFinish;
  pattern: SkinPattern;
  uniqueProp: SkinUniqueProp;
  hasCane: boolean;
}

export const DEFAULT_CUSTOM_SKIN_CONFIG: CustomSkinConfig = {
  primaryCss: '#f8fafc',
  secondaryCss: '#f8fafc',
  shirtCss: '#f8fafc',
  accentCss: '#cbd5e1',
  eyeCss: '#1e293b',
  hairCss: '#18181b',
  humanFace: true,
  bodyVariant: 'clean',
  hairStyle: 'none',
  facialHair: 'none',
  hatStyle: 'none',
  eyewear: 'none',
  backAccessory: 'none',
  wingStyle: 'feathered',
  hasHalo: false,
  headgearExtra: 'none',
  surfaceStyle: 'organic',
  materialFinish: 'matte',
  pattern: 'solid',
  uniqueProp: 'none',
  hasCane: false,
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function sanitizeCssColor(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && HEX_COLOR_RE.test(raw.trim())) {
    return raw.trim().toLowerCase();
  }
  return fallback;
}

export const CUSTOM_BODY_VARIANT_LIST: SkinBodyVariant[] = [
  'clean',
  'papa',
  'suit',
  'tuxedo_open',
  'hoodie',
  'trench_coat',
  'leather_jacket',
  'street_jersey',
  'lab_coat',
  'pirate_coat',
  'ninja_gi',
  'samurai_yoroi',
  'gladiator',
  'royal_armor',
  'cyber_armor',
  'mecha_suit',
  'demon_armor',
  'titan_core',
  'kaiju',
  'beast_alpha',
  'general_pods',
  'hazmat_suit',
  'space_suit',
  'olympian_robe',
  'astral_robe',
  'pharaoh_regalia',
  'cosmic_emperor',
  'crow_lakers',
];

export const CUSTOM_HAIR_STYLE_LIST: SkinHairStyle[] = [
  'none',
  'swept',
  'spiky',
  'long_back',
  'afro',
  'mohawk',
  'pompadour',
  'dreads',
  'ponytail',
  'twin_tails',
  'bob_cut',
  'anime_wild',
  'bald_fade',
];

export const CUSTOM_FACIAL_HAIR_LIST: SkinFacialHair[] = [
  'none',
  'mustache',
  'goatee',
  'full_beard',
  'viking_beard',
  'stubble',
  'imperial_stache',
  'mutton_chops',
  'soul_patch',
];

export const CUSTOM_HAT_STYLE_LIST: SkinHatStyle[] = [
  'none',
  'fedora',
  'panama',
  'top_hat',
  'straw_hat',
  'cowboy_hat',
  'sombrero',
  'cap',
  'beanie',
  'bunny_beanie',
  'beret',
  'military_cap',
  'police_cap',
  'chef_hat',
  'graduate_cap',
  'wizard_hat',
  'pirate_tricorn',
  'viking_helm',
  'samurai_helm',
  'helmet_tactical',
  'cyber_helm',
  'astronaut_helm',
  'hood',
  'ushanka',
  'turban',
  'pharaoh_crown',
  'jester_cap',
];

export const CUSTOM_EYEWEAR_LIST: SkinEyewear[] = [
  'none',
  'shades',
  'gold_shades',
  'round_glasses',
  'star_shades',
  'neon_visor',
  'cyber_goggles',
  'vr_headset',
  'scouter',
  'monocle',
  'eyepatch',
  'oni_half_mask',
];

export const CUSTOM_BACK_ACCESSORY_LIST: SkinBackAccessory[] = [
  'none',
  'cape',
  'wings',
  'jetpack',
  'scarf',
  'spikes_back',
  'backpack',
  'katana_pack',
  'demon_tail',
  'dual_cannons',
  'banner_flags',
  'energy_halo_back',
  'guitar_back',
];

export const CUSTOM_WING_STYLE_LIST: SkinWingStyle[] = [
  'feathered',
  'bat',
  'mecha',
  'seraph',
  'dragon',
  'cyber_holo',
  'butterfly',
  'bone_wings',
];

export const CUSTOM_HEADGEAR_EXTRA_LIST: SkinHeadgearExtra[] = [
  'none',
  'crown',
  'flaming_crown',
  'horns',
  'devil_horns_long',
  'oni_horns',
  'laurel',
  'antenna',
  'cat_ears',
  'bunny_ears',
  'cyber_ears',
  'third_eye',
  'halo',
];

export const CUSTOM_SURFACE_STYLE_LIST: SkinSurfaceStyle[] = [
  'organic',
  'fur',
  'scales',
  'snake_skin',
  'pinstripe',
  'velvet',
  'denim_jeans',
  'woven_leather',
  'tartan_plaid',
  'floral_tropical',
  'floral_cherry',
  'tiger_stripes',
  'zebra_stripes',
  'leopard_spots',
  'polka_dots',
  'harlequin',
  'camo_woodland',
  'camo_desert',
  'camo_arctic',
  'carbon_circuit',
  'carbon_kevlar',
  'cyber_hex',
  'circuit_neon',
  'diamond_plate',
  'damascus_steel',
  'chrome_ripples',
  'gold_bars',
  'gold_filigree',
  'marble_gold',
  'brick_wall',
  'wood_bark',
  'mummy_wraps',
  'magma_cracks',
  'lava_ember',
  'glacier_ice',
  'crystal_facets',
  'obsidian_glass',
  'slime_gel',
  'bioluminescent',
  'cosmic_nebula',
  'galaxy_vortex',
  'rainbow_prism',
];

export const CUSTOM_MATERIAL_FINISH_LIST: SkinMaterialFinish[] = [
  'organic',
  'matte',
  'rubber',
  'velvet',
  'satin',
  'porcelain',
  'stone',
  'metallic',
  'anodized',
  'chrome',
  'clearcoat',
  'crystal',
  'holographic',
  'neon_glow',
];

export const CUSTOM_PATTERN_LIST: SkinPattern[] = [
  'solid',
  'striped',
  'neon_trim',
  'camo',
  'checkered',
  'lightning',
  'tribal',
  'starfield',
  'hazard',
  'royal_crest',
];

export const CUSTOM_UNIQUE_PROP_LIST: SkinUniqueProp[] = [
  'none',
  'energy_sword',
  'flame_sword',
  'katana_hand',
  'trident',
  'war_axe',
  'arcane_staff',
  'golden_mic',
  'angel_harp',
  'lightning_orb',
  'boxing_gloves',
  'mech_claw',
  'pirate_hook',
  'shield_aegis',
  'viking_shield',
  'katanas',
  'halo_blades',
  'shoulder_railguns',
  'tactical_radio',
  'floating_pet_drone',
  'seraph_rings',
  'steampunk_cogs',
  'scorpion_tail',
  'skull_flames',
  'pharaoh_nemes',
  'jackal_anubis',
  'medusa_snakes',
  'dragon_crest',
  'wendigo_antlers',
  'bull_horns',
  'shaman_feathers',
  'gasmask',
  'astronaut_dome',
  'plague_beak',
  'knight_visor',
  'oni_mask',
  'nvg_array',
  'dj_headphones',
  'wolf_snout',
  'clown_ruff',
  'cyclops_eye',
  'mummy_ribbons',
];

const VALID_BODY_VARIANTS = new Set<SkinBodyVariant>(CUSTOM_BODY_VARIANT_LIST);
const VALID_HAIR_STYLES = new Set<SkinHairStyle>(CUSTOM_HAIR_STYLE_LIST);
const VALID_FACIAL_HAIRS = new Set<SkinFacialHair>(CUSTOM_FACIAL_HAIR_LIST);
const VALID_HAT_STYLES = new Set<SkinHatStyle>(CUSTOM_HAT_STYLE_LIST);
const VALID_EYEWEAR = new Set<SkinEyewear>(CUSTOM_EYEWEAR_LIST);
const VALID_BACK = new Set<SkinBackAccessory>(CUSTOM_BACK_ACCESSORY_LIST);
const VALID_WINGS = new Set<SkinWingStyle>(CUSTOM_WING_STYLE_LIST);
const VALID_HEADGEAR_EXTRA = new Set<SkinHeadgearExtra>(CUSTOM_HEADGEAR_EXTRA_LIST);
const VALID_SURFACE = new Set<SkinSurfaceStyle>(CUSTOM_SURFACE_STYLE_LIST);
const VALID_FINISH = new Set<SkinMaterialFinish>(CUSTOM_MATERIAL_FINISH_LIST);
const VALID_PATTERN = new Set<SkinPattern>(CUSTOM_PATTERN_LIST);
const VALID_UNIQUE_PROP = new Set<SkinUniqueProp>(CUSTOM_UNIQUE_PROP_LIST);

export function sanitizeCustomSkinConfig(raw: unknown): CustomSkinConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_CUSTOM_SKIN_CONFIG;
  return {
    primaryCss: sanitizeCssColor(src.primaryCss, d.primaryCss),
    secondaryCss: sanitizeCssColor(src.secondaryCss, d.secondaryCss),
    shirtCss: sanitizeCssColor(src.shirtCss, d.shirtCss),
    accentCss: sanitizeCssColor(src.accentCss, d.accentCss),
    eyeCss: sanitizeCssColor(src.eyeCss, d.eyeCss),
    hairCss: sanitizeCssColor(src.hairCss, d.hairCss),
    humanFace: typeof src.humanFace === 'boolean' ? src.humanFace : d.humanFace,
    bodyVariant: VALID_BODY_VARIANTS.has(src.bodyVariant as SkinBodyVariant)
      ? (src.bodyVariant as SkinBodyVariant)
      : d.bodyVariant,
    hairStyle: VALID_HAIR_STYLES.has(src.hairStyle as SkinHairStyle)
      ? (src.hairStyle as SkinHairStyle)
      : d.hairStyle,
    facialHair: VALID_FACIAL_HAIRS.has(src.facialHair as SkinFacialHair)
      ? (src.facialHair as SkinFacialHair)
      : d.facialHair,
    hatStyle: VALID_HAT_STYLES.has(src.hatStyle as SkinHatStyle)
      ? (src.hatStyle as SkinHatStyle)
      : d.hatStyle,
    eyewear: VALID_EYEWEAR.has(src.eyewear as SkinEyewear)
      ? (src.eyewear as SkinEyewear)
      : d.eyewear,
    backAccessory: VALID_BACK.has(src.backAccessory as SkinBackAccessory)
      ? (src.backAccessory as SkinBackAccessory)
      : d.backAccessory,
    wingStyle: VALID_WINGS.has(src.wingStyle as SkinWingStyle)
      ? (src.wingStyle as SkinWingStyle)
      : d.wingStyle,
    hasHalo: typeof src.hasHalo === 'boolean' ? src.hasHalo : d.hasHalo,
    headgearExtra: VALID_HEADGEAR_EXTRA.has(src.headgearExtra as SkinHeadgearExtra)
      ? (src.headgearExtra as SkinHeadgearExtra)
      : d.headgearExtra,
    surfaceStyle: VALID_SURFACE.has(src.surfaceStyle as SkinSurfaceStyle)
      ? (src.surfaceStyle as SkinSurfaceStyle)
      : d.surfaceStyle,
    materialFinish: VALID_FINISH.has(src.materialFinish as SkinMaterialFinish)
      ? (src.materialFinish as SkinMaterialFinish)
      : d.materialFinish,
    pattern: VALID_PATTERN.has(src.pattern as SkinPattern)
      ? (src.pattern as SkinPattern)
      : d.pattern,
    uniqueProp: VALID_UNIQUE_PROP.has(src.uniqueProp as SkinUniqueProp)
      ? (src.uniqueProp as SkinUniqueProp)
      : d.uniqueProp,
    hasCane: typeof src.hasCane === 'boolean' ? src.hasCane : d.hasCane,
  };
}

export function loadCustomSkinConfig(): CustomSkinConfig {
  try {
    const raw = localStorage.getItem(CUSTOM_SKIN_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CUSTOM_SKIN_CONFIG };
    return sanitizeCustomSkinConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_CUSTOM_SKIN_CONFIG };
  }
}

export function saveCustomSkinConfig(cfg: CustomSkinConfig): void {
  try {
    localStorage.setItem(CUSTOM_SKIN_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage error
  }
}

const RANDOM_SKIN_TONES = [
  '#f8fafc',
  '#f5d0b5',
  '#e0ac84',
  '#b6784e',
  '#6b422a',
  '#3f2618',
  '#8e9093',
  '#22c55e',
  '#38bdf8',
  '#a855f7',
  '#ef4444',
];

const RANDOM_PALETTE_COLORS = [
  '#0c0c0e',
  '#1e293b',
  '#f8fafc',
  '#7f1d1d',
  '#dc2626',
  '#14532d',
  '#16a34a',
  '#1e3a8a',
  '#2563eb',
  '#581c87',
  '#a855f7',
  '#ca8a04',
  '#facc15',
  '#06b6d4',
  '#f97316',
  '#ec4899',
];

function pickRandom<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function randomizeCustomSkinConfig(rng: () => number = Math.random): CustomSkinConfig {
  const humanFace = rng() > 0.28;
  return sanitizeCustomSkinConfig({
    primaryCss: pickRandom(RANDOM_SKIN_TONES, rng),
    secondaryCss: pickRandom(RANDOM_PALETTE_COLORS, rng),
    shirtCss: pickRandom(['#f8fafc', '#18181b', '#ef4444', '#38bdf8', '#facc15', '#a855f7', '#10b981'], rng),
    accentCss: pickRandom(RANDOM_PALETTE_COLORS.slice(3), rng),
    eyeCss: pickRandom(['#1e293b', '#facc15', '#ef4444', '#38bdf8', '#22c55e', '#e879f9'], rng),
    hairCss: pickRandom(['#18181b', '#451a03', '#ca8a04', '#facc15', '#dc2626', '#f8fafc', '#38bdf8', '#a855f7'], rng),
    humanFace,
    bodyVariant: pickRandom(CUSTOM_BODY_VARIANT_LIST.slice(1), rng),
    hairStyle: rng() > 0.25 ? pickRandom(CUSTOM_HAIR_STYLE_LIST.slice(1), rng) : 'none',
    facialHair: humanFace && rng() > 0.55 ? pickRandom(CUSTOM_FACIAL_HAIR_LIST.slice(1), rng) : 'none',
    hatStyle: rng() > 0.3 ? pickRandom(CUSTOM_HAT_STYLE_LIST.slice(1), rng) : 'none',
    eyewear: rng() > 0.45 ? pickRandom(CUSTOM_EYEWEAR_LIST.slice(1), rng) : 'none',
    backAccessory: rng() > 0.35 ? pickRandom(CUSTOM_BACK_ACCESSORY_LIST.slice(1), rng) : 'none',
    wingStyle: pickRandom(CUSTOM_WING_STYLE_LIST, rng),
    hasHalo: rng() > 0.72,
    headgearExtra: rng() > 0.55 ? pickRandom(CUSTOM_HEADGEAR_EXTRA_LIST.slice(1), rng) : 'none',
    surfaceStyle: pickRandom(CUSTOM_SURFACE_STYLE_LIST, rng),
    materialFinish: pickRandom(CUSTOM_MATERIAL_FINISH_LIST, rng),
    pattern: rng() > 0.45 ? pickRandom(CUSTOM_PATTERN_LIST.slice(1), rng) : 'solid',
    uniqueProp: rng() > 0.45 ? pickRandom(CUSTOM_UNIQUE_PROP_LIST.slice(1), rng) : 'none',
    hasCane: rng() > 0.85,
  });
}

function resolveArchetypeFromBody(bodyVariant: SkinBodyVariant): SkinDef['archetype'] {
  switch (bodyVariant) {
    case 'suit':
    case 'tuxedo_open':
    case 'clean':
    case 'hoodie':
    case 'trench_coat':
    case 'leather_jacket':
    case 'street_jersey':
    case 'lab_coat':
    case 'pirate_coat':
      return 'suit';
    case 'general_pods':
    case 'hazmat_suit':
    case 'space_suit':
      return 'general';
    case 'olympian_robe':
      return 'zeus';
    case 'astral_robe':
      return 'angel';
    case 'royal_armor':
    case 'cosmic_emperor':
    case 'samurai_yoroi':
    case 'gladiator':
    case 'pharaoh_regalia':
      return 'king';
    case 'cyber_armor':
    case 'mecha_suit':
      return 'cyber';
    case 'demon_armor':
    case 'titan_core':
    case 'beast_alpha':
    case 'ninja_gi':
      return 'horned';
    case 'crow_lakers':
      return 'crow';
    case 'kaiju':
    case 'papa':
    default:
      return 'monster';
  }
}

export function buildCustomSkinDef(cfg: CustomSkinConfig): SkinDef {
  return {
    id: CUSTOM_SKIN_ID,
    name: 'Skin Personalizada',
    category: 'papa',
    archetype: resolveArchetypeFromBody(cfg.bodyVariant),
    desc: 'Personagem customizado por você — pele, rosto, roupas, armaduras, cabelo, barba, auréola e acessórios.',
    primaryCss: cfg.primaryCss,
    secondaryCss: cfg.secondaryCss,
    shirtCss: cfg.shirtCss,
    accentCss: cfg.accentCss,
    eyeCss: cfg.eyeCss,
    hairCss: cfg.hairCss,
    humanFace: cfg.humanFace,
    bodyVariant: cfg.bodyVariant,
    hairStyle: cfg.hairStyle,
    facialHair: cfg.facialHair,
    hatStyle: cfg.hatStyle,
    eyewear: cfg.eyewear,
    backAccessory: cfg.backAccessory,
    wingStyle: cfg.wingStyle,
    hasHalo: cfg.hasHalo,
    headgearExtra: cfg.headgearExtra,
    surfaceStyle: cfg.surfaceStyle,
    materialFinish: cfg.materialFinish,
    pattern: cfg.pattern,
    uniqueProp: cfg.uniqueProp,
    hasCane: cfg.hasCane,
  };
}
