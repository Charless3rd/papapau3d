import * as THREE from 'three';
import type { GlobalThemeId } from './adminAbuseEvents';
import type { SkinSurfaceStyle } from './skins';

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
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  // Coarse terrain & stone undulation
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 14 + Math.random() * 34;
    const v = 96 + Math.floor(Math.random() * 64);
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.38)`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Medium pebble & aggregate grain
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 76 + Math.floor(Math.random() * 108);
    const sz = 1 + Math.random() * 3.2;
    ctx.fillStyle = `rgba(${v},${v},${v},0.52)`;
    ctx.fillRect(x, y, sz, sz);
  }

  // Micro-cracks and strata veins
  ctx.lineWidth = 1.15;
  for (let i = 0; i < 72; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(215,215,215,0.22)' : 'rgba(34,34,34,0.42)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 3; s++) {
      x += (Math.random() - 0.5) * 26;
      y += (Math.random() - 0.5) * 26;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return finalizeTexture(c, anisotropy, repeatX, repeatY, true);
}

export function createForestFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, 512, 512);
  baseGrad.addColorStop(0, '#0b191c');
  baseGrad.addColorStop(0.5, '#0f201d');
  baseGrad.addColorStop(1, '#091519');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft mossy patches & humus soil variation
  for (let i = 0; i < 380; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 32;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    const col =
      i % 4 === 0
        ? '24, 72, 46'
        : i % 4 === 1
          ? '16, 42, 58'
          : i % 4 === 2
            ? '34, 56, 30'
            : '12, 22, 26';
    g.addColorStop(0, `rgba(${col}, 0.48)`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.72, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle pebbles & root fragments
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(54, 42, 34, 0.36)' : 'rgba(71, 85, 105, 0.24)';
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 512,
      Math.random() * 512,
      2 + Math.random() * 4,
      1.5 + Math.random() * 3,
      Math.random() * Math.PI,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Pine needles, moss blades & moonlit dew glints
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.strokeStyle =
      i % 9 === 0
        ? 'rgba(134, 239, 172, 0.22)'
        : i % 5 === 0
          ? 'rgba(125, 211, 252, 0.16)'
          : i % 3 === 0
            ? 'rgba(78, 54, 34, 0.38)'
            : 'rgba(38, 86, 52, 0.52)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    const ang = Math.random() * Math.PI * 2;
    const len = 5 + Math.random() * 7;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  return finalizeTexture(c, anisotropy, 50, 50);
}

export function createMilitaryFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1b221a';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle slab-by-slab value variance
  for (let sy = 0; sy < 512; sy += 64) {
    for (let sx = 0; sx < 512; sx += 64) {
      const shade = 26 + Math.floor(Math.random() * 9);
      ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade - 1})`;
      ctx.fillRect(sx + 2, sy + 2, 60, 60);
    }
  }

  // Concrete slab expansion joints with recessed highlight & bevel
  for (let i = 0; i <= 512; i += 64) {
    ctx.strokeStyle = '#0e120d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(182, 198, 172, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(i + 3, 0);
    ctx.lineTo(i + 3, 512);
    ctx.moveTo(0, i + 3);
    ctx.lineTo(512, i + 3);
    ctx.stroke();
  }

  // Tire tracks across concrete
  ctx.strokeStyle = 'rgba(10, 12, 10, 0.28)';
  ctx.lineWidth = 10;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(0, 152);
  ctx.lineTo(512, 168);
  ctx.moveTo(0, 178);
  ctx.lineTo(512, 194);
  ctx.stroke();
  ctx.setLineDash([]);

  // Tactical yellow apron markings
  ctx.fillStyle = 'rgba(234, 179, 8, 0.24)';
  ctx.fillRect(18, 252, 476, 6);

  // Drainage grate detail
  ctx.fillStyle = '#0f130f';
  ctx.fillRect(232, 344, 48, 24);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(232, 344, 48, 24);
  for (let gx = 238; gx < 276; gx += 6) {
    ctx.fillStyle = '#262b26';
    ctx.fillRect(gx, 347, 3, 18);
  }

  // Aggregate grime & weathered oil spots
  for (let i = 0; i < 820; i++) {
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(0,0,0,0.24)'
        : i % 4 === 1
          ? 'rgba(145,158,136,0.09)'
          : i % 4 === 2
            ? 'rgba(234,179,8,0.04)'
            : 'rgba(120, 80, 40, 0.06)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 7, 2 + Math.random() * 7);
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

  // Cylindrical corrugated rib gradients
  for (let x = 0; x < 256; x += 8) {
    const g = ctx.createLinearGradient(x, 0, x + 8, 0);
    g.addColorStop(0, '#1d241d');
    g.addColorStop(0.35, '#4b5749');
    g.addColorStop(0.65, '#3b453a');
    g.addColorStop(1, '#181e18');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 8, 224);
  }

  // Subtle vertical oxidation & brushed metal streaks
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(124, 58, 20, 0.14)' : 'rgba(226, 232, 240, 0.06)';
    ctx.fillRect(Math.random() * 256, Math.random() * 218, 1.5, 10 + Math.random() * 28);
  }

  // Rivet rows
  for (let y = 16; y < 216; y += 48) {
    for (let x = 8; x < 256; x += 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(x + 1, y + 1, 2.5, 2.5);
      ctx.fillStyle = 'rgba(226,232,240,0.34)';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Yellow/black hazard stripe at base with subtle scuffing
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
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 224, 256, 3);

  return finalizeTexture(c, anisotropy);
}

