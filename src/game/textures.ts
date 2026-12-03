import * as THREE from 'three';
import type { GlobalThemeId } from './adminAbuseEvents';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isDataMap = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isDataMap ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createSurfaceBumpTexture(
  anisotropy: number,
  repeatX = 36,
  repeatY = 36,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 90 + Math.floor(Math.random() * 85);
    const sz = 1 + Math.random() * 3.5;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, sz, sz);
  }

  ctx.strokeStyle = 'rgba(40,40,40,0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 36; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 28, y + (Math.random() - 0.5) * 28);
    ctx.stroke();
  }

  return finalizeTexture(c, anisotropy, repeatX, repeatY, true);
}

export function createForestFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0c181d';
  ctx.fillRect(0, 0, 512, 512);

  // Richer mossy patches & soil variation
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 8 + Math.random() * 28;
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(22, 62, 42, 0.38)'
        : i % 4 === 1
          ? 'rgba(15, 32, 52, 0.34)'
          : i % 4 === 2
            ? 'rgba(28, 44, 28, 0.32)'
            : 'rgba(10, 20, 24, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.68, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pine needles, clover & moonlit dewdrops
  for (let i = 0; i < 850; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.strokeStyle =
      i % 7 === 0
        ? 'rgba(110, 231, 183, 0.16)'
        : i % 4 === 0
          ? 'rgba(96, 165, 250, 0.16)'
          : 'rgba(38, 74, 48, 0.48)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    const ang = Math.random() * Math.PI * 2;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * 8, y + Math.sin(ang) * 8);
    ctx.stroke();
  }

  return finalizeTexture(c, anisotropy, 50, 50);
}

export function createMilitaryFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1c221b';
  ctx.fillRect(0, 0, 512, 512);

  // Concrete slab expansion joints with recessed highlight
  for (let i = 0; i <= 512; i += 64) {
    ctx.strokeStyle = '#121611';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(163, 177, 154, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(i + 3, 0);
    ctx.lineTo(i + 3, 512);
    ctx.moveTo(0, i + 3);
    ctx.lineTo(512, i + 3);
    ctx.stroke();
  }

  // Subtle grime, rivets & tire tracks
  for (let i = 0; i < 620; i++) {
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(0,0,0,0.22)'
        : i % 3 === 1
          ? 'rgba(145,158,136,0.08)'
          : 'rgba(234,179,8,0.035)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 5 + Math.random() * 6, 5 + Math.random() * 6);
  }

  return finalizeTexture(c, anisotropy, 42, 42);
}

export function createCorrugatedMetalTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#333b32';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, 0, 4, 256);
  }

  // Rivet rows
  ctx.fillStyle = 'rgba(226,232,240,0.22)';
  for (let y = 16; y < 216; y += 48) {
    for (let x = 8; x < 256; x += 16) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Yellow/black hazard stripe at base
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 224, 256, 32);
  ctx.fillStyle = '#18181b';
  for (let sx = -32; sx < 280; sx += 32) {
    ctx.beginPath();
    ctx.moveTo(sx, 224);
    ctx.lineTo(sx + 16, 224);
    ctx.lineTo(sx + 32, 256);
    ctx.lineTo(sx + 16, 256);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeTexture(c, anisotropy);
}

export function createBunkerWallTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#363d34';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle concrete weathering speckles
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
  }

  ctx.strokeStyle = '#1f241e';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);

  // Armored slit windows
  ctx.fillStyle = '#09090b';
  ctx.fillRect(36, 72, 68, 22);
  ctx.fillRect(152, 72, 68, 22);
  ctx.fillStyle = 'rgba(74, 222, 128, 0.42)';
  ctx.fillRect(40, 76, 60, 14);
  ctx.fillRect(156, 76, 60, 14);

  return finalizeTexture(c, anisotropy);
}

