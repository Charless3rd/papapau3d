import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BossVisualKind,
  HEAVY_FALLBACK_WEAPON_INDEX,
  SKIN_BY_ID,
  SKIN_CATALOG,
  WEAPONS,
  type SkinId,
} from './types';
import { buildWeapon3DModel, createWeaponMaterialKit } from './weaponModels';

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

  // Asymmetric overlapping foliage clusters
  const clusterCount = 6;
  for (let c = 0; c < clusterCount; c++) {
    const isCenter = c === 0;
    const ang = (Math.PI * 2 * c) / (clusterCount - 1) + rng() * 0.35;
    const cr = isCenter ? radius * 0.72 : radius * (0.46 + rng() * 0.18);
    const tuft = createSculptedRockGeometry(cr, 1, seed + c * 31, false);
    const dist = isCenter ? 0 : radius * (0.42 + rng() * 0.2);
    const ty = isCenter ? radius * 0.68 : radius * (0.42 + rng() * 0.22);
    tuft.scale(1.08, 0.86, 1.05);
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
  skinMat: THREE.MeshStandardMaterial;
  clothMat: THREE.MeshStandardMaterial;
  clawMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  mawMat: THREE.MeshStandardMaterial;
  suitMat: THREE.MeshStandardMaterial;
  shirtMat: THREE.MeshStandardMaterial;
  tieMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshStandardMaterial;
  hatBandMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  facialHairMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  loinclothMesh: THREE.Mesh;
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
  glassesGroup: THREE.Group;
  fedoraGroup: THREE.Group;
  blondeHairGroup: THREE.Group;
  capeGroup: THREE.Group;
  crowGroup: THREE.Group;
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
  neonVisorGroup: THREE.Group;
  monocleGroup: THREE.Group;
  wingsGroup: THREE.Group;
  jetpackGroup: THREE.Group;
  scarfGroup: THREE.Group;
  backSpikesGroup: THREE.Group;
  antennaGroup: THREE.Group;
  laurelGroup: THREE.Group;
  goateeMesh: THREE.Mesh;
  stripedOverlayGroup: THREE.Group;
  camoOverlayGroup: THREE.Group;
  lensMat: THREE.MeshStandardMaterial;
}

export interface PapaPauRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  jaw: THREE.Group;
  weaponMount: THREE.Group;
  weaponMeshes: THREE.Group[];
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
  for (let i = 0; i < rig.weaponMeshes.length; i++) {
    rig.weaponMeshes[i].visible = i === safeIdx;
  }
}

