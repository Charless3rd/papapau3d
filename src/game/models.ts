import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BossVisualKind,
  CUSTOM_SKIN_ID,
  HEAVY_FALLBACK_WEAPON_INDEX,
  SKIN_BY_ID,
  SKIN_CATALOG,
  WEAPONS,
  buildCustomSkinDef,
  isKratosSkin,
  loadCustomSkinConfig,
  type CustomSkinConfig,
  type KratosWeaponId,
  type SkinId,
  type SkinMaterialFinish,
  type WeaponId,
} from './types';
import { getCachedSkinSurfaceTexture } from './textures';
import {
  buildKratosWeapon3DModel,
  buildWeapon3DModel,
  createWeaponMaterialKit,
  getCachedEnemyWeaponModel,
} from './weaponModels';
import { buildExtraCustomizerMeshes, type ExtraCustomizerBundle } from './customizerMeshes';

function makeSeededRandom(seed: number): () => number {
  let s = (Math.floor(seed * 100003) ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function normalizeGeoForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  const pos = g.getAttribute('position');
  if (!g.getAttribute('uv') && pos) {
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = pos.getX(i) * 0.25 + 0.5;
      uvs[i * 2 + 1] = pos.getY(i) * 0.25 + 0.5;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  return g;
}

function safeMerge(parts: THREE.BufferGeometry[], computeNormals = true): THREE.BufferGeometry {
  const normalized = parts.map(normalizeGeoForMerge);
  const merged = mergeGeometries(normalized, false);
  for (const p of normalized) p.dispose();
  if (!merged) {
    return new THREE.BoxGeometry(0.5, 0.5, 0.5);
  }
  if (computeNormals) {
    merged.computeVertexNormals();
  }
  return merged;
}

const _paintColor = new THREE.Color();

function mergeColoredParts(
  parts: Array<{ geo: THREE.BufferGeometry; hex: number }>,
  computeNormals = true,
): THREE.BufferGeometry {
  const colored = parts.map(({ geo, hex }) => {
    const g = normalizeGeoForMerge(geo);
    geo.dispose();
    const pos = g.getAttribute('position');
    if (pos) {
      _paintColor.setHex(hex);
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        colors[i * 3] = _paintColor.r;
        colors[i * 3 + 1] = _paintColor.g;
        colors[i * 3 + 2] = _paintColor.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return g;
  });
  const merged = mergeGeometries(colored, false);
  for (const c of colored) c.dispose();
  if (!merged) {
    return new THREE.BoxGeometry(0.5, 0.5, 0.5);
  }
  if (computeNormals) {
    merged.computeVertexNormals();
  }
  return merged;
}

const sharedBasicMaterialCache = new Map<string, THREE.MeshStandardMaterial>();

function getSharedMat(
  hex: number,
  roughness = 0.65,
  metalness = 0.1,
  emissiveHex = 0,
  emissiveIntensity = 0,
): THREE.MeshStandardMaterial {
  const key = `${hex}_${roughness}_${metalness}_${emissiveHex}_${emissiveIntensity}`;
  let mat = sharedBasicMaterialCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: hex,
      roughness,
      metalness,
      emissive: emissiveHex,
      emissiveIntensity,
    });
    sharedBasicMaterialCache.set(key, mat);
  }
  return mat;
}

export function createSculptedRockGeometry(
  radius = 1.0,
  detail = 1,
  seed = 1,
  flattenBase = true,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.getAttribute('position');
  const rng = makeSeededRandom(seed + 17);
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const sx = 0.88 + rng() * 0.38;
  const sy = 0.72 + rng() * 0.36;
  const sz = 0.88 + rng() * 0.38;

  let minY = Infinity;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;

    const ridge =
      Math.sin(nx * 3.8 + p1) * Math.cos(nz * 3.4 + p2) * 0.22 +
      Math.sin((ny + nx) * 6.5 + p2) * 0.1 +
      Math.cos((nz - ny) * 9.0 + p1) * 0.05;

    const scale = 1.0 + ridge;
    x *= scale * sx;
    y *= scale * sy;
    z *= scale * sz;

    if (flattenBase && y < -radius * 0.22) {
      y = -radius * 0.22 + (y + radius * 0.22) * 0.16;
    }
    pos.setXYZ(i, x, y, z);
    if (y < minY) minY = y;
  }

  if (flattenBase && Number.isFinite(minY)) {
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, pos.getY(i) - minY);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function createOrganicBushGeometry(radius = 1.2, seed = 1): THREE.BufferGeometry {
  const rng = makeSeededRandom(seed + 91);
  const parts: THREE.BufferGeometry[] = [];

  // Woody basal stems anchoring bush to soil
  for (let s = 0; s < 3; s++) {
    const ang = (Math.PI * 2 * s) / 3 + rng() * 0.5;
    const stem = new THREE.CylinderGeometry(radius * 0.06, radius * 0.11, radius * 0.75, 5);
    stem.rotateZ((rng() - 0.5) * 0.5);
    stem.rotateX((rng() - 0.5) * 0.5);
    stem.translate(Math.cos(ang) * radius * 0.18, radius * 0.35, Math.sin(ang) * radius * 0.18);
    parts.push(stem);
  }

  // Asymmetric overlapping foliage clusters (detail 1 core + detail 0 outer tufts -> 3x fewer tris)
  const clusterCount = 5;
  for (let c = 0; c < clusterCount; c++) {
    const isCenter = c === 0;
    const ang = (Math.PI * 2 * c) / (clusterCount - 1) + rng() * 0.35;
    const cr = isCenter ? radius * 0.74 : radius * (0.48 + rng() * 0.16);
    const tuft = createSculptedRockGeometry(cr, isCenter ? 1 : 0, seed + c * 31, false);
    const dist = isCenter ? 0 : radius * (0.42 + rng() * 0.18);
    const ty = isCenter ? radius * 0.68 : radius * (0.42 + rng() * 0.2);
    tuft.scale(1.1, 0.86, 1.06);
    tuft.translate(Math.cos(ang) * dist, ty, Math.sin(ang) * dist);
    parts.push(tuft);
  }

  return safeMerge(parts, true);
}

export function createPerimeterTreeGeometries(): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  const mainTrunk = new THREE.CylinderGeometry(0.45, 0.92, 6.2, 8);
  mainTrunk.translate(0, 3.1, 0);
  trunkParts.push(mainTrunk);

  // Flared buttress roots
  for (let r = 0; r < 4; r++) {
    const a = (Math.PI * 2 * r) / 4 + 0.3;
    const root = new THREE.CylinderGeometry(0.16, 0.42, 1.6, 5);
    root.rotateZ(0.55);
    root.rotateY(a);
    root.translate(Math.cos(a) * 0.72, 0.55, Math.sin(a) * 0.72);
    trunkParts.push(root);
  }

  // Lower dead branch stubs
  for (let b = 0; b < 3; b++) {
    const a = b * 2.1 + 0.6;
    const stub = new THREE.CylinderGeometry(0.06, 0.14, 1.4, 5);
    stub.rotateZ(1.05);
    stub.rotateY(a);
    stub.translate(Math.cos(a) * 0.65, 2.5 + b * 0.85, Math.sin(a) * 0.65);
    trunkParts.push(stub);
  }

  const foliageParts: THREE.BufferGeometry[] = [];
  const tiers = [
    { y: 6.2, r: 4.1, h: 4.8, lobes: 5 },
    { y: 9.0, r: 3.3, h: 4.4, lobes: 5 },
    { y: 11.6, r: 2.35, h: 3.9, lobes: 4 },
    { y: 14.0, r: 1.4, h: 3.3, lobes: 1 },
  ];
  tiers.forEach((t, ti) => {
    const core = new THREE.ConeGeometry(t.r * 0.88, t.h, 8);
    core.translate(0, t.y, 0);
    foliageParts.push(core);
    if (t.lobes > 1) {
      for (let l = 0; l < t.lobes; l++) {
        const a = (Math.PI * 2 * l) / t.lobes + ti * 0.55;
        const bough = new THREE.ConeGeometry(t.r * 0.64, t.h * 0.78, 6);
        bough.rotateZ(0.28);
        bough.rotateY(a);
        bough.translate(Math.cos(a) * t.r * 0.36, t.y - t.h * 0.12, Math.sin(a) * t.r * 0.36);
        foliageParts.push(bough);
      }
    }
  });

  return {
    trunkGeo: safeMerge(trunkParts, true),
    foliageGeo: safeMerge(foliageParts, true),
  };
}

export function createPalmTreeGeometries(): {
  trunkGeo: THREE.BufferGeometry;
  frondGeo: THREE.BufferGeometry;
  coconutGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  const segs = 7;
  let curX = 0;
  let curY = 0;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const rBot = 0.56 - t * 0.24;
    const rTop = 0.48 - t * 0.22;
    const h = 1.45;
    const seg = new THREE.CylinderGeometry(rTop, rBot, h, 8);
    const lean = Math.sin(t * Math.PI * 0.75) * 0.22;
    seg.rotateZ(-lean * 0.65);
    seg.translate(curX + lean * 0.2, curY + h * 0.5, 0);
    trunkParts.push(seg);
    curX += lean * 0.42;
    curY += h * 0.94;
  }

  // Crown base & coconut cluster
  const coconutParts: THREE.BufferGeometry[] = [];
  for (let c = 0; c < 3; c++) {
    const a = (Math.PI * 2 * c) / 3 + 0.4;
    const coco = new THREE.SphereGeometry(0.28, 7, 6);
    coco.scale(1.0, 1.18, 1.0);
    coco.translate(curX + Math.cos(a) * 0.34, curY - 0.25, Math.sin(a) * 0.34);
    coconutParts.push(coco);
  }

  // Arched segmented palm fronds
  const frondParts: THREE.BufferGeometry[] = [];
  const frondCount = 8;
  for (let f = 0; f < frondCount; f++) {
    const a = (Math.PI * 2 * f) / frondCount + (f % 2) * 0.14;
    const lift = f % 2 === 0 ? 0.34 : 0.12;
    for (let s = 0; s < 3; s++) {
      const dist = 1.05 + s * 1.15;
      const droop = lift - s * 0.38;
      const w = 1.05 - s * 0.24;
      const leaf = new THREE.ConeGeometry(w * 0.55, 1.55, 4);
      leaf.scale(1.0, 1.0, 0.22);
      leaf.rotateX(Math.PI * 0.5 + (s * 0.26 - lift * 0.6));
      leaf.rotateY(a);
      leaf.translate(
        curX + Math.sin(a) * dist,
        curY + 0.2 + droop,
        Math.cos(a) * dist,
      );
      frondParts.push(leaf);
    }
  }

  return {
    trunkGeo: safeMerge(trunkParts, true),
    frondGeo: safeMerge(frondParts, true),
    coconutGeo: safeMerge(coconutParts, true),
  };
}

export function createUrbanTreeGeometries(): {
  planterGeo: THREE.BufferGeometry;
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const rim = new THREE.CylinderGeometry(2.15, 2.3, 0.72, 8);
  rim.translate(0, 0.36, 0);
  const soil = new THREE.CylinderGeometry(1.75, 1.75, 0.78, 8);
  soil.translate(0, 0.39, 0);

  const trunkParts: THREE.BufferGeometry[] = [];
  const mainTrunk = new THREE.CylinderGeometry(0.32, 0.52, 4.4, 8);
  mainTrunk.translate(0, 2.6, 0);
  trunkParts.push(mainTrunk);
  for (let b = 0; b < 3; b++) {
    const a = (Math.PI * 2 * b) / 3 + 0.5;
    const branch = new THREE.CylinderGeometry(0.14, 0.24, 2.1, 6);
    branch.rotateZ(0.45);
    branch.rotateY(a);
    branch.translate(Math.cos(a) * 0.55, 4.4, Math.sin(a) * 0.55);
    trunkParts.push(branch);
  }

  const foliageParts: THREE.BufferGeometry[] = [];
  const centerCrown = createSculptedRockGeometry(2.1, 1, 701, false);
  centerCrown.scale(1.12, 0.92, 1.12);
  centerCrown.translate(0, 6.2, 0);
  foliageParts.push(centerCrown);
  for (let l = 0; l < 4; l++) {
    const a = (Math.PI * 2 * l) / 4 + 0.35;
    const lobe = createSculptedRockGeometry(1.45, 1, 710 + l * 13, false);
    lobe.translate(Math.cos(a) * 1.35, 5.45 + (l % 2) * 0.45, Math.sin(a) * 1.35);
    foliageParts.push(lobe);
  }

  return {
    planterGeo: safeMerge([rim, soil], true),
    trunkGeo: safeMerge(trunkParts, true),
    foliageGeo: safeMerge(foliageParts, true),
  };
}

export interface PapaPauSkinControls {
  baseSkinHex: number;
  baseEyeColorHex: number;
  baseEyeEmissiveHex: number;
  skinMat: THREE.MeshPhysicalMaterial;
  clothMat: THREE.MeshPhysicalMaterial;
  clawMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  papaScleraMat: THREE.MeshStandardMaterial;
  mawMat: THREE.MeshStandardMaterial;
  suitMat: THREE.MeshPhysicalMaterial;
  shirtMat: THREE.MeshPhysicalMaterial;
  tieMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshPhysicalMaterial;
  hatBandMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  facialHairMat: THREE.MeshStandardMaterial;
  beardMat: THREE.MeshStandardMaterial;
  blondeMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  armorMat: THREE.MeshPhysicalMaterial;
  crowBeakMat: THREE.MeshStandardMaterial;
  loinclothMesh: THREE.Mesh;
  papaTorsoMesh: THREE.Mesh;
  broadTorsoMesh: THREE.Mesh;
  papaCraniumMesh: THREE.Mesh;
  humanCraniumMesh: THREE.Mesh;
  pointedEarsGroup: THREE.Group;
  roundEarsGroup: THREE.Group;
  papaNoseMesh: THREE.Mesh;
  hairSpikesGroup: THREE.Group;
  ribGroup: THREE.Group;
  monsterEyesGroup: THREE.Group;
  humanEyesGroup: THREE.Group;
  skullEyesGroup: THREE.Group;
  monsterMawGroup: THREE.Group;
  humanFaceGroup: THREE.Group;
  mustacheMesh: THREE.Mesh;
  skullSmileGroup: THREE.Group;
  clawGroups: THREE.Group[];
  handGroups: THREE.Group[];
  monsterFootMeshes: THREE.Mesh[];
  dressShoeMeshes: THREE.Mesh[];
  suitGroup: THREE.Group;
  suitTieMesh: THREE.Mesh;
  goldChainMesh: THREE.Mesh;
  caneGroup: THREE.Group;
  glassesGroup: THREE.Group;
  fedoraGroup: THREE.Group;
  blondeHairGroup: THREE.Group;
  customHairSweptGroup: THREE.Group;
  customHairLongBackGroup: THREE.Group;
  customHairAfroGroup: THREE.Group;
  customHairMohawkGroup: THREE.Group;
  capeGroup: THREE.Group;
  crowGroup: THREE.Group;
  crowBodyGroup: THREE.Group;
  crowJerseyTexMesh: THREE.Mesh | null;
  crowJerseySolidMesh: THREE.Mesh;
  olympianRobeGroup: THREE.Group;
  stormHaloGroup: THREE.Group;
  generalGearGroup: THREE.Group;
  generalPodsGroup: THREE.Group;
  kaijuGroup: THREE.Group;
  titanCoreGroup: THREE.Group;
  cosmicEmperorGroup: THREE.Group;
  beastAlphaGroup: THREE.Group;
  cyberArmorGroup: THREE.Group;
  royalArmorGroup: THREE.Group;
  astralRobeGroup: THREE.Group;
  demonArmorGroup: THREE.Group;
  hornsGroup: THREE.Group;
  crownGroup: THREE.Group;
  haloGroup: THREE.Group;
  militaryCapGroup: THREE.Group;
  beardGroup: THREE.Group;
  panamaGroup: THREE.Group;
  topHatGroup: THREE.Group;
  strawHatGroup: THREE.Group;
  wizardHatGroup: THREE.Group;
  cowboyHatGroup: THREE.Group;
  vikingHelmGroup: THREE.Group;
  samuraiHelmGroup: THREE.Group;
  capGroup: THREE.Group;
  beretGroup: THREE.Group;
  pirateTricornGroup: THREE.Group;
  ushankaGroup: THREE.Group;
  turbanGroup: THREE.Group;
  jesterCapGroup: THREE.Group;
  helmetTacticalGroup: THREE.Group;
  neonVisorGroup: THREE.Group;
  monocleGroup: THREE.Group;
  wingsGroup: THREE.Group;
  wingsFeatheredGroup: THREE.Group;
  wingsBatGroup: THREE.Group;
  wingsMechaGroup: THREE.Group;
  wingsSeraphGroup: THREE.Group;
  jetpackGroup: THREE.Group;
  scarfGroup: THREE.Group;
  backSpikesGroup: THREE.Group;
  antennaGroup: THREE.Group;
  laurelGroup: THREE.Group;
  goateeMesh: THREE.Mesh;
  stripedOverlayGroup: THREE.Group;
  camoOverlayGroup: THREE.Group;
  propTridentGroup: THREE.Group;
  propKatanasGroup: THREE.Group;
  propVikingShieldGroup: THREE.Group;
  propPharaohNemesGroup: THREE.Group;
  propJackalAnubisGroup: THREE.Group;
  propMedusaSnakesGroup: THREE.Group;
  propGasmaskGroup: THREE.Group;
  propAstronautDomeGroup: THREE.Group;
  propArcaneStaffGroup: THREE.Group;
  propDragonCrestGroup: THREE.Group;
  propSeraphRingsGroup: THREE.Group;
  propWolfSnoutGroup: THREE.Group;
  propWendigoAntlersGroup: THREE.Group;
  propClownRuffGroup: THREE.Group;
  propCyclopsEyeGroup: THREE.Group;
  propSteampunkCogsGroup: THREE.Group;
  propMummyRibbonsGroup: THREE.Group;
  propPirateHookGroup: THREE.Group;
  propSkullFlamesGroup: THREE.Group;
  propWarAxeGroup: THREE.Group;
  propHaloBladesGroup: THREE.Group;
  propPlagueBeakGroup: THREE.Group;
  propKnightVisorGroup: THREE.Group;
  propShoulderRailgunsGroup: THREE.Group;
  propTacticalRadioGroup: THREE.Group;
  propShamanFeathersGroup: THREE.Group;
  propOniMaskGroup: THREE.Group;
  propDjHeadphonesGroup: THREE.Group;
  propBullHornsGroup: THREE.Group;
  propScorpionTailGroup: THREE.Group;
  propNvgArrayGroup: THREE.Group;
  lensMat: THREE.MeshStandardMaterial;
  extraCustomizer: ExtraCustomizerBundle;
  kratosGregoGroup: THREE.Group;
  kratosNordicoGroup: THREE.Group;
  kratosTattooGroup: THREE.Group;
  kratosNordicBeardGroup: THREE.Group;
}

export interface PapaPauRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  jaw: THREE.Group;
  stormHaloGroup: THREE.Group;
  weaponMount: THREE.Group;
  offhandWeaponMount: THREE.Group;
  weaponMeshes: Array<THREE.Group | null>;
  ensureWeaponMesh: (idx: number) => THREE.Group | null;
  kratosWeaponMeshes: Map<string, THREE.Group>;
  ensureKratosWeaponVisual: (id: KratosWeaponId, level: number) => THREE.Group;
  weaponSpinGroups: Map<number, THREE.Group>;
  skinMats: THREE.MeshStandardMaterial[];
  eyeMats: THREE.MeshStandardMaterial[];
  skinControls: PapaPauSkinControls;
  furyAura: THREE.Mesh;
  shieldMesh: THREE.Mesh;
}

export function syncRigWeaponVisual(rig: PapaPauRig, weaponIndex: number, allowAdmin = false): void {
  const adminIdx = rig.weaponMeshes.length - 1;
  const safeIdx =
    WEAPONS[weaponIndex]?.adminOnly && !allowAdmin
      ? HEAVY_FALLBACK_WEAPON_INDEX
      : Math.max(0, Math.min(adminIdx, weaponIndex));
  rig.ensureWeaponMesh(safeIdx);
  for (let i = 0; i < rig.weaponMeshes.length; i++) {
    const wm = rig.weaponMeshes[i];
    if (wm) wm.visible = i === safeIdx;
  }
  for (const kw of rig.kratosWeaponMeshes.values()) {
    kw.visible = false;
    const off = kw.userData.offhand as THREE.Object3D | undefined;
    if (off) off.visible = false;
  }
  rig.offhandWeaponMount.visible = false;
}

export function syncRigKratosWeapon(rig: PapaPauRig, id: KratosWeaponId, level: number): void {
  for (let i = 0; i < rig.weaponMeshes.length; i++) {
    const wm = rig.weaponMeshes[i];
    if (wm) wm.visible = false;
  }
  const lvl = Math.max(1, Math.floor(level || 1));
  const activeKey = `${id}_${lvl}`;
  rig.ensureKratosWeaponVisual(id, lvl);
  for (const [key, kw] of rig.kratosWeaponMeshes.entries()) {
    const isMatch = key === activeKey;
    kw.visible = isMatch;
    const off = kw.userData.offhand as THREE.Object3D | undefined;
    if (off) off.visible = isMatch && id === 'blades_of_chaos';
  }
  rig.offhandWeaponMount.visible = id === 'blades_of_chaos';
}

export interface RigTextureKit {
  skinBump?: THREE.Texture;
  fabricBump?: THREE.Texture;
  metalBump?: THREE.Texture;
  jerseyTex?: THREE.Texture;
}

export function createPapaPauRig(shadowTex: THREE.Texture, rigTextures?: RigTextureKit): PapaPauRig {
  const group = new THREE.Group();

  // Ground contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  group.add(shadowPlane);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0x8e9093,
    roughness: 0.72,
    metalness: 0.04,
    bumpMap: rigTextures?.skinBump ?? null,
    bumpScale: rigTextures?.skinBump ? 0.015 : 0,
  });
  const clothMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0b0e,
    roughness: 0.92,
    metalness: 0.02,
    bumpMap: rigTextures?.fabricBump ?? null,
    bumpScale: rigTextures?.fabricBump ? 0.022 : 0,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.24,
    metalness: 0.38,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xbef264,
    emissive: 0xa3e635,
    emissiveIntensity: 1.85,
    roughness: 0.16,
    metalness: 0.08,
  });
  const papaScleraMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 0.25,
    roughness: 0.28,
  });
  const mawMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0x450a0a,
    emissiveIntensity: 0.35,
    roughness: 0.26,
    metalness: 0.05,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.14,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.18,
    metalness: 0.3,
    envMapIntensity: 1.25,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x050507,
    roughness: 0.12,
  });
  const humanMouthMat = new THREE.MeshStandardMaterial({
    color: 0x6b2d26,
    roughness: 0.62,
  });
  const facialHairMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
    bumpMap: rigTextures?.fabricBump ?? null,
    bumpScale: rigTextures?.fabricBump ? 0.015 : 0,
  });
  const skullCavityMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0x6e5f63,
    roughness: 0.78,
  });

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const monsterFootMeshes: THREE.Mesh[] = [];
  const dressShoeMeshes: THREE.Mesh[] = [];

  // Pre-build sculpted monster foot & oxford dress shoe merged geometries
  const monsterFootGeo = (() => {
    const pad = new THREE.BoxGeometry(0.28, 0.12, 0.36);
    pad.translate(0, -1.38, 0.06);
    const heel = new THREE.SphereGeometry(0.12, 8, 6);
    heel.translate(0, -1.36, -0.09);
    const parts: THREE.BufferGeometry[] = [pad, heel];
    [-0.085, 0, 0.085].forEach((tx) => {
      const talon = new THREE.ConeGeometry(0.04, 0.2, 5);
      talon.rotateX(Math.PI * 0.48);
      talon.translate(tx, -1.39, 0.31);
      parts.push(talon);
    });
    return safeMerge(parts, true);
  })();

  const dressShoeGeo = (() => {
    const sole = new THREE.BoxGeometry(0.32, 0.06, 0.6);
    sole.translate(0, -1.43, 0.15);
    const heel = new THREE.BoxGeometry(0.28, 0.07, 0.18);
    heel.translate(0, -1.38, -0.05);
    const vamp = new THREE.CylinderGeometry(0.14, 0.16, 0.44, 10);
    vamp.rotateX(Math.PI / 2);
    vamp.scale(1.0, 0.72, 1.0);
    vamp.translate(0, -1.34, 0.14);
    const toeCap = new THREE.SphereGeometry(0.145, 10, 8);
    toeCap.scale(1.0, 0.65, 1.15);
    toeCap.translate(0, -1.35, 0.35);
    return safeMerge([sole, heel, vamp, toeCap], true);
  })();

  // Left & Right articulated anatomical legs (pivoted at hip y = 1.45)
  const buildLeg = (xOffset: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 1.45, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.54, 8, 12), skinMat);
    thigh.position.y = -0.34;
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.132, 10, 8), skinMat);
    knee.position.set(0, -0.66, 0.03);
    leg.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.64, 8, 12), skinMat);
    shin.position.y = -0.97;
    shin.castShadow = true;
    leg.add(shin);

    const foot = new THREE.Mesh(monsterFootGeo, skinMat);
    foot.castShadow = true;
    monsterFootMeshes.push(foot);
    leg.add(foot);

    const dressShoe = new THREE.Mesh(dressShoeGeo, shoeMat);
    dressShoe.castShadow = true;
    dressShoe.visible = false;
    dressShoeMeshes.push(dressShoe);
    leg.add(dressShoe);

    return leg;
  };

  const leftLeg = buildLeg(-0.34);
  const rightLeg = buildLeg(0.34);
  bodyGroup.add(leftLeg, rightLeg);

  // 1) Gaunt Original Papa-Pau Lathe Torso (slimmer ribcage & narrow pinched waist)
  const papaTorsoProfile = [
    new THREE.Vector2(0.0, -0.68),
    new THREE.Vector2(0.34, -0.63),
    new THREE.Vector2(0.27, -0.34),
    new THREE.Vector2(0.29, -0.05),
    new THREE.Vector2(0.41, 0.34),
    new THREE.Vector2(0.47, 0.56),
    new THREE.Vector2(0.28, 0.67),
    new THREE.Vector2(0.17, 0.69),
  ];
  const papaTorsoMesh = new THREE.Mesh(new THREE.LatheGeometry(papaTorsoProfile, 16), skinMat);
  papaTorsoMesh.position.y = 2.12;
  papaTorsoMesh.scale.set(1.0, 1, 0.68);
  papaTorsoMesh.castShadow = true;
  bodyGroup.add(papaTorsoMesh);

  // 2) Broad Athletic / Armored Lathe Torso (for suits, bosses, kings, cyber armor)
  const torsoProfile = [
    new THREE.Vector2(0.0, -0.68),
    new THREE.Vector2(0.41, -0.64),
    new THREE.Vector2(0.37, -0.35),
    new THREE.Vector2(0.41, -0.05),
    new THREE.Vector2(0.56, 0.34),
    new THREE.Vector2(0.59, 0.56),
    new THREE.Vector2(0.36, 0.67),
    new THREE.Vector2(0.2, 0.69),
  ];
  const broadTorsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), skinMat);
  broadTorsoMesh.position.y = 2.12;
  broadTorsoMesh.scale.set(1.12, 1, 0.72);
  broadTorsoMesh.castShadow = true;
  broadTorsoMesh.visible = false;
  bodyGroup.add(broadTorsoMesh);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.38, 12), skinMat);
  neck.position.set(0, 2.74, 0.06);
  neck.castShadow = true;
  bodyGroup.add(neck);

  // Jagged Tattered Black Loincloth (tanga preta rasgada matching image_9981b6f6.png)
  const loinclothGeo = (() => {
    const radial = 18;
    const g = new THREE.CylinderGeometry(0.39, 0.56, 0.72, radial, 3, true);
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ang = Math.atan2(x, z);
      const bucket = Math.round(((ang + Math.PI) / (Math.PI * 2)) * radial);
      if (y < -0.15) {
        // Jagged triangular rag hem (longer flap in center front/back)
        const isFrontFlap = z > 0.25 && Math.abs(x) < 0.26;
        const jag = (bucket % 2 === 0 ? -0.26 : 0.18) - (isFrontFlap ? 0.22 : 0);
        pos.setY(i, y + jag);
        pos.setX(i, x * (bucket % 2 === 0 ? 1.05 : 0.94));
      } else if (y > 0.28) {
        // Subtle ragged top waist edge
        pos.setY(i, y + (bucket % 3 === 0 ? 0.06 : -0.04));
      }
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })();
  clothMat.side = THREE.DoubleSide;
  const loincloth = new THREE.Mesh(loinclothGeo, clothMat);
  loincloth.position.y = 1.4;
  loincloth.scale.set(0.98, 1, 0.74);
  loincloth.castShadow = true;
  bodyGroup.add(loincloth);

  // Subtle thin dark rib marks & navel line on Papa-Pau chest (no thick heavy black rings)
  const ribGroup = new THREE.Group();
  for (let r = 0; r < 3; r++) {
    [-0.12, 0.12].forEach((rx) => {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.03), clawMat);
      dash.position.set(rx, 2.38 - r * 0.13, 0.275 - r * 0.025);
      dash.rotation.z = rx < 0 ? 0.12 : -0.12;
      ribGroup.add(dash);
    });
  }
  const navelLine = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.14, 0.025), clawMat);
  navelLine.position.set(0, 1.88, 0.2);
  ribGroup.add(navelLine);
  bodyGroup.add(ribGroup);

  // Sculpted Anatomical Head + Pointed Goblin Ears / Human Ears + Wispy Hair + Modular Eyes & Mouths
  const head = new THREE.Group();
  head.position.set(0, 3.06, 0.12);
  bodyGroup.add(head);

  // Gaunt Angular Papa-Pau Cranium matching image_0186fa72.png
  const papaCraniumGeo = (() => {
    const g = new THREE.SphereGeometry(0.48, 22, 18);
    g.scale(0.86, 1.12, 0.88);
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      // High slightly square-topped forehead
      if (y > 0.22) {
        x *= 0.96;
        if (y > 0.44) y = 0.44 + (y - 0.44) * 0.45;
      }
      // Cheekbones wide around eye/ear line, hollow pinched cheeks below
      if (y > -0.02 && y < 0.16 && Math.abs(x) > 0.25) {
        x *= 1.09;
      } else if (y < -0.04 && y > -0.3) {
        x *= 0.76;
      } else if (y <= -0.3) {
        x *= 0.62;
      }
      // Flatter gaunt front face plane
      if (z > 0.22 && y > -0.34 && y < 0.34) {
        z *= 0.91;
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })();
  const papaCraniumMesh = new THREE.Mesh(papaCraniumGeo, skinMat);
  papaCraniumMesh.castShadow = true;
  head.add(papaCraniumMesh);

  // Smooth Human Cranium (for suited humans, El Rubio, Zeus, General, Exus)
  const craniumGeo = (() => {
    const g = new THREE.SphereGeometry(0.49, 18, 16);
    g.scale(0.92, 1.05, 0.94);
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      if (y < -0.05) {
        const taper = 1.0 - Math.min(0.32, (-y - 0.05) * 0.62);
        x *= taper;
      }
      if (z > 0.24 && y > -0.25 && y < 0.28) {
        z *= 0.93;
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })();
  const humanCraniumMesh = new THREE.Mesh(craniumGeo, skinMat);
  humanCraniumMesh.castShadow = true;
  humanCraniumMesh.visible = false;
  head.add(humanCraniumMesh);

  // Pointed Goblin / Elf Ears (authentic Papa-Pau ears from image_0186fa72.png)
  const pointedEarsGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), skinMat);
    earOuter.scale.set(0.45, 1.0, 0.85);
    earOuter.position.set(side * 0.48, 0.04, -0.01);
    earOuter.rotation.z = -side * 1.18;
    earOuter.rotation.y = side * 0.18;
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 4), innerEarMat);
    earInner.scale.set(0.35, 1.0, 0.6);
    earInner.position.set(side * 0.47, 0.04, 0.03);
    earInner.rotation.z = -side * 1.18;
    earInner.rotation.y = side * 0.18;
    pointedEarsGroup.add(earOuter, earInner);
  });
  head.add(pointedEarsGroup);

  // Round Human Ears (for non-monster skins)
  const roundEarsGroup = new THREE.Group();
  [-0.45, 0.45].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), skinMat);
    ear.scale.set(0.45, 1.25, 0.72);
    ear.position.set(ex, 0.04, -0.02);
    roundEarsGroup.add(ear);
  });
  roundEarsGroup.visible = false;
  head.add(roundEarsGroup);

  // Sharp angular Papa-Pau nose ridge
  const papaNoseMesh = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.17, 4), skinMat);
  papaNoseMesh.scale.set(0.7, 1.0, 1.15);
  papaNoseMesh.rotation.x = 0.28;
  papaNoseMesh.position.set(0, -0.01, 0.42);
  head.add(papaNoseMesh);

  // Sparse wispy black stray hairs on top of Papa-Pau skull
  const hairSpikesGroup = new THREE.Group();
  [
    [-0.24, 0.49, 0.04, 0.38, 0.12],
    [-0.16, 0.54, -0.02, 0.22, -0.08],
    [-0.08, 0.56, 0.06, 0.12, 0.14],
    [0.0, 0.57, 0.01, -0.04, -0.05],
    [0.09, 0.56, 0.07, -0.15, 0.1],
    [0.18, 0.54, -0.04, -0.25, -0.12],
    [0.25, 0.49, 0.05, -0.4, 0.15],
    [-0.11, 0.53, -0.12, 0.18, -0.22],
    [0.13, 0.53, -0.11, -0.18, -0.2],
  ].forEach(([hx, hy, hz, rz, rx]) => {
    const wisp = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.014, 0.19, 5), facialHairMat);
    wisp.position.set(hx, hy, hz);
    wisp.rotation.z = rz;
    wisp.rotation.x = rx;
    hairSpikesGroup.add(wisp);
  });
  head.add(hairSpikesGroup);

  // Giant wide circular eyes with eerie glowing rim + cream-yellow sclera + giant round black pupils
  const monsterEyesGroup = new THREE.Group();
  [-0.185, 0.185].forEach((ex) => {
    const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.024, 8, 22), eyeMat);
    rimGlow.position.set(ex, 0.12, 0.365);
    monsterEyesGroup.add(rimGlow);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), papaScleraMat);
    eyeball.scale.set(1.0, 1.0, 0.42);
    eyeball.position.set(ex, 0.12, 0.365);
    monsterEyesGroup.add(eyeball);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), pupilMat);
    pupil.scale.set(1.0, 1.0, 0.42);
    pupil.position.set(ex * 0.9, 0.125, 0.398);
    monsterEyesGroup.add(pupil);
  });
  head.add(monsterEyesGroup);

  // Clean recessed human eyes with sclera, iris, pupil, and upper eyelid
  const humanEyesGroup = new THREE.Group();
  [-0.18, 0.18].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), scleraMat);
    sclera.scale.set(1.25, 0.72, 0.45);
    sclera.position.set(ex, 0.13, 0.395);
    humanEyesGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), eyeMat);
    iris.scale.set(1, 1, 0.5);
    iris.position.set(ex, 0.13, 0.418);
    humanEyesGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pupilMat);
    pupil.position.set(ex, 0.13, 0.432);
    humanEyesGroup.add(pupil);

    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.026, 0.045), facialHairMat);
    lash.position.set(ex, 0.185, 0.415);
    humanEyesGroup.add(lash);
  });
  humanEyesGroup.visible = false;
  head.add(humanEyesGroup);

  // Exu Caveira dark skull eye sockets + glowing pupils
  const skullEyesGroup = new THREE.Group();
  [-0.19, 0.19].forEach((ex) => {
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.06, 14), skullCavityMat);
    socket.rotation.x = Math.PI / 2;
    socket.position.set(ex, 0.13, 0.395);
    skullEyesGroup.add(socket);

    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), eyeMat);
    ember.position.set(ex, 0.13, 0.415);
    skullEyesGroup.add(ember);
  });
  skullEyesGroup.visible = false;
  head.add(skullEyesGroup);

  // Authentic Papa-Pau Mouth: Plump Bright-Red O-Lips + Gaping Cavity + Dripping White Drool (NO fangs)
  const monsterMawGroup = new THREE.Group();
  const mouthCavity = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), pupilMat);
  mouthCavity.scale.set(0.9, 1.32, 1.0);
  mouthCavity.position.set(0, -0.22, 0.375);
  monsterMawGroup.add(mouthCavity);

  // Upper crimson plump lip arch
  const upperLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.046, 10, 18, Math.PI * 1.15),
    mawMat,
  );
  upperLip.rotation.z = -Math.PI * 0.075;
  upperLip.scale.set(0.95, 1.22, 0.85);
  upperLip.position.set(0, -0.205, 0.382);
  monsterMawGroup.add(upperLip);

  // Subtle white saliva highlight above upper lip (from image_0186fa72.png)
  const upperFoam = new THREE.Mesh(
    new THREE.TorusGeometry(0.175, 0.018, 6, 14, Math.PI * 0.78),
    toothMat,
  );
  upperFoam.rotation.z = Math.PI * 0.11;
  upperFoam.position.set(0, -0.19, 0.378);
  monsterMawGroup.add(upperFoam);

  // Articulated lower lip + dripping white drool attached to jaw
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.24, 0.35);
  monsterMawGroup.add(jaw);

  const lowerLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.135, 0.045, 10, 18, Math.PI * 1.05),
    mawMat,
  );
  lowerLip.rotation.z = Math.PI * 0.975;
  lowerLip.scale.set(0.95, 1.18, 0.85);
  lowerLip.position.set(0, 0.015, 0.032);
  jaw.add(lowerLip);

  // White drool / saliva pool & dripping strands
  const droolPool = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), toothMat);
  droolPool.scale.set(1.25, 0.85, 0.55);
  droolPool.position.set(0, -0.075, 0.068);
  jaw.add(droolPool);

  [
    [-0.065, -0.15, 0.068, 0.022, 0.11],
    [0.0, -0.185, 0.072, 0.028, 0.17],
    [0.062, -0.16, 0.068, 0.024, 0.13],
    [0.025, -0.24, 0.07, 0.014, 0.06],
  ].forEach(([dx, dy, dz, rad, len]) => {
    const drop = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 4, 6), toothMat);
    drop.position.set(dx, dy, dz);
    jaw.add(drop);
  });
  head.add(monsterMawGroup);

  // Clean human sculpted nose, lips & handlebar mustache
  const humanFaceGroup = new THREE.Group();
  const noseHint = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), skinMat);
  noseHint.rotation.x = 0.25;
  noseHint.position.set(0, 0.01, 0.45);
  const mouthLine = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.16, 4, 8), humanMouthMat);
  mouthLine.rotation.z = Math.PI / 2;
  mouthLine.position.set(0, -0.21, 0.41);

  const mustacheGeo = (() => {
    const l = new THREE.CapsuleGeometry(0.03, 0.14, 5, 8);
    l.rotateZ(Math.PI * 0.42);
    l.translate(-0.08, -0.13, 0.425);
    const r = new THREE.CapsuleGeometry(0.03, 0.14, 5, 8);
    r.rotateZ(-Math.PI * 0.42);
    r.translate(0.08, -0.13, 0.425);
    return safeMerge([l, r], true);
  })();
  const mustacheMesh = new THREE.Mesh(mustacheGeo, facialHairMat);
  humanFaceGroup.add(noseHint, mouthLine, mustacheMesh);
  humanFaceGroup.visible = false;
  head.add(humanFaceGroup);

  // Exu Caveira crisp recessed skull grin
  const skullSmileGroup = new THREE.Group();
  const skullJawCavity = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.13, 0.05), skullCavityMat);
  skullJawCavity.position.set(0, -0.2, 0.402);
  skullSmileGroup.add(skullJawCavity);
  [-0.14, -0.05, 0.05, 0.14].forEach((sx) => {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.105, 0.05), toothMat);
    tooth.position.set(sx, -0.2, 0.415);
    skullSmileGroup.add(tooth);
  });
  const skullNose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 3), skullCavityMat);
  skullNose.position.set(0, -0.03, 0.425);
  skullSmileGroup.add(skullNose);
  skullSmileGroup.visible = false;
  head.add(skullSmileGroup);

  const clawGroups: THREE.Group[] = [];
  const handGroups: THREE.Group[] = [];

  // Articulated Arms + Deltoid Shoulders + Elbows + Claws + Multi-finger Human Hands
  const buildArm = (xOffset: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 2.55, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), skinMat);
    shoulder.position.y = -0.02;
    shoulder.castShadow = true;
    arm.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.62, 8, 12), skinMat);
    upper.position.y = -0.35;
    upper.castShadow = true;
    arm.add(upper);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.108, 8, 8), skinMat);
    elbow.position.set(0, -0.68, 0.05);
    arm.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.62, 8, 12), skinMat);
    forearm.position.set(0, -0.92, 0.22);
    forearm.rotation.x = -0.45;
    forearm.castShadow = true;
    arm.add(forearm);

    const claws = new THREE.Group();
    const palmP = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.11), skinMat);
    palmP.position.set(0, -1.23, 0.36);
    palmP.rotation.x = -0.45;
    claws.add(palmP);
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.22, 6), skinMat);
      claw.position.set(c * 0.058, -1.34, 0.43);
      claw.rotation.x = Math.PI * 0.85;
      claws.add(claw);
    }
    clawGroups.push(claws);
    arm.add(claws);

    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.14), skinMat);
    palm.position.set(0, -1.23, 0.37);
    palm.rotation.x = -0.45;
    palm.castShadow = true;
    hand.add(palm);
    for (let f = -1.5; f <= 1.5; f += 1) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.08, 4, 6), skinMat);
      finger.position.set(f * 0.042, -1.33, 0.42);
      finger.rotation.x = -0.25;
      hand.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.07, 4, 6), skinMat);
    thumb.position.set(xOffset < 0 ? 0.1 : -0.1, -1.25, 0.44);
    thumb.rotation.z = xOffset < 0 ? -0.55 : 0.55;
    hand.add(thumb);

    hand.visible = false;
    handGroups.push(hand);
    arm.add(hand);

    return arm;
  };

  const leftArm = buildArm(-0.74);
  const rightArm = buildArm(0.74);
  bodyGroup.add(leftArm, rightArm);

  // Weapon Mount (visible in Phase 2+ & Multiplayer)
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0.08, -1.05, 0.38);
  weaponMount.rotation.x = 0.35;
  weaponMount.visible = false;
  rightArm.add(weaponMount);

  const offhandWeaponMount = new THREE.Group();
  offhandWeaponMount.position.set(-0.08, -1.05, 0.38);
  offhandWeaponMount.rotation.x = 0.35;
  offhandWeaponMount.visible = false;
  leftArm.add(offhandWeaponMount);

  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x526176, metalness: 0.88, roughness: 0.21 });
  const gunDark = new THREE.MeshStandardMaterial({ color: 0x0e1525, metalness: 0.82, roughness: 0.27 });
  const gunGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.92, roughness: 0.16 });
  const gunWood = new THREE.MeshStandardMaterial({ color: 0x7c3a13, metalness: 0.08, roughness: 0.56 });

  const glowMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getGlowMat = (colorCss: string): THREE.MeshStandardMaterial => {
    let mat = glowMatCache.get(colorCss);
    if (!mat) {
      const hex = new THREE.Color(colorCss).getHex();
      mat = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 1.45,
        metalness: 0.35,
        roughness: 0.22,
      });
      glowMatCache.set(colorCss, mat);
    }
    return mat;
  };

  const weaponMats = createWeaponMaterialKit({
    gunMetal,
    gunDark,
    gunGold,
    gunWood,
    getGlowMat,
    brushedMetalBump: rigTextures?.metalBump,
    polymerBump: rigTextures?.fabricBump,
  });

  const weaponMeshes: Array<THREE.Group | null> = new Array(WEAPONS.length).fill(null);
  const weaponSpinGroups = new Map<number, THREE.Group>();

  const ensureWeaponMesh = (idx: number): THREE.Group | null => {
    if (idx < 0 || idx >= WEAPONS.length) return null;
    const existing = weaponMeshes[idx];
    if (existing) return existing;
    const w = WEAPONS[idx];
    const { group: wm, spinGroup } = buildWeapon3DModel(w, weaponMats);
    wm.visible = false;
    if (spinGroup) {
      weaponSpinGroups.set(idx, spinGroup);
    }
    weaponMeshes[idx] = wm;
    weaponMount.add(wm);
    return wm;
  };
  // Build only the starting weapon upfront; other 59 weapons build lazily on equip
  const initialWm = ensureWeaponMesh(0);
  if (initialWm) initialWm.visible = true;

  const kratosWeaponMeshes = new Map<string, THREE.Group>();
  const ensureKratosWeaponVisual = (kId: KratosWeaponId, lvl: number): THREE.Group => {
    const safeLvl = Math.max(1, Math.floor(lvl || 1));
    const key = `${kId}_${safeLvl}`;
    let main = kratosWeaponMeshes.get(key);
    if (!main) {
      main = buildKratosWeapon3DModel(kId, safeLvl, weaponMats);
      main.visible = false;
      weaponMount.add(main);
      if (kId === 'blades_of_chaos') {
        const off = buildKratosWeapon3DModel(kId, safeLvl, weaponMats);
        offhandWeaponMount.add(off);
        // Tie lifecycle together by ensuring visibility mirrors on offhandWeaponMount; store single entry on main
        const wrap = new THREE.Group();
        wrap.visible = false;
        // Move off into wrap inside offhandWeaponMount? Easier: clear offhandWeaponMount when syncing!
        offhandWeaponMount.remove(off);
        const offHolder = new THREE.Group();
        offHolder.add(off);
        offhandWeaponMount.add(offHolder);
        // Attach a proxy reference on main.userData so we can toggle exact level offhand!
        main.userData.offhand = offHolder;
        offHolder.visible = false;
      }
      kratosWeaponMeshes.set(key, main);
    }
    return main;
  };

  // --- Skin Modular Accessories ---
  const suitMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c0c0e,
    roughness: 0.62,
    metalness: 0.08,
    bumpMap: rigTextures?.fabricBump ?? null,
    bumpScale: rigTextures?.fabricBump ? 0.018 : 0,
  });
  const shirtMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
    bumpMap: rigTextures?.fabricBump ?? null,
    bumpScale: rigTextures?.fabricBump ? 0.01 : 0,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.28,
    metalness: 0.15,
  });
  const hatMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c0c0e,
    roughness: 0.6,
    metalness: 0.08,
    bumpMap: rigTextures?.fabricBump ?? null,
    bumpScale: rigTextures?.fabricBump ? 0.014 : 0,
  });
  const hatBandMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.94,
    roughness: 0.14,
    envMapIntensity: 1.35,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    metalness: 0.85,
    roughness: 0.08,
    envMapIntensity: 1.4,
  });
  const blondeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.52 });
  const beardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });

  // Tailored Suit outfit (sculpted jacket + notched lapels + buttons + collar + Windsor tie + sleeves + trousers)
  const suitGroup = new THREE.Group();
  const suitJacketProfile = [
    new THREE.Vector2(0.0, -0.7),
    new THREE.Vector2(0.54, -0.68),
    new THREE.Vector2(0.46, -0.25),
    new THREE.Vector2(0.49, 0.0),
    new THREE.Vector2(0.64, 0.42),
    new THREE.Vector2(0.64, 0.62),
    new THREE.Vector2(0.34, 0.69),
  ];
  const suitJacket = new THREE.Mesh(new THREE.LatheGeometry(suitJacketProfile, 18), suitMat);
  suitJacket.position.y = 2.08;
  suitJacket.scale.set(1.16, 1, 0.78);
  suitJacket.castShadow = true;

  // Tailored blazer lapels & brass buttons attached as children of suitJacket
  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.08), suitMat);
    lapel.position.set(side * 0.2, 0.28, 0.56);
    lapel.rotation.z = side * 0.26;
    suitJacket.add(lapel);
  });
  [0.05, -0.18].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 10), goldTrimMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, 0.61);
    suitJacket.add(btn);
  });

  const suitShirt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.0, 0.14), shirtMat);
  suitShirt.position.set(0, 2.24, 0.42);
  [-1, 1].forEach((side) => {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.12), shirtMat);
    collar.position.set(side * 0.11, 0.47, 0.04);
    collar.rotation.z = side * -0.45;
    suitShirt.add(collar);
  });

  const suitTie = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.88, 4), tieMat);
  suitTie.rotation.x = Math.PI;
  suitTie.scale.set(1.0, 1.0, 0.38);
  suitTie.position.set(0, 2.15, 0.5);
  const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.08), tieMat);
  tieKnot.position.set(0, 0.42, 0.01);
  suitTie.add(tieKnot);

  const suitPocket = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 3), tieMat);
  suitPocket.scale.set(1.2, 1.0, 0.35);
  suitPocket.position.set(0.34, 2.44, 0.46);
  suitGroup.add(suitJacket, suitShirt, suitTie, suitPocket);

  const buildSuitSleeve = (): THREE.Group => {
    const sleeve = new THREE.Group();
    const shoulderPad = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), suitMat);
    shoulderPad.scale.set(1.05, 0.85, 1.05);
    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.17, 0.72, 12), suitMat);
    upperSleeve.position.y = -0.35;
    upperSleeve.castShadow = true;
    const foreSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.142, 0.66, 12), suitMat);
    foreSleeve.position.set(0, -0.89, 0.21);
    foreSleeve.rotation.x = -0.45;
    foreSleeve.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.144, 0.11, 12), shirtMat);
    cuff.position.set(0, -1.16, 0.33);
    cuff.rotation.x = -0.45;
    sleeve.add(shoulderPad, upperSleeve, foreSleeve, cuff);
    return sleeve;
  };

  const sleeveL = buildSuitSleeve();
  leftArm.add(sleeveL);
  const sleeveR = buildSuitSleeve();
  rightArm.add(sleeveR);
  const pantL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.175, 1.28, 12), suitMat);
  pantL.position.y = -0.68;
  leftLeg.add(pantL);
  const pantR = pantL.clone();
  rightLeg.add(pantR);
  suitGroup.visible = false;
  sleeveL.visible = false;
  sleeveR.visible = false;
  pantL.visible = false;
  pantR.visible = false;
  bodyGroup.add(suitGroup);

  // Sync arm/leg overlays with suitGroup visibility cleanly via proxy
  const updateSuitAttachmentVisibility = (visible: boolean) => {
    suitJacket.visible = visible;
    suitShirt.visible = visible;
    suitPocket.visible = visible;
    sleeveL.visible = visible;
    sleeveR.visible = visible;
    pantL.visible = visible;
    pantR.visible = visible;
  };
  Object.defineProperty(suitGroup, 'visible', {
    get() {
      return suitJacket.visible;
    },
    set(val: boolean) {
      updateSuitAttachmentVisibility(val);
    },
  });
  updateSuitAttachmentVisibility(false);
  suitTie.visible = false;

  // Heavy Gold Chain Necklace (for El Rubio / open-shirt bosses)
  const goldChainMesh = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 20), goldTrimMat);
  goldChainMesh.rotation.x = Math.PI * 0.46;
  goldChainMesh.position.set(0, 2.58, 0.24);
  goldChainMesh.visible = false;
  bodyGroup.add(goldChainMesh);

  // Golden-Knobbed Cane held in left hand (Exu Bolinha / Zé Pilintra / Barão)
  const caneGroup = new THREE.Group();
  caneGroup.position.set(-0.04, -1.26, 0.4);
  const caneShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.03, 1.35, 10),
    new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.14, metalness: 0.72 }),
  );
  caneShaft.position.y = -0.58;
  const caneFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.12, 8), goldTrimMat);
  caneFerrule.position.y = -1.22;
  const caneCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.08, 8), tieMat);
  caneCollar.position.y = 0.05;
  const caneKnob = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), goldTrimMat);
  caneKnob.position.y = 0.14;
  caneGroup.add(caneShaft, caneFerrule, caneCollar, caneKnob);
  caneGroup.visible = false;
  leftArm.add(caneGroup);

  // Aviator / Designer Sunglasses — glossy physical lenses & gold wire rims
  const glassesGroup = new THREE.Group();
  [-0.2, 0.2].forEach((lx) => {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.04, 14), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.scale.set(1.15, 1.0, 0.85);
    lens.position.set(lx, 0.13, 0.475);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.015, 6, 16), goldTrimMat);
    rim.scale.set(1.12, 0.85, 1.0);
    rim.position.set(lx, 0.13, 0.48);
    glassesGroup.add(lens, rim);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.04), goldTrimMat);
  bridge.position.set(0, 0.17, 0.485);
  const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.52), goldTrimMat);
  templeL.position.set(-0.42, 0.16, 0.22);
  const templeR = templeL.clone();
  templeR.position.x = 0.42;
  glassesGroup.add(bridge, templeL, templeR);
  glassesGroup.visible = false;
  head.add(glassesGroup);

  // Sculpted Lathe Fedora Hat with pinched crown & curved brim (level & seated cleanly)
  const fedoraGroup = new THREE.Group();
  const fedoraBrimPts = [
    new THREE.Vector2(0.42, 0.02),
    new THREE.Vector2(0.68, 0.01),
    new THREE.Vector2(0.84, 0.045),
    new THREE.Vector2(0.86, 0.065),
    new THREE.Vector2(0.68, 0.03),
    new THREE.Vector2(0.42, 0.04),
  ];
  const hatBrim = new THREE.Mesh(new THREE.LatheGeometry(fedoraBrimPts, 24), hatMat);
  hatBrim.position.set(0, 0.29, 0);
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.52, 0.46, 18), hatMat);
  hatCrown.position.set(0, 0.55, 0);
  const hatPinch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.72), hatMat);
  hatPinch.position.set(0, 0.76, 0);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.515, 0.535, 0.11, 18), hatBandMat);
  hatBand.position.set(0, 0.37, 0);
  fedoraGroup.add(hatBrim, hatCrown, hatPinch, hatBand);
  fedoraGroup.visible = false;
  head.add(fedoraGroup);

  // El Rubio Swept Blonde Hair + Layered Side Locks
  const blondeHairGroup = new THREE.Group();
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), blondeMat);
  hairTop.scale.set(1.02, 0.75, 1.08);
  hairTop.position.set(0, 0.34, -0.02);
  const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.56, 12, 1, false, Math.PI * 0.6, Math.PI * 0.8), blondeMat);
  hairBack.position.set(0, 0.14, -0.06);
  blondeHairGroup.add(hairTop, hairBack);
  blondeHairGroup.visible = false;
  head.add(blondeHairGroup);

  // Customizer Hairstyles (shared blondeMat tinted by hairCss)
  const customHairSweptGroup = new THREE.Group();
  const cSweptCap = new THREE.Mesh(new THREE.SphereGeometry(0.51, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), blondeMat);
  cSweptCap.scale.set(1.0, 0.78, 1.05);
  cSweptCap.position.set(0, 0.25, -0.02);
  const cSweptQuiff = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.26, 5, 8), blondeMat);
  cSweptQuiff.rotation.z = Math.PI / 2;
  cSweptQuiff.position.set(0, 0.44, 0.24);
  customHairSweptGroup.add(cSweptCap, cSweptQuiff);
  customHairSweptGroup.visible = false;
  head.add(customHairSweptGroup);

  const customHairLongBackGroup = new THREE.Group();
  const cLongTop = new THREE.Mesh(new THREE.SphereGeometry(0.51, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), blondeMat);
  cLongTop.scale.set(1.02, 0.76, 1.06);
  cLongTop.position.set(0, 0.26, -0.02);
  const cLongCurtain = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.56, 0.78, 12, 1, false, Math.PI * 0.55, Math.PI * 0.9), blondeMat);
  cLongCurtain.position.set(0, -0.02, -0.08);
  customHairLongBackGroup.add(cLongTop, cLongCurtain);
  customHairLongBackGroup.visible = false;
  head.add(customHairLongBackGroup);

  const customHairAfroGroup = new THREE.Group();
  const cAfroDome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 14), blondeMat);
  cAfroDome.scale.set(1.05, 0.96, 1.04);
  cAfroDome.position.set(0, 0.34, -0.06);
  customHairAfroGroup.add(cAfroDome);
  customHairAfroGroup.visible = false;
  head.add(customHairAfroGroup);

  const customHairMohawkGroup = new THREE.Group();
  for (let m = 0; m < 5; m++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.34, 0.18), blondeMat);
    fin.position.set(0, 0.54 - m * 0.04, 0.22 - m * 0.16);
    fin.rotation.x = -0.22 + m * 0.14;
    customHairMohawkGroup.add(fin);
  }
  customHairMohawkGroup.visible = false;
  head.add(customHairMohawkGroup);

  // Pleated Mystic Cape with collar clasp
  const capeGroup = new THREE.Group();
  const capeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 1.08, 2.38, 14, 1, true, Math.PI * 0.62, Math.PI * 0.76), hatMat);
  capeMesh.position.set(0, 1.68, -0.14);
  capeMesh.rotation.x = 0.16;
  capeMesh.material.side = THREE.DoubleSide;
  const capeClasp = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 6, 16), goldTrimMat);
  capeClasp.rotation.x = Math.PI / 2;
  capeClasp.position.set(0, 2.74, 0.04);
  capeGroup.add(capeMesh, capeClasp);
  capeGroup.visible = false;
  bodyGroup.add(capeGroup);

  // Corvo #67 Sculpted Beak, Brow & Swept Feather Crest (head attachment)
  const crowBeakMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.28, metalness: 0.38 });
  const crowGroup = new THREE.Group();
  const crowBeakUpper = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.66, 8), crowBeakMat);
  crowBeakUpper.rotation.x = Math.PI * 0.54;
  crowBeakUpper.scale.set(0.85, 1, 0.65);
  crowBeakUpper.position.set(0, -0.01, 0.68);
  const crowBeakLower = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 8), crowBeakMat);
  crowBeakLower.rotation.x = Math.PI * 0.48;
  crowBeakLower.position.set(0, -0.11, 0.58);
  [-0.2, 0.2].forEach((bx) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.055, 0.12), suitMat);
    brow.position.set(bx, 0.24, 0.42);
    brow.rotation.z = bx < 0 ? -0.22 : 0.22;
    crowGroup.add(brow);
  });
  for (let i = 0; i < 4; i++) {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44 - i * 0.06, 5), suitMat);
    crest.position.set(0, 0.64 - i * 0.08, -0.06 - i * 0.12);
    crest.rotation.x = -0.45 - i * 0.12;
    crowGroup.add(crest);
  }
  crowGroup.add(crowBeakUpper, crowBeakLower);
  crowGroup.visible = false;
  head.add(crowGroup);

  // Corvo #67 Lakers Jersey + Shorts + Sneakers (1:1 match with createLakersCrowRig)
  const crowBodyGroup = new THREE.Group();
  let crowJerseyTexMesh: THREE.Mesh | null = null;
  if (rigTextures?.jerseyTex) {
    const jerseyTexMat = new THREE.MeshStandardMaterial({
      map: rigTextures.jerseyTex,
      roughness: 0.55,
      metalness: 0.05,
    });
    crowJerseyTexMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.49, 1.32, 18), jerseyTexMat);
    crowJerseyTexMesh.position.y = 2.18;
    crowJerseyTexMesh.rotation.y = -Math.PI / 2;
    crowJerseyTexMesh.scale.set(1.06, 1, 0.78);
    crowJerseyTexMesh.castShadow = true;
    crowBodyGroup.add(crowJerseyTexMesh);
  }
  const crowJerseySolidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.49, 1.32, 18), suitMat);
  crowJerseySolidMesh.position.y = 2.18;
  crowJerseySolidMesh.scale.set(1.06, 1, 0.78);
  crowJerseySolidMesh.castShadow = true;
  crowBodyGroup.add(crowJerseySolidMesh);

  const crowShorts = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.57, 0.58, 14), suitMat);
  crowShorts.position.y = 1.4;
  crowShorts.scale.set(1.04, 1, 0.8);
  crowShorts.castShadow = true;
  crowBodyGroup.add(crowShorts);

  const crowLegShortL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.54, 10), suitMat);
  crowLegShortL.position.y = -0.28;
  const crowLegShortR = crowLegShortL.clone();
  const crowSneakerL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.48), suitMat);
  crowSneakerL.position.set(0, -1.34, 0.1);
  const crowSoleL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.5), goldTrimMat);
  crowSoleL.position.set(0, -1.43, 0.1);
  const crowSneakerR = crowSneakerL.clone();
  const crowSoleR = crowSoleL.clone();
  leftLeg.add(crowLegShortL, crowSneakerL, crowSoleL);
  rightLeg.add(crowLegShortR, crowSneakerR, crowSoleR);

  const updateCrowBodyVisibility = (visible: boolean) => {
    crowJerseySolidMesh.visible = visible;
    if (crowJerseyTexMesh) crowJerseyTexMesh.visible = false;
    crowShorts.visible = visible;
    crowLegShortL.visible = visible;
    crowLegShortR.visible = visible;
    crowSneakerL.visible = visible;
    crowSoleL.visible = visible;
    crowSneakerR.visible = visible;
    crowSoleR.visible = visible;
  };
  Object.defineProperty(crowBodyGroup, 'visible', {
    get() {
      return crowShorts.visible;
    },
    set(val: boolean) {
      updateCrowBodyVisibility(val);
    },
  });
  updateCrowBodyVisibility(false);
  bodyGroup.add(crowBodyGroup);

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.55,
  });
  const armorMat = new THREE.MeshPhysicalMaterial({
    color: 0x334155,
    roughness: 0.34,
    metalness: 0.72,
    bumpMap: rigTextures?.metalBump ?? null,
    bumpScale: rigTextures?.metalBump ? 0.015 : 0,
  });

  // Zeus & Olympian Gods Robe + Gold Sash + Spherical Pauldrons + White Back Hair
  const olympianRobeGroup = new THREE.Group();
  const olymRobeProfile = [
    new THREE.Vector2(0.88, 0.0),
    new THREE.Vector2(0.7, 0.65),
    new THREE.Vector2(0.49, 1.35),
    new THREE.Vector2(0.6, 2.05),
    new THREE.Vector2(0.45, 2.55),
  ];
  const olymRobe = new THREE.Mesh(new THREE.LatheGeometry(olymRobeProfile, 18), suitMat);
  olymRobe.position.y = 0.08;
  olymRobe.scale.set(1.04, 1.0, 0.78);
  olymRobe.castShadow = true;
  const olymSash = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 0.78), accentMat);
  olymSash.position.set(0, 2.25, 0.02);
  olymSash.rotation.z = 0.36;
  [-0.78, 0.78].forEach((px) => {
    const pld = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), accentMat);
    pld.scale.set(1.15, 0.75, 1.0);
    pld.position.set(px, 2.6, 0);
    olympianRobeGroup.add(pld);
  });
  const olymHairBack = new THREE.Mesh(new THREE.SphereGeometry(0.53, 14, 12), beardMat);
  olymHairBack.position.set(0, 3.16, -0.06);
  olympianRobeGroup.add(olymRobe, olymSash, olymHairBack);
  olympianRobeGroup.visible = false;
  bodyGroup.add(olympianRobeGroup);

  // Orbiting Storm / Cosmic Halo behind back (Zeus / Cosmic Emperor)
  const stormHaloGroup = new THREE.Group();
  stormHaloGroup.position.set(0, 2.48, -0.45);
  const stormRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.08, 8, 28), accentMat);
  stormHaloGroup.add(stormRing);
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldTrimMat);
    spark.position.set(Math.cos(a) * 1.38, Math.sin(a) * 1.38, 0);
    stormHaloGroup.add(spark);
  }
  stormHaloGroup.visible = false;
  bodyGroup.add(stormHaloGroup);

  // General Comandante Gear (Sam Browne belt, gold epaulets, medals, boots & optional shoulder rocket pods)
  const generalGearGroup = new THREE.Group();
  const genBelt = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.84), shoeMat);
  genBelt.position.y = 1.62;
  const genBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 0.08), goldTrimMat);
  genBuckle.position.set(0, 1.62, 0.44);
  generalGearGroup.add(genBelt, genBuckle);
  [-0.66, 0.66].forEach((ex) => {
    const epaulet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.34), goldTrimMat);
    epaulet.position.set(ex, 2.66, 0);
    generalGearGroup.add(epaulet);
  });
  for (let m = -1; m <= 1; m++) {
    const medal = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.06), m === 0 ? hatBandMat : goldTrimMat);
    medal.position.set(0.24 + m * 0.14, 2.34, 0.5);
    generalGearGroup.add(medal);
  }
  const generalPodsGroup = new THREE.Group();
  [-0.78, 0.78].forEach((px) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.62), gunMetal);
    pod.position.set(px, 2.8, 0.05);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8), accentMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(px, 2.8, 0.38);
    generalPodsGroup.add(pod, tube);
  });
  generalPodsGroup.visible = false;
  generalGearGroup.add(generalPodsGroup);
  generalGearGroup.visible = false;
  bodyGroup.add(generalGearGroup);

  // Kaiju / Reptilian Dragon Assembly (snout + lower jaw + chest plates + dorsal spines + tail)
  const kaijuGroup = new THREE.Group();
  const kaijuSnout = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.62), skinMat);
  kaijuSnout.position.set(0, 3.06, 0.45);
  const kaijuJaw = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.56), armorMat);
  kaijuJaw.position.set(0, 2.84, 0.48);
  kaijuJaw.rotation.x = 0.12;
  kaijuGroup.add(kaijuSnout, kaijuJaw);
  for (let p = 0; p < 4; p++) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.86 - p * 0.06, 0.22, 0.18), armorMat);
    plate.position.set(0, 1.56 + p * 0.28, 0.38 - p * 0.02);
    kaijuGroup.add(plate);
  }
  const kaijuTail = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.65, 8), skinMat);
  kaijuTail.rotation.x = -Math.PI * 0.42;
  kaijuTail.position.set(0, 0.9, -0.95);
  kaijuGroup.add(kaijuTail);
  kaijuGroup.visible = false;
  bodyGroup.add(kaijuGroup);

  // Magma Titan / Crystal Golem Core & Rocky Pauldrons
  const titanCoreGroup = new THREE.Group();
  const titanChestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 1), accentMat);
  titanChestCore.position.set(0, 2.18, 0.44);
  titanCoreGroup.add(titanChestCore);
  [-0.8, 0.8].forEach((px) => {
    const pld = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), armorMat);
    pld.position.set(px, 2.58, 0.04);
    titanCoreGroup.add(pld);
  });
  const titanGauntL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), accentMat);
  titanGauntL.position.set(0, -1.24, 0.36);
  const titanGauntR = titanGauntL.clone();
  leftArm.add(titanGauntL);
  rightArm.add(titanGauntR);
  const updateTitanVis = (v: boolean) => {
    titanChestCore.visible = v;
    titanCoreGroup.children.forEach((ch) => (ch.visible = v));
    titanGauntL.visible = v;
    titanGauntR.visible = v;
  };
  Object.defineProperty(titanCoreGroup, 'visible', {
    get() {
      return titanChestCore.visible;
    },
    set(val: boolean) {
      updateTitanVis(val);
    },
  });
  updateTitanVis(false);
  bodyGroup.add(titanCoreGroup);

  // Cosmic Emperor Imperial Robe + High Collar + Chest Core + Angled Pauldrons
  const cosmicEmperorGroup = new THREE.Group();
  const cosRobe = new THREE.Mesh(new THREE.LatheGeometry(olymRobeProfile, 16), armorMat);
  cosRobe.position.y = 0.08;
  cosRobe.scale.set(1.06, 1.0, 0.78);
  const cosCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.62, 0.28, 10, 1, true, Math.PI * 0.4, Math.PI * 1.2),
    goldTrimMat,
  );
  cosCollar.position.set(0, 2.75, -0.04);
  const cosCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), accentMat);
  cosCore.position.set(0, 2.22, 0.46);
  cosmicEmperorGroup.add(cosRobe, cosCollar, cosCore);
  [-0.8, 0.8].forEach((px) => {
    const pld = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.5, 6), goldTrimMat);
    pld.position.set(px, 2.68, 0);
    pld.rotation.z = px < 0 ? 0.72 : -0.72;
    cosmicEmperorGroup.add(pld);
  });
  cosmicEmperorGroup.visible = false;
  bodyGroup.add(cosmicEmperorGroup);

  // Beast Alpha (Wolf/Jackal Snout + Fur Ruff + Pointed Beast Ears + Tail)
  const beastAlphaGroup = new THREE.Group();
  const beastRuff = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.56, 10), armorMat);
  beastRuff.rotation.x = Math.PI;
  beastRuff.position.set(0, 2.52, 0);
  const beastSnout = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.25, 0.48, 8), skinMat);
  beastSnout.rotation.x = Math.PI / 2;
  beastSnout.position.set(0, 2.98, 0.54);
  const beastTail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.92, 6), armorMat);
  beastTail.rotation.x = -Math.PI * 0.65;
  beastTail.position.set(0, 1.15, -0.68);
  [-0.24, 0.24].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 5), skinMat);
    ear.position.set(ex * 1.35, 3.62, 0.05);
    ear.rotation.z = ex < 0 ? 0.28 : -0.28;
    beastAlphaGroup.add(ear);
  });
  beastAlphaGroup.add(beastRuff, beastSnout, beastTail);
  beastAlphaGroup.visible = false;
  bodyGroup.add(beastAlphaGroup);

  // Cyber Armor / Mecha Assembly (Armored Chestplate + Reactor + Pauldrons + Bracers + Greaves)
  const cyberArmorGroup = new THREE.Group();
  const cyChest = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.96, 0.78), armorMat);
  cyChest.position.set(0, 2.18, 0.02);
  cyChest.castShadow = true;
  const cyReactor = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), accentMat);
  cyReactor.position.set(0, 2.26, 0.42);
  const cyWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.52, 10), armorMat);
  cyWaist.position.set(0, 1.48, 0);
  cyWaist.scale.set(1.06, 1, 0.78);
  cyberArmorGroup.add(cyChest, cyReactor, cyWaist);
  [-0.78, 0.78].forEach((px) => {
    const pld = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.48), armorMat);
    pld.position.set(px, 2.6, 0);
    pld.rotation.z = px < 0 ? 0.18 : -0.18;
    cyberArmorGroup.add(pld);
  });
  const cyBracerL = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.135, 0.56, 8), armorMat);
  cyBracerL.position.set(0, -0.92, 0.22);
  cyBracerL.rotation.x = -0.45;
  const cyBracerR = cyBracerL.clone();
  const cyGreaveL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.68, 8), armorMat);
  cyGreaveL.position.y = -0.96;
  const cyGreaveR = cyGreaveL.clone();
  leftArm.add(cyBracerL);
  rightArm.add(cyBracerR);
  leftLeg.add(cyGreaveL);
  rightLeg.add(cyGreaveR);
  const updateCyberVis = (v: boolean) => {
    cyChest.visible = v;
    cyReactor.visible = v;
    cyWaist.visible = v;
    cyberArmorGroup.children.forEach((ch) => (ch.visible = v));
    cyBracerL.visible = v;
    cyBracerR.visible = v;
    cyGreaveL.visible = v;
    cyGreaveR.visible = v;
  };
  Object.defineProperty(cyberArmorGroup, 'visible', {
    get() {
      return cyChest.visible;
    },
    set(val: boolean) {
      updateCyberVis(val);
    },
  });
  updateCyberVis(false);
  bodyGroup.add(cyberArmorGroup);

  // Royal Knight / Pharaoh Cuirass & Greaves
  const royalArmorGroup = new THREE.Group();
  const royCuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.5, 1.12, 12), armorMat);
  royCuirass.position.set(0, 2.18, 0);
  royCuirass.scale.set(1.1, 1, 0.78);
  const royTasset = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.64, 0.62, 10), clothMat);
  royTasset.position.set(0, 1.42, 0);
  royTasset.scale.set(1.06, 1, 0.78);
  const roySash = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.8), accentMat);
  roySash.position.set(0, 1.72, 0.02);
  royalArmorGroup.add(royCuirass, royTasset, roySash);
  [-0.78, 0.78].forEach((px) => {
    const pld = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), accentMat);
    pld.scale.set(1.1, 0.75, 1.0);
    pld.position.set(px, 2.6, 0);
    royalArmorGroup.add(pld);
  });
  royalArmorGroup.visible = false;
  bodyGroup.add(royalArmorGroup);

  // Celestial Astral Robe (Angel skins)
  const astralRobeGroup = new THREE.Group();
  const astRobe = new THREE.Mesh(new THREE.LatheGeometry(olymRobeProfile, 16), armorMat);
  astRobe.position.y = 0.08;
  astRobe.scale.set(1.0, 1.0, 0.76);
  const astStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
  astStar.position.set(0, 2.28, 0.44);
  astralRobeGroup.add(astRobe, astStar);
  astralRobeGroup.visible = false;
  bodyGroup.add(astralRobeGroup);

  // Demon / Oni Armored Straps & Spiked Pauldrons
  const demonArmorGroup = new THREE.Group();
  const demChest = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 0.96, 10), armorMat);
  demChest.position.set(0, 2.22, 0);
  demChest.scale.set(1.1, 1, 0.76);
  const demBelt = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18, 0.74), accentMat);
  demBelt.position.set(0, 1.68, 0);
  [-0.76, 0.76].forEach((px) => {
    const spk = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 5), armorMat);
    spk.position.set(px, 2.68, 0);
    spk.rotation.z = px < 0 ? 0.55 : -0.55;
    demonArmorGroup.add(spk);
  });
  demonArmorGroup.add(demChest, demBelt);
  demonArmorGroup.visible = false;
  bodyGroup.add(demonArmorGroup);

  // Curved Segmented Horns (Oni / Demon / Kaiju / Crystal)
  const hornsGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const hBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.32, 8), accentMat);
    hBase.position.set(side * 0.32, 0.48, 0.04);
    hBase.rotation.z = -side * 0.55;
    hBase.rotation.x = 0.15;
    const hTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 8), accentMat);
    hTip.position.set(side * 0.48, 0.72, 0.14);
    hTip.rotation.z = -side * 0.18;
    hTip.rotation.x = 0.28;
    hornsGroup.add(hBase, hTip);
  });
  hornsGroup.visible = false;
  head.add(hornsGroup);

  // Royal / Olympian Crown with Jewel Tip
  const crownGroup = new THREE.Group();
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.46, 0.19, 16), accentMat);
  crownBase.position.y = 0.39;
  crownGroup.add(crownBase);
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI * 2 * i) / 6;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 5), accentMat);
    spike.position.set(Math.cos(ang) * 0.43, 0.59, Math.sin(ang) * 0.43);
    crownGroup.add(spike);
  }
  crownGroup.visible = false;
  head.add(crownGroup);

  // Angelic / Cosmic Halo
  const haloGroup = new THREE.Group();
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 10, 26), accentMat);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = 0.8;
  haloGroup.add(haloRing);
  haloGroup.visible = false;
  head.add(haloGroup);

  // Military General Peaked Cap with curved visor & insignia
  const militaryCapGroup = new THREE.Group();
  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.48, 0.28, 18), hatMat);
  capCrown.position.set(0, 0.43, 0);
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.12, 18), hatBandMat);
  capBand.position.set(0, 0.33, 0);
  const capVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.05, 14, 1, false, -Math.PI * 0.42, Math.PI * 0.84), shoeMat);
  capVisor.position.set(0, 0.28, 0.24);
  capVisor.rotation.x = 0.22;
  const capStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldTrimMat);
  capStar.position.set(0, 0.45, 0.52);
  militaryCapGroup.add(capCrown, capBand, capVisor, capStar);
  militaryCapGroup.visible = false;
  head.add(militaryCapGroup);

  // Flowing Sculpted Beard (Zeus / Poseidon / Odin / Pirates / Kings)
  const beardGroup = new THREE.Group();
  const beardMain = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.72, 10), beardMat);
  beardMain.rotation.x = Math.PI;
  beardMain.position.set(0, -0.46, 0.34);
  [-0.2, 0.2].forEach((bx) => {
    const sideLock = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 8), beardMat);
    sideLock.rotation.x = Math.PI;
    sideLock.position.set(bx, -0.34, 0.34);
    beardGroup.add(sideLock);
  });
  beardGroup.add(beardMain);
  beardGroup.visible = false;
  head.add(beardGroup);

  // Goatee chin beard
  const goateeMesh = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.27, 8), facialHairMat);
  goateeMesh.rotation.x = Math.PI;
  goateeMesh.position.set(0, -0.35, 0.41);
  goateeMesh.visible = false;
  head.add(goateeMesh);

  // --- Additional Modular Hats ---
  const panamaMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    roughness: 0.72,
    bumpMap: rigTextures?.fabricBump ?? null,
    bumpScale: rigTextures?.fabricBump ? 0.015 : 0,
  });
  const panamaGroup = new THREE.Group();
  const panBrim = new THREE.Mesh(new THREE.LatheGeometry(fedoraBrimPts, 24), panamaMat);
  panBrim.position.set(0, 0.29, 0);
  const panCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.45, 18), panamaMat);
  panCrown.position.set(0, 0.53, 0);
  const panBand = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.53, 0.1, 18), hatBandMat);
  panBand.position.set(0, 0.37, 0);
  panamaGroup.add(panBrim, panCrown, panBand);
  panamaGroup.visible = false;
  head.add(panamaGroup);

  const topHatGroup = new THREE.Group();
  const thBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.055, 22), hatMat);
  thBrim.position.set(0, 0.3, 0);
  const thCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.78, 18), hatMat);
  thCrown.position.set(0, 0.69, 0);
  const thBand = new THREE.Mesh(new THREE.CylinderGeometry(0.455, 0.455, 0.12, 18), hatBandMat);
  thBand.position.set(0, 0.39, 0);
  topHatGroup.add(thBrim, thCrown, thBand);
  topHatGroup.visible = false;
  head.add(topHatGroup);

  const strawMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.86,
    bumpMap: rigTextures?.fabricBump ?? null,
    bumpScale: rigTextures?.fabricBump ? 0.02 : 0,
  });
  const strawHatGroup = new THREE.Group();
  const shBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.92, 0.05, 22), strawMat);
  shBrim.position.set(0, 0.29, 0);
  const shCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.34, 18), strawMat);
  shCrown.position.set(0, 0.47, 0);
  const shBand = new THREE.Mesh(new THREE.CylinderGeometry(0.515, 0.525, 0.09, 18), hatBandMat);
  shBand.position.set(0, 0.36, 0);
  strawHatGroup.add(shBrim, shCrown, shBand);
  strawHatGroup.visible = false;
  head.add(strawHatGroup);

  const wizardHatGroup = new THREE.Group();
  const whBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.05, 22), hatMat);
  whBrim.position.set(0, 0.3, 0);
  const whBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, 0.58, 16), hatMat);
  whBase.position.set(0, 0.58, 0);
  const whTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 14), hatMat);
  whTip.position.set(0, 1.08, -0.14);
  whTip.rotation.x = -0.34;
  const whBand = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.49, 0.1, 16), accentMat);
  whBand.position.set(0, 0.37, 0);
  wizardHatGroup.add(whBrim, whBase, whTip, whBand);
  wizardHatGroup.visible = false;
  head.add(wizardHatGroup);

  const cowboyHatGroup = new THREE.Group();
  const cbBrimPts = [
    new THREE.Vector2(0.4, 0.0),
    new THREE.Vector2(0.75, -0.02),
    new THREE.Vector2(0.95, 0.12),
    new THREE.Vector2(0.98, 0.15),
    new THREE.Vector2(0.75, 0.01),
    new THREE.Vector2(0.4, 0.03),
  ];
  const cbBrim = new THREE.Mesh(new THREE.LatheGeometry(cbBrimPts, 24), hatMat);
  cbBrim.scale.set(1.06, 1.0, 0.9);
  cbBrim.position.set(0, 0.29, 0.02);
  const cbCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.44, 16), hatMat);
  cbCrown.position.set(0, 0.52, 0);
  const cbBand = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.09, 16), hatBandMat);
  cbBand.position.set(0, 0.37, 0);
  cowboyHatGroup.add(cbBrim, cbCrown, cbBand);
  cowboyHatGroup.visible = false;
  head.add(cowboyHatGroup);

  const vikingHelmGroup = new THREE.Group();
  const vkDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    gunMetal,
  );
  vkDome.position.set(0, 0.25, 0);
  const vkRim = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.045, 8, 20), goldTrimMat);
  vkRim.rotation.x = Math.PI / 2;
  vkRim.position.set(0, 0.26, 0);
  const vkNasal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.05), gunMetal);
  vkNasal.position.set(0, 0.14, 0.52);
  [-1, 1].forEach((side) => {
    const vHornBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.34, 8), toothMat);
    vHornBase.position.set(side * 0.52, 0.46, 0);
    vHornBase.rotation.z = -side * 1.05;
    const vHornTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.36, 8), toothMat);
    vHornTip.position.set(side * 0.72, 0.68, 0);
    vHornTip.rotation.z = -side * 0.35;
    vikingHelmGroup.add(vHornBase, vHornTip);
  });
  vikingHelmGroup.add(vkDome, vkRim, vkNasal);
  vikingHelmGroup.visible = false;
  head.add(vikingHelmGroup);

  const samuraiHelmGroup = new THREE.Group();
  const smBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hatMat,
  );
  smBowl.position.set(0, 0.26, 0);
  const smNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 0.38, 12, 1, true, Math.PI * 0.65, Math.PI * 0.7), hatMat);
  smNeck.position.set(0, 0.12, -0.05);
  [-1, 1].forEach((side) => {
    const crestBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.06), goldTrimMat);
    crestBlade.position.set(side * 0.22, 0.72, 0.44);
    crestBlade.rotation.z = -side * 0.42;
    samuraiHelmGroup.add(crestBlade);
  });
  const smEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldTrimMat);
  smEmblem.position.set(0, 0.54, 0.52);
  samuraiHelmGroup.add(smBowl, smNeck, smEmblem);
  samuraiHelmGroup.visible = false;
  head.add(samuraiHelmGroup);

  const capGroup = new THREE.Group();
  const cpDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.51, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hatMat,
  );
  cpDome.position.set(0, 0.27, 0);
  const cpVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.05, 14, 1, false, -Math.PI * 0.4, Math.PI * 0.8), hatBandMat);
  cpVisor.position.set(0, 0.27, 0.26);
  cpVisor.rotation.x = 0.16;
  capGroup.add(cpDome, cpVisor);
  capGroup.visible = false;
  head.add(capGroup);

  const beretGroup = new THREE.Group();
  const brDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.5, 0.18, 18), hatBandMat);
  brDisc.position.set(0.06, 0.38, -0.02);
  brDisc.rotation.z = -0.1;
  const brBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), goldTrimMat);
  brBadge.position.set(0.0, 0.4, 0.48);
  beretGroup.add(brDisc, brBadge);
  beretGroup.visible = false;
  head.add(beretGroup);

  // Pirate Tricorn Hat (3-cornered upturned brim + gold trim + emblem)
  const pirateTricornGroup = new THREE.Group();
  const trCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.49, 0.36, 16), hatMat);
  trCrown.position.set(0, 0.41, 0);
  pirateTricornGroup.add(trCrown);
  for (let side = 0; side < 3; side++) {
    const a = (Math.PI * 2 * side) / 3 + Math.PI / 6;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.06), hatMat);
    flap.position.set(Math.sin(a) * 0.48, 0.37, Math.cos(a) * 0.48);
    flap.rotation.y = a;
    flap.rotation.x = 0.24;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.055, 0.07), goldTrimMat);
    trim.position.set(Math.sin(a) * 0.49, 0.54, Math.cos(a) * 0.49);
    trim.rotation.y = a;
    trim.rotation.x = 0.24;
    pirateTricornGroup.add(flap, trim);
  }
  const trSkull = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), goldTrimMat);
  trSkull.position.set(0, 0.47, 0.54);
  pirateTricornGroup.add(trSkull);
  pirateTricornGroup.visible = false;
  head.add(pirateTricornGroup);

  // Fur Winter Ushanka
  const ushankaGroup = new THREE.Group();
  const ushTop = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.53, 0.36, 16), hatMat);
  ushTop.position.set(0, 0.33, 0);
  const ushVisor = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.28, 0.22), beardMat);
  ushVisor.position.set(0, 0.32, 0.44);
  [-0.53, 0.53].forEach((ex) => {
    const earFlap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.36), hatMat);
    earFlap.position.set(ex, 0.02, 0);
    earFlap.rotation.z = ex < 0 ? 0.16 : -0.16;
    ushankaGroup.add(earFlap);
  });
  const ushBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), goldTrimMat);
  ushBadge.position.set(0, 0.36, 0.56);
  ushankaGroup.add(ushTop, ushVisor, ushBadge);
  ushankaGroup.visible = false;
  head.add(ushankaGroup);

  // Jeweled Silk Sultan Turban
  const turbanGroup = new THREE.Group();
  const turbWrap1 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.17, 12, 22), hatMat);
  turbWrap1.rotation.x = Math.PI / 2;
  turbWrap1.position.set(0, 0.32, 0);
  const turbWrap2 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), hatMat);
  turbWrap2.scale.set(1.06, 0.78, 1.06);
  turbWrap2.position.set(0, 0.44, 0);
  const turbGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
  turbGem.position.set(0, 0.42, 0.58);
  const turbFeather = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 6), goldTrimMat);
  turbFeather.position.set(0, 0.72, 0.48);
  turbFeather.rotation.x = -0.22;
  turbanGroup.add(turbWrap1, turbWrap2, turbGem, turbFeather);
  turbanGroup.visible = false;
  head.add(turbanGroup);

  // 3-Pointed Jester Cap with Bells
  const jesterCapGroup = new THREE.Group();
  const jstBase = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.22, 16), hatMat);
  jstBase.position.set(0, 0.3, 0);
  jesterCapGroup.add(jstBase);
  [-1, 0, 1].forEach((dir) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 8), dir === 0 ? accentMat : hatBandMat);
    horn.position.set(dir * 0.38, 0.56, dir === 0 ? -0.14 : 0.04);
    horn.rotation.z = -dir * 0.68;
    horn.rotation.x = dir === 0 ? -0.45 : 0;
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), goldTrimMat);
    bell.position.set(dir * 0.6, 0.76 - Math.abs(dir) * 0.08, dir === 0 ? -0.28 : 0.04);
    jesterCapGroup.add(horn, bell);
  });
  jesterCapGroup.visible = false;
  head.add(jesterCapGroup);

  // Modern Ballistic Tactical Combat Helmet
  const helmetTacticalGroup = new THREE.Group();
  const tacShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hatMat,
  );
  tacShell.position.set(0, 0.22, -0.02);
  const tacBrim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.34), hatMat);
  tacBrim.position.set(0, 0.28, 0.38);
  [-0.52, 0.52].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.42), gunDark);
    rail.position.set(rx, 0.28, 0.02);
    helmetTacticalGroup.add(rail);
  });
  const tacMount = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), gunMetal);
  tacMount.position.set(0, 0.36, 0.54);
  helmetTacticalGroup.add(tacShell, tacBrim, tacMount);
  helmetTacticalGroup.visible = false;
  head.add(helmetTacticalGroup);

  // --- Additional Eyewear ---
  const neonVisorGroup = new THREE.Group();
  const visorBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.49, 0.17, 18, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
    accentMat,
  );
  visorBar.position.set(0, 0.13, 0.06);
  neonVisorGroup.add(visorBar);
  neonVisorGroup.visible = false;
  head.add(neonVisorGroup);

  const monocleGroup = new THREE.Group();
  const monRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 18), goldTrimMat);
  monRing.position.set(0.21, 0.13, 0.46);
  const monGlass = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), accentMat);
  monGlass.position.set(0.21, 0.13, 0.455);
  monocleGroup.add(monRing, monGlass);
  monocleGroup.visible = false;
  head.add(monocleGroup);

  // --- Headgear Extras ---
  const antennaGroup = new THREE.Group();
  const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.52, 8), gunMetal);
  antRod.position.set(0.28, 0.68, -0.05);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), accentMat);
  antTip.position.set(0.28, 0.96, -0.05);
  antennaGroup.add(antRod, antTip);
  antennaGroup.visible = false;
  head.add(antennaGroup);

  const laurelGroup = new THREE.Group();
  const laurelArc = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 22, Math.PI * 1.4), accentMat);
  laurelArc.rotation.x = Math.PI / 2;
  laurelArc.rotation.z = -Math.PI * 0.2;
  laurelArc.position.set(0, 0.31, 0.04);
  laurelGroup.add(laurelArc);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.2 + (Math.PI * 1.4 * i) / 5;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), accentMat);
    leaf.position.set(Math.cos(a) * 0.5, 0.36, Math.sin(a) * 0.5 + 0.04);
    leaf.rotation.z = -a * 0.2;
    laurelGroup.add(leaf);
  }
  laurelGroup.visible = false;
  head.add(laurelGroup);

  // --- Back & Torso Accessories (Multi-Style Wings + Sculpted Packs) ---
  const wingsGroup = new THREE.Group();
  const wingsFeatheredGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const armBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.72, 6, 8), hatMat);
    armBar.position.set(side * 0.48, 2.55, -0.4);
    armBar.rotation.z = -side * 1.1;
    armBar.rotation.y = -side * 0.25;
    wingsFeatheredGroup.add(armBar);
    for (let f = 0; f < 6; f++) {
      const feather = new THREE.Mesh(
        new THREE.ConeGeometry(0.14 - f * 0.012, 1.18 - f * 0.14, 5),
        f < 2 ? accentMat : hatMat,
      );
      feather.scale.set(0.75, 1.0, 0.22);
      feather.position.set(side * (0.72 + (5 - f) * 0.08), 2.58 - f * 0.18, -0.46 - f * 0.015);
      feather.rotation.z = side * (1.28 - f * 0.22);
      feather.rotation.y = -side * 0.28;
      wingsFeatheredGroup.add(feather);
    }
  });
  wingsGroup.add(wingsFeatheredGroup);

  const wingsBatGroup = new THREE.Group();
  const batMembraneMat = new THREE.MeshPhysicalMaterial({
    color: 0x450a0a,
    roughness: 0.45,
    metalness: 0.15,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  [-1, 1].forEach((side) => {
    const sparTop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.45, 7), armorMat);
    sparTop.position.set(side * 0.78, 2.86, -0.46);
    sparTop.rotation.z = -side * 1.05;
    sparTop.rotation.y = -side * 0.25;
    const clawTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 5), accentMat);
    clawTip.position.set(side * 1.42, 3.24, -0.62);
    clawTip.rotation.z = -side * 0.85;
    const web = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.38, 3), batMembraneMat);
    web.scale.set(1.0, 1.0, 0.06);
    web.position.set(side * 0.85, 2.38, -0.48);
    web.rotation.z = -side * 1.18;
    web.rotation.y = -side * 0.24;
    wingsBatGroup.add(sparTop, clawTip, web);
  });
  wingsBatGroup.visible = false;
  wingsGroup.add(wingsBatGroup);

  const wingsMechaGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const foilMain = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 0.07), armorMat);
    foilMain.position.set(side * 0.92, 2.52, -0.45);
    foilMain.rotation.z = side * 0.28;
    foilMain.rotation.y = -side * 0.2;
    const foilTrim = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.09), accentMat);
    foilTrim.position.set(side * 0.94, 2.62, -0.45);
    foilTrim.rotation.z = side * 0.28;
    foilTrim.rotation.y = -side * 0.2;
    const wingPod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.56, 10), gunMetal);
    wingPod.rotation.x = Math.PI / 2;
    wingPod.position.set(side * 1.45, 2.74, -0.5);
    wingsMechaGroup.add(foilMain, foilTrim, wingPod);
  });
  wingsMechaGroup.visible = false;
  wingsGroup.add(wingsMechaGroup);

  const wingsSeraphGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    // Upper majestic span + lower radiant span
    for (let tier = 0; tier < 2; tier++) {
      const yOff = tier === 0 ? 2.72 : 2.15;
      const zTilt = tier === 0 ? 0.52 : -0.35;
      for (let f = 0; f < 5; f++) {
        const feather = new THREE.Mesh(
          new THREE.ConeGeometry(0.13, 1.35 - tier * 0.22 - f * 0.12, 5),
          f === 0 ? goldTrimMat : hatMat,
        );
        feather.scale.set(0.75, 1.0, 0.2);
        feather.position.set(side * (0.76 + (4 - f) * 0.1), yOff - f * 0.14, -0.46 - tier * 0.08);
        feather.rotation.z = side * (1.2 + zTilt - f * 0.18);
        feather.rotation.y = -side * 0.22;
        wingsSeraphGroup.add(feather);
      }
    }
  });
  wingsSeraphGroup.visible = false;
  wingsGroup.add(wingsSeraphGroup);

  wingsGroup.visible = false;
  bodyGroup.add(wingsGroup);

  const jetpackGroup = new THREE.Group();
  const jpPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.28), gunDark);
  jpPlate.position.set(0, 2.18, -0.42);
  const jpManifold = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.16), gunGold);
  jpManifold.position.set(0, 2.45, -0.52);
  jetpackGroup.add(jpPlate, jpManifold);
  [-0.24, 0.24].forEach((tx) => {
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.72, 12), gunMetal);
    thruster.position.set(tx, 2.15, -0.52);
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.28, 10), accentMat);
    nozzle.rotation.x = Math.PI;
    nozzle.position.set(tx, 1.68, -0.52);
    jetpackGroup.add(thruster, nozzle);
  });
  jetpackGroup.visible = false;
  bodyGroup.add(jetpackGroup);

  const scarfGroup = new THREE.Group();
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 10, 18), accentMat);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.set(0, 2.66, 0.04);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.08), accentMat);
  scarfTail.position.set(0.22, 2.18, -0.44);
  scarfTail.rotation.x = 0.22;
  scarfTail.rotation.z = -0.14;
  scarfGroup.add(scarfCollar, scarfTail);
  scarfGroup.visible = false;
  bodyGroup.add(scarfGroup);

  const backSpikesGroup = new THREE.Group();
  for (let s = 0; s < 4; s++) {
    const spine = new THREE.Mesh(new THREE.ConeGeometry(0.15 - s * 0.015, 0.56 - s * 0.06, 6), accentMat);
    spine.rotation.x = -Math.PI * 0.36;
    spine.position.set(0, 2.68 - s * 0.34, -0.44 - s * 0.02);
    backSpikesGroup.add(spine);
  }
  backSpikesGroup.visible = false;
  bodyGroup.add(backSpikesGroup);

  const stripedOverlayGroup = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.62 - i * 0.04, 0.58 - i * 0.04, 0.1, 12), accentMat);
    stripe.position.set(0, 2.42 - i * 0.32, 0);
    stripe.scale.set(1.16, 1, 0.8);
    stripedOverlayGroup.add(stripe);
  }
  stripedOverlayGroup.visible = false;
  bodyGroup.add(stripedOverlayGroup);

  const camoOverlayGroup = new THREE.Group();
  [
    [-0.36, 2.38, 0.36],
    [0.32, 2.02, 0.34],
    [-0.22, 1.82, -0.34],
    [0.28, 2.42, -0.32],
  ].forEach(([cx, cy, cz]) => {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.14), accentMat);
    patch.position.set(cx, cy, cz);
    camoOverlayGroup.add(patch);
  });
  camoOverlayGroup.visible = false;
  bodyGroup.add(camoOverlayGroup);

  // ============================================================
  // 19 UNIQUE SKIN SIGNATURE 3D PROPS
  // ============================================================

  // 1) Poseidon Golden Trident (held upright in left hand)
  const propTridentGroup = new THREE.Group();
  propTridentGroup.position.set(-0.04, -1.24, 0.4);
  const trShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 2.75, 10), goldTrimMat);
  trShaft.position.y = 0.25;
  const trCross = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.08), goldTrimMat);
  trCross.position.y = 1.62;
  const trCenterProng = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.52, 8), accentMat);
  trCenterProng.position.y = 1.92;
  const trLeftProng = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.42, 6), goldTrimMat);
  trLeftProng.position.set(-0.24, 1.84, 0);
  const trRightProng = trLeftProng.clone();
  trRightProng.position.x = 0.24;
  propTridentGroup.add(trShaft, trCross, trCenterProng, trLeftProng, trRightProng);
  propTridentGroup.visible = false;
  leftArm.add(propTridentGroup);

  // 2) Twin Crossed Katanas on back (Oni / Shogun / Cyber Ninja)
  const propKatanasGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const katana = new THREE.Group();
    const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 1.92, 8), hatMat);
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12), goldTrimMat);
    guard.position.y = 0.98;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), accentMat);
    hilt.position.y = 1.2;
    katana.add(scabbard, guard, hilt);
    katana.position.set(0, 2.24, -0.44 - (side > 0 ? 0.04 : 0));
    katana.rotation.z = side * 0.56;
    propKatanasGroup.add(katana);
  });
  propKatanasGroup.visible = false;
  bodyGroup.add(propKatanasGroup);

  // 3) Round Norse Viking Shield on back (Odin)
  const propVikingShieldGroup = new THREE.Group();
  propVikingShieldGroup.position.set(0, 2.15, -0.5);
  const shWood = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.08, 20), gunWood);
  shWood.rotation.x = Math.PI / 2;
  const shRim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 8, 24), gunMetal);
  const shBoss = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), goldTrimMat);
  shBoss.scale.set(1, 1, 0.55);
  shBoss.position.z = -0.05;
  propVikingShieldGroup.add(shWood, shRim, shBoss);
  propVikingShieldGroup.visible = false;
  bodyGroup.add(propVikingShieldGroup);

  // 4) Pharaoh Nemes Striped Headdress & Uraeus Cobra (Faraó)
  const propPharaohNemesGroup = new THREE.Group();
  const nemesCrown = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), goldTrimMat);
  nemesCrown.position.set(0, 0.25, -0.02);
  [-1, 1].forEach((side) => {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.88, 0.34), armorMat);
    flap.position.set(side * 0.52, -0.06, 0.04);
    flap.rotation.z = side * 0.18;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.36), goldTrimMat);
    band.position.set(side * 0.52, -0.35, 0.04);
    band.rotation.z = side * 0.18;
    propPharaohNemesGroup.add(flap, band);
  });
  const uraeusStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.32, 8), goldTrimMat);
  uraeusStem.position.set(0, 0.56, 0.48);
  const uraeusHood = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), accentMat);
  uraeusHood.scale.set(1.25, 1.35, 0.6);
  uraeusHood.position.set(0, 0.72, 0.5);
  propPharaohNemesGroup.add(nemesCrown, uraeusStem, uraeusHood);
  propPharaohNemesGroup.visible = false;
  head.add(propPharaohNemesGroup);

  // 5) Jackal Anubis Ears + Elongated Snout + Gold Egyptian Collar
  const propJackalAnubisGroup = new THREE.Group();
  const anSnout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.21, 0.58, 8), skinMat);
  anSnout.rotation.x = Math.PI / 2;
  anSnout.position.set(0, -0.06, 0.56);
  [-0.23, 0.23].forEach((ex) => {
    const jEar = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.68, 5), skinMat);
    jEar.position.set(ex, 0.72, -0.04);
    jEar.rotation.z = ex < 0 ? 0.08 : -0.08;
    const jTrim = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.54, 4), goldTrimMat);
    jTrim.position.set(ex, 0.7, 0.02);
    propJackalAnubisGroup.add(jEar, jTrim);
  });
  const anCollar = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.09, 8, 18), goldTrimMat);
  anCollar.rotation.x = Math.PI * 0.46;
  anCollar.position.set(0, -0.44, 0.04);
  propJackalAnubisGroup.add(anSnout, anCollar);
  propJackalAnubisGroup.visible = false;
  head.add(propJackalAnubisGroup);

  // 6) Medusa Writhing Serpents Crown
  const propMedusaSnakesGroup = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    const snake = new THREE.Group();
    const sBody = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.48, 7), skinMat);
    sBody.position.y = 0.24;
    const sHead = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 6), accentMat);
    sHead.rotation.x = Math.PI * 0.45;
    sHead.position.set(0, 0.48, 0.06);
    snake.add(sBody, sHead);
    snake.position.set(Math.cos(a) * 0.36, 0.42, Math.sin(a) * 0.36);
    snake.rotation.z = -Math.cos(a) * 0.55;
    snake.rotation.x = Math.sin(a) * 0.55;
    propMedusaSnakesGroup.add(snake);
  }
  propMedusaSnakesGroup.visible = false;
  head.add(propMedusaSnakesGroup);

  // 7) Tactical Twin-Filter Gasmask (Spec Ops / Biohazard)
  const propGasmaskGroup = new THREE.Group();
  const gmSnout = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 0.24, 10), gunDark);
  gmSnout.rotation.x = Math.PI / 2;
  gmSnout.position.set(0, -0.14, 0.48);
  [-0.19, 0.19].forEach((fx) => {
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.14, 10), armorMat);
    canister.rotation.x = Math.PI / 2;
    canister.rotation.z = fx < 0 ? 0.32 : -0.32;
    canister.position.set(fx, -0.18, 0.53);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.015, 6, 12), accentMat);
    ring.position.set(fx, -0.18, 0.6);
    propGasmaskGroup.add(canister, ring);
  });
  propGasmaskGroup.visible = false;
  head.add(propGasmaskGroup);

  // 8) Translucent Gold-Tinted Astronaut EVA Visor Dome
  const propAstronautDomeGroup = new THREE.Group();
  const astroShellMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    metalness: 0.72,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const astroDome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 16), astroShellMat);
  astroDome.position.set(0, 0.08, 0.02);
  const astroNeckSeal = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.08, 8, 20), gunMetal);
  astroNeckSeal.rotation.x = Math.PI / 2;
  astroNeckSeal.position.set(0, -0.38, 0);
  propAstronautDomeGroup.add(astroDome, astroNeckSeal);
  propAstronautDomeGroup.visible = false;
  head.add(propAstronautDomeGroup);

  // 9) Arcane Wizard Staff with Floating Glowing Crystal Orb (Rei Mago)
  const propArcaneStaffGroup = new THREE.Group();
  propArcaneStaffGroup.position.set(-0.04, -1.24, 0.4);
  const stShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 2.55, 8), gunWood);
  stShaft.position.y = 0.18;
  const stCradle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 16, Math.PI * 1.35), goldTrimMat);
  stCradle.position.y = 1.54;
  stCradle.rotation.z = -Math.PI * 0.18;
  const stOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), accentMat);
  stOrb.position.y = 1.62;
  propArcaneStaffGroup.add(stShaft, stCradle, stOrb);
  propArcaneStaffGroup.visible = false;
  leftArm.add(propArcaneStaffGroup);

  // 10) Dragon Emperor Crest & Whiskers (Imperador Dragão)
  const propDragonCrestGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.36 - i * 0.04, 5), goldTrimMat);
    fin.position.set(0, 0.58 - i * 0.08, 0.1 - i * 0.14);
    fin.rotation.x = -0.42 - i * 0.12;
    propDragonCrestGroup.add(fin);
  }
  [-1, 1].forEach((side) => {
    const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.025, 0.56, 6), goldTrimMat);
    whisker.position.set(side * 0.34, -0.06, 0.45);
    whisker.rotation.z = side * 1.15;
    whisker.rotation.y = side * 0.35;
    propDragonCrestGroup.add(whisker);
  });
  propDragonCrestGroup.visible = false;
  head.add(propDragonCrestGroup);

  // 11) Seraphic Concentric Ophanim Golden Rings (Serafim / Alfa-Omega)
  const propSeraphRingsGroup = new THREE.Group();
  propSeraphRingsGroup.position.set(0, 2.28, 0);
  const sRingA = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.045, 8, 32), goldTrimMat);
  sRingA.rotation.set(0.65, 0.4, 0.3);
  const sRingB = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.04, 8, 32), accentMat);
  sRingB.rotation.set(-0.55, -0.45, -0.25);
  propSeraphRingsGroup.add(sRingA, sRingB);
  propSeraphRingsGroup.visible = false;
  bodyGroup.add(propSeraphRingsGroup);

  // 12) Wolf/Tiger Snout with Nose & Fangs
  const propWolfSnoutGroup = new THREE.Group();
  const wfNose = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), pupilMat);
  wfNose.scale.set(1.25, 0.85, 0.9);
  wfNose.position.set(0, -0.02, 0.68);
  [-0.09, 0.09].forEach((fx) => {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.13, 5), toothMat);
    fang.rotation.x = Math.PI;
    fang.position.set(fx, -0.18, 0.62);
    propWolfSnoutGroup.add(fang);
  });
  propWolfSnoutGroup.visible = false;
  head.add(propWolfSnoutGroup);

  // 13) Branching Wendigo Stag Antlers
  const propWendigoAntlersGroup = new THREE.Group();
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.48 });
  [-1, 1].forEach((side) => {
    const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.95, 7), antlerMat);
    mainBeam.position.set(side * 0.46, 0.78, -0.04);
    mainBeam.rotation.z = -side * 0.55;
    mainBeam.rotation.x = -0.18;
    const tine1 = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.42, 6), antlerMat);
    tine1.position.set(side * 0.52, 0.86, 0.12);
    tine1.rotation.z = -side * 0.12;
    tine1.rotation.x = 0.48;
    const tine2 = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.38, 6), antlerMat);
    tine2.position.set(side * 0.78, 1.06, -0.1);
    tine2.rotation.z = -side * 0.25;
    propWendigoAntlersGroup.add(mainBeam, tine1, tine2);
  });
  propWendigoAntlersGroup.visible = false;
  head.add(propWendigoAntlersGroup);

  // 14) Harlequin Pleated Neck Ruff + Red Clown Nose
  const propClownRuffGroup = new THREE.Group();
  const ruffRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.14, 8, 22), shirtMat);
  ruffRing.rotation.x = Math.PI / 2;
  ruffRing.position.set(0, 2.72, 0.04);
  const clownNose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), tieMat);
  clownNose.position.set(0, 3.04, 0.58);
  propClownRuffGroup.add(ruffRing, clownNose);
  propClownRuffGroup.visible = false;
  bodyGroup.add(propClownRuffGroup);

  // 15) Giant Single Glowing Cyclops Eye
  const propCyclopsEyeGroup = new THREE.Group();
  const cySocket = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 22), armorMat);
  cySocket.position.set(0, 0.14, 0.43);
  const cySclera = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), papaScleraMat);
  cySclera.scale.set(1.1, 1.0, 0.45);
  cySclera.position.set(0, 0.14, 0.42);
  const cyIris = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), eyeMat);
  cyIris.scale.set(1.0, 1.0, 0.5);
  cyIris.position.set(0, 0.14, 0.475);
  const cyPupil = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), pupilMat);
  cyPupil.scale.set(0.65, 1.25, 0.5);
  cyPupil.position.set(0, 0.14, 0.515);
  propCyclopsEyeGroup.add(cySocket, cySclera, cyIris, cyPupil);
  propCyclopsEyeGroup.visible = false;
  head.add(propCyclopsEyeGroup);

  // 16) Steampunk Brass Gears & Copper Boiler on back
  const propSteampunkCogsGroup = new THREE.Group();
  const spGear1 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 12), goldTrimMat);
  spGear1.rotation.x = Math.PI / 2;
  spGear1.position.set(-0.28, 2.48, -0.66);
  const spGear2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 10), goldTrimMat);
  spGear2.rotation.x = Math.PI / 2;
  spGear2.position.set(0.26, 2.02, -0.66);
  const spPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 8), gunGold);
  spPipe.position.set(0.32, 2.66, -0.5);
  propSteampunkCogsGroup.add(spGear1, spGear2, spPipe);
  propSteampunkCogsGroup.visible = false;
  bodyGroup.add(propSteampunkCogsGroup);

  // 17) Mummy Trailing Linen Ribbons & Emerald Scarab Brooch
  const propMummyRibbonsGroup = new THREE.Group();
  const scarab = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), accentMat);
  scarab.position.set(0, 2.24, 0.39);
  propMummyRibbonsGroup.add(scarab);
  [-0.36, 0.32].forEach((rx, idx) => {
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.03), skinMat);
    ribbon.position.set(rx, 1.72, -0.38);
    ribbon.rotation.x = 0.28 + idx * 0.08;
    ribbon.rotation.z = rx < 0 ? 0.14 : -0.14;
    propMummyRibbonsGroup.add(ribbon);
  });
  propMummyRibbonsGroup.visible = false;
  bodyGroup.add(propMummyRibbonsGroup);

  // 18) Pirate Silver Hook on Left Hand + Crimson Sash
  const propPirateHookGroup = new THREE.Group();
  const hkCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 10), gunDark);
  hkCuff.position.set(0, -1.22, 0.36);
  hkCuff.rotation.x = -0.45;
  const hkCurve = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 16, Math.PI * 1.35), gunMetal);
  hkCurve.position.set(0, -1.36, 0.44);
  hkCurve.rotation.y = Math.PI / 2;
  propPirateHookGroup.add(hkCuff, hkCurve);
  propPirateHookGroup.visible = false;
  leftArm.add(propPirateHookGroup);

  // 19) Exu Caveira Spectral Skull Flames
  const propSkullFlamesGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 5), accentMat);
    flame.position.set(Math.cos(a) * 0.34, 0.72 + (i % 2) * 0.1, Math.sin(a) * 0.34);
    flame.rotation.z = -Math.cos(a) * 0.18;
    propSkullFlamesGroup.add(flame);
  }
  propSkullFlamesGroup.visible = false;
  head.add(propSkullFlamesGroup);

  // 20) Giant Norse Double-Headed Battleaxe slung on back
  const propWarAxeGroup = new THREE.Group();
  propWarAxeGroup.position.set(0, 2.2, -0.48);
  propWarAxeGroup.rotation.z = 0.48;
  const axeHaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 8), gunWood);
  const axeHeadL = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 5), gunMetal);
  axeHeadL.rotation.z = Math.PI / 2;
  axeHeadL.scale.set(1, 1, 0.18);
  axeHeadL.position.set(-0.26, 0.85, 0);
  const axeHeadR = axeHeadL.clone();
  axeHeadR.rotation.z = -Math.PI / 2;
  axeHeadR.position.x = 0.26;
  propWarAxeGroup.add(axeHaft, axeHeadL, axeHeadR);
  propWarAxeGroup.visible = false;
  bodyGroup.add(propWarAxeGroup);

  // 21) Floating Hovering Halo Energy Blades behind shoulders
  const propHaloBladesGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI * 0.4 + (Math.PI * 0.8 * i) / 5;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.085, 1.05, 4), accentMat);
    blade.scale.set(0.75, 1, 0.25);
    blade.position.set(Math.sin(ang) * 1.15, 2.45 + Math.cos(ang) * 0.85, -0.45);
    blade.rotation.z = -ang;
    propHaloBladesGroup.add(blade);
  }
  propHaloBladesGroup.visible = false;
  bodyGroup.add(propHaloBladesGroup);

  // 22) Venetian Plague Doctor Curved Beak Mask
  const propPlagueBeakGroup = new THREE.Group();
  const pbBase = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 10), hatMat);
  pbBase.rotation.x = Math.PI * 0.56;
  pbBase.position.set(0, -0.06, 0.68);
  [-0.18, 0.18].forEach((gx) => {
    const goggle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), goldTrimMat);
    goggle.rotation.x = Math.PI / 2;
    goggle.position.set(gx, 0.13, 0.45);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), accentMat);
    lens.position.set(gx, 0.13, 0.495);
    propPlagueBeakGroup.add(goggle, lens);
  });
  propPlagueBeakGroup.visible = false;
  head.add(propPlagueBeakGroup);

  // 23) Medieval Steel Knight Slotted Visor Helm
  const propKnightVisorGroup = new THREE.Group();
  const knHelm = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.96, 14), gunMetal);
  knHelm.position.set(0, 0.08, 0.02);
  const knCrest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.62), accentMat);
  knCrest.position.set(0, 0.62, -0.04);
  const knSlit = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.12), pupilMat);
  knSlit.position.set(0, 0.13, 0.51);
  const knCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.08), goldTrimMat);
  knCrossV.position.set(0, 0.05, 0.55);
  const knCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.08), goldTrimMat);
  knCrossH.position.set(0, 0.13, 0.54);
  propKnightVisorGroup.add(knHelm, knCrest, knSlit, knCrossV, knCrossH);
  propKnightVisorGroup.visible = false;
  head.add(propKnightVisorGroup);

  // 24) Twin Dorsal Shoulder Plasma Railguns
  const propShoulderRailgunsGroup = new THREE.Group();
  [-0.78, 0.78].forEach((sx) => {
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.42), gunDark);
    mount.position.set(sx, 2.86, -0.18);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.95), gunMetal);
    barrel.position.set(sx, 2.94, 0.26);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.88), accentMat);
    core.position.set(sx, 2.95, 0.3);
    propShoulderRailgunsGroup.add(mount, barrel, core);
  });
  propShoulderRailgunsGroup.visible = false;
  bodyGroup.add(propShoulderRailgunsGroup);

  // 25) Military Field Radio Pack & Whip Antenna
  const propTacticalRadioGroup = new THREE.Group();
  const radBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.28), gunDark);
  radBox.position.set(0, 2.15, -0.44);
  const radWhip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 1.35, 6), gunMetal);
  radWhip.position.set(-0.22, 3.05, -0.48);
  const radLed = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), accentMat);
  radLed.position.set(0.18, 2.42, -0.58);
  propTacticalRadioGroup.add(radBox, radWhip, radLed);
  propTacticalRadioGroup.visible = false;
  bodyGroup.add(propTacticalRadioGroup);

  // 26) Tribal Shaman Feathered Headdress Crest
  const propShamanFeathersGroup = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.56 - Math.abs(i) * 0.04, 5), i % 2 === 0 ? accentMat : goldTrimMat);
    f.scale.set(0.8, 1, 0.25);
    f.position.set(i * 0.14, 0.62 - Math.abs(i) * 0.04, -0.05);
    f.rotation.z = -i * 0.22;
    f.rotation.x = -0.18;
    propShamanFeathersGroup.add(f);
  }
  propShamanFeathersGroup.visible = false;
  head.add(propShamanFeathersGroup);

  // 27) Oni / Samurai Fanged Lower Menpo Mask
  const propOniMaskGroup = new THREE.Group();
  const omPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.36, 0.34, 12, 1, false, -Math.PI * 0.42, Math.PI * 0.84), armorMat);
  omPlate.position.set(0, -0.18, 0.06);
  [-0.14, 0.14].forEach((fx) => {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.18, 6), toothMat);
    tusk.position.set(fx, -0.08, 0.48);
    tusk.rotation.x = 0.28;
    propOniMaskGroup.add(tusk);
  });
  propOniMaskGroup.visible = false;
  head.add(propOniMaskGroup);

  // 28) Sleek Glowing Neon DJ Headphones
  const propDjHeadphonesGroup = new THREE.Group();
  const djBand = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.048, 8, 22, Math.PI), gunDark);
  djBand.position.set(0, 0.16, 0);
  propDjHeadphonesGroup.add(djBand);
  [-0.53, 0.53].forEach((cx) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 16), gunDark);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(cx, 0.08, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 16), accentMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(cx + (cx < 0 ? -0.065 : 0.065), 0.08, 0);
    propDjHeadphonesGroup.add(cup, ring);
  });
  propDjHeadphonesGroup.visible = false;
  head.add(propDjHeadphonesGroup);

  // 29) Massive Curved Minotaur Bull Horns
  const propBullHornsGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.45, 8), toothMat);
    bBase.position.set(side * 0.56, 0.34, 0.04);
    bBase.rotation.z = -side * 1.25;
    const bTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 8), toothMat);
    bTip.position.set(side * 0.88, 0.54, 0.22);
    bTip.rotation.z = -side * 0.32;
    bTip.rotation.x = 0.52;
    propBullHornsGroup.add(bBase, bTip);
  });
  propBullHornsGroup.visible = false;
  head.add(propBullHornsGroup);

  // 30) Articulated Armored Scorpion Tail curving overhead
  const propScorpionTailGroup = new THREE.Group();
  const tailSegs = [
    [0, 1.45, -0.58, -0.7],
    [0, 2.05, -0.92, -0.25],
    [0, 2.75, -0.95, 0.25],
    [0, 3.35, -0.72, 0.85],
    [0, 3.68, -0.32, 1.55],
  ];
  tailSegs.forEach(([tx, ty, tz, rx], i) => {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.14 - i * 0.015, 0.16 - i * 0.015, 0.65, 8), armorMat);
    seg.position.set(tx, ty, tz);
    seg.rotation.x = rx;
    propScorpionTailGroup.add(seg);
  });
  const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 8), accentMat);
  stinger.position.set(0, 3.66, 0.06);
  stinger.rotation.x = Math.PI * 0.72;
  propScorpionTailGroup.add(stinger);
  propScorpionTailGroup.visible = false;
  bodyGroup.add(propScorpionTailGroup);

  // 31) Head-Mounted Quad-Lens NVG Tactical Array
  const propNvgArrayGroup = new THREE.Group();
  const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.16), gunDark);
  nvgMount.position.set(0, 0.26, 0.54);
  propNvgArrayGroup.add(nvgMount);
  [-0.24, -0.09, 0.09, 0.24].forEach((nx) => {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10), gunDark);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(nx, 0.16, 0.56);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.048, 10), accentMat);
    lens.position.set(nx, 0.16, 0.675);
    propNvgArrayGroup.add(tube, lens);
  });
  propNvgArrayGroup.visible = false;
  head.add(propNvgArrayGroup);

  const extraCustomizer = buildExtraCustomizerMeshes({
    bodyGroup,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    skinMat,
    suitMat,
    shirtMat,
    tieMat,
    hatMat,
    hatBandMat,
    armorMat,
    accentMat,
    goldTrimMat,
    gunMetal,
    gunDark,
    gunWood,
    shoeMat,
    lensMat,
    blondeMat,
    facialHairMat,
    beardMat,
    toothMat,
  });

  // --- Kratos (Owner Exclusive: Grego & Nórdico) ---
  const spartanRedMat = new THREE.MeshStandardMaterial({ color: 0x8f1814, roughness: 0.65, metalness: 0.08 });
  const kratosGoldFleeceMat = new THREE.MeshStandardMaterial({ color: 0xd9a73e, metalness: 0.88, roughness: 0.22 });
  const kratosLeatherMat = new THREE.MeshStandardMaterial({ color: 0x5c341f, roughness: 0.78, metalness: 0.1 });
  const kratosFurMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.95, metalness: 0.02 });
  const kratosSkirtMat = new THREE.MeshStandardMaterial({ color: 0x3b1512, roughness: 0.72, metalness: 0.12 });
  const kratosBeardMat = new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.9, metalness: 0.05 });
  const kratosChainMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.3 });

  // 1) Iconic Crimson Spartan Body & Face Tattoo (shared between Greek & Nordic Kratos)
  const kratosTattooGroup = new THREE.Group();
  const faceStripeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.12), spartanRedMat);
  faceStripeUpper.position.set(0.18, 0.16, 0.39);
  faceStripeUpper.rotation.z = 0.08;
  const faceStripeLower = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.28, 0.1), spartanRedMat);
  faceStripeLower.position.set(0.17, -0.09, 0.395);
  faceStripeLower.rotation.z = -0.1;
  // Stern furrowed brow ridges
  [-0.18, 0.18].forEach((bx) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.09), skinMat);
    brow.position.set(bx, 0.22, 0.415);
    brow.rotation.z = bx < 0 ? -0.18 : 0.18;
    kratosTattooGroup.add(brow);
  });
  kratosTattooGroup.add(faceStripeUpper, faceStripeLower);
  kratosTattooGroup.visible = false;
  head.add(kratosTattooGroup);

  // Chest & Back Spartan Red Tattoos (attached inside kratosGregoGroup & kratosNordicoGroup or bodyGroup)
  const kratosTorsoTattoo = new THREE.Group();
  const chestSlash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.14), spartanRedMat);
  chestSlash.position.set(0.15, 2.28, 0.31);
  chestSlash.rotation.z = -0.58;
  const chestCurve = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.14), spartanRedMat);
  chestCurve.position.set(0.26, 2.52, 0.26);
  chestCurve.rotation.z = 0.35;
  const backTat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.92, 0.14), spartanRedMat);
  backTat.position.set(0.12, 2.26, -0.29);
  backTat.rotation.z = 0.48;
  kratosTorsoTattoo.add(chestSlash, chestCurve, backTat);
  kratosTorsoTattoo.visible = false;
  bodyGroup.add(kratosTorsoTattoo);

  // Also add kratosTorsoTattoo to toggle visibility alongside kratosTattooGroup via onBeforeRender? No, clean: merge chest tattoos into a dedicated holder controlled with kratosTattooGroup!
  // Let's group body tattoo into kratosGregoGroup & kratosNordicoGroup OR parent chest slash inside a body sub-group toggled together!
  // Even cleaner: add torso tattoo meshes to BOTH kratosGregoGroup and kratosNordicoGroup? No, we'll toggle kratosTorsoTattoo inside applySkinToPapaPauRig OR just expose kratosTattooGroup as body+head wrapper!
  // Wait: let's keep kratosTattooGroup on bodyGroup and attach torso tattoo meshes there, while keeping face stripe on head inside kratosGrego/Nordico?
  // Better: put head tattoo on head, torso tattoo in kratosTorsoTattoo, and sync both in kratosTattooGroup by moving kratosGregoGroup/kratosNordicoGroup to own the torso straps, AND put chest tattoo in BOTH or toggle kratosTorsoTattoo cleanly in applySkinToPapaPauRig! Wait: putting chest tattoo inside a shared helper works — let's just put left-arm tattoo + chest tattoo inside kratosTorsoTattoo and clone-attach to kratosGregoGroup and kratosNordicoGroup? Look how clean that is: if chest tattoos are added inside a shared helper called for Grego + Nordico chest/back, then we don't even need a separate toggle field — and left-eye face tattoo is `kratosTattooGroup` on `head`!
  bodyGroup.remove(kratosTorsoTattoo);

  const addSpartanBodyTattoo = (targetBody: THREE.Group, armSide: THREE.Group) => {
    const tFront = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.88, 0.12), spartanRedMat);
    tFront.position.set(0.14, 2.28, 0.33);
    tFront.rotation.z = -0.58;
    const tShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.17, 0.22), spartanRedMat);
    tShoulder.position.set(0.32, 2.55, 0.16);
    tShoulder.rotation.z = 0.28;
    const tBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.92, 0.12), spartanRedMat);
    tBack.position.set(0.12, 2.26, -0.31);
    tBack.rotation.z = 0.48;
    targetBody.add(tFront, tShoulder, tBack);
    const armRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 8, 14), spartanRedMat);
    armRing1.rotation.x = Math.PI / 2;
    armRing1.position.set(0, -0.18, 0);
    const armRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 8, 14), spartanRedMat);
    armRing2.rotation.x = Math.PI / 2;
    armRing2.position.set(0, -0.44, 0);
    armSide.add(armRing1, armRing2);
  };

  // 2) Kratos Jovem (Grego) — Golden Fleece right arm + Spartan kilt + back chain harness
  const kratosGregoGroup = new THREE.Group();
  const gregoSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.86, 16), kratosSkirtMat);
  gregoSkirt.position.set(0, 1.32, 0);
  gregoSkirt.scale.set(1.06, 1, 0.78);
  const gregoBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.48, 0.2, 16), kratosGoldFleeceMat);
  gregoBelt.position.set(0, 1.66, 0);
  gregoBelt.scale.set(1.08, 1, 0.8);
  const gregoFlap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.12), spartanRedMat);
  gregoFlap.position.set(0, 1.24, 0.38);
  const gregoFlapGold = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.14), kratosGoldFleeceMat);
  gregoFlapGold.position.set(0, 0.9, 0.38);
  // Golden Fleece right shoulder pauldron + chest strap
  const fleecePauldron = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), kratosGoldFleeceMat);
  fleecePauldron.position.set(-0.62, 2.55, 0.04);
  fleecePauldron.rotation.z = 0.45;
  const fleeceStrap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.24, 0.68), kratosLeatherMat);
  fleeceStrap.position.set(-0.08, 2.18, 0.0);
  fleeceStrap.rotation.z = 0.62;
  kratosGregoGroup.add(gregoSkirt, gregoBelt, gregoFlap, gregoFlapGold, fleecePauldron, fleeceStrap);
  // Arm parts for Grego
  const gregoRightBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.56, 12), kratosGoldFleeceMat);
  gregoRightBracer.position.set(0, -0.78, 0);
  const gregoLeftBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.46, 12), kratosGoldFleeceMat);
  gregoLeftBracer.position.set(0, -0.82, 0);
  // Wait: adding to leftArm/rightArm would always be visible unless wrapped in groups toggled with kratosGregoGroup!
  // Let's make kratosGregoGroup a holder attached to bodyGroup, OR attach arm/skirt pieces directly on bodyGroup/arms and toggle inside kratosGregoGroup via custom helpers?
  // Wait: if we use `.onBeforeRender` NO, Three.js checks `visible` before traversing children!
  // Actually, adding arm-mount holders inside rightArm/leftArm with visible synced to kratosGregoGroup.visible? No, even simpler: put ALL arm children in a subgroup, OR put static shoulder/hip/arm ornaments cleanly on rightArm/leftArm ONLY? Look at models.ts: arms rotate around `(±0.74, 2.52, 0)`! So forearm bracers MUST be on leftArm/rightArm to rotate when swinging!
  // Let's keep `kratosArmOverlays` inside `kratosGregoGroup.userData` and toggle them cleanly right when `kratosGregoGroup.visible` changes in `applySkinToPapaPauRig`! Clean & rock-solid.
  const gregoRightArmOverlay = new THREE.Group();
  gregoRightArmOverlay.add(gregoRightBracer);
  gregoRightArmOverlay.visible = false;
  rightArm.add(gregoRightArmOverlay);

  const gregoLeftArmOverlay = new THREE.Group();
  gregoLeftArmOverlay.add(gregoLeftBracer);
  // Chain wraps around both forearms
  [-0.65, -0.85, -0.98].forEach((cy) => {
    const ch = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.024, 6, 12), kratosChainMat);
    ch.rotation.x = Math.PI / 2;
    ch.position.set(0, cy, 0);
    gregoLeftArmOverlay.add(ch);
  });
  addSpartanBodyTattoo(kratosGregoGroup, gregoLeftArmOverlay);
  gregoLeftArmOverlay.visible = false;
  leftArm.add(gregoLeftArmOverlay);
  kratosGregoGroup.userData.armOverlays = [gregoRightArmOverlay, gregoLeftArmOverlay];
  kratosGregoGroup.visible = false;
  bodyGroup.add(kratosGregoGroup);

  // 3) Kratos Velho (Nórdico) — Fur-trimmed diagonal leather armor + studded pauldron + Nordic bracers
  const kratosNordicoGroup = new THREE.Group();
  const nordSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.64, 0.88, 16), kratosLeatherMat);
  nordSkirt.position.set(0, 1.32, 0);
  nordSkirt.scale.set(1.08, 1, 0.8);
  const nordBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.49, 0.22, 16), kratosGoldFleeceMat);
  nordBelt.position.set(0, 1.66, 0);
  nordBelt.scale.set(1.09, 1, 0.82);
  const nordFlap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.12), spartanRedMat);
  nordFlap.position.set(0, 1.24, 0.39);
  // Diagonal Norse leather chest strap + fur pelt shoulder mantle
  const nordChestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.28, 0.72), kratosLeatherMat);
  nordChestPlate.position.set(-0.08, 2.2, 0.0);
  nordChestPlate.rotation.z = 0.6;
  const nordFurMantle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.76), kratosFurMat);
  nordFurMantle.position.set(-0.36, 2.58, 0.0);
  nordFurMantle.rotation.z = 0.22;
  const nordPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), kratosLeatherMat);
  nordPauldron.position.set(-0.62, 2.56, 0.02);
  nordPauldron.rotation.z = 0.42;
  const nordPauldronRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 6, 14), kratosGoldFleeceMat);
  nordPauldronRim.position.set(-0.62, 2.46, 0.02);
  nordPauldronRim.rotation.x = Math.PI / 2;
  nordPauldronRim.rotation.y = -0.42;
  // Waist armor tasset plates
  [-0.42, 0.42].forEach((tx) => {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.54, 0.34), kratosLeatherMat);
    tasset.position.set(tx, 1.42, 0.04);
    tasset.rotation.z = tx < 0 ? 0.14 : -0.14;
    kratosNordicoGroup.add(tasset);
  });
  kratosNordicoGroup.add(nordSkirt, nordBelt, nordFlap, nordChestPlate, nordFurMantle, nordPauldron, nordPauldronRim);

  const nordRightArmOverlay = new THREE.Group();
  const nordBracerR = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.52, 12), kratosLeatherMat);
  nordBracerR.position.set(0, -0.78, 0);
  nordRightArmOverlay.add(nordBracerR);
  nordRightArmOverlay.visible = false;
  rightArm.add(nordRightArmOverlay);

  const nordLeftArmOverlay = new THREE.Group();
  const nordBracerL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.52, 12), kratosLeatherMat);
  nordBracerL.position.set(0, -0.78, 0);
  nordLeftArmOverlay.add(nordBracerL);
  addSpartanBodyTattoo(kratosNordicoGroup, nordLeftArmOverlay);
  nordLeftArmOverlay.visible = false;
  leftArm.add(nordLeftArmOverlay);
  kratosNordicoGroup.userData.armOverlays = [nordRightArmOverlay, nordLeftArmOverlay];
  kratosNordicoGroup.visible = false;
  bodyGroup.add(kratosNordicoGroup);

  // 4) Full Heavy Dark Nordic Beard for Old Kratos
  const kratosNordicBeardGroup = new THREE.Group();
  const nbCore = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.64, 10), kratosBeardMat);
  nbCore.rotation.x = Math.PI;
  nbCore.position.set(0, -0.44, 0.35);
  const nbJaw = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.32), kratosBeardMat);
  nbJaw.position.set(0, -0.24, 0.24);
  const nbStache = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.12), kratosBeardMat);
  nbStache.position.set(0, -0.14, 0.44);
  kratosNordicBeardGroup.add(nbCore, nbJaw, nbStache);
  kratosNordicBeardGroup.visible = false;
  head.add(kratosNordicBeardGroup);

  // Fury Aura Ring
  const furyAura = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.65, 28),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  furyAura.rotation.x = -Math.PI / 2;
  furyAura.position.y = 0.08;
  furyAura.visible = false;
  group.add(furyAura);

  // Energy Shield Dome
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.85;
  shieldMesh.visible = false;
  group.add(shieldMesh);

  return {
    group,
    bodyGroup,
    headGroup: head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    jaw,
    stormHaloGroup,
    weaponMount,
    offhandWeaponMount,
    weaponMeshes,
    ensureWeaponMesh,
    kratosWeaponMeshes,
    ensureKratosWeaponVisual,
    weaponSpinGroups,
    skinMats: [skinMat],
    eyeMats: [eyeMat],
    skinControls: {
      baseSkinHex: 0x8e9093,
      baseEyeColorHex: 0xbef264,
      baseEyeEmissiveHex: 0xa3e635,
      skinMat,
      clothMat,
      clawMat,
      eyeMat,
      papaScleraMat,
      mawMat,
      suitMat,
      shirtMat,
      tieMat,
      hatMat,
      hatBandMat,
      shoeMat,
      facialHairMat,
      beardMat,
      blondeMat,
      accentMat,
      armorMat,
      crowBeakMat,
      loinclothMesh: loincloth,
      papaTorsoMesh,
      broadTorsoMesh,
      papaCraniumMesh,
      humanCraniumMesh,
      pointedEarsGroup,
      roundEarsGroup,
      papaNoseMesh,
      hairSpikesGroup,
      ribGroup,
      monsterEyesGroup,
      humanEyesGroup,
      skullEyesGroup,
      monsterMawGroup,
      humanFaceGroup,
      mustacheMesh,
      skullSmileGroup,
      clawGroups,
      handGroups,
      monsterFootMeshes,
      dressShoeMeshes,
      suitGroup,
      suitTieMesh: suitTie,
      goldChainMesh,
      caneGroup,
      glassesGroup,
      fedoraGroup,
      blondeHairGroup,
      customHairSweptGroup,
      customHairLongBackGroup,
      customHairAfroGroup,
      customHairMohawkGroup,
      capeGroup,
      crowGroup,
      crowBodyGroup,
      crowJerseyTexMesh,
      crowJerseySolidMesh,
      olympianRobeGroup,
      stormHaloGroup,
      generalGearGroup,
      generalPodsGroup,
      kaijuGroup,
      titanCoreGroup,
      cosmicEmperorGroup,
      beastAlphaGroup,
      cyberArmorGroup,
      royalArmorGroup,
      astralRobeGroup,
      demonArmorGroup,
      hornsGroup,
      crownGroup,
      haloGroup,
      militaryCapGroup,
      beardGroup,
      panamaGroup,
      topHatGroup,
      strawHatGroup,
      wizardHatGroup,
      cowboyHatGroup,
      vikingHelmGroup,
      samuraiHelmGroup,
      capGroup,
      beretGroup,
      pirateTricornGroup,
      ushankaGroup,
      turbanGroup,
      jesterCapGroup,
      helmetTacticalGroup,
      neonVisorGroup,
      monocleGroup,
      wingsGroup,
      wingsFeatheredGroup,
      wingsBatGroup,
      wingsMechaGroup,
      wingsSeraphGroup,
      jetpackGroup,
      scarfGroup,
      backSpikesGroup,
      antennaGroup,
      laurelGroup,
      goateeMesh,
      stripedOverlayGroup,
      camoOverlayGroup,
      propTridentGroup,
      propKatanasGroup,
      propVikingShieldGroup,
      propPharaohNemesGroup,
      propJackalAnubisGroup,
      propMedusaSnakesGroup,
      propGasmaskGroup,
      propAstronautDomeGroup,
      propArcaneStaffGroup,
      propDragonCrestGroup,
      propSeraphRingsGroup,
      propWolfSnoutGroup,
      propWendigoAntlersGroup,
      propClownRuffGroup,
      propCyclopsEyeGroup,
      propSteampunkCogsGroup,
      propMummyRibbonsGroup,
      propPirateHookGroup,
      propSkullFlamesGroup,
      propWarAxeGroup,
      propHaloBladesGroup,
      propPlagueBeakGroup,
      propKnightVisorGroup,
      propShoulderRailgunsGroup,
      propTacticalRadioGroup,
      propShamanFeathersGroup,
      propOniMaskGroup,
      propDjHeadphonesGroup,
      propBullHornsGroup,
      propScorpionTailGroup,
      propNvgArrayGroup,
      lensMat,
      extraCustomizer,
      kratosGregoGroup,
      kratosNordicoGroup,
      kratosTattooGroup,
      kratosNordicBeardGroup,
    },
    furyAura,
    shieldMesh,
  };
}

function cssToHex(css: string | undefined, fallback = 0x8e9093): number {
  if (!css) return fallback;
  const clean = css.trim().replace('#', '');
  const parsed = parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function applyMaterialFinish(mat: THREE.MeshPhysicalMaterial, finish: SkinMaterialFinish, accentHex: number): void {
  mat.emissive.setHex(0x000000);
  mat.emissiveIntensity = 0;
  mat.clearcoat = 0;
  mat.clearcoatRoughness = 0.25;
  mat.sheen = 0;
  mat.sheenRoughness = 0.6;
  mat.iridescence = 0;
  switch (finish) {
    case 'metallic':
      mat.metalness = 0.85;
      mat.roughness = 0.24;
      mat.clearcoat = 0.25;
      break;
    case 'chrome':
      mat.metalness = 0.96;
      mat.roughness = 0.08;
      mat.clearcoat = 0.6;
      mat.clearcoatRoughness = 0.05;
      break;
    case 'anodized':
      mat.metalness = 0.78;
      mat.roughness = 0.28;
      mat.clearcoat = 0.45;
      mat.iridescence = 0.35;
      mat.iridescenceIOR = 1.35;
      break;
    case 'clearcoat':
      mat.metalness = 0.22;
      mat.roughness = 0.2;
      mat.clearcoat = 0.95;
      mat.clearcoatRoughness = 0.08;
      break;
    case 'porcelain':
      mat.metalness = 0.04;
      mat.roughness = 0.14;
      mat.clearcoat = 0.92;
      mat.clearcoatRoughness = 0.06;
      break;
    case 'crystal':
      mat.metalness = 0.32;
      mat.roughness = 0.14;
      mat.clearcoat = 1.0;
      mat.clearcoatRoughness = 0.05;
      mat.iridescence = 0.85;
      mat.iridescenceIOR = 1.45;
      break;
    case 'holographic':
      mat.metalness = 0.45;
      mat.roughness = 0.16;
      mat.clearcoat = 0.85;
      mat.clearcoatRoughness = 0.08;
      mat.iridescence = 1.0;
      mat.iridescenceIOR = 1.65;
      break;
    case 'neon_glow':
      mat.metalness = 0.18;
      mat.roughness = 0.3;
      mat.emissive.setHex(accentHex);
      mat.emissiveIntensity = 0.28;
      break;
    case 'velvet':
      mat.metalness = 0.02;
      mat.roughness = 0.8;
      mat.sheen = 0.14;
      mat.sheenRoughness = 0.65;
      mat.sheenColor.setHex(0x27272a);
      break;
    case 'satin':
      mat.metalness = 0.08;
      mat.roughness = 0.44;
      mat.sheen = 0.55;
      mat.sheenRoughness = 0.35;
      mat.sheenColor.setHex(0xffffff);
      break;
    case 'rubber':
      mat.metalness = 0.02;
      mat.roughness = 0.92;
      mat.clearcoat = 0.05;
      break;
    case 'stone':
      mat.metalness = 0.06;
      mat.roughness = 0.86;
      break;
    case 'matte':
      mat.metalness = 0.04;
      mat.roughness = 0.82;
      break;
    case 'organic':
    default:
      mat.metalness = 0.05;
      mat.roughness = 0.68;
      break;
  }
}

export const BOSS_KIND_TO_SKIN_ID: Record<BossVisualKind, SkinId> = {
  forest_alpha: 'rei_floresta',
  general: 'general_guerra',
  kaiju: 'kaiju_rei',
  el_rubio: 'el_rubio',
  magma_titan: 'titan_magma_rei',
  cosmic_emperor: 'omega_alfa',
  leviathan: 'papa_leviata_azul',
  sphinx: 'papa_esfinge_pedra',
  glacial: 'golem_gelo_eterno',
  cyber_samurai: 'kaiju_mecha',
  toxic_mutant: 'kaiju_esmeralda',
  crystal_golem: 'cristal_quartzo',
  lunar_sentinel: 'astronauta_lunar',
  mars_warlord: 'marte_ferrugem',
  asteroid_destroyer: 'meteorito_ferro',
  pulsar_avatar: 'avatar_pulsar',
  portal_guardian: 'vazio_etereo',
  solar_titan: 'helio_sol',
  exu_omega: 'exu_sete_catacumbas',
  zeus: 'zeus_olimpo',
  lakers_crow: 'corvo_67',
  exu_bolinha: 'exu_bolinha',
};

export function applySkinToPapaPauRig(
  rig: PapaPauRig,
  skinId: SkinId,
  customSkinOverride?: CustomSkinConfig | null,
): void {
  const c = rig.skinControls;
  c.hairSpikesGroup.visible = false;
  c.ribGroup.visible = false;
  c.suitGroup.visible = false;
  c.suitTieMesh.visible = false;
  c.goldChainMesh.visible = false;
  c.caneGroup.visible = false;
  c.glassesGroup.visible = false;
  c.fedoraGroup.visible = false;
  c.blondeHairGroup.visible = false;
  c.customHairSweptGroup.visible = false;
  c.customHairLongBackGroup.visible = false;
  c.customHairAfroGroup.visible = false;
  c.customHairMohawkGroup.visible = false;
  c.capeGroup.visible = false;
  c.crowGroup.visible = false;
  c.crowBodyGroup.visible = false;
  c.olympianRobeGroup.visible = false;
  c.stormHaloGroup.visible = false;
  c.generalGearGroup.visible = false;
  c.generalPodsGroup.visible = false;
  c.kaijuGroup.visible = false;
  c.titanCoreGroup.visible = false;
  c.cosmicEmperorGroup.visible = false;
  c.beastAlphaGroup.visible = false;
  c.cyberArmorGroup.visible = false;
  c.royalArmorGroup.visible = false;
  c.astralRobeGroup.visible = false;
  c.demonArmorGroup.visible = false;
  c.hornsGroup.visible = false;
  c.crownGroup.visible = false;
  c.haloGroup.visible = false;
  c.militaryCapGroup.visible = false;
  c.beardGroup.visible = false;
  c.panamaGroup.visible = false;
  c.topHatGroup.visible = false;
  c.strawHatGroup.visible = false;
  c.wizardHatGroup.visible = false;
  c.cowboyHatGroup.visible = false;
  c.vikingHelmGroup.visible = false;
  c.samuraiHelmGroup.visible = false;
  c.capGroup.visible = false;
  c.beretGroup.visible = false;
  c.pirateTricornGroup.visible = false;
  c.ushankaGroup.visible = false;
  c.turbanGroup.visible = false;
  c.jesterCapGroup.visible = false;
  c.helmetTacticalGroup.visible = false;
  c.neonVisorGroup.visible = false;
  c.monocleGroup.visible = false;
  c.wingsGroup.visible = false;
  c.wingsFeatheredGroup.visible = false;
  c.wingsBatGroup.visible = false;
  c.wingsMechaGroup.visible = false;
  c.wingsSeraphGroup.visible = false;
  c.jetpackGroup.visible = false;
  c.scarfGroup.visible = false;
  c.backSpikesGroup.visible = false;
  c.antennaGroup.visible = false;
  c.laurelGroup.visible = false;
  c.goateeMesh.visible = false;
  c.stripedOverlayGroup.visible = false;
  c.camoOverlayGroup.visible = false;
  c.propTridentGroup.visible = false;
  c.propKatanasGroup.visible = false;
  c.propVikingShieldGroup.visible = false;
  c.propPharaohNemesGroup.visible = false;
  c.propJackalAnubisGroup.visible = false;
  c.propMedusaSnakesGroup.visible = false;
  c.propGasmaskGroup.visible = false;
  c.propAstronautDomeGroup.visible = false;
  c.propArcaneStaffGroup.visible = false;
  c.propDragonCrestGroup.visible = false;
  c.propSeraphRingsGroup.visible = false;
  c.propWolfSnoutGroup.visible = false;
  c.propWendigoAntlersGroup.visible = false;
  c.propClownRuffGroup.visible = false;
  c.propCyclopsEyeGroup.visible = false;
  c.propSteampunkCogsGroup.visible = false;
  c.propMummyRibbonsGroup.visible = false;
  c.propPirateHookGroup.visible = false;
  c.propSkullFlamesGroup.visible = false;
  c.propWarAxeGroup.visible = false;
  c.propHaloBladesGroup.visible = false;
  c.propPlagueBeakGroup.visible = false;
  c.propKnightVisorGroup.visible = false;
  c.propShoulderRailgunsGroup.visible = false;
  c.propTacticalRadioGroup.visible = false;
  c.propShamanFeathersGroup.visible = false;
  c.propOniMaskGroup.visible = false;
  c.propDjHeadphonesGroup.visible = false;
  c.propBullHornsGroup.visible = false;
  c.propScorpionTailGroup.visible = false;
  c.propNvgArrayGroup.visible = false;
  c.monsterEyesGroup.visible = false;
  c.humanEyesGroup.visible = false;
  c.skullEyesGroup.visible = false;
  c.monsterMawGroup.visible = false;
  c.humanFaceGroup.visible = false;
  c.mustacheMesh.visible = false;
  c.skullSmileGroup.visible = false;
  c.lensMat.color.setHex(0x09090b);
  c.beardMat.color.setHex(0xf8fafc);
  c.blondeMat.color.setHex(0xfde047);
  c.kratosGregoGroup.visible = false;
  c.kratosNordicoGroup.visible = false;
  c.kratosTattooGroup.visible = false;
  c.kratosNordicBeardGroup.visible = false;
  for (const grp of [c.kratosGregoGroup, c.kratosNordicoGroup]) {
    const overlays = grp.userData.armOverlays as THREE.Group[] | undefined;
    if (overlays) overlays.forEach((ov) => (ov.visible = false));
  }
  c.extraCustomizer.setAllHidden();

  const setPapaProportions = (isPapaGaunt: boolean) => {
    c.papaTorsoMesh.visible = isPapaGaunt;
    c.broadTorsoMesh.visible = !isPapaGaunt;
    c.papaCraniumMesh.visible = isPapaGaunt;
    c.humanCraniumMesh.visible = !isPapaGaunt;
    c.pointedEarsGroup.visible = isPapaGaunt;
    c.roundEarsGroup.visible = !isPapaGaunt;
    c.papaNoseMesh.visible = isPapaGaunt;
    rig.leftArm.position.x = isPapaGaunt ? -0.58 : -0.74;
    rig.rightArm.position.x = isPapaGaunt ? 0.58 : 0.74;
    const armThick = isPapaGaunt ? 0.82 : 1.0;
    rig.leftArm.scale.set(armThick, isPapaGaunt ? 1.03 : 1.0, armThick);
    rig.rightArm.scale.set(armThick, isPapaGaunt ? 1.03 : 1.0, armThick);
    rig.leftLeg.position.x = isPapaGaunt ? -0.27 : -0.34;
    rig.rightLeg.position.x = isPapaGaunt ? 0.27 : 0.34;
    const legThick = isPapaGaunt ? 0.84 : 1.0;
    rig.leftLeg.scale.set(legThick, 1.0, legThick);
    rig.rightLeg.scale.set(legThick, 1.0, legThick);
    rig.headGroup.position.set(0, isPapaGaunt ? 3.04 : 3.08, isPapaGaunt ? 0.13 : 0.08);
  };

  const setMonsterLimbs = (isMonsterLimbs: boolean, showLoincloth = isMonsterLimbs) => {
    c.clawGroups.forEach((g) => (g.visible = isMonsterLimbs));
    c.handGroups.forEach((g) => (g.visible = !isMonsterLimbs));
    c.monsterFootMeshes.forEach((m) => (m.visible = isMonsterLimbs));
    c.dressShoeMeshes.forEach((m) => (m.visible = !isMonsterLimbs));
    c.loinclothMesh.visible = showLoincloth;
  };

  const setColors = (skinHex: number, eyeHex: number, eyeEmissiveHex: number) => {
    c.baseSkinHex = skinHex;
    c.baseEyeColorHex = eyeHex;
    c.baseEyeEmissiveHex = eyeEmissiveHex;
    c.skinMat.color.setHex(skinHex);
    c.eyeMat.color.setHex(eyeHex);
    c.eyeMat.emissive.setHex(eyeEmissiveHex);
  };

  const def =
    skinId === CUSTOM_SKIN_ID
      ? buildCustomSkinDef(customSkinOverride ?? loadCustomSkinConfig())
      : (SKIN_BY_ID[skinId] ?? SKIN_CATALOG[0]);
  const primary = cssToHex(def.primaryCss, 0x8e9093);
  const secondary = cssToHex(def.secondaryCss, 0x18181b);
  const accent = cssToHex(def.accentCss, 0xa3e635);
  const eye = cssToHex(def.eyeCss, 0xfef08a);
  const shirt = cssToHex(def.shirtCss, 0xf8fafc);

  c.hatMat.color.setHex(secondary);
  c.hatBandMat.color.setHex(accent);
  c.accentMat.color.setHex(accent);
  c.accentMat.emissive.setHex(accent);
  c.accentMat.emissiveIntensity =
    def.archetype === 'cyber' ||
    def.archetype === 'angel' ||
    def.pattern === 'neon_trim' ||
    def.materialFinish === 'neon_glow'
      ? 1.15
      : 0.45;
  c.armorMat.color.setHex(secondary);
  c.papaScleraMat.color.setHex(skinId === 'papa_pau' ? 0xfef08a : eye);
  c.papaScleraMat.emissive.setHex(skinId === 'papa_pau' ? 0xfef08a : eye);

  // Resolve distinct body variant
  const bodyVariant =
    def.bodyVariant ??
    (def.archetype === 'cyber'
      ? 'cyber_armor'
      : def.archetype === 'king'
        ? 'royal_armor'
        : def.archetype === 'angel'
          ? 'astral_robe'
          : def.archetype === 'horned'
            ? 'demon_armor'
            : def.archetype === 'crow'
              ? 'crow_lakers'
              : def.archetype === 'zeus'
                ? 'olympian_robe'
                : def.archetype === 'general'
                  ? 'general_pods'
                  : def.archetype === 'blonde_boss'
                    ? 'tuxedo_open'
                    : def.archetype === 'suit' || def.archetype === 'fedora' || def.archetype === 'cape_skull'
                      ? 'suit'
                      : 'papa');

  if (def.id === CUSTOM_SKIN_ID) {
    const isPapaBody = bodyVariant === 'papa';
    const isHumanFace = def.humanFace !== false;
    setPapaProportions(isPapaBody);
    setColors(primary, eye, isHumanFace ? 0x000000 : eye);
    c.suitMat.color.setHex(secondary);
    c.shirtMat.color.setHex(shirt);
    c.tieMat.color.setHex(accent);
    c.clothMat.color.setHex(secondary);
    c.clawMat.color.setHex(accent);
    c.mawMat.color.setHex(secondary);
    c.armorMat.color.setHex(secondary);
    c.shoeMat.color.setHex(0x09090b);

    const extraBody = c.extraCustomizer.extraBodyGroups[bodyVariant];
    if (extraBody) {
      extraBody.visible = true;
    } else {
      switch (bodyVariant) {
        case 'papa':
          c.ribGroup.visible = true;
          break;
        case 'suit':
          c.suitGroup.visible = true;
          c.suitTieMesh.visible = true;
          break;
        case 'tuxedo_open':
          c.suitGroup.visible = true;
          c.goldChainMesh.visible = true;
          break;
        case 'general_pods':
          c.suitGroup.visible = true;
          c.generalGearGroup.visible = true;
          c.generalPodsGroup.visible = true;
          break;
        case 'crow_lakers':
          c.crowBeakMat.color.setHex(accent);
          c.crowBodyGroup.visible = true;
          c.crowJerseySolidMesh.visible = true;
          break;
        case 'olympian_robe':
          c.olympianRobeGroup.visible = true;
          break;
        case 'kaiju':
          c.kaijuGroup.visible = true;
          break;
        case 'titan_core':
          c.titanCoreGroup.visible = true;
          break;
        case 'cosmic_emperor':
          c.cosmicEmperorGroup.visible = true;
          break;
        case 'beast_alpha':
          c.beastAlphaGroup.visible = true;
          break;
        case 'cyber_armor':
          c.cyberArmorGroup.visible = true;
          break;
        case 'royal_armor':
          c.royalArmorGroup.visible = true;
          break;
        case 'astral_robe':
          c.astralRobeGroup.visible = true;
          break;
        case 'demon_armor':
          c.demonArmorGroup.visible = true;
          break;
        case 'clean':
        default:
          break;
      }
    }
    setMonsterLimbs(!isHumanFace, isPapaBody);
  } else if (isKratosSkin(skinId)) {
    setPapaProportions(false);
    setColors(primary, eye, 0x000000);
    c.clothMat.color.setHex(secondary);
    c.shoeMat.color.setHex(skinId === 'kratos_grego' ? 0x5c341f : 0x261d17);
    c.humanEyesGroup.visible = true;
    c.humanFaceGroup.visible = true;
    c.kratosTattooGroup.visible = true;
    if (skinId === 'kratos_grego') {
      c.kratosGregoGroup.visible = true;
      const overlays = c.kratosGregoGroup.userData.armOverlays as THREE.Group[] | undefined;
      if (overlays) overlays.forEach((ov) => (ov.visible = true));
      c.facialHairMat.color.setHex(0x181412);
      c.goateeMesh.visible = true;
    } else {
      c.kratosNordicoGroup.visible = true;
      const overlays = c.kratosNordicoGroup.userData.armOverlays as THREE.Group[] | undefined;
      if (overlays) overlays.forEach((ov) => (ov.visible = true));
      c.kratosNordicBeardGroup.visible = true;
    }
    setMonsterLimbs(false, false);
  } else if (bodyVariant === 'clean') {
    setPapaProportions(false);
    setColors(primary, eye, def.humanFace === false ? eye : 0x000000);
    c.clothMat.color.setHex(secondary);
    c.clawMat.color.setHex(accent);
    c.mawMat.color.setHex(secondary);
    c.shoeMat.color.setHex(0x09090b);
    if (def.humanFace === false) {
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      c.pointedEarsGroup.visible = true;
      c.roundEarsGroup.visible = false;
    } else {
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
    }
    setMonsterLimbs(false, false);
  } else switch (def.archetype) {
    case 'suit':
      setPapaProportions(false);
      setColors(primary, eye, 0x000000);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.shoeMat.color.setHex(0x09090b);
      c.suitGroup.visible = true;
      if (bodyVariant === 'tuxedo_open') {
        c.suitTieMesh.visible = false;
        c.goldChainMesh.visible = true;
      } else {
        c.suitTieMesh.visible = true;
      }
      c.glassesGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      setMonsterLimbs(false, false);
      break;
    case 'fedora':
      setPapaProportions(false);
      setColors(primary, eye, eye);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.hatMat.color.setHex(secondary);
      c.hatBandMat.color.setHex(accent);
      c.shoeMat.color.setHex(secondary === 0xf8fafc ? 0xf8fafc : 0x09090b);
      c.facialHairMat.color.setHex(0x18181b);
      c.suitGroup.visible = true;
      c.suitTieMesh.visible = true;
      c.fedoraGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      c.mustacheMesh.visible = true;
      if (skinId === 'exu_bolinha') {
        c.goateeMesh.visible = true;
      }
      setMonsterLimbs(false, false);
      break;
    case 'cape_skull':
      setPapaProportions(false);
      setColors(primary, eye, eye);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.hatMat.color.setHex(0x09090b);
      c.hatBandMat.color.setHex(accent);
      c.shoeMat.color.setHex(0x09090b);
      c.suitGroup.visible = true;
      c.suitTieMesh.visible = true;
      c.fedoraGroup.visible = true;
      c.capeGroup.visible = true;
      c.skullEyesGroup.visible = true;
      c.skullSmileGroup.visible = true;
      setMonsterLimbs(false, false);
      break;
    case 'blonde_boss':
      setPapaProportions(false);
      setColors(primary, 0x1e293b, 0x000000);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.shoeMat.color.setHex(0x78350f);
      c.facialHairMat.color.setHex(0xd97706);
      c.glassesGroup.visible = true;
      c.blondeHairGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      c.mustacheMesh.visible = true;
      if (bodyVariant === 'royal_armor') {
        c.royalArmorGroup.visible = true;
        c.armorMat.color.setHex(secondary);
        setMonsterLimbs(false, false);
      } else {
        c.suitGroup.visible = true;
        c.suitTieMesh.visible = bodyVariant !== 'tuxedo_open';
        c.goldChainMesh.visible = bodyVariant === 'tuxedo_open';
        setMonsterLimbs(false, false);
      }
      break;
    case 'crow':
      setPapaProportions(false);
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(accent);
      c.suitMat.color.setHex(secondary);
      c.crowBeakMat.color.setHex(skinId === 'corvo_67' ? 0x27272a : accent);
      c.crowBodyGroup.visible = true;
      if (skinId === 'corvo_67' && c.crowJerseyTexMesh) {
        c.crowJerseyTexMesh.visible = true;
        c.crowJerseySolidMesh.visible = false;
      } else {
        if (c.crowJerseyTexMesh) c.crowJerseyTexMesh.visible = false;
        c.crowJerseySolidMesh.visible = true;
      }
      c.crowGroup.visible = true;
      c.wingsGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      setMonsterLimbs(true, false);
      break;
    case 'general':
      setPapaProportions(false);
      setColors(primary, eye, 0x000000);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.hatMat.color.setHex(secondary);
      c.hatBandMat.color.setHex(skinId === 'general_guerra' ? 0xef4444 : accent);
      c.shoeMat.color.setHex(0x09090b);
      c.facialHairMat.color.setHex(0x27272a);
      c.suitGroup.visible = true;
      c.suitTieMesh.visible = false;
      c.generalGearGroup.visible = true;
      c.generalPodsGroup.visible = bodyVariant === 'general_pods';
      c.militaryCapGroup.visible = true;
      c.glassesGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      c.mustacheMesh.visible = true;
      setMonsterLimbs(false, false);
      break;
    case 'zeus':
      setPapaProportions(false);
      setColors(primary, eye, accent);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.hatMat.color.setHex(secondary);
      c.shoeMat.color.setHex(accent);
      c.crownGroup.visible = true;
      c.beardGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      if (bodyVariant === 'cosmic_emperor') {
        c.cosmicEmperorGroup.visible = true;
        c.armorMat.color.setHex(secondary);
        c.stormHaloGroup.visible = true;
      } else if (bodyVariant === 'royal_armor') {
        c.royalArmorGroup.visible = true;
        c.armorMat.color.setHex(secondary);
      } else {
        c.olympianRobeGroup.visible = true;
        c.stormHaloGroup.visible = true;
      }
      setMonsterLimbs(false, false);
      break;
    case 'king':
      setPapaProportions(false);
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(accent);
      c.mawMat.color.setHex(secondary);
      c.armorMat.color.setHex(secondary);
      c.crownGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      if (bodyVariant === 'kaiju') {
        c.kaijuGroup.visible = true;
        c.backSpikesGroup.visible = true;
      } else if (bodyVariant === 'titan_core') {
        c.titanCoreGroup.visible = true;
      } else if (bodyVariant === 'cosmic_emperor') {
        c.cosmicEmperorGroup.visible = true;
        c.stormHaloGroup.visible = true;
      } else if (bodyVariant === 'olympian_robe') {
        c.suitMat.color.setHex(secondary);
        c.olympianRobeGroup.visible = true;
      } else if (bodyVariant === 'astral_robe') {
        c.astralRobeGroup.visible = true;
      } else {
        c.royalArmorGroup.visible = true;
      }
      setMonsterLimbs(false, false);
      break;
    case 'angel':
      setPapaProportions(false);
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(accent);
      c.mawMat.color.setHex(secondary);
      c.hatMat.color.setHex(secondary);
      c.armorMat.color.setHex(secondary);
      c.haloGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      if (bodyVariant === 'cosmic_emperor') {
        c.cosmicEmperorGroup.visible = true;
        c.stormHaloGroup.visible = true;
      } else if (bodyVariant === 'demon_armor') {
        c.demonArmorGroup.visible = true;
      } else {
        c.astralRobeGroup.visible = true;
      }
      setMonsterLimbs(false, false);
      break;
    case 'horned':
      setPapaProportions(false);
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(accent);
      c.mawMat.color.setHex(secondary);
      c.armorMat.color.setHex(secondary);
      c.monsterEyesGroup.visible = true;
      if (bodyVariant === 'kaiju') {
        c.kaijuGroup.visible = true;
        c.backSpikesGroup.visible = true;
      } else if (bodyVariant === 'titan_core') {
        c.titanCoreGroup.visible = true;
        c.hornsGroup.visible = true;
      } else if (bodyVariant === 'beast_alpha') {
        c.beastAlphaGroup.visible = true;
        c.hornsGroup.visible = true;
        c.pointedEarsGroup.visible = true;
      } else if (bodyVariant === 'royal_armor') {
        c.royalArmorGroup.visible = true;
        c.hornsGroup.visible = true;
      } else {
        c.demonArmorGroup.visible = true;
        c.hornsGroup.visible = true;
        c.monsterMawGroup.visible = true;
      }
      setMonsterLimbs(true, false);
      break;
    case 'cyber':
      setPapaProportions(false);
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(accent);
      c.mawMat.color.setHex(secondary);
      c.armorMat.color.setHex(secondary);
      if (bodyVariant === 'cosmic_emperor') {
        c.cosmicEmperorGroup.visible = true;
        c.stormHaloGroup.visible = true;
      } else {
        c.cyberArmorGroup.visible = true;
      }
      c.monsterEyesGroup.visible = true;
      setMonsterLimbs(false, false);
      break;
    case 'monster':
    default:
      if (bodyVariant === 'kaiju') {
        setPapaProportions(false);
        setColors(primary, eye, accent);
        c.armorMat.color.setHex(secondary);
        c.kaijuGroup.visible = true;
        c.backSpikesGroup.visible = true;
        c.monsterEyesGroup.visible = true;
        setMonsterLimbs(true, false);
      } else {
        setPapaProportions(true);
        setColors(primary, eye, accent);
        c.clothMat.color.setHex(skinId === 'papa_pau' ? 0x0b0b0e : secondary);
        c.clawMat.color.setHex(skinId === 'papa_pau' ? 0x222327 : secondary);
        c.mawMat.color.setHex(skinId === 'papa_pau' ? 0xb91c1c : secondary);
        c.hairSpikesGroup.visible = true;
        c.ribGroup.visible = true;
        c.monsterEyesGroup.visible = true;
        c.monsterMawGroup.visible = true;
        setMonsterLimbs(true, true);
      }
      break;
  }

  // Apply realistic procedural surface textures & PBR finishes per skin
  const hasHumanFace =
    def.humanFace !== undefined
      ? def.humanFace
      : bodyVariant === 'suit' ||
        bodyVariant === 'tuxedo_open' ||
        bodyVariant === 'olympian_robe' ||
        bodyVariant === 'general_pods' ||
        def.archetype === 'suit' ||
        def.archetype === 'fedora' ||
        def.archetype === 'blonde_boss' ||
        def.archetype === 'general' ||
        def.archetype === 'zeus' ||
        def.archetype === 'angel' ||
        def.archetype === 'cape_skull' ||
        def.id === 'farao_ouro' ||
        def.id === 'shogun_carmim' ||
        def.id === 'odin_nordico' ||
        def.id === 'rei_mago';

  if (def.hairCss) {
    const hHex = cssToHex(def.hairCss, 0x18181b);
    c.facialHairMat.color.setHex(hHex);
    c.beardMat.color.setHex(hHex);
    c.blondeMat.color.setHex(hHex);
  }

  if (def.id === CUSTOM_SKIN_ID) {
    c.humanEyesGroup.visible = hasHumanFace;
    c.humanFaceGroup.visible = hasHumanFace;
    c.monsterEyesGroup.visible = !hasHumanFace;
    c.monsterMawGroup.visible = !hasHumanFace;
    c.pointedEarsGroup.visible = !hasHumanFace;
    c.roundEarsGroup.visible = hasHumanFace;
  }

  if (def.hairStyle !== undefined) {
    c.hairSpikesGroup.visible = false;
    c.blondeHairGroup.visible = false;
    c.customHairSweptGroup.visible = false;
    c.customHairLongBackGroup.visible = false;
    c.customHairAfroGroup.visible = false;
    c.customHairMohawkGroup.visible = false;
    switch (def.hairStyle) {
      case 'spiky':
        c.hairSpikesGroup.visible = true;
        break;
      case 'swept':
        c.customHairSweptGroup.visible = true;
        break;
      case 'long_back':
        c.customHairLongBackGroup.visible = true;
        break;
      case 'afro':
        c.customHairAfroGroup.visible = true;
        break;
      case 'mohawk':
        c.customHairMohawkGroup.visible = true;
        break;
      default: {
        const extraHair = c.extraCustomizer.extraHairGroups[def.hairStyle];
        if (extraHair) extraHair.visible = true;
        break;
      }
    }
  }

  const outfitTex = getCachedSkinSurfaceTexture(
    def.surfaceStyle,
    def.secondaryCss,
    def.primaryCss,
    def.accentCss,
  );
  const fullBodyTex = getCachedSkinSurfaceTexture(
    def.surfaceStyle,
    def.primaryCss,
    def.secondaryCss,
    def.accentCss,
  );
  const humanFaceTex = getCachedSkinSurfaceTexture(
    'organic',
    def.primaryCss,
    def.secondaryCss,
    def.accentCss,
  );

  // Use neutral white multiplier so baked procedural colors render cleanly & Fury/Frost tint works
  c.skinMat.map = hasHumanFace ? humanFaceTex : fullBodyTex;
  c.baseSkinHex = 0xffffff;
  c.skinMat.color.setHex(0xffffff);
  c.skinMat.needsUpdate = true;
  applyMaterialFinish(c.skinMat, hasHumanFace ? 'organic' : def.materialFinish, accent);

  [c.suitMat, c.armorMat, c.hatMat].forEach((m) => {
    m.map = outfitTex;
    m.color.setHex(0xffffff);
    m.needsUpdate = true;
    applyMaterialFinish(m, def.materialFinish, accent);
  });

  if (def.hasCane) {
    c.caneGroup.visible = true;
  }

  // Granular visual trait overrides
  if (def.hatStyle !== undefined) {
    c.fedoraGroup.visible = false;
    c.militaryCapGroup.visible = false;
    c.panamaGroup.visible = false;
    c.topHatGroup.visible = false;
    c.strawHatGroup.visible = false;
    c.wizardHatGroup.visible = false;
    c.cowboyHatGroup.visible = false;
    c.vikingHelmGroup.visible = false;
    c.samuraiHelmGroup.visible = false;
    c.capGroup.visible = false;
    c.beretGroup.visible = false;
    c.pirateTricornGroup.visible = false;
    c.ushankaGroup.visible = false;
    c.turbanGroup.visible = false;
    c.jesterCapGroup.visible = false;
    c.helmetTacticalGroup.visible = false;
    if (def.hatStyle !== 'none') {
      c.hairSpikesGroup.visible = false;
    }
    switch (def.hatStyle) {
      case 'fedora':
        c.fedoraGroup.visible = true;
        break;
      case 'panama':
        c.panamaGroup.visible = true;
        break;
      case 'top_hat':
        c.topHatGroup.visible = true;
        break;
      case 'straw_hat':
        c.strawHatGroup.visible = true;
        break;
      case 'wizard_hat':
        c.wizardHatGroup.visible = true;
        break;
      case 'cowboy_hat':
        c.cowboyHatGroup.visible = true;
        break;
      case 'viking_helm':
        c.vikingHelmGroup.visible = true;
        break;
      case 'samurai_helm':
        c.samuraiHelmGroup.visible = true;
        break;
      case 'cap':
        c.capGroup.visible = true;
        break;
      case 'beret':
        c.beretGroup.visible = true;
        break;
      case 'pirate_tricorn':
        c.pirateTricornGroup.visible = true;
        break;
      case 'ushanka':
        c.ushankaGroup.visible = true;
        break;
      case 'turban':
        c.turbanGroup.visible = true;
        break;
      case 'jester_cap':
        c.jesterCapGroup.visible = true;
        break;
      case 'helmet_tactical':
        c.helmetTacticalGroup.visible = true;
        break;
      case 'military_cap':
        c.militaryCapGroup.visible = true;
        break;
      default: {
        const extraHat = c.extraCustomizer.extraHatGroups[def.hatStyle];
        if (extraHat) extraHat.visible = true;
        break;
      }
    }
  }

  if (def.eyewear !== undefined) {
    c.glassesGroup.visible = false;
    c.neonVisorGroup.visible = false;
    c.monocleGroup.visible = false;
    switch (def.eyewear) {
      case 'shades':
        c.lensMat.color.setHex(0x09090b);
        c.glassesGroup.visible = true;
        break;
      case 'gold_shades':
        c.lensMat.color.setHex(0xca8a04);
        c.glassesGroup.visible = true;
        break;
      case 'neon_visor':
        c.neonVisorGroup.visible = true;
        break;
      case 'monocle':
        c.monocleGroup.visible = true;
        break;
      default: {
        const extraEye = c.extraCustomizer.extraEyewearGroups[def.eyewear];
        if (extraEye) extraEye.visible = true;
        break;
      }
    }
  }

  if (def.backAccessory !== undefined) {
    c.capeGroup.visible = false;
    c.wingsGroup.visible = false;
    c.jetpackGroup.visible = false;
    c.scarfGroup.visible = false;
    c.backSpikesGroup.visible = false;
    switch (def.backAccessory) {
      case 'cape':
        c.capeGroup.visible = true;
        break;
      case 'wings':
        c.wingsGroup.visible = true;
        break;
      case 'jetpack':
        c.jetpackGroup.visible = true;
        break;
      case 'scarf':
        c.scarfGroup.visible = true;
        break;
      case 'spikes_back':
        c.backSpikesGroup.visible = true;
        break;
      default: {
        const extraBack = c.extraCustomizer.extraBackGroups[def.backAccessory];
        if (extraBack) extraBack.visible = true;
        break;
      }
    }
  }

  // Activate requested wing style when wings are visible
  if (c.wingsGroup.visible) {
    const ws = def.wingStyle ?? 'feathered';
    c.wingsFeatheredGroup.visible = ws === 'feathered';
    c.wingsBatGroup.visible = ws === 'bat';
    c.wingsMechaGroup.visible = ws === 'mecha';
    c.wingsSeraphGroup.visible = ws === 'seraph';
    const extraWing = c.extraCustomizer.extraWingGroups[ws];
    if (extraWing) extraWing.visible = true;
  }

  if (def.headgearExtra !== undefined) {
    c.hornsGroup.visible = false;
    c.crownGroup.visible = false;
    c.haloGroup.visible = false;
    c.antennaGroup.visible = false;
    c.laurelGroup.visible = false;
    switch (def.headgearExtra) {
      case 'horns':
        c.hornsGroup.visible = true;
        break;
      case 'crown':
        c.crownGroup.visible = true;
        break;
      case 'halo':
        c.haloGroup.visible = true;
        break;
      case 'antenna':
        c.antennaGroup.visible = true;
        break;
      case 'laurel':
        c.laurelGroup.visible = true;
        break;
      default: {
        const extraHg = c.extraCustomizer.extraHeadgearGroups[def.headgearExtra];
        if (extraHg) extraHg.visible = true;
        break;
      }
    }
  }

  if (def.hasHalo) {
    c.haloGroup.visible = true;
  }

  if (def.facialHair !== undefined) {
    c.mustacheMesh.visible = false;
    c.goateeMesh.visible = false;
    c.beardGroup.visible = false;
    switch (def.facialHair) {
      case 'mustache':
        c.mustacheMesh.visible = true;
        if (skinId === 'exu_bolinha') c.goateeMesh.visible = true;
        break;
      case 'goatee':
        c.goateeMesh.visible = true;
        break;
      case 'full_beard':
        c.beardGroup.visible = true;
        break;
      default: {
        const extraFh = c.extraCustomizer.extraFacialHairGroups[def.facialHair];
        if (extraFh) extraFh.visible = true;
        break;
      }
    }
  }

  if (def.pattern === 'striped') {
    c.stripedOverlayGroup.visible = true;
  } else if (def.pattern === 'camo') {
    c.camoOverlayGroup.visible = true;
  } else if (def.pattern && def.pattern !== 'solid' && def.pattern !== 'neon_trim') {
    const extraPat = c.extraCustomizer.extraPatternGroups[def.pattern];
    if (extraPat) extraPat.visible = true;
  }

  // Unique Signature 3D Prop per skin
  switch (def.uniqueProp) {
    case 'trident':
      c.propTridentGroup.visible = true;
      break;
    case 'katanas':
      c.propKatanasGroup.visible = true;
      break;
    case 'viking_shield':
      c.propVikingShieldGroup.visible = true;
      break;
    case 'pharaoh_nemes':
      c.propPharaohNemesGroup.visible = true;
      c.crownGroup.visible = false;
      break;
    case 'jackal_anubis':
      c.propJackalAnubisGroup.visible = true;
      c.roundEarsGroup.visible = false;
      break;
    case 'medusa_snakes':
      c.propMedusaSnakesGroup.visible = true;
      break;
    case 'gasmask':
      c.propGasmaskGroup.visible = true;
      c.mustacheMesh.visible = false;
      break;
    case 'astronaut_dome':
      c.propAstronautDomeGroup.visible = true;
      break;
    case 'arcane_staff':
      c.propArcaneStaffGroup.visible = true;
      break;
    case 'dragon_crest':
      c.propDragonCrestGroup.visible = true;
      break;
    case 'seraph_rings':
      c.propSeraphRingsGroup.visible = true;
      break;
    case 'wolf_snout':
      c.propWolfSnoutGroup.visible = true;
      break;
    case 'wendigo_antlers':
      c.propWendigoAntlersGroup.visible = true;
      c.hornsGroup.visible = false;
      break;
    case 'clown_ruff':
      c.propClownRuffGroup.visible = true;
      c.papaNoseMesh.visible = false;
      break;
    case 'cyclops_eye':
      c.propCyclopsEyeGroup.visible = true;
      c.monsterEyesGroup.visible = false;
      c.humanEyesGroup.visible = false;
      break;
    case 'steampunk_cogs':
      c.propSteampunkCogsGroup.visible = true;
      break;
    case 'mummy_ribbons':
      c.propMummyRibbonsGroup.visible = true;
      c.hairSpikesGroup.visible = false;
      break;
    case 'pirate_hook':
      c.propPirateHookGroup.visible = true;
      if (c.handGroups[0]) c.handGroups[0].visible = false;
      if (c.clawGroups[0]) c.clawGroups[0].visible = false;
      break;
    case 'skull_flames':
      c.propSkullFlamesGroup.visible = true;
      break;
    case 'war_axe':
      c.propWarAxeGroup.visible = true;
      break;
    case 'halo_blades':
      c.propHaloBladesGroup.visible = true;
      break;
    case 'plague_beak':
      c.propPlagueBeakGroup.visible = true;
      c.papaNoseMesh.visible = false;
      c.humanEyesGroup.visible = false;
      c.monsterEyesGroup.visible = false;
      break;
    case 'knight_visor':
      c.propKnightVisorGroup.visible = true;
      c.humanEyesGroup.visible = false;
      c.monsterEyesGroup.visible = false;
      break;
    case 'shoulder_railguns':
      c.propShoulderRailgunsGroup.visible = true;
      break;
    case 'tactical_radio':
      c.propTacticalRadioGroup.visible = true;
      break;
    case 'shaman_feathers':
      c.propShamanFeathersGroup.visible = true;
      break;
    case 'oni_mask':
      c.propOniMaskGroup.visible = true;
      c.mustacheMesh.visible = false;
      break;
    case 'dj_headphones':
      c.propDjHeadphonesGroup.visible = true;
      break;
    case 'bull_horns':
      c.propBullHornsGroup.visible = true;
      c.hornsGroup.visible = false;
      break;
    case 'scorpion_tail':
      c.propScorpionTailGroup.visible = true;
      break;
    case 'nvg_array':
      c.propNvgArrayGroup.visible = true;
      break;
    default:
      if (def.uniqueProp && def.uniqueProp !== 'none') {
        const extraProp = c.extraCustomizer.extraPropGroups[def.uniqueProp];
        if (extraProp) extraProp.visible = true;
        if (def.uniqueProp === 'boxing_gloves') {
          c.handGroups.forEach((g) => (g.visible = false));
          c.clawGroups.forEach((g) => (g.visible = false));
        } else if (def.uniqueProp === 'mech_claw') {
          if (c.handGroups[0]) c.handGroups[0].visible = false;
          if (c.clawGroups[0]) c.clawGroups[0].visible = false;
        }
      }
      break;
  }

  // Ensure Kratos skins keep their exact bespoke facial hair and armor intact
  if (isKratosSkin(skinId)) {
    c.mustacheMesh.visible = false;
    c.beardGroup.visible = false;
    c.goateeMesh.visible = skinId === 'kratos_grego';
    c.kratosNordicBeardGroup.visible = skinId === 'kratos_nordico';
  }
}

let cachedSpongeGeo: { spongeBody: THREE.BufferGeometry; details: THREE.BufferGeometry; shadow: THREE.PlaneGeometry } | null = null;
const cachedSpongeMats = new Map<string, THREE.MeshStandardMaterial>();
const cachedShadowMats = new Map<string, THREE.MeshBasicMaterial>();

function getCachedShadowMat(shadowTex: THREE.Texture, opacity = 0.48): THREE.MeshBasicMaterial {
  const key = `${shadowTex.uuid}_${opacity}`;
  let mat = cachedShadowMats.get(key);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity });
    cachedShadowMats.set(key, mat);
  }
  return mat;
}

export function createSpongeRig(spongeTex: THREE.Texture, shadowTex: THREE.Texture): THREE.Group {
  if (!cachedSpongeGeo) {
    const bodyShape = new THREE.Shape();
    const bw = 0.52;
    const bh = 0.48;
    const cr = 0.09;
    bodyShape.moveTo(-bw + cr, -bh);
    bodyShape.lineTo(bw - cr, -bh);
    bodyShape.quadraticCurveTo(bw, -bh, bw, -bh + cr);
    bodyShape.lineTo(bw, bh - cr);
    bodyShape.quadraticCurveTo(bw, bh, bw - cr, bh);
    bodyShape.lineTo(-bw + cr, bh);
    bodyShape.quadraticCurveTo(-bw, bh, -bw, bh - cr);
    bodyShape.lineTo(-bw, -bh + cr);
    bodyShape.quadraticCurveTo(-bw, -bh, -bw + cr, -bh);

    const spongeParts: THREE.BufferGeometry[] = [];
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    bodyGeo.center();
    bodyGeo.translate(0, 1.28, 0);
    spongeParts.push(bodyGeo);

    [-0.24, 0.24].forEach((x) => {
      const leg = new THREE.CylinderGeometry(0.055, 0.052, 0.24, 6);
      leg.translate(x, 0.16, 0);
      spongeParts.push(leg);

      const side = x < 0 ? -1 : 1;
      const arm = new THREE.CapsuleGeometry(0.045, 0.34, 3, 6);
      arm.rotateZ(-side * 0.22);
      arm.translate(side * 0.72, 0.78, 0.05);
      const hand = new THREE.SphereGeometry(0.075, 6, 6);
      hand.translate(side * 0.78, 0.56, 0.08);
      spongeParts.push(arm, hand);
    });

    const nose = new THREE.CapsuleGeometry(0.055, 0.18, 3, 6);
    nose.rotateX(Math.PI / 2);
    nose.translate(0, 1.25, 0.37);
    spongeParts.push(nose);

    const detailParts: Array<{ geo: THREE.BufferGeometry; hex: number }> = [];
    const shirt = new THREE.BoxGeometry(1.14, 0.2, 0.56);
    shirt.translate(0, 0.7, 0);
    detailParts.push({ geo: shirt, hex: 0xf8fafc });

    [-0.14, 0.14].forEach((cx) => {
      const collarFlap = new THREE.ConeGeometry(0.11, 0.18, 3);
      collarFlap.rotateX(Math.PI);
      collarFlap.rotateY(cx < 0 ? 0.2 : -0.2);
      collarFlap.translate(cx, 0.72, 0.29);
      detailParts.push({ geo: collarFlap, hex: 0xf8fafc });
    });

    const pants = new THREE.BoxGeometry(1.15, 0.34, 0.57);
    pants.translate(0, 0.44, 0);
    detailParts.push({ geo: pants, hex: 0x78350f });

    [-0.36, -0.14, 0.14, 0.36].forEach((bx) => {
      const beltSeg = new THREE.BoxGeometry(0.16, 0.06, 0.59);
      beltSeg.translate(bx, 0.56, 0);
      detailParts.push({ geo: beltSeg, hex: 0x18181b });
    });

    const tieKnot = new THREE.BoxGeometry(0.14, 0.1, 0.08);
    tieKnot.translate(0, 0.72, 0.3);
    const tieBlade = new THREE.ConeGeometry(0.11, 0.36, 4);
    tieBlade.rotateX(Math.PI);
    tieBlade.scale(1.0, 1.0, 0.35);
    tieBlade.translate(0, 0.51, 0.3);
    detailParts.push({ geo: tieKnot, hex: 0xdc2626 }, { geo: tieBlade, hex: 0xdc2626 });

    [-0.24, 0.24].forEach((x) => {
      const thigh = new THREE.CylinderGeometry(0.11, 0.08, 0.14, 6);
      thigh.translate(x, 0.26, 0);
      const sock = new THREE.CylinderGeometry(0.064, 0.064, 0.11, 6);
      sock.translate(x, 0.1, 0);
      const sockBand = new THREE.CylinderGeometry(0.066, 0.066, 0.025, 6);
      sockBand.translate(x, 0.13, 0);
      const shoeSole = new THREE.BoxGeometry(0.21, 0.1, 0.26);
      shoeSole.translate(x, 0.05, 0.03);
      const shoeToe = new THREE.SphereGeometry(0.105, 7, 6);
      shoeToe.scale(1.0, 0.65, 1.25);
      shoeToe.translate(x, 0.06, 0.14);
      detailParts.push(
        { geo: thigh, hex: 0x78350f },
        { geo: sock, hex: 0xf8fafc },
        { geo: sockBand, hex: 0xdc2626 },
        { geo: shoeSole, hex: 0x09090b },
        { geo: shoeToe, hex: 0x09090b },
      );

      const side = x < 0 ? -1 : 1;
      const sleeve = new THREE.CylinderGeometry(0.1, 0.11, 0.16, 6);
      sleeve.rotateZ(-side * 0.25);
      sleeve.translate(side * 0.63, 1.0, 0);
      detailParts.push({ geo: sleeve, hex: 0xf8fafc });

      const eyeWhite = new THREE.SphereGeometry(0.185, 8, 8);
      eyeWhite.scale(0.95, 1.05, 0.65);
      eyeWhite.translate(x * 0.85, 1.42, 0.27);
      const iris = new THREE.SphereGeometry(0.095, 7, 7);
      iris.scale(1, 1, 0.55);
      iris.translate(x * 0.85, 1.42, 0.36);
      const pupil = new THREE.SphereGeometry(0.052, 6, 6);
      pupil.translate(x * 0.85, 1.42, 0.4);
      detailParts.push(
        { geo: eyeWhite, hex: 0xffffff },
        { geo: iris, hex: 0x0ea5e9 },
        { geo: pupil, hex: 0x09090b },
      );

      for (let l = -1; l <= 1; l++) {
        const lash = new THREE.BoxGeometry(0.024, 0.09, 0.03);
        lash.rotateZ(-l * 0.25);
        lash.translate(x * 0.85 + l * 0.075, 1.63, 0.32);
        detailParts.push({ geo: lash, hex: 0x09090b });
      }
    });

    const smileArch = new THREE.TorusGeometry(0.22, 0.022, 5, 10, Math.PI * 0.78);
    smileArch.rotateZ(Math.PI * 1.11);
    smileArch.translate(0, 1.16, 0.29);
    detailParts.push({ geo: smileArch, hex: 0x09090b });

    [-0.08, 0.08].forEach((tx) => {
      const tooth = new THREE.BoxGeometry(0.11, 0.13, 0.05);
      tooth.translate(tx, 1.01, 0.3);
      detailParts.push({ geo: tooth, hex: 0xffffff });
    });

    const shadowGeo = new THREE.PlaneGeometry(1.85, 1.85);
    shadowGeo.rotateX(-Math.PI / 2);
    shadowGeo.translate(0, 0.02, 0);

    cachedSpongeGeo = {
      spongeBody: safeMerge(spongeParts, true),
      details: mergeColoredParts(detailParts, true),
      shadow: shadowGeo,
    };
  }

  let spongeMat = cachedSpongeMats.get(spongeTex.uuid);
  if (!spongeMat) {
    spongeMat = new THREE.MeshStandardMaterial({
      map: spongeTex,
      roughness: 0.82,
      metalness: 0.02,
    });
    cachedSpongeMats.set(spongeTex.uuid, spongeMat);
  }
  const detailMat = getSharedMat(0xffffff, 0.52, 0.08);
  if (!detailMat.vertexColors) {
    detailMat.vertexColors = true;
    detailMat.needsUpdate = true;
  }

  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(cachedSpongeGeo.shadow, getCachedShadowMat(shadowTex, 0.48)),
    new THREE.Mesh(cachedSpongeGeo.spongeBody, spongeMat),
    new THREE.Mesh(cachedSpongeGeo.details, detailMat),
  );
  return group;
}

let cachedWolfGeo: { body: THREE.BufferGeometry; eyes: THREE.BufferGeometry; shadow: THREE.PlaneGeometry } | null = null;

export function createForestWolfRig(shadowTex: THREE.Texture): THREE.Group {
  if (!cachedWolfGeo) {
    const parts: Array<{ geo: THREE.BufferGeometry; hex: number }> = [];

    const chest = new THREE.CapsuleGeometry(0.38, 0.56, 4, 8);
    chest.rotateX(Math.PI / 2);
    chest.scale(0.95, 1.0, 1.08);
    chest.translate(0, 0.84, 0.25);
    parts.push({ geo: chest, hex: 0x2d2d34 });

    const waist = new THREE.CapsuleGeometry(0.28, 0.56, 4, 8);
    waist.rotateX(Math.PI / 2);
    waist.translate(0, 0.78, -0.35);
    parts.push({ geo: waist, hex: 0x2d2d34 });

    const ruff = new THREE.ConeGeometry(0.45, 0.58, 7);
    ruff.rotateX(Math.PI * 0.42);
    ruff.translate(0, 0.98, 0.56);
    parts.push({ geo: ruff, hex: 0x3f3f46 });

    const head = new THREE.DodecahedronGeometry(0.34, 0);
    head.scale(0.95, 0.88, 1.15);
    head.translate(0, 1.12, 0.84);
    const snout = new THREE.CylinderGeometry(0.12, 0.21, 0.44, 7);
    snout.rotateX(Math.PI / 2);
    snout.translate(0, 1.04, 1.24);
    const jaw = new THREE.BoxGeometry(0.22, 0.1, 0.36);
    jaw.rotateX(0.08);
    jaw.translate(0, 0.93, 1.18);
    const wetNose = new THREE.SphereGeometry(0.065, 6, 6);
    wetNose.translate(0, 1.06, 1.46);
    parts.push(
      { geo: head, hex: 0x2d2d34 },
      { geo: snout, hex: 0x141418 },
      { geo: jaw, hex: 0x141418 },
      { geo: wetNose, hex: 0x09090b },
    );

    [-0.07, 0.07].forEach((fx) => {
      const fang = new THREE.ConeGeometry(0.025, 0.09, 4);
      fang.rotateX(Math.PI);
      fang.translate(fx, 0.98, 1.34);
      parts.push({ geo: fang, hex: 0xfef3c7 });
    });

    [-0.17, 0.17].forEach((ex) => {
      const side = ex < 0 ? -1 : 1;
      const ear = new THREE.ConeGeometry(0.11, 0.34, 4);
      ear.rotateZ(-side * 0.18);
      ear.translate(ex, 1.44, 0.72);
      const earInner = new THREE.ConeGeometry(0.055, 0.24, 4);
      earInner.rotateZ(-side * 0.18);
      earInner.translate(ex, 1.42, 0.76);
      parts.push({ geo: ear, hex: 0x141418 }, { geo: earInner, hex: 0x3f3f46 });
    });

    const tailBase = new THREE.ConeGeometry(0.16, 0.78, 6);
    tailBase.rotateX(-Math.PI * 0.62);
    tailBase.translate(0, 0.88, -0.96);
    const tailTip = new THREE.SphereGeometry(0.11, 6, 6);
    tailTip.translate(0, 0.72, -1.28);
    parts.push({ geo: tailBase, hex: 0x2d2d34 }, { geo: tailTip, hex: 0x52525b });

    [
      [-0.24, 0.42, true],
      [0.24, 0.42, true],
      [-0.23, -0.48, false],
      [0.23, -0.48, false],
    ].forEach(([lx, lz, isFront]) => {
      const x = lx as number;
      const z = lz as number;
      const shoulder = new THREE.SphereGeometry(isFront ? 0.15 : 0.17, 6, 6);
      shoulder.translate(x, 0.68, z);
      const upperLeg = new THREE.CylinderGeometry(0.11, 0.08, 0.38, 6);
      upperLeg.rotateX(isFront ? 0.12 : -0.18);
      upperLeg.translate(x, 0.48, z - (isFront ? 0.03 : 0.05));
      const lowerLeg = new THREE.CylinderGeometry(0.075, 0.065, 0.34, 6);
      lowerLeg.translate(x, 0.2, z + (isFront ? 0.02 : -0.02));
      const paw = new THREE.SphereGeometry(0.095, 6, 5);
      paw.scale(1.0, 0.6, 1.35);
      paw.translate(x, 0.055, z + 0.06);
      parts.push(
        { geo: shoulder, hex: 0x2d2d34 },
        { geo: upperLeg, hex: 0x2d2d34 },
        { geo: lowerLeg, hex: 0x141418 },
        { geo: paw, hex: 0x141418 },
      );
    });

    const eyeParts: THREE.BufferGeometry[] = [];
    [-0.17, 0.17].forEach((ex) => {
      const eye = new THREE.SphereGeometry(0.058, 6, 6);
      eye.translate(ex * 0.92, 1.19, 1.12);
      eyeParts.push(eye);
    });

    const shadowGeo = new THREE.PlaneGeometry(2.3, 2.3);
    shadowGeo.rotateX(-Math.PI / 2);
    shadowGeo.translate(0, 0.02, 0);

    cachedWolfGeo = {
      body: mergeColoredParts(parts, true),
      eyes: safeMerge(eyeParts, true),
      shadow: shadowGeo,
    };
  }

  let bodyMat = sharedBasicMaterialCache.get('__wolf_vcol__');
  if (!bodyMat) {
    bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.05 });
    sharedBasicMaterialCache.set('__wolf_vcol__', bodyMat);
  }
  const eyeMat = getSharedMat(0xfbbf24, 0.2, 0.05, 0xf59e0b, 2.0);

  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(cachedWolfGeo.shadow, getCachedShadowMat(shadowTex, 0.5)),
    new THREE.Mesh(cachedWolfGeo.body, bodyMat),
    new THREE.Mesh(cachedWolfGeo.eyes, eyeMat),
  );
  return group;
}

let cachedImpGeo: { body: THREE.BufferGeometry; glow: THREE.BufferGeometry; shadow: THREE.PlaneGeometry } | null = null;

export function createMushroomImpRig(shadowTex: THREE.Texture): THREE.Group {
  if (!cachedImpGeo) {
    const parts: Array<{ geo: THREE.BufferGeometry; hex: number }> = [];
    const stemProfile = [
      new THREE.Vector2(0.0, 0.04),
      new THREE.Vector2(0.38, 0.08),
      new THREE.Vector2(0.45, 0.28),
      new THREE.Vector2(0.36, 0.62),
      new THREE.Vector2(0.28, 0.92),
      new THREE.Vector2(0.42, 0.98),
    ];
    const stem = new THREE.LatheGeometry(stemProfile, 10);
    parts.push({ geo: stem, hex: 0xe2e8f0 });

    const gills = new THREE.CylinderGeometry(0.74, 0.28, 0.14, 12);
    gills.translate(0, 0.94, 0);
    parts.push({ geo: gills, hex: 0xc4b5fd });

    const capGeo = new THREE.SphereGeometry(0.78, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const capPos = capGeo.getAttribute('position');
    for (let i = 0; i < capPos.count; i++) {
      const x = capPos.getX(i);
      const y = capPos.getY(i);
      const z = capPos.getZ(i);
      const wave = 1 + Math.sin(Math.atan2(z, x) * 5) * 0.06;
      capPos.setXYZ(i, x * wave, y * 0.92, z * wave);
    }
    capGeo.computeVertexNormals();
    capGeo.translate(0, 0.9, 0);
    parts.push({ geo: capGeo, hex: 0xa855f7 });

    [-0.22, 0.22].forEach((fx) => {
      const foot = new THREE.SphereGeometry(0.14, 6, 6);
      foot.scale(0.9, 0.65, 1.35);
      foot.translate(fx, 0.07, 0.14);
      const arm = new THREE.CapsuleGeometry(0.065, 0.26, 3, 6);
      arm.rotateZ(fx < 0 ? 0.45 : -0.45);
      arm.translate(fx * 1.9, 0.54, 0.1);
      parts.push({ geo: foot, hex: 0xe2e8f0 }, { geo: arm, hex: 0xe2e8f0 });
    });

    const glowParts: THREE.BufferGeometry[] = [];
    [
      [0.34, 1.38, 0.34, 0.13],
      [-0.38, 1.32, 0.26, 0.12],
      [0.05, 1.56, -0.26, 0.11],
      [-0.2, 1.24, -0.48, 0.09],
      [0.48, 1.18, -0.2, 0.09],
    ].forEach(([sx, sy, sz, sr]) => {
      const spot = new THREE.SphereGeometry(sr, 7, 6);
      spot.scale(1.15, 0.55, 1.15);
      spot.translate(sx, sy, sz);
      glowParts.push(spot);
    });
    [-0.14, 0.14].forEach((ex) => {
      const eye = new THREE.SphereGeometry(0.075, 6, 6);
      eye.translate(ex, 0.64, 0.35);
      glowParts.push(eye);
    });

    const shadowGeo = new THREE.PlaneGeometry(1.75, 1.75);
    shadowGeo.rotateX(-Math.PI / 2);
    shadowGeo.translate(0, 0.02, 0);

    cachedImpGeo = {
      body: mergeColoredParts(parts, true),
      glow: safeMerge(glowParts, true),
      shadow: shadowGeo,
    };
  }

  let bodyMat = sharedBasicMaterialCache.get('__imp_vcol__');
  if (!bodyMat) {
    bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.45, metalness: 0.08 });
    sharedBasicMaterialCache.set('__imp_vcol__', bodyMat);
  }
  const glowMat = getSharedMat(0x38bdf8, 0.2, 0.05, 0x0ea5e9, 1.6);

  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(cachedImpGeo.shadow, getCachedShadowMat(shadowTex, 0.48)),
    new THREE.Mesh(cachedImpGeo.body, bodyMat),
    new THREE.Mesh(cachedImpGeo.glow, glowMat),
  );
  return group;
}

export type HunterType =
  | 'police'
  | 'executive'
  | 'ranger_dog'
  | 'lumberjack'
  | 'soldier'
  | 'heavy_gunner'
  | 'sniper'
  | 'grenadier'
  | 'drone'
  | 'riot_shield';

interface DroneCachedGeos {
  shadow: THREE.PlaneGeometry;
  hull: THREE.BufferGeometry;
  trim: THREE.BufferGeometry;
  lens: THREE.BufferGeometry;
  blade: THREE.BufferGeometry;
}
let cachedDroneGeos: DroneCachedGeos | null = null;

function getCachedDroneGeos(): DroneCachedGeos {
  if (cachedDroneGeos) return cachedDroneGeos;
  const shadow = new THREE.PlaneGeometry(1.95, 1.95);
  shadow.rotateX(-Math.PI / 2);
  shadow.translate(0, 0.02, 0);

  const hull = new THREE.CylinderGeometry(0.55, 0.72, 0.42, 10);
  hull.scale(1.15, 0.9, 1.35);
  hull.translate(0, 3.12, 0);

  const trimParts: Array<{ geo: THREE.BufferGeometry; hex: number }> = [];
  const topPlate = new THREE.SphereGeometry(0.45, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5);
  topPlate.scale(1.1, 0.55, 1.25);
  topPlate.translate(0, 3.3, 0);
  trimParts.push({ geo: topPlate, hex: 0x475569 });

  const gimbal = new THREE.SphereGeometry(0.22, 8, 8);
  gimbal.translate(0, 2.88, 0.55);
  trimParts.push({ geo: gimbal, hex: 0x09090b });

  // Twin under-slung plasma barrels so drones visibly match their ranged shots
  [-0.28, 0.28].forEach((bx) => {
    const gunHousing = new THREE.BoxGeometry(0.14, 0.14, 0.34);
    gunHousing.translate(bx, 2.88, 0.42);
    const barrel = new THREE.CylinderGeometry(0.045, 0.055, 0.42, 8);
    barrel.rotateX(Math.PI / 2);
    barrel.translate(bx, 2.86, 0.62);
    trimParts.push(
      { geo: gunHousing, hex: 0x09090b },
      { geo: barrel, hex: 0x64748b },
    );
  });

  const antenna = new THREE.CylinderGeometry(0.02, 0.03, 0.55, 5);
  antenna.translate(-0.22, 3.62, -0.35);
  trimParts.push({ geo: antenna, hex: 0x475569 });

  const bladeParts: THREE.BufferGeometry[] = [];
  [
    [-0.86, -0.86],
    [0.86, -0.86],
    [-0.86, 0.86],
    [0.86, 0.86],
  ].forEach(([rx, rz]) => {
    const arm = new THREE.BoxGeometry(0.1, 0.08, 1.28);
    arm.rotateY(Math.atan2(rx, rz));
    arm.translate(rx * 0.5, 3.14, rz * 0.5);
    const shroud = new THREE.TorusGeometry(0.44, 0.045, 5, 12);
    shroud.rotateX(Math.PI / 2);
    shroud.translate(rx, 3.24, rz);
    const motor = new THREE.CylinderGeometry(0.1, 0.12, 0.14, 7);
    motor.translate(rx, 3.2, rz);
    trimParts.push(
      { geo: arm, hex: 0x475569 },
      { geo: shroud, hex: 0x09090b },
      { geo: motor, hex: 0x475569 },
    );

    const b1 = new THREE.BoxGeometry(0.76, 0.03, 0.11);
    b1.translate(rx, 0, rz);
    const b2 = new THREE.BoxGeometry(0.11, 0.03, 0.76);
    b2.translate(rx, 0, rz);
    bladeParts.push(b1, b2);
  });

  const eyeLens = new THREE.CylinderGeometry(0.14, 0.16, 0.14, 10);
  eyeLens.rotateX(Math.PI / 2);
  eyeLens.translate(0, 2.88, 0.74);
  const muzzleL = new THREE.CylinderGeometry(0.055, 0.055, 0.08, 8);
  muzzleL.rotateX(Math.PI / 2);
  muzzleL.translate(-0.28, 2.86, 0.83);
  const muzzleR = new THREE.CylinderGeometry(0.055, 0.055, 0.08, 8);
  muzzleR.rotateX(Math.PI / 2);
  muzzleR.translate(0.28, 2.86, 0.83);
  const lens = safeMerge([eyeLens, muzzleL, muzzleR], true);
  eyeLens.dispose();
  muzzleL.dispose();
  muzzleR.dispose();

  cachedDroneGeos = {
    shadow,
    hull,
    trim: mergeColoredParts(trimParts, true),
    lens,
    blade: safeMerge(bladeParts, true),
  };
  return cachedDroneGeos;
}

interface RangerDogCachedGeos {
  shadow: THREE.PlaneGeometry;
  body: THREE.BufferGeometry;
  armor: THREE.BufferGeometry;
  emissive: THREE.BufferGeometry;
}
let cachedRangerDogGeos: RangerDogCachedGeos | null = null;

function getCachedRangerDogGeos(): RangerDogCachedGeos {
  if (cachedRangerDogGeos) return cachedRangerDogGeos;
  const shadow = new THREE.PlaneGeometry(1.95, 1.95);
  shadow.rotateX(-Math.PI / 2);
  shadow.translate(0, 0.02, 0);

  const bodyParts: THREE.BufferGeometry[] = [];
  const chest = new THREE.CapsuleGeometry(0.36, 0.65, 4, 8);
  chest.rotateX(Math.PI / 2);
  chest.translate(0, 0.84, 0.15);
  const head = new THREE.DodecahedronGeometry(0.32, 0);
  head.scale(0.92, 0.88, 1.15);
  head.translate(0, 1.14, 0.88);
  bodyParts.push(chest, head);

  const armorParts: Array<{ geo: THREE.BufferGeometry; hex: number }> = [];
  const armorBack = new THREE.BoxGeometry(0.72, 0.34, 1.05);
  armorBack.translate(0, 1.02, 0.02);
  const snout = new THREE.BoxGeometry(0.26, 0.22, 0.38);
  snout.translate(0, 1.04, 1.24);
  armorParts.push({ geo: armorBack, hex: 0x1e293b }, { geo: snout, hex: 0x475569 });

  [-0.16, 0.16].forEach((ex) => {
    const ear = new THREE.ConeGeometry(0.08, 0.24, 5);
    ear.translate(ex, 1.45, 0.8);
    armorParts.push({ geo: ear, hex: 0x09090b });
  });
  [
    [-0.24, 0.5],
    [0.24, 0.5],
    [-0.24, -0.48],
    [0.24, -0.48],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.CylinderGeometry(0.11, 0.08, 0.58, 6);
    leg.translate(lx, 0.31, lz);
    const paw = new THREE.SphereGeometry(0.1, 6, 5);
    paw.scale(1, 0.6, 1.3);
    paw.translate(lx, 0.06, lz + 0.05);
    armorParts.push({ geo: leg, hex: 0x09090b }, { geo: paw, hex: 0x475569 });
  });

  const emissiveParts: Array<{ geo: THREE.BufferGeometry; hex: number }> = [];
  const collar = new THREE.TorusGeometry(0.36, 0.075, 6, 12);
  collar.translate(0, 0.96, 0.62);
  const visor = new THREE.BoxGeometry(0.48, 0.12, 0.18);
  visor.translate(0, 1.2, 1.16);
  emissiveParts.push({ geo: collar, hex: 0xef4444 }, { geo: visor, hex: 0xfacc15 });

  cachedRangerDogGeos = {
    shadow,
    body: safeMerge(bodyParts, true),
    armor: mergeColoredParts(armorParts, true),
    emissive: mergeColoredParts(emissiveParts, true),
  };
  return cachedRangerDogGeos;
}

interface HunterBuildSpec {
  id: string;
  torsoW: number;
  torsoD: number;
  torsoH: number;
  armR: number;
  legR: number;
  legSpread: number;
  headScale: number;
  scale: number;
}

const HUNTER_BUILDS: HunterBuildSpec[] = [
  { id: 'slim', torsoW: 0.78, torsoD: 0.54, torsoH: 1.04, armR: 0.095, legR: 0.12, legSpread: 0.19, headScale: 0.96, scale: 0.97 },
  { id: 'athletic', torsoW: 0.88, torsoD: 0.62, torsoH: 1.06, armR: 0.11, legR: 0.14, legSpread: 0.22, headScale: 1.0, scale: 1.0 },
  { id: 'stocky', torsoW: 0.98, torsoD: 0.68, torsoH: 0.98, armR: 0.128, legR: 0.155, legSpread: 0.24, headScale: 1.04, scale: 0.96 },
  { id: 'heavy', torsoW: 1.1, torsoD: 0.74, torsoH: 1.1, armR: 0.142, legR: 0.168, legSpread: 0.26, headScale: 1.06, scale: 1.12 },
  { id: 'tall', torsoW: 0.86, torsoD: 0.6, torsoH: 1.16, armR: 0.105, legR: 0.135, legSpread: 0.21, headScale: 0.98, scale: 1.09 },
  { id: 'compact', torsoW: 0.84, torsoD: 0.6, torsoH: 0.94, armR: 0.108, legR: 0.135, legSpread: 0.21, headScale: 1.05, scale: 0.91 },
];

type HunterOutfitStyle =
  | 'tactical_vest'
  | 'suit_jacket'
  | 'hoodie'
  | 'flannel_work'
  | 'police_uniform'
  | 'tank_top'
  | 'bomber_jacket'
  | 'juggernaut_armor';

type HunterHairStyle =
  | 'bald'
  | 'short_fade'
  | 'spiky'
  | 'mohawk'
  | 'afro'
  | 'pompadour'
  | 'long_hair'
  | 'dreadlocks'
  | 'slick_back';

type HunterBeardStyle = 'none' | 'mustache' | 'goatee' | 'full_beard' | 'stubble';

type HunterHeadgearStyle =
  | 'none'
  | 'baseball_cap'
  | 'beanie'
  | 'fedora'
  | 'police_cap'
  | 'tactical_helmet'
  | 'bandana'
  | 'headphones';

type HunterEyewearStyle =
  | 'none'
  | 'aviators'
  | 'tactical_goggles'
  | 'cyber_visor'
  | 'round_glasses'
  | 'eyepatch';

type HunterBackGearStyle = 'none' | 'backpack' | 'ammo_pack' | 'pauldrons' | 'scarf';

interface ProceduralHunterGeoCache {
  shadowStd: THREE.PlaneGeometry;
  shadowLarge: THREE.PlaneGeometry;
  builds: Array<{
    body: THREE.BufferGeometry;
    legs: THREE.BufferGeometry;
    gearLeather: THREE.BufferGeometry;
    outfits: Record<HunterOutfitStyle, THREE.BufferGeometry | null>;
    headY: number;
    armX: number;
    handPos: [number, number, number];
  }>;
  head: THREE.BufferGeometry;
  eyes: THREE.BufferGeometry;
  hair: Record<Exclude<HunterHairStyle, 'bald'>, THREE.BufferGeometry>;
  beards: Record<Exclude<HunterBeardStyle, 'none'>, THREE.BufferGeometry>;
  headgear: Record<Exclude<HunterHeadgearStyle, 'none'>, THREE.BufferGeometry>;
  eyewear: Record<Exclude<HunterEyewearStyle, 'none'>, THREE.BufferGeometry>;
  backgear: Record<Exclude<HunterBackGearStyle, 'none'>, THREE.BufferGeometry>;
  riotShield: THREE.BufferGeometry;
  riotVisor: THREE.BufferGeometry;
}

let cachedProcHunterGeos: ProceduralHunterGeoCache | null = null;

function getProceduralHunterGeos(): ProceduralHunterGeoCache {
  if (cachedProcHunterGeos) return cachedProcHunterGeos;

  const shadowStd = new THREE.PlaneGeometry(1.95, 1.95);
  shadowStd.rotateX(-Math.PI / 2);
  shadowStd.translate(0, 0.02, 0);

  const shadowLarge = new THREE.PlaneGeometry(2.45, 2.45);
  shadowLarge.rotateX(-Math.PI / 2);
  shadowLarge.translate(0, 0.02, 0);

  const builds = HUNTER_BUILDS.map((b) => {
    const torsoH = b.torsoH;
    const torsoCenterY = 0.88 + torsoH * 0.5;
    const shoulderY = 0.88 + torsoH - 0.12;
    const neckY = 0.88 + torsoH + 0.06;
    const headY = neckY + 0.24;
    const armOffsetX = b.torsoW * 0.54 + b.armR * 0.85;

    // 1. Body (torso + shoulders + arms) — tinted by per-enemy bodyMat
    const bodyParts: THREE.BufferGeometry[] = [];
    const torso = new THREE.CylinderGeometry(b.torsoW * 0.54, b.torsoW * 0.45, torsoH, 9);
    torso.scale(1.0, 1.0, b.torsoD);
    torso.translate(0, torsoCenterY, 0);
    bodyParts.push(torso);

    [-1, 1].forEach((side) => {
      const shoulder = new THREE.SphereGeometry(b.armR * 1.4, 7, 6);
      shoulder.translate(side * armOffsetX, shoulderY, 0);
      const arm = new THREE.CapsuleGeometry(b.armR, 0.52, 4, 7);
      arm.rotateZ(-side * 0.12);
      arm.rotateX(side > 0 ? -0.45 : -0.1);
      arm.translate(side * (armOffsetX + 0.04), shoulderY - 0.34, side > 0 ? 0.18 : 0.04);
      bodyParts.push(shoulder, arm);
    });

    // 2. Legs (pants)
    const legParts: THREE.BufferGeometry[] = [];
    [-b.legSpread, b.legSpread].forEach((lx) => {
      const leg = new THREE.CylinderGeometry(b.legR, b.legR * 0.78, 0.8, 7);
      leg.translate(lx, 0.46, 0);
      legParts.push(leg);
    });

    // 3. Boots, belt, knee pads, gloves
    const leatherParts: THREE.BufferGeometry[] = [];
    const belt = new THREE.BoxGeometry(b.torsoW + 0.06, 0.13, b.torsoD * 0.92);
    belt.translate(0, 0.88, 0);
    leatherParts.push(belt);

    [-b.legSpread, b.legSpread].forEach((lx) => {
      const knee = new THREE.BoxGeometry(b.legR * 1.35, 0.16, 0.12);
      knee.translate(lx, 0.46, b.legR * 0.82);
      const boot = new THREE.BoxGeometry(b.legR * 1.55, 0.18, 0.34);
      boot.translate(lx, 0.09, 0.05);
      leatherParts.push(knee, boot);
    });

    [-1, 1].forEach((side) => {
      const glove = new THREE.SphereGeometry(b.armR * 0.96, 6, 6);
      glove.translate(side * (armOffsetX + 0.06), shoulderY - 0.64, side > 0 ? 0.36 : 0.08);
      leatherParts.push(glove);
    });

    // 4. Outfits (extra clothing layer)
    const vestGeo = new THREE.BoxGeometry(b.torsoW * 0.94, torsoH * 0.68, b.torsoD * 0.96);
    vestGeo.translate(0, torsoCenterY + 0.05, 0);

    const lapelParts: THREE.BufferGeometry[] = [];
    const tie = new THREE.ConeGeometry(0.08, 0.5, 4);
    tie.rotateX(Math.PI);
    tie.scale(1, 1, 0.35);
    tie.translate(0, torsoCenterY + 0.08, b.torsoD * 0.46);
    lapelParts.push(tie);
    [-0.14, 0.14].forEach((lx) => {
      const lap = new THREE.BoxGeometry(0.11, torsoH * 0.42, 0.07);
      lap.rotateZ(lx < 0 ? 0.25 : -0.25);
      lap.translate(lx, torsoCenterY + 0.22, b.torsoD * 0.45);
      lapelParts.push(lap);
    });

    const hoodieParts: THREE.BufferGeometry[] = [];
    const hoodBack = new THREE.CylinderGeometry(0.32, 0.38, 0.26, 8);
    hoodBack.rotateX(0.35);
    hoodBack.translate(0, neckY + 0.04, -0.14);
    const kangaroo = new THREE.BoxGeometry(b.torsoW * 0.65, 0.26, 0.12);
    kangaroo.translate(0, torsoCenterY - 0.18, b.torsoD * 0.45);
    hoodieParts.push(hoodBack, kangaroo);

    const suspenders: THREE.BufferGeometry[] = [];
    [-0.18, 0.18].forEach((sx) => {
      const strap = new THREE.BoxGeometry(0.1, torsoH * 0.85, b.torsoD * 0.92);
      strap.translate(sx, torsoCenterY, 0);
      suspenders.push(strap);
    });

    const policeParts: THREE.BufferGeometry[] = [];
    const badge = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 6);
    badge.rotateX(Math.PI / 2);
    badge.translate(-b.torsoW * 0.22, torsoCenterY + 0.22, b.torsoD * 0.47);
    const radio = new THREE.BoxGeometry(0.09, 0.18, 0.08);
    radio.translate(b.torsoW * 0.28, torsoCenterY + 0.26, b.torsoD * 0.46);
    const chestVest = new THREE.BoxGeometry(b.torsoW * 0.92, torsoH * 0.56, b.torsoD * 0.93);
    chestVest.translate(0, torsoCenterY + 0.04, 0);
    policeParts.push(badge, radio, chestVest);

    const bomberParts: THREE.BufferGeometry[] = [];
    const collar = new THREE.TorusGeometry(0.24, 0.075, 5, 10);
    collar.rotateX(Math.PI / 2);
    collar.translate(0, neckY - 0.04, 0);
    const bomberHem = new THREE.BoxGeometry(b.torsoW * 1.02, 0.16, b.torsoD * 0.96);
    bomberHem.translate(0, 0.96, 0);
    bomberParts.push(collar, bomberHem);

    const juggParts: THREE.BufferGeometry[] = [];
    const plate = new THREE.BoxGeometry(b.torsoW * 1.04, torsoH * 0.78, b.torsoD * 1.06);
    plate.translate(0, torsoCenterY + 0.04, 0);
    const gorget = new THREE.CylinderGeometry(0.32, 0.38, 0.2, 8);
    gorget.translate(0, neckY + 0.02, 0);
    juggParts.push(plate, gorget);
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.SphereGeometry(b.armR * 1.9, 7, 6);
      pauldron.translate(side * (armOffsetX + 0.04), shoulderY + 0.05, 0);
      juggParts.push(pauldron);
    });

    return {
      body: safeMerge(bodyParts, true),
      legs: safeMerge(legParts, true),
      gearLeather: safeMerge(leatherParts, true),
      outfits: {
        tactical_vest: vestGeo,
        suit_jacket: safeMerge(lapelParts, true),
        hoodie: safeMerge(hoodieParts, true),
        flannel_work: safeMerge(suspenders, true),
        police_uniform: safeMerge(policeParts, true),
        tank_top: null,
        bomber_jacket: safeMerge(bomberParts, true),
        juggernaut_armor: safeMerge(juggParts, true),
      },
      headY,
      armX: armOffsetX,
      handPos: [armOffsetX + 0.06, shoulderY - 0.62, 0.36] as [number, number, number],
    };
  });

  // Neck + Head merged
  const neck = new THREE.CylinderGeometry(0.13, 0.15, 0.2, 7);
  neck.translate(0, -0.22, 0);
  const skull = new THREE.SphereGeometry(0.32, 10, 9);
  skull.scale(0.94, 1.06, 0.98);
  const head = safeMerge([neck, skull], true);

  // Eyes + Eyebrows
  const eyeParts: THREE.BufferGeometry[] = [];
  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.SphereGeometry(0.042, 5, 5);
    eye.translate(ex, 0.02, 0.29);
    const brow = new THREE.BoxGeometry(0.1, 0.032, 0.04);
    brow.rotateZ(ex < 0 ? -0.14 : 0.14);
    brow.translate(ex, 0.1, 0.3);
    eyeParts.push(eye, brow);
  });
  const eyes = safeMerge(eyeParts, true);

  // 8 Hairstyles (relative to head origin 0,0,0)
  const shortFade = new THREE.SphereGeometry(0.335, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45);
  shortFade.translate(0, 0.05, -0.02);

  const spikyParts: THREE.BufferGeometry[] = [];
  spikyParts.push(shortFade.clone());
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.ConeGeometry(0.08, 0.22, 5);
    spike.rotateX((i % 2 === 0 ? -0.25 : 0.25) - 0.1);
    spike.rotateZ((i - 2.5) * 0.22);
    spike.translate((i - 2.5) * 0.07, 0.36, (i % 2) * 0.08 - 0.04);
    spikyParts.push(spike);
  }

  const mohawkParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.BoxGeometry(0.09, 0.24, 0.14);
    fin.rotateX(-0.2 + i * 0.14);
    fin.translate(0, 0.36 - i * 0.03, 0.15 - i * 0.14);
    mohawkParts.push(fin);
  }

  const afro = new THREE.SphereGeometry(0.44, 10, 8);
  afro.translate(0, 0.14, -0.04);

  const pompParts: THREE.BufferGeometry[] = [];
  const pompBase = shortFade.clone();
  const pompWave = new THREE.CapsuleGeometry(0.14, 0.22, 4, 7);
  pompWave.rotateX(Math.PI / 2);
  pompWave.translate(0, 0.28, 0.12);
  pompParts.push(pompBase, pompWave);

  const longParts: THREE.BufferGeometry[] = [];
  longParts.push(shortFade.clone());
  const longBack = new THREE.BoxGeometry(0.56, 0.58, 0.24);
  longBack.translate(0, -0.08, -0.22);
  longParts.push(longBack);

  const dreadParts: THREE.BufferGeometry[] = [];
  dreadParts.push(shortFade.clone());
  for (let i = 0; i < 7; i++) {
    const ang = Math.PI * 0.55 + (i / 6) * Math.PI * 0.9;
    const dr = new THREE.CylinderGeometry(0.048, 0.042, 0.48, 5);
    dr.rotateZ(Math.cos(ang) * 0.18);
    dr.translate(Math.cos(ang) * 0.29, -0.05, Math.sin(ang) * 0.28 - 0.04);
    dreadParts.push(dr);
  }

  const slickBack = new THREE.SphereGeometry(0.34, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52);
  slickBack.scale(0.95, 1.0, 1.12);
  slickBack.translate(0, 0.06, -0.05);

  const hair = {
    short_fade: shortFade,
    spiky: safeMerge(spikyParts, true),
    mohawk: safeMerge(mohawkParts, true),
    afro,
    pompadour: safeMerge(pompParts, true),
    long_hair: safeMerge(longParts, true),
    dreadlocks: safeMerge(dreadParts, true),
    slick_back: slickBack,
  };

  // Facial hair
  const mustache = new THREE.BoxGeometry(0.24, 0.055, 0.08);
  mustache.translate(0, -0.1, 0.31);
  const goatee = new THREE.ConeGeometry(0.12, 0.18, 5);
  goatee.rotateX(Math.PI);
  goatee.translate(0, -0.24, 0.26);
  const fullBeard = new THREE.ConeGeometry(0.27, 0.34, 7);
  fullBeard.rotateX(Math.PI);
  fullBeard.translate(0, -0.21, 0.2);
  const stubble = new THREE.SphereGeometry(0.325, 8, 6, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45);
  stubble.scale(0.95, 0.9, 1.0);
  stubble.translate(0, -0.06, 0.02);

  const beards = { mustache, goatee, full_beard: fullBeard, stubble };

  // Headgear
  const capCrown = new THREE.SphereGeometry(0.355, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52);
  capCrown.translate(0, 0.06, 0);
  const capBrim = new THREE.BoxGeometry(0.42, 0.04, 0.28);
  capBrim.rotateX(0.14);
  capBrim.translate(0, 0.06, 0.32);
  const baseballCap = safeMerge([capCrown.clone(), capBrim.clone()], true);

  const beanieMain = new THREE.SphereGeometry(0.365, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56);
  beanieMain.translate(0, 0.07, 0);
  const beanieCuff = new THREE.TorusGeometry(0.33, 0.06, 5, 12);
  beanieCuff.rotateX(Math.PI / 2);
  beanieCuff.translate(0, 0.08, 0);
  const beanie = safeMerge([beanieMain, beanieCuff], true);

  const fedBrim = new THREE.CylinderGeometry(0.56, 0.58, 0.045, 12);
  fedBrim.translate(0, 0.12, 0);
  const fedCrown = new THREE.CylinderGeometry(0.28, 0.34, 0.28, 10);
  fedCrown.translate(0, 0.26, 0);
  const fedora = safeMerge([fedBrim, fedCrown], true);

  const polCrown = new THREE.CylinderGeometry(0.39, 0.34, 0.22, 10);
  polCrown.translate(0, 0.18, 0);
  const polVisor = new THREE.BoxGeometry(0.44, 0.045, 0.26);
  polVisor.rotateX(0.2);
  polVisor.translate(0, 0.07, 0.31);
  const policeCap = safeMerge([polCrown, polVisor], true);

  const tacHelmet = new THREE.SphereGeometry(0.395, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62);
  tacHelmet.translate(0, 0.06, -0.02);

  const bandanaBand = new THREE.CylinderGeometry(0.345, 0.345, 0.16, 10);
  bandanaBand.translate(0, 0.11, 0);
  const bandanaTail = new THREE.ConeGeometry(0.08, 0.28, 5);
  bandanaTail.rotateX(-0.9);
  bandanaTail.translate(0, 0.04, -0.38);
  const bandana = safeMerge([bandanaBand, bandanaTail], true);

  const hpBand = new THREE.TorusGeometry(0.37, 0.035, 5, 12, Math.PI);
  hpBand.translate(0, 0.06, 0);
  const hpL = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 8);
  hpL.rotateZ(Math.PI / 2);
  hpL.translate(-0.35, 0.0, 0);
  const hpR = hpL.clone();
  hpR.translate(0.7, 0, 0);
  const headphones = safeMerge([hpBand, hpL, hpR], true);

  const headgear = {
    baseball_cap: baseballCap,
    beanie,
    fedora,
    police_cap: policeCap,
    tactical_helmet: tacHelmet,
    bandana,
    headphones,
  };

  // Eyewear
  const avL = new THREE.BoxGeometry(0.18, 0.11, 0.08);
  avL.translate(-0.11, 0.02, 0.3);
  const avR = new THREE.BoxGeometry(0.18, 0.11, 0.08);
  avR.translate(0.11, 0.02, 0.3);
  const avBridge = new THREE.BoxGeometry(0.42, 0.03, 0.08);
  avBridge.translate(0, 0.06, 0.3);
  const aviators = safeMerge([avL, avR, avBridge], true);

  const tacticalGoggles = new THREE.BoxGeometry(0.52, 0.14, 0.15);
  tacticalGoggles.translate(0, 0.04, 0.31);

  const cyberVisor = new THREE.CylinderGeometry(0.35, 0.35, 0.13, 10, 1, false, -0.85, 1.7);
  cyberVisor.translate(0, 0.04, 0.02);

  const rgL = new THREE.TorusGeometry(0.085, 0.018, 5, 10);
  rgL.translate(-0.11, 0.02, 0.32);
  const rgR = new THREE.TorusGeometry(0.085, 0.018, 5, 10);
  rgR.translate(0.11, 0.02, 0.32);
  const rgBar = new THREE.BoxGeometry(0.06, 0.02, 0.02);
  rgBar.translate(0, 0.02, 0.32);
  const roundGlasses = safeMerge([rgL, rgR, rgBar], true);

  const epPatch = new THREE.BoxGeometry(0.16, 0.12, 0.06);
  epPatch.translate(0.1, 0.02, 0.31);
  const epStrap = new THREE.CylinderGeometry(0.34, 0.34, 0.035, 10);
  epStrap.rotateZ(0.14);
  epStrap.translate(0, 0.05, 0);
  const eyepatch = safeMerge([epPatch, epStrap], true);

  const eyewear = {
    aviators,
    tactical_goggles: tacticalGoggles,
    cyber_visor: cyberVisor,
    round_glasses: roundGlasses,
    eyepatch,
  };

  // Back Gear
  const backpack = new THREE.BoxGeometry(0.62, 0.78, 0.32);
  backpack.translate(0, 1.44, -0.4);
  const ammoPack = new THREE.BoxGeometry(0.7, 0.84, 0.38);
  ammoPack.translate(0, 1.44, -0.44);
  const padL = new THREE.SphereGeometry(0.25, 7, 6);
  padL.translate(-0.62, 1.82, 0);
  const padR = new THREE.SphereGeometry(0.25, 7, 6);
  padR.translate(0.62, 1.82, 0);
  const pauldrons = safeMerge([padL, padR], true);
  const scarf = new THREE.CylinderGeometry(0.34, 0.37, 0.24, 9);
  scarf.translate(0, 2.02, 0);

  const backgear = { backpack, ammo_pack: ammoPack, pauldrons, scarf };

  const riotShield = new THREE.CylinderGeometry(1.15, 1.15, 1.78, 10, 1, true, -0.55, 1.1);
  riotShield.translate(-0.18, 1.25, -0.35);
  const riotVisor = new THREE.BoxGeometry(0.92, 0.22, 0.14);
  riotVisor.translate(-0.18, 1.74, 0.72);

  cachedProcHunterGeos = {
    shadowStd,
    shadowLarge,
    builds,
    head,
    eyes,
    hair,
    beards,
    headgear,
    eyewear,
    backgear,
    riotShield,
    riotVisor,
  };
  return cachedProcHunterGeos;
}

const SKIN_TONE_PALETTE = [
  0xf8d9c0, 0xf1c29b, 0xe2ab7d, 0xc88a5b, 0xa86c43, 0x824c2a, 0x5c331a, 0xd8b194,
];
const HAIR_COLOR_PALETTE = [
  0x09090b, 0x271911, 0x451a03, 0x78350f, 0xb45309, 0xd97706, 0x9ca3af, 0xfef08a,
];
const PANTS_COLOR_PALETTE = [
  0x09090b, 0x1e293b, 0x334155, 0x1e3a8a, 0x365314, 0x3f2e21, 0x4b5563,
];
const SHIRT_COLOR_PALETTE = [
  0x1d4ed8, 0x1e293b, 0x14532d, 0x7f1d1d, 0xb91c1c, 0xc2410c, 0x064e3b, 0x374151,
  0x4c1d95, 0x0f766e, 0x713f12, 0x991b1b, 0x111827, 0x3f6212,
];

const ENEMY_WEAPON_POOLS: Record<HunterType, WeaponId[]> = {
  police: ['pistola_combate', 'pistola_mk2', 'escopeta_pump_mk2', 'smg_mk2', 'carabina_mk2', 'pdw_combate'],
  executive: ['pistola_pesada', 'pistola_ap', 'micro_smg', 'smg_assalto', 'carabina_especial_mk2', 'pistola_vintage'],
  lumberjack: ['pistola_mk2'],
  soldier: ['carabina_mk2', 'rifle_assalto_mk2', 'rifle_bullpup_mk2', 'metralhadora_combate_mk2', 'rifle_militar', 'lanca_granadas'],
  heavy_gunner: ['minigun', 'metralhadora_combate_mk2', 'metralhadora', 'arauto_infernal', 'escopeta_tambor', 'lanca_foguetes'],
  sniper: ['rifle_precisao', 'rifle_precisao_pesado_mk2', 'rifle_elite_mk2', 'fuzil_precisao', 'carabina_especial_mk2'],
  grenadier: ['lanca_granadas', 'lanca_foguetes', 'lanca_granadas_compacto', 'lanca_misseis_teleguiado', 'escopeta_assalto'],
  riot_shield: ['pistola_combate', 'pistola_choque', 'escopeta_combate', 'smg_tatica', 'pdw_combate'],
  drone: ['pistola_mk2'],
  ranger_dog: ['pistola_mk2'],
};

let cachedLumberjackAxeGeos: { handle: THREE.BufferGeometry; blade: THREE.BufferGeometry } | null = null;
function createLumberjackAxeModel(): THREE.Group {
  if (!cachedLumberjackAxeGeos) {
    const shaft = new THREE.CylinderGeometry(0.036, 0.042, 1.15, 8);
    shaft.rotateX(Math.PI / 4);
    shaft.translate(0, 0.14, 0.2);
    const blade1 = new THREE.BoxGeometry(0.08, 0.34, 0.38);
    blade1.rotateX(Math.PI / 4);
    blade1.translate(0, 0.48, 0.56);
    const blade2 = new THREE.BoxGeometry(0.06, 0.42, 0.2);
    blade2.rotateX(Math.PI / 4);
    blade2.translate(0, 0.54, 0.62);
    cachedLumberjackAxeGeos = {
      handle: shaft,
      blade: safeMerge([blade1, blade2], true),
    };
  }
  const axe = new THREE.Group();
  axe.add(
    new THREE.Mesh(cachedLumberjackAxeGeos.handle, getSharedMat(0x7c3a13, 0.72, 0.06)),
    new THREE.Mesh(cachedLumberjackAxeGeos.blade, getSharedMat(0x94a3b8, 0.25, 0.85)),
  );
  return axe;
}

function pickRand<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createHunterRig(
  type: HunterType,
  shadowTex: THREE.Texture,
): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  baseColorHex: number;
  rotorGroup?: THREE.Group;
} {
  const group = new THREE.Group();

  // Specialized Drone Enemy (module-cached geometries, zero per-spawn geo allocation)
  if (type === 'drone') {
    const geos = getCachedDroneGeos();
    const baseColorHex = 0x1e293b;
    const bodyMat = new THREE.MeshStandardMaterial({ color: baseColorHex, roughness: 0.62, metalness: 0.18 });
    const trimMat = getSharedMat(0xffffff, 0.32, 0.68);
    if (!trimMat.vertexColors) {
      trimMat.vertexColors = true;
      trimMat.needsUpdate = true;
    }
    const lensMat = getSharedMat(0xef4444, 0.25, 0.1, 0xef4444, 2.2);
    const bladeMat = getSharedMat(0x09090b, 0.34, 0.58);

    const rotorGroup = new THREE.Group();
    rotorGroup.position.y = 3.28;
    rotorGroup.add(new THREE.Mesh(geos.blade, bladeMat));

    group.add(
      new THREE.Mesh(geos.shadow, getCachedShadowMat(shadowTex, 0.48)),
      new THREE.Mesh(geos.hull, bodyMat),
      new THREE.Mesh(geos.trim, trimMat),
      new THREE.Mesh(geos.lens, lensMat),
      rotorGroup,
    );
    return { group, bodyMat, baseColorHex, rotorGroup };
  }

  // Specialized Armored K-9 Guard Dog (module-cached geometries)
  if (type === 'ranger_dog') {
    const geos = getCachedRangerDogGeos();
    const baseColorHex = 0x451a03;
    const bodyMat = new THREE.MeshStandardMaterial({ color: baseColorHex, roughness: 0.65, metalness: 0.14 });
    const armorMat = getSharedMat(0xffffff, 0.48, 0.36);
    if (!armorMat.vertexColors) {
      armorMat.vertexColors = true;
      armorMat.needsUpdate = true;
    }
    const glowMat = getSharedMat(0xffffff, 0.2, 0.1, 0xfef08a, 1.4);
    if (!glowMat.vertexColors) {
      glowMat.vertexColors = true;
      glowMat.needsUpdate = true;
    }

    group.add(
      new THREE.Mesh(geos.shadow, getCachedShadowMat(shadowTex, 0.48)),
      new THREE.Mesh(geos.body, bodyMat),
      new THREE.Mesh(geos.armor, armorMat),
      new THREE.Mesh(geos.emissive, glowMat),
    );
    return { group, bodyMat, baseColorHex };
  }

  // Procedural Randomized Bipedal Enemy Generator
  const geos = getProceduralHunterGeos();

  // 1. Body Build selection (weighted gently by archetype, still highly varied!)
  const buildIdx =
    type === 'heavy_gunner'
      ? pickRand([2, 3, 3, 4])
      : type === 'sniper'
        ? pickRand([0, 0, 1, 4])
        : type === 'riot_shield'
          ? pickRand([1, 2, 3])
          : Math.floor(Math.random() * geos.builds.length);
  const build = geos.builds[buildIdx];
  const buildSpec = HUNTER_BUILDS[buildIdx];

  // 2. Randomized Clothing, Colors & Skin/Hair Palette
  const outfitStyles: HunterOutfitStyle[] =
    type === 'police'
      ? ['police_uniform', 'tactical_vest', 'bomber_jacket']
      : type === 'executive'
        ? ['suit_jacket', 'bomber_jacket', 'hoodie']
        : type === 'lumberjack'
          ? ['flannel_work', 'tank_top', 'hoodie', 'bomber_jacket']
          : type === 'heavy_gunner'
            ? ['juggernaut_armor', 'tactical_vest']
            : type === 'sniper'
              ? ['hoodie', 'tactical_vest', 'bomber_jacket']
              : ['tactical_vest', 'hoodie', 'bomber_jacket', 'flannel_work', 'tank_top', 'suit_jacket', 'police_uniform'];
  const outfit = pickRand(outfitStyles);

  const typeTintMap: Partial<Record<HunterType, number[]>> = {
    police: [0x1d4ed8, 0x1e3a8a, 0x0f172a, 0x334155],
    executive: [0x111113, 0x1f2937, 0x312e81, 0x450a0a, 0x374151],
    lumberjack: [0xb91c1c, 0x991b1b, 0xc2410c, 0x166534, 0x854d0e],
    soldier: [0x14532d, 0x365314, 0x3f6212, 0x1e293b],
    heavy_gunner: [0x7f1d1d, 0x18181b, 0x374151, 0x450a0a],
    sniper: [0x064e3b, 0x14532d, 0x1e293b, 0x365314],
    grenadier: [0xc2410c, 0x9a3412, 0x7c2d12, 0x374151],
    riot_shield: [0x0f172a, 0x1e293b, 0x1e3a8a],
  };
  const baseColorHex =
    Math.random() < 0.62 && typeTintMap[type]
      ? pickRand(typeTintMap[type]!)
      : pickRand(SHIRT_COLOR_PALETTE);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: baseColorHex,
    roughness: 0.62,
    metalness: outfit === 'juggernaut_armor' ? 0.42 : 0.16,
  });
  const skinMat = getSharedMat(pickRand(SKIN_TONE_PALETTE), 0.72, 0.02);
  const pantsMat = getSharedMat(pickRand(PANTS_COLOR_PALETTE), 0.78, 0.08);
  const leatherMat = getSharedMat(pickRand([0x09090b, 0x1c1917, 0x292524]), 0.48, 0.2);
  const darkMat = getSharedMat(0x09090b, 0.28, 0.45);
  const outfitHex =
    outfit === 'suit_jacket'
      ? pickRand([0xdc2626, 0x1d4ed8, 0xfacc15, 0x0f172a])
      : outfit === 'juggernaut_armor'
        ? pickRand([0x1e293b, 0x27272a, 0x3f3f46])
        : pickRand([0x1e293b, 0x0f172a, 0x374151, 0x4b5563, 0x292524]);
  const outfitMat = getSharedMat(outfitHex, 0.52, outfit === 'juggernaut_armor' ? 0.45 : 0.22);

  const hairHex = pickRand(HAIR_COLOR_PALETTE);
  const hairMat = getSharedMat(hairHex, 0.76, 0.06);

  // Contact shadow + core body
  group.add(
    new THREE.Mesh(type === 'heavy_gunner' ? geos.shadowLarge : geos.shadowStd, getCachedShadowMat(shadowTex, 0.48)),
    new THREE.Mesh(build.body, bodyMat),
    new THREE.Mesh(build.legs, pantsMat),
    new THREE.Mesh(build.gearLeather, leatherMat),
  );

  const outfitGeo = build.outfits[outfit];
  if (outfitGeo) {
    group.add(new THREE.Mesh(outfitGeo, outfitMat));
  }

  // Head assembly (positioned dynamically by build.headY & scaled by buildSpec.headScale)
  const headGroup = new THREE.Group();
  headGroup.position.y = build.headY;
  headGroup.scale.setScalar(buildSpec.headScale);
  headGroup.add(new THREE.Mesh(geos.head, skinMat), new THREE.Mesh(geos.eyes, darkMat));

  // 3. Procedural Hair & Facial Hair
  const hairPool: HunterHairStyle[] = [
    'bald',
    'short_fade',
    'spiky',
    'mohawk',
    'afro',
    'pompadour',
    'long_hair',
    'dreadlocks',
    'slick_back',
  ];
  const hairStyle = pickRand(hairPool);
  if (hairStyle !== 'bald') {
    headGroup.add(new THREE.Mesh(geos.hair[hairStyle], hairMat));
  }

  const beardPool: HunterBeardStyle[] = ['none', 'none', 'mustache', 'goatee', 'full_beard', 'stubble'];
  const beardStyle = pickRand(beardPool);
  if (beardStyle !== 'none') {
    headGroup.add(new THREE.Mesh(geos.beards[beardStyle], hairMat));
  }

  // 4. Procedural Accessories: Headgear & Eyewear
  const headgearPool: HunterHeadgearStyle[] =
    type === 'police'
      ? ['police_cap', 'tactical_helmet', 'none']
      : type === 'heavy_gunner'
        ? ['tactical_helmet', 'beanie']
        : type === 'riot_shield'
          ? ['tactical_helmet']
          : ['none', 'none', 'baseball_cap', 'beanie', 'fedora', 'bandana', 'headphones', 'tactical_helmet'];
  const headgearStyle = pickRand(headgearPool);
  if (headgearStyle !== 'none') {
    const hgColor =
      headgearStyle === 'police_cap'
        ? 0x1e3a8a
        : headgearStyle === 'tactical_helmet'
          ? pickRand([0x0f172a, 0x1e293b, 0x14532d, 0x450a0a])
          : pickRand([0x09090b, 0x7f1d1d, 0x1d4ed8, 0x365314, 0x9a3412, 0x4b5563]);
    headGroup.add(new THREE.Mesh(geos.headgear[headgearStyle], getSharedMat(hgColor, 0.48, 0.25)));
  }

  const eyewearPool: HunterEyewearStyle[] = ['none', 'none', 'aviators', 'tactical_goggles', 'cyber_visor', 'round_glasses', 'eyepatch'];
  const eyewearStyle = pickRand(eyewearPool);
  if (eyewearStyle !== 'none') {
    const ewMat =
      eyewearStyle === 'cyber_visor'
        ? getSharedMat(0x38bdf8, 0.15, 0.2, 0x0284c7, 1.5)
        : eyewearStyle === 'tactical_goggles'
          ? getSharedMat(0xf97316, 0.15, 0.25)
          : getSharedMat(0x09090b, 0.12, 0.78);
    headGroup.add(new THREE.Mesh(geos.eyewear[eyewearStyle], ewMat));
  }
  group.add(headGroup);

  // 5. Back gear / tactical extras
  const backPool: HunterBackGearStyle[] =
    type === 'heavy_gunner'
      ? ['ammo_pack', 'pauldrons']
      : type === 'grenadier'
        ? ['ammo_pack', 'backpack']
        : type === 'sniper'
          ? ['scarf', 'backpack', 'none']
          : ['none', 'none', 'backpack', 'ammo_pack', 'pauldrons', 'scarf'];
  const backStyle = pickRand(backPool);
  if (backStyle !== 'none') {
    const bgColor =
      backStyle === 'ammo_pack'
        ? pickRand([0x1e293b, 0x9a3412, 0x365314])
        : backStyle === 'scarf'
          ? baseColorHex
          : pickRand([0x1e293b, 0x374151, 0x451a03]);
    group.add(new THREE.Mesh(geos.backgear[backStyle], getSharedMat(bgColor, 0.62, 0.22)));
  }

  // Riot shield arm mount if riot_shield class
  if (type === 'riot_shield') {
    const shieldMat = getSharedMat(0x1e293b, 0.28, 0.68);
    shieldMat.side = THREE.DoubleSide;
    const shieldMesh = new THREE.Mesh(geos.riotShield, shieldMat);
    const visorMesh = new THREE.Mesh(geos.riotVisor, getSharedMat(0x38bdf8, 0.18, 0.2, 0x0284c7, 1.5));
    group.add(shieldMesh, visorMesh);
  }

  // 6. Melee Axe for Lumberjack vs Real Procedural GTA V Weapon for Armed Hunters
  if (type === 'lumberjack') {
    const axeModel = createLumberjackAxeModel();
    axeModel.position.set(build.handPos[0] + 0.04, build.handPos[1] + 0.04, build.handPos[2] + 0.04);
    group.add(axeModel);
  } else {
    const weaponPool = ENEMY_WEAPON_POOLS[type] ?? ENEMY_WEAPON_POOLS.soldier;
    const chosenWeaponId = pickRand(weaponPool);
    const weaponModel = getCachedEnemyWeaponModel(chosenWeaponId);
    weaponModel.position.set(build.handPos[0] + 0.04, build.handPos[1] + 0.04, build.handPos[2] + 0.04);
    weaponModel.scale.setScalar(0.84);
    group.add(weaponModel);
  }

  // Final overall scale (with heavy_gunner slightly larger)
  const finalScale = type === 'heavy_gunner' ? Math.max(1.16, buildSpec.scale * 1.1) : buildSpec.scale;
  group.scale.setScalar(finalScale);

  return { group, bodyMat, baseColorHex };
}

export function createLakersCrowRig(
  jerseyTex: THREE.Texture,
  shadowTex: THREE.Texture,
): {
  group: THREE.Group;
  wingLeft: THREE.Group;
  wingRight: THREE.Group;
  basketball: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 7.4),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  const featherMat = new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.74, metalness: 0.12 });
  const sheenMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.48, metalness: 0.25 });
  const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.55, metalness: 0.05 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.6 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.4 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.28, metalness: 0.38 });

  // Taloned legs + high-top sneakers
  [-0.75, 0.75].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 1.55, 8), beakMat);
    leg.position.set(lx, 0.95, 0);
    leg.castShadow = true;
    const sneaker = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 1.02), shortsMat);
    sneaker.position.set(lx, 0.18, 0.2);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 1.06), goldTrimMat);
    sole.position.set(lx, 0.05, 0.2);
    group.add(leg, sneaker, sole);
  });

  // Basketball shorts + jersey torso + shoulder straps
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.48, 1.05, 14), shortsMat);
  shorts.position.y = 1.85;
  shorts.castShadow = true;
  group.add(shorts);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.28, 2.55, 18), jerseyMat);
  torso.position.y = 3.2;
  torso.rotation.y = -Math.PI / 2;
  torso.castShadow = true;
  group.add(torso);

  // Sculpted Crow head, feather crest, upper/lower hooked beak
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, 0.75, 12), featherMat);
  neck.position.set(0, 4.55, 0.08);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.04, 16, 14), featherMat);
  head.scale.set(0.96, 1.02, 1.12);
  head.position.set(0, 5.25, 0.15);
  head.castShadow = true;
  group.add(neck, head);

  for (let c = 0; c < 4; c++) {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95 - c * 0.12, 5), sheenMat);
    crest.rotation.x = -0.45 - c * 0.12;
    crest.position.set(0, 6.2 - c * 0.16, -0.15 - c * 0.24);
    group.add(crest);
  }

  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.42, 6), beakMat);
  upperBeak.rotation.x = Math.PI * 0.54;
  upperBeak.position.set(0, 5.2, 1.35);
  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 6), beakMat);
  lowerBeak.rotation.x = Math.PI * 0.46;
  lowerBeak.position.set(0, 4.92, 1.2);
  group.add(upperBeak, lowerBeak);

  const crowEyeMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  [-0.48, 0.48].forEach((ex) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.25), sheenMat);
    brow.position.set(ex, 5.56, 0.96);
    brow.rotation.z = ex < 0 ? -0.25 : 0.25;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), crowEyeMat);
    eye.position.set(ex, 5.38, 0.98);
    group.add(brow, eye);
  });

  // Layered multi-feather Wings
  const buildWing = (side: -1 | 1) => {
    const w = new THREE.Group();
    w.position.set(side * 1.55, 3.6, 0);
    const covert = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.55, 1.15), sheenMat);
    covert.position.set(side * 0.18, -0.45, 0);
    w.add(covert);
    for (let f = 0; f < 5; f++) {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.55, 5), featherMat);
      feather.rotation.x = Math.PI;
      feather.rotation.z = side * (0.08 + f * 0.04);
      feather.position.set(side * 0.22, -1.45 - f * 0.08, -0.45 + f * 0.24);
      w.add(feather);
    }
    return w;
  };
  const wingLeft = buildWing(-1);
  const wingRight = buildWing(1);
  group.add(wingLeft, wingRight);

  // Basketball with ribbed dark seams
  const basketball = new THREE.Mesh(
    new THREE.SphereGeometry(0.86, 18, 16),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.62, metalness: 0.05 }),
  );
  const seam1 = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.03, 6, 20), beakMat);
  const seam2 = seam1.clone();
  seam2.rotation.y = Math.PI / 2;
  basketball.add(seam1, seam2);
  basketball.position.set(2.45, 1.1, 0.8);
  basketball.castShadow = true;
  group.add(basketball);

  return { group, wingLeft, wingRight, basketball, bodyMat: featherMat };
}

export function createExuBolinhaRig(shadowTex: THREE.Texture): {
  group: THREE.Group;
  caneGroup: THREE.Group;
  auraRing: THREE.Mesh;
  suitMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 8.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  const suitMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.54, metalness: 0.14 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.58 });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.55,
    roughness: 0.34,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.92, roughness: 0.16 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x050505,
    roughness: 0.12,
    metalness: 0.42,
    envMapIntensity: 1.35,
  });

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 4.4, 36),
    new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.08;
  group.add(auraRing);

  // Tailored trousers & glossy wingtip shoes
  [-0.7, 0.7].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.34, 2.2, 12), suitMat);
    leg.position.set(lx, 1.18, 0);
    leg.castShadow = true;
    const shoeBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.92), shoeMat);
    shoeBase.position.set(lx, 0.14, 0.15);
    const shoeTip = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), shoeMat);
    shoeTip.scale.set(1.0, 0.58, 1.35);
    shoeTip.position.set(lx, 0.15, 0.62);
    group.add(leg, shoeBase, shoeTip);
  });

  // Tailored Suit Jacket (Lathe profile) + Notched Lapels + Brass Buttons + Tie
  const jacketProfile = [
    new THREE.Vector2(1.42, -1.55),
    new THREE.Vector2(1.46, -0.7),
    new THREE.Vector2(1.36, -0.1),
    new THREE.Vector2(1.62, 0.85),
    new THREE.Vector2(1.52, 1.45),
    new THREE.Vector2(0.82, 1.55),
  ];
  const jacket = new THREE.Mesh(new THREE.LatheGeometry(jacketProfile, 16), suitMat);
  jacket.position.y = 3.65;
  jacket.scale.set(1.12, 1, 0.78);
  jacket.castShadow = true;
  group.add(jacket);

  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.15, 0.14), shirtMat);
  shirtFront.position.set(0, 3.92, 1.1);
  const tie = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.75, 4), crimsonMat);
  tie.rotation.x = Math.PI;
  tie.scale.set(1, 1, 0.35);
  tie.position.set(0, 3.72, 1.18);
  const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.16), crimsonMat);
  tieKnot.position.set(0, 4.72, 1.18);
  const pocketSq = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.1), crimsonMat);
  pocketSq.position.set(0.82, 4.35, 1.14);
  group.add(shirtFront, tie, tieKnot, pocketSq);

  [-0.54, 0.54].forEach((lx) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.45, 0.14), suitMat);
    lapel.position.set(lx, 4.32, 1.14);
    lapel.rotation.z = lx < 0 ? 0.24 : -0.24;
    group.add(lapel);
  });

  [3.4, 3.95].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 8), goldMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, 1.24);
    group.add(btn);
  });

  // Arms + gloves/hands
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.9, 6, 10), suitMat);
  leftArm.position.set(-1.95, 3.7, 0);
  leftArm.rotation.z = 0.15;
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), skinMat);
  leftHand.position.set(-2.15, 2.6, 0);
  group.add(leftArm, leftHand);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.75, 6, 10), suitMat);
  rightArm.position.set(1.95, 3.85, 0.25);
  rightArm.rotation.x = -0.35;
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), skinMat);
  rightHand.position.set(2.05, 2.9, 0.72);
  group.add(rightArm, rightHand);

  // Golden-Knobbed Cane
  const caneGroup = new THREE.Group();
  caneGroup.position.set(2.05, 2.85, 0.85);
  const caneShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.085, 3.0, 10),
    new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.14, metalness: 0.7, envMapIntensity: 1.3 }),
  );
  caneShaft.position.y = -1.35;
  const caneFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.25, 10), goldMat);
  caneFerrule.position.y = -2.75;
  const caneCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.16, 10), crimsonMat);
  caneCollar.position.y = -0.02;
  const caneKnob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), goldMat);
  caneKnob.position.y = 0.22;
  caneGroup.add(caneShaft, caneFerrule, caneCollar, caneKnob);
  group.add(caneGroup);

  // Sculpted Head + Mustache + Goatee + Curved Lathe Fedora
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.04, 18, 16), skinMat);
  head.scale.set(0.95, 1.05, 0.98);
  head.position.y = 5.95;
  head.castShadow = true;
  group.add(head);

  [-0.38, 0.38].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), eyeMat);
    eye.position.set(ex, 6.08, 0.92);
    group.add(eye);
  });

  const stacheMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.7 });
  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, 0.2), stacheMat);
  mustache.position.set(0, 5.72, 0.96);
  const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 6), stacheMat);
  goatee.rotation.x = Math.PI;
  goatee.position.set(0, 5.15, 0.92);
  group.add(mustache, goatee);

  const brimProfile = [
    new THREE.Vector2(1.02, 0.0),
    new THREE.Vector2(1.38, 0.02),
    new THREE.Vector2(1.78, -0.03),
    new THREE.Vector2(1.94, 0.04),
  ];
  const brim = new THREE.Mesh(new THREE.LatheGeometry(brimProfile, 24), suitMat);
  brim.position.set(0, 6.72, 0);
  brim.rotation.z = -0.06;
  group.add(brim);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.15, 0.98, 20), suitMat);
  crown.position.set(0, 7.22, 0);
  crown.rotation.z = -0.06;
  crown.castShadow = true;
  group.add(crown);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(1.13, 1.16, 0.22, 20), crimsonMat);
  hatBand.position.set(0, 6.86, 0);
  hatBand.rotation.z = -0.06;
  group.add(hatBand);

  return { group, caneGroup, auraRing, suitMat };
}

export interface NaturePropTextures {
  bark?: THREE.Texture;
  foliage?: THREE.Texture;
  bump?: THREE.Texture;
  barkNormal?: THREE.Texture;
  rockNormal?: THREE.Texture;
}

const cachedPineTreeGeos: Array<{ trunkGeo: THREE.BufferGeometry; foliageGeo: THREE.BufferGeometry }> = [];
const cachedPineTrunkMats = new Map<string, THREE.MeshStandardMaterial>();
const cachedPineFoliageMats = new Map<string, THREE.MeshStandardMaterial>();

function getPineTreeVariantGeos(variantIdx: number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const v = ((variantIdx % 3) + 3) % 3;
  if (cachedPineTreeGeos[v]) return cachedPineTreeGeos[v];

  const rng = makeSeededRandom(v * 73 + 19);
  const trunkParts: THREE.BufferGeometry[] = [];
  const trunk = new THREE.CylinderGeometry(0.32, 0.88, 12.2, 8);
  trunk.translate(0, 6.1, 0);
  trunkParts.push(trunk);

  for (let r = 0; r < 4; r++) {
    const a = (Math.PI * 2 * r) / 4 + rng() * 0.45;
    const root = new THREE.CylinderGeometry(0.18, 0.44, 1.85, 5);
    root.rotateZ(0.56);
    root.rotateY(a);
    root.translate(Math.cos(a) * 0.72, 0.62, Math.sin(a) * 0.72);
    trunkParts.push(root);
  }
  for (let b = 0; b < 3; b++) {
    const a = (Math.PI * 2 * b) / 3 + rng() * 0.8;
    const stub = new THREE.CylinderGeometry(0.06, 0.14, 1.35, 5);
    stub.rotateZ(-1.08);
    stub.rotateY(a);
    stub.translate(Math.cos(a) * 0.85, 2.4 + b * 0.85, Math.sin(a) * 0.85);
    trunkParts.push(stub);
  }

  const foliageParts: Array<{ geo: THREE.BufferGeometry; hex: number }> = [];
  const tiers = [
    { y: 5.8, r: 4.1, h: 4.8, lobes: 5, hex: 0x8ad1a6 },
    { y: 8.2, r: 3.4, h: 4.4, lobes: 5, hex: 0xaee8c4 },
    { y: 10.6, r: 2.65, h: 4.0, lobes: 4, hex: 0xbef2d2 },
    { y: 12.8, r: 1.9, h: 3.5, lobes: 3, hex: 0xdcfce7 },
    { y: 14.8, r: 1.1, h: 2.9, lobes: 0, hex: 0xe6ffef },
  ];

  tiers.forEach((tier, ti) => {
    const core = new THREE.ConeGeometry(tier.r, tier.h, 8);
    core.rotateY(rng() * Math.PI);
    core.translate(0, tier.y, 0);
    foliageParts.push({ geo: core, hex: tier.hex });

    for (let l = 0; l < tier.lobes; l++) {
      const a = (Math.PI * 2 * l) / tier.lobes + ti * 0.52 + rng() * 0.25;
      const bough = new THREE.ConeGeometry(tier.r * 0.52, tier.h * 0.74, 5);
      bough.rotateZ(-0.34);
      bough.rotateY(a);
      bough.translate(Math.cos(a) * tier.r * 0.42, tier.y - tier.h * 0.16, Math.sin(a) * tier.r * 0.42);
      foliageParts.push({ geo: bough, hex: tier.hex });
    }
  });

  const built = {
    trunkGeo: safeMerge(trunkParts, true),
    foliageGeo: mergeColoredParts(foliageParts, true),
  };
  cachedPineTreeGeos[v] = built;
  return built;
}

export function createPineTreeGroup(variant = 0, textures?: NaturePropTextures): THREE.Group {
  const tree = new THREE.Group();
  const { trunkGeo, foliageGeo } = getPineTreeVariantGeos(variant);

  const trunkKey = `${textures?.bark?.uuid ?? 'n'}_${textures?.bump?.uuid ?? 'n'}`;
  let trunkMat = cachedPineTrunkMats.get(trunkKey);
  if (!trunkMat) {
    trunkMat = new THREE.MeshStandardMaterial({
      color: textures?.bark ? 0xd6c3b4 : 0x261a14,
      map: textures?.bark ?? null,
      bumpMap: textures?.bump ?? null,
      bumpScale: textures?.bump ? 0.14 : 0,
      roughness: 0.92,
    });
    cachedPineTrunkMats.set(trunkKey, trunkMat);
  }

  const folKey = `${variant % 2}_${textures?.foliage?.uuid ?? 'n'}`;
  let foliageMat = cachedPineFoliageMats.get(folKey);
  if (!foliageMat) {
    foliageMat = new THREE.MeshStandardMaterial({
      color: textures?.foliage ? (variant % 2 === 0 ? 0xffffff : 0xdffce9) : 0x163c29,
      map: textures?.foliage ?? null,
      vertexColors: true,
      roughness: 0.84,
    });
    cachedPineFoliageMats.set(folKey, foliageMat);
  }

  const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  const foliageMesh = new THREE.Mesh(foliageGeo, foliageMat);
  tree.add(trunkMesh, foliageMesh);

  return tree;
}

let cachedFallenLogGeos: {
  barkGeo: THREE.BufferGeometry;
  heartwoodGeo: THREE.BufferGeometry;
  mossGeo: THREE.BufferGeometry;
} | null = null;
const cachedLogMossMats = new Map<string, THREE.MeshStandardMaterial>();

export function createForestFallenLogGroup(textures?: NaturePropTextures): THREE.Group {
  if (!cachedFallenLogGeos) {
    const barkParts: THREE.BufferGeometry[] = [];
    const log = new THREE.CylinderGeometry(0.62, 0.82, 6.2, 8);
    log.rotateZ(Math.PI / 2);
    log.translate(0, 0.6, 0);
    barkParts.push(log);

    [
      [-1.4, 1.05, 0.35, 0.45],
      [1.1, 0.98, -0.4, -0.52],
    ].forEach(([bx, by, bz, rz]) => {
      const stub = new THREE.CylinderGeometry(0.11, 0.2, 0.95, 5);
      stub.rotateX(bz > 0 ? 0.35 : -0.35);
      stub.rotateZ(rz);
      stub.translate(bx, by, bz);
      barkParts.push(stub);
    });

    const stump = new THREE.CylinderGeometry(0.58, 0.86, 1.32, 8);
    stump.translate(3.85, 0.66, 0.6);
    barkParts.push(stump);

    for (let r = 0; r < 4; r++) {
      const a = (Math.PI * 2 * r) / 4 + 0.4;
      const root = new THREE.CylinderGeometry(0.14, 0.3, 1.05, 5);
      root.rotateZ(0.65);
      root.rotateY(a);
      root.translate(3.85 + Math.cos(a) * 0.65, 0.28, 0.6 + Math.sin(a) * 0.65);
      barkParts.push(root);
    }

    const endL = new THREE.CylinderGeometry(0.76, 0.76, 0.08, 8);
    endL.rotateZ(Math.PI / 2);
    endL.translate(-3.08, 0.6, 0);
    const endR = new THREE.CylinderGeometry(0.56, 0.56, 0.08, 8);
    endR.rotateZ(Math.PI / 2);
    endR.translate(3.08, 0.6, 0);
    const stumpTop = new THREE.CylinderGeometry(0.54, 0.54, 0.06, 8);
    stumpTop.translate(3.85, 1.32, 0.6);

    const mossGeo = createOrganicBushGeometry(0.52, 77);
    mossGeo.scale(2.8, 0.38, 1.15);
    mossGeo.translate(-0.35, 1.08, 0);

    cachedFallenLogGeos = {
      barkGeo: safeMerge(barkParts, true),
      heartwoodGeo: safeMerge([endL, endR, stumpTop], true),
      mossGeo,
    };
  }

  const barkKey = `${textures?.bark?.uuid ?? 'n'}_${textures?.bump?.uuid ?? 'n'}`;
  let barkMat = cachedPineTrunkMats.get(barkKey);
  if (!barkMat) {
    barkMat = new THREE.MeshStandardMaterial({
      color: textures?.bark ? 0xd6c3b4 : 0x2d1f16,
      map: textures?.bark ?? null,
      bumpMap: textures?.bump ?? null,
      bumpScale: textures?.bump ? 0.14 : 0,
      roughness: 0.94,
    });
    cachedPineTrunkMats.set(barkKey, barkMat);
  }
  const heartwoodMat = getSharedMat(0xc29b6f, 0.85, 0.02);

  const mossKey = textures?.foliage?.uuid ?? 'n';
  let mossMat = cachedLogMossMats.get(mossKey);
  if (!mossMat) {
    mossMat = new THREE.MeshStandardMaterial({
      color: textures?.foliage ? 0xa7e3bf : 0x1b4328,
      map: textures?.foliage ?? null,
      roughness: 0.88,
    });
    cachedLogMossMats.set(mossKey, mossMat);
  }

  const group = new THREE.Group();
  const barkMesh = new THREE.Mesh(cachedFallenLogGeos.barkGeo, barkMat);
  barkMesh.receiveShadow = true;
  group.add(
    barkMesh,
    new THREE.Mesh(cachedFallenLogGeos.heartwoodGeo, heartwoodMat),
    new THREE.Mesh(cachedFallenLogGeos.mossGeo, mossMat),
  );
  return group;
}

export function createMilitaryCommandHQ(bunkerWallTex: THREE.Texture): {
  group: THREE.Group;
  radar: THREE.Group;
} {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ map: bunkerWallTex, roughness: 0.85, metalness: 0.08 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x232922, roughness: 0.8, metalness: 0.15 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.78 });
  const radarMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x15803d,
    emissiveIntensity: 0.8,
    roughness: 0.3,
    metalness: 0.65,
  });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // Ground floor fortified block (24 x 18)
  const lower = new THREE.Mesh(new THREE.BoxGeometry(24, 7.5, 18), concreteMat);
  lower.position.y = 3.75;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  // Upper tactical bridge
  const upper = new THREE.Mesh(new THREE.BoxGeometry(15, 4.8, 12), concreteMat);
  upper.position.set(0, 9.9, -1);
  upper.castShadow = true;
  group.add(upper);

  // Roof deck & HVAC units
  const roof = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.5, 18.6), roofMat);
  roof.position.y = 7.6;
  group.add(roof);

  const hvac = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 2.4), steelMat);
  hvac.position.set(7.5, 8.5, 3.5);
  group.add(hvac);

  // Entrance overhang
  const porch = new THREE.Mesh(new THREE.BoxGeometry(7, 0.5, 3.5), steelMat);
  porch.position.set(0, 3.8, 10.5);
  group.add(porch);

  // Tall comms mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 9, 8), steelMat);
  mast.position.set(5, 16.5, -2);
  group.add(mast);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), beaconMat);
  beacon.position.set(5, 21.1, -2);
  group.add(beacon);

  // Rotating Radar Dish
  const radar = new THREE.Group();
  radar.position.set(-4.5, 12.6, -1);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 1.8, 8), steelMat);
  pedestal.position.y = 0.9;
  const dish = new THREE.Mesh(new THREE.ConeGeometry(2.0, 0.95, 12), radarMat);
  dish.rotation.x = Math.PI * 0.4;
  dish.position.y = 2.0;
  radar.add(pedestal, dish);
  group.add(radar);

  return { group, radar };
}

export function createMilitaryHangarGroup(corrugatedTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    map: corrugatedTex,
    roughness: 0.62,
    metalness: 0.45,
  });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x1e241d, roughness: 0.7, metalness: 0.4 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x262b24, roughness: 0.9 });

  // Foundation slab (22 x 26)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.4, 26.4), padMat);
  slab.position.y = 0.2;
  slab.receiveShadow = true;
  group.add(slab);

  // Quonset arched roof (half cylinder along Z)
  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(10.8, 10.8, 25, 18, 1, false, 0, Math.PI),
    metalMat,
  );
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.y = 0.4;
  arch.castShadow = true;
  arch.receiveShadow = true;
  group.add(arch);

  // Front & back recessed steel doors
  [-12.4, 12.4].forEach((zOff) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(15, 7.6, 0.5), doorMat);
    door.position.set(0, 4.1, zOff);
    group.add(door);
  });

  // Yellow floodlight bar above front door
  const lightBar = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.35, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  lightBar.position.set(0, 8.2, 12.6);
  group.add(lightBar);

  return group;
}

export function createMilitaryBarracksGroup(bunkerWallTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: bunkerWallTex, roughness: 0.84, metalness: 0.08 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b4434, roughness: 0.75, metalness: 0.25 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x181c17, roughness: 0.65, metalness: 0.3 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(20, 5.2, 9.5), wallMat);
  body.position.y = 2.6;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Pitched metal roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(11.8, 2.6, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.45, 1, 0.72);
  roof.position.y = 6.5;
  roof.castShadow = true;
  group.add(roof);

  // Doors along front
  [-5.5, 0, 5.5].forEach((dx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.0, 0.3), doorMat);
    door.position.set(dx, 1.5, 4.8);
    group.add(door);
  });

  return group;
}

export function createFuelDepotGroup(): THREE.Group {
  const group = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({ color: 0x262925, roughness: 0.9 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x3f4d36, roughness: 0.42, metalness: 0.55 });
  const hazardMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.2 });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x71717a, roughness: 0.3, metalness: 0.8 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(18, 0.6, 14), padMat);
  pad.position.y = 0.3;
  pad.receiveShadow = true;
  group.add(pad);

  // 3 cylindrical horizontal fuel silos
  [-4.4, 0, 4.4].forEach((tz) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 13, 16), tankMat);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(0, 2.8, tz);
    tank.castShadow = true;
    group.add(tank);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.14, 1.1, 16), hazardMat);
    stripe.rotation.z = Math.PI / 2;
    stripe.position.set(3.5, 2.8, tz);
    group.add(stripe);
  });

  const manifold = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 10, 8), pipeMat);
  manifold.rotation.x = Math.PI / 2;
  manifold.position.set(-7.2, 2.4, 0);
  group.add(manifold);

  return group;
}

export function createGuardTowerGroup(): {
  group: THREE.Group;
  spotlightPivot: THREE.Group;
} {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.45, metalness: 0.72 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x2e362b, roughness: 0.82 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  // 4 steel support legs
  [
    [-1.6, -1.6],
    [1.6, -1.6],
    [-1.6, 1.6],
    [1.6, 1.6],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 9.2, 6), steelMat);
    leg.position.set(lx, 4.6, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Observation deck + cabin + roof
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 5.2), steelMat);
  deck.position.y = 9.2;
  group.add(deck);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.8, 4.0), cabinMat);
  cabin.position.y = 10.8;
  cabin.castShadow = true;
  group.add(cabin);

  const windowBand = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.9, 4.1), glassMat);
  windowBand.position.y = 11.2;
  group.add(windowBand);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.6, 4), cabinMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 13.0;
  group.add(roof);

  // Sweeping searchlight cone
  const spotlightPivot = new THREE.Group();
  spotlightPivot.position.set(0, 12.2, 0);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 22, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.rotation.x = Math.PI * 0.36;
  beam.position.set(0, -5.5, 9.5);
  spotlightPivot.add(beam);
  group.add(spotlightPivot);

  return { group, spotlightPivot };
}

export function createMilitaryHelicopterGroup(shadowTex: THREE.Texture): {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
} {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 11.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x36442c, roughness: 0.52, metalness: 0.38 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.36, metalness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.28, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    roughness: 0.07,
    metalness: 0.25,
    envMapIntensity: 1.4,
  });

  // Landing skids with diagonal struts
  [-1.25, 1.25].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.2, 8), darkMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.14, 0.2);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), darkMat);
    tip.position.set(sx, 0.24, 3.28);
    group.add(skid, tip);

    [-1.4, 1.4].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.25, 6), steelMat);
      strut.position.set(sx * 0.84, 0.65, sz);
      strut.rotation.z = sx < 0 ? -0.34 : 0.34;
      group.add(strut);
    });
  });

  // Fuselage hull + side sponsons + twin turbine pods
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.05, 5.4), oliveMat);
  body.position.set(0, 1.85, -0.1);
  body.castShadow = true;
  group.add(body);

  const belly = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 4.8), darkMat);
  belly.position.set(0, 0.9, 0.1);
  group.add(belly);

  [-1.1, 1.1].forEach((tx) => {
    const turbine = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 2.4, 10), darkMat);
    turbine.rotation.x = Math.PI / 2;
    turbine.position.set(tx * 0.72, 2.95, -0.4);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.4, 8), steelMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(tx * 0.72, 2.95, -1.75);
    group.add(turbine, exhaust);
  });

  // Tapered nose cockpit canopy + nose radar dome
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.26, 16, 12), glassMat);
  nose.scale.set(0.96, 0.82, 1.38);
  nose.position.set(0, 1.78, 2.55);
  const noseCap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), darkMat);
  noseCap.scale.set(1, 0.8, 1.3);
  noseCap.position.set(0, 1.38, 3.88);
  group.add(nose, noseCap);

  // Tapered tail boom + horizontal stabilizers + vertical fin
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 5.4, 10), oliveMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 2.15, -5.0);
  tail.castShadow = true;
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.7), oliveMat);
  hStab.position.set(0, 2.15, -6.2);
  const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.95), oliveMat);
  vFin.position.set(0, 2.65, -7.35);
  vFin.rotation.x = 0.28;
  group.add(tail, hStab, vFin);

  // Main Rotor Hub + 4 Tapered Blades
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 3.35, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 8), steelMat);
  mast.position.y = -0.15;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 10), darkMat);
  mainRotor.add(mast, hub);
  for (let b = 0; b < 4; b++) {
    const ba = (Math.PI * b) / 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.06, 0.36), darkMat);
    blade.position.set(Math.cos(ba) * 2.65, 0.04, Math.sin(ba) * 2.65);
    blade.rotation.y = -ba;
    mainRotor.add(blade);
  }
  group.add(mainRotor);

  // Tail Rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.32, 2.6, -7.45);
  const thub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 8), steelMat);
  thub.rotation.z = Math.PI / 2;
  const tb1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 0.24), darkMat);
  const tb2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 2.2), darkMat);
  tailRotor.add(thub, tb1, tb2);
  group.add(tailRotor);

  return { group, mainRotor, tailRotor };
}

export function createMilitaryTruckGroup(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 8.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.52 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3b4a2b, roughness: 0.6, metalness: 0.28 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0x4b5336, roughness: 0.92 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.08, metalness: 0.3, envMapIntensity: 1.4 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.4 });

  // Chassis frame + steel bumper
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.36, 6.6), tireMat);
  chassis.position.set(0, 0.72, -0.2);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.32, 0.35), rimMat);
  bumper.position.set(0, 0.76, 3.38);
  group.add(chassis, bumper);

  // Hood + Grille + Beveled Cab + Windshield + Headlights
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.36, 1.05, 1.35), oliveMat);
  hood.position.set(0, 1.32, 2.55);
  hood.castShadow = true;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.72, 0.1), rimMat);
  grille.position.set(0, 1.32, 3.22);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.48, 1.75, 1.55), oliveMat);
  cab.position.set(0, 1.72, 1.35);
  cab.castShadow = true;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.68, 0.14), glassMat);
  windshield.position.set(0, 2.02, 2.1);
  windshield.rotation.x = -0.15;
  group.add(hood, grille, cab, windshield);

  [-0.92, 0.92].forEach((hx) => {
    const light = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 8), headMat);
    light.rotation.x = Math.PI / 2;
    light.position.set(hx, 1.24, 3.23);
    group.add(light);
  });

  // Cargo bed + Ribbed arched canvas canopy
  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.72, 4.45), oliveMat);
  bedBase.position.set(0, 1.24, -1.5);
  bedBase.castShadow = true;
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.26, 4.35, 10, 1, false, 0, Math.PI), canvasMat);
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.scale.set(1.02, 1.15, 1.0);
  canopy.position.set(0, 1.58, -1.5);
  canopy.castShadow = true;
  group.add(bedBase, canopy);

  // 6 wheels with steel wheel hubs
  [-2.7, -0.8, 2.25].forEach((wz) => {
    [-1.35, 1.35].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.46, 14), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.56, wz);
      wheel.castShadow = true;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.49, 8), rimMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.56, wz);
      group.add(wheel, hub);
    });
  });

  return group;
}

export function createBaseWallSegment(w: number, d: number, h = 4.6): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x3b4039, roughness: 0.88, metalness: 0.08 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.55 });

  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), concreteMat);
  wall.position.y = h / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5), stripeMat);
  baseTrim.position.y = 0.35;
  group.add(baseTrim);

  return group;
}

export function createSkyscraperGroup(
  winTex: THREE.Texture,
  neonColor: number,
  w: number,
  d: number,
  h: number,
): THREE.Group {
  const group = new THREE.Group();
  const podiumMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.25 });
  const facadeMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissive: 0xffffff,
    emissiveMap: winTex,
    emissiveIntensity: 0.62,
    roughness: 0.35,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.4,
  });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // Ground podium & illuminated entrance lobby
  const podiumH = Math.min(5.2, h * 0.2);
  const podium = new THREE.Mesh(new THREE.BoxGeometry(w * 1.12, podiumH, d * 1.12), podiumMat);
  podium.position.y = podiumH / 2;
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  const lobbyGlow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 2.2, d * 1.15), trimMat);
  lobbyGlow.position.y = 1.2;
  group.add(lobbyGlow);

  // Main shaft
  const midH = h * 0.62;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(w, midH, d), facadeMat);
  tower.position.y = podiumH + midH / 2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // Setback upper tier
  const topH = h - podiumH - midH;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, topH, d * 0.72), facadeMat);
  upper.position.y = podiumH + midH + topH / 2;
  upper.castShadow = true;
  group.add(upper);

  // Neon belts & rooftop HVAC units
  const midCrown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5), trimMat);
  midCrown.position.y = podiumH + midH;
  group.add(midCrown);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74 + 0.4, 0.65, d * 0.74 + 0.4), trimMat);
  crown.position.y = h + 0.3;
  group.add(crown);

  const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.3, 1.5, d * 0.28), podiumMat);
  hvac.position.set(w * 0.14, h + 1.0, -d * 0.12);
  group.add(hvac);

  // Spire + red aviation beacon
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.42, 5.5, 6), podiumMat);
  spire.position.set(-w * 0.1, h + 3.2, 0);
  group.add(spire);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), beaconMat);
  beacon.position.set(-w * 0.1, h + 6.1, 0);
  group.add(beacon);

  return group;
}

export function createTwinBridgeTowersGroup(
  winTex: THREE.Texture,
  neonColor: number,
  spanW: number,
  d: number,
  h: number,
): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.35 });
  const facadeMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissive: 0xffffff,
    emissiveMap: winTex,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.58,
  });
  const neonMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 1.45,
    roughness: 0.2,
    metalness: 0.4,
  });

  // Shared concourse deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(spanW, 2.8, d), baseMat);
  deck.position.y = 1.4;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  const towerW = spanW * 0.36;
  const towerD = d * 0.88;
  const offsetX = spanW * 0.3;

  [-offsetX, offsetX].forEach((tx) => {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(towerW, h - 2.8, towerD), facadeMat);
    shaft.position.set(tx, 2.8 + (h - 2.8) / 2, 0);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    group.add(shaft);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(towerW + 0.5, 0.6, towerD + 0.5), neonMat);
    cap.position.set(tx, h + 0.3, 0);
    group.add(cap);
  });

  // Illuminated horizontal Skybridge at 64% height
  const bridgeY = h * 0.64;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(spanW * 0.5, 2.6, towerD * 0.52), baseMat);
  bridge.position.y = bridgeY;
  bridge.castShadow = true;
  group.add(bridge);

  const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(spanW * 0.46, 1.3, towerD * 0.56), neonMat);
  bridgeGlass.position.y = bridgeY;
  group.add(bridgeGlass);

  return group;
}

export function createCommercialPlazaGroup(
  winTex: THREE.Texture,
  neonColor: number,
  w: number,
  d: number,
  h: number,
): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.18 });
  const facadeMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissive: 0xffffff,
    emissiveMap: winTex,
    emissiveIntensity: 0.55,
    roughness: 0.42,
    metalness: 0.32,
  });
  const neonMat = new THREE.MeshStandardMaterial({
    color: neonColor,
    emissive: neonColor,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  // Wide lower mall body
  const lowerH = h * 0.58;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, d), facadeMat);
  body.position.y = lowerH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Canopy awning
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(w + 2.2, 0.55, d + 2.2), concreteMat);
  canopy.position.y = 3.2;
  group.add(canopy);

  // Upper stepped studio block
  const upperH = h * 0.42;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, upperH, d * 0.68), facadeMat);
  upper.position.set(-w * 0.1, lowerH + upperH / 2, 0);
  upper.castShadow = true;
  group.add(upper);

  // Giant rooftop Holo-Billboard
  const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4.5, 6), concreteMat);
  poleL.position.set(-w * 0.24, h + 2.0, d * 0.22);
  const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4.5, 6), concreteMat);
  poleR.position.set(w * 0.14, h + 2.0, d * 0.22);
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 3.8, 0.45), concreteMat);
  boardFrame.position.set(-w * 0.05, h + 3.4, d * 0.22);
  const boardScreen = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 3.1, 0.54), neonMat);
  boardScreen.position.set(-w * 0.05, h + 3.4, d * 0.22);
  group.add(poleL, poleR, boardFrame, boardScreen);

  return group;
}

export function createStadiumStandGroup(): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.85, metalness: 0.15 });
  const purpleMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.6, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.8,
    roughness: 0.3,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.75 });
  const floodMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  // 3 stepped bleacher tiers (width 34, depth 7)
  for (let t = 0; t < 3; t++) {
    const tier = new THREE.Mesh(
      new THREE.BoxGeometry(34 - t * 1.2, 2.0, 7.0 - t * 1.8),
      t % 2 === 0 ? purpleMat : concreteMat,
    );
    tier.position.set(0, 1.0 + t * 2.0, -t * 0.8);
    tier.castShadow = true;
    tier.receiveShadow = true;
    group.add(tier);
  }

  // Gold top banner rail
  const banner = new THREE.Mesh(new THREE.BoxGeometry(32, 0.55, 0.6), goldMat);
  banner.position.set(0, 6.2, -1.6);
  group.add(banner);

  // Two towering Stadium Floodlight Pylons
  [-14.5, 14.5].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 13, 8), steelMat);
    pole.position.set(px, 6.5, -2.5);
    pole.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.3, 0.8), floodMat);
    head.position.set(px, 13.0, -2.1);
    head.rotation.x = 0.35;
    group.add(pole, head);
  });

  return group;
}

export function createTankRig(shadowTex: THREE.Texture): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 5.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.58 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const treadMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.35 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.52, metalness: 0.38 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.82 });

  [-1.38, 1.38].forEach((tx) => {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 4.5), treadMat);
    tread.position.set(tx, 0.44, 0);
    tread.castShadow = true;
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 4.65), bodyMat);
    skirt.position.set(tx, 0.76, 0);
    group.add(tread, skirt);

    for (let w = -1.7; w <= 1.7; w += 0.85) {
      const roadWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.8, 10), steelMat);
      roadWheel.rotation.z = Math.PI / 2;
      roadWheel.position.set(tx, 0.34, w);
      group.add(roadWheel);
    }
  });

  // Sloped reactive-armor hull + glacis plate
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.92, 4.05), bodyMat);
  hull.position.y = 0.9;
  hull.castShadow = true;
  const glacis = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.36, 1.15), bodyMat);
  glacis.position.set(0, 0.82, 2.15);
  glacis.rotation.x = 0.45;
  group.add(hull, glacis);

  // Turret + bustle + commander cupola + pintle MG
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.26, 0.78, 8), bodyMat);
  turret.position.set(0, 1.68, -0.15);
  turret.castShadow = true;
  const bustle = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 1.05), bodyMat);
  bustle.position.set(0, 1.72, -1.1);
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.22, 10), steelMat);
  hatch.position.set(-0.38, 2.14, -0.2);
  group.add(turret, bustle, hatch);

  // Mantlet + 120mm cannon + bore evacuator + muzzle brake
  const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.56), steelMat);
  mantlet.position.set(0, 1.68, 0.98);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.95, 10), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 1.68, 2.35);
  const evac = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.58, 10), treadMat);
  evac.rotation.x = Math.PI / 2;
  evac.position.set(0, 1.68, 2.05);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.32, 8), treadMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 1.68, 3.85);
  group.add(mantlet, barrel, evac, muzzle);

  return { group, bodyMat };
}

export function createJetRig(): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.28, metalness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 });
  const cockpitMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.7,
    roughness: 0.07,
    metalness: 0.25,
    envMapIntensity: 1.4,
  });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  // Blended fuselage + nose radome
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.64, 4.4, 12), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.castShadow = true;
  const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.25, 12), trimMat);
  noseCone.rotation.x = Math.PI / 2;
  noseCone.position.set(0, 0, 2.8);
  group.add(fuselage, noseCone);

  // Swept delta wings + wingtip missile rails
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.1, 1.55), bodyMat);
    wing.position.set(side * 1.45, -0.04, -0.45);
    wing.rotation.y = side * -0.42;
    wing.castShadow = true;

    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 8), trimMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 2.55, -0.04, -0.78);

    const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.12, 0.92), bodyMat);
    vFin.position.set(side * 0.56, 0.58, -1.65);
    vFin.rotation.z = side * -0.22;

    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 1.6), trimMat);
    intake.position.set(side * 0.58, -0.18, 0.35);

    group.add(wing, rail, vFin, intake);
  });

  // Bubble canopy + afterburner nozzle + flame cone
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), cockpitMat);
  canopy.scale.set(0.78, 0.68, 1.95);
  canopy.position.set(0, 0.38, 0.85);

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.55, 12), trimMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0, 0, -2.35);

  const burner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 10), flameMat);
  burner.rotation.x = -Math.PI / 2;
  burner.position.set(0, 0, -3.15);
  group.add(canopy, nozzle, burner);

  return { group, bodyMat };
}

export function createAttackHeliRig(shadowTex: THREE.Texture): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  rotor: THREE.Group;
} {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.42 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -8.9;
  group.add(shadow);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.68 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.25,
    envMapIntensity: 1.4,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.38, metalness: 0.72 });

  // Tandem gunship hull + twin engine nacelles
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.35, 4.9), bodyMat);
  hull.castShadow = true;
  group.add(hull);

  [-0.85, 0.85].forEach((nx) => {
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 2.2, 10), darkMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(nx, 0.48, -0.35);
    group.add(nacelle);
  });

  // Tandem stepped canopy + chin 30mm autocannon
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), glassMat);
  canopy.scale.set(0.78, 0.72, 1.55);
  canopy.position.set(0, 0.22, 1.95);
  const chinGun = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.35, 8), darkMat);
  chinGun.rotation.x = Math.PI / 2;
  chinGun.position.set(0, -0.62, 2.65);
  group.add(canopy, chinGun);

  // Stub wings + rocket pods + AGM missiles
  const podWing = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.2, 1.05), bodyMat);
  podWing.position.set(0, -0.1, 0.4);
  group.add(podWing);

  [-1.75, 1.75].forEach((px) => {
    const rocketPod = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.35, 10), darkMat);
    rocketPod.rotation.x = Math.PI / 2;
    rocketPod.position.set(px, -0.35, 0.45);
    const missile = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.55, 8), bodyMat);
    missile.rotation.x = Math.PI / 2;
    missile.position.set(px * 1.24, -0.25, 0.45);
    group.add(rocketPod, missile);
  });

  // Tail boom + swept fin
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.44, 4.3, 10), bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 0.2, -3.9);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.85), bodyMat);
  tailFin.position.set(0, 0.72, -5.85);
  tailFin.rotation.x = 0.25;
  group.add(tail, tailFin);

  const rotor = new THREE.Group();
  rotor.position.set(0, 1.15, 0.2);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.24, 10), darkMat);
  rotor.add(
    hub,
    new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.07, 0.32), darkMat),
    new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 8.0), darkMat),
  );
  group.add(rotor);

  return { group, bodyMat, rotor };
}

export function createMechaWalkerRig(shadowTex: THREE.Texture): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 5.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.58 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.36, metalness: 0.74 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.46, metalness: 0.68 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  // Pelvis + Reverse-jointed hydraulic legs + splayed armored feet
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 1.65), darkMat);
  pelvis.position.y = 2.35;
  group.add(pelvis);

  [-1.08, 1.08].forEach((lx) => {
    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), darkMat);
    hip.position.set(lx, 2.25, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.25, 0.84), bodyMat);
    thigh.position.set(lx, 1.65, 0.22);
    thigh.rotation.x = -0.3;
    thigh.castShadow = true;
    const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.76, 10), darkMat);
    knee.rotation.z = Math.PI / 2;
    knee.position.set(lx, 1.15, 0.36);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.2, 0.75), darkMat);
    shin.position.set(lx, 0.65, -0.04);
    shin.rotation.x = 0.28;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.28, 1.55), bodyMat);
    foot.position.set(lx, 0.14, 0.12);
    group.add(hip, thigh, knee, shin, foot);
  });

  // Armored beveled chassis + reactor core + sensor visor
  const torso = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.05, 2.25), bodyMat);
  torso.position.y = 3.58;
  torso.castShadow = true;
  const shoulderArmor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 1.85), bodyMat);
  shoulderArmor.position.y = 4.45;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.34, 0.24), coreMat);
  visor.position.set(0, 4.18, 1.1);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 1), coreMat);
  core.position.set(0, 3.45, 1.12);
  group.add(torso, shoulderArmor, visor, core);

  // Twin articulated weapon pods + rotary barrels
  [-1.92, 1.92].forEach((ax) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, 2.1), darkMat);
    pod.position.set(ax, 3.85, 0.45);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.3, 10), bodyMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(ax, 3.72, 1.85);
    group.add(pod, barrel);
  });

  return { group, bodyMat };
}

export function createLootCrateGroup(accentHex: string): THREE.Group {
  const group = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.45,
    metalness: 0.4,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crateMat);
  box.position.y = 1.0;
  box.castShadow = true;
  group.add(box);

  const band = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.28, 1.38), glowMat);
  band.position.y = 1.0;
  group.add(band);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.25, 20),
    new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  return group;
}

// ============================================================
// PHASE 4: CAYO PERICO ISLAND LANDMARKS (3-12 part composite groups)
// ============================================================

export function createCayoAirstripHangarGroup(corrugatedTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: corrugatedTex,
    color: 0xd6d3d1,
    roughness: 0.68,
    metalness: 0.38,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.55, metalness: 0.45 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.2 });
  const darkBayMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.1 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.5, 11.5), roofMat);
  foundation.position.y = 0.25;
  foundation.receiveShadow = true;

  const body = new THREE.Mesh(new THREE.BoxGeometry(13.6, 5.4, 10.6), wallMat);
  body.position.y = 2.95;
  body.castShadow = true;
  body.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 13.8, 12, 1, false, 0, Math.PI), roofMat);
  roof.rotation.z = Math.PI / 2;
  roof.scale.set(0.38, 1, 1);
  roof.position.y = 5.6;
  roof.castShadow = true;

  const bayOpening = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.2, 0.35), darkBayMat);
  bayOpening.position.set(0, 2.35, 5.25);

  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.65, 10.8), trimMat);
  redStripe.position.y = 5.35;

  group.add(foundation, body, roof, bayOpening, redStripe);
  return group;
}

export function createCayoControlTowerGroup(): { group: THREE.Group; radar: THREE.Group } {
  const group = new THREE.Group();
  const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.85, metalness: 0.05 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.4,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.65, metalness: 0.15 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.78 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.4, 5.8), stuccoMat);
  base.position.y = 0.7;
  base.castShadow = true;

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.6, 3.8), stuccoMat);
  shaft.position.y = 5.2;
  shaft.castShadow = true;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.6, 6.4), roofMat);
  deck.position.y = 9.2;

  const cab = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.3, 2.1, 8), glassMat);
  cab.position.y = 10.4;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.5, 1.5, 8), roofMat);
  cap.position.y = 12.1;

  const radar = new THREE.Group();
  radar.position.set(0, 13.3, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.4, 6), steelMat);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.38, 0.24), steelMat);
  bar.position.y = 0.55;
  radar.add(mast, bar);

  group.add(base, shaft, deck, cab, cap, radar);
  return { group, radar };
}

export function createCayoMansionGroup(): THREE.Group {
  const group = new THREE.Group();
  const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82, metalness: 0.05 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7, metalness: 0.1 });
  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.45,
    roughness: 0.1,
    metalness: 0.35,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });

  // Plinth & main villa body
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(24, 0.9, 17), trimMat);
  plinth.position.y = 0.45;
  plinth.receiveShadow = true;

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 10.5), stuccoMat);
  mainHall.position.set(0, 4.0, -1.5);
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;

  const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 3.2, 4), terracottaMat);
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.scale.set(1.25, 1, 0.9);
  mainRoof.position.set(0, 8.6, -1.5);
  mainRoof.castShadow = true;

  // Left & Right colonnade wings
  [-9.5, 9.5].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.8, 12), stuccoMat);
    wing.position.set(wx, 3.3, 0.5);
    wing.castShadow = true;
    const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.9, 12.6), terracottaMat);
    wingRoof.position.set(wx, 6.1, 0.5);
    group.add(wing, wingRoof);
  });

  // Front courtyard infinity pool + gold balcony finial
  const pool = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.4, 4.4), poolMat);
  pool.position.set(0, 0.95, 5.8);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 10), goldMat);
  finial.position.set(0, 10.35, -1.5);

  group.add(plinth, mainHall, mainRoof, pool, finial);
  return group;
}

export function createCayoLighthouseGroup(): THREE.Group {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.08 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65, metalness: 0.12 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 2.0,
    roughness: 0.1,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.1, 1.4, 12), whiteMat);
  base.position.y = 0.7;
  base.castShadow = true;

  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 4.0, 12), redMat);
  seg1.position.y = 3.4;
  seg1.castShadow = true;

  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 4.0, 12), whiteMat);
  seg2.position.y = 7.4;
  seg2.castShadow = true;

  const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 3.2, 12), redMat);
  seg3.position.y = 11.0;

  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.45, 12), whiteMat);
  gallery.position.y = 12.7;

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.8, 10), beaconMat);
  lantern.position.y = 13.8;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.5, 10), redMat);
  cap.position.y = 15.4;

  group.add(base, seg1, seg2, seg3, gallery, lantern, cap);
  return group;
}

export function createCayoDockWarehouseGroup(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.86, metalness: 0.06 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7, metalness: 0.25 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55, metalness: 0.4 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78, metalness: 0.08 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.55, 8.6), woodMat);
  deck.position.y = 0.27;
  deck.receiveShadow = true;

  const hull = new THREE.Mesh(new THREE.BoxGeometry(10.8, 4.4, 7.2), wallMat);
  hull.position.y = 2.75;
  hull.castShadow = true;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.7, 8.0), roofMat);
  roof.position.y = 5.25;
  roof.castShadow = true;

  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.6), crateMat);
  crate.position.set(5.4, 1.2, 2.6);

  group.add(deck, hull, roof, crate);
  return group;
}

export function createCayoBoatGroup(): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.25 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.2 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.6 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 6.4), hullMat);
  hull.position.y = 0.55;
  hull.castShadow = true;

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.4, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1, 1, 0.65);
  bow.position.set(0, 0.55, 4.1);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.25, 6.2), stripeMat);
  trim.position.y = 0.85;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.15, 2.4), cabinMat);
  cabin.position.set(0, 1.45, -0.3);

  group.add(hull, bow, trim, cabin);
  return group;
}

export function createCayoBeachStageGroup(): THREE.Group {
  const group = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85, metalness: 0.06 });
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 });
  const neonPink = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const neonCyan = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  const stage = new THREE.Mesh(new THREE.BoxGeometry(12.0, 1.1, 7.6), deckMat);
  stage.position.y = 0.55;
  stage.castShadow = true;

  [-5.2, 5.2].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.4, 0.65), trussMat);
    pillar.position.set(px, 3.6, -2.5);
    const speaker = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 1.2), trussMat);
    speaker.position.set(px * 0.78, 2.2, -1.9);
    group.add(pillar, speaker);
  });

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.85, 0.9), neonPink);
  topBeam.position.set(0, 6.2, -2.5);

  const booth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 1.6), neonCyan);
  booth.position.set(0, 1.8, 0.8);

  group.add(stage, topBeam, booth);
  return group;
}

export function createCayoCommsTowerGroup(): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.72 });
  const shelterMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75, metalness: 0.2 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const shelter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.4, 4.2), shelterMat);
  shelter.position.set(0, 1.2, 2.2);
  shelter.castShadow = true;

  const lowerMast = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.65, 9.0, 6), steelMat);
  lowerMast.position.set(0, 4.5, -0.8);
  lowerMast.castShadow = true;

  const upperMast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.95, 8.5, 6), steelMat);
  upperMast.position.set(0, 13.0, -0.8);

  const dish = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.9, 10), shelterMat);
  dish.rotation.x = Math.PI / 2;
  dish.position.set(0, 10.5, 0.1);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), beaconMat);
  beacon.position.set(0, 17.6, -0.8);

  group.add(shelter, lowerMast, upperMast, dish, beacon);
  return group;
}

export function createCayoWeedShedGroup(): THREE.Group {
  const group = new THREE.Group();
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.88, metalness: 0.05 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.65, metalness: 0.25 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });

  const walls = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.8, 6.4), timberMat);
  walls.position.y = 1.9;
  walls.castShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 2.2, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.15, 1, 0.85);
  roof.position.y = 4.9;
  roof.castShadow = true;

  const bales = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 1.5), leafMat);
  bales.position.set(3.2, 0.65, 3.6);

  group.add(walls, roof, bales);
  return group;
}

export function createCayoIslandHouseGroup(accentColor = 0xfb7185): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.78, metalness: 0.06 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7, metalness: 0.1 });
  const porchMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });

  const porch = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.45, 7.2), porchMat);
  porch.position.y = 0.22;

  const body = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 5.8), wallMat);
  body.position.y = 2.25;
  body.castShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.1, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.05;
  roof.castShadow = true;

  group.add(porch, body, roof);
  return group;
}

export function createCayoSmugglerPlaneGroup(): THREE.Group {
  const group = new THREE.Group();
  const fuselageMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.3 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.45, metalness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.65 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 6.2, 10), fuselageMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 1.45;
  body.castShadow = true;

  const wing = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.22, 1.55), fuselageMat);
  wing.position.set(0, 1.95, 0.35);
  wing.castShadow = true;

  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.18, 0.9), stripeMat);
  tailWing.position.set(0, 1.8, -2.5);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 1.1), stripeMat);
  fin.position.set(0, 2.35, -2.45);

  const prop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.12), darkMat);
  prop.position.set(0, 1.45, 3.25);

  group.add(body, wing, tailWing, fin, prop);
  return group;
}

// ============================================================
// PHASE 5: VULCÃO ABISSAL LANDMARKS & BOSS
// ============================================================

export function createObsidianReactorGroup(): THREE.Group {
  const group = new THREE.Group();
  const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x1c1417, roughness: 0.72, metalness: 0.35 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3f2e2b, roughness: 0.45, metalness: 0.7 });
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.4,
    roughness: 0.35,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 13.0, 2.6, 8), obsidianMat);
  plinth.position.y = 1.3;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const coreCol = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 17, 12), magmaMat);
  coreCol.position.y = 11.0;

  const cageMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.4, metalness: 0.8 });
  for (let i = 0; i < 4; i++) {
    const ang = (Math.PI * i) / 2;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(2.2, 20, 2.2), steelMat);
    pylon.position.set(Math.cos(ang) * 7.2, 11.5, Math.sin(ang) * 7.2);
    pylon.castShadow = true;
    group.add(pylon);
  }

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.7, 8, 20), cageMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 8.5;

  const ring2 = ring1.clone();
  ring2.position.y = 15.5;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(8.2, 5.2, 8), obsidianMat);
  cap.position.y = 22.8;
  cap.castShadow = true;

  group.add(plinth, coreCol, ring1, ring2, cap);
  return group;
}

export function createVolcanoSpireGroup(height = 38): THREE.Group {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x221718, roughness: 0.92, metalness: 0.1 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xdc2626,
    emissiveIntensity: 1.2,
    roughness: 0.4,
  });

  const baseCone = new THREE.Mesh(new THREE.ConeGeometry(16, height, 9, 1, true), rockMat);
  baseCone.position.y = height * 0.5;
  baseCone.castShadow = true;
  baseCone.receiveShadow = true;

  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 12.2, height * 0.42, 8), rockMat);
  shoulder.position.y = height * 0.21;
  shoulder.castShadow = true;

  const caldera = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 3.8, 1.4, 12), rimMat);
  caldera.position.y = height * 0.88;

  const plumeGlow = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 0), rimMat);
  plumeGlow.position.y = height * 0.96;

  group.add(shoulder, baseCone, caldera, plumeGlow);
  return group;
}

export function createBasaltBunkerGroup(): THREE.Group {
  const group = new THREE.Group();
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x292021, roughness: 0.88, metalness: 0.18 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xea580c,
    emissiveIntensity: 0.85,
    roughness: 0.4,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(20, 7.5, 16), basaltMat);
  hull.position.y = 3.75;
  hull.castShadow = true;
  hull.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(17, 2.4, 13), basaltMat);
  roof.position.y = 8.6;
  roof.castShadow = true;

  const visor = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, 16.4), trimMat);
  visor.position.y = 5.4;

  const ventL = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.9, 5.2, 8), basaltMat);
  ventL.position.set(-5.2, 11.8, 0);
  const ventR = ventL.clone();
  ventR.position.x = 5.2;

  group.add(hull, roof, visor, ventL, ventR);
  return group;
}

export function createLavaCrystalClusterGroup(): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1f1718, roughness: 0.9 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 0.95,
    roughness: 0.28,
    metalness: 0.3,
  });

  const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5, 0), baseMat);
  mound.scale.set(1.2, 0.55, 1.2);
  mound.position.y = 1.1;
  group.add(mound);

  const offsets: [number, number, number, number, number][] = [
    [0, 12, 0, 0, 0],
    [-2.4, 8.5, 1.5, 0.28, -0.22],
    [2.5, 9.2, -1.2, -0.24, 0.26],
    [1.4, 7.0, 2.4, 0.3, 0.2],
  ];
  offsets.forEach(([ox, h, oz, rx, rz]) => {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(1.65, h, 5), crystalMat);
    shard.position.set(ox, h * 0.45 + 1.2, oz);
    shard.rotation.set(rx, ox, rz);
    shard.castShadow = true;
    group.add(shard);
  });
  return group;
}

export function createMagmaTitanRig(shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x2c1410,
    emissive: 0x9a3412,
    emissiveIntensity: 0.52,
    roughness: 0.58,
    metalness: 0.35,
  });
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf97316,
    emissiveIntensity: 1.65,
    roughness: 0.25,
  });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.36, metalness: 0.72 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 11.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.72, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;

  // Sculpted volcanic basalt torso & molten fissures
  const torso = new THREE.Mesh(createSculptedRockGeometry(2.45, 1, 31, false), bodyMat);
  torso.scale.set(1.18, 1.28, 0.94);
  torso.position.y = 3.85;
  torso.castShadow = true;

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 1), magmaMat);
  coreMesh.position.set(0, 3.9, 1.48);

  const head = new THREE.Mesh(createSculptedRockGeometry(1.05, 1, 52, false), bodyMat);
  head.scale.set(1.05, 1.0, 1.05);
  head.position.set(0, 6.75, 0.25);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.45, 1.15), bodyMat);
  jaw.position.set(0, 6.02, 0.42);

  const eyeGeo = new THREE.BoxGeometry(0.42, 0.24, 0.22);
  const eyeL = new THREE.Mesh(eyeGeo, magmaMat);
  eyeL.position.set(-0.44, 6.9, 1.08);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.44;

  [-1, 1].forEach((side) => {
    const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.55, 7), hornMat);
    hornBase.position.set(side * 1.02, 7.62, 0.05);
    hornBase.rotation.z = -side * 0.48;
    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.1, 6), magmaMat);
    hornTip.position.set(side * 1.42, 8.45, 0.15);
    hornTip.rotation.z = -side * 0.22;

    const pauldron = new THREE.Mesh(createSculptedRockGeometry(1.18, 1, 71 + side, false), bodyMat);
    pauldron.position.set(side * 3.1, 5.0, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.85, 3.3, 8), bodyMat);
    arm.position.set(side * 3.35, 2.75, 0.4);
    const magmaFist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), magmaMat);
    magmaFist.position.set(side * 3.4, 1.15, 0.6);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.02, 2.4, 8), bodyMat);
    leg.position.set(side * 1.32, 1.2, 0);

    group.add(hornBase, hornTip, pauldron, arm, magmaFist, leg);
  });

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 5.2, 36),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.14;

  group.add(shadow, torso, coreMesh, head, jaw, eyeL, eyeR, auraRing);
  return { group, auraRing, coreMesh, bodyMat };
}

// ============================================================
// PHASE 6: BASE ORBITAL ESPACIAL LANDMARKS & BOSS
// ============================================================

export function createOrbitalCoreTowerGroup(height = 46): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.78 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 2.5, 8), panelMat);
  pad.position.y = 1.25;
  pad.receiveShadow = true;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.2, height, 8), hullMat);
  shaft.position.y = height * 0.5 + 2;
  shaft.castShadow = true;

  const energyStrip = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, height * 0.7, 8), cyanMat);
  energyStrip.position.y = height * 0.52;

  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.7, 8, 24), cyanMat);
  halo1.rotation.x = Math.PI / 2;
  halo1.position.y = height * 0.68;

  const crown = new THREE.Mesh(new THREE.ConeGeometry(5.5, 9.5, 6), hullMat);
  crown.position.y = height + 6.5;
  crown.castShadow = true;

  group.add(pad, shaft, energyStrip, halo1, crown);
  return group;
}

export function createAlienMonolithGroup(height = 36): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.85 });
  const violetMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(14, 2.4, 14), stoneMat);
  plinth.position.y = 1.2;

  const slab = new THREE.Mesh(new THREE.BoxGeometry(6.8, height, 3.2), stoneMat);
  slab.position.y = height * 0.5 + 2.4;
  slab.castShadow = true;

  const runeBar = new THREE.Mesh(new THREE.BoxGeometry(1.6, height * 0.76, 3.5), violetMat);
  runeBar.position.y = height * 0.52 + 2.4;

  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), violetMat);
  orb.position.y = height + 6.8;

  group.add(plinth, slab, runeBar, orb);
  return group;
}

export function createSpaceSolarArrayGroup(): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.75 });
  const cellMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.55,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 3.0, 8), frameMat);
  base.position.y = 1.5;

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 11.5, 8), frameMat);
  mast.position.y = 7.2;
  mast.castShadow = true;

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.35, 6.2), cellMat);
  wingL.position.set(-7.6, 11.2, 0);
  wingL.rotation.x = 0.35;
  wingL.castShadow = true;

  const wingR = wingL.clone();
  wingR.position.x = 7.6;

  const hub = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 3.2), frameMat);
  hub.position.y = 11.2;

  group.add(base, mast, hub, wingL, wingR);
  return group;
}

export function createCosmicEmperorRig(shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    emissive: 0x312e81,
    emissiveIntensity: 0.5,
    roughness: 0.3,
    metalness: 0.8,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.6,
    roughness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.26, metalness: 0.9 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 12.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.7, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;

  // Tapered armored imperial robe + gold sash + breastplate
  const robeProfile = [
    new THREE.Vector2(2.65, 0.0),
    new THREE.Vector2(2.1, 1.4),
    new THREE.Vector2(1.45, 2.8),
    new THREE.Vector2(1.72, 4.4),
    new THREE.Vector2(1.3, 5.4),
  ];
  const robe = new THREE.Mesh(new THREE.LatheGeometry(robeProfile, 16), bodyMat);
  robe.position.y = 0.12;
  robe.castShadow = true;

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.38, 2.5, 10), bodyMat);
  chest.scale.set(1.12, 1.0, 0.76);
  chest.position.y = 4.65;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 0.65, 10, 1, true, Math.PI * 0.4, Math.PI * 1.2), goldMat);
  collar.position.set(0, 5.95, -0.15);

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), cyanMat);
  chestCore.position.set(0, 4.7, 1.18);

  const head = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), bodyMat);
  head.scale.set(0.92, 1.1, 0.95);
  head.position.set(0, 6.85, 0.1);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.9, 6), goldMat);
  crown.position.set(0, 7.95, 0.1);
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), cyanMat);
  crownGem.position.set(0, 8.6, 0.1);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.24), cyanMat);
  eyeL.position.set(-0.38, 6.9, 1.04);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.38;

  [-1, 1].forEach((side) => {
    const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.35, 6), goldMat);
    pauldron.position.set(side * 2.25, 5.75, 0);
    pauldron.rotation.z = -side * 0.72;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 2.25, 6, 8), bodyMat);
    arm.position.set(side * 2.45, 4.1, 0.3);
    arm.rotation.z = -side * 0.24;
    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.75), goldMat);
    gauntlet.position.set(side * 2.75, 2.75, 0.45);
    group.add(pauldron, arm, gauntlet);
  });

  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 5.2, -0.85);
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.24, 10, 32), cyanMat);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.1, 8, 24), goldMat);
  haloGroup.add(haloRing, innerRing);
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), goldMat);
    node.position.set(Math.cos(a) * 3.65, Math.sin(a) * 3.65, 0);
    haloGroup.add(node);
  }

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(4.6, 5.4, 36),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.14;

  group.add(shadow, robe, chest, collar, chestCore, head, crown, crownGem, eyeL, eyeR, haloGroup, auraRing);
  return { group, auraRing, haloGroup, bodyMat };
}

export type BiomeLandmarkStyle =
  | 'hydro_dome'
  | 'cyber_pyramid'
  | 'cryo_spire'
  | 'neon_tower'
  | 'toxic_vat'
  | 'prism_monolith'
  | 'lunar_habitat'
  | 'mars_dome'
  | 'asteroid_rig'
  | 'pulsar_pylon'
  | 'warp_gate'
  | 'dyson_forge'
  | 'chaos_obelisk'
  | 'eternal_temple';

export function createBiomeLandmarkGroup(
  style: BiomeLandmarkStyle,
  accentHex: number,
  seed: number,
): { group: THREE.Group; height: number; radius: number } {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: style === 'cryo_spire' ? 0xcffafe : style === 'eternal_temple' ? 0xfef3c7 : 0x1e293b,
    roughness: style === 'cryo_spire' ? 0.25 : 0.72,
    metalness: style === 'cyber_pyramid' || style === 'dyson_forge' ? 0.78 : 0.28,
  });
  const midMat = new THREE.MeshStandardMaterial({
    color: style === 'mars_dome' ? 0x9a3412 : style === 'toxic_vat' ? 0x365314 : 0x334155,
    roughness: 0.55,
    metalness: 0.45,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.35,
  });

  const scale = 0.9 + (seed % 5) * 0.14;
  let height = 18 * scale;
  let radius = 7.5 * scale;

  if (style === 'hydro_dome' || style === 'lunar_habitat' || style === 'mars_dome') {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(7.2 * scale, 8.2 * scale, 2.2, 12), baseMat);
    pad.position.y = 1.1;
    pad.castShadow = true;
    pad.receiveShadow = true;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(6.2 * scale, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      midMat,
    );
    dome.position.y = 2.0;
    dome.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.25 * scale, 0.35, 8, 24), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.2;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 6.5 * scale, 8), glowMat);
    spire.position.y = 2.0 + 6.2 * scale;
    group.add(pad, dome, ring, spire);
    height = 14 * scale;
    radius = 8 * scale;
  } else if (style === 'cyber_pyramid' || style === 'chaos_obelisk') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(12 * scale, 2.4, 12 * scale), baseMat);
    plinth.position.y = 1.2;
    plinth.castShadow = true;
    const pyr = new THREE.Mesh(
      new THREE.ConeGeometry(7.5 * scale, 16 * scale, 4),
      style === 'chaos_obelisk' ? baseMat : midMat,
    );
    pyr.position.y = 2.4 + 8 * scale;
    pyr.rotation.y = Math.PI / 4;
    pyr.castShadow = true;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(3.8 * scale, 0.38, 8, 16), glowMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 12 * scale;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(1.6 * scale, 0), glowMat);
    tip.position.y = 20 * scale;
    group.add(plinth, pyr, halo, tip);
    height = 21 * scale;
    radius = 8.4 * scale;
  } else if (style === 'warp_gate' || style === 'dyson_forge') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(11 * scale, 2.6, 7 * scale), baseMat);
    plinth.position.y = 1.3;
    plinth.castShadow = true;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(6.8 * scale, 0.9 * scale, 10, 28), midMat);
    arch.position.y = 9.2 * scale;
    arch.castShadow = true;
    const portal = new THREE.Mesh(new THREE.TorusGeometry(5.3 * scale, 0.32 * scale, 8, 28), glowMat);
    portal.position.y = 9.2 * scale;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.0 * scale, 0), glowMat);
    core.position.y = 9.2 * scale;
    group.add(plinth, arch, portal, core);
    height = 17 * scale;
    radius = 7.2 * scale;
  } else {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.6 * scale, 6.8 * scale, 2.4, 8), baseMat);
    plinth.position.y = 1.2;
    plinth.castShadow = true;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(7.6 * scale, 18 * scale, 7.6 * scale), midMat);
    shaft.position.y = 2.4 + 9 * scale;
    shaft.castShadow = true;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(5.2 * scale, 5.5 * scale, 6), glowMat);
    crown.position.y = 2.4 + 20.5 * scale;
    for (let b = 0; b < 3; b++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(8.2 * scale, 0.7, 8.2 * scale), glowMat);
      band.position.y = 6 * scale + b * 5.2 * scale;
      group.add(band);
    }
    group.add(plinth, shaft, crown);
    height = 24 * scale;
    radius = 7.4 * scale;
  }

  return { group, height, radius };
}

// ============================================================
// THEMATIC BOSS RIGS (PHASES 1-20)
// ============================================================

export function createForestAlphaBossRig(shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.84, metalness: 0.12 });
  const ruffMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 2.1 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x452a1b, roughness: 0.68 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 10.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.68, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;

  // Muscular werewolf/wendigo alpha torso + fur shoulder ruff
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.25, 3.45, 10), bodyMat);
  torso.scale.set(1.15, 1.0, 0.84);
  torso.position.y = 2.7;
  torso.castShadow = true;

  const ruff = new THREE.Mesh(new THREE.ConeGeometry(2.25, 1.45, 10), ruffMat);
  ruff.rotation.x = Math.PI;
  ruff.position.set(0, 4.1, 0);

  const chestScar = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), eyeMat);
  chestScar.position.set(0, 3.1, 1.48);

  // Sculpted wolf-alpha skull + elongated snout + fangs + branched antlers
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.08, 1), bodyMat);
  head.scale.set(0.95, 0.92, 1.15);
  head.position.set(0, 5.15, 0.35);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 1.15, 8), bodyMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 4.92, 1.45);

  [-0.44, 0.44].forEach((ex) => {
    const side = ex < 0 ? -1 : 1;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), eyeMat);
    eye.position.set(ex, 5.38, 1.24);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 5), bodyMat);
    ear.position.set(ex * 1.35, 6.1, 0.15);
    ear.rotation.z = -side * 0.28;
    const antlerMain = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.0, 6), hornMat);
    antlerMain.position.set(ex * 1.45, 6.55, -0.05);
    antlerMain.rotation.z = -side * 0.48;
    const antlerTine = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.0, 5), hornMat);
    antlerTine.position.set(ex * 2.1, 6.85, 0.25);
    antlerTine.rotation.z = -side * 0.15;
    group.add(eye, ear, antlerMain, antlerTine);

    // Clawed arms & haunch legs
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 2.25, 6, 8), bodyMat);
    arm.position.set(side * 2.15, 2.95, 0.35);
    arm.rotation.z = -side * 0.24;
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 4), hornMat);
    claw.rotation.x = Math.PI * 0.75;
    claw.position.set(side * 2.45, 1.5, 0.72);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.36, 1.85, 8), bodyMat);
    leg.position.set(side * 0.85, 0.92, 0);
    group.add(arm, claw, leg);
  });

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.2, 6), ruffMat);
  tail.rotation.x = -Math.PI * 0.65;
  tail.position.set(0, 1.85, -1.65);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(3.5, 4.3, 32),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.1;

  group.add(shadow, torso, ruff, chestScar, head, snout, tail, auraRing);
  return { group, auraRing, bodyMat };
}

export function createGeneralBossRig(shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.56, metalness: 0.24 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a2e05, roughness: 0.48, metalness: 0.35 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.92, roughness: 0.16 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.86, roughness: 0.24 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 10.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.72, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;

  // Combat boots & military trousers
  [-0.75, 0.75].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 2.15, 10), darkMat);
    leg.position.set(lx, 1.18, 0);
    leg.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 1.05), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.35 }));
    boot.position.set(lx, 0.21, 0.18);
    group.add(leg, boot);
  });

  // Tailored General trench coat + Sam Browne belt + medals + shoulder rocket pods
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.44, 3.15, 14), bodyMat);
  torso.position.y = 3.72;
  torso.scale.set(1.18, 1, 0.82);
  torso.castShadow = true;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 2.2), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.4 }));
  belt.position.y = 2.85;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.34, 0.15), goldMat);
  buckle.position.set(0, 2.85, 1.15);
  group.add(belt, buckle);

  [-1.62, 1.62].forEach((ex) => {
    const epaulet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.72), goldMat);
    epaulet.position.set(ex, 5.18, 0);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 1.45), steelMat);
    pod.position.set(ex * 1.18, 5.52, 0.15);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 8), redMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(ex * 1.18, 5.52, 0.9);
    group.add(epaulet, pod, tube);
  });

  for (let m = -1; m <= 1; m++) {
    const medal = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.14), m === 0 ? redMat : goldMat);
    medal.position.set(0.55 + m * 0.34, 4.35, 1.24);
    group.add(medal);
  }

  // Head + Aviators + Mustache + Peaked General Cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.02, 16, 14), skinMat);
  head.scale.set(0.96, 1.04, 0.98);
  head.position.y = 6.0;
  head.castShadow = true;

  const shades = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.34, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.85, roughness: 0.08, envMapIntensity: 1.35 }),
  );
  shades.position.set(0, 6.14, 0.88);
  const stache = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.2), new THREE.MeshStandardMaterial({ color: 0x18181b }));
  stache.position.set(0, 5.72, 0.96);

  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.12, 0.68, 18), bodyMat);
  capCrown.position.y = 6.95;
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 0.24, 18), redMat);
  capBand.position.y = 6.66;
  const capVisor = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 0.88), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2 }));
  capVisor.position.set(0, 6.52, 0.95);
  capVisor.rotation.x = 0.15;
  const capStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
  capStar.position.set(0, 7.02, 1.16);

  // Arms + Multi-barrel Heavy Gatling Cannon
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.9, 6, 8), bodyMat);
  armL.position.set(-2.05, 3.8, 0.15);
  armL.rotation.z = 0.18;
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.9, 6, 8), bodyMat);
  armR.position.set(2.05, 3.9, 0.45);
  armR.rotation.x = -0.5;
  const gunHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.95, 10), steelMat);
  gunHousing.rotation.x = Math.PI / 2;
  gunHousing.position.set(2.05, 3.1, 1.05);
  for (let b = 0; b < 4; b++) {
    const ba = (Math.PI * 2 * b) / 4;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(2.05 + Math.cos(ba) * 0.2, 3.1 + Math.sin(ba) * 0.2, 2.3);
    group.add(barrel);
  }

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(3.8, 4.7, 36),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.68, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.12;

  group.add(shadow, torso, head, shades, stache, capCrown, capBand, capVisor, capStar, armL, armR, gunHousing, auraRing);
  return { group, auraRing, bodyMat };
}

export function createElRubioBossRig(shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.1 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8be96, roughness: 0.68 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.94, roughness: 0.15 });
  const blondeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.48 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(10.2, 10.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.7, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;

  [-0.7, 0.7].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 2.15, 12), bodyMat);
    leg.position.set(lx, 1.18, 0);
    leg.castShadow = true;
    const loafer = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.98), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.18, metalness: 0.25, envMapIntensity: 1.3 }));
    loafer.position.set(lx, 0.14, 0.18);
    group.add(leg, loafer);
  });

  const jacketProfile = [
    new THREE.Vector2(1.42, -1.5),
    new THREE.Vector2(1.36, -0.2),
    new THREE.Vector2(1.6, 0.9),
    new THREE.Vector2(1.48, 1.45),
    new THREE.Vector2(0.85, 1.52),
  ];
  const jacket = new THREE.Mesh(new THREE.LatheGeometry(jacketProfile, 16), bodyMat);
  jacket.position.y = 3.65;
  jacket.scale.set(1.12, 1, 0.78);
  jacket.castShadow = true;

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.2, 0.15), shirtMat);
  shirt.position.set(0, 3.85, 1.12);
  [-0.52, 0.52].forEach((lx) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 0.14), bodyMat);
    lapel.position.set(lx, 4.3, 1.15);
    lapel.rotation.z = lx < 0 ? 0.24 : -0.24;
    group.add(lapel);
  });

  const goldChain = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.11, 8, 20), goldMat);
  goldChain.rotation.x = Math.PI * 0.45;
  goldChain.position.set(0, 4.95, 0.5);

  const head = new THREE.Mesh(new THREE.SphereGeometry(1.04, 18, 16), skinMat);
  head.scale.set(0.96, 1.04, 0.98);
  head.position.y = 5.95;
  head.castShadow = true;

  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(1.12, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), blondeMat);
  hairTop.position.set(0, 6.22, -0.05);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.25, 0.58), blondeMat);
  hairBack.position.set(0, 6.02, -0.76);

  const aviators = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.36, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.85, roughness: 0.08, envMapIntensity: 1.35 }),
  );
  aviators.position.set(0, 6.08, 0.92);
  const frameBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.34), goldMat);
  frameBar.position.set(0, 6.26, 0.92);

  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.85, 6, 8), bodyMat);
  armL.position.set(-1.95, 3.7, 0);
  armL.rotation.z = 0.18;
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.85, 6, 8), bodyMat);
  armR.position.set(1.95, 3.85, 0.38);
  armR.rotation.x = -0.45;

  // Golden Perico Assault Pistol / SMG
  const goldenGun = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 1.35), goldMat);
  goldenGun.position.set(1.95, 3.15, 1.35);
  const goldenBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.85, 10), goldMat);
  goldenBarrel.rotation.x = Math.PI / 2;
  goldenBarrel.position.set(1.95, 3.22, 2.25);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(3.8, 4.7, 36),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.68, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.12;

  group.add(shadow, jacket, shirt, goldChain, head, hairTop, hairBack, aviators, frameBar, armL, armR, goldenGun, goldenBarrel, auraRing);
  return { group, auraRing, bodyMat };
}

export function createKaijuBossRig(shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.56, metalness: 0.34 });
  const underbellyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68, metalness: 0.2 });
  const spineMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.9 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 11.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.72, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.75, 4.5, 10), bodyMat);
  torso.scale.set(1.08, 1.0, 0.92);
  torso.position.y = 3.25;
  torso.castShadow = true;

  // Segmented armored chest plates
  for (let p = 0; p < 4; p++) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(2.4 - p * 0.18, 0.58, 0.45), underbellyMat);
    plate.position.set(0, 2.1 + p * 0.76, 1.95 - p * 0.12);
    group.add(plate);
  }

  // Reptilian Kaiju head + hinged jaw + fangs
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.28, 1), bodyMat);
  head.scale.set(0.95, 0.88, 1.38);
  head.position.set(0, 6.2, 0.65);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.75), underbellyMat);
  jaw.position.set(0, 5.45, 0.9);
  jaw.rotation.x = 0.12;

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.22), spineMat);
  eyeL.position.set(-0.54, 6.45, 1.72);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.54;

  // Glowing dorsal Kaiju spines along spine
  for (let i = 0; i < 5; i++) {
    const plate = new THREE.Mesh(new THREE.ConeGeometry(0.58 - i * 0.07, 1.85 - i * 0.2, 4), spineMat);
    plate.position.set(0, 5.35 - i * 0.88, -1.55 - i * 0.24);
    plate.rotation.x = -0.62;
    group.add(plate);
  }

  const tail = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.8, 8), bodyMat);
  tail.rotation.x = -Math.PI * 0.42;
  tail.position.set(0, 1.35, -3.05);

  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.96, 2.1, 8), bodyMat);
    leg.position.set(side * 1.35, 1.05, 0.15);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 2.2, 6, 8), bodyMat);
    arm.position.set(side * 2.55, 3.8, 0.45);
    arm.rotation.z = -side * 0.3;
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.8, 4), spineMat);
    claw.rotation.x = Math.PI * 0.78;
    claw.position.set(side * 2.95, 2.45, 0.85);
    group.add(leg, arm, claw);
  });

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 5.1, 36),
    new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.12;

  group.add(shadow, torso, head, jaw, eyeL, eyeR, tail, auraRing);
  return { group, auraRing, bodyMat };
}

export function createZeusBossRig(shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.18 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.94, roughness: 0.14 });
  const lightningMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(13.2, 13.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.72, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;

  // Flowing Olympian Robe (Lathe drapery) + Gold Breastplate Sash + Layered Pauldrons
  const robeProfile = [
    new THREE.Vector2(2.75, 0.0),
    new THREE.Vector2(2.15, 1.5),
    new THREE.Vector2(1.55, 3.0),
    new THREE.Vector2(1.75, 4.6),
    new THREE.Vector2(1.35, 5.4),
  ];
  const robe = new THREE.Mesh(new THREE.LatheGeometry(robeProfile, 18), bodyMat);
  robe.position.y = 0.08;
  robe.castShadow = true;

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.38, 2.4, 12), bodyMat);
  chest.scale.set(1.12, 1, 0.76);
  chest.position.y = 4.65;

  const sash = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.52, 1.95), goldMat);
  sash.position.set(0, 4.75, 0);
  sash.rotation.z = 0.35;

  [-1.95, 1.95].forEach((px) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.86, 12, 10), goldMat);
    pauldron.scale.set(1.15, 0.75, 1.0);
    pauldron.position.set(px, 5.5, 0);
    group.add(pauldron);
  });

  // Head + Flowing White Beard + Laurel Gold Crown + Glowing Lightning Eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 16), skinMat);
  head.scale.set(0.96, 1.05, 0.98);
  head.position.set(0, 6.85, 0.1);
  head.castShadow = true;

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.95, 10), bodyMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 5.55, 0.82);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(1.22, 14, 12), bodyMat);
  hair.position.set(0, 7.08, -0.18);

  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.15, 8, 22), goldMat);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.set(0, 7.72, 0.1);

  [-0.38, 0.38].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lightningMat);
    eye.position.set(ex, 6.95, 1.08);
    group.add(eye);
  });

  // Arms + Giant Crackling Zig-Zag Lightning Bolt Spear
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 2.2, 6, 8), skinMat);
  armL.position.set(-2.3, 4.3, 0.25);
  armL.rotation.z = 0.3;
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 2.2, 6, 8), skinMat);
  armR.position.set(2.3, 4.5, 0.45);
  armR.rotation.x = -0.5;

  const boltTop = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 4), lightningMat);
  boltTop.position.set(2.65, 5.3, 1.1);
  boltTop.rotation.z = -0.25;
  const boltMid = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.4), lightningMat);
  boltMid.position.set(2.48, 4.2, 1.1);
  boltMid.rotation.z = 0.35;
  const boltBot = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 4), lightningMat);
  boltBot.rotation.x = Math.PI;
  boltBot.position.set(2.35, 3.1, 1.1);
  boltBot.rotation.z = -0.25;

  // Orbiting Storm Halo behind Zeus
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 5.6, -1.0);
  const stormRing = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.22, 8, 32), lightningMat);
  haloGroup.add(stormRing);
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), goldMat);
    spark.position.set(Math.cos(a) * 3.85, Math.sin(a) * 3.85, 0);
    haloGroup.add(spark);
  }

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 5.8, 36),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.14;

  group.add(shadow, robe, chest, sash, head, beard, hair, crownRing, armL, armR, boltTop, boltMid, boltBot, haloGroup, auraRing);
  return { group, auraRing, haloGroup, bodyMat };
}

export function createPhaseBossRig(accentHex: number, shadowTex: THREE.Texture, kind?: BossVisualKind) {
  const group = new THREE.Group();
  const bodyColor =
    kind === 'glacial'
      ? 0x0e7490
      : kind === 'toxic_mutant'
        ? 0x365314
        : kind === 'lunar_sentinel'
          ? 0xe2e8f0
          : kind === 'exu_omega'
            ? 0x09090b
            : 0x18181b;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    emissive: accentHex,
    emissiveIntensity: 0.36,
    roughness: 0.32,
    metalness: 0.74,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.8,
    roughness: 0.18,
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(13.2, 13.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.72, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;

  // Armored beveled chassis torso + shoulder pauldrons
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 3.15, 5.1, 10), bodyMat);
  torso.scale.set(1.06, 1.0, 0.88);
  torso.position.y = 3.05;
  torso.castShadow = true;

  const chest = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 1), glowMat);
  chest.position.set(0, 3.85, 2.38);

  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.48, 1), bodyMat);
  head.position.set(0, 6.65, 0.2);

  const eyeBar = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.26, 0.32), glowMat);
  eyeBar.position.set(0, 6.72, 1.48);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.95, 6), glowMat);
  crown.position.set(0, 8.45, 0.2);

  [-1, 1].forEach((side) => {
    const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(1.12, 0), bodyMat);
    pauldron.position.set(side * 2.85, 5.35, 0.1);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 3.2, 6, 8), bodyMat);
    arm.position.set(side * 3.05, 3.7, 0.3);
    arm.rotation.z = -side * 0.24;
    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.15, 1.05), glowMat);
    gauntlet.position.set(side * 3.4, 2.05, 0.45);
    group.add(pauldron, arm, gauntlet);
  });

  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 5.0, -0.6);

  if (kind === 'leviathan') {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 6.8, 8), glowMat);
    staff.position.set(3.35, 4.4, 1.1);
    const prongC = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.55, 5), glowMat);
    prongC.position.set(3.35, 8.1, 1.1);
    const prongL = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.25, 5), glowMat);
    prongL.position.set(2.7, 7.85, 1.1);
    const prongR = prongL.clone();
    prongR.position.x = 4.0;
    group.add(staff, prongC, prongL, prongR);
  } else if (kind === 'sphinx' || kind === 'cyber_samurai' || kind === 'glacial' || kind === 'crystal_golem') {
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.48, 2.75, 6), glowMat);
      horn.position.set(side * 1.48, 8.15, 0.2);
      horn.rotation.z = -side * 0.55;
      group.add(horn);
    });
  } else if (kind === 'exu_omega') {
    const brimProfile = [
      new THREE.Vector2(1.5, 0),
      new THREE.Vector2(2.4, -0.06),
      new THREE.Vector2(2.95, 0.08),
    ];
    const brim = new THREE.Mesh(new THREE.LatheGeometry(brimProfile, 24), bodyMat);
    brim.position.set(0, 7.9, 0.2);
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.76, 0.35, 18), glowMat);
    hatBand.position.set(0, 8.15, 0.2);
    group.add(brim, hatBand);
  }

  if (
    kind === 'pulsar_avatar' ||
    kind === 'portal_guardian' ||
    kind === 'solar_titan' ||
    kind === 'asteroid_destroyer' ||
    kind === 'exu_omega'
  ) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.26, 10, 32), glowMat);
    haloGroup.add(ring);
    group.add(haloGroup);
  }

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 5.8, 36),
    new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.14;

  group.add(shadow, torso, chest, head, eyeBar, crown, auraRing);
  return { group, auraRing, haloGroup, bodyMat };
}