export function createBunkerWallTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const wallGrad = ctx.createLinearGradient(0, 0, 0, 512);
  wallGrad.addColorStop(0, '#414a3e');
  wallGrad.addColorStop(0.75, '#343b32');
  wallGrad.addColorStop(1, '#252b23');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Concrete formwork panel seams
  ctx.strokeStyle = 'rgba(20, 24, 20, 0.55)';
  ctx.lineWidth = 3;
  for (let y = 128; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 128; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Concrete weathering & rainwater streaks
  for (let i = 0; i < 620; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 5, 3 + Math.random() * 5);
  }
  for (let i = 0; i < 36; i++) {
    const sx = Math.random() * 512;
    const sy = Math.random() * 256;
    ctx.fillStyle = 'rgba(15, 20, 15, 0.24)';
    ctx.fillRect(sx, sy, 2 + Math.random() * 4, 40 + Math.random() * 90);
  }

  // Formwork tie holes
  ctx.fillStyle = '#181c17';
  for (let py = 32; py < 512; py += 128) {
    for (let px = 32; px < 512; px += 128) {
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = '#1f241e';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 500);

  // Armored beveled slit windows with interior green tactical glow
  [72, 304].forEach((wx) => {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(wx, 144, 136, 44);
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 4;
    ctx.strokeRect(wx, 144, 136, 44);
    const wg = ctx.createLinearGradient(0, 152, 0, 180);
    wg.addColorStop(0, 'rgba(74, 222, 128, 0.65)');
    wg.addColorStop(1, 'rgba(22, 101, 52, 0.32)');
    ctx.fillStyle = wg;
    ctx.fillRect(wx + 8, 152, 120, 28);
  });

  return finalizeTexture(c, anisotropy);
}

export function createCityFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0b111e';
  ctx.fillRect(0, 0, 512, 512);

  // Sidewalk blocks & tile grid with beveled border
  ctx.fillStyle = '#192338';
  ctx.fillRect(42, 42, 428, 428);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, 428, 428);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1.5;
  for (let p = 42; p <= 470; p += 53.5) {
    ctx.beginPath();
    ctx.moveTo(p, 42);
    ctx.lineTo(p, 470);
    ctx.moveTo(42, p);
    ctx.lineTo(470, p);
    ctx.stroke();
  }

  // Asphalt roads around edges with micro-aggregate speckle
  ctx.fillStyle = '#1b2538';
  ctx.fillRect(0, 0, 512, 38);
  ctx.fillRect(0, 474, 512, 38);
  ctx.fillRect(0, 0, 38, 512);
  ctx.fillRect(474, 0, 38, 512);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  // Manhole covers on street intersections
  [
    [18, 256],
    [256, 18],
  ].forEach(([mx, my]) => {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(mx, my, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // Crosswalk zebra stripes near corners
  ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
  for (let s = 48; s <= 92; s += 11) {
    ctx.fillRect(s, 5, 6, 26);
    ctx.fillRect(5, s, 26, 6);
  }

  // Yellow dashed road lines
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([22, 16]);
  ctx.beginPath();
  ctx.moveTo(0, 19);
  ctx.lineTo(512, 19);
  ctx.moveTo(19, 0);
  ctx.lineTo(19, 512);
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
  grad.addColorStop(0.6, '#0f172a');
  grad.addColorStop(1, '#070b15');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle architectural horizontal floor spandrels
  ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
  for (let y = 0; y < 512; y += 24) {
    ctx.fillRect(0, y, 256, 3);
  }

  const cols = 8;
  const rows = 20;
  const padX = 12;
  const padY = 14;
  const cellW = (256 - padX * 2) / cols;
  const cellH = (512 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const wx = padX + col * cellW + 2.5;
      const wy = padY + r * cellH + 2.5;
      const ww = cellW - 5;
      const wh = cellH - 6;
      const lit = Math.random() > 0.28;
      if (lit) {
        const wGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        const topCol = Math.random() > 0.24 ? glowColor : '#38bdf8';
        wGrad.addColorStop(0, topCol);
        wGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = wGrad;
        ctx.globalAlpha = 0.65 + Math.random() * 0.35;
      } else {
        ctx.fillStyle = '#090e1a';
        ctx.globalAlpha = 1;
      }
      ctx.fillRect(wx, wy, ww, wh);

      // Window mullion reflection diagonal glint
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wx, wy, ww, 2);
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

  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }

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
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(0.55, '#facc15');
  grad.addColorStop(1, '#eab308');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle sponge fiber grain
  for (let i = 0; i < 480; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(202, 138, 4, 0.16)' : 'rgba(254, 249, 195, 0.22)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  const pores: [number, number, number][] = [
    [42, 48, 17],
    [194, 54, 21],
    [104, 122, 13],
    [204, 184, 16],
    [54, 192, 19],
    [144, 44, 11],
    [152, 212, 12],
    [32, 124, 10],
    [224, 120, 11],
  ];
  for (const [x, y, r] of pores) {
    const pg = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 1, x, y, r);
    pg.addColorStop(0, '#854d0e');
    pg.addColorStop(0.65, '#a16207');
    pg.addColorStop(1, '#ca8a04');
    ctx.fillStyle = pg;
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

  // Subtle hardwood plank strips
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = (y / 16) % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, 512, 16);
  }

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

function heightCanvasToNormalMap(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const t = sample(x, y - 1);
      const b = sample(x, y + 1);
      let nx = (l - r) * strength;
      let ny = (t - b) * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return finalizeTexture(outCanvas, anisotropy, repeatX, repeatY, true);
}

export function createBarkTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#332219';
  ctx.fillRect(0, 0, 512, 512);

  // Multi-layered vertical bark plates & deep organic fissures
  for (let x = 0; x < 512; x += 8) {
    const g = ctx.createLinearGradient(x, 0, x + 8, 0);
    g.addColorStop(0, '#180f0a');
    g.addColorStop(0.35, '#473123');
    g.addColorStop(0.7, '#352319');
    g.addColorStop(1, '#1a100b');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 8, 512);
  }
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(14, 8, 5, 0.72)' : i % 3 === 1 ? 'rgba(104, 76, 56, 0.36)' : 'rgba(66, 46, 33, 0.44)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 6, 24 + Math.random() * 72);
  }
  // Bark knots & horizontal growth rings
  for (let i = 0; i < 22; i++) {
    const kx = Math.random() * 512;
    const ky = Math.random() * 512;
    ctx.strokeStyle = 'rgba(20, 11, 7, 0.68)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 7 + Math.random() * 9, 14 + Math.random() * 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Forest moss & pale lichen flecks
  for (let i = 0; i < 95; i++) {
    ctx.fillStyle = i % 4 === 0 ? 'rgba(132, 169, 140, 0.24)' : 'rgba(34, 84, 52, 0.42)';
    ctx.beginPath();
    ctx.ellipse(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 11, 8 + Math.random() * 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, anisotropy, 2, 2);
}

export function createBarkNormalMap(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 6) {
    const g = ctx.createLinearGradient(x, 0, x + 6, 0);
    g.addColorStop(0, '#2a2a2a');
    g.addColorStop(0.45, '#cfcfcf');
    g.addColorStop(1, '#2a2a2a');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 6, 256);
  }
  for (let i = 0; i < 160; i++) {
    const v = i % 2 === 0 ? 40 : 210;
    ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 14 + Math.random() * 44);
  }
  return heightCanvasToNormalMap(c, 2.4, anisotropy, 2, 2);
}