export interface RigTextureKit {
  skinBump?: THREE.Texture;
  fabricBump?: THREE.Texture;
  metalBump?: THREE.Texture;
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

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x8e9093,
    roughness: 0.72,
    metalness: 0.04,
    bumpMap: rigTextures?.skinBump ?? null,
    bumpScale: rigTextures?.skinBump ? 0.015 : 0,
  });
  const clothMat = new THREE.MeshStandardMaterial({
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
    emissiveIntensity: 1.9,
    roughness: 0.14,
    metalness: 0.1,
  });
  const mawMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0x450a0a,
    emissiveIntensity: 0.45,
    roughness: 0.32,
    metalness: 0.05,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.05,
  });
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: 0x09090b,
    roughness: 0.18,
    metalness: 0.22,
    clearcoat: 0.7,
    clearcoatRoughness: 0.15,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.15,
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

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const monsterFootMeshes: THREE.Mesh[] = [];
  const dressShoeMeshes: THREE.Mesh[] = [];

  // Pre-build sculpted monster foot & oxford dress shoe merged geometries
  const monsterFootGeo = (() => {
    const pad = new THREE.BoxGeometry(0.32, 0.14, 0.38);
    pad.translate(0, -1.38, 0.06);
    const heel = new THREE.SphereGeometry(0.14, 8, 6);
    heel.translate(0, -1.36, -0.1);
    const parts: THREE.BufferGeometry[] = [pad, heel];
    [-0.1, 0, 0.1].forEach((tx) => {
      const talon = new THREE.ConeGeometry(0.05, 0.24, 5);
      talon.rotateX(Math.PI * 0.48);
      talon.translate(tx, -1.39, 0.34);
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

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.52, 8, 12), skinMat);
    thigh.position.y = -0.34;
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8), skinMat);
    knee.position.set(0, -0.66, 0.02);
    leg.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.148, 0.62, 8, 12), skinMat);
    shin.position.y = -0.97;
    shin.castShadow = true;
    leg.add(shin);

    const foot = new THREE.Mesh(monsterFootGeo, clawMat);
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

  // Sculpted Athletic Lathe Torso (y = 1.44 .. 2.76) + Neck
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
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), skinMat);
  torso.position.y = 2.12;
  torso.scale.set(1.12, 1, 0.72);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.36, 12), skinMat);
  neck.position.set(0, 2.74, 0.04);
  neck.castShadow = true;
  bodyGroup.add(neck);

  // Tattered layered loincloth (hidden when wearing suits)
  const loincloth = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.66, 0.74, 9), clothMat);
  loincloth.position.y = 1.38;
  loincloth.scale.set(1.06, 1, 0.78);
  loincloth.castShadow = true;
  bodyGroup.add(loincloth);

  // Sculpted rib ridges on chest (grouped for skin toggling)
  const ribGroup = new THREE.Group();
  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.43 - r * 0.045, 0.036, 8, 16, Math.PI), clawMat);
    rib.position.set(0, 2.4 - r * 0.21, 0.24);
    rib.rotation.x = Math.PI * 0.14;
    ribGroup.add(rib);
  }
  bodyGroup.add(ribGroup);

  // Sculpted Anatomical Head + Ears + Hair Tufts + Modular Eyes & Mouths
  const head = new THREE.Group();
  head.position.set(0, 3.08, 0.08);
  bodyGroup.add(head);

  const craniumGeo = (() => {
    const g = new THREE.SphereGeometry(0.49, 18, 16);
    g.scale(0.92, 1.05, 0.94);
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      // Taper lower jaw & flatten face plane slightly for realistic head anatomy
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
  const cranium = new THREE.Mesh(craniumGeo, skinMat);
  cranium.castShadow = true;
  head.add(cranium);

  // Subtle brow ridge & sculpted ears
  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.14), skinMat);
  browRidge.position.set(0, 0.22, 0.37);
  head.add(browRidge);
  [-0.45, 0.45].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), skinMat);
    ear.scale.set(0.45, 1.25, 0.72);
    ear.position.set(ex, 0.04, -0.02);
    head.add(ear);
  });

  // Three wild top hair spikes
  const hairSpikesGroup = new THREE.Group();
  for (let h = -1; h <= 1; h++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.36, 7), clothMat);
    spike.position.set(h * 0.18, 0.62, 0);
    spike.rotation.z = -h * 0.26;
    hairSpikesGroup.add(spike);
  }
  head.add(hairSpikesGroup);

  // Monster eye sockets + glowing layered pupils
  const monsterEyesGroup = new THREE.Group();
  [-0.2, 0.2].forEach((ex) => {
    const socket = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.042, 8, 14), clothMat);
    socket.position.set(ex, 0.12, 0.37);
    monsterEyesGroup.add(socket);

    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), eyeMat);
    glow.position.set(ex, 0.12, 0.39);
    monsterEyesGroup.add(glow);

    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.13, 0.04), pupilMat);
    slit.position.set(ex, 0.12, 0.485);
    monsterEyesGroup.add(slit);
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

  // Monster Maw (upper maxilla + articulated jaw with curved fangs) - hidden on non-monster skins
  const monsterMawGroup = new THREE.Group();
  const upperLip = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.14, 12, 1, false, -Math.PI * 0.45, Math.PI * 0.9), mawMat);
  upperLip.rotation.x = Math.PI / 2;
  upperLip.position.set(0, -0.15, 0.26);
  monsterMawGroup.add(upperLip);

  const jaw = new THREE.Group();
  jaw.position.set(0, -0.25, 0.25);
  monsterMawGroup.add(jaw);

  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.28), mawMat);
  lowerJaw.position.set(0, -0.06, 0.08);
  jaw.add(lowerJaw);

  [-0.16, -0.08, 0, 0.08, 0.16].forEach((tx, idx) => {
    const isCanine = idx === 0 || idx === 4;
    const fang = new THREE.Mesh(
      new THREE.ConeGeometry(isCanine ? 0.048 : 0.032, isCanine ? 0.19 : 0.11, 6),
      toothMat,
    );
    fang.position.set(tx, isCanine ? 0.09 : 0.05, 0.18);
    jaw.add(fang);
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

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), skinMat);
    shoulder.position.y = -0.02;
    shoulder.castShadow = true;
    arm.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.6, 8, 12), skinMat);
    upper.position.y = -0.35;
    upper.castShadow = true;
    arm.add(upper);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skinMat);
    elbow.position.set(0, -0.68, 0.05);
    arm.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.6, 8, 12), skinMat);
    forearm.position.set(0, -0.92, 0.22);
    forearm.rotation.x = -0.45;
    forearm.castShadow = true;
    arm.add(forearm);

    const claws = new THREE.Group();
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.27, 6), clawMat);
      claw.position.set(c * 0.075, -1.32, 0.44);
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

  const weaponMeshes: THREE.Group[] = [];
  const weaponSpinGroups = new Map<number, THREE.Group>();

  WEAPONS.forEach((w, idx) => {
    const { group: wm, spinGroup } = buildWeapon3DModel(w, weaponMats);
    wm.visible = idx === 0;
    if (spinGroup) {
      weaponSpinGroups.set(idx, spinGroup);
    }
    weaponMeshes.push(wm);
    weaponMount.add(wm);
  });

  // --- Skin Modular Accessories ---
  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x0c0c0e,
    roughness: 0.62,
    metalness: 0.08,
    bumpMap: rigTextures?.fabricBump ?? null,
    bumpScale: rigTextures?.fabricBump ? 0.018 : 0,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
    bumpMap: rigTextures?.fabricBump ?? null,
    bumpScale: rigTextures?.fabricBump ? 0.01 : 0,
  });
  const tieMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.28,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0x0c0c0e,
    roughness: 0.6,
    metalness: 0.08,
    bumpMap: rigTextures?.fabricBump ?? null,
    bumpScale: rigTextures?.fabricBump ? 0.014 : 0,
  });
  const hatBandMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const goldTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    metalness: 0.94,
    roughness: 0.14,
    clearcoat: 0.85,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x09090b,
    metalness: 0.85,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const blondeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.52 });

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
    suitTie.visible = visible;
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

  // Sculpted Lathe Fedora Hat with pinched crown & curved brim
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
  hatBrim.position.set(0, 0.44, 0);
  hatBrim.rotation.z = -0.05;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.52, 0.46, 18), hatMat);
  hatCrown.position.set(0, 0.7, 0);
  hatCrown.rotation.z = -0.05;
  const hatPinch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.72), hatMat);
  hatPinch.position.set(0, 0.91, 0);
  hatPinch.rotation.z = -0.05;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.515, 0.535, 0.11, 18), hatBandMat);
  hatBand.position.set(0, 0.52, 0);
  hatBand.rotation.z = -0.05;
  fedoraGroup.add(hatBrim, hatCrown, hatPinch, hatBand);
  fedoraGroup.visible = false;
  head.add(fedoraGroup);

  // El Rubio Swept Blonde Hair + Layered Side Locks + Gold Chain
  const blondeHairGroup = new THREE.Group();
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), blondeMat);
  hairTop.scale.set(1.02, 0.75, 1.08);
  hairTop.position.set(0, 0.34, -0.02);
  const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.56, 12, 1, false, Math.PI * 0.6, Math.PI * 0.8), blondeMat);
  hairBack.position.set(0, 0.14, -0.06);
  const goldChain = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 8, 20), goldTrimMat);
  goldChain.rotation.x = Math.PI * 0.46;
  goldChain.position.set(0, -0.52, 0.1);
  blondeHairGroup.add(hairTop, hairBack, goldChain);
  blondeHairGroup.visible = false;
  head.add(blondeHairGroup);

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

  // Corvo #67 Sculpted Beak & Swept Feather Crest
  const crowGroup = new THREE.Group();
  const crowBeakUpper = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.64, 8), goldTrimMat);
  crowBeakUpper.rotation.x = Math.PI / 2;
  crowBeakUpper.scale.set(0.85, 1, 0.65);
  crowBeakUpper.position.set(0, -0.02, 0.68);
  const crowBeakLower = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 8), goldTrimMat);
  crowBeakLower.rotation.x = Math.PI * 0.56;
  crowBeakLower.position.set(0, -0.11, 0.58);
  for (let i = -1; i <= 1; i++) {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46 - Math.abs(i) * 0.08, 6), goldTrimMat);
    crest.position.set(i * 0.14, 0.62, -0.08);
    crest.rotation.x = -0.38;
    crest.rotation.z = -i * 0.18;
    crowGroup.add(crest);
  }
  crowGroup.add(crowBeakUpper, crowBeakLower);
  crowGroup.visible = false;
  head.add(crowGroup);

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.55,
  });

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
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.44, 0.18, 16), accentMat);
  crownBase.position.y = 0.5;
  crownGroup.add(crownBase);
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI * 2 * i) / 6;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 5), accentMat);
    spike.position.set(Math.cos(ang) * 0.41, 0.7, Math.sin(ang) * 0.41);
    crownGroup.add(spike);
  }
  crownGroup.visible = false;
  head.add(crownGroup);

  // Angelic / Cosmic Halo
  const haloGroup = new THREE.Group();
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 10, 26), accentMat);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = 0.88;
  haloGroup.add(haloRing);
  haloGroup.visible = false;
  head.add(haloGroup);

  // Military General Peaked Cap with curved visor & insignia
  const militaryCapGroup = new THREE.Group();
  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.48, 0.28, 18), hatMat);
  capCrown.position.set(0, 0.54, 0);
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.12, 18), hatBandMat);
  capBand.position.set(0, 0.44, 0);
  const capVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.05, 14, 1, false, -Math.PI * 0.42, Math.PI * 0.84), shoeMat);
  capVisor.position.set(0, 0.39, 0.24);
  capVisor.rotation.x = 0.22;
  const capStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldTrimMat);
  capStar.position.set(0, 0.56, 0.52);
  militaryCapGroup.add(capCrown, capBand, capVisor, capStar);
  militaryCapGroup.visible = false;
  head.add(militaryCapGroup);

  // Flowing Sculpted Olympian White Beard (Zeus / Poseidon / Odin)
  const beardGroup = new THREE.Group();
  const beardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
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
  panBrim.position.set(0, 0.45, 0);
  const panCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.52, 0.42, 18), panamaMat);
  panCrown.position.set(0, 0.67, 0);
  const panBand = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.53, 0.1, 18), hatBandMat);
  panBand.position.set(0, 0.52, 0);
  panamaGroup.add(panBrim, panCrown, panBand);
  panamaGroup.visible = false;
  head.add(panamaGroup);

  const topHatGroup = new THREE.Group();
  const thBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.055, 22), hatMat);
  thBrim.position.set(0, 0.47, 0);
  const thCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.78, 18), hatMat);
  thCrown.position.set(0, 0.86, 0);
  const thBand = new THREE.Mesh(new THREE.CylinderGeometry(0.455, 0.455, 0.12, 18), hatBandMat);
  thBand.position.set(0, 0.56, 0);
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
  shBrim.position.set(0, 0.48, 0);
  shBrim.rotation.z = 0.07;
  const shCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.5, 0.26, 18), strawMat);
  shCrown.position.set(0, 0.61, 0);
  shCrown.rotation.z = 0.07;
  const shBand = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.51, 0.09, 18), hatBandMat);
  shBand.position.set(0, 0.54, 0);
  shBand.rotation.z = 0.07;
  strawHatGroup.add(shBrim, shCrown, shBand);
  strawHatGroup.visible = false;
  head.add(strawHatGroup);

  const wizardHatGroup = new THREE.Group();
  const whBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.05, 22), hatMat);
  whBrim.position.set(0, 0.46, 0);
  const whBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, 0.58, 16), hatMat);
  whBase.position.set(0, 0.74, 0);
  const whTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 14), hatMat);
  whTip.position.set(0, 1.24, -0.14);
  whTip.rotation.x = -0.34;
  const whBand = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.49, 0.1, 16), accentMat);
  whBand.position.set(0, 0.53, 0);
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
  cbBrim.position.set(0, 0.45, 0.02);
  const cbCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.44, 16), hatMat);
  cbCrown.position.set(0, 0.68, 0);
  const cbBand = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.09, 16), hatBandMat);
  cbBand.position.set(0, 0.53, 0);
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
    new THREE.SphereGeometry(0.49, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hatMat,
  );
  cpDome.position.set(0, 0.28, 0);
  const cpVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.05, 14, 1, false, -Math.PI * 0.4, Math.PI * 0.8), hatBandMat);
  cpVisor.position.set(0, 0.34, 0.26);
  cpVisor.rotation.x = 0.16;
  capGroup.add(cpDome, cpVisor);
  capGroup.visible = false;
  head.add(capGroup);

  const beretGroup = new THREE.Group();
  const brDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.5, 0.18, 18), hatBandMat);
  brDisc.position.set(0.12, 0.5, 0);
  brDisc.rotation.z = -0.22;
  const brBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), goldTrimMat);
  brBadge.position.set(0.02, 0.52, 0.48);
  beretGroup.add(brDisc, brBadge);
  beretGroup.visible = false;
  head.add(beretGroup);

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
  laurelArc.position.set(0, 0.38, 0.04);
  laurelGroup.add(laurelArc);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.2 + (Math.PI * 1.4 * i) / 5;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), accentMat);
    leaf.position.set(Math.cos(a) * 0.5, 0.43, Math.sin(a) * 0.5 + 0.04);
    leaf.rotation.z = -a * 0.2;
    laurelGroup.add(leaf);
  }
  laurelGroup.visible = false;
  head.add(laurelGroup);

  // --- Back & Torso Accessories ---
  const wingsGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    for (let f = 0; f < 3; f++) {
      const feather = new THREE.Mesh(
        new THREE.BoxGeometry(1.18 - f * 0.22, 0.26, 0.06),
        f === 0 ? accentMat : hatMat,
      );
      feather.position.set(side * (0.78 - f * 0.12), 2.46 - f * 0.24, -0.44 - f * 0.02);
      feather.rotation.z = side * (0.38 - f * 0.14);
      feather.rotation.y = -side * 0.25;
      wingsGroup.add(feather);
    }
  });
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
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    jaw,
    weaponMount,
    weaponMeshes,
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
      mawMat,
      suitMat,
      shirtMat,
      tieMat,
      hatMat,
      hatBandMat,
      shoeMat,
      facialHairMat,
      accentMat,
      loinclothMesh: loincloth,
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
      glassesGroup,
      fedoraGroup,
      blondeHairGroup,
      capeGroup,
      crowGroup,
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
      neonVisorGroup,
      monocleGroup,
      wingsGroup,
      jetpackGroup,
      scarfGroup,
      backSpikesGroup,
      antennaGroup,
      laurelGroup,
      goateeMesh,
      stripedOverlayGroup,
      camoOverlayGroup,
      lensMat,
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

