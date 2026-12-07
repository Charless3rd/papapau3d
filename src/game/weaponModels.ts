import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WEAPONS, type KratosWeaponId, type WeaponDef, type WeaponId } from './types';

export interface WeaponMaterialKit {
  gunMetal: THREE.MeshStandardMaterial;
  gunDark: THREE.MeshStandardMaterial;
  gunGold: THREE.MeshStandardMaterial;
  gunWood: THREE.MeshStandardMaterial;
  gunChrome: THREE.MeshStandardMaterial;
  gunOlive: THREE.MeshStandardMaterial;
  gunTan: THREE.MeshStandardMaterial;
  gunOrange: THREE.MeshStandardMaterial;
  gunYellow: THREE.MeshStandardMaterial;
  gunWhite: THREE.MeshStandardMaterial;
  gunRed: THREE.MeshStandardMaterial;
  gunBlue: THREE.MeshStandardMaterial;
  gunPolymer: THREE.MeshStandardMaterial;
  gunBrass: THREE.MeshStandardMaterial;
  gunGlass: THREE.MeshStandardMaterial;
  gunBore: THREE.MeshStandardMaterial;
  getGlowMat: (colorCss: string) => THREE.MeshStandardMaterial;
}

export interface BuiltWeaponModel {
  group: THREE.Group;
  spinGroup?: THREE.Group;
}

function assertNever(x: never): never {
  throw new Error(`Unhandled 3D weapon model: ${String(x)}`);
}

export function createWeaponMaterialKit(
  base: {
    gunMetal: THREE.MeshStandardMaterial;
    gunDark: THREE.MeshStandardMaterial;
    gunGold: THREE.MeshStandardMaterial;
    gunWood: THREE.MeshStandardMaterial;
    getGlowMat: (colorCss: string) => THREE.MeshStandardMaterial;
    brushedMetalBump?: THREE.Texture;
    polymerBump?: THREE.Texture;
  },
): WeaponMaterialKit {
  const metalBump = base.brushedMetalBump;
  const polyBump = base.polymerBump;

  if (metalBump) {
    base.gunMetal.bumpMap = metalBump;
    base.gunMetal.bumpScale = 0.008;
    base.gunDark.bumpMap = metalBump;
    base.gunDark.bumpScale = 0.006;
    base.gunGold.bumpMap = metalBump;
    base.gunGold.bumpScale = 0.004;
    base.gunMetal.needsUpdate = true;
    base.gunDark.needsUpdate = true;
    base.gunGold.needsUpdate = true;
  }

  return {
    ...base,
    gunChrome: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.96,
      roughness: 0.12,
      envMapIntensity: 1.35,
      bumpMap: metalBump ?? null,
      bumpScale: 0.003,
    }),
    gunOlive: new THREE.MeshStandardMaterial({
      color: 0x4b5c37,
      metalness: 0.22,
      roughness: 0.62,
      bumpMap: polyBump ?? null,
      bumpScale: 0.009,
    }),
    gunTan: new THREE.MeshStandardMaterial({
      color: 0xc2a274,
      metalness: 0.18,
      roughness: 0.58,
      bumpMap: polyBump ?? null,
      bumpScale: 0.009,
    }),
    gunOrange: new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.2, roughness: 0.42 }),
    gunYellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.25, roughness: 0.38 }),
    gunWhite: new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      metalness: 0.32,
      roughness: 0.22,
      envMapIntensity: 1.2,
    }),
    gunRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.32, roughness: 0.38 }),
    gunBlue: new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.35, roughness: 0.36 }),
    gunPolymer: new THREE.MeshStandardMaterial({
      color: 0x1a1d23,
      metalness: 0.08,
      roughness: 0.84,
      bumpMap: polyBump ?? null,
      bumpScale: 0.012,
    }),
    gunBrass: new THREE.MeshStandardMaterial({
      color: 0xd4a437,
      metalness: 0.9,
      roughness: 0.22,
      bumpMap: metalBump ?? null,
      bumpScale: 0.004,
    }),
    gunGlass: new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      metalness: 0.35,
      roughness: 0.06,
      envMapIntensity: 1.4,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
    }),
    gunBore: new THREE.MeshStandardMaterial({
      color: 0x050608,
      metalness: 0.15,
      roughness: 0.95,
    }),
  };
}