export function createCityFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0c1220';
  ctx.fillRect(0, 0, 512, 512);

  // Sidewalk blocks & tile grid
  ctx.fillStyle = '#182235';
  ctx.fillRect(42, 42, 428, 428);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1.5;
  for (let p = 42; p <= 470; p += 53.5) {
    ctx.beginPath();
    ctx.moveTo(p, 42);
    ctx.lineTo(p, 470);
    ctx.moveTo(42, p);
    ctx.lineTo(470, p);
    ctx.stroke();
  }

  // Asphalt roads around edges
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 36);
  ctx.fillRect(0, 476, 512, 36);
  ctx.fillRect(0, 0, 36, 512);
  ctx.fillRect(476, 0, 36, 512);

  // Crosswalk zebra stripes near corners
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  for (let s = 48; s <= 92; s += 11) {
    ctx.fillRect(s, 5, 6, 26);
    ctx.fillRect(5, s, 26, 6);
  }

  // Yellow dashed road lines
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.setLineDash([22, 16]);
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(512, 18);
  ctx.moveTo(18, 0);
  ctx.lineTo(18, 512);
  ctx.stroke();
  ctx.setLineDash([]);

  return finalizeTexture(c, anisotropy, 28, 28);
}

export function createSkyscraperTexture(
  anisotropy: number,
  glowColor = '#fde047',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(1, '#090f1d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  const cols = 8;
  const rows = 20;
  const padX = 12;
  const padY = 14;
  const cellW = (256 - padX * 2) / cols;
  const cellH = (512 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const lit = Math.random() > 0.3;
      ctx.fillStyle = lit
        ? Math.random() > 0.22
          ? glowColor
          : '#38bdf8'
        : '#080c16';
      ctx.globalAlpha = lit ? 0.65 + Math.random() * 0.35 : 1;
      ctx.fillRect(
        padX + col * cellW + 2.5,
        padY + r * cellH + 2.5,
        cellW - 5,
        cellH - 6,
      );
    }
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, anisotropy);
}

export function createBunkerRoofTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#283024';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 240);

  ctx.beginPath();
  ctx.arc(128, 128, 72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#eab308';
  ctx.font = 'bold 88px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', 128, 132);

  return finalizeTexture(c, anisotropy);
}

export function createLakersJerseyTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 256);

  // Purple collar & side trims
  ctx.fillStyle = '#581c87';
  ctx.fillRect(0, 0, 256, 26);
  ctx.fillRect(0, 232, 256, 24);
  ctx.fillRect(0, 0, 18, 256);
  ctx.fillRect(238, 0, 18, 256);

  ctx.fillStyle = '#581c87';
  ctx.font = 'bold 34px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAKERS', 128, 94);

  ctx.font = 'bold 86px Fredoka, sans-serif';
  ctx.fillText('67', 128, 184);

  return finalizeTexture(c, anisotropy);
}

export function createSpongeTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#ca8a04';
  const pores = [
    [22, 24, 9],
    [98, 28, 11],
    [52, 62, 7],
    [102, 92, 8],
    [28, 96, 10],
    [72, 22, 6],
  ];
  for (const [x, y, r] of pores) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, anisotropy);
}

export function createLakersCourtTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#581c87';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = '#581c87';
  ctx.beginPath();
  ctx.arc(256, 128, 52, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 24px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LAKERS', 256, 118);
  ctx.fillText('ARENA', 256, 144);

  return finalizeTexture(c, anisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCayoOceanTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#075985');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle turquoise swell & sunlit caustic ripples
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const rx = 14 + Math.random() * 34;
    const ry = 4 + Math.random() * 10;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(56, 189, 248, 0.2)'
        : i % 3 === 1
          ? 'rgba(45, 212, 191, 0.15)'
          : 'rgba(12, 74, 110, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (Math.random() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.26)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 110; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 14 + Math.random() * 26;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y - 3.5, x + w, y);
    ctx.stroke();
  }

  return finalizeTexture(c, anisotropy, 28, 28);
}

// ============================================================
// PHASE 5 & PHASE 6 PROCEDURAL FLOOR + EMISSIVE TEXTURES
// ============================================================