export function applySkinToPapaPauRig(rig: PapaPauRig, skinId: SkinId): void {
  const c = rig.skinControls;
  c.hairSpikesGroup.visible = false;
  c.ribGroup.visible = false;
  c.suitGroup.visible = false;
  c.glassesGroup.visible = false;
  c.fedoraGroup.visible = false;
  c.blondeHairGroup.visible = false;
  c.capeGroup.visible = false;
  c.crowGroup.visible = false;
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
  c.neonVisorGroup.visible = false;
  c.monocleGroup.visible = false;
  c.wingsGroup.visible = false;
  c.jetpackGroup.visible = false;
  c.scarfGroup.visible = false;
  c.backSpikesGroup.visible = false;
  c.antennaGroup.visible = false;
  c.laurelGroup.visible = false;
  c.goateeMesh.visible = false;
  c.stripedOverlayGroup.visible = false;
  c.camoOverlayGroup.visible = false;
  c.monsterEyesGroup.visible = false;
  c.humanEyesGroup.visible = false;
  c.skullEyesGroup.visible = false;
  c.monsterMawGroup.visible = false;
  c.humanFaceGroup.visible = false;
  c.mustacheMesh.visible = false;
  c.skullSmileGroup.visible = false;
  c.lensMat.color.setHex(0x09090b);

  const setMonsterLimbs = (isMonsterLimbs: boolean) => {
    c.clawGroups.forEach((g) => (g.visible = isMonsterLimbs));
    c.handGroups.forEach((g) => (g.visible = !isMonsterLimbs));
    c.monsterFootMeshes.forEach((m) => (m.visible = isMonsterLimbs));
    c.dressShoeMeshes.forEach((m) => (m.visible = !isMonsterLimbs));
    c.loinclothMesh.visible = isMonsterLimbs;
  };

  const setColors = (skinHex: number, eyeHex: number, eyeEmissiveHex: number) => {
    c.baseSkinHex = skinHex;
    c.baseEyeColorHex = eyeHex;
    c.baseEyeEmissiveHex = eyeEmissiveHex;
    c.skinMat.color.setHex(skinHex);
    c.eyeMat.color.setHex(eyeHex);
    c.eyeMat.emissive.setHex(eyeEmissiveHex);
  };

  const def = SKIN_BY_ID[skinId] ?? SKIN_CATALOG[0];
  const primary = cssToHex(def.primaryCss, 0x8e9093);
  const secondary = cssToHex(def.secondaryCss, 0x18181b);
  const accent = cssToHex(def.accentCss, 0xa3e635);
  const eye = cssToHex(def.eyeCss, 0xbef264);
  const shirt = cssToHex(def.shirtCss, 0xf8fafc);

  c.hatMat.color.setHex(secondary);
  c.hatBandMat.color.setHex(accent);
  c.accentMat.color.setHex(accent);
  c.accentMat.emissive.setHex(accent);
  c.accentMat.emissiveIntensity =
    def.archetype === 'cyber' || def.archetype === 'angel' || def.pattern === 'neon_trim' ? 1.15 : 0.45;

  switch (def.archetype) {
    case 'suit':
      setColors(primary, eye, 0x000000);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.shoeMat.color.setHex(0x09090b);
      c.suitGroup.visible = true;
      c.glassesGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      setMonsterLimbs(false);
      break;
    case 'fedora':
      setColors(primary, eye, eye);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.hatMat.color.setHex(secondary);
      c.hatBandMat.color.setHex(accent);
      c.shoeMat.color.setHex(secondary === 0xf8fafc ? 0xf8fafc : 0x09090b);
      c.facialHairMat.color.setHex(0x18181b);
      c.suitGroup.visible = true;
      c.fedoraGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      c.mustacheMesh.visible = true;
      if (skinId === 'exu_omega' || skinId === 'exu_ouro' || skinId === 'exu_tranca') {
        c.capeGroup.visible = true;
      }
      setMonsterLimbs(false);
      break;
    case 'cape_skull':
      setColors(primary, eye, eye);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.hatMat.color.setHex(0x09090b);
      c.hatBandMat.color.setHex(accent);
      c.shoeMat.color.setHex(0x09090b);
      c.suitGroup.visible = true;
      c.fedoraGroup.visible = true;
      c.capeGroup.visible = true;
      c.skullEyesGroup.visible = true;
      c.skullSmileGroup.visible = true;
      setMonsterLimbs(false);
      break;
    case 'blonde_boss':
      setColors(primary, 0x1e293b, 0x000000);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.shoeMat.color.setHex(0x78350f);
      c.facialHairMat.color.setHex(0xd97706);
      c.suitGroup.visible = true;
      c.glassesGroup.visible = true;
      c.blondeHairGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      c.mustacheMesh.visible = true;
      if (skinId === 'thor_trovao') c.capeGroup.visible = true;
      setMonsterLimbs(false);
      break;
    case 'crow':
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(accent);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(accent);
      c.tieMat.color.setHex(eye);
      c.shoeMat.color.setHex(0x3b0764);
      c.suitGroup.visible = true;
      c.crowGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      setMonsterLimbs(false);
      break;
    case 'general':
      setColors(primary, eye, 0x000000);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.hatMat.color.setHex(secondary);
      c.hatBandMat.color.setHex(accent);
      c.shoeMat.color.setHex(0x09090b);
      c.facialHairMat.color.setHex(0x27272a);
      c.suitGroup.visible = true;
      c.militaryCapGroup.visible = true;
      c.glassesGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      c.mustacheMesh.visible = true;
      setMonsterLimbs(false);
      break;
    case 'zeus':
      setColors(primary, eye, accent);
      c.suitMat.color.setHex(secondary);
      c.shirtMat.color.setHex(shirt);
      c.tieMat.color.setHex(accent);
      c.hatMat.color.setHex(secondary);
      c.shoeMat.color.setHex(accent);
      c.suitGroup.visible = true;
      c.crownGroup.visible = true;
      c.beardGroup.visible = true;
      c.capeGroup.visible = true;
      c.haloGroup.visible = true;
      c.humanEyesGroup.visible = true;
      c.humanFaceGroup.visible = true;
      setMonsterLimbs(false);
      break;
    case 'king':
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(accent);
      c.mawMat.color.setHex(secondary);
      c.ribGroup.visible = true;
      c.crownGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      setMonsterLimbs(true);
      break;
    case 'angel':
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(accent);
      c.mawMat.color.setHex(secondary);
      c.hatMat.color.setHex(secondary);
      c.ribGroup.visible = true;
      c.haloGroup.visible = true;
      c.capeGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      setMonsterLimbs(true);
      break;
    case 'horned':
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(accent);
      c.mawMat.color.setHex(secondary);
      c.ribGroup.visible = true;
      c.hornsGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      setMonsterLimbs(true);
      break;
    case 'cyber':
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(accent);
      c.mawMat.color.setHex(secondary);
      c.hairSpikesGroup.visible = true;
      c.ribGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      setMonsterLimbs(true);
      break;
    case 'monster':
    default:
      setColors(primary, eye, accent);
      c.clothMat.color.setHex(secondary);
      c.clawMat.color.setHex(skinId === 'papa_pau' || skinId === 'papa_crimson' ? 0x18181b : secondary);
      c.mawMat.color.setHex(skinId === 'papa_pau' ? 0x991b1b : secondary);
      c.hairSpikesGroup.visible = true;
      c.ribGroup.visible = true;
      c.monsterEyesGroup.visible = true;
      c.monsterMawGroup.visible = true;
      setMonsterLimbs(true);
      break;
  }

  // Granular visual trait overrides so every one of the 200 skins is unmistakably unique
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
    }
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
    }
  }

  if (def.facialHair !== undefined) {
    c.mustacheMesh.visible = false;
    c.goateeMesh.visible = false;
    c.beardGroup.visible = false;
    switch (def.facialHair) {
      case 'mustache':
        c.mustacheMesh.visible = true;
        break;
      case 'goatee':
        c.goateeMesh.visible = true;
        break;
      case 'full_beard':
        c.beardGroup.visible = true;
        break;
    }
  }

  if (def.pattern === 'striped') {
    c.stripedOverlayGroup.visible = true;
  } else if (def.pattern === 'camo') {
    c.camoOverlayGroup.visible = true;
  }
}