function normalizeWeaponGeo(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  const pos = g.getAttribute('position');
  if (!g.getAttribute('uv') && pos) {
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = pos.getX(i) * 0.5 + 0.5;
      uvs[i * 2 + 1] = pos.getY(i) * 0.5 + 0.5;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  return g;
}

function mergeStaticMeshesInGroup(targetGroup: THREE.Group, skipSubtree?: THREE.Group): void {
  targetGroup.updateMatrixWorld(true);
  const rootInv = targetGroup.matrixWorld.clone().invert();
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const toRemove: THREE.Object3D[] = [];

  for (const child of targetGroup.children) {
    if (skipSubtree && child === skipSubtree) continue;
    child.traverse((obj) => {
      if (skipSubtree && obj === skipSubtree) return;
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      const geo = normalizeWeaponGeo(mesh.geometry);
      const localMat = rootInv.clone().multiply(mesh.matrixWorld);
      geo.applyMatrix4(localMat);
      let list = buckets.get(mesh.material);
      if (!list) {
        list = [];
        buckets.set(mesh.material, list);
      }
      list.push(geo);
    });
    toRemove.push(child);
  }

  for (const obj of toRemove) {
    targetGroup.remove(obj);
  }

  for (const [mat, geos] of buckets.entries()) {
    if (geos.length === 0) continue;
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (geos.length > 1) {
      for (const gg of geos) gg.dispose();
    }
    if (merged) {
      targetGroup.add(new THREE.Mesh(merged, mat));
    }
  }
}

export function buildWeapon3DModel(w: WeaponDef, mats: WeaponMaterialKit): BuiltWeaponModel {
  const g = new THREE.Group();
  let spinGroup: THREE.Group | undefined;

  const {
    gunMetal,
    gunDark,
    gunGold,
    gunWood,
    gunChrome,
    gunOlive,
    gunTan,
    gunOrange,
    gunYellow,
    gunWhite,
    gunRed,
    gunBlue,
    gunPolymer,
    gunBrass,
    gunGlass,
    gunBore,
  } = mats;
  const glow = mats.getGlowMat(w.color);

  const box = (
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };

  // CNC-machined chamfered receiver/slide box with subtle stepped top bevel
  const machinedBox = (
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    bevelMat: THREE.Material = mat,
  ) => {
    box(sx, sy * 0.78, sz, mat, x, y - sy * 0.08, z);
    box(sx * 0.84, sy * 0.24, sz * 0.98, bevelMat, x, y + sy * 0.38, z);
  };

  const cyl = (
    rt: number,
    rb: number,
    len: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = Math.PI / 2,
    ry = 0,
    rz = 0,
    segs = 14,
  ) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, len, segs), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };

  // Realistic barrel with crowned muzzle ring and recessed dark inner bore
  const barrel = (
    r: number,
    len: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    segs = 14,
    crowned = true,
  ) => {
    cyl(r, r * 1.04, len, mat, x, y, z, Math.PI / 2, 0, 0, segs);
    const tipZ = z + len * 0.5;
    if (crowned) {
      cyl(r * 1.12, r * 1.06, Math.min(0.05, len * 0.14), mat, x, y, tipZ - 0.01, Math.PI / 2, 0, 0, segs);
    }
    cyl(r * 0.64, r * 0.64, 0.02, gunBore, x, y, tipZ + 0.005, Math.PI / 2, 0, 0, Math.max(8, segs - 2));
  };

  const torus = (
    r: number,
    tube: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
  ) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 18), mat);
    m.position.set(x, y, z);
    if (rx || ry) m.rotation.set(rx, ry, 0);
    g.add(m);
    return m;
  };

  const triggerGuard = (z: number, y = -0.09, mat: THREE.Material = gunDark) => {
    box(0.04, 0.025, 0.17, mat, 0, y - 0.055, z + 0.08);
    box(0.04, 0.075, 0.028, mat, 0, y - 0.015, z + 0.16, -0.25);
    box(0.022, 0.058, 0.022, gunChrome, 0, y - 0.01, z + 0.09, 0.35);
  };

  const pistolGrip = (mat: THREE.Material = gunPolymer, h = 0.28, z = 0.28, tilt = 0.2) => {
    box(0.11, h, 0.145, mat, 0, -h * 0.5, z, tilt);
    box(0.122, h * 0.72, 0.105, gunPolymer, 0, -h * 0.48, z - 0.005, tilt); // palm swell panel
    box(0.124, 0.032, 0.16, gunDark, 0, -h + 0.01, z - Math.sin(tilt) * h * 0.45, tilt); // mag baseplate
    triggerGuard(z + 0.06, -0.06, gunDark);
  };

  const rifleGrip = (mat: THREE.Material = gunPolymer, z = 0.28) => {
    box(0.115, 0.28, 0.14, mat, 0, -0.18, z, 0.26);
    box(0.125, 0.2, 0.095, gunDark, 0, -0.17, z - 0.01, 0.26);
    box(0.128, 0.028, 0.15, gunDark, 0, -0.31, z - 0.04, 0.26);
    triggerGuard(z + 0.07, -0.08, gunDark);
    box(0.035, 0.035, 0.06, gunChrome, 0.07, -0.02, z + 0.05); // safety selector
  };

  const ejectionPort = (x: number, y: number, z: number, len = 0.16, h = 0.06) => {
    box(0.018, h, len, gunChrome, x, y, z);
    box(0.012, h * 0.4, len * 0.5, gunBrass, x + 0.004, y, z);
  };

  const picatinnyRail = (len: number, x: number, y: number, z: number, mat: THREE.Material = gunMetal) => {
    box(0.085, 0.022, len, mat, x, y, z);
    const steps = Math.max(2, Math.floor(len / 0.065));
    for (let i = 0; i < steps; i++) {
      const rz = z - len * 0.46 + (i / Math.max(1, steps - 1)) * (len * 0.92);
      box(0.095, 0.018, 0.024, gunDark, x, y + 0.012, rz);
    }
  };

  const ironSights = (zRear: number, zFront: number, y: number, glowDot = true) => {
    box(0.075, 0.035, 0.045, gunDark, -0.022, y, zRear);
    box(0.075, 0.035, 0.045, gunDark, 0.022, y, zRear);
    box(0.028, 0.042, 0.045, gunDark, 0, y + 0.006, zFront);
    if (glowDot) {
      box(0.022, 0.022, 0.02, glow, 0, y + 0.022, zFront);
    }
  };

  const holoOptic = (x: number, y: number, z: number, bodyMat: THREE.Material = gunDark) => {
    box(0.098, 0.09, 0.19, bodyMat, x, y, z);
    box(0.076, 0.065, 0.14, gunGlass, x, y + 0.005, z + 0.01);
    box(0.032, 0.03, 0.02, glow, x, y + 0.008, z + 0.085);
    box(0.115, 0.032, 0.14, gunMetal, x, y - 0.04, z); // QD clamp
  };

  const scopeOptic = (r: number, len: number, x: number, y: number, z: number, bodyMat: THREE.Material = gunDark) => {
    cyl(r, r, len, bodyMat, x, y, z, Math.PI / 2, 0, 0, 14);
    cyl(r * 1.24, r, len * 0.24, bodyMat, x, y, z + len * 0.46, Math.PI / 2, 0, 0, 14); // objective bell
    cyl(r * 1.15, r, len * 0.2, bodyMat, x, y, z - len * 0.44, Math.PI / 2, 0, 0, 14); // eyepiece
    cyl(r * 1.1, r * 1.1, 0.015, gunGlass, x, y, z + len * 0.58, Math.PI / 2, 0, 0, 14);
    cyl(r * 0.95, r * 0.95, 0.015, gunGlass, x, y, z - len * 0.54, Math.PI / 2, 0, 0, 14);
    // Scope mount rings & turrets
    box(r * 1.5, r * 1.9, 0.055, gunMetal, x, y - r * 0.65, z - len * 0.22);
    box(r * 1.5, r * 1.9, 0.055, gunMetal, x, y - r * 0.65, z + len * 0.22);
    cyl(r * 0.36, r * 0.36, 0.04, gunChrome, x, y + r * 1.05, z, 0, 0, 0, 10);
    cyl(r * 0.36, r * 0.36, 0.04, gunChrome, x + r * 1.05, y, z, 0, 0, Math.PI / 2, 10);
  };

  const muzzleBrake = (r: number, len: number, mat: THREE.Material, x: number, y: number, z: number) => {
    box(r * 2.2, r * 1.9, len, mat, x, y, z);
    for (let s = -1; s <= 1; s += 2) {
      box(r * 2.32, r * 0.9, len * 0.22, gunBore, x, y, z + s * len * 0.2);
    }
    cyl(r * 0.72, r * 0.72, 0.02, gunBore, x, y, z + len * 0.5 + 0.005, Math.PI / 2, 0, 0, 10);
  };

  const suppressor = (r: number, len: number, mat: THREE.Material, x: number, y: number, z: number) => {
    cyl(r, r, len, mat, x, y, z, Math.PI / 2, 0, 0, 16);
    torus(r * 1.02, 0.012, gunDark, x, y, z - len * 0.35);
    torus(r * 1.02, 0.012, gunDark, x, y, z + len * 0.35);
    cyl(r * 0.55, r * 0.55, 0.02, gunBore, x, y, z + len * 0.5 + 0.005, Math.PI / 2, 0, 0, 10);
  };

  const id: WeaponId = w.id;
  switch (id) {
    // ==================== PISTOLAS (16) ====================
    case 'pistola_mk2': {
      // SIG P226 / M9A3 Tactical: two-tone dark polymer frame, chamfered metal slide, reflex optic, laser, threaded barrel
      pistolGrip(gunPolymer);
      box(0.125, 0.075, 0.56, gunPolymer, 0, -0.02, 0.42);
      picatinnyRail(0.22, 0, -0.06, 0.58, gunDark);
      machinedBox(0.132, 0.135, 0.62, gunMetal, 0, 0.06, 0.44, gunDark);
      ejectionPort(0.062, 0.07, 0.48);
      barrel(0.038, 0.22, gunDark, 0, 0.06, 0.82);
      holoOptic(0, 0.155, 0.36, gunDark);
      box(0.09, 0.08, 0.2, gunDark, 0, -0.1, 0.62); // laser box
      box(0.032, 0.032, 0.04, glow, 0, -0.1, 0.73);
      ironSights(0.18, 0.72, 0.145);
      break;
    }

    case 'pistola_combate': {
      // H&K USP Tactical: beveled matte slide, underbarrel flashlight + chrome barrel crown
      pistolGrip(gunPolymer, 0.29, 0.27, 0.17);
      box(0.135, 0.08, 0.6, gunPolymer, 0, -0.02, 0.44);
      machinedBox(0.138, 0.14, 0.66, gunDark, 0, 0.055, 0.44, gunMetal);
      ejectionPort(0.066, 0.065, 0.48);
      barrel(0.038, 0.18, gunMetal, 0, 0.04, 0.82);
      cyl(0.042, 0.042, 0.22, gunMetal, 0, -0.09, 0.64);
      cyl(0.038, 0.038, 0.02, gunGlass, 0, -0.09, 0.755);
      box(0.04, 0.04, 0.03, glow, 0, -0.09, 0.77);
      ironSights(0.16, 0.73, 0.14);
      break;
    }

    case 'pistola_50': {
      // Desert Eagle .50 AE: tall chamfered chrome slide, triangular heavy frame, ported muzzle brake
      pistolGrip(gunPolymer, 0.31, 0.26, 0.2);
      box(0.14, 0.11, 0.62, gunMetal, 0, -0.03, 0.46);
      machinedBox(0.15, 0.17, 0.76, gunChrome, 0, 0.06, 0.48, gunChrome);
      ejectionPort(0.072, 0.075, 0.45, 0.19, 0.07);
      box(0.12, 0.05, 0.62, gunMetal, 0, 0.155, 0.56);
      muzzleBrake(0.068, 0.18, gunDark, 0, 0.05, 0.94);
      barrel(0.048, 0.12, gunChrome, 0, 0.05, 1.04);
      ironSights(0.18, 0.82, 0.185);
      break;
    }

    case 'pistola_ap': {
      // Colt SCAMP / AP Pistol: olive frame, vented machine-pistol slide, extended stick mag
      pistolGrip(gunOlive, 0.28, 0.27, 0.18);
      box(0.105, 0.34, 0.115, gunDark, 0, -0.35, 0.21, 0.18);
      box(0.12, 0.035, 0.14, gunMetal, 0, -0.52, 0.18, 0.18);
      machinedBox(0.132, 0.145, 0.68, gunDark, 0, 0.05, 0.46, gunMetal);
      box(0.125, 0.07, 0.62, gunOlive, 0, -0.04, 0.44);
      for (let v = 0; v < 3; v++) {
        box(0.145, 0.03, 0.05, glow, 0, 0.09, 0.52 + v * 0.1);
      }
      barrel(0.038, 0.18, gunMetal, 0, 0.04, 0.84);
      ironSights(0.16, 0.74, 0.145);
      break;
    }

    case 'pistola_sns_mk2': {
      // Compact pocket pistol: brushed satin chrome slide, compact grip with pinky extension
      pistolGrip(gunPolymer, 0.22, 0.28, 0.16);
      box(0.122, 0.04, 0.16, gunChrome, 0, -0.24, 0.27);
      machinedBox(0.112, 0.12, 0.44, gunChrome, 0, 0.025, 0.38, gunChrome);
      box(0.108, 0.06, 0.38, gunDark, 0, -0.04, 0.36);
      ejectionPort(0.055, 0.04, 0.39, 0.12, 0.045);
      barrel(0.03, 0.1, gunMetal, 0, 0.03, 0.62);
      ironSights(0.19, 0.56, 0.105, false);
      break;
    }

    case 'pistola_pesada': {
      // Tactical 1911: gunmetal slide, checkered walnut grip panels, FDE rail, skeletonized hammer
      pistolGrip(gunWood, 0.3, 0.27, 0.17);
      machinedBox(0.122, 0.14, 0.72, gunMetal, 0, 0.035, 0.46, gunMetal);
      box(0.126, 0.06, 0.24, gunTan, 0, -0.05, 0.64);
      ejectionPort(0.06, 0.05, 0.44, 0.15, 0.05);
      box(0.045, 0.065, 0.08, gunChrome, 0, 0.08, 0.08, -0.45);
      barrel(0.04, 0.2, gunChrome, 0, 0.04, 0.86);
      ironSights(0.16, 0.78, 0.125);
      break;
    }

    case 'pistola_vintage': {
      // FN 1910 / Colt 1903: rounded tubular nickel slide, classic walnut grip, gold trigger & barrel tip
      pistolGrip(gunWood, 0.26, 0.26, 0.24);
      cyl(0.065, 0.065, 0.64, gunChrome, 0, 0.05, 0.46, Math.PI / 2, 0, 0, 16);
      box(0.1, 0.08, 0.52, gunDark, 0, -0.02, 0.42);
      ejectionPort(0.06, 0.06, 0.44, 0.13, 0.045);
      barrel(0.034, 0.14, gunGold, 0, 0.05, 0.8);
      break;
    }

    case 'pistola_sinalizadora': {
      // Orion Flare Gun: safety-orange polymer frame, flared bell barrel, exposed hammer
      pistolGrip(gunPolymer, 0.27, 0.27, 0.2);
      box(0.15, 0.17, 0.36, gunOrange, 0, 0.01, 0.36);
      cyl(0.098, 0.07, 0.42, gunOrange, 0, 0.05, 0.62, Math.PI / 2, 0, 0, 16);
      cyl(0.075, 0.075, 0.06, gunBore, 0, 0.05, 0.83, Math.PI / 2, 0, 0, 14);
      cyl(0.06, 0.06, 0.04, glow, 0, 0.05, 0.81, Math.PI / 2, 0, 0, 12);
      box(0.04, 0.07, 0.07, gunMetal, 0, 0.1, 0.17, -0.35);
      break;
    }

    case 'pistola_choque': {
      // Taser X26: compact high-vis yellow/black polymer chassis, square cartridge head, twin electrified prongs
      pistolGrip(gunYellow, 0.26, 0.27, 0.22);
      machinedBox(0.15, 0.16, 0.48, gunYellow, 0, 0.02, 0.42, gunDark);
      box(0.14, 0.14, 0.18, gunDark, 0, 0.02, 0.71);
      [-0.045, 0.045].forEach((px) => {
        cyl(0.014, 0.014, 0.22, gunChrome, px, 0.02, 0.88, Math.PI / 2, 0, 0, 8);
      });
      box(0.1, 0.024, 0.024, glow, 0, 0.02, 0.98);
      break;
    }

    case 'pistola_automatica': {
      // TEC-9 Machine Pistol: perforated cooling barrel shroud + vertical front magazine well
      pistolGrip(gunPolymer, 0.27, 0.22, 0.2);
      box(0.11, 0.38, 0.125, gunDark, 0, -0.22, 0.56);
      box(0.12, 0.04, 0.14, gunMetal, 0, -0.41, 0.56);
      cyl(0.076, 0.076, 0.62, gunMetal, 0, 0.04, 0.46, Math.PI / 2, 0, 0, 16);
      cyl(0.068, 0.068, 0.38, gunDark, 0, 0.04, 0.92, Math.PI / 2, 0, 0, 16);
      for (let i = 0; i < 3; i++) {
        torus(0.072, 0.014, glow, 0, 0.04, 0.78 + i * 0.1);
      }
      cyl(0.044, 0.044, 0.04, gunBore, 0, 0.04, 1.11);
      break;
    }

    case 'revolver_pesado_mk2': {
      // Taurus Raging Bull Mk II: fluted 6-shot cylinder, vented underlug barrel, red-dot rail, brake
      pistolGrip(gunPolymer, 0.29, 0.25, 0.22);
      box(0.13, 0.16, 0.34, gunMetal, 0, 0.01, 0.38);
      cyl(0.105, 0.105, 0.22, gunDark, 0, 0.04, 0.42, Math.PI / 2, 0, 0, 12);
      for (let f = 0; f < 6; f++) {
        const a = (Math.PI * 2 * f) / 6;
        cyl(0.02, 0.02, 0.23, gunBrass, Math.cos(a) * 0.068, 0.04 + Math.sin(a) * 0.068, 0.42, Math.PI / 2, 0, 0, 8);
      }
      box(0.11, 0.17, 0.62, gunMetal, 0, 0.04, 0.84);
      picatinnyRail(0.42, 0, 0.135, 0.72, gunDark);
      muzzleBrake(0.06, 0.16, gunRed, 0, 0.05, 1.18);
      holoOptic(0, 0.19, 0.56, gunDark);
      break;
    }

    case 'revolver_dupla_acao': {
      // Gold Double-Action Revolver: polished 24k gold frame, fluted cylinder, under-barrel ejector rod, ivory grip
      pistolGrip(gunTan, 0.28, 0.25, 0.26);
      box(0.11, 0.14, 0.28, gunGold, 0, 0.01, 0.38);
      cyl(0.088, 0.088, 0.2, gunGold, 0, 0.04, 0.4, Math.PI / 2, 0, 0, 12);
      barrel(0.038, 0.64, gunGold, 0, 0.06, 0.82);
      cyl(0.022, 0.022, 0.42, gunChrome, 0, 0.0, 0.72);
      ironSights(0.28, 1.1, 0.11, false);
      break;
    }

    case 'revolver_marinha': {
      // Colt 1851 Navy Revolver: octagonal blued barrel, brass receiver, loading lever, walnut grip
      pistolGrip(gunWood, 0.28, 0.25, 0.25);
      box(0.11, 0.14, 0.28, gunBrass, 0, 0.01, 0.38);
      cyl(0.086, 0.086, 0.22, gunDark, 0, 0.04, 0.41, Math.PI / 2, 0, 0, 12);
      barrel(0.043, 0.76, gunDark, 0, 0.06, 0.88, 8); // octagonal barrel
      box(0.036, 0.045, 0.56, gunBrass, 0, -0.01, 0.82);
      break;
    }

    case 'pistola_perico': {
      // El Rubio's Golden Perico Dueling Pistol: engraved gold & walnut grip, flared muzzle
      pistolGrip(gunWood, 0.29, 0.25, 0.28);
      box(0.14, 0.17, 0.38, gunGold, 0, 0.02, 0.42);
      box(0.158, 0.08, 0.22, glow, 0, 0.06, 0.44);
      cyl(0.048, 0.058, 0.66, gunGold, 0, 0.05, 0.88, Math.PI / 2, 0, 0, 14);
      cyl(0.064, 0.048, 0.1, gunGold, 0, 0.05, 1.22, Math.PI / 2, 0, 0, 14);
      cyl(0.042, 0.042, 0.02, gunBore, 0, 0.05, 1.27);
      break;
    }

    case 'pistola_precisao': {
      // Thompson/Center Contender G2 Marksman Pistol: long chrome bull barrel, wood target grip, target scope
      pistolGrip(gunWood, 0.3, 0.25, 0.24);
      box(0.12, 0.15, 0.42, gunDark, 0, 0.02, 0.42);
      barrel(0.048, 1.08, gunChrome, 0, 0.05, 1.06, 14);
      scopeOptic(0.055, 0.44, 0, 0.16, 0.64, gunDark);
      break;
    }

    case 'up_n_atomizer': {
      // Up-n-Atomizer retro sci-fi raygun: polished chrome chassis, crimson fins, 3 plasma rings + glowing emitter sphere
      pistolGrip(gunRed, 0.28, 0.26, 0.22);
      cyl(0.13, 0.15, 0.56, gunChrome, 0, 0.05, 0.48, Math.PI / 2, 0, 0, 16);
      box(0.18, 0.08, 0.3, gunRed, 0, 0.14, 0.44);
      torus(0.19, 0.032, glow, 0, 0.05, 0.72);
      torus(0.15, 0.028, glow, 0, 0.05, 0.86);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), glow);
      orb.position.set(0, 0.05, 0.98);
      g.add(orb);
      break;
    }

    case 'pistola_plasma': {
      pistolGrip(gunPolymer, 0.28, 0.27, 0.19);
      machinedBox(0.14, 0.14, 0.68, gunDark, 0, 0.05, 0.46, gunMetal);
      box(0.15, 0.07, 0.44, glow, 0, 0.06, 0.56);
      barrel(0.045, 0.24, gunChrome, 0, 0.05, 0.88);
      holoOptic(0, 0.16, 0.42, gunDark);
      break;
    }

    // ==================== SUBMETRALHADORAS (8) ====================
    case 'micro_smg': {
      // Mini Uzi: stamped boxy receiver, grip-fed stick mag, side-folded wire stock, barrel nut
      pistolGrip(gunPolymer, 0.28, 0.32, 0.08);
      box(0.1, 0.38, 0.115, gunMetal, 0, -0.35, 0.32, 0.08);
      machinedBox(0.19, 0.23, 0.62, gunDark, 0, 0.02, 0.42, gunMetal);
      ejectionPort(0.095, 0.04, 0.46, 0.14, 0.06);
      barrel(0.048, 0.32, gunMetal, 0, 0.04, 0.84);
      box(0.04, 0.04, 0.44, gunMetal, -0.12, 0.02, 0.36);
      box(0.12, 0.14, 0.04, gunDark, -0.06, -0.02, 0.14);
      ironSights(0.16, 0.68, 0.155, false);
      break;
    }

    case 'smg_mk2': {
      // SIG MPX / MP5 Tactical: collapsible PDW wire stock, curved 30rd mag, M-LOK rail, holo optic
      rifleGrip(gunPolymer, 0.26);
      box(0.16, 0.06, 0.42, gunDark, 0, 0.04, -0.08);
      box(0.17, 0.22, 0.05, gunPolymer, 0, -0.03, -0.28);
      machinedBox(0.2, 0.24, 0.88, gunDark, 0, 0.03, 0.52, gunMetal);
      picatinnyRail(0.68, 0, 0.155, 0.56, gunMetal);
      box(0.18, 0.18, 0.36, gunMetal, 0, 0.03, 0.86);
      box(0.1, 0.44, 0.13, gunDark, 0, -0.26, 0.62, -0.18);
      holoOptic(0, 0.21, 0.48, gunDark);
      barrel(0.04, 0.38, gunMetal, 0, 0.04, 1.18);
      break;
    }

    case 'smg_assalto': {
      // FN P90: sleek futuristic bullpup PDW with horizontal top translucent magazine
      machinedBox(0.2, 0.28, 0.96, gunDark, 0, 0.0, 0.42, gunPolymer);
      box(0.18, 0.16, 0.36, gunMetal, 0, -0.1, 0.12);
      box(0.14, 0.08, 0.68, glow, 0, 0.17, 0.54);
      box(0.12, 0.11, 0.26, gunDark, 0, 0.23, 0.72);
      box(0.07, 0.06, 0.03, gunGlass, 0, 0.23, 0.855);
      barrel(0.042, 0.28, gunMetal, 0, 0.02, 0.98);
      break;
    }

    case 'pdw_combate': {
      // Combat PDW (SIG MPX suppressed): integral fat suppressor, vertical foregrip, holo sight
      rifleGrip(gunPolymer, 0.26);
      box(0.16, 0.2, 0.36, gunMetal, 0, 0.01, -0.06);
      machinedBox(0.2, 0.23, 0.66, gunDark, 0, 0.03, 0.42, gunMetal);
      picatinnyRail(0.46, 0, 0.15, 0.48, gunDark);
      suppressor(0.095, 0.62, gunMetal, 0, 0.04, 0.98);
      box(0.1, 0.42, 0.13, gunDark, 0, -0.26, 0.58, 0.08);
      box(0.08, 0.22, 0.09, glow, 0, -0.16, 0.84);
      holoOptic(0, 0.205, 0.44, gunDark);
      break;
    }

    case 'mini_smg': {
      // Škorpion Vz.61: ultra-compact receiver, forward curved mag, over-folded wire stock
      pistolGrip(gunWood, 0.25, 0.22, 0.22);
      machinedBox(0.17, 0.2, 0.58, gunDark, 0, 0.02, 0.44, gunMetal);
      box(0.09, 0.38, 0.11, gunMetal, 0, -0.24, 0.58, -0.22);
      barrel(0.035, 0.28, gunMetal, 0, 0.03, 0.82);
      box(0.14, 0.04, 0.48, gunChrome, 0, 0.16, 0.42);
      box(0.05, 0.04, 0.05, glow, 0, 0.15, 0.68);
      break;
    }

    case 'sufocante': {
      // Gusenberg Sweeper (Thompson M1928A1): walnut stock & vertical foregrip, 50rd drum mag with brass rotor
      rifleGrip(gunWood, 0.24);
      box(0.16, 0.22, 0.46, gunWood, 0, -0.02, -0.08);
      box(0.16, 0.23, 0.04, gunMetal, 0, -0.02, -0.31);
      machinedBox(0.21, 0.22, 0.88, gunDark, 0, 0.03, 0.5, gunMetal);
      cyl(0.22, 0.22, 0.16, gunDark, 0, -0.18, 0.58, Math.PI / 2, 0, 0, 16);
      cyl(0.06, 0.06, 0.18, gunBrass, 0, -0.18, 0.58, Math.PI / 2, 0, 0, 12);
      box(0.09, 0.24, 0.1, gunWood, 0, -0.18, 0.92);
      barrel(0.045, 0.54, gunMetal, 0, 0.04, 1.15);
      muzzleBrake(0.05, 0.1, gunDark, 0, 0.04, 1.4);
      break;
    }

    case 'smg_tatica': {
      // B&T MP9 Tactical SMG: compact polymer chassis, grip-fed mag, side laser module, micro reflex
      pistolGrip(gunPolymer, 0.28, 0.28, 0.12);
      box(0.09, 0.34, 0.11, gunMetal, 0, -0.34, 0.26, 0.12);
      machinedBox(0.18, 0.22, 0.68, gunMetal, 0, 0.03, 0.48, gunDark);
      picatinnyRail(0.48, 0, 0.145, 0.5, gunDark);
      box(0.08, 0.22, 0.09, gunPolymer, 0, -0.16, 0.72, -0.15);
      box(0.07, 0.08, 0.18, glow, 0.12, 0.04, 0.64);
      holoOptic(0, 0.195, 0.46, gunDark);
      barrel(0.04, 0.32, gunDark, 0, 0.04, 0.92);
      break;
    }

    case 'smg_vetora': {
      // KRISS Vector inspired low-recoil angular SMG with forward angled magwell
      rifleGrip(gunPolymer, 0.28);
      box(0.16, 0.16, 0.38, gunDark, 0, 0.01, -0.06);
      machinedBox(0.19, 0.25, 0.78, gunWhite, 0, 0.02, 0.48, gunDark);
      box(0.1, 0.46, 0.14, gunDark, 0, -0.26, 0.62, 0.24);
      box(0.07, 0.06, 0.42, glow, 0, 0.08, 0.58);
      barrel(0.04, 0.34, gunMetal, 0, 0.05, 1.02);
      holoOptic(0, 0.19, 0.48, gunDark);
      break;
    }

    // ==================== ESCOPETAS (10) ====================
    case 'escopeta_cano_serrado': {
      // Sawed-Off Shotgun: curved walnut pistol grip, twin side-by-side steel barrels with double bores
      box(0.16, 0.22, 0.34, gunWood, 0, -0.14, 0.16, 0.48);
      box(0.2, 0.18, 0.38, gunMetal, 0, 0.02, 0.42);
      [-0.055, 0.055].forEach((bx) => {
        barrel(0.05, 0.64, gunDark, bx, 0.07, 0.82);
      });
      box(0.16, 0.1, 0.32, gunWood, 0, -0.04, 0.72);
      break;
    }

    case 'escopeta_pump_mk2': {
      // Pump Shotgun Mk II: tactical stock, perforated heatshield, ribbed polymer pump, ghost-ring reflex
      rifleGrip(gunPolymer, 0.24);
      box(0.15, 0.18, 0.44, gunDark, 0, -0.02, -0.06);
      machinedBox(0.2, 0.22, 0.88, gunMetal, 0, 0.03, 0.58, gunDark);
      ejectionPort(0.1, 0.04, 0.56, 0.18, 0.065);
      barrel(0.06, 0.96, gunDark, 0, 0.08, 1.24);
      cyl(0.048, 0.048, 0.72, gunMetal, 0, -0.02, 1.14);
      box(0.24, 0.14, 0.42, glow, 0, -0.03, 1.02);
      holoOptic(0, 0.195, 0.56, gunDark);
      break;
    }

    case 'escopeta_assalto': {
      // UTS-15 Assault Shotgun: heavy dual-tube sci-fi bullpup chassis, top carry rail
      rifleGrip(gunPolymer, 0.48);
      machinedBox(0.28, 0.34, 1.22, gunDark, 0, 0.04, 0.54, gunPolymer);
      picatinnyRail(0.88, 0, 0.24, 0.58, gunMetal);
      holoOptic(0, 0.295, 0.68, gunDark);
      box(0.26, 0.14, 0.38, gunTan, 0, -0.08, 0.94);
      barrel(0.065, 0.38, gunMetal, 0, 0.06, 1.28);
      break;
    }

    case 'escopeta_bullpup': {
      // Kel-Tec KSG Bullpup: dual magazine tubes under heavy barrel, forward grip, top rail
      machinedBox(0.24, 0.28, 1.05, gunDark, 0, 0.02, 0.48, gunPolymer);
      box(0.12, 0.26, 0.13, gunMetal, 0, -0.2, 0.46, 0.16);
      [-0.055, 0.055].forEach((tx) => {
        cyl(0.042, 0.042, 0.62, gunMetal, tx, -0.04, 0.88);
      });
      barrel(0.058, 0.46, gunDark, 0, 0.09, 1.02);
      picatinnyRail(0.58, 0, 0.19, 0.58, gunMetal);
      holoOptic(0, 0.24, 0.62, gunDark);
      break;
    }

    case 'escopeta_pesada': {
      // Saiga-12K Heavy Shotgun: AK chassis, oversized box magazine, heavy chokes, railed handguard
      rifleGrip(gunPolymer, 0.26);
      box(0.16, 0.2, 0.42, gunDark, 0, -0.02, -0.06);
      machinedBox(0.22, 0.24, 0.96, gunDark, 0, 0.03, 0.58, gunMetal);
      box(0.16, 0.48, 0.24, gunMetal, 0, -0.32, 0.72, 0.08);
      barrel(0.065, 0.82, gunMetal, 0, 0.06, 1.32);
      box(0.18, 0.1, 0.46, glow, 0, 0.13, 0.96);
      break;
    }

    case 'escopeta_cano_duplo': {
      // Classic Double-Barrel Shotgun: walnut buttstock, brushed chrome break-action receiver, twin long barrels
      box(0.17, 0.24, 0.62, gunWood, 0, -0.06, 0.1, 0.16);
      box(0.2, 0.22, 0.38, gunChrome, 0, 0.02, 0.48);
      box(0.19, 0.13, 0.44, gunWood, 0, -0.03, 0.84);
      [-0.055, 0.055].forEach((bx) => {
        barrel(0.048, 1.24, gunDark, bx, 0.08, 1.2);
      });
      ironSights(0.56, 1.78, 0.135, false);
      break;
    }

    case 'escopeta_tambor': {
      // Striker-12 Sweeper: oversized 12-shell revolving drum, top folded stock, vertical foregrip
      pistolGrip(gunPolymer, 0.27, 0.24, 0.2);
      box(0.2, 0.2, 0.74, gunDark, 0, 0.04, 0.52);
      cyl(0.25, 0.25, 0.22, gunMetal, 0, -0.02, 0.58, Math.PI / 2, 0, 0, 16);
      cyl(0.08, 0.08, 0.24, gunBrass, 0, -0.02, 0.58, Math.PI / 2, 0, 0, 12);
      torus(0.255, 0.02, glow, 0, -0.02, 0.58);
      box(0.14, 0.04, 0.56, gunChrome, 0, 0.19, 0.38);
      box(0.08, 0.2, 0.1, gunPolymer, 0, -0.14, 0.88);
      barrel(0.065, 0.54, gunMetal, 0, 0.06, 1.05);
      break;
    }

    case 'escopeta_combate': {
      // Franchi SPAS-12: perforated cooling shield, chunky pump, iconic over-folded metal stock hook
      rifleGrip(gunPolymer, 0.24);
      machinedBox(0.21, 0.24, 0.84, gunDark, 0, 0.02, 0.56, gunMetal);
      box(0.16, 0.05, 0.72, gunChrome, 0, 0.2, 0.44);
      box(0.16, 0.14, 0.06, gunChrome, 0, 0.26, 0.08);
      box(0.22, 0.14, 0.56, gunMetal, 0, 0.09, 1.12);
      box(0.25, 0.15, 0.44, gunPolymer, 0, -0.05, 1.05);
      barrel(0.055, 0.92, gunMetal, 0, 0.07, 1.32);
      break;
    }

    case 'mosquete': {
      // Flintlock Musket: mahogany full stock, brass lockplate & bands, octagonal/round barrel, flared bell muzzle
      box(0.18, 0.25, 1.65, gunWood, 0, -0.04, 0.68);
      box(0.08, 0.14, 0.34, gunBrass, 0.09, 0.02, 0.46);
      barrel(0.05, 1.38, gunMetal, 0, 0.08, 1.35, 14, false);
      cyl(0.078, 0.05, 0.14, gunBrass, 0, 0.08, 2.04, Math.PI / 2, 0, 0, 14);
      cyl(0.048, 0.048, 0.02, gunBore, 0, 0.08, 2.11);
      [0.85, 1.25, 1.65].forEach((bz) => {
        box(0.19, 0.15, 0.06, gunBrass, 0, 0.02, bz);
      });
      break;
    }

    case 'escopeta_termica': {
      rifleGrip(gunPolymer, 0.26);
      box(0.16, 0.2, 0.46, gunDark, 0, -0.02, -0.08);
      machinedBox(0.22, 0.25, 0.96, gunRed, 0, 0.02, 0.56, gunDark);
      barrel(0.065, 0.92, gunDark, 0, 0.07, 1.24);
      box(0.24, 0.14, 0.48, glow, 0, -0.04, 1.04);
      holoOptic(0, 0.19, 0.54, gunDark);
      break;
    }

    // ==================== RIFLES DE ASSALTO (11) ====================
    case 'rifle_assalto_mk2': {
      // AK-12 Tactical: curved Bakelite/orange banana mag, gas tube, railed dustcover, holo optic
      rifleGrip(gunPolymer, 0.26);
      box(0.15, 0.2, 0.44, gunDark, 0, -0.02, -0.08);
      machinedBox(0.22, 0.24, 1.08, gunDark, 0, 0.02, 0.56, gunMetal);
      picatinnyRail(0.62, 0, 0.145, 0.56, gunDark);
      box(0.13, 0.48, 0.17, gunOrange, 0, -0.28, 0.78, 0.28);
      barrel(0.042, 0.76, gunMetal, 0, 0.03, 1.44);
      cyl(0.035, 0.035, 0.42, gunMetal, 0, 0.12, 1.24);
      holoOptic(0, 0.205, 0.54, gunDark);
      break;
    }

    case 'carabina_mk2': {
      // AR-15 / Remington R5 Carbine: buffer tube, crane stock, quad-rail, EOTech, angled foregrip
      rifleGrip(gunPolymer, 0.26);
      cyl(0.05, 0.05, 0.42, gunMetal, 0, 0.02, -0.06);
      box(0.15, 0.24, 0.18, gunPolymer, 0, -0.02, -0.22);
      machinedBox(0.21, 0.25, 1.12, gunDark, 0, 0.02, 0.58, gunMetal);
      ejectionPort(0.105, 0.04, 0.58, 0.17, 0.06);
      picatinnyRail(0.84, 0, 0.15, 0.68, gunMetal);
      box(0.22, 0.2, 0.52, gunMetal, 0, 0.03, 1.06);
      box(0.12, 0.42, 0.17, gunMetal, 0, -0.26, 0.72, 0.14);
      holoOptic(0, 0.21, 0.56, gunDark);
      box(0.08, 0.12, 0.16, gunTan, 0, -0.1, 1.08, 0.45);
      barrel(0.04, 0.68, gunMetal, 0, 0.04, 1.48);
      break;
    }

    case 'rifle_avancado': {
      // IWI Tavor TAR-21: sloped tan bullpup chassis, rear mag well, full top rail + reflex
      machinedBox(0.22, 0.3, 1.18, gunTan, 0, 0.01, 0.54, gunDark);
      box(0.13, 0.28, 0.14, gunPolymer, 0, -0.18, 0.54, 0.18);
      box(0.12, 0.4, 0.16, gunDark, 0, -0.26, 0.16, 0.12);
      picatinnyRail(0.64, 0, 0.19, 0.64, gunDark);
      holoOptic(0, 0.25, 0.62, gunDark);
      barrel(0.042, 0.56, gunMetal, 0, 0.04, 1.34);
      break;
    }

    case 'rifle_bullpup_mk2': {
      // FAMAS / QBZ-95 tactical: high carry-handle bridge, rear bullpup mag, optic
      machinedBox(0.22, 0.28, 1.12, gunDark, 0, 0.0, 0.52, gunPolymer);
      box(0.12, 0.26, 0.13, gunMetal, 0, -0.18, 0.52, 0.16);
      box(0.12, 0.4, 0.16, gunMetal, 0, -0.26, 0.16, 0.08);
      box(0.1, 0.07, 0.68, gunMetal, 0, 0.24, 0.54);
      box(0.08, 0.1, 0.08, gunDark, 0, 0.17, 0.26);
      box(0.08, 0.1, 0.08, gunDark, 0, 0.17, 0.82);
      holoOptic(0, 0.31, 0.54, gunDark);
      barrel(0.04, 0.56, gunMetal, 0, 0.04, 1.32);
      break;
    }

    case 'carabina_especial_mk2': {
      // H&K G36C: raised full-length carry-handle rail, skeleton folding stock, vented handguard
      rifleGrip(gunPolymer, 0.26);
      box(0.12, 0.18, 0.42, gunDark, 0, 0.0, -0.06);
      machinedBox(0.22, 0.24, 1.12, gunDark, 0, 0.02, 0.58, gunPolymer);
      box(0.1, 0.06, 0.72, gunMetal, 0, 0.22, 0.62);
      box(0.08, 0.09, 0.08, gunDark, 0, 0.16, 0.3);
      box(0.08, 0.09, 0.08, gunDark, 0, 0.16, 0.92);
      holoOptic(0, 0.28, 0.58, gunDark);
      box(0.12, 0.42, 0.17, gunMetal, 0, -0.26, 0.72, 0.14);
      barrel(0.042, 0.62, gunMetal, 0, 0.04, 1.42);
      break;
    }

    case 'rifle_compacto': {
      // AKS-74U Draco: stockless receiver, walnut forend, conical Krinkov flash booster, curved mag
      rifleGrip(gunPolymer, 0.24);
      machinedBox(0.21, 0.23, 0.76, gunDark, 0, 0.02, 0.46, gunMetal);
      box(0.19, 0.16, 0.3, gunWood, 0, 0.01, 0.84);
      box(0.13, 0.46, 0.17, gunDark, 0, -0.26, 0.62, 0.26);
      cyl(0.072, 0.042, 0.22, gunMetal, 0, 0.04, 1.1, Math.PI / 2, 0, 0, 14);
      cyl(0.048, 0.048, 0.02, gunBore, 0, 0.04, 1.21);
      box(0.08, 0.06, 0.16, glow, 0, 0.16, 0.46);
      break;
    }

    case 'rifle_militar': {
      // Steyr AUG A3: olive bullpup chassis, raised scope, folding vertical grip
      machinedBox(0.22, 0.28, 1.18, gunOlive, 0, 0.01, 0.54, gunDark);
      box(0.12, 0.26, 0.14, gunPolymer, 0, -0.18, 0.54, 0.18);
      box(0.12, 0.4, 0.16, gunDark, 0, -0.26, 0.16, 0.1);
      scopeOptic(0.06, 0.44, 0, 0.22, 0.58, gunDark);
      box(0.08, 0.22, 0.09, gunPolymer, 0, -0.16, 1.0, -0.2);
      barrel(0.042, 0.68, gunMetal, 0, 0.04, 1.42);
      break;
    }

    case 'rifle_pesado': {
      // FN SCAR-H: thick FDE upper receiver, heavy UGG-boot stock, straight 7.62 mag
      rifleGrip(gunPolymer, 0.26);
      box(0.18, 0.26, 0.46, gunTan, 0, -0.02, -0.08);
      machinedBox(0.24, 0.27, 1.18, gunTan, 0, 0.03, 0.6, gunMetal);
      picatinnyRail(0.88, 0, 0.175, 0.62, gunDark);
      box(0.15, 0.38, 0.2, gunTan, 0, -0.24, 0.74);
      holoOptic(0, 0.225, 0.58, gunDark);
      barrel(0.045, 0.74, gunDark, 0, 0.04, 1.5);
      muzzleBrake(0.055, 0.12, gunMetal, 0, 0.04, 1.88);
      break;
    }

    case 'rifle_servico': {
      // M16A1 / A4 Service Carbine: solid A2 stock, carry handle, A2 triangular front sight
      rifleGrip(gunPolymer, 0.26);
      box(0.16, 0.25, 0.48, gunDark, 0, -0.04, -0.08);
      machinedBox(0.21, 0.24, 1.12, gunDark, 0, 0.02, 0.58, gunMetal);
      ejectionPort(0.105, 0.04, 0.58, 0.17, 0.06);
      box(0.1, 0.11, 0.38, gunDark, 0, 0.19, 0.52);
      box(0.06, 0.14, 0.1, gunMetal, 0, 0.16, 1.24);
      box(0.12, 0.34, 0.16, gunMetal, 0, -0.23, 0.72);
      barrel(0.04, 0.8, gunMetal, 0, 0.04, 1.52);
      break;
    }

    case 'rifle_batalha': {
      // FN FAL Battle Rifle: walnut stock, long olive handguard, straight 20rd mag, long barrel
      rifleGrip(gunPolymer, 0.26);
      box(0.16, 0.24, 0.5, gunWood, 0, -0.04, -0.08);
      machinedBox(0.21, 0.23, 1.32, gunDark, 0, 0.02, 0.68, gunMetal);
      box(0.14, 0.34, 0.18, gunMetal, 0, -0.22, 0.72);
      box(0.16, 0.14, 0.58, gunOlive, 0, 0.02, 1.18);
      barrel(0.042, 0.88, gunMetal, 0, 0.04, 1.72);
      ironSights(0.24, 1.48, 0.145, false);
      break;
    }

    case 'carabina_el_strickler': {
      // El Strickler: gold-trimmed tactical carbine with glowing cyan plasma coils
      rifleGrip(gunPolymer, 0.26);
      box(0.15, 0.22, 0.44, gunDark, 0, -0.02, -0.06);
      machinedBox(0.22, 0.25, 1.14, gunDark, 0, 0.02, 0.58, gunGold);
      box(0.14, 0.12, 0.5, gunGold, 0, 0.06, 0.58);
      box(0.12, 0.42, 0.17, glow, 0, -0.26, 0.74, 0.14);
      barrel(0.046, 0.82, gunMetal, 0, 0.04, 1.52);
      for (let i = 0; i < 3; i++) {
        torus(0.09, 0.02, glow, 0, 0.04, 1.24 + i * 0.16);
      }
      holoOptic(0, 0.21, 0.58, gunGold);
      break;
    }

    // ==================== METRALHADORAS LEVES (3) ====================
    case 'metralhadora': {
      // PKM / M60 classic MG: wood buttstock, olive ammo pouch, carry handle, heavy barrel, bipod
      rifleGrip(gunPolymer, 0.26);
      box(0.18, 0.26, 0.48, gunWood, 0, -0.04, -0.08);
      machinedBox(0.3, 0.3, 1.28, gunDark, 0, 0.02, 0.62, gunMetal);
      box(0.32, 0.26, 0.34, gunOlive, -0.18, -0.22, 0.64);
      box(0.16, 0.06, 0.22, gunBrass, -0.14, -0.04, 0.64); // brass ammo belt feed
      barrel(0.055, 0.96, gunMetal, 0, 0.05, 1.62);
      box(0.1, 0.12, 0.24, gunMetal, 0, 0.22, 0.86);
      box(0.06, 0.32, 0.06, gunMetal, -0.12, -0.16, 1.48, 0, 0, 0.35);
      box(0.06, 0.32, 0.06, gunMetal, 0.12, -0.16, 1.48, 0, 0, -0.35);
      break;
    }

    case 'metralhadora_combate_mk2': {
      // M249 SAW / Mk48: ventilated shroud, 200rd tan ammo box, railed receiver, holo sight
      rifleGrip(gunPolymer, 0.26);
      box(0.16, 0.22, 0.44, gunDark, 0, -0.02, -0.06);
      machinedBox(0.32, 0.3, 1.32, gunDark, 0, 0.02, 0.64, gunMetal);
      picatinnyRail(0.76, 0, 0.18, 0.56, gunMetal);
      box(0.36, 0.28, 0.38, gunTan, 0, -0.24, 0.68);
      box(0.22, 0.16, 0.72, gunMetal, 0, 0.1, 1.28);
      barrel(0.055, 0.96, gunMetal, 0, 0.04, 1.66);
      holoOptic(0, 0.23, 0.56, gunDark);
      break;
    }

    case 'arauto_infernal': {
      // Unholy Hellbringer: white/slate sci-fi plasma LMG with 3 glowing plasma rings
      rifleGrip(gunPolymer, 0.26);
      box(0.24, 0.26, 0.48, gunWhite, 0, 0.0, -0.06);
      machinedBox(0.32, 0.32, 1.24, gunWhite, 0, 0.03, 0.62, gunDark);
      box(0.26, 0.16, 0.66, gunDark, 0, 0.06, 0.58);
      cyl(0.08, 0.095, 1.08, glow, 0, 0.04, 1.44, Math.PI / 2, 0, 0, 14);
      for (let i = 0; i < 3; i++) {
        torus(0.2, 0.04, glow, 0, 0.04, 1.12 + i * 0.24);
      }
      break;
    }

    // ==================== RIFLES DE PRECISÃO (4) ====================
    case 'rifle_precisao': {
      // L96A1 / AWM Sniper: olive thumbhole chassis, fluted long barrel, magnifying scope with lenses, bipod
      machinedBox(0.2, 0.26, 1.36, gunOlive, 0, 0.0, 0.52, gunDark);
      box(0.11, 0.22, 0.14, gunOlive, 0, -0.18, 0.24, 0.2);
      barrel(0.04, 1.46, gunMetal, 0, 0.05, 1.72);
      scopeOptic(0.072, 0.66, 0, 0.22, 0.62, gunDark);
      box(0.05, 0.28, 0.05, gunDark, -0.1, -0.14, 1.16, 0, 0, 0.35);
      box(0.05, 0.28, 0.05, gunDark, 0.1, -0.14, 1.16, 0, 0, -0.35);
      break;
    }

    case 'rifle_precisao_pesado_mk2': {
      // Barrett M82A1 .50 Cal: boxy heavy receiver, arrowhead tank brake, .50 mag, thermal optic
      rifleGrip(gunPolymer, 0.26);
      machinedBox(0.24, 0.28, 1.48, gunDark, 0, 0.02, 0.6, gunMetal);
      picatinnyRail(1.06, 0, 0.165, 0.62, gunMetal);
      box(0.16, 0.38, 0.28, gunMetal, 0, -0.24, 0.72);
      barrel(0.048, 1.56, gunMetal, 0, 0.05, 1.82);
      muzzleBrake(0.095, 0.24, gunChrome, 0, 0.05, 2.58);
      scopeOptic(0.082, 0.68, 0, 0.24, 0.66, gunDark);
      box(0.06, 0.34, 0.06, gunMetal, -0.12, -0.16, 1.32, 0, 0, 0.35);
      box(0.06, 0.34, 0.06, gunMetal, 0.12, -0.16, 1.32, 0, 0, -0.35);
      break;
    }

    case 'rifle_elite_mk2': {
      // Marksman Rifle Mk II (M39 EMR DMR): skeletal chassis, suppressor, ACOG optic
      rifleGrip(gunPolymer, 0.26);
      box(0.16, 0.22, 0.44, gunTan, 0, -0.02, -0.06);
      machinedBox(0.2, 0.24, 1.24, gunMetal, 0, 0.02, 0.56, gunDark);
      box(0.12, 0.36, 0.18, gunDark, 0, -0.22, 0.7, 0.14);
      suppressor(0.07, 0.76, gunDark, 0, 0.04, 1.56);
      scopeOptic(0.065, 0.46, 0, 0.21, 0.58, gunDark);
      break;
    }

    case 'fuzil_precisao': {
      // AI AXMC Precision Rifle: tan folding chassis, M-LOK rail, chrome bolt knob, long optic
      box(0.14, 0.22, 0.48, gunTan, 0, 0.0, -0.08);
      machinedBox(0.2, 0.24, 1.32, gunTan, 0, 0.02, 0.58, gunMetal);
      box(0.13, 0.3, 0.2, gunDark, 0, -0.2, 0.68);
      barrel(0.042, 1.48, gunDark, 0, 0.05, 1.74);
      scopeOptic(0.072, 0.62, 0, 0.22, 0.64, gunMetal);
      box(0.08, 0.06, 0.06, gunChrome, 0.12, 0.05, 0.42);
      cyl(0.028, 0.028, 0.06, gunChrome, 0.17, 0.05, 0.42);
      break;
    }

    case 'rifle_magnetico': {
      rifleGrip(gunPolymer, 0.26);
      box(0.16, 0.22, 0.48, gunDark, 0, -0.02, -0.06);
      machinedBox(0.22, 0.26, 1.28, gunMetal, 0, 0.02, 0.56, gunDark);
      box(0.12, 0.06, 1.48, glow, 0, 0.11, 1.44);
      box(0.12, 0.06, 1.48, glow, 0, -0.05, 1.44);
      scopeOptic(0.074, 0.62, 0, 0.23, 0.62, gunDark);
      break;
    }

    // ==================== ARMAS PESADAS & EXPLOSIVOS (10) ====================
    case 'lanca_foguetes': {
      // RPG-7: olive tube, flared rear venturi exhaust, wooden middle heatguard, bulbous RPG warhead
      rifleGrip(gunPolymer, 0.34);
      box(0.1, 0.24, 0.12, gunDark, 0, -0.18, 0.74);
      cyl(0.13, 0.13, 1.54, gunOlive, 0, 0.06, 0.54, Math.PI / 2, 0, 0, 16);
      cyl(0.13, 0.2, 0.26, gunMetal, 0, 0.06, -0.32, Math.PI / 2, 0, 0, 16);
      cyl(0.155, 0.155, 0.54, gunWood, 0, 0.06, 0.58, Math.PI / 2, 0, 0, 16);
      const coneBack = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.26, 16), gunRed);
      coneBack.rotation.x = -Math.PI / 2;
      coneBack.position.set(0, 0.06, 1.44);
      const coneTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 16), glow);
      coneTip.rotation.x = Math.PI / 2;
      coneTip.position.set(0, 0.06, 1.78);
      g.add(coneBack, coneTip);
      break;
    }

    case 'lanca_granadas': {
      // Milkor MGL-140: 6-shot revolving grenade cylinder, stub ribbed barrel, reflex sight
      rifleGrip(gunPolymer, 0.22);
      box(0.14, 0.18, 0.44, gunDark, 0, -0.02, -0.06);
      cyl(0.28, 0.28, 0.38, gunMetal, 0, 0.02, 0.54, Math.PI / 2, 0, 0, 14);
      cyl(0.13, 0.13, 0.72, gunDark, 0, 0.05, 1.06, Math.PI / 2, 0, 0, 14);
      cyl(0.1, 0.1, 0.02, gunBore, 0, 0.05, 1.425);
      torus(0.15, 0.04, glow, 0, 0.05, 1.42);
      holoOptic(0, 0.22, 0.96, gunDark);
      break;
    }

    case 'lanca_granadas_compacto': {
      // M79 "Thumper": wooden stock, break-action single 40mm barrel, leaf ladder sight
      box(0.17, 0.24, 0.56, gunWood, 0, -0.05, 0.16, 0.18);
      box(0.19, 0.18, 0.28, gunMetal, 0, 0.03, 0.48);
      cyl(0.125, 0.125, 0.62, gunDark, 0, 0.05, 0.88, Math.PI / 2, 0, 0, 16);
      cyl(0.1, 0.1, 0.02, gunBore, 0, 0.05, 1.195);
      torus(0.135, 0.028, glow, 0, 0.05, 1.18);
      box(0.08, 0.12, 0.08, gunChrome, 0, 0.18, 0.64);
      break;
    }

    case 'lanca_misseis_teleguiado': {
      // FIM-92 Stinger: boxy olive tube, optical seeker pod, IFF antenna, BCU battery
      rifleGrip(gunPolymer, 0.36);
      box(0.32, 0.32, 1.72, gunOlive, 0, 0.06, 0.62);
      box(0.34, 0.22, 0.42, gunDark, 0.06, 0.24, 1.24);
      box(0.12, 0.12, 0.06, gunGlass, 0.06, 0.24, 1.46);
      box(0.08, 0.08, 0.02, glow, 0.06, 0.24, 1.49);
      cyl(0.018, 0.018, 0.32, gunChrome, 0.16, 0.44, 1.3, 0, 0, -0.2);
      box(0.26, 0.2, 0.34, gunTan, 0, -0.14, 0.72);
      break;
    }

    case 'minigun': {
      // M134 Vulcan: motor housing, rear chainsaw grip, top bar, ammo drum, 6 spinning barrels
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.82, 16), gunDark);
      housing.rotation.x = Math.PI / 2;
      housing.position.z = 0.42;
      g.add(housing);
      box(0.14, 0.22, 0.28, gunMetal, 0, 0.04, -0.06);
      box(0.12, 0.06, 0.38, gunMetal, 0, 0.38, 0.48);
      box(0.08, 0.18, 0.08, gunDark, 0, 0.28, 0.32);
      box(0.08, 0.18, 0.08, gunDark, 0, 0.28, 0.64);
      cyl(0.25, 0.25, 0.34, gunBrass, -0.28, -0.18, 0.44, 0, 0, 0, 14);

      const sg = new THREE.Group();
      sg.name = 'spinBarrels';
      sg.position.z = 1.1;
      for (let b = 0; b < 6; b++) {
        const a = (Math.PI * 2 * b) / 6;
        const brl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.036, 1.04, 10),
          b % 2 === 0 ? gunGold : gunMetal,
        );
        brl.rotation.x = Math.PI / 2;
        brl.position.set(Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0);
        sg.add(brl);
      }
      const clampRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 18), glow);
      clampRing.position.z = 0.36;
      sg.add(clampRing);
      g.add(sg);
      spinGroup = sg;
      break;
    }

    case 'arauto_da_viuva': {
      // Widowmaker: white/dark sci-fi gatling housing, glowing energy drum, 6 spinning plasma barrels
      machinedBox(0.46, 0.48, 0.88, gunWhite, 0, 0.04, 0.42, gunDark);
      box(0.32, 0.34, 0.54, gunDark, 0, 0.14, 0.46);
      box(0.14, 0.08, 0.44, glow, 0, 0.38, 0.48);
      cyl(0.24, 0.24, 0.34, glow, -0.28, -0.18, 0.44, 0, 0, 0, 14);

      const sg = new THREE.Group();
      sg.name = 'spinBarrels';
      sg.position.z = 1.14;
      for (let b = 0; b < 6; b++) {
        const a = (Math.PI * 2 * b) / 6;
        const brl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.038, 1.08, 10),
          b % 2 === 0 ? glow : gunWhite,
        );
        brl.rotation.x = Math.PI / 2;
        brl.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0);
        sg.add(brl);
      }
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 18), gunWhite);
      r1.position.z = 0.18;
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 8, 18), glow);
      r2.position.z = 0.42;
      sg.add(r1, r2);
      g.add(sg);
      spinGroup = sg;
      break;
    }

    case 'canhao_eletrico': {
      // Electromagnetic Railgun: chunky capacitor rear, twin open-gap rails, glowing accelerator core
      rifleGrip(gunPolymer, 0.26);
      machinedBox(0.32, 0.32, 1.05, gunDark, 0, 0.02, 0.46, gunMetal);
      box(0.28, 0.16, 0.56, gunMetal, 0, 0.04, 0.48);
      box(0.14, 0.08, 1.38, glow, 0, 0.15, 1.36);
      box(0.14, 0.08, 1.38, glow, 0, -0.11, 1.36);
      box(0.08, 0.14, 0.9, gunChrome, 0, 0.02, 1.28);
      holoOptic(0, 0.24, 0.62, gunDark);
      break;
    }

    case 'lanca_fogos_artificio': {
      // Firework Launcher: red/white/blue striped launcher tube + cone firework warhead
      rifleGrip(gunPolymer, 0.32);
      cyl(0.21, 0.21, 0.52, gunRed, 0, 0.05, 0.26, Math.PI / 2, 0, 0, 16);
      cyl(0.21, 0.21, 0.52, gunWhite, 0, 0.05, 0.78, Math.PI / 2, 0, 0, 16);
      cyl(0.21, 0.21, 0.48, gunBlue, 0, 0.05, 1.28, Math.PI / 2, 0, 0, 16);
      const fwHead = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 14), glow);
      fwHead.rotation.x = Math.PI / 2;
      fwHead.position.set(0, 0.05, 1.72);
      g.add(fwHead);
      break;
    }

    case 'lanca_pem_compacto': {
      // Compact EMP Launcher (M320 GLM): compact launcher tube + glowing cyan EMP capacitor pod
      rifleGrip(gunPolymer, 0.26);
      machinedBox(0.22, 0.22, 0.78, gunDark, 0, 0.04, 0.48, gunMetal);
      cyl(0.13, 0.13, 0.64, gunMetal, 0, 0.06, 0.88, Math.PI / 2, 0, 0, 16);
      cyl(0.1, 0.1, 0.02, gunBore, 0, 0.06, 1.205);
      cyl(0.11, 0.11, 0.52, glow, 0, -0.13, 0.86, Math.PI / 2, 0, 0, 14);
      torus(0.15, 0.032, glow, 0, 0.06, 1.18);
      holoOptic(0, 0.19, 0.52, gunDark);
      break;
    }

    case 'admin_minigun': {
      // Owner Hyper-Minigun: twin golden drums, 8 spinning gold/energy barrels + dual clamp rings
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.37, 0.88, 16), gunDark);
      housing.rotation.x = Math.PI / 2;
      housing.position.z = 0.42;
      g.add(housing);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.56), glow);
      core.position.set(0, 0.14, 0.48);
      g.add(core);
      box(0.14, 0.08, 0.46, gunGold, 0, 0.42, 0.48);

      const drumL = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.34, 16), gunGold);
      drumL.position.set(-0.3, -0.18, 0.44);
      const drumR = drumL.clone();
      drumR.position.x = 0.3;
      g.add(drumL, drumR);

      const sg = new THREE.Group();
      sg.name = 'spinBarrels';
      sg.position.z = 1.24;
      for (let b = 0; b < 8; b++) {
        const a = (Math.PI * 2 * b) / 8;
        const brl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.038, 1.24, 10),
          b % 2 === 0 ? gunGold : glow,
        );
        brl.rotation.x = Math.PI / 2;
        brl.position.set(Math.cos(a) * 0.175, Math.sin(a) * 0.175, 0);
        sg.add(brl);
      }
      const c1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.048, 8, 18), glow);
      c1.position.z = 0.25;
      const c2 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 18), gunGold);
      c2.position.z = 0.52;
      sg.add(c1, c2);
      g.add(sg);
      spinGroup = sg;
      break;
    }

    case 'lanca_chamas': {
      rifleGrip(gunPolymer, 0.28);
      machinedBox(0.22, 0.22, 0.94, gunOrange, 0, 0.04, 0.48, gunDark);
      cyl(0.16, 0.16, 0.54, gunRed, 0, -0.18, 0.62, Math.PI / 2, 0, 0, 14);
      barrel(0.08, 0.72, gunMetal, 0, 0.05, 1.18);
      const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), glow);
      pilot.position.set(0, 0.05, 1.56);
      g.add(pilot);
      break;
    }

    // ==================== ARREMESSÁVEIS (7) ====================
    case 'bomba_adesiva': {
      // C4 brick with keypad, antenna & blinking crimson LED
      box(0.34, 0.16, 0.44, gunOlive, 0, 0.04, 0.52);
      box(0.36, 0.05, 0.1, gunDark, 0, 0.04, 0.42);
      box(0.36, 0.05, 0.1, gunDark, 0, 0.04, 0.64);
      box(0.16, 0.05, 0.18, gunDark, -0.04, 0.14, 0.52);
      box(0.06, 0.05, 0.06, glow, 0.09, 0.15, 0.46);
      cyl(0.014, 0.014, 0.24, gunChrome, 0.1, 0.22, 0.68, 0, 0, 0);
      break;
    }

    case 'granada_fragmentacao': {
      // M67 pineapple frag grenade
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), gunOlive);
      body.scale.set(0.92, 1.12, 0.92);
      body.position.set(0, 0.05, 0.54);
      g.add(body);
      cyl(0.07, 0.07, 0.12, gunDark, 0, 0.28, 0.54, 0, 0, 0, 10);
      box(0.06, 0.18, 0.06, gunYellow, 0.12, 0.2, 0.54, 0, 0, -0.35);
      torus(0.055, 0.012, gunChrome, -0.09, 0.29, 0.54, 0, Math.PI / 2);
      break;
    }

    case 'granada_fumaca': {
      // M18 Smoke canister
      cyl(0.13, 0.13, 0.42, gunMetal, 0, 0.06, 0.54, 0, 0, 0, 14);
      cyl(0.136, 0.136, 0.12, glow, 0, 0.06, 0.54, 0, 0, 0, 14);
      cyl(0.06, 0.06, 0.08, gunDark, 0, 0.3, 0.54, 0, 0, 0, 10);
      break;
    }

    case 'mina_proximidade': {
      // Flat octagonal proximity mine with glowing pulsing beacon center
      cyl(0.28, 0.32, 0.11, gunDark, 0, 0.0, 0.54, 0, 0, 0, 12);
      cyl(0.2, 0.24, 0.05, gunMetal, 0, 0.07, 0.54, 0, 0, 0, 12);
      cyl(0.065, 0.065, 0.05, glow, 0, 0.1, 0.54, 0, 0, 0, 10);
      break;
    }

    case 'coquetel_molotov': {
      // Glass bottle filled with amber fuel + glowing flaming cloth wick
      cyl(0.12, 0.13, 0.34, gunGlass, 0, 0.02, 0.54, 0, 0, 0, 12);
      cyl(0.105, 0.115, 0.22, gunOrange, 0, -0.02, 0.54, 0, 0, 0, 12);
      cyl(0.048, 0.08, 0.16, gunGlass, 0, 0.25, 0.54, 0, 0, 0, 10);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 10), glow);
      flame.position.set(0, 0.4, 0.54);
      g.add(flame);
      break;
    }

    case 'granada_pem': {
      // Cylindrical EMP pulse charge with cyan rings
      cyl(0.15, 0.15, 0.4, gunDark, 0, 0.06, 0.54, 0, 0, 0, 14);
      torus(0.16, 0.03, glow, 0, 0.14, 0.54, Math.PI / 2, 0);
      torus(0.16, 0.03, glow, 0, -0.02, 0.54, Math.PI / 2, 0);
      break;
    }

    case 'granada_cacho': {
      // Multi-bomblet cluster sphere
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12), gunDark);
      core.position.set(0, 0.05, 0.54);
      g.add(core);
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 2 * i) / 4;
        const sub = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), glow);
        sub.position.set(Math.cos(a) * 0.16, 0.05 + Math.sin(a) * 0.05, 0.54 + Math.sin(a) * 0.16);
        g.add(sub);
      }
      break;
    }

    default:
      return assertNever(id);
  }

  mergeStaticMeshesInGroup(g, spinGroup);
  if (spinGroup) {
    mergeStaticMeshesInGroup(spinGroup);
  }
  return { group: g, spinGroup };
}

