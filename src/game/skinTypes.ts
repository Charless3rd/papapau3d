export type SkinId = string;

export type SkinCategory = 'papa' | 'terno' | 'chefes' | 'militar' | 'cosmico';

export type SkinArchetype =
  | 'monster'
  | 'horned'
  | 'cyber'
  | 'suit'
  | 'fedora'
  | 'cape_skull'
  | 'blonde_boss'
  | 'crow'
  | 'general'
  | 'zeus'
  | 'king'
  | 'angel';

export type SkinHatStyle =
  | 'none'
  | 'fedora'
  | 'panama'
  | 'top_hat'
  | 'straw_hat'
  | 'wizard_hat'
  | 'cowboy_hat'
  | 'viking_helm'
  | 'samurai_helm'
  | 'cap'
  | 'beret'
  | 'pirate_tricorn'
  | 'ushanka'
  | 'turban'
  | 'jester_cap'
  | 'helmet_tactical'
  | 'military_cap';

export type SkinEyewear = 'none' | 'shades' | 'gold_shades' | 'neon_visor' | 'monocle';

export type SkinBackAccessory = 'none' | 'cape' | 'wings' | 'jetpack' | 'scarf' | 'spikes_back';

export type SkinWingStyle = 'feathered' | 'bat' | 'mecha' | 'seraph';

export type SkinHeadgearExtra = 'none' | 'horns' | 'crown' | 'halo' | 'antenna' | 'laurel';

export type SkinPattern = 'solid' | 'striped' | 'neon_trim' | 'camo';

export type SkinFacialHair = 'none' | 'mustache' | 'goatee' | 'full_beard';

export type SkinHairStyle = 'none' | 'spiky' | 'swept' | 'long_back' | 'afro' | 'mohawk';

export type SkinBodyVariant =
  | 'clean'
  | 'papa'
  | 'suit'
  | 'tuxedo_open'
  | 'crow_lakers'
  | 'olympian_robe'
  | 'general_pods'
  | 'kaiju'
  | 'titan_core'
  | 'cosmic_emperor'
  | 'beast_alpha'
  | 'cyber_armor'
  | 'royal_armor'
  | 'astral_robe'
  | 'demon_armor';

export type SkinSurfaceStyle =
  | 'organic'
  | 'fur'
  | 'scales'
  | 'pinstripe'
  | 'velvet'
  | 'camo_woodland'
  | 'camo_desert'
  | 'camo_arctic'
  | 'carbon_circuit'
  | 'magma_cracks'
  | 'marble_gold'
  | 'cosmic_nebula'
  | 'mummy_wraps'
  | 'crystal_facets'
  | 'damascus_steel'
  | 'floral_tropical'
  | 'tiger_stripes'
  | 'harlequin'
  | 'obsidian_glass'
  | 'slime_gel'
  | 'leopard_spots'
  | 'woven_leather'
  | 'tartan_plaid'
  | 'cyber_hex'
  | 'glacier_ice'
  | 'wood_bark'
  | 'gold_filigree'
  | 'bioluminescent';

export type SkinMaterialFinish =
  | 'organic'
  | 'matte'
  | 'velvet'
  | 'satin'
  | 'metallic'
  | 'clearcoat'
  | 'crystal'
  | 'stone';

export type SkinUniqueProp =
  | 'none'
  | 'trident'
  | 'katanas'
  | 'viking_shield'
  | 'pharaoh_nemes'
  | 'jackal_anubis'
  | 'medusa_snakes'
  | 'gasmask'
  | 'astronaut_dome'
  | 'arcane_staff'
  | 'dragon_crest'
  | 'seraph_rings'
  | 'wolf_snout'
  | 'wendigo_antlers'
  | 'clown_ruff'
  | 'cyclops_eye'
  | 'steampunk_cogs'
  | 'mummy_ribbons'
  | 'pirate_hook'
  | 'skull_flames'
  | 'war_axe'
  | 'halo_blades'
  | 'plague_beak'
  | 'knight_visor'
  | 'shoulder_railguns'
  | 'tactical_radio'
  | 'shaman_feathers'
  | 'oni_mask'
  | 'dj_headphones'
  | 'bull_horns'
  | 'scorpion_tail'
  | 'nvg_array';

export interface SkinDef {
  id: SkinId;
  name: string;
  category: SkinCategory;
  archetype: SkinArchetype;
  desc: string;
  primaryCss: string;
  secondaryCss: string;
  accentCss: string;
  eyeCss: string;
  shirtCss?: string;
  hairCss?: string;
  humanFace?: boolean;
  hatStyle?: SkinHatStyle;
  eyewear?: SkinEyewear;
  backAccessory?: SkinBackAccessory;
  wingStyle?: SkinWingStyle;
  headgearExtra?: SkinHeadgearExtra;
  hasHalo?: boolean;
  pattern?: SkinPattern;
  facialHair?: SkinFacialHair;
  hairStyle?: SkinHairStyle;
  bodyVariant?: SkinBodyVariant;
  surfaceStyle: SkinSurfaceStyle;
  materialFinish: SkinMaterialFinish;
  uniqueProp?: SkinUniqueProp;
  hasCane?: boolean;
}