export function createSpongeRig(spongeTex: THREE.Texture, shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 1.85),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.48 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const spongeMat = new THREE.MeshStandardMaterial({
    map: spongeTex,
    bumpMap: spongeTex,
    bumpScale: 0.035,
    roughness: 0.84,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.25 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: 0x09090b,
    roughness: 0.18,
    metalness: 0.2,
    clearcoat: 0.75,
    clearcoatRoughness: 0.15,
  });
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.16,
    clearcoat: 0.8,
  });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.18 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.3 });

  // Chamfered sponge torso with rounded edges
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

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.055,
    bevelSegments: 3,
  });
  bodyGeo.center();
  const body = new THREE.Mesh(bodyGeo, spongeMat);
  body.position.y = 1.28;
  body.castShadow = true;
  group.add(body);

  // Shirt + collar flaps + trouser waistband + belt loops
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.2, 0.56), shirtMat);
  shirt.position.y = 0.7;
  shirt.castShadow = true;
  group.add(shirt);

  [-0.14, 0.14].forEach((cx) => {
    const collarFlap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 3), shirtMat);
    collarFlap.rotation.x = Math.PI;
    collarFlap.rotation.y = cx < 0 ? 0.2 : -0.2;
    collarFlap.position.set(cx, 0.72, 0.29);
    group.add(collarFlap);
  });

  const pants = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.57), pantsMat);
  pants.position.y = 0.44;
  pants.castShadow = true;
  group.add(pants);

  [-0.36, -0.14, 0.14, 0.36].forEach((bx) => {
    const beltSeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.59), beltMat);
    beltSeg.position.set(bx, 0.56, 0);
    group.add(beltSeg);
  });

  // Windsor knot & tie blade
  const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.08), tieMat);
  tieKnot.position.set(0, 0.72, 0.3);
  const tieBlade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), tieMat);
  tieBlade.rotation.x = Math.PI;
  tieBlade.scale.set(1.0, 1.0, 0.35);
  tieBlade.position.set(0, 0.51, 0.3);
  group.add(tieKnot, tieBlade);

  // Legs with striped socks, rounded dress shoes, and rolled sleeves + arms
  [-0.24, 0.24].forEach((x) => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.14, 8), pantsMat);
    thigh.position.set(x, 0.26, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.052, 0.24, 8), spongeMat);
    leg.position.set(x, 0.16, 0);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.11, 8), shirtMat);
    sock.position.set(x, 0.1, 0);
    const sockBand = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.025, 8), tieMat);
    sockBand.position.set(x, 0.13, 0);

    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.1, 0.26), shoeMat);
    shoeSole.position.set(x, 0.05, 0.03);
    const shoeToe = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), shoeMat);
    shoeToe.scale.set(1.0, 0.65, 1.25);
    shoeToe.position.set(x, 0.06, 0.14);
    group.add(thigh, leg, sock, sockBand, shoeSole, shoeToe);

    // Rolled sleeve + arm + hand
    const side = x < 0 ? -1 : 1;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.16, 8), shirtMat);
    sleeve.position.set(side * 0.63, 1.0, 0);
    sleeve.rotation.z = -side * 0.25;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.34, 4, 8), spongeMat);
    arm.position.set(side * 0.72, 0.78, 0.05);
    arm.rotation.z = -side * 0.22;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), spongeMat);
    hand.position.set(side * 0.78, 0.56, 0.08);
    group.add(sleeve, arm, hand);

    // Layered expressive eye + lashes + cheeks
    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), scleraMat);
    eyeWhite.scale.set(0.95, 1.05, 0.65);
    eyeWhite.position.set(x * 0.85, 1.42, 0.27);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), irisMat);
    iris.scale.set(1, 1, 0.55);
    iris.position.set(x * 0.85, 1.42, 0.36);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), blackMat);
    pupil.position.set(x * 0.85, 1.42, 0.4);
    group.add(eyeWhite, iris, pupil);

    for (let l = -1; l <= 1; l++) {
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.09, 0.03), blackMat);
      lash.position.set(x * 0.85 + l * 0.075, 1.63, 0.32);
      lash.rotation.z = -l * 0.25;
      group.add(lash);
    }
  });

  // Sculpted nose + smiling cheeks + buck teeth
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 4, 8), spongeMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.25, 0.37);
  group.add(nose);

  const smileArch = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 6, 14, Math.PI * 0.78), blackMat);
  smileArch.rotation.z = Math.PI * 1.11;
  smileArch.position.set(0, 1.16, 0.29);
  group.add(smileArch);

  [-0.08, 0.08].forEach((tx) => {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.05), scleraMat);
    tooth.position.set(tx, 1.01, 0.3);
    group.add(tooth);
  });

  return group;
}