export function createPineFoliageTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#123422';
  ctx.fillRect(0, 0, 512, 512);

  // Dark shadowed branch recesses
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 24;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(6, 20, 12, 0.72)');
    g.addColorStop(1, 'rgba(6, 20, 12, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dense multi-tone pine needle sprays & sunlit tips
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const ang = Math.random() * Math.PI * 2;
    const len = 8 + Math.random() * 14;
    ctx.strokeStyle =
      i % 6 === 0
        ? 'rgba(74, 162, 104, 0.62)'
        : i % 6 === 1
          ? 'rgba(134, 219, 156, 0.35)'
          : i % 6 === 2
            ? 'rgba(9, 28, 17, 0.72)'
            : 'rgba(26, 76, 48, 0.58)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  return finalizeTexture(c, anisotropy, 2, 2);
}

export function createRockTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#3f4959');
  grad.addColorStop(0.5, '#333c4a');
  grad.addColorStop(1, '#29313d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Sedimentary strata & fractured rock facets
  for (let i = 0; i < 480; i++) {
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(100, 116, 139, 0.34)'
        : i % 4 === 1
          ? 'rgba(15, 23, 42, 0.42)'
          : i % 4 === 2
            ? 'rgba(148, 163, 184, 0.2)'
            : 'rgba(51, 65, 85, 0.38)';
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 512,
      Math.random() * 512,
      8 + Math.random() * 26,
      4 + Math.random() * 14,
      Math.random() * Math.PI,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Sharp mineral quartz flecks & moss crevices
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = i % 5 === 0 ? 'rgba(63, 98, 18, 0.25)' : 'rgba(226, 232, 240, 0.14)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 4, 2 + Math.random() * 3);
  }

  // Deep rock fractures & fissure lines
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 72; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(203, 213, 225, 0.18)' : 'rgba(10, 14, 22, 0.65)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 3; s++) {
      x += (Math.random() - 0.5) * 44;
      y += (Math.random() - 0.5) * 44;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return finalizeTexture(c, anisotropy, 2, 2);
}

export function createRockNormalMap(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 240; i++) {
    const v = 50 + Math.floor(Math.random() * 155);
    ctx.fillStyle = `rgba(${v},${v},${v},0.48)`;
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      6 + Math.random() * 18,
      3 + Math.random() * 10,
      Math.random() * Math.PI,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 42, y + (Math.random() - 0.5) * 42);
    ctx.stroke();
  }
  return heightCanvasToNormalMap(c, 2.8, anisotropy, 2, 2);
}

export function createBrushedMetalBumpMap(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 112 + Math.floor(Math.random() * 32);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 180; i++) {
    const v = i % 2 === 0 ? 175 : 85;
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 18 + Math.random() * 64, 1);
  }
  return finalizeTexture(c, anisotropy, 2, 2, true);
}

export function createFabricWeaveBumpMap(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = checker ? '#9a9a9a' : '#5e5e5e';
      ctx.fillRect(x, y, 3, 3);
    }
  }
  return finalizeTexture(c, anisotropy, 6, 6, true);
}

export function createSkinOrganicBumpMap(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const v = 96 + Math.floor(Math.random() * 64);
    ctx.fillStyle = `rgba(${v},${v},${v},0.36)`;
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, anisotropy, 3, 3, true);
}

