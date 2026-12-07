export * from './skinTypes';

import { PAPA_SKINS } from './skinsDataPapa';
import { TERNO_SKINS } from './skinsDataTerno';
import { CHEFES_SKINS } from './skinsDataChefes';
import { MILITAR_SKINS } from './skinsDataMilitar';
import { COSMICO_SKINS } from './skinsDataCosmico';
import { OWNER_KRATOS_SKINS } from './kratos';
import type { SkinDef } from './skinTypes';

export const SKIN_CATALOG: SkinDef[] = [
  ...PAPA_SKINS,
  ...TERNO_SKINS,
  ...CHEFES_SKINS,
  ...MILITAR_SKINS,
  ...COSMICO_SKINS,
];

export const OWNER_EXCLUSIVE_SKINS: SkinDef[] = [...OWNER_KRATOS_SKINS];

export const ALL_SKINS_WITH_OWNER: SkinDef[] = [
  ...OWNER_EXCLUSIVE_SKINS,
  ...SKIN_CATALOG,
];

export const SKIN_BY_ID: Record<string, SkinDef> = Object.fromEntries(
  ALL_SKINS_WITH_OWNER.map((skin) => [skin.id, skin]),
);

