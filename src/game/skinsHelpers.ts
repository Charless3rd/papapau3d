import type {
  SkinArchetype,
  SkinBackAccessory,
  SkinBodyVariant,
  SkinCategory,
  SkinDef,
  SkinEyewear,
  SkinFacialHair,
  SkinHatStyle,
  SkinHeadgearExtra,
  SkinMaterialFinish,
  SkinPattern,
  SkinSurfaceStyle,
  SkinUniqueProp,
  SkinWingStyle,
} from './skinTypes';

export interface CompactSkinInput {
  id: string;
  name: string;
  arch: SkinArchetype;
  desc: string;
  p: string;
  s: string;
  a: string;
  e: string;
  surf: SkinSurfaceStyle;
  fin: SkinMaterialFinish;
  body?: SkinBodyVariant;
  hat?: SkinHatStyle;
  eye?: SkinEyewear;
  back?: SkinBackAccessory;
  wing?: SkinWingStyle;
  head?: SkinHeadgearExtra;
  pat?: SkinPattern;
  fh?: SkinFacialHair;
  prop?: SkinUniqueProp;
  shirt?: string;
  hair?: string;
  hf?: boolean;
  cane?: boolean;
}

export function expandCategorySkins(
  category: SkinCategory,
  items: CompactSkinInput[],
): SkinDef[] {
  return items.map((x) => ({
    id: x.id,
    name: x.name,
    category,
    archetype: x.arch,
    desc: x.desc,
    primaryCss: x.p,
    secondaryCss: x.s,
    accentCss: x.a,
    eyeCss: x.e,
    surfaceStyle: x.surf,
    materialFinish: x.fin,
    ...(x.body !== undefined ? { bodyVariant: x.body } : {}),
    ...(x.hat !== undefined ? { hatStyle: x.hat } : {}),
    ...(x.eye !== undefined ? { eyewear: x.eye } : {}),
    ...(x.back !== undefined ? { backAccessory: x.back } : {}),
    ...(x.wing !== undefined ? { wingStyle: x.wing } : {}),
    ...(x.head !== undefined ? { headgearExtra: x.head } : {}),
    ...(x.pat !== undefined ? { pattern: x.pat } : {}),
    ...(x.fh !== undefined ? { facialHair: x.fh } : {}),
    ...(x.prop !== undefined ? { uniqueProp: x.prop } : {}),
    ...(x.shirt !== undefined ? { shirtCss: x.shirt } : {}),
    ...(x.hair !== undefined ? { hairCss: x.hair } : {}),
    ...(x.hf !== undefined ? { humanFace: x.hf } : {}),
    ...(x.cane !== undefined ? { hasCane: x.cane } : {}),
  }));
}