export function createMoonGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 126);
  grad.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
  grad.addColorStop(0.28, 'rgba(186, 230, 253, 0.38)');
  grad.addColorStop(0.62, 'rgba(96, 165, 250, 0.11)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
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
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const rx = 14 + Math.random() * 34;
    const ry = 4 + Math.random() * 10;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(56, 189, 248, 0.22)'
        : i % 3 === 1
          ? 'rgba(45, 212, 191, 0.17)'
          : 'rgba(12, 74, 110, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (Math.random() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.32)';
  ctx.lineWidth = 1.9;
  for (let i = 0; i < 145; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 14 + Math.random() * 28;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y - 4, x + w, y);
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
  } else if (themeId === 'grecia_olimpo') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#f1f5f9' : '#e2e8f0';
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    // Subtle marble veining
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.moveTo(rnd() * 512, rnd() * 512);
      ctx.quadraticCurveTo(rnd() * 512, rnd() * 512, rnd() * 512, rnd() * 512);
      ctx.stroke();
    }
    // Gold Greek key border & Olympus lightning medallion
    ctx.strokeStyle = '#eab308';
    ectx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ectx.lineWidth = 3;
    ctx.strokeRect(18, 18, 476, 476);
    ectx.strokeRect(18, 18, 476, 476);
    ctx.beginPath();
    ctx.arc(256, 256, 74, 0, Math.PI * 2);
    ctx.stroke();
    ectx.beginPath();
    ectx.arc(256, 256, 74, 0, Math.PI * 2);
    ectx.stroke();
    hasEmissive = true;
  } else if (themeId === 'mitologia_nordica') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#1e293b' : '#172133';
        ctx.fillRect(x + 3, y + 3, 58, 58);
      }
    }
    // Frosted snow dust + glowing Bifrost cyan/violet runes
    ctx.strokeStyle = '#38bdf8';
    ectx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.5;
    ectx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(256, 256, 86, 0, Math.PI * 2);
    ctx.stroke();
    ectx.beginPath();
    ectx.arc(256, 256, 86, 0, Math.PI * 2);
    ectx.stroke();
    for (let r = 0; r < 8; r++) {
      const a = (Math.PI * 2 * r) / 8;
      const rx = 256 + Math.cos(a) * 140;
      const ry = 256 + Math.sin(a) * 140;
      ctx.strokeStyle = r % 2 === 0 ? '#38bdf8' : '#a78bfa';
      ectx.strokeStyle = r % 2 === 0 ? '#38bdf8' : '#a78bfa';
      ctx.beginPath();
      ctx.moveTo(rx - 8, ry - 12);
      ctx.lineTo(rx, ry + 12);
      ctx.lineTo(rx + 8, ry - 12);
      ctx.stroke();
      ectx.beginPath();
      ectx.moveTo(rx - 8, ry - 12);
      ectx.lineTo(rx, ry + 12);
      ectx.lineTo(rx + 8, ry - 12);
      ectx.stroke();
    }
    hasEmissive = true;
  } else if (themeId === 'roma_imperio') {
    ctx.fillStyle = '#b08968';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#c29b78' : '#a47e5e';
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 472, 472);
    ctx.strokeStyle = '#facc15';
    ectx.strokeStyle = '#f97316';
    ctx.lineWidth = 4;
    ectx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 70, 0, Math.PI * 2);
    ctx.stroke();
    ectx.beginPath();
    ectx.arc(256, 256, 70, 0, Math.PI * 2);
    ectx.stroke();
    hasEmissive = true;
  } else if (themeId === 'steampunk_vapor') {
    ctx.fillStyle = '#291a0d';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        ctx.fillStyle = ((x + y) / 128) % 2 === 0 ? '#3b2412' : '#2e1c0e';
        ctx.fillRect(x + 4, y + 4, 120, 120);
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 4, y + 4, 120, 120);
      }
    }
    ctx.strokeStyle = '#22d3ee';
    ectx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 4;
    ectx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 68, 0, Math.PI * 2);
    ctx.stroke();
    ectx.beginPath();
    ectx.arc(256, 256, 68, 0, Math.PI * 2);
    ectx.stroke();
    hasEmissive = true;
  } else if (themeId === 'atlantida_abismo') {
    ctx.fillStyle = '#042f2e';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#0f4c4a' : '#083a39';
        ctx.fillRect(x + 3, y + 3, 58, 58);
      }
    }
    ctx.strokeStyle = '#2dd4bf';
    ectx.strokeStyle = '#5eead4';
    ctx.lineWidth = 3.5;
    ectx.lineWidth = 3;
    [54, 118, 186].forEach((rad) => {
      ctx.beginPath();
      ctx.arc(256, 256, rad, 0, Math.PI * 2);
      ctx.stroke();
      ectx.beginPath();
      ectx.arc(256, 256, rad, 0, Math.PI * 2);
      ectx.stroke();
    });
    hasEmissive = true;
  } else if (themeId === 'era_medieval') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 48) {
      for (let x = 0; x < 512; x += 64) {
        const ox = (Math.floor(y / 48) % 2) * 32;
        ctx.fillStyle = ((x + y) % 96 === 0) ? '#475569' : '#3f4c5e';
        ctx.fillRect((x + ox) % 512 + 2, y + 2, 58, 42);
      }
    }
    ctx.strokeStyle = '#f97316';
    ectx.strokeStyle = '#f97316';
    ctx.lineWidth = 3;
    ectx.lineWidth = 3;
    ctx.strokeRect(24, 24, 464, 464);
    ectx.strokeRect(24, 24, 464, 464);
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

// ============================================================
// PROCEDURAL SKIN SURFACE TEXTURES (20 DISTINCT MATERIALS)
// ============================================================

const skinSurfaceTextureCache = new Map<string, THREE.CanvasTexture>();