export function createForestWolfRig(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 2.3),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const furMat = new THREE.MeshStandardMaterial({ color: 0x2d2d34, roughness: 0.88, metalness: 0.04 });
  const ruffMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.9 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.85 });
  const noseMat = new THREE.MeshPhysicalMaterial({ color: 0x09090b, roughness: 0.18, clearcoat: 0.8 });
  const fangMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  // Muscular thorax + tapered waist + haunches
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.56, 6, 12), furMat);
  chest.rotation.x = Math.PI / 2;
  chest.scale.set(0.95, 1.0, 1.08);
  chest.position.set(0, 0.84, 0.25);
  chest.castShadow = true;
  group.add(chest);

  const waist = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.56, 6, 10), furMat);
  waist.rotation.x = Math.PI / 2;
  waist.position.set(0, 0.78, -0.35);
  waist.castShadow = true;
  group.add(waist);

  // Shaggy neck ruff / mane
  const ruff = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.58, 9), ruffMat);
  ruff.rotation.x = Math.PI * 0.42;
  ruff.position.set(0, 0.98, 0.56);
  group.add(ruff);

  // Sculpted wolf skull, brow ridge, tapered muzzle, wet nose & fangs
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 1), furMat);
  head.scale.set(0.95, 0.88, 1.15);
  head.position.set(0, 1.12, 0.84);
  head.castShadow = true;
  group.add(head);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.21, 0.44, 8), darkMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 1.04, 1.24);
  group.add(snout);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.36), darkMat);
  jaw.position.set(0, 0.93, 1.18);
  jaw.rotation.x = 0.08;
  group.add(jaw);

  const wetNose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), noseMat);
  wetNose.position.set(0, 1.06, 1.46);
  group.add(wetNose);

  [-0.07, 0.07].forEach((fx) => {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 5), fangMat);
    fang.rotation.x = Math.PI;
    fang.position.set(fx, 0.98, 1.34);
    group.add(fang);
  });

  [-0.17, 0.17].forEach((ex) => {
    const side = ex < 0 ? -1 : 1;
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), darkMat);
    ear.position.set(ex, 1.44, 0.72);
    ear.rotation.z = -side * 0.18;
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 4), ruffMat);
    earInner.position.set(ex, 1.42, 0.76);
    earInner.rotation.z = ear.rotation.z;

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), eyeMat);
    eye.position.set(ex * 0.92, 1.19, 1.12);
    group.add(ear, earInner, eye);
  });

  // Bushy layered tail
  const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.78, 7), furMat);
  tailBase.rotation.x = -Math.PI * 0.62;
  tailBase.position.set(0, 0.88, -0.96);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), ruffMat);
  tailTip.position.set(0, 0.72, -1.28);
  group.add(tailBase, tailTip);

  // Articulated muscular limbs + paws
  [
    [-0.24, 0.42, true],
    [0.24, 0.42, true],
    [-0.23, -0.48, false],
    [0.23, -0.48, false],
  ].forEach(([lx, lz, isFront]) => {
    const x = lx as number;
    const z = lz as number;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(isFront ? 0.15 : 0.17, 8, 8), furMat);
    shoulder.position.set(x, 0.68, z);
    const upperLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.38, 7), furMat);
    upperLeg.position.set(x, 0.48, z - (isFront ? 0.03 : 0.05));
    upperLeg.rotation.x = isFront ? 0.12 : -0.18;
    const lowerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.34, 7), darkMat);
    lowerLeg.position.set(x, 0.2, z + (isFront ? 0.02 : -0.02));
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), darkMat);
    paw.scale.set(1.0, 0.6, 1.35);
    paw.position.set(x, 0.055, z + 0.06);
    group.add(shoulder, upperLeg, lowerLeg, paw);
  });

  return group;
}