export function createVolcanicTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const ec = document.createElement('canvas');
  ec.width = 512;
  ec.height = 512;
  const ectx = ec.getContext('2d')!;

  ctx.fillStyle = '#181112';
  ctx.fillRect(0, 0, 512, 512);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 512);

  // Dark basalt stones & ash flecks
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 6 + Math.random() * 22;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(38, 26, 26, 0.45)' : 'rgba(12, 8, 9, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.72, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing molten magma veins
  for (let i = 0; i < 24; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.beginPath();
    ectx.beginPath();
    ctx.moveTo(x, y);
    ectx.moveTo(x, y);
    for (let seg = 0; seg < 6; seg++) {
      x += (Math.random() - 0.5) * 90;
      y += (Math.random() - 0.5) * 90;
      ctx.lineTo(x, y);
      ectx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.85)';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ectx.strokeStyle = '#f97316';
    ectx.lineWidth = 4.5;
    ectx.stroke();
    ectx.strokeStyle = '#fde047';
    ectx.lineWidth = 1.6;
    ectx.stroke();
  }

  return {
    map: finalizeTexture(c, anisotropy, 32, 32),
    emissiveMap: finalizeTexture(ec, anisotropy, 32, 32),
  };
}

export function createSpaceDeckTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const ec = document.createElement('canvas');
  ec.width = 512;
  ec.height = 512;
  const ectx = ec.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 512);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 512);

  // Titanium deck panels
  for (let y = 0; y < 512; y += 128) {
    for (let x = 0; x < 512; x += 128) {
      ctx.fillStyle = ((x + y) / 128) % 2 === 0 ? '#162136' : '#11192b';
      ctx.fillRect(x + 4, y + 4, 120, 120);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, 120, 120);

      // Corner bolts
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + 10, y + 10, 4, 4);
      ctx.fillRect(x + 114, y + 10, 4, 4);
      ctx.fillRect(x + 10, y + 114, 4, 4);
      ctx.fillRect(x + 114, y + 114, 4, 4);
    }
  }

  // Glowing cyan energy conduits
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 3;
  ectx.strokeStyle = '#22d3ee';
  ectx.lineWidth = 3;
  for (let p = 64; p < 512; p += 256) {
    ctx.strokeRect(p, 0, 2, 512);
    ctx.strokeRect(0, p, 512, 2);
    ectx.strokeRect(p, 0, 2, 512);
    ectx.strokeRect(0, p, 512, 2);
  }

  // Violet central node accents
  ctx.fillStyle = '#a855f7';
  ectx.fillStyle = '#a855f7';
  [64, 320].forEach((cx) => {
    [64, 320].forEach((cy) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ectx.beginPath();
      ectx.arc(cx, cy, 8, 0, Math.PI * 2);
      ectx.fill();
    });
  });

  return {
    map: finalizeTexture(c, anisotropy, 28, 28),
    emissiveMap: finalizeTexture(ec, anisotropy, 28, 28),
  };
}

// ============================================================
// GLOBAL THEME PROCEDURAL FLOOR TEXTURES (16 THEMES)
// ============================================================