let sharedEnemyWeaponKit: WeaponMaterialKit | null = null;
const enemyWeaponProtoCache = new Map<WeaponId, THREE.Group>();

function getSharedEnemyWeaponKit(): WeaponMaterialKit {
  if (sharedEnemyWeaponKit) return sharedEnemyWeaponKit;
  const glowCache = new Map<string, THREE.MeshStandardMaterial>();
  sharedEnemyWeaponKit = createWeaponMaterialKit({
    gunMetal: new THREE.MeshStandardMaterial({ color: 0x526176, metalness: 0.86, roughness: 0.24 }),
    gunDark: new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.3 }),
    gunGold: new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.18 }),
    gunWood: new THREE.MeshStandardMaterial({ color: 0x7c3a13, metalness: 0.08, roughness: 0.58 }),
    getGlowMat: (colorCss: string) => {
      let mat = glowCache.get(colorCss);
      if (!mat) {
        const hex = new THREE.Color(colorCss).getHex();
        mat = new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 1.35,
          metalness: 0.3,
          roughness: 0.25,
        });
        glowCache.set(colorCss, mat);
      }
      return mat;
    },
  });
  return sharedEnemyWeaponKit;
}

export function getCachedEnemyWeaponModel(weaponId: WeaponId): THREE.Group {
  let proto = enemyWeaponProtoCache.get(weaponId);
  if (!proto) {
    const def = WEAPONS.find((w) => w.id === weaponId) ?? WEAPONS[0];
    proto = buildWeapon3DModel(def, getSharedEnemyWeaponKit()).group;
    enemyWeaponProtoCache.set(weaponId, proto);
  }
  return proto.clone();
}