export function createMushroomImpRig(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.48 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  const gillMat = new THREE.MeshStandardMaterial({ color: 0xc4b5fd, roughness: 0.62 });
  const capMat = new THREE.MeshPhysicalMaterial({
    color: 0xa855f7,
    emissive: 0x6b21a8,
    emissiveIntensity: 0.65,
    roughness: 0.34,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });
  const spotMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // Bulbous Lathe stem profile
  const stemProfile = [
    new THREE.Vector2(0.0, 0.04),
    new THREE.Vector2(0.38, 0.08),
    new THREE.Vector2(0.45, 0.28),
    new THREE.Vector2(0.36, 0.62),
    new THREE.Vector2(0.28, 0.92),
    new THREE.Vector2(0.42, 0.98),
  ];
  const stem = new THREE.Mesh(new THREE.LatheGeometry(stemProfile, 14), stemMat);
  stem.castShadow = true;
  group.add(stem);

  // Under-cap gill ring
  const gills = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.28, 0.14, 16), gillMat);
  gills.position.y = 0.94;
  group.add(gills);

  // Sculpted organic domed mushroom cap with slight asymmetry
  const capGeo = new THREE.SphereGeometry(0.78, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const capPos = capGeo.getAttribute('position');
  for (let i = 0; i < capPos.count; i++) {
    const x = capPos.getX(i);
    const y = capPos.getY(i);
    const z = capPos.getZ(i);
    const wave = 1 + Math.sin(Math.atan2(z, x) * 5) * 0.06;
    capPos.setXYZ(i, x * wave, y * 0.92, z * wave);
  }
  capGeo.computeVertexNormals();
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = 0.9;
  cap.castShadow = true;
  group.add(cap);

  // Glowing spore spots + stubby root limbs
  [
    [0.34, 1.38, 0.34, 0.13],
    [-0.38, 1.32, 0.26, 0.12],
    [0.05, 1.56, -0.26, 0.11],
    [-0.2, 1.24, -0.48, 0.09],
    [0.48, 1.18, -0.2, 0.09],
  ].forEach(([sx, sy, sz, sr]) => {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(sr, 10, 8), spotMat);
    spot.scale.set(1.15, 0.55, 1.15);
    spot.position.set(sx, sy, sz);
    group.add(spot);
  });

  [-0.22, 0.22].forEach((fx) => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), stemMat);
    foot.scale.set(0.9, 0.65, 1.35);
    foot.position.set(fx, 0.07, 0.14);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.26, 4, 8), stemMat);
    arm.position.set(fx * 1.9, 0.54, 0.1);
    arm.rotation.z = fx < 0 ? 0.45 : -0.45;
    group.add(foot, arm);
  });

  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), spotMat);
    eye.position.set(ex, 0.64, 0.35);
    group.add(eye);
  });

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

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(type === 'heavy_gunner' ? 2.45 : 1.95, type === 'heavy_gunner' ? 2.45 : 1.95),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.48 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const colorMap: Record<HunterType, number> = {
    police: 0x1d4ed8,
    executive: 0x111113,
    ranger_dog: 0x451a03,
    lumberjack: 0xb91c1c,
    soldier: 0x14532d,
    heavy_gunner: 0x7f1d1d,
    sniper: 0x064e3b,
    grenadier: 0xc2410c,
    drone: 0x1e293b,
    riot_shield: 0x0f172a,
  };
  const baseColorHex = colorMap[type];
  const bodyMat = new THREE.MeshStandardMaterial({ color: baseColorHex, roughness: 0.62, metalness: 0.18 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.34, metalness: 0.58 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.26, metalness: 0.85 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.25 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.45, metalness: 0.18 });

  // Specialized Drone Enemy (ducted tactical quad-rotor with gimbal optic & telemetry mast)
  if (type === 'drone') {
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.42, 12), bodyMat);
    hull.scale.set(1.15, 0.9, 1.35);
    hull.position.y = 3.12;
    hull.castShadow = true;
    group.add(hull);

    const topPlate = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), steelMat);
    topPlate.scale.set(1.1, 0.55, 1.25);
    topPlate.position.y = 3.3;
    group.add(topPlate);

    const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), darkMat);
    gimbal.position.set(0, 2.88, 0.55);
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.2 }),
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 2.88, 0.74);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.55, 6), steelMat);
    antenna.position.set(-0.22, 3.62, -0.35);
    group.add(gimbal, lens, antenna);

    const rotorGroup = new THREE.Group();
    rotorGroup.position.y = 3.28;
    [
      [-0.86, -0.86],
      [0.86, -0.86],
      [-0.86, 0.86],
      [0.86, 0.86],
    ].forEach(([rx, rz]) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 1.28), steelMat);
      arm.position.set(rx * 0.5, -0.14, rz * 0.5);
      arm.rotation.y = Math.atan2(rx, rz);
      const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.045, 6, 16), darkMat);
      shroud.rotation.x = Math.PI / 2;
      shroud.position.set(rx, 3.24, rz);
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 8), steelMat);
      motor.position.set(rx, 3.2, rz);
      group.add(arm, shroud, motor);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.03, 0.11), darkMat);
      blade.position.set(rx, 0, rz);
      const bladeCross = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.76), darkMat);
      bladeCross.position.set(rx, 0, rz);
      rotorGroup.add(blade, bladeCross);
    });
    group.add(rotorGroup);
    return { group, bodyMat, baseColorHex, rotorGroup };
  }

  // Specialized Armored K-9 Guard Dog
  if (type === 'ranger_dog') {
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.65, 6, 10), bodyMat);
    chest.rotation.x = Math.PI / 2;
    chest.position.set(0, 0.84, 0.15);
    chest.castShadow = true;
    const armorBack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.34, 1.05), vestMat);
    armorBack.position.set(0, 1.02, 0.02);
    group.add(chest, armorBack);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.075, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4 }),
    );
    collar.position.set(0, 0.96, 0.62);
    group.add(collar);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), bodyMat);
    head.scale.set(0.92, 0.88, 1.15);
    head.position.set(0, 1.14, 0.88);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.38), steelMat);
    snout.position.set(0, 1.04, 1.24);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.12, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.8 }),
    );
    visor.position.set(0, 1.2, 1.16);
    group.add(head, snout, visor);

    [-0.16, 0.16].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 5), darkMat);
      ear.position.set(ex, 1.45, 0.8);
      group.add(ear);
    });

    [
      [-0.24, 0.5],
      [0.24, 0.5],
      [-0.24, -0.48],
      [0.24, -0.48],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.58, 7), darkMat);
      leg.position.set(lx, 0.31, lz);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), steelMat);
      paw.scale.set(1, 0.6, 1.3);
      paw.position.set(lx, 0.06, lz + 0.05);
      group.add(leg, paw);
    });
    return { group, bodyMat, baseColorHex };
  }

  // Sculpted Bipedal Hunter Base (boots, articulated legs, tapered torso, tactical vest, shoulders, arms, jawed head)
  const isHeavy = type === 'heavy_gunner' || type === 'lumberjack';
  const torsoW = isHeavy ? 1.02 : 0.86;
  [-0.22, 0.22].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.82, 9), darkMat);
    leg.position.set(lx, 0.45, 0);
    leg.castShadow = true;
    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.12), vestMat);
    kneePad.position.set(lx, 0.46, 0.12);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.34), leatherMat);
    boot.position.set(lx, 0.09, 0.05);
    group.add(leg, kneePad, boot);
  });

  const belt = new THREE.Mesh(new THREE.BoxGeometry(torsoW + 0.06, 0.14, 0.58), leatherMat);
  belt.position.y = 0.88;
  group.add(belt);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(torsoW * 0.54, torsoW * 0.46, 1.06, 10), bodyMat);
  torso.scale.set(1.0, 1.0, 0.64);
  torso.position.y = 1.4;
  torso.castShadow = true;
  group.add(torso);

  // Tactical ballistic vest / suspenders for combat classes
  if (type !== 'executive' && type !== 'lumberjack') {
    const vest = new THREE.Mesh(new THREE.BoxGeometry(torsoW * 0.94, 0.72, 0.58), vestMat);
    vest.position.y = 1.46;
    group.add(vest);
  }

  // Arms + hands
  const armOffsetX = torsoW * 0.56 + 0.1;
  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), bodyMat);
    shoulder.position.set(side * armOffsetX, 1.78, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.56, 5, 8), bodyMat);
    arm.position.set(side * (armOffsetX + 0.04), 1.42, side > 0 ? 0.18 : 0.04);
    arm.rotation.x = side > 0 ? -0.45 : -0.1;
    arm.rotation.z = -side * 0.12;
    arm.castShadow = true;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), darkMat);
    glove.position.set(side * (armOffsetX + 0.06), 1.12, side > 0 ? 0.36 : 0.08);
    group.add(shoulder, arm, glove);
  });

  // Neck & sculpted head with eyes
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.18, 8), skinMat);
  neck.position.y = 1.96;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12), skinMat);
  head.scale.set(0.94, 1.06, 0.98);
  head.position.y = 2.2;
  head.castShadow = true;
  group.add(neck, head);

  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2 }),
    );
    eye.position.set(ex, 2.22, 0.29);
    group.add(eye);
  });

  // Class-specific Headgear & Detailed Weaponry
  if (type === 'sniper') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.49, 0.86, 10), bodyMat);
    hood.position.set(0, 2.38, -0.04);
    const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.24, 10), bodyMat);
    scarf.position.y = 2.08;
    const rifleBody = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 1.35), darkMat);
    rifleBody.position.set(0.48, 1.46, 0.68);
    const rifleBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.05, 8), steelMat);
    rifleBarrel.rotation.x = Math.PI / 2;
    rifleBarrel.position.set(0.48, 1.49, 1.55);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.48, 8), darkMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0.48, 1.63, 0.72);
    const scopeLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.04, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 }),
    );
    scopeLens.rotation.x = Math.PI / 2;
    scopeLens.position.set(0.48, 1.63, 0.97);
    group.add(hood, scarf, rifleBody, rifleBarrel, scope, scopeLens);
  } else if (type === 'grenadier') {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.4 }),
    );
    helmet.position.y = 2.25;
    const goggles = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.14, 0.16),
      new THREE.MeshPhysicalMaterial({ color: 0xf97316, roughness: 0.15, clearcoat: 0.9 }),
    );
    goggles.position.set(0, 2.26, 0.32);
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.84, 0.38),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }),
    );
    pack.position.set(0, 1.44, -0.45);
    const launcher = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.52, 10), steelMat);
    launcher.rotation.x = Math.PI / 2;
    launcher.position.set(0.5, 1.48, 0.45);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.95, 8), darkMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0.5, 1.54, 0.85);
    group.add(helmet, goggles, pack, launcher, tube);
  } else if (type === 'riot_shield') {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 12, 10),
      new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.5, clearcoat: 0.6 }),
    );
    helm.position.y = 2.25;
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 1.78, 12, 1, true, -0.55, 1.1),
      new THREE.MeshPhysicalMaterial({
        color: 0x1e293b,
        roughness: 0.25,
        metalness: 0.72,
        side: THREE.DoubleSide,
        clearcoat: 0.5,
      }),
    );
    shield.position.set(-0.18, 1.25, -0.35);
    const visorBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.22, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.5 }),
    );
    visorBar.position.set(-0.18, 1.74, 0.72);
    const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.92, 8), darkMat);
    baton.rotation.x = Math.PI * 0.42;
    baton.position.set(0.58, 1.4, 0.52);
    group.add(helm, shield, visorBar, baton);
  } else if (type === 'lumberjack') {
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.9 }),
    );
    beanie.position.y = 2.27;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.36, 7), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }));
    beard.rotation.x = Math.PI;
    beard.position.set(0, 1.98, 0.24);
    const sawMotor = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.34, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 }),
    );
    sawMotor.position.set(0.58, 1.36, 0.38);
    const sawHandle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 6, 12, Math.PI), darkMat);
    sawHandle.position.set(0.58, 1.52, 0.36);
    const sawBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 1.05), steelMat);
    sawBlade.position.set(0.58, 1.36, 1.08);
    group.add(beanie, beard, sawMotor, sawHandle, sawBlade);
  } else if (type === 'heavy_gunner') {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ color: 0x450a0a, roughness: 0.35, metalness: 0.45 }),
    );
    helm.position.y = 2.25;
    [-0.68, 0.68].forEach((px) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), vestMat);
      pauldron.position.set(px, 1.84, 0);
      group.add(pauldron);
    });
    const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.34), vestMat);
    ammoBox.position.set(0, 1.44, -0.44);
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.55, 10), darkMat);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(0.58, 1.38, 0.4);
    for (let b = 0; b < 4; b++) {
      const ba = (Math.PI * 2 * b) / 4;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.15, 6), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0.58 + Math.cos(ba) * 0.09, 1.38 + Math.sin(ba) * 0.09, 1.02);
      group.add(barrel);
    }
    group.add(helm, ammoBox, housing);
    group.scale.setScalar(1.24);
  } else {
    const hatColor = type === 'police' ? 0x1e3a8a : type === 'soldier' ? 0x052e16 : 0x09090b;
    const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.46, metalness: 0.22 });
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.37, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hatMat);
    hat.position.y = 2.25;
    if (type === 'police') {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.28), darkMat);
      visor.position.set(0, 2.24, 0.32);
      visor.rotation.x = 0.18;
      group.add(visor);
    } else if (type === 'executive') {
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.12), darkMat);
      shades.position.set(0, 2.22, 0.3);
      group.add(shades);
    }
    const weaponBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.72), darkMat);
    weaponBody.position.set(0.48, 1.44, 0.45);
    const weaponBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.5, 8), steelMat);
    weaponBarrel.rotation.x = Math.PI / 2;
    weaponBarrel.position.set(0.48, 1.46, 0.96);
    group.add(hat, weaponBody, weaponBarrel);
  }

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
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: 0x050505,
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 0.9,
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
    new THREE.MeshPhysicalMaterial({ color: 0x09090b, roughness: 0.16, metalness: 0.65, clearcoat: 0.8 }),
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