export function createThematicFloorTextures(
  themeId: GlobalThemeId,
  anisotropy: number,
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture | null } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const ec = document.createElement('canvas');
  ec.width = 512;
  ec.height = 512;
  const ectx = ec.getContext('2d')!;
  let hasEmissive = false;

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 512);

  // Deterministic PRNG so tiled textures look crisp & repeatable
  let seed = themeId.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17) >>> 0;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  if (themeId === 'independencia') {
    ctx.fillStyle = '#0f5132';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? '#146c43' : '#0d472b';
      ctx.fillRect(x, 0, 64, 512);
    }
    // Golden diamond patio inlays & royal blue roundels
    for (let gy = 128; gy <= 384; gy += 256) {
      for (let gx = 128; gx <= 384; gx += 256) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(gx, gy - 68);
        ctx.lineTo(gx + 88, gy);
        ctx.lineTo(gx, gy + 68);
        ctx.lineTo(gx - 88, gy);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(gx, gy, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(gx - 30, gy + 6);
        ctx.quadraticCurveTo(gx, gy - 8, gx + 30, gy - 4);
        ctx.stroke();

        ectx.fillStyle = '#15803d';
        ectx.beginPath();
        ectx.arc(gx, gy, 42, 0, Math.PI * 2);
        ectx.fill();
      }
    }
    hasEmissive = true;
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(250,204,21,0.55)' : i % 3 === 1 ? 'rgba(74,222,128,0.45)' : 'rgba(96,165,250,0.45)';
      ctx.fillRect(rnd() * 512, rnd() * 512, 5, 5);
    }
  } else if (themeId === 'copa') {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? '#16a34a' : '#15803d';
      ctx.fillRect(0, y, 512, 64);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, 480, 480);
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 256, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(256, 256, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (themeId === 'natal') {
    ctx.fillStyle = '#dbeafe';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 240; i++) {
      const r = 16 + rnd() * 44;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(186,230,253,0.55)';
      ctx.beginPath();
      ctx.ellipse(rnd() * 512, rnd() * 512, r, r * 0.65, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Frosty crystal glints
    ctx.strokeStyle = 'rgba(56,189,248,0.45)';
    ctx.lineWidth = 2;
    ectx.fillStyle = '#38bdf8';
    for (let i = 0; i < 65; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x, y + 6);
      ctx.stroke();
      if (i % 3 === 0) {
        ectx.fillRect(x - 1, y - 1, 3, 3);
      }
    }
    hasEmissive = true;
  } else if (themeId === 'halloween') {
    ctx.fillStyle = '#1b0d26';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#271236' : '#1f0e2b';
        ctx.fillRect(x + 3, y + 3, 58, 58);
      }
    }
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3;
    ectx.strokeStyle = '#f97316';
    ectx.lineWidth = 3.5;
    for (let cx = 128; cx <= 384; cx += 256) {
      for (let cy = 128; cy <= 384; cy += 256) {
        ctx.beginPath();
        ctx.arc(cx, cy, 46, 0, Math.PI * 2);
        ctx.stroke();
        ectx.beginPath();
        ectx.arc(cx, cy, 46, 0, Math.PI * 2);
        ectx.stroke();
      }
    }
    ectx.strokeStyle = '#a855f7';
    ectx.strokeRect(8, 8, 496, 496);
    hasEmissive = true;
  } else if (themeId === 'ano_novo') {
    ctx.fillStyle = '#130f2b';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        ctx.fillStyle = ((x + y) / 128) % 2 === 0 ? '#1b163d' : '#151030';
        ctx.fillRect(x + 2, y + 2, 124, 124);
      }
    }
    ctx.strokeStyle = '#fde047';
    ectx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ectx.lineWidth = 3;
    for (let i = 0; i < 16; i++) {
      const x = 64 + (i % 4) * 128;
      const y = 64 + Math.floor(i / 4) * 128;
      for (let r = 0; r < 6; r++) {
        const a = (Math.PI * 2 * r) / 6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26);
        ctx.stroke();
        ectx.beginPath();
        ectx.moveTo(x, y);
        ectx.lineTo(x + Math.cos(a) * 24, y + Math.sin(a) * 24);
        ectx.stroke();
      }
    }
    hasEmissive = true;
  } else if (themeId === 'carnaval') {
    ctx.fillStyle = '#240942';
    ctx.fillRect(0, 0, 512, 512);
    const cols = ['#e879f9', '#22d3ee', '#facc15', '#34d399'];
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        const idx = ((x + y) / 64) % cols.length;
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x + 2, y + 2, 60, 60);
        if ((x + y) % 128 === 0) {
          ctx.fillStyle = cols[idx];
          ctx.beginPath();
          ctx.arc(x + 32, y + 32, 11, 0, Math.PI * 2);
          ctx.fill();
          ectx.fillStyle = cols[idx];
          ectx.beginPath();
          ectx.arc(x + 32, y + 32, 10, 0, Math.PI * 2);
          ectx.fill();
        }
      }
    }
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(rnd() * 512, rnd() * 512, 6, 4);
    }
    hasEmissive = true;
  } else if (themeId === 'sao_joao') {
    ctx.fillStyle = '#451d0b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const r = 10 + rnd() * 24;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(120,53,15,0.55)' : i % 3 === 1 ? 'rgba(180,83,9,0.28)' : 'rgba(67,20,7,0.5)';
      ctx.beginPath();
      ctx.ellipse(rnd() * 512, rnd() * 512, r, r * 0.72, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Colorful Arraiá patchwork stripes
    const bandColors = ['#ef4444', '#facc15', '#38bdf8', '#22c55e'];
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = bandColors[(x / 64) % bandColors.length];
      ctx.beginPath();
      ctx.moveTo(x + 8, 0);
      ctx.lineTo(x + 56, 0);
      ctx.lineTo(x + 32, 34);
      ctx.closePath();
      ctx.fill();
    }
    ectx.fillStyle = '#f97316';
    for (let i = 0; i < 40; i++) {
      ectx.fillRect(rnd() * 512, rnd() * 512, 3, 3);
    }
    hasEmissive = true;
  } else if (themeId === 'pascoa') {
    ctx.fillStyle = '#157347';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const r = 12 + rnd() * 28;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.35)' : 'rgba(16, 185, 129, 0.25)';
      ctx.beginPath();
      ctx.arc(rnd() * 512, rnd() * 512, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const petals = ['#f472b6', '#fde047', '#bae6fd', '#e9d5ff'];
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = petals[i % petals.length];
      ctx.beginPath();
      ctx.arc(rnd() * 512, rnd() * 512, 4 + rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (themeId === 'dia_criancas') {
    const toyTiles = ['#0284c7', '#ec4899', '#eab308', '#10b981'];
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        const idx = ((x / 128) + (y / 128)) % toyTiles.length;
        ctx.fillStyle = toyTiles[idx];
        ctx.fillRect(x, y, 128, 128);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(x + 64, y + 64, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 4, y + 4, 120, 120);
      }
    }
  } else if (themeId === 'dia_mortos') {
    ctx.fillStyle = '#24052e';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.strokeStyle = '#581c87';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, 64, 64);
      }
    }
    // Marigold petal pathways
    for (let i = 0; i < 140; i++) {
      const x = rnd() * 512;
      const y = (i % 2 === 0 ? 256 : 128) + (rnd() - 0.5) * 44;
      ctx.fillStyle = i % 3 === 0 ? '#f97316' : '#fbbf24';
      ectx.fillStyle = i % 3 === 0 ? '#f97316' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ectx.beginPath();
      ectx.arc(x, y, 5, 0, Math.PI * 2);
      ectx.fill();
    }
    hasEmissive = true;
  } else if (themeId === 'consciencia_negra') {
    ctx.fillStyle = '#3d1c08';
    ctx.fillRect(0, 0, 512, 512);
    const kente = ['#f59e0b', '#16a34a', '#dc2626', '#18181b'];
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = kente[(y / 64) % kente.length];
      ctx.fillRect(0, y, 512, 10);
      for (let x = 0; x < 512; x += 64) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + 12, y + 16, 40, 36);
        ectx.strokeStyle = '#b45309';
        ectx.lineWidth = 2;
        ectx.strokeRect(x + 12, y + 16, 40, 36);
      }
    }
    hasEmissive = true;
  } else if (themeId === 'proclamacao') {
    ctx.fillStyle = '#142a5c';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        ctx.fillStyle = ((x + y) / 128) % 2 === 0 ? '#1e3a8a' : '#e2e8f0';
        ctx.fillRect(x + 4, y + 4, 120, 120);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 14, y + 14, 100, 100);
        ectx.strokeStyle = '#ca8a04';
        ectx.lineWidth = 2;
        ectx.strokeRect(x + 14, y + 14, 100, 100);
      }
    }
    hasEmissive = true;
  } else if (themeId === 'verao_praia') {
    ctx.fillStyle = '#e9c46a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(244, 162, 97, 0.35)' : i % 3 === 1 ? 'rgba(254, 243, 199, 0.45)' : 'rgba(217, 119, 6, 0.18)';
      ctx.beginPath();
      ctx.ellipse(rnd() * 512, rnd() * 512, 8 + rnd() * 24, 4 + rnd() * 10, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Turquoise shoreline ribbon along edge
    const waveGrad = ctx.createLinearGradient(0, 0, 0, 110);
    waveGrad.addColorStop(0, '#0ea5e9');
    waveGrad.addColorStop(0.65, '#38bdf8');
    waveGrad.addColorStop(1, 'rgba(233, 196, 106, 0)');
    ctx.fillStyle = waveGrad;
    ctx.fillRect(0, 0, 512, 110);
  } else if (themeId === 'sakura_primavera') {
    ctx.fillStyle = '#331542';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(88, 28, 135, 0.38)' : 'rgba(131, 24, 67, 0.25)';
      ctx.beginPath();
      ctx.arc(rnd() * 512, rnd() * 512, 12 + rnd() * 26, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 320; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      ctx.fillStyle = i % 3 === 0 ? '#fbcfe8' : '#f472b6';
      ctx.beginPath();
      ctx.ellipse(x, y, 4.5, 2.5, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      if (i % 5 === 0) {
        ectx.fillStyle = '#db2777';
        ectx.fillRect(x, y, 3, 3);
      }
    }
    hasEmissive = true;
  } else if (themeId === 'cyberpunk_futuro') {
    ctx.fillStyle = '#090418';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#22d3ee';
    ectx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ectx.lineWidth = 3;
    for (let p = 0; p < 512; p += 64) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
      ectx.beginPath();
      ectx.moveTo(p, 0);
      ectx.lineTo(p, 512);
      ectx.moveTo(0, p);
      ectx.lineTo(512, p);
      ectx.stroke();
    }
    ctx.strokeStyle = '#e879f9';
    ectx.strokeStyle = '#e879f9';
    ctx.lineWidth = 4;
    ectx.lineWidth = 4;
    ctx.strokeRect(128, 128, 256, 256);
    ectx.strokeRect(128, 128, 256, 256);
    hasEmissive = true;
  } else if (themeId === 'era_dinossauros') {
    ctx.fillStyle = '#14331b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(34, 197, 94, 0.22)' : i % 3 === 1 ? 'rgba(101, 163, 13, 0.2)' : 'rgba(63, 46, 33, 0.42)';
      ctx.beginPath();
      ctx.ellipse(rnd() * 512, rnd() * 512, 12 + rnd() * 28, 8 + rnd() * 18, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Glowing magma fissures & prehistoric amber flecks
    for (let i = 0; i < 14; i++) {
      let x = rnd() * 512;
      let y = rnd() * 512;
      ctx.beginPath();
      ectx.beginPath();
      ctx.moveTo(x, y);
      ectx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (rnd() - 0.5) * 86;
        y += (rnd() - 0.5) * 86;
        ctx.lineTo(x, y);
        ectx.lineTo(x, y);
      }
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 4;
      ctx.stroke();
      ectx.strokeStyle = '#fb923c';
      ectx.lineWidth = 3.5;
      ectx.stroke();
    }
    hasEmissive = true;
  } else if (themeId === 'faroeste_sertanejo') {
    ctx.fillStyle = '#9a4a24';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(194, 65, 12, 0.35)' : i % 3 === 1 ? 'rgba(217, 119, 6, 0.25)' : 'rgba(120, 53, 15, 0.35)';
      ctx.beginPath();
      ctx.ellipse(rnd() * 512, rnd() * 512, 14 + rnd() * 34, 6 + rnd() * 14, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sun-baked wagon ruts & cracked desert clay lines
    ctx.strokeStyle = 'rgba(67, 20, 7, 0.55)';
    ctx.lineWidth = 4;
    for (let x = 96; x < 512; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 12, 512);
      ctx.moveTo(x + 64, 0);
      ctx.lineTo(x + 76, 512);
      ctx.stroke();
    }
  } else if (themeId === 'piratas_cayo') {
    ctx.fillStyle = '#5c3317';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#6e3f1d' : '#542e14';
      ctx.fillRect(0, y, 512, 30);
      ctx.fillStyle = 'rgba(24, 12, 4, 0.45)';
      ctx.fillRect(0, y + 30, 512, 2);
    }
    // Golden compass rose emblem in center
    ctx.strokeStyle = '#facc15';
    ectx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ectx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 78, 0, Math.PI * 2);
    ctx.stroke();
    ectx.beginPath();
    ectx.arc(256, 256, 78, 0, Math.PI * 2);
    ectx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (Math.PI * 2 * k) / 8;
      ctx.beginPath();
      ctx.moveTo(256, 256);
      ctx.lineTo(256 + Math.cos(a) * 92, 256 + Math.sin(a) * 92);
      ctx.stroke();
    }
    hasEmissive = true;
  } else if (themeId === 'apocalipse_zumbi') {
    ctx.fillStyle = '#1f291c';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#263322' : '#1b2418';
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    // Hazard stripes & radioactive fissures
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? '#eab308' : '#18181b';
      ctx.fillRect(x, 0, 32, 18);
    }
    for (let i = 0; i < 16; i++) {
      let x = rnd() * 512;
      let y = rnd() * 512;
      ctx.beginPath();
      ectx.beginPath();
      ctx.moveTo(x, y);
      ectx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (rnd() - 0.5) * 76;
        y += (rnd() - 0.5) * 76;
        ctx.lineTo(x, y);
        ectx.lineTo(x, y);
      }
      ctx.strokeStyle = '#84cc16';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ectx.strokeStyle = '#a3e635';
      ectx.lineWidth = 3.5;
      ectx.stroke();
    }
    hasEmissive = true;
  } else if (themeId === 'reino_doce') {
    ctx.fillStyle = '#f3d19c';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#d99b52';
    ctx.lineWidth = 5;
    for (let p = 0; p < 512; p += 64) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    const frostCols = ['#f472b6', '#5eead4', '#fde047', '#c084fc'];
    for (let i = 0; i < 12; i++) {
      const fx = 64 + rnd() * 384;
      const fy = 64 + rnd() * 384;
      ctx.fillStyle = frostCols[i % frostCols.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 26 + rnd() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = frostCols[i % frostCols.length];
      ctx.fillRect(rnd() * 512, rnd() * 512, 8, 3);
    }
  } else if (themeId === 'olimpiadas_ouro') {
    ctx.fillStyle = '#b93822';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? '#c2410c' : '#9a3412';
      ctx.fillRect(0, y, 512, 60);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, y + 60, 512, 4);
    }
    // Golden center laurel & Olympic rings
    const ringCols = ['#2563eb', '#facc15', '#18181b', '#16a34a', '#dc2626'];
    for (let r = 0; r < 5; r++) {
      const rx = 148 + r * 54;
      const ry = r % 2 === 0 ? 240 : 272;
      ctx.strokeStyle = ringCols[r];
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(rx, ry, 28, 0, Math.PI * 2);
      ctx.stroke();
      ectx.strokeStyle = '#facc15';
      ectx.lineWidth = 3;
      ectx.beginPath();
      ectx.arc(rx, ry, 28, 0, Math.PI * 2);
      ectx.stroke();
    }
    hasEmissive = true;
  } else if (themeId === 'invasao_alien') {
    ctx.fillStyle = '#110d30';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#4ade80';
    ectx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ectx.lineWidth = 3;
    [64, 128, 196].forEach((r) => {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
      ectx.beginPath();
      ectx.arc(256, 256, r, 0, Math.PI * 2);
      ectx.stroke();
    });
    for (let c = 0; c < 4; c++) {
      const a = (Math.PI / 2) * c + Math.PI / 4;
      const cx = 256 + Math.cos(a) * 170;
      const cy = 256 + Math.sin(a) * 170;
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.stroke();
      ectx.strokeStyle = '#c084fc';
      ectx.beginPath();
      ectx.arc(cx, cy, 28, 0, Math.PI * 2);
      ectx.stroke();
    }
    hasEmissive = true;
  } else if (themeId === 'mundo_gelo') {
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(240, 249, 255, 0.55)' : 'rgba(56, 189, 248, 0.32)';
      ctx.beginPath();
      ctx.moveTo(rnd() * 512, rnd() * 512);
      ctx.lineTo(rnd() * 512, rnd() * 512);
      ctx.lineTo(rnd() * 512, rnd() * 512);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 18; i++) {
      let x = rnd() * 512;
      let y = rnd() * 512;
      ctx.beginPath();
      ectx.beginPath();
      ctx.moveTo(x, y);
      ectx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (rnd() - 0.5) * 90;
        y += (rnd() - 0.5) * 90;
        ctx.lineTo(x, y);
        ectx.lineTo(x, y);
      }
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3;
      ctx.stroke();
      ectx.strokeStyle = '#38bdf8';
      ectx.lineWidth = 2.5;
      ectx.stroke();
    }
    hasEmissive = true;
  } else if (themeId === 'samurai_dojo') {
    ctx.fillStyle = '#291215';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 128) {
        ctx.fillStyle = ((x / 128 + y / 64) % 2 === 0) ? '#3a181c' : '#2f1316';
        ctx.fillRect(x + 3, y + 3, 122, 58);
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 3, y + 3, 122, 58);
      }
    }
    ctx.strokeStyle = '#fbbf24';
    ectx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ectx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 62, 0, Math.PI * 2);
    ctx.stroke();
    ectx.beginPath();
    ectx.arc(256, 256, 62, 0, Math.PI * 2);
    ectx.stroke();
    hasEmissive = true;
  } else if (themeId === 'velho_egito') {
    ctx.fillStyle = '#c89b52';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 128) {
        ctx.fillStyle = ((x / 128 + y / 64) % 2 === 0) ? '#d4a65a' : '#bc8e45';
        ctx.fillRect(x + 2, y + 2, 124, 60);
      }
    }
    // Pharaoh gold & lapis scarab grid inlays
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 24, 464, 464);
    ctx.fillStyle = '#fde047';
    ectx.strokeStyle = '#f59e0b';
    ectx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256, 176);
    ctx.lineTo(336, 256);
    ctx.lineTo(256, 336);
    ctx.lineTo(176, 256);
    ctx.closePath();
    ctx.fill();
    ectx.beginPath();
    ectx.moveTo(256, 176);
    ectx.lineTo(336, 256);
    ectx.lineTo(256, 336);
    ectx.lineTo(176, 256);
    ectx.closePath();
    ectx.stroke();
    hasEmissive = true;
  } else {
    // eclipse
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 20; i++) {
      let x = rnd() * 512;
      let y = rnd() * 512;
      ctx.beginPath();
      ectx.beginPath();
      ctx.moveTo(x, y);
      ectx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (rnd() - 0.5) * 96;
        y += (rnd() - 0.5) * 96;
        ctx.lineTo(x, y);
        ectx.lineTo(x, y);
      }
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 4;
      ctx.stroke();
      ectx.strokeStyle = '#ef4444';
      ectx.lineWidth = 4;
      ectx.stroke();
    }
    hasEmissive = true;
  }

  return {
    map: finalizeTexture(c, anisotropy, 28, 28),
    emissiveMap: hasEmissive ? finalizeTexture(ec, anisotropy, 28, 28) : null,
  };
}
