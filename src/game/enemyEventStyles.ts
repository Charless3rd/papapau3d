import * as THREE from 'three';

export type EnemyPropKind =
  | 'santa_hat'
  | 'pumpkin_spooky'
  | 'party_tophat'
  | 'carnival_plume'
  | 'straw_hat'
  | 'bunny_ears'
  | 'propeller_cap'
  | 'brazil_crest'
  | 'laurel_crown'
  | 'beach_gear'
  | 'sakura_bloom'
  | 'cyber_visor'
  | 'pirate_tricorn'
  | 'samurai_kabuto'
  | 'pharaoh_nemes'
  | 'dino_spikes'
  | 'zombie_bio'
  | 'ice_crown'
  | 'demon_horns'
  | 'viking_helm'
  | 'spartan_plume'
  | 'brass_goggles'
  | 'trident_crest'
  | 'knight_visor';

export interface EnemyEventStyle {
  primaryHex: number;
  secondaryHex: number;
  emissiveHex: number;
  emissiveIntensity: number;
  propKind: EnemyPropKind;
}

export const ENEMY_EVENT_STYLES: Record<string, EnemyEventStyle> = {
  // Festive & Holidays
  natal: {
    primaryHex: 0xdc2626,
    secondaryHex: 0xf8fafc,
    emissiveHex: 0x38bdf8,
    emissiveIntensity: 0.35,
    propKind: 'santa_hat',
  },
  halloween: {
    primaryHex: 0xf97316,
    secondaryHex: 0x581c87,
    emissiveHex: 0xfb923c,
    emissiveIntensity: 0.5,
    propKind: 'pumpkin_spooky',
  },
  dia_mortos: {
    primaryHex: 0xa855f7,
    secondaryHex: 0xf97316,
    emissiveHex: 0xe879f9,
    emissiveIntensity: 0.5,
    propKind: 'pumpkin_spooky',
  },
  ano_novo: {
    primaryHex: 0xfacc15,
    secondaryHex: 0x1e1b4b,
    emissiveHex: 0xfef08a,
    emissiveIntensity: 0.45,
    propKind: 'party_tophat',
  },
  proclamacao: {
    primaryHex: 0x1d4ed8,
    secondaryHex: 0xfacc15,
    emissiveHex: 0x93c5fd,
    emissiveIntensity: 0.35,
    propKind: 'party_tophat',
  },
  carnaval: {
    primaryHex: 0xe879f9,
    secondaryHex: 0x22d3ee,
    emissiveHex: 0xf0abfc,
    emissiveIntensity: 0.5,
    propKind: 'carnival_plume',
  },
  reino_doce: {
    primaryHex: 0xf472b6,
    secondaryHex: 0x5eead4,
    emissiveHex: 0xfde047,
    emissiveIntensity: 0.4,
    propKind: 'carnival_plume',
  },
  sao_joao: {
    primaryHex: 0xea580c,
    secondaryHex: 0xfacc15,
    emissiveHex: 0xfb923c,
    emissiveIntensity: 0.4,
    propKind: 'straw_hat',
  },
  faroeste_sertanejo: {
    primaryHex: 0xb45309,
    secondaryHex: 0xfbbf24,
    emissiveHex: 0xf59e0b,
    emissiveIntensity: 0.3,
    propKind: 'straw_hat',
  },
  pascoa: {
    primaryHex: 0xf472b6,
    secondaryHex: 0x34d399,
    emissiveHex: 0xf9a8d4,
    emissiveIntensity: 0.38,
    propKind: 'bunny_ears',
  },
  dia_criancas: {
    primaryHex: 0x38bdf8,
    secondaryHex: 0xfacc15,
    emissiveHex: 0xf472b6,
    emissiveIntensity: 0.42,
    propKind: 'propeller_cap',
  },
  independencia: {
    primaryHex: 0x16a34a,
    secondaryHex: 0xfacc15,
    emissiveHex: 0x4ade80,
    emissiveIntensity: 0.38,
    propKind: 'brazil_crest',
  },
  copa: {
    primaryHex: 0xfacc15,
    secondaryHex: 0x16a34a,
    emissiveHex: 0xfde047,
    emissiveIntensity: 0.42,
    propKind: 'brazil_crest',
  },
  olimpiadas_ouro: {
    primaryHex: 0xeab308,
    secondaryHex: 0x1d4ed8,
    emissiveHex: 0xfef08a,
    emissiveIntensity: 0.46,
    propKind: 'laurel_crown',
  },
  consciencia_negra: {
    primaryHex: 0xd97706,
    secondaryHex: 0x16a34a,
    emissiveHex: 0xfbbf24,
    emissiveIntensity: 0.4,
    propKind: 'laurel_crown',
  },
  gold: {
    primaryHex: 0xfacc15,
    secondaryHex: 0x78350f,
    emissiveHex: 0xfef08a,
    emissiveIntensity: 0.5,
    propKind: 'laurel_crown',
  },
  verao_praia: {
    primaryHex: 0x0ea5e9,
    secondaryHex: 0xfacc15,
    emissiveHex: 0x2dd4bf,
    emissiveIntensity: 0.35,
    propKind: 'beach_gear',
  },
  sakura_primavera: {
    primaryHex: 0xf472b6,
    secondaryHex: 0xfbcfe8,
    emissiveHex: 0xf9a8d4,
    emissiveIntensity: 0.44,
    propKind: 'sakura_bloom',
  },
  emerald: {
    primaryHex: 0x10b981,
    secondaryHex: 0x34d399,
    emissiveHex: 0x6ee7b7,
    emissiveIntensity: 0.42,
    propKind: 'sakura_bloom',
  },
  cyberpunk_futuro: {
    primaryHex: 0x06b6d4,
    secondaryHex: 0xe879f9,
    emissiveHex: 0x22d3ee,
    emissiveIntensity: 0.65,
    propKind: 'cyber_visor',
  },
  neon: {
    primaryHex: 0xd946ef,
    secondaryHex: 0x22d3ee,
    emissiveHex: 0xe879f9,
    emissiveIntensity: 0.62,
    propKind: 'cyber_visor',
  },
  invasao_alien: {
    primaryHex: 0x22c55e,
    secondaryHex: 0x7e22ce,
    emissiveHex: 0x4ade80,
    emissiveIntensity: 0.62,
    propKind: 'cyber_visor',
  },
  cosmic: {
    primaryHex: 0x6366f1,
    secondaryHex: 0x38bdf8,
    emissiveHex: 0x818cf8,
    emissiveIntensity: 0.55,
    propKind: 'cyber_visor',
  },
  piratas_cayo: {
    primaryHex: 0x0f766e,
    secondaryHex: 0xfacc15,
    emissiveHex: 0x2dd4bf,
    emissiveIntensity: 0.35,
    propKind: 'pirate_tricorn',
  },
  samurai_dojo: {
    primaryHex: 0xdc2626,
    secondaryHex: 0xfbbf24,
    emissiveHex: 0xf87171,
    emissiveIntensity: 0.45,
    propKind: 'samurai_kabuto',
  },
  velho_egito: {
    primaryHex: 0xd97706,
    secondaryHex: 0x0284c7,
    emissiveHex: 0xfde047,
    emissiveIntensity: 0.42,
    propKind: 'pharaoh_nemes',
  },
  era_dinossauros: {
    primaryHex: 0x15803d,
    secondaryHex: 0xf97316,
    emissiveHex: 0xf59e0b,
    emissiveIntensity: 0.45,
    propKind: 'dino_spikes',
  },
  apocalipse_zumbi: {
    primaryHex: 0x4d7c0f,
    secondaryHex: 0xef4444,
    emissiveHex: 0xa3e635,
    emissiveIntensity: 0.55,
    propKind: 'zombie_bio',
  },
  toxic: {
    primaryHex: 0x65a30d,
    secondaryHex: 0x18181b,
    emissiveHex: 0xa3e635,
    emissiveIntensity: 0.6,
    propKind: 'zombie_bio',
  },
  mundo_gelo: {
    primaryHex: 0x38bdf8,
    secondaryHex: 0xf0f9ff,
    emissiveHex: 0x7dd3fc,
    emissiveIntensity: 0.48,
    propKind: 'ice_crown',
  },
  arctic: {
    primaryHex: 0x0284c7,
    secondaryHex: 0xe0f2fe,
    emissiveHex: 0xbae6fd,
    emissiveIntensity: 0.46,
    propKind: 'ice_crown',
  },
  eclipse: {
    primaryHex: 0x7f1d1d,
    secondaryHex: 0x09090b,
    emissiveHex: 0xef4444,
    emissiveIntensity: 0.62,
    propKind: 'demon_horns',
  },
  blood: {
    primaryHex: 0x991b1b,
    secondaryHex: 0x18181b,
    emissiveHex: 0xf87171,
    emissiveIntensity: 0.58,
    propKind: 'demon_horns',
  },
  sunset: {
    primaryHex: 0xea580c,
    secondaryHex: 0xfde047,
    emissiveHex: 0xfb923c,
    emissiveIntensity: 0.44,
    propKind: 'demon_horns',
  },
  grecia_olimpo: {
    primaryHex: 0xfef9c3,
    secondaryHex: 0xfacc15,
    emissiveHex: 0xfde047,
    emissiveIntensity: 0.5,
    propKind: 'laurel_crown',
  },
  grecia: {
    primaryHex: 0xfef9c3,
    secondaryHex: 0xfacc15,
    emissiveHex: 0xfde047,
    emissiveIntensity: 0.5,
    propKind: 'laurel_crown',
  },
  mitologia_nordica: {
    primaryHex: 0x334155,
    secondaryHex: 0x38bdf8,
    emissiveHex: 0x7dd3fc,
    emissiveIntensity: 0.54,
    propKind: 'viking_helm',
  },
  nordico: {
    primaryHex: 0x334155,
    secondaryHex: 0x38bdf8,
    emissiveHex: 0x7dd3fc,
    emissiveIntensity: 0.54,
    propKind: 'viking_helm',
  },
  roma_imperio: {
    primaryHex: 0xdc2626,
    secondaryHex: 0xfacc15,
    emissiveHex: 0xf97316,
    emissiveIntensity: 0.45,
    propKind: 'spartan_plume',
  },
  roma: {
    primaryHex: 0xdc2626,
    secondaryHex: 0xfacc15,
    emissiveHex: 0xf97316,
    emissiveIntensity: 0.45,
    propKind: 'spartan_plume',
  },
  steampunk_vapor: {
    primaryHex: 0xb45309,
    secondaryHex: 0x78350f,
    emissiveHex: 0x22d3ee,
    emissiveIntensity: 0.55,
    propKind: 'brass_goggles',
  },
  steampunk: {
    primaryHex: 0xb45309,
    secondaryHex: 0x78350f,
    emissiveHex: 0x22d3ee,
    emissiveIntensity: 0.55,
    propKind: 'brass_goggles',
  },
  atlantida_abismo: {
    primaryHex: 0x0f766e,
    secondaryHex: 0xfacc15,
    emissiveHex: 0x2dd4bf,
    emissiveIntensity: 0.58,
    propKind: 'trident_crest',
  },
  atlantida: {
    primaryHex: 0x0f766e,
    secondaryHex: 0xfacc15,
    emissiveHex: 0x2dd4bf,
    emissiveIntensity: 0.58,
    propKind: 'trident_crest',
  },
  era_medieval: {
    primaryHex: 0x64748b,
    secondaryHex: 0xf97316,
    emissiveHex: 0xfbbf24,
    emissiveIntensity: 0.48,
    propKind: 'knight_visor',
  },
  medieval: {
    primaryHex: 0x64748b,
    secondaryHex: 0xf97316,
    emissiveHex: 0xfbbf24,
    emissiveIntensity: 0.48,
    propKind: 'knight_visor',
  },
};