export function createPineTreeGroup(variant = 0, textures?: NaturePropTextures): THREE.Group {
  const tree = new THREE.Group();
  const rng = makeSeededRandom(variant * 73 + 19);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: textures?.bark ? 0xd6c3b4 : 0x261a14,
    map: textures?.bark ?? null,
    normalMap: textures?.barkNormal ?? null,
    normalScale: textures?.barkNormal ? new THREE.Vector2(0.9, 0.9) : undefined,
    bumpMap: !textures?.barkNormal ? textures?.bump ?? null : null,
    bumpScale: !textures?.barkNormal && textures?.bump ? 0.14 : 0,
    roughness: 0.92,
  });
  const leafDark = new THREE.MeshStandardMaterial({
    color: textures?.foliage ? (variant % 2 === 0 ? 0x99d9b4 : 0xa7e3bf) : variant % 2 === 0 ? 0x0d2117 : 0x10281d,
    map: textures?.foliage ?? null,
    bumpMap: textures?.bump ?? null,
    bumpScale: textures?.bump ? 0.08 : 0,
    roughness: 0.86,
  });
  const leafMid = new THREE.MeshStandardMaterial({
    color: textures?.foliage ? (variant % 2 === 0 ? 0xbef2d2 : 0xc7f7d9) : variant % 2 === 0 ? 0x143223 : 0x183c2a,
    map: textures?.foliage ?? null,
    bumpMap: textures?.bump ?? null,
    bumpScale: textures?.bump ? 0.08 : 0,
    roughness: 0.81,
  });
  const leafTop = new THREE.MeshStandardMaterial({
    color: textures?.foliage ? (variant % 2 === 0 ? 0xdcfce7 : 0xe4ffed) : variant % 2 === 0 ? 0x1d4732 : 0x22523a,
    map: textures?.foliage ?? null,
    roughness: 0.76,
  });

  // Tapered organic bark trunk + flared buttress roots + lower dead branch stubs
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.88, 12.2, 9), trunkMat);
  trunk.position.y = 6.1;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  for (let r = 0; r < 4; r++) {
    const a = (Math.PI * 2 * r) / 4 + rng() * 0.45;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.44, 1.85, 6), trunkMat);
    root.position.set(Math.cos(a) * 0.72, 0.62, Math.sin(a) * 0.72);
    root.rotation.order = 'YXZ';
    root.rotation.y = a;
    root.rotation.z = 0.56;
    root.castShadow = true;
    tree.add(root);
  }

  for (let b = 0; b < 3; b++) {
    const a = (Math.PI * 2 * b) / 3 + rng() * 0.8;
    const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.35, 5), trunkMat);
    stub.position.set(Math.cos(a) * 0.85, 2.4 + b * 0.85, Math.sin(a) * 0.85);
    stub.rotation.order = 'YXZ';
    stub.rotation.y = a;
    stub.rotation.z = -1.08;
    tree.add(stub);
  }

  // 5 layered asymmetric pine bough tiers with drooping branch lobes
  const tiers = [
    { y: 5.8, r: 4.1, h: 4.8, lobes: 6, mat: leafDark },
    { y: 8.2, r: 3.4, h: 4.4, lobes: 6, mat: leafMid },
    { y: 10.6, r: 2.65, h: 4.0, lobes: 5, mat: leafMid },
    { y: 12.8, r: 1.9, h: 3.5, lobes: 4, mat: leafTop },
    { y: 14.8, r: 1.1, h: 2.9, lobes: 0, mat: leafTop },
  ];

  tiers.forEach((tier, ti) => {
    const core = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 9), tier.mat);
    core.position.y = tier.y;
    core.rotation.y = rng() * Math.PI;
    core.castShadow = true;
    tree.add(core);

    for (let l = 0; l < tier.lobes; l++) {
      const a = (Math.PI * 2 * l) / tier.lobes + ti * 0.52 + rng() * 0.25;
      const bough = new THREE.Mesh(new THREE.ConeGeometry(tier.r * 0.48, tier.h * 0.72, 6), tier.mat);
      bough.position.set(Math.cos(a) * tier.r * 0.42, tier.y - tier.h * 0.16, Math.sin(a) * tier.r * 0.42);
      bough.rotation.order = 'YXZ';
      bough.rotation.y = a;
      bough.rotation.z = -0.34;
      bough.castShadow = true;
      tree.add(bough);
    }
  });

  return tree;
}

