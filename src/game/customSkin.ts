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

const VALID_BODY_VARIANTS = new Set<SkinBodyVariant>([
  'clean',
  'papa',
  'suit',
  'tuxedo_open',
  'crow_lakers',
  'olympian_robe',
  'general_pods',
  'kaiju',
  'titan_core',
  'cosmic_emperor',
  'beast_alpha',
  'cyber_armor',
  'royal_armor',
  'astral_robe',
  'demon_armor',
]);

const VALID_HAIR_STYLES = new Set<SkinHairStyle>([
  'none',
  'spiky',
  'swept',
  'long_back',
  'afro',
  'mohawk',
]);

const VALID_FACIAL_HAIRS = new Set<SkinFacialHair>([
  'none',
  'mustache',
  'goatee',
  'full_beard',
]);

const VALID_HAT_STYLES = new Set<SkinHatStyle>([
  'none',
  'fedora',
  'panama',
  'top_hat',
  'straw_hat',
  'wizard_hat',
  'cowboy_hat',
  'viking_helm',
  'samurai_helm',
  'cap',
  'beret',
  'pirate_tricorn',
  'ushanka',
  'turban',
  'jester_cap',
  'helmet_tactical',
  'military_cap',
]);

const VALID_EYEWEAR = new Set<SkinEyewear>([
  'none',
  'shades',
  'gold_shades',
  'neon_visor',
  'monocle',
]);

const VALID_BACK = new Set<SkinBackAccessory>([
  'none',
  'cape',
  'wings',
  'jetpack',
  'scarf',
  'spikes_back',
]);

const VALID_WINGS = new Set<SkinWingStyle>(['feathered', 'bat', 'mecha', 'seraph']);

const VALID_HEADGEAR_EXTRA = new Set<SkinHeadgearExtra>([
  'none',
  'horns',
  'crown',
  'halo',
  'antenna',
  'laurel',
]);

const VALID_SURFACE = new Set<SkinSurfaceStyle>([
  'organic',
  'fur',
  'scales',
  'pinstripe',
  'velvet',
  'camo_woodland',
  'camo_desert',
  'camo_arctic',
  'carbon_circuit',
  'magma_cracks',
  'marble_gold',
  'cosmic_nebula',
  'mummy_wraps',
  'crystal_facets',
  'damascus_steel',
  'floral_tropical',
  'tiger_stripes',
  'harlequin',
  'obsidian_glass',
  'slime_gel',
  'leopard_spots',
  'woven_leather',
  'tartan_plaid',
  'cyber_hex',
  'glacier_ice',
  'wood_bark',
  'gold_filigree',
  'bioluminescent',
]);

const VALID_FINISH = new Set<SkinMaterialFinish>([
  'organic',
  'matte',
  'velvet',
  'satin',
  'metallic',
  'clearcoat',
  'crystal',
  'stone',
]);

const VALID_PATTERN = new Set<SkinPattern>(['solid', 'striped', 'neon_trim', 'camo']);

const VALID_UNIQUE_PROP = new Set<SkinUniqueProp>([
  'none',
  'trident',
  'katanas',
  'viking_shield',
  'pharaoh_nemes',
  'jackal_anubis',
  'medusa_snakes',
  'gasmask',
  'astronaut_dome',
  'arcane_staff',
  'dragon_crest',
  'seraph_rings',
  'wolf_snout',
  'wendigo_antlers',
  'clown_ruff',
  'cyclops_eye',
  'steampunk_cogs',
  'mummy_ribbons',
  'pirate_hook',
  'skull_flames',
  'war_axe',
  'halo_blades',
  'plague_beak',
  'knight_visor',
  'shoulder_railguns',
  'tactical_radio',
  'shaman_feathers',
  'oni_mask',
  'dj_headphones',
  'bull_horns',
  'scorpion_tail',
  'nvg_array',
]);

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

function resolveArchetypeFromBody(bodyVariant: SkinBodyVariant): SkinDef['archetype'] {
  switch (bodyVariant) {
    case 'suit':
    case 'tuxedo_open':
    case 'clean':
      return 'suit';
    case 'general_pods':
      return 'general';
    case 'olympian_robe':
      return 'zeus';
    case 'astral_robe':
      return 'angel';
    case 'royal_armor':
    case 'cosmic_emperor':
      return 'king';
    case 'cyber_armor':
      return 'cyber';
    case 'demon_armor':
    case 'titan_core':
    case 'beast_alpha':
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
