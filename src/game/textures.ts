import * as THREE from 'three';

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
