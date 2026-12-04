import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCustomSkinDef,
  CUSTOM_BACK_ACCESSORY_LIST,
  CUSTOM_BODY_VARIANT_LIST,
  CUSTOM_EYEWEAR_LIST,
  CUSTOM_FACIAL_HAIR_LIST,
  CUSTOM_HAIR_STYLE_LIST,
  CUSTOM_HAT_STYLE_LIST,
  CUSTOM_HEADGEAR_EXTRA_LIST,
  CUSTOM_MATERIAL_FINISH_LIST,
  CUSTOM_PATTERN_LIST,
  CUSTOM_SKIN_ID,
  CUSTOM_SURFACE_STYLE_LIST,
  CUSTOM_UNIQUE_PROP_LIST,
  CUSTOM_WING_STYLE_LIST,
  DEFAULT_CUSTOM_SKIN_CONFIG,
  randomizeCustomSkinConfig,
  sanitizeCustomSkinConfig,
} from './customSkin';
import { SKIN_CATALOG } from './skins';

test('default custom skin starts white and clean with nothing equipped', () => {
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.primaryCss, '#f8fafc');
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.bodyVariant, 'clean');
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.hairStyle, 'none');
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.facialHair, 'none');
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.hatStyle, 'none');
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.eyewear, 'none');
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.backAccessory, 'none');
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.headgearExtra, 'none');
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.uniqueProp, 'none');
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.hasHalo, false);
  assert.equal(DEFAULT_CUSTOM_SKIN_CONFIG.hasCane, false);
});

test('expanded customizer category sizes match design', () => {
  assert.equal(CUSTOM_BODY_VARIANT_LIST.length, 28);
  assert.equal(CUSTOM_HAIR_STYLE_LIST.length, 13);
  assert.equal(CUSTOM_FACIAL_HAIR_LIST.length, 9);
  assert.equal(CUSTOM_HAT_STYLE_LIST.length, 27);
  assert.equal(CUSTOM_EYEWEAR_LIST.length, 12);
  assert.equal(CUSTOM_BACK_ACCESSORY_LIST.length, 13);
  assert.equal(CUSTOM_WING_STYLE_LIST.length, 8);
  assert.equal(CUSTOM_HEADGEAR_EXTRA_LIST.length, 13);
  assert.equal(CUSTOM_SURFACE_STYLE_LIST.length, 42);
  assert.equal(CUSTOM_MATERIAL_FINISH_LIST.length, 14);
  assert.equal(CUSTOM_PATTERN_LIST.length, 10);
  assert.equal(CUSTOM_UNIQUE_PROP_LIST.length, 42);
});

test('sanitizeCustomSkinConfig preserves all new valid options and rejects invalid values', () => {
  const sample = sanitizeCustomSkinConfig({
    primaryCss: '#AABBCC',
    secondaryCss: '#112233',
    bodyVariant: 'samurai_yoroi',
    hairStyle: 'anime_wild',
    facialHair: 'viking_beard',
    hatStyle: 'cyber_helm',
    eyewear: 'vr_headset',
    backAccessory: 'dual_cannons',
    wingStyle: 'cyber_holo',
    hasHalo: true,
    headgearExtra: 'flaming_crown',
    surfaceStyle: 'circuit_neon',
    materialFinish: 'holographic',
    pattern: 'lightning',
    uniqueProp: 'floating_pet_drone',
    hasCane: true,
  });

  assert.equal(sample.primaryCss, '#aabbcc');
  assert.equal(sample.secondaryCss, '#112233');
  assert.equal(sample.bodyVariant, 'samurai_yoroi');
  assert.equal(sample.hairStyle, 'anime_wild');
  assert.equal(sample.facialHair, 'viking_beard');
  assert.equal(sample.hatStyle, 'cyber_helm');
  assert.equal(sample.eyewear, 'vr_headset');
  assert.equal(sample.backAccessory, 'dual_cannons');
  assert.equal(sample.wingStyle, 'cyber_holo');
  assert.equal(sample.headgearExtra, 'flaming_crown');
  assert.equal(sample.surfaceStyle, 'circuit_neon');
  assert.equal(sample.materialFinish, 'holographic');
  assert.equal(sample.pattern, 'lightning');
  assert.equal(sample.uniqueProp, 'floating_pet_drone');

  const invalid = sanitizeCustomSkinConfig({
    primaryCss: 'not-a-color',
    bodyVariant: 'invalid_armor',
    hatStyle: 'kratos_helm',
    surfaceStyle: 'nope',
    materialFinish: 'nope',
    uniqueProp: 'blades_of_chaos',
    hasHalo: 'yes',
  });
  assert.deepEqual(invalid, DEFAULT_CUSTOM_SKIN_CONFIG);
});

test('randomizeCustomSkinConfig always yields valid custom skin definitions', () => {
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 40; i++) {
    const cfg = randomizeCustomSkinConfig(rng);
    assert.deepEqual(sanitizeCustomSkinConfig(cfg), cfg);
    const def = buildCustomSkinDef(cfg);
    assert.equal(def.id, CUSTOM_SKIN_ID);
    assert.equal(def.bodyVariant, cfg.bodyVariant);
    assert.equal(def.surfaceStyle, cfg.surfaceStyle);
    assert.equal(def.materialFinish, cfg.materialFinish);
  }
});

test('skin catalog keeps 600 unique skins without regressions', () => {
  assert.equal(SKIN_CATALOG.length, 600);
  const ids = new Set(SKIN_CATALOG.map((s) => s.id));
  assert.equal(ids.size, 600);
});
