export * from './skinTypes';

import { PAPA_SKINS } from './skinsDataPapa';
import { TERNO_SKINS } from './skinsDataTerno';
import { CHEFES_SKINS } from './skinsDataChefes';
import { MILITAR_SKINS } from './skinsDataMilitar';
import { COSMICO_SKINS } from './skinsDataCosmico';
import type { SkinDef } from './skinTypes';

export const SKIN_CATALOG: SkinDef[] = [
  ...PAPA_SKINS,
  ...TERNO_SKINS,
  ...CHEFES_SKINS,
  ...MILITAR_SKINS,
  ...COSMICO_SKINS,
];

export const SKIN_BY_ID: Record<string, SkinDef> = Object.fromEntries(
  SKIN_CATALOG.map((skin) => [skin.id, skin]),
);