function makeSkinSeededRng(key: string): () => number {
  let seed = 2166136261;
  for (let i = 0; i < key.length; i++) {
    seed ^= key.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function hexMix(cssA: string, cssB: string, t: number): string {
  const ca = new THREE.Color(cssA);
  const cb = new THREE.Color(cssB);
  ca.lerp(cb, t);
  return `#${ca.getHexString()}`;
}

export function getCachedSkinSurfaceTexture(
  surfaceStyle: SkinSurfaceStyle,
  baseCss: string,
  secondaryCss: string,
  accentCss: string,
): THREE.CanvasTexture {
  const key = `${surfaceStyle}|${baseCss}|${secondaryCss}|${accentCss}`;
  const cached = skinSurfaceTextureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rnd = makeSkinSeededRng(key);

  const darkTone = hexMix(baseCss, '#050507', 0.55);
  const midShadow = hexMix(baseCss, '#0b0b10', 0.25);
  const lightTone = hexMix(baseCss, '#ffffff', 0.28);

  ctx.fillStyle = baseCss;
  ctx.fillRect(0, 0, size, size);

  switch (surfaceStyle) {
    case 'organic': {
      for (let i = 0; i < 85; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        const r = 10 + rnd() * 28;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, i % 3 === 0 ? lightTone : midShadow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.18;
      ctx.strokeStyle = darkTone;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 24; i++) {
        let x = rnd() * size;
        let y = rnd() * size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 4; s++) {
          x += (rnd() - 0.5) * 34;
          y += (rnd() - 0.5) * 34;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'fur': {
      ctx.fillStyle = midShadow;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 2200; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        const len = 7 + rnd() * 11;
        const ang = Math.PI * 0.5 + (rnd() - 0.5) * 0.38;
        ctx.strokeStyle =
          i % 5 === 0
            ? lightTone
            : i % 5 === 1
              ? darkTone
              : i % 11 === 0
                ? hexMix(baseCss, accentCss, 0.28)
                : baseCss;
        ctx.globalAlpha = 0.45 + rnd() * 0.45;
        ctx.lineWidth = 1.1 + rnd() * 1.1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'tiger_stripes': {
      const grad = ctx.createLinearGradient(0, 0, size, 0);
      grad.addColorStop(0, baseCss);
      grad.addColorStop(0.5, lightTone);
      grad.addColorStop(1, baseCss);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      // Tapered organic tiger stripes
      ctx.fillStyle = secondaryCss;
      for (let row = 14; row < size; row += 34) {
        const leftSide = (Math.floor(row / 34) % 2) === 0;
        ctx.beginPath();
        const startX = leftSide ? 0 : size;
        const dir = leftSide ? 1 : -1;
        const len = 110 + rnd() * 90;
        const wob = (rnd() - 0.5) * 16;
        ctx.moveTo(startX, row - 7);
        ctx.quadraticCurveTo(startX + dir * len * 0.55, row + wob - 5, startX + dir * len, row + wob * 0.5);
        ctx.quadraticCurveTo(startX + dir * len * 0.55, row + wob + 7, startX, row + 8);
        ctx.closePath();
        ctx.fill();
      }
      // Fine fur brush strokes on top
      for (let i = 0; i < 1100; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        ctx.strokeStyle = i % 4 === 0 ? lightTone : 'rgba(0,0,0,0.28)';
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 4, y + 7 + rnd() * 6);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'scales': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      const sw = 24;
      const sh = 20;
      for (let row = -1; row <= size / sh + 1; row++) {
        const y = row * sh;
        const off = (row % 2) * (sw * 0.5);
        for (let col = -1; col <= size / sw + 1; col++) {
          const x = col * sw + off;
          const sg = ctx.createRadialGradient(x, y - 3, 2, x, y, sw * 0.65);
          sg.addColorStop(0, lightTone);
          sg.addColorStop(0.55, baseCss);
          sg.addColorStop(1, darkTone);
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.moveTo(x, y - sh * 0.58);
          ctx.lineTo(x + sw * 0.52, y);
          ctx.lineTo(x, y + sh * 0.62);
          ctx.lineTo(x - sw * 0.52, y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = hexMix(secondaryCss, accentCss, 0.25);
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      break;
    }

    case 'pinstripe': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      // Fine wool twill diagonal grain
      ctx.strokeStyle = midShadow;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1;
      for (let i = -size; i < size * 2; i += 4) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size, size);
        ctx.stroke();
      }
      // Crisp tailored pinstripes
      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = hexMix(accentCss, '#ffffff', 0.48);
      ctx.lineWidth = 1.6;
      for (let x = 8; x < size; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'velvet': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 1100; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
        ctx.fillRect(rnd() * size, rnd() * size, 1.5, 3);
      }
      break;
    }

    case 'camo_woodland':
    case 'camo_desert':
    case 'camo_arctic': {
      const palette =
        surfaceStyle === 'camo_arctic'
          ? ['#f8fafc', '#cbd5e1', '#64748b', accentCss]
          : surfaceStyle === 'camo_desert'
            ? ['#e7d2a8', '#b48a56', '#78512b', '#4d3319']
            : [baseCss, '#14532d', '#3f6212', '#1c1917'];
      ctx.fillStyle = palette[0];
      ctx.fillRect(0, 0, size, size);
      for (let b = 0; b < 55; b++) {
        ctx.fillStyle = palette[1 + (b % (palette.length - 1))];
        ctx.beginPath();
        const cx = rnd() * size;
        const cy = rnd() * size;
        const rx = 18 + rnd() * 44;
        const ry = 12 + rnd() * 28;
        ctx.ellipse(cx, cy, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      // Ripstop grid weave
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1;
      for (let p = 0; p < size; p += 16) {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
        ctx.stroke();
      }
      break;
    }

    case 'carbon_circuit': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 8) {
        for (let x = 0; x < size; x += 8) {
          ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? baseCss : midShadow;
          ctx.fillRect(x, y, 7, 7);
        }
      }
      // Glowing micro-circuit paths
      ctx.strokeStyle = accentCss;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.82;
      for (let i = 0; i < 16; i++) {
        let x = Math.floor(rnd() * 16) * 16;
        let y = Math.floor(rnd() * 16) * 16;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 3; s++) {
          if (s % 2 === 0) x += (rnd() > 0.5 ? 1 : -1) * 32;
          else y += (rnd() > 0.5 ? 1 : -1) * 32;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = accentCss;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'magma_cracks': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = i % 2 === 0 ? baseCss : '#09090b';
        ctx.beginPath();
        ctx.arc(rnd() * size, rnd() * size, 8 + rnd() * 20, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 18; i++) {
        let x = rnd() * size;
        let y = rnd() * size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 5; s++) {
          x += (rnd() - 0.5) * 60;
          y += (rnd() - 0.5) * 60;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = accentCss;
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      break;
    }

    case 'marble_gold': {
      ctx.fillStyle = lightTone;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 60; i++) {
        const g = ctx.createRadialGradient(rnd() * size, rnd() * size, 4, rnd() * size, rnd() * size, 52);
        g.addColorStop(0, hexMix(baseCss, '#ffffff', 0.5));
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
      }
      ctx.globalAlpha = 0.85;
      for (let v = 0; v < 14; v++) {
        let x = rnd() * size;
        let y = 0;
        ctx.strokeStyle = v % 3 === 0 ? accentCss : hexMix(baseCss, secondaryCss, 0.35);
        ctx.lineWidth = v % 3 === 0 ? 2.2 : 1.3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let step = 0; step < 8; step++) {
          x += (rnd() - 0.35) * 34;
          y += size / 8;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'cosmic_nebula': {
      const cg = ctx.createLinearGradient(0, 0, size, size);
      cg.addColorStop(0, darkTone);
      cg.addColorStop(0.5, baseCss);
      cg.addColorStop(1, hexMix(secondaryCss, accentCss, 0.35));
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 26; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        const r = 24 + rnd() * 56;
        const ng = ctx.createRadialGradient(x, y, 2, x, y, r);
        ng.addColorStop(0, i % 2 === 0 ? accentCss : lightTone);
        ng.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let s = 0; s < 140; s++) {
        ctx.fillStyle = s % 7 === 0 ? accentCss : '#ffffff';
        const r = s % 9 === 0 ? 2 : 1.1;
        ctx.fillRect(rnd() * size, rnd() * size, r, r);
      }
      break;
    }

    case 'mummy_wraps': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      for (let i = -size; i < size * 2; i += 22) {
        const tone = i % 44 === 0 ? lightTone : hexMix(baseCss, secondaryCss, 0.16);
        ctx.save();
        ctx.translate(size / 2, size / 2);
        ctx.rotate((i % 66 === 0 ? 1 : -1) * 0.22);
        ctx.fillStyle = tone;
        ctx.fillRect(-size, i - size / 2, size * 2, 18);
        ctx.fillStyle = 'rgba(69, 26, 3, 0.38)';
        ctx.fillRect(-size, i - size / 2 + 18, size * 2, 3);
        ctx.restore();
      }
      for (let g = 0; g < 350; g++) {
        ctx.fillStyle = 'rgba(120, 53, 15, 0.14)';
        ctx.fillRect(rnd() * size, rnd() * size, 3, 1.5);
      }
      break;
    }

    case 'crystal_facets': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 85; i++) {
        const cx = rnd() * size;
        const cy = rnd() * size;
        const r = 18 + rnd() * 34;
        ctx.fillStyle = i % 3 === 0 ? lightTone : i % 3 === 1 ? baseCss : hexMix(baseCss, accentCss, 0.45);
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(0) * r, cy + Math.sin(0) * r);
        for (let k = 1; k <= 4; k++) {
          const a = (k / 4) * Math.PI * 2 + rnd() * 0.5;
          ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'damascus_steel': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 5) {
        ctx.strokeStyle = y % 10 === 0 ? lightTone : darkTone;
        ctx.globalAlpha = 0.36;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let x = 0; x <= size; x += 8) {
          const wy = y + Math.sin(x * 0.055 + y * 0.04) * 6 + Math.cos(x * 0.03 - y * 0.02) * 4;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'floral_tropical': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 38; i++) {
        const cx = rnd() * size;
        const cy = rnd() * size;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rnd() * Math.PI * 2);
        // Tropical palm leaf
        ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#10b981';
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (let f = 0; f < 16; f++) {
        const fx = rnd() * size;
        const fy = rnd() * size;
        const pCol = f % 2 === 0 ? accentCss : '#fb7185';
        ctx.fillStyle = pCol;
        for (let p = 0; p < 5; p++) {
          const a = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(fx, fy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'harlequin': {
      const step = 32;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const even = ((x / step) + (y / step)) % 2 === 0;
          ctx.fillStyle = even ? baseCss : secondaryCss;
          ctx.beginPath();
          ctx.moveTo(x + step * 0.5, y);
          ctx.lineTo(x + step, y + step * 0.5);
          ctx.lineTo(x + step * 0.5, y + step);
          ctx.lineTo(x, y + step * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = even ? secondaryCss : accentCss;
          ctx.fillRect(x + step * 0.45, y + step * 0.45, 3, 3);
        }
      }
      break;
    }

    case 'obsidian_glass': {
      ctx.fillStyle = hexMix(baseCss, '#09090b', 0.35);
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 24; i++) {
        ctx.strokeStyle = i % 2 === 0 ? accentCss : lightTone;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1.6;
        const x = rnd() * size;
        const y = rnd() * size;
        ctx.beginPath();
        ctx.arc(x, y, 16 + rnd() * 34, rnd() * Math.PI, rnd() * Math.PI + 1.2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'slime_gel': {
      const sg = ctx.createRadialGradient(128, 128, 12, 128, 128, 175);
      sg.addColorStop(0, lightTone);
      sg.addColorStop(0.65, baseCss);
      sg.addColorStop(1, midShadow);
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, size, size);
      for (let b = 0; b < 45; b++) {
        const bx = rnd() * size;
        const by = rnd() * size;
        const br = 4 + rnd() * 14;
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = accentCss;
        ctx.globalAlpha = 0.25;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'leopard_spots': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 65; i++) {
        const cx = rnd() * size;
        const cy = rnd() * size;
        const r = 7 + rnd() * 9;
        ctx.fillStyle = hexMix(baseCss, accentCss, 0.35);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = secondaryCss;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0.3 + rnd(), Math.PI * 1.65 + rnd());
        ctx.stroke();
      }
      for (let i = 0; i < 950; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        ctx.strokeStyle = i % 3 === 0 ? lightTone : 'rgba(0,0,0,0.22)';
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 3, y + 6 + rnd() * 5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'woven_leather': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 750; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(rnd() * size, rnd() * size, 3 + rnd() * 5, 2 + rnd() * 4);
      }
      // Stitched leather panel seams & brass rivets
      ctx.strokeStyle = accentCss;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      for (let p = 32; p < size; p += 64) {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      break;
    }

    case 'tartan_plaid': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      ctx.globalAlpha = 0.45;
      for (let i = 0; i < size; i += 32) {
        ctx.fillStyle = secondaryCss;
        ctx.fillRect(i, 0, 14, size);
        ctx.fillRect(0, i, size, 14);
      }
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = accentCss;
      ctx.lineWidth = 2;
      for (let i = 16; i < size; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'cyber_hex': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      const r = 16;
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3);
      for (let row = -1; row < size / dy + 2; row++) {
        for (let col = -1; col < size / dx + 2; col++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
          ctx.fillStyle = (row + col) % 3 === 0 ? midShadow : baseCss;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k;
            const px = cx + Math.cos(a) * (r - 1.5);
            const py = cy + Math.sin(a) * (r - 1.5);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = accentCss;
          ctx.globalAlpha = 0.48;
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      break;
    }

    case 'glacier_ice': {
      const ig = ctx.createLinearGradient(0, 0, size, size);
      ig.addColorStop(0, lightTone);
      ig.addColorStop(0.5, baseCss);
      ig.addColorStop(1, secondaryCss);
      ctx.fillStyle = ig;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(14,116,144,0.22)';
        ctx.beginPath();
        const x = rnd() * size;
        const y = rnd() * size;
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 68, y + (rnd() - 0.5) * 68);
        ctx.lineTo(x + (rnd() - 0.5) * 68, y + (rnd() - 0.5) * 68);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 20; i++) {
        let x = rnd() * size;
        let y = rnd() * size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 3; s++) {
          x += (rnd() - 0.5) * 52;
          y += (rnd() - 0.5) * 52;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'wood_bark': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      for (let x = 0; x < size; x += 6) {
        const bg = ctx.createLinearGradient(x, 0, x + 6, 0);
        bg.addColorStop(0, darkTone);
        bg.addColorStop(0.45, baseCss);
        bg.addColorStop(1, midShadow);
        ctx.fillStyle = bg;
        ctx.fillRect(x, 0, 6, size);
      }
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = i % 4 === 0 ? accentCss : darkTone;
        ctx.globalAlpha = i % 4 === 0 ? 0.35 : 0.55;
        ctx.fillRect(rnd() * size, rnd() * size, 2 + rnd() * 4, 14 + rnd() * 38);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'gold_filigree': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = accentCss;
      ctx.lineWidth = 2.2;
      for (let y = 16; y < size; y += 32) {
        for (let x = 16; x < size; x += 32) {
          ctx.beginPath();
          ctx.arc(x, y, 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = hexMix(accentCss, '#ffffff', 0.45);
      ctx.lineWidth = 1;
      ctx.strokeRect(4, 4, size - 8, size - 8);
      break;
    }

    case 'bioluminescent': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 36; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        const r = 8 + rnd() * 20;
        const bg = ctx.createRadialGradient(x, y, 1, x, y, r);
        bg.addColorStop(0, accentCss);
        bg.addColorStop(0.4, hexMix(baseCss, accentCss, 0.5));
        bg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'denim_jeans': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      // Classic diagonal denim twill weave
      ctx.strokeStyle = lightTone;
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 1.2;
      for (let i = -size; i < size * 2; i += 6) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size, size);
        ctx.stroke();
      }
      ctx.strokeStyle = darkTone;
      ctx.globalAlpha = 0.16;
      for (let i = -size; i < size * 2; i += 6) {
        ctx.beginPath();
        ctx.moveTo(i + 3, 0);
        ctx.lineTo(i + 3 + size, size);
        ctx.stroke();
      }
      // Subtle gold/copper topstitch seams
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = accentCss;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.6;
      for (let p = 64; p < size; p += 128) {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      break;
    }

    case 'carbon_kevlar': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      const cell = 12;
      for (let y = 0; y < size; y += cell) {
        for (let x = 0; x < size; x += cell) {
          const even = ((x / cell + y / cell) & 1) === 0;
          ctx.fillStyle = even ? baseCss : hexMix(darkTone, accentCss, 0.25);
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
          ctx.fillStyle = even ? lightTone : accentCss;
          ctx.globalAlpha = even ? 0.16 : 0.22;
          ctx.fillRect(x + 1, y + 1, (cell - 2) * 0.45, cell - 2);
          ctx.globalAlpha = 1;
        }
      }
      break;
    }

    case 'galaxy_vortex': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      const gx = size * 0.5;
      const gy = size * 0.5;
      for (let arm = 0; arm < 3; arm++) {
        const baseAng = (arm * Math.PI * 2) / 3;
        for (let step = 0; step < 36; step++) {
          const t = step / 36;
          const r = 10 + t * 112;
          const a = baseAng + t * 4.2;
          const px = gx + Math.cos(a) * r;
          const py = gy + Math.sin(a) * r;
          const rg = ctx.createRadialGradient(px, py, 1, px, py, 18);
          rg.addColorStop(0, step % 2 === 0 ? accentCss : lightTone);
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.34;
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(px, py, 18, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      for (let s = 0; s < 150; s++) {
        ctx.fillStyle = s % 5 === 0 ? accentCss : '#ffffff';
        const sr = s % 8 === 0 ? 2 : 1.1;
        ctx.fillRect(rnd() * size, rnd() * size, sr, sr);
      }
      break;
    }

    case 'lava_ember': {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 65; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        const r = 8 + rnd() * 22;
        const g = ctx.createRadialGradient(x, y, 1, x, y, r);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.35, accentCss);
        g.addColorStop(0.75, baseCss);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.68;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'chrome_ripples': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 8) {
        const shade = Math.sin((y / size) * Math.PI * 4) * 0.5 + 0.5;
        ctx.fillStyle = hexMix(darkTone, lightTone, shade);
        ctx.fillRect(0, y, size, 8);
      }
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 1.5;
      for (let y = 16; y < size; y += 32) {
        ctx.beginPath();
        for (let x = 0; x <= size; x += 8) {
          const py = y + Math.sin((x / size) * Math.PI * 4) * 7;
          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'gold_bars': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      const bw = 64;
      const bh = 32;
      for (let row = 0; row < size / bh; row++) {
        const off = (row % 2) * (bw * 0.5);
        for (let col = -1; col <= size / bw; col++) {
          const x = col * bw + off;
          const y = row * bh;
          const bg = ctx.createLinearGradient(x, y, x + bw, y + bh);
          bg.addColorStop(0, lightTone);
          bg.addColorStop(0.5, baseCss);
          bg.addColorStop(1, hexMix(baseCss, accentCss, 0.4));
          ctx.fillStyle = bg;
          ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
          ctx.strokeStyle = accentCss;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x + 3, y + 3, bw - 6, bh - 6);
        }
      }
      break;
    }

    case 'zebra_stripes': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = secondaryCss;
      for (let row = 0; row < size; row += 28) {
        ctx.beginPath();
        ctx.moveTo(0, row);
        for (let x = 0; x <= size; x += 16) {
          ctx.lineTo(x, row + Math.sin((x / size) * Math.PI * 4 + row) * 6);
        }
        for (let x = size; x >= 0; x -= 16) {
          ctx.lineTo(x, row + 12 + Math.sin((x / size) * Math.PI * 4 + row) * 6);
        }
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'polka_dots': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      const step = 32;
      for (let y = 0; y < size; y += step) {
        const off = ((y / step) % 2) * (step * 0.5);
        for (let x = 0; x < size; x += step) {
          ctx.fillStyle = (x + y) % 64 === 0 ? accentCss : secondaryCss;
          ctx.beginPath();
          ctx.arc((x + off) % size, y + step * 0.5, 8.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'brick_wall': {
      ctx.fillStyle = hexMix(darkTone, '#d6d3d1', 0.35);
      ctx.fillRect(0, 0, size, size);
      const bw = 64;
      const bh = 32;
      for (let row = 0; row < size / bh; row++) {
        const off = (row % 2) * (bw * 0.5);
        for (let col = -1; col <= size / bw; col++) {
          const x = col * bw + off;
          const y = row * bh;
          ctx.fillStyle = (row + col) % 3 === 0 ? midShadow : baseCss;
          ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        }
      }
      break;
    }

    case 'circuit_neon': {
      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = accentCss;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 24; i++) {
        let x = Math.floor(rnd() * 8) * 32 + 16;
        let y = Math.floor(rnd() * 8) * 32 + 16;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 3; s++) {
          if ((i + s) % 2 === 0) x = (x + 32) % size;
          else y = (y + 32) % size;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = baseCss;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'floral_cherry': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = '#3f2618';
      ctx.lineWidth = 2.2;
      for (let b = 0; b < 4; b++) {
        ctx.beginPath();
        ctx.moveTo(0, b * 64 + 16);
        ctx.quadraticCurveTo(size * 0.5, b * 64 + 44, size, b * 64 + 16);
        ctx.stroke();
      }
      for (let f = 0; f < 22; f++) {
        const fx = rnd() * size;
        const fy = rnd() * size;
        ctx.fillStyle = f % 2 === 0 ? '#fbcfe8' : accentCss;
        for (let p = 0; p < 5; p++) {
          const a = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * 5.5, fy + Math.sin(a) * 5.5, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'diamond_plate': {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, size, size);
      const step = 24;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const flip = ((x / step + y / step) % 2) === 0;
          ctx.save();
          ctx.translate(x + step * 0.5, y + step * 0.5);
          ctx.rotate(flip ? Math.PI * 0.25 : -Math.PI * 0.25);
          ctx.fillStyle = lightTone;
          ctx.fillRect(-7, -2.5, 14, 5);
          ctx.fillStyle = darkTone;
          ctx.fillRect(-7, 1.5, 14, 1.5);
          ctx.restore();
        }
      }
      break;
    }

    case 'snake_skin': {
      ctx.fillStyle = darkTone;
      ctx.fillRect(0, 0, size, size);
      const sw = 20;
      const sh = 18;
      for (let row = -1; row <= size / sh + 1; row++) {
        const off = (row % 2) * (sw * 0.5);
        for (let col = -1; col <= size / sw + 1; col++) {
          const x = col * sw + off;
          const y = row * sh;
          ctx.fillStyle = (row + col) % 4 === 0 ? accentCss : (row % 2 === 0 ? baseCss : secondaryCss);
          ctx.beginPath();
          ctx.ellipse(x, y, sw * 0.44, sh * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = darkTone;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
      break;
    }

    case 'rainbow_prism': {
      const bands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#818cf8', '#e879f9'];
      const bw = size / bands.length;
      for (let i = 0; i < bands.length; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(i * bw, 0, bw + 1, size);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      for (let y = 0; y < size; y += 16) {
        ctx.fillRect(0, y, size, 4);
      }
      break;
    }
  }

  const tex = finalizeTexture(c, 4, 2, 2, false);
  skinSurfaceTextureCache.set(key, tex);
  return tex;
}

