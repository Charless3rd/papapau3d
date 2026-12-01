import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createForestFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0d181e';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mossy patches & soil variation
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 8 + Math.random() * 26;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(20, 48, 34, 0.35)'
        : i % 3 === 1
          ? 'rgba(15, 28, 46, 0.32)'
          : 'rgba(24, 34, 24, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.65, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pine needles & moonlit highlights
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.strokeStyle =
      i % 5 === 0 ? 'rgba(96, 165, 250, 0.14)' : 'rgba(34, 62, 42, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const ang = Math.random() * Math.PI * 2;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * 7, y + Math.sin(ang) * 7);
    ctx.stroke();
  }

  return finalizeTexture(c, anisotropy, 22, 22);
}

export function createMilitaryFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1d221c';
  ctx.fillRect(0, 0, 512, 512);

  // Concrete slab joints
  ctx.strokeStyle = '#2b3229';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Subtle grime & tire tracks
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.18)' : 'rgba(130,140,120,0.07)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 8, 8);
  }

  return finalizeTexture(c, anisotropy, 18, 18);
}

export function createCorrugatedMetalTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#333b32';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 0, 4, 256);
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

  ctx.strokeStyle = '#1f241e';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);

  // Armored slit windows
  ctx.fillStyle = '#09090b';
  ctx.fillRect(36, 72, 68, 22);
  ctx.fillRect(152, 72, 68, 22);
  ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
  ctx.fillRect(40, 76, 60, 14);
  ctx.fillRect(156, 76, 60, 14);

  return finalizeTexture(c, anisotropy);
}

export function createCityFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0d1321';
  ctx.fillRect(0, 0, 512, 512);

  // Sidewalk blocks
  ctx.fillStyle = '#182235';
  ctx.fillRect(42, 42, 428, 428);

  // Asphalt roads around edges
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 36);
  ctx.fillRect(0, 476, 512, 36);
  ctx.fillRect(0, 0, 36, 512);
  ctx.fillRect(476, 0, 36, 512);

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

  return finalizeTexture(c, anisotropy, 12, 12);
}

export function createSkyscraperTexture(
  anisotropy: number,
  glowColor = '#fde047',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 512);

  const cols = 8;
  const rows = 18;
  const padX = 14;
  const padY = 18;
  const cellW = (256 - padX * 2) / cols;
  const cellH = (512 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const lit = Math.random() > 0.34;
      ctx.fillStyle = lit
        ? Math.random() > 0.2
          ? glowColor
          : '#38bdf8'
        : '#090d16';
      ctx.globalAlpha = lit ? 0.65 + Math.random() * 0.35 : 1;
      ctx.fillRect(
        padX + col * cellW + 3,
        padY + r * cellH + 3,
        cellW - 6,
        cellH - 7,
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