export function buildKratosWeapon3DModel(
  id: KratosWeaponId,
  level: number,
  mats: WeaponMaterialKit,
): THREE.Group {
  const g = new THREE.Group();
  const lvl = Math.max(1, Math.floor(level || 1));

  const {
    gunMetal,
    gunDark,
    gunGold,
    gunWood,
    gunChrome,
    gunRed,
    gunBrass,
    gunGlass,
  } = mats;

  const box = (
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };

  const cyl = (
    rt: number,
    rb: number,
    len: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = Math.PI / 2,
    ry = 0,
    rz = 0,
    segs = 12,
  ) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, len, segs), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };

  const torus = (
    r: number,
    tube: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
  ) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 16), mat);
    m.position.set(x, y, z);
    if (rx || ry) m.rotation.set(rx, ry, 0);
    g.add(m);
    return m;
  };

  if (id === 'leviathan_axe') {
    // Leviathan Axe (Nv 1..4 matching image_4efbef11.png + image_c9064cce.png)
    const frostGlow = mats.getGlowMat(lvl >= 4 ? '#7dd3fc' : lvl >= 3 ? '#38bdf8' : '#0284c7');
    const shaftMat = lvl >= 3 ? gunRed : gunWood;
    const collarMat = lvl >= 4 ? gunGold : lvl === 3 ? gunBrass : lvl === 2 ? gunChrome : gunDark;
    const bladeBodyMat = lvl >= 4 ? gunDark : lvl >= 2 ? gunMetal : gunDark;
    const edgeMat = lvl >= 4 ? frostGlow : gunChrome;
    const trimMat = lvl >= 4 ? gunGold : lvl === 3 ? gunBrass : gunChrome;

    // Curved ergonomic wooden/crimson haft (+Z forward)
    cyl(0.052, 0.058, 0.92, shaftMat, 0, 0.0, 0.42, Math.PI / 2, 0, 0, 12);
    cyl(0.056, 0.052, 0.62, shaftMat, 0, 0.04, 1.08, Math.PI / 2 - 0.12, 0, 0, 12);

    // Gripped leather wraps / dwarf metal ribs along shaft
    for (let i = 0; i < (lvl >= 3 ? 4 : 3); i++) {
      torus(0.06, 0.014, collarMat, 0, 0.01, 0.18 + i * 0.18);
    }

    // Evolved Pommel (Iron -> Wolf Silver -> Spiked Bronze -> Royal Gold)
    cyl(0.072, 0.085, 0.16, collarMat, 0, -0.02, -0.04, Math.PI / 2, 0, 0, 10);
    if (lvl >= 2) {
      box(0.085, 0.11, 0.12, collarMat, 0, -0.07, -0.1, 0.35);
    }
    if (lvl >= 4) {
      box(0.05, 0.16, 0.14, gunGold, 0, 0.04, 1.44); // crown finial at top of socket
    }

    // Axe head socket & cross-brace
    box(0.11, 0.16, 0.24, collarMat, 0, 0.07, 1.32);
    // Back poll spur
    box(0.07, 0.12, 0.18, bladeBodyMat, 0, 0.07, 1.18, -0.2);
    if (lvl >= 3) {
      box(0.04, 0.08, 0.14, trimMat, 0, 0.07, 1.12, -0.2);
    }

    // Main curved Axe Blade projecting +Y
    const bladeScale = 1 + (lvl - 1) * 0.14;
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0.06);
    bladeShape.lineTo(0.24 * bladeScale, 0.14 * bladeScale);
    bladeShape.quadraticCurveTo(0.56 * bladeScale, 0.34 * bladeScale, 0.66 * bladeScale, 0.56 * bladeScale);
    bladeShape.lineTo(0.42 * bladeScale, 0.68 * bladeScale);
    bladeShape.quadraticCurveTo(0.2 * bladeScale, 0.44 * bladeScale, -0.14, 0.2);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 1,
    });
    bladeGeo.center();
    const bladeMesh = new THREE.Mesh(bladeGeo, bladeBodyMat);
    bladeMesh.rotation.y = Math.PI / 2;
    bladeMesh.position.set(0, 0.33 * bladeScale, 1.36);
    g.add(bladeMesh);

    // Sharp frosted/silver cutting bevel edge & Nordic rune veins
    box(0.025, 0.54 * bladeScale, 0.065, edgeMat, 0, 0.44 * bladeScale, 1.62, 0.36);
    if (lvl >= 2) {
      box(0.062, 0.26 * bladeScale, 0.035, lvl >= 4 ? frostGlow : trimMat, 0, 0.34 * bladeScale, 1.44, 0.25);
      box(0.062, 0.032, 0.24 * bladeScale, lvl >= 4 ? frostGlow : trimMat, 0, 0.38 * bladeScale, 1.48, -0.35);
    }
    if (lvl >= 4) {
      // Iconic gold Nordic collar & glowing diamond frost crystals
      box(0.135, 0.18, 0.14, gunGold, 0, 0.08, 1.33);
      box(0.08, 0.08, 0.08, frostGlow, 0, 0.18, 1.34, Math.PI / 4, 0, Math.PI / 4);
    }
  } else if (id === 'blades_of_chaos') {
    // Blades of Chaos (Nv 1..5 matching image_ac91d0dc.png + image_92669d0c.png)
    const emberGlow = mats.getGlowMat(lvl >= 5 ? '#ff5518' : lvl >= 3 ? '#f97316' : '#dc2626');
    const guardMat = lvl >= 5 ? gunGold : lvl === 4 ? gunBrass : lvl === 3 ? gunBrass : lvl === 2 ? gunChrome : gunDark;
    const gripMat = lvl >= 4 ? gunDark : lvl >= 2 ? gunMetal : gunRed;

    // Hilt & Pommel ring for chains
    cyl(0.044, 0.048, 0.36, gripMat, 0, 0.0, 0.18, Math.PI / 2, 0, 0, 10);
    torus(0.068, 0.018, guardMat, 0, 0.0, -0.02, 0, Math.PI / 2);
    // Hanging chain links from pommel
    for (let c = 0; c < 4; c++) {
      torus(0.042, 0.012, gunChrome, 0, -0.06 - c * 0.075, -0.04, 0, c % 2 === 0 ? 0 : Math.PI / 2);
    }

    // Beast-claw / Serpentine Crossguard
    box(0.11, 0.26, 0.14, guardMat, 0, 0.04, 0.4);
    if (lvl >= 3) {
      torus(0.11, 0.026, guardMat, 0, -0.08, 0.42, 0, Math.PI / 2);
      // Glowing crimson jewel eye on guard
      box(0.125, 0.048, 0.048, emberGlow, 0, 0.08, 0.42);
    }

    // Iconic Broad Serrated Swept Chaos Blade (+Z forward)
    const bLen = 1.02 + (lvl - 1) * 0.06;
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, -0.11);
    bladeShape.lineTo(bLen * 0.82, -0.06);
    bladeShape.lineTo(bLen * 1.12, 0.22); // swept upturned point
    bladeShape.lineTo(bLen * 0.78, 0.19);
    bladeShape.lineTo(bLen * 0.68, 0.12);
    bladeShape.lineTo(bLen * 0.52, 0.18);
    bladeShape.lineTo(bLen * 0.4, 0.11);
    bladeShape.lineTo(bLen * 0.24, 0.17);
    bladeShape.lineTo(0, 0.13);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 1,
    });
    bladeGeo.center();
    const bladeMesh = new THREE.Mesh(bladeGeo, lvl >= 4 ? gunMetal : gunDark);
    bladeMesh.rotation.y = -Math.PI / 2;
    bladeMesh.position.set(0, 0.05, 0.96);
    g.add(bladeMesh);

    // Polished/serrated silver-chrome edge trim & glowing magma runes
    box(0.022, 0.045, bLen * 0.85, gunChrome, 0, -0.075, 0.92);
    if (lvl >= 2) {
      box(0.052, 0.024, bLen * 0.65, emberGlow, 0, 0.03, 0.92);
    }
    if (lvl >= 4) {
      box(0.054, 0.02, 0.24, emberGlow, 0, 0.08, 0.88, 0.45);
      box(0.054, 0.02, 0.24, emberGlow, 0, 0.08, 1.12, -0.45);
    }
  } else if (id === 'draupnir_spear') {
    // Draupnir Spear (Nv 1..4 matching image_d83a19f0.png + image_86c1ae12.png)
    const windGlow = mats.getGlowMat(lvl >= 4 ? '#fef08a' : '#f59e0b');
    const shaftMat = lvl >= 4 ? gunGold : lvl === 3 ? gunBrass : lvl === 2 ? gunChrome : gunBrass;
    const tipTrimMat = lvl >= 4 ? gunGold : lvl === 3 ? gunBrass : gunChrome;

    // Long slender spear shaft extending behind & far ahead
    cyl(0.032, 0.036, 2.35, shaftMat, 0, 0.02, 0.72, Math.PI / 2, 0, 0, 12);
    // Butt spike finial
    const butt = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 8), tipTrimMat);
    butt.rotation.x = -Math.PI / 2;
    butt.position.set(0, 0.02, -0.48);
    g.add(butt);

    // Crimson Spartan pennant below collar (gaining gold meander border on Nv 3+)
    box(0.018, 0.24, 0.44, gunRed, 0, -0.11, 1.05);
    if (lvl >= 3) {
      box(0.022, 0.04, 0.44, gunGold, 0, -0.21, 1.05);
    }

    // Ornate spearhead collar & ruby gem
    box(0.09, 0.14, 0.14, tipTrimMat, 0, 0.02, 1.56);
    box(0.1, 0.055, 0.055, gunRed, 0, 0.02, 1.6);

    // Double-edged spearhead leaf
    const tipBody = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.62, 4), gunChrome);
    tipBody.scale.set(0.32, 1, 1.15);
    tipBody.rotation.x = Math.PI / 2;
    tipBody.position.set(0, 0.02, 1.94);
    g.add(tipBody);

    // Central gold/wind fuller ridge
    box(0.042, 0.024, 0.44, lvl >= 4 ? windGlow : tipTrimMat, 0, 0.02, 1.84);
    if (lvl >= 2) {
      torus(0.048, 0.012, gunGold, 0, 0.02, 1.34); // Draupnir duplicating ring!
    }
  } else {
    // Blade of Olympus (Nv 1..4 matching image_55a01c29.png + image_edae6b63.png)
    const olympusGlow = mats.getGlowMat(lvl >= 4 ? '#e0f2fe' : lvl >= 3 ? '#7dd3fc' : '#38bdf8');
    const guardMat = lvl >= 3 ? gunGold : gunBrass;
    const widthScale = 1 + (lvl - 1) * 0.12;

    // Sculpted bronze/gold grip + glowing celestial pommel crystal
    cyl(0.042, 0.046, 0.38, gunBrass, 0, 0, 0.18, Math.PI / 2, 0, 0, 10);
    box(0.085, 0.085, 0.1, olympusGlow, 0, 0, -0.02, Math.PI / 4, 0, Math.PI / 4);

    // Ornate Horned Olympus Crossguard with glowing blue core gems
    box(0.12, 0.42 * widthScale, 0.22, guardMat, 0, 0, 0.46);
    box(0.08, 0.56 * widthScale, 0.12, gunGold, 0, 0, 0.52);
    [-0.12, 0, 0.12].forEach((gy) => {
      box(0.135, 0.055, 0.055, olympusGlow, 0, gy, 0.48);
    });

    // Bronze/Gold inner tapered broadsword spine
    box(0.046, 0.11 * widthScale, 1.24, guardMat, 0, 0, 1.16);

    // Luminous Celestial Sky-Blue / White Energy Blade Wings
    box(0.026, 0.24 * widthScale, 1.34, olympusGlow, 0, 0, 1.22);
    // Tapered sharp energy tip
    const tipCone = new THREE.Mesh(new THREE.ConeGeometry(0.135 * widthScale, 0.42, 4), olympusGlow);
    tipCone.scale.set(0.28, 1, 1);
    tipCone.rotation.x = Math.PI / 2;
    tipCone.position.set(0, 0, 2.04);
    g.add(tipCone);

    if (lvl >= 3) {
      // Radiant celestial energy aura halo along the blade
      box(0.068, 0.28 * widthScale, 1.28, gunGlass, 0, 0, 1.26);
    }
  }

  mergeStaticMeshesInGroup(g);
  return g;
}

