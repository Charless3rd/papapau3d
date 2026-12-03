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
  | 'demon_horns';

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
};

export function getEnemyEventStyle(themeKey: string | null | undefined): EnemyEventStyle | null {
  if (!themeKey || themeKey === 'night') return null;
  return ENEMY_EVENT_STYLES[themeKey] ?? null;
}

export function createEnemyEventCosmeticGroup(style: EnemyEventStyle): THREE.Group {
  const g = new THREE.Group();
  const primaryMat = new THREE.MeshStandardMaterial({
    color: style.primaryHex,
    roughness: 0.45,
    metalness: 0.15,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: style.secondaryHex,
    roughness: 0.4,
    metalness: 0.2,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: style.emissiveHex });

  switch (style.propKind) {
    case 'santa_hat': {
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.12, 8, 16), secondaryMat);
      brim.rotation.x = Math.PI / 2;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.92, 10), primaryMat);
      cone.position.y = 0.44;
      cone.rotation.z = -0.18;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), secondaryMat);
      pom.position.set(0.14, 0.9, 0);
      g.add(brim, cone, pom);
      break;
    }
    case 'pumpkin_spooky': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.44, 10, 8), primaryMat);
      cap.scale.set(1.15, 0.78, 1.15);
      cap.position.y = 0.22;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.28, 6), secondaryMat);
      stem.position.y = 0.58;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 6, 16), glowMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.16;
      g.add(cap, stem, ring);
      break;
    }
    case 'party_tophat': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 14), secondaryMat);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.72, 12), primaryMat);
      hat.position.y = 0.38;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.14, 12), glowMat);
      band.position.y = 0.16;
      g.add(brim, hat, band);
      break;
    }
    case 'carnival_plume': {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.09, 8, 16), glowMat);
      band.rotation.x = Math.PI / 2;
      g.add(band);
      for (let i = -2; i <= 2; i++) {
        const feather = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.78, 6),
          i % 2 === 0 ? primaryMat : secondaryMat,
        );
        feather.position.set(i * 0.17, 0.42 - Math.abs(i) * 0.06, -0.05);
        feather.rotation.z = -i * 0.24;
        g.add(feather);
      }
      break;
    }
    case 'straw_hat': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.07, 16), secondaryMat);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.45, 12), secondaryMat);
      crown.position.y = 0.24;
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.43, 0.12, 12), primaryMat);
      ribbon.position.y = 0.12;
      g.add(brim, crown, ribbon);
      break;
    }
    case 'bunny_ears': {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 14), secondaryMat);
      band.rotation.x = Math.PI / 2;
      g.add(band);
      [-0.2, 0.2].forEach((ex, idx) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.52, 6, 8), primaryMat);
        ear.position.set(ex, 0.42, 0);
        ear.rotation.z = idx === 0 ? 0.18 : -0.18;
        const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.36, 4, 6), glowMat);
        inner.position.set(ex, 0.42, 0.06);
        inner.rotation.z = ear.rotation.z;
        g.add(ear, inner);
      });
      break;
    }
    case 'propeller_cap': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.44, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        primaryMat,
      );
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.36), secondaryMat);
      visor.position.set(0, 0.04, 0.42);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 6), glowMat);
      pin.position.y = 0.52;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 0.13), secondaryMat);
      blade.position.y = 0.62;
      g.add(dome, visor, pin, blade);
      break;
    }
    case 'brazil_crest': {
      const helm = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
        primaryMat,
      );
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.72), secondaryMat);
      fin.position.y = 0.46;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
      star.position.set(0, 0.46, 0.42);
      g.add(helm, fin, star);
      break;
    }
    case 'laurel_crown': {
      const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.09, 8, 18), primaryMat);
      wreath.rotation.x = Math.PI / 2;
      wreath.position.y = 0.08;
      g.add(wreath);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const leaf = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
        leaf.position.set(Math.cos(a) * 0.46, 0.22, Math.sin(a) * 0.46);
        g.add(leaf);
      }
      break;
    }
    case 'beach_gear': {
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.06, 14), secondaryMat);
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.34, 12), primaryMat);
      dome.position.y = 0.18;
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.16), glowMat);
      shades.position.set(0, -0.22, 0.4);
      g.add(hatBrim, dome, shades);
      break;
    }
    case 'sakura_bloom': {
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.06, 8, 16), primaryMat);
      crown.rotation.x = Math.PI / 2;
      g.add(crown);
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5;
        const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), i % 2 === 0 ? secondaryMat : glowMat);
        blossom.scale.set(1.2, 0.6, 1.2);
        blossom.position.set(Math.cos(a) * 0.44, 0.14, Math.sin(a) * 0.44);
        g.add(blossom);
      }
      break;
    }
    case 'cyber_visor': {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 18), glowMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.26;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.2, 0.24), glowMat);
      visor.position.set(0, -0.22, 0.38);
      [-0.24, 0.24].forEach((ax) => {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), secondaryMat);
        ant.position.set(ax, 0.32, 0);
        g.add(ant);
      });
      g.add(halo, visor);
      break;
    }
    case 'pirate_tricorn': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 0.32, 3), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.6 }));
      base.position.y = 0.18;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 6, 14), secondaryMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.24;
      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
      emblem.position.set(0, 0.22, 0.46);
      g.add(base, trim, emblem);
      break;
    }
    case 'samurai_kabuto': {
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), primaryMat);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.66, 0.24, 10, 1, true), primaryMat);
      skirt.position.y = 0.04;
      [-0.28, 0.28].forEach((hx, idx) => {
        const horn = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.08), secondaryMat);
        horn.position.set(hx, 0.48, 0.34);
        horn.rotation.z = idx === 0 ? 0.5 : -0.5;
        g.add(horn);
      });
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
      gem.position.set(0, 0.36, 0.46);
      g.add(bowl, skirt, gem);
      break;
    }
    case 'pharaoh_nemes': {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.56, 8), primaryMat);
      crown.position.y = 0.26;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.47, 0.14, 8), secondaryMat);
      band.position.y = 0.12;
      const cobra = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
      cobra.position.set(0, 0.36, 0.46);
      g.add(crown, band, cobra);
      break;
    }
    case 'dino_spikes': {
      for (let i = 0; i < 4; i++) {
        const plate = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.48, 4),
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
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.62, 5), i % 2 === 0 ? primaryMat : glowMat);
        spire.position.set(Math.cos(a) * 0.36, 0.26, Math.sin(a) * 0.36);
        g.add(spire);
      }
      break;
    }
    case 'demon_horns': {
      [-0.28, 0.28].forEach((hx, idx) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.68, 7), glowMat);
        horn.position.set(hx, 0.32, 0.08);
        horn.rotation.z = idx === 0 ? 0.42 : -0.42;
        horn.rotation.x = 0.22;
        g.add(horn);
      });
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 16), primaryMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.18;
      g.add(halo);
      break;
    }
  }

  return g;
}