export function createForestFallenLogGroup(textures?: NaturePropTextures): THREE.Group {
  const group = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({
    color: textures?.bark ? 0xd6c3b4 : 0x2d1f16,
    map: textures?.bark ?? null,
    normalMap: textures?.barkNormal ?? null,
    normalScale: textures?.barkNormal ? new THREE.Vector2(0.95, 0.95) : undefined,
    bumpMap: !textures?.barkNormal ? textures?.bump ?? null : null,
    bumpScale: !textures?.barkNormal && textures?.bump ? 0.16 : 0,
    roughness: 0.94,
  });
  const heartwoodMat = new THREE.MeshStandardMaterial({ color: 0xc29b6f, roughness: 0.85 });
  const mossMat = new THREE.MeshStandardMaterial({
    color: textures?.foliage ? 0xa7e3bf : 0x1b4328,
    map: textures?.foliage ?? null,
    roughness: 0.88,
  });

  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.82, 6.2, 10), barkMat);
  log.rotation.z = Math.PI / 2;
  log.position.y = 0.6;
  log.castShadow = true;
  log.receiveShadow = true;
  group.add(log);

  // Exposed pale heartwood end-grain discs
  const endL = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.08, 10), heartwoodMat);
  endL.rotation.z = Math.PI / 2;
  endL.position.set(-3.08, 0.6, 0);
  const endR = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 10), heartwoodMat);
  endR.rotation.z = Math.PI / 2;
  endR.position.set(3.08, 0.6, 0);
  group.add(endL, endR);

  // Broken branch stubs
  [
    [-1.4, 1.05, 0.35, 0.45],
    [1.1, 0.98, -0.4, -0.52],
  ].forEach(([bx, by, bz, rz]) => {
    const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 0.95, 6), barkMat);
    stub.position.set(bx, by, bz);
    stub.rotation.z = rz;
    stub.rotation.x = bz > 0 ? 0.35 : -0.35;
    group.add(stub);
  });

  // Organic multi-clump moss blanket along top
  const mossGeo = createOrganicBushGeometry(0.52, 77);
  mossGeo.scale(2.8, 0.38, 1.15);
  const moss = new THREE.Mesh(mossGeo, mossMat);
  moss.position.set(-0.35, 1.08, 0);
  moss.castShadow = true;
  group.add(moss);

  // Gnarled root stump + roots + heartwood top
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.86, 1.32, 9), barkMat);
  stump.position.set(3.85, 0.66, 0.6);
  stump.castShadow = true;
  const stumpTop = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.06, 9), heartwoodMat);
  stumpTop.position.set(3.85, 1.32, 0.6);
  group.add(stump, stumpTop);

  for (let r = 0; r < 4; r++) {
    const a = (Math.PI * 2 * r) / 4 + 0.4;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.3, 1.05, 5), barkMat);
    root.position.set(3.85 + Math.cos(a) * 0.65, 0.28, 0.6 + Math.sin(a) * 0.65);
    root.rotation.order = 'YXZ';
    root.rotation.y = a;
    root.rotation.z = 0.65;
    group.add(root);
  }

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
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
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
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.08, clearcoat: 0.95 });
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
  const cockpitMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.7,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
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
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.55,
    roughness: 0.1,
    clearcoat: 0.95,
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
    new THREE.MeshPhysicalMaterial({ color: 0x09090b, metalness: 0.85, roughness: 0.1, clearcoat: 0.9 }),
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
    const loafer = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.98), new THREE.MeshPhysicalMaterial({ color: 0x451a03, roughness: 0.2, clearcoat: 0.8 }));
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
    new THREE.MeshPhysicalMaterial({ color: 0x09090b, metalness: 0.85, roughness: 0.08, clearcoat: 1.0 }),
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