export function getEnemyEventStyle(themeKey: string | null | undefined): EnemyEventStyle | null {
  if (!themeKey || themeKey === 'night') return null;
  return ENEMY_EVENT_STYLES[themeKey] ?? null;
}

const cosmeticProtoCache = new Map<string, THREE.Group>();

export function createEnemyEventCosmeticGroup(style: EnemyEventStyle): THREE.Group {
  const cacheKey = `${style.propKind}_${style.primaryHex}_${style.secondaryHex}_${style.emissiveHex}`;
  const cached = cosmeticProtoCache.get(cacheKey);
  if (cached) {
    return cached.clone();
  }

  const g = new THREE.Group();
  const primaryMat = new THREE.MeshStandardMaterial({
    color: style.primaryHex,
    roughness: 0.42,
    metalness: 0.18,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: style.secondaryHex,
    roughness: 0.36,
    metalness: 0.24,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: style.emissiveHex,
    emissive: style.emissiveHex,
    emissiveIntensity: 0.9,
    roughness: 0.08,
    metalness: 0.3,
    envMapIntensity: 1.35,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: style.emissiveHex,
    emissive: style.emissiveHex,
    emissiveIntensity: 1.45,
    roughness: 0.22,
  });

  switch (style.propKind) {
    case 'santa_hat': {
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.12, 10, 20), secondaryMat);
      brim.rotation.x = Math.PI / 2;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.72, 14), primaryMat);
      cone.position.y = 0.34;
      cone.rotation.z = -0.16;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 10), primaryMat);
      tip.position.set(0.16, 0.72, 0);
      tip.rotation.z = -0.78;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 10), secondaryMat);
      pom.position.set(0.32, 0.78, 0);
      g.add(brim, cone, tip, pom);
      break;
    }
    case 'pumpkin_spooky': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 10), primaryMat);
      cap.scale.set(1.18, 0.78, 1.18);
      cap.position.y = 0.22;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.3, 8), secondaryMat);
      stem.position.y = 0.58;
      stem.rotation.z = 0.15;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 8, 20), glowMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.16;
      g.add(cap, stem, ring);
      break;
    }
    case 'party_tophat': {
      const brimProfile = [
        new THREE.Vector2(0.36, 0),
        new THREE.Vector2(0.54, -0.02),
        new THREE.Vector2(0.64, 0.03),
      ];
      const brim = new THREE.Mesh(new THREE.LatheGeometry(brimProfile, 20), secondaryMat);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.74, 16), primaryMat);
      hat.position.y = 0.38;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.38, 0.14, 16), glowMat);
      band.position.y = 0.16;
      g.add(brim, hat, band);
      break;
    }
    case 'carnival_plume': {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.09, 10, 20), glowMat);
      band.rotation.x = Math.PI / 2;
      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glassMat);
      jewel.position.set(0, 0.12, 0.44);
      g.add(band, jewel);
      for (let i = -3; i <= 3; i++) {
        const feather = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.84 - Math.abs(i) * 0.06, 7),
          i % 2 === 0 ? primaryMat : secondaryMat,
        );
        feather.scale.set(1.0, 1.0, 0.35);
        feather.position.set(i * 0.13, 0.44 - Math.abs(i) * 0.05, -0.05);
        feather.rotation.z = -i * 0.2;
        g.add(feather);
      }
      break;
    }
    case 'straw_hat': {
      const brimProfile = [
        new THREE.Vector2(0.42, 0.0),
        new THREE.Vector2(0.66, -0.04),
        new THREE.Vector2(0.8, 0.03),
      ];
      const brim = new THREE.Mesh(new THREE.LatheGeometry(brimProfile, 22), secondaryMat);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.46, 16), secondaryMat);
      crown.position.y = 0.24;
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.43, 0.12, 16), primaryMat);
      ribbon.position.y = 0.12;
      g.add(brim, crown, ribbon);
      break;
    }
    case 'bunny_ears': {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 8, 18), secondaryMat);
      band.rotation.x = Math.PI / 2;
      g.add(band);
      [-0.2, 0.2].forEach((ex, idx) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.54, 6, 10), primaryMat);
        ear.scale.set(1, 1, 0.55);
        ear.position.set(ex, 0.44, 0);
        ear.rotation.z = idx === 0 ? 0.18 : -0.18;
        const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.38, 4, 8), glowMat);
        inner.scale.set(1, 1, 0.4);
        inner.position.set(ex, 0.44, 0.05);
        inner.rotation.z = ear.rotation.z;
        g.add(ear, inner);
      });
      break;
    }
    case 'propeller_cap': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.44, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        primaryMat,
      );
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 14, 1, false, -0.9, 1.8), secondaryMat);
      visor.position.set(0, 0.04, 0.12);
      visor.rotation.x = 0.15;
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 8), glowMat);
      pin.position.y = 0.52;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.13), secondaryMat);
      blade.position.y = 0.62;
      g.add(dome, visor, pin, blade);
      break;
    }
    case 'brazil_crest': {
      const helm = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        primaryMat,
      );
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.74), secondaryMat);
      fin.position.y = 0.46;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
      star.position.set(0, 0.46, 0.42);
      g.add(helm, fin, star);
      break;
    }
    case 'laurel_crown': {
      const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 8, 20), primaryMat);
      wreath.rotation.x = Math.PI / 2;
      wreath.position.y = 0.08;
      g.add(wreath);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const leaf = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), glowMat);
        leaf.scale.set(0.8, 1.4, 0.6);
        leaf.position.set(Math.cos(a) * 0.46, 0.22, Math.sin(a) * 0.46);
        leaf.rotation.y = -a;
        g.add(leaf);
      }
      break;
    }
    case 'beach_gear': {
      const brimProfile = [
        new THREE.Vector2(0.4, 0),
        new THREE.Vector2(0.64, -0.04),
        new THREE.Vector2(0.75, 0.02),
      ];
      const hatBrim = new THREE.Mesh(new THREE.LatheGeometry(brimProfile, 20), secondaryMat);
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.34, 14), primaryMat);
      dome.position.y = 0.18;
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.16), glassMat);
      shades.position.set(0, -0.22, 0.4);
      g.add(hatBrim, dome, shades);
      break;
    }
    case 'sakura_bloom': {
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.06, 8, 20), primaryMat);
      crown.rotation.x = Math.PI / 2;
      g.add(crown);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), i % 2 === 0 ? secondaryMat : glowMat);
        blossom.scale.set(1.25, 0.55, 1.25);
        blossom.position.set(Math.cos(a) * 0.44, 0.14, Math.sin(a) * 0.44);
        g.add(blossom);
      }
      break;
    }
    case 'cyber_visor': {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 8, 22), glowMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.26;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.2, 0.24), glassMat);
      visor.position.set(0, -0.22, 0.38);
      [-0.24, 0.24].forEach((ax) => {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.5, 8), secondaryMat);
        ant.position.set(ax, 0.32, 0);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), glowMat);
        tip.position.set(ax, 0.58, 0);
        g.add(ant, tip);
      });
      g.add(halo, visor);
      break;
    }
    case 'pirate_tricorn': {
      const tricornMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.58 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 0.32, 3), tricornMat);
      base.position.y = 0.18;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), tricornMat);
      dome.position.y = 0.2;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 8, 16), secondaryMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.24;
      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
      emblem.position.set(0, 0.24, 0.46);
      g.add(base, dome, trim, emblem);
      break;
    }
    case 'samurai_kabuto': {
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), primaryMat);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.68, 0.26, 12, 1, true), primaryMat);
      skirt.position.y = 0.04;
      [-0.28, 0.28].forEach((hx, idx) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.58, 5), secondaryMat);
        horn.position.set(hx, 0.48, 0.34);
        horn.rotation.z = idx === 0 ? 0.52 : -0.52;
        g.add(horn);
      });
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
      gem.position.set(0, 0.36, 0.46);
      g.add(bowl, skirt, gem);
      break;
    }
    case 'pharaoh_nemes': {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.56, 10), primaryMat);
      crown.position.y = 0.26;
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.22), secondaryMat);
      wingL.position.set(-0.46, 0.02, 0.14);
      wingL.rotation.z = 0.2;
      const wingR = wingL.clone();
      wingR.position.x = 0.46;
      wingR.rotation.z = -0.2;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.47, 0.14, 10), secondaryMat);
      band.position.y = 0.12;
      const cobra = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
      cobra.position.set(0, 0.36, 0.46);
      g.add(crown, wingL, wingR, band, cobra);
      break;
    }
    case 'dino_spikes': {
      for (let i = 0; i < 4; i++) {
        const plate = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.52, 5),
          i % 2 === 0 ? primaryMat : glowMat,
        );
        plate.position.set(0, 0.26 - i * 0.12, 0.22 - i * 0.28);
        plate.rotation.x = -0.35 * i;
        g.add(plate);
      }
      break;
    }
    case 'zombie_bio': {
      for (let i = 0; i < 4; i++) {
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat);
        crystal.scale.set(0.65, 1.9, 0.65);
        crystal.position.set((i - 1.5) * 0.22, 0.24, (i % 2 === 0 ? 0.12 : -0.14));
        crystal.rotation.z = (i - 1.5) * 0.32;
        g.add(crystal);
      }
      break;
    }
    case 'ice_crown': {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 6, 16), primaryMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.04;
      g.add(band);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.64, 5), i % 2 === 0 ? glassMat : glowMat);
        spire.position.set(Math.cos(a) * 0.36, 0.28, Math.sin(a) * 0.36);
        g.add(spire);
      }
      break;
    }
    case 'demon_horns': {
      [-0.28, 0.28].forEach((hx, idx) => {
        const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.45, 8), glowMat);
        hornBase.position.set(hx, 0.24, 0.08);
        hornBase.rotation.z = idx === 0 ? 0.52 : -0.52;
        const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 7), glowMat);
        hornTip.position.set(hx * 1.48, 0.54, 0.16);
        hornTip.rotation.z = idx === 0 ? 0.15 : -0.15;
        g.add(hornBase, hornTip);
      });
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 20), primaryMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.18;
      g.add(halo);
      break;
    }
    case 'viking_helm': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        primaryMat,
      );
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 8, 18), secondaryMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.04;
      [-0.36, 0.36].forEach((hx, idx) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 8), glassMat);
        horn.position.set(hx * 1.18, 0.34, 0);
        horn.rotation.z = idx === 0 ? 0.72 : -0.72;
        g.add(horn);
      });
      g.add(dome, band);
      break;
    }
    case 'spartan_plume': {
      const bowl = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        secondaryMat,
      );
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.78), primaryMat);
      crest.position.set(0, 0.52, -0.04);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), glowMat);
      gem.position.set(0, 0.24, 0.46);
      g.add(bowl, crest, gem);
      break;
    }
    case 'brass_goggles': {
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.38, 0.54, 14), secondaryMat);
      hat.position.y = 0.3;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 16), primaryMat);
      brim.position.y = 0.06;
      [-0.18, 0.18].forEach((lx) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 14), primaryMat);
        rim.position.set(lx, 0.16, 0.42);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12), glassMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(lx, 0.16, 0.42);
        g.add(rim, lens);
      });
      g.add(hat, brim);
      break;
    }
    case 'trident_crest': {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 8, 18), secondaryMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.08;
      [-0.18, 0, 0.18].forEach((px, idx) => {
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.065, idx === 1 ? 0.66 : 0.48, 6), glowMat);
        prong.position.set(px, idx === 1 ? 0.48 : 0.38, 0.34);
        g.add(prong);
      });
      g.add(band);
      break;
    }
    case 'knight_visor': {
      const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.62, 10), primaryMat);
      helm.position.y = 0.22;
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.18), glowMat);
      slit.position.set(0, 0.16, 0.38);
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 8), secondaryMat);
      plume.position.set(0, 0.62, -0.05);
      plume.rotation.x = -0.35;
      g.add(helm, slit, plume);
      break;
    }
  }

  cosmeticProtoCache.set(cacheKey, g);
  return g.clone();
}
