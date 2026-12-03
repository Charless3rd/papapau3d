import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  ActiveGlobalThemeState,
  getGlobalThemeDef,
  WEAPONS,
  type WeaponDef,
  type WeaponId,
} from '../game/types';

interface WeaponWheelProps {
  open: boolean;
  currentWeaponIndex: number;
  ownerUnlocked: boolean;
  globalTheme?: ActiveGlobalThemeState | null;
  onSelectWeapon: (index: number) => void;
  onClose: () => void;
}

interface IndexedWeapon extends WeaponDef {
  index: number;
}

type WheelSlotId =
  | 'pistols'
  | 'lmgs'
  | 'assault_rifles'
  | 'snipers'
  | 'smgs'
  | 'shotguns'
  | 'heavy_guns'
  | 'explosives';

interface WheelSlotDef {
  id: WheelSlotId;
  label: string;
}

// 8-sector GTA V clockwise layout starting at 12 o'clock (Top)
const WHEEL_SLOTS: WheelSlotDef[] = [
  { id: 'pistols', label: 'Pistolas' },
  { id: 'lmgs', label: 'Metralhadoras Leves' },
  { id: 'assault_rifles', label: 'Rifles de Assalto' },
  { id: 'snipers', label: 'Rifles de Precisão' },
  { id: 'smgs', label: 'Submetralhadoras' },
  { id: 'shotguns', label: 'Escopetas' },
  { id: 'heavy_guns', label: 'Armamento Pesado' },
  { id: 'explosives', label: 'Explosivos' },
];

const HEAVY_GUN_IDS = new Set<WeaponId>([
  'minigun',
  'arauto_da_viuva',
  'canhao_eletrico',
  'admin_minigun',
]);

function getSlotForWeapon(w: WeaponDef): WheelSlotId {
  if (w.category === 'heavy') {
    return HEAVY_GUN_IDS.has(w.id) ? 'heavy_guns' : 'explosives';
  }
  return w.category;
}

const SVG_SIZE = 460;
const CENTER = SVG_SIZE / 2;
const R_OUTER = 208;
const R_INNER = 112;
const SECTOR_COUNT = WHEEL_SLOTS.length;
const SECTOR_STEP = (Math.PI * 2) / SECTOR_COUNT;
const START_OFFSET = -Math.PI / 2 - SECTOR_STEP / 2;

function polar(cx: number, cy: number, r: number, angleRad: number): [number, number] {
  return [cx + Math.cos(angleRad) * r, cy + Math.sin(angleRad) * r];
}

function buildWedgePath(a0: number, a1: number): string {
  const [x0, y0] = polar(CENTER, CENTER, R_OUTER, a0);
  const [x1, y1] = polar(CENTER, CENTER, R_OUTER, a1);
  const [x2, y2] = polar(CENTER, CENTER, R_INNER, a1);
  const [x3, y3] = polar(CENTER, CENTER, R_INNER, a0);
  return [
    `M ${x0.toFixed(2)} ${y0.toFixed(2)}`,
    `A ${R_OUTER} ${R_OUTER} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `L ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `A ${R_INNER} ${R_INNER} 0 0 0 ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function buildOuterArcPath(a0: number, a1: number, r: number): string {
  const [x0, y0] = polar(CENTER, CENTER, r, a0);
  const [x1, y1] = polar(CENTER, CENTER, r, a1);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

function clampPct(v: number): number {
  return Math.max(8, Math.min(100, Math.round(v)));
}

function computeWeaponStats(w: WeaponDef) {
  const burstDamage = w.damage * w.count + (w.explosive ? 45 : 0);
  const damage = clampPct(Math.pow(burstDamage / 220, 0.68) * 100);
  const rof = 1 / Math.max(0.02, w.cooldown);
  const fireRate = clampPct((Math.log10(rof + 0.5) / Math.log10(45)) * 100);
  const accuracy = clampPct((1 - Math.min(0.35, w.spread) / 0.38) * 100);
  const effectiveRange = w.speed * (w.life ?? 1.25);
  const range = clampPct((effectiveRange / 360) * 100);
  return { damage, fireRate, accuracy, range };
}

type SilhouetteKind =
  | 'pistol'
  | 'revolver'
  | 'atomizer'
  | 'flare'
  | 'smg'
  | 'micro_smg'
  | 'shotgun'
  | 'double_barrel'
  | 'assault_rifle'
  | 'bullpup'
  | 'lmg'
  | 'sniper'
  | 'minigun'
  | 'railgun'
  | 'rpg'
  | 'grenade_launcher';

function getSilhouetteKind(w: WeaponDef): SilhouetteKind {
  const id = w.id;
  if (id === 'up_n_atomizer') return 'atomizer';
  if (id === 'pistola_sinalizadora' || id === 'pistola_choque') return 'flare';
  if (id.startsWith('revolver_') || id === 'pistola_perico') return 'revolver';
  if (w.category === 'pistols') return 'pistol';

  if (id === 'micro_smg' || id === 'mini_smg') return 'micro_smg';
  if (w.category === 'smgs') return 'smg';

  if (
    id === 'escopeta_cano_duplo' ||
    id === 'escopeta_cano_serrado' ||
    id === 'mosquete'
  ) {
    return 'double_barrel';
  }
  if (w.category === 'shotguns') return 'shotgun';

  if (id === 'rifle_bullpup_mk2' || id === 'rifle_avancado') return 'bullpup';
  if (w.category === 'assault_rifles') return 'assault_rifle';

  if (w.category === 'lmgs') return 'lmg';
  if (w.category === 'snipers') return 'sniper';

  if (id === 'minigun' || id === 'arauto_da_viuva' || id === 'admin_minigun') return 'minigun';
  if (id === 'canhao_eletrico') return 'railgun';
  if (id === 'lanca_foguetes' || id === 'lanca_misseis_teleguiado') return 'rpg';
  return 'grenade_launcher';
}

const WeaponSilhouette: React.FC<{ weapon: WeaponDef; active: boolean }> = ({ weapon, active }) => {
  const kind = getSilhouetteKind(weapon);
  const body = active ? '#ffffff' : '#bcc5d1';
  const dark = active ? '#7ca3c7' : '#4b5563';
  const stroke = '#09090b';

  return (
    <g
      stroke={stroke}
      strokeWidth="2.1"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {kind === 'pistol' && (
        <g>
          <path d="M-24,-8 L22,-8 L22,-1 L10,-1 L7,3 L-5,3 L-8,16 L-19,16 L-15,0 L-24,-1 Z" fill={body} />
          <path d="M-19,-11 L-15,-11 L-15,-8 L-19,-8 Z M16,-11 L20,-11 L20,-8 L16,-8 Z" fill={dark} />
          <path d="M-4,0 L4,0 L3,6 L-5,6 Z" fill="none" strokeWidth="1.6" />
          <rect x="-15" y="1" width="7" height="12" rx="1" fill={dark} />
        </g>
      )}

      {kind === 'revolver' && (
        <g>
          <path d="M-24,-5 L-11,-9 L26,-9 L26,-3 L6,-3 L4,3 L-7,3 L-11,16 L-21,15 L-16,1 Z" fill={body} />
          <rect x="-6" y="-8" width="12" height="9" rx="1.5" fill={dark} />
          <path d="M-3,3 L4,3 L2,8 L-5,8 Z" fill="none" strokeWidth="1.5" />
        </g>
      )}

      {kind === 'flare' && (
        <g>
          <path d="M-22,-9 L18,-9 L18,0 L6,0 L3,4 L-6,4 L-9,16 L-19,16 L-15,1 L-22,1 Z" fill={body} />
          <rect x="2" y="-7" width="16" height="5" fill={dark} />
          <path d="M-4,0 L3,0 L2,6 L-5,6 Z" fill="none" strokeWidth="1.5" />
        </g>
      )}

      {kind === 'atomizer' && (
        <g>
          <path d="M-24,-6 L4,-10 L14,-6 L26,-4 L26,2 L14,4 L4,5 L-6,5 L-10,17 L-20,16 L-15,2 L-24,1 Z" fill={body} />
          <line x1="16" y1="-9" x2="16" y2="7" stroke={body} strokeWidth="2.4" />
          <line x1="21" y1="-7" x2="21" y2="5" stroke={body} strokeWidth="2.2" />
          <circle cx="0" cy="-2" r="3.5" fill={dark} />
        </g>
      )}

      {kind === 'micro_smg' && (
        <g>
          <path d="M-24,-7 L16,-7 L16,1 L26,1 L26,4 L16,4 L16,5 L-20,5 L-20,-1 L-24,-1 Z" fill={body} />
          <rect x="-8" y="5" width="9" height="14" rx="1" fill={dark} />
          <rect x="-6" y="18" width="6" height="6" fill={body} />
          <path d="M-22,-7 L-28,-3 L-28,4 L-20,4" fill="none" strokeWidth="2" />
        </g>
      )}

      {kind === 'smg' && (
        <g>
          <path d="M-34,-5 L-18,-9 L18,-9 L22,-5 L34,-5 L34,-1 L20,-1 L16,4 L-4,4 L-8,14 L-16,14 L-12,4 L-34,7 Z" fill={body} />
          <rect x="-2" y="4" width="6" height="14" rx="1" transform="rotate(8 -2 4)" fill={dark} />
          <rect x="10" y="4" width="5" height="9" rx="1" fill={dark} />
          <rect x="-8" y="-13" width="12" height="4" fill={dark} />
        </g>
      )}

      {kind === 'shotgun' && (
        <g>
          <path d="M-40,2 L-22,-5 L20,-5 L40,-5 L40,-1 L16,-1 L14,3 L34,3 L34,6 L10,6 L-12,6 L-19,12 L-38,14 Z" fill={body} />
          <rect x="8" y="-1" width="18" height="6" rx="1" fill={dark} />
          <path d="M-14,5 L-9,5 L-11,10 L-16,10 Z" fill="none" strokeWidth="1.5" />
        </g>
      )}

      {kind === 'double_barrel' && (
        <g>
          <path d="M-38,3 L-20,-4 L40,-4 L40,2 L-6,2 L-16,10 L-36,12 Z" fill={body} />
          <line x1="-8" y1="-1" x2="39" y2="-1" stroke={dark} strokeWidth="1.6" />
          <rect x="-20" y="-3" width="13" height="6" fill={dark} />
        </g>
      )}

      {kind === 'assault_rifle' && (
        <g>
          <path d="M-40,-1 L-20,-7 L16,-7 L24,-4 L40,-4 L40,-1 L24,-1 L22,2 L-8,2 L-12,12 L-19,12 L-16,2 L-40,7 Z" fill={body} />
          <path d="M-3,2 L4,2 L8,16 L0,17 Z" fill={dark} />
          <rect x="-8" y="-12" width="16" height="5" rx="1" fill={dark} />
          <rect x="12" y="2" width="4" height="7" fill={dark} />
        </g>
      )}

      {kind === 'bullpup' && (
        <g>
          <path d="M-34,-7 L18,-7 L24,-4 L38,-4 L38,0 L24,0 L20,3 L-30,5 L-34,9 Z" fill={body} />
          <path d="M-6,-13 L14,-13 L16,-7 L-8,-7 Z" fill={dark} />
          <rect x="-24" y="4" width="8" height="12" rx="1" fill={dark} />
          <rect x="-10" y="3" width="6" height="11" rx="1" fill={body} />
        </g>
      )}

      {kind === 'lmg' && (
        <g>
          <path d="M-44,-3 L-22,-8 L18,-8 L22,-5 L44,-5 L44,-1 L22,-1 L20,3 L-12,3 L-16,13 L-23,13 L-20,3 L-44,8 Z" fill={body} />
          <rect x="-6" y="3" width="15" height="13" rx="1.5" fill={dark} />
          <rect x="-12" y="-12" width="18" height="4" fill={dark} />
          <line x1="20" y1="3" x2="26" y2="12" stroke={dark} strokeWidth="2.2" />
          <line x1="20" y1="3" x2="16" y2="12" stroke={dark} strokeWidth="2.2" />
        </g>
      )}

      {kind === 'sniper' && (
        <g>
          <path d="M-44,0 L-22,-5 L16,-5 L44,-5 L46,-7 L46,-1 L44,-3 L16,-3 L10,3 L-12,3 L-16,13 L-23,13 L-20,3 L-44,8 Z" fill={body} />
          <path d="M-12,-13 L14,-13 L16,-10 L12,-9 L-10,-9 L-14,-10 Z" fill={dark} />
          <line x1="-5" y1="-9" x2="-5" y2="-5" stroke={stroke} strokeWidth="2" />
          <line x1="6" y1="-9" x2="6" y2="-5" stroke={stroke} strokeWidth="2" />
          <rect x="-4" y="3" width="11" height="8" rx="1" fill={dark} />
          <line x1="14" y1="3" x2="19" y2="12" stroke={dark} strokeWidth="2" />
        </g>
      )}

      {kind === 'minigun' && (
        <g>
          {/* Rear chainsaw handle & motor */}
          <path d="M-44,-2 L-36,-8 L-22,-8 L-18,-10 L6,-10 L10,-6 L10,8 L-18,8 L-26,6 L-44,6 Z" fill={body} />
          <path d="M-42,0 L-32,0 L-32,4 L-42,4 Z" fill="none" strokeWidth="1.8" />
          {/* Top vertical carry handle */}
          <path d="M-12,-10 L-12,-17 L-3,-17 L-3,-10" fill="none" stroke={body} strokeWidth="3.2" />
          <rect x="-15" y="-19" width="15" height="3.5" rx="1" fill={dark} />
          {/* Lower ammo drum */}
          <rect x="-18" y="6" width="16" height="9" rx="2" fill={dark} />
          {/* 6-barrel cluster + clamp collars */}
          <rect x="10" y="-5" width="35" height="2.4" fill={body} />
          <rect x="10" y="-1.2" width="35" height="2.4" fill={body} />
          <rect x="10" y="2.6" width="35" height="2.4" fill={body} />
          <rect x="22" y="-6.5" width="3.5" height="13" fill={dark} />
          <rect x="38" y="-6.5" width="3.5" height="13" fill={dark} />
        </g>
      )}

      {kind === 'railgun' && (
        <g>
          <path d="M-42,-2 L-22,-8 L14,-8 L44,-6 L44,-1 L16,-1 L16,2 L44,2 L44,6 L14,6 L-12,6 L-17,14 L-25,14 L-21,5 L-42,7 Z" fill={body} />
          <rect x="16" y="-2" width="24" height="5" fill={dark} />
          <rect x="-12" y="-13" width="20" height="5" fill={dark} />
        </g>
      )}

      {kind === 'rpg' && (
        <g>
          <path d="M-40,-5 L22,-5 L22,4 L-40,4 L-44,6 L-44,-7 Z" fill={body} />
          <path d="M22,-4 L34,-8 L44,0 L34,8 L22,3 Z" fill={dark} />
          <rect x="-12" y="4" width="6" height="11" fill={dark} />
          <rect x="4" y="4" width="5" height="10" fill={dark} />
          <rect x="-16" y="-10" width="9" height="5" fill={dark} />
        </g>
      )}

      {kind === 'grenade_launcher' && (
        <g>
          <path d="M-36,-2 L-18,-7 L-6,-7 L-4,-11 L10,-11 L12,-6 L36,-6 L36,2 L12,2 L10,9 L-6,9 L-8,3 L-18,3 L-22,12 L-29,12 L-25,3 L-36,7 Z" fill={body} />
          <circle cx="3" cy="-1" r="7.5" fill={dark} />
          <circle cx="0" cy="-3" r="1.8" fill={stroke} stroke="none" />
          <circle cx="6" cy="-3" r="1.8" fill={stroke} stroke="none" />
          <circle cx="3" cy="2" r="1.8" fill={stroke} stroke="none" />
        </g>
      )}
    </g>
  );
};

export const WeaponWheel: React.FC<WeaponWheelProps> = ({
  open,
  currentWeaponIndex,
  ownerUnlocked,
  globalTheme,
  onSelectWeapon,
  onClose,
}) => {
  const wheelBoxRef = useRef<HTMLDivElement | null>(null);
  const themeUi = globalTheme ? getGlobalThemeDef(globalTheme.id)?.ui ?? null : null;
  const wheelAccent = themeUi?.accentHex ?? '#60b5ff';
  const wheelSecondary = themeUi?.secondaryHex ?? '#bae6fd';

  const availableWeapons = useMemo<IndexedWeapon[]>(() => {
    const out: IndexedWeapon[] = [];
    WEAPONS.forEach((w, index) => {
      if (!w.adminOnly || ownerUnlocked) {
        out.push({ ...w, index });
      }
    });
    return out;
  }, [ownerUnlocked]);

  const weaponsBySlot = useMemo(() => {
    const map = new Map<WheelSlotId, IndexedWeapon[]>();
    WHEEL_SLOTS.forEach((s) => map.set(s.id, []));
    availableWeapons.forEach((w) => {
      map.get(getSlotForWeapon(w))?.push(w);
    });
    return map;
  }, [availableWeapons]);

  const currentWeapon =
    availableWeapons.find((w) => w.index === currentWeaponIndex) ?? availableWeapons[0];

  const currentWeaponSlot = currentWeapon ? getSlotForWeapon(currentWeapon) : 'pistols';

  const [selectedSlot, setSelectedSlot] = useState<WheelSlotId>(currentWeaponSlot);
  const [rememberedWeaponBySlot, setRememberedWeaponBySlot] = useState<
    Partial<Record<WheelSlotId, number>>
  >({});

  useEffect(() => {
    if (!open || !currentWeapon) return;
    const slot = getSlotForWeapon(currentWeapon);
    setSelectedSlot(slot);
    setRememberedWeaponBySlot((prev) => ({
      ...prev,
      [slot]: currentWeapon.index,
    }));
  }, [open, currentWeapon?.index]);

  const getSlotActiveWeapon = useCallback(
    (slotId: WheelSlotId): { weapon: IndexedWeapon | undefined; pos: number; total: number } => {
      const list = weaponsBySlot.get(slotId) ?? [];
      if (list.length === 0) return { weapon: undefined, pos: 0, total: 0 };
      if (slotId === currentWeaponSlot && currentWeapon) {
        const idx = list.findIndex((w) => w.index === currentWeapon.index);
        if (idx !== -1) return { weapon: list[idx], pos: idx + 1, total: list.length };
      }
      const rememberedIdx = rememberedWeaponBySlot[slotId];
      if (typeof rememberedIdx === 'number') {
        const idx = list.findIndex((w) => w.index === rememberedIdx);
        if (idx !== -1) return { weapon: list[idx], pos: idx + 1, total: list.length };
      }
      return { weapon: list[0], pos: 1, total: list.length };
    },
    [weaponsBySlot, currentWeaponSlot, currentWeapon, rememberedWeaponBySlot],
  );

  const activeSlotInfo = getSlotActiveWeapon(selectedSlot);
  const activeWeapon = activeSlotInfo.weapon ?? currentWeapon;

  const activateSlot = useCallback(
    (slotId: WheelSlotId) => {
      setSelectedSlot(slotId);
      const info = getSlotActiveWeapon(slotId);
      if (info.weapon && info.weapon.index !== currentWeaponIndex) {
        setRememberedWeaponBySlot((prev) => ({ ...prev, [slotId]: info.weapon!.index }));
        onSelectWeapon(info.weapon.index);
      }
    },
    [getSlotActiveWeapon, currentWeaponIndex, onSelectWeapon],
  );

  const stepWithinSlot = useCallback(
    (dir: 1 | -1) => {
      const list = weaponsBySlot.get(selectedSlot) ?? [];
      if (list.length === 0) return;
      const curPos = list.findIndex((w) => w.index === (activeWeapon?.index ?? currentWeaponIndex));
      const nextPos = curPos === -1 ? 0 : (curPos + dir + list.length) % list.length;
      const nextWeapon = list[nextPos];
      setRememberedWeaponBySlot((prev) => ({ ...prev, [selectedSlot]: nextWeapon.index }));
      if (nextWeapon.index !== currentWeaponIndex) {
        onSelectWeapon(nextWeapon.index);
      }
    },
    [weaponsBySlot, selectedSlot, activeWeapon?.index, currentWeaponIndex, onSelectWeapon],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      // Never intercept WASD or Space so the player can keep moving freely while switching weapons
      if (e.code === 'Escape' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        stepWithinSlot(-1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        stepWithinSlot(1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose, stepWithinSlot]);

  // Radial mouse tracking across the full viewport while open (with center deadzone for < > buttons)
  const updateSlotFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = wheelBoxRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const scale = rect.width / SVG_SIZE;
      const innerDeadzone = (R_INNER - 4) * scale;
      if (dist < innerDeadzone) return;

      let ang = Math.atan2(dy, dx) - START_OFFSET;
      while (ang < 0) ang += Math.PI * 2;
      while (ang >= Math.PI * 2) ang -= Math.PI * 2;
      const idx = Math.floor(ang / SECTOR_STEP) % SECTOR_COUNT;
      const slotId = WHEEL_SLOTS[idx].id;
      if (slotId !== selectedSlot) {
        activateSlot(slotId);
      }
    },
    [selectedSlot, activateSlot],
  );

  useEffect(() => {
    if (!open) return;
    const onWinPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      updateSlotFromClientPoint(e.clientX, e.clientY);
    };
    const onWinWheel = (e: WheelEvent) => {
      e.stopPropagation();
      stepWithinSlot(e.deltaY > 0 ? 1 : -1);
    };
    window.addEventListener('pointermove', onWinPointerMove, { passive: true });
    window.addEventListener('wheel', onWinWheel, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointermove', onWinPointerMove);
      window.removeEventListener('wheel', onWinWheel, { capture: true });
    };
  }, [open, updateSlotFromClientPoint, stepWithinSlot]);

  if (!open || !activeWeapon) return null;

  const stats = computeWeaponStats(activeWeapon);
  const specialTags: string[] = [];
  if (activeWeapon.adminOnly) specialTags.push('OWNER');
  if (activeWeapon.explosive) specialTags.push('Explosiva');
  if (activeWeapon.homing) specialTags.push('Teleguiada');
  if (activeWeapon.emp) specialTags.push('PEM');
  if (activeWeapon.pierce) specialTags.push('Perfurante');
  if (activeWeapon.firework) specialTags.push('Fogos');

  const statRows = [
    { label: 'Dano', value: stats.damage },
    { label: 'Cadência', value: stats.fireRate },
    { label: 'Precisão', value: stats.accuracy },
    { label: 'Alcance', value: stats.range },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/28 pointer-events-none select-none"
      role="dialog"
      aria-modal="false"
      aria-label="Roda de seleção de armas"
    >
      {/* Top-Right GTA V Weapon Stats Box */}
      <div
        className="fixed top-2.5 right-2.5 sm:top-4 sm:right-4 w-44 sm:w-56 theme-surface border px-3 py-2.5 shadow-2xl pointer-events-none"
        style={{
          borderRadius: 0,
          borderColor: themeUi ? wheelAccent : 'rgba(255,255,255,0.16)',
        }}
      >
        <div className="space-y-2">
          {statRows.map((row) => (
            <div key={row.label}>
              <div className="text-[11px] sm:text-xs font-semibold text-white leading-none mb-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                {row.label}
              </div>
              <div className="relative h-[7px] w-full bg-white/25 overflow-hidden">
                <div
                  className="h-full transition-[width] duration-150 ease-out"
                  style={{
                    width: `${row.value}%`,
                    backgroundColor: themeUi ? wheelAccent : '#ffffff',
                  }}
                />
                {/* 5-segment GTA V vertical dividers */}
                <div className="absolute inset-0 grid grid-cols-5 pointer-events-none">
                  <div className="border-r border-black/80" />
                  <div className="border-r border-black/80" />
                  <div className="border-r border-black/80" />
                  <div className="border-r border-black/80" />
                  <div />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Centered GTA V Radial Weapon Wheel (rounded-full pointer-events-auto so touch joysticks outside stay active) */}
      <div
        ref={wheelBoxRef}
        className="relative w-[min(82vw,72dvh,420px)] h-[min(82vw,72dvh,420px)] rounded-full flex items-center justify-center pointer-events-auto"
      >
        <svg
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          className="w-full h-full overflow-visible"
        >
          <defs>
            <radialGradient id="gtavSelectedWedgeGrad" cx="50%" cy="50%" r="50%">
              <stop offset="48%" stopColor={themeUi ? `${wheelSecondary}85` : 'rgba(186, 224, 255, 0.52)'} />
              <stop offset="80%" stopColor={themeUi ? `${wheelAccent}cc` : 'rgba(85, 168, 248, 0.78)'} />
              <stop offset="100%" stopColor={themeUi ? `${wheelAccent}eb` : 'rgba(56, 152, 248, 0.92)'} />
            </radialGradient>
            <radialGradient id="gtavSelectedIconAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={themeUi ? `${wheelSecondary}6b` : 'rgba(224, 242, 254, 0.42)'} />
              <stop offset="60%" stopColor={themeUi ? `${wheelAccent}30` : 'rgba(96, 181, 255, 0.18)'} />
              <stop offset="100%" stopColor={themeUi ? `${wheelAccent}00` : 'rgba(96, 181, 255, 0)'} />
            </radialGradient>
            <radialGradient id="gtavCenterHaze" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(12, 16, 22, 0.6)" />
              <stop offset="80%" stopColor="rgba(12, 16, 22, 0.44)" />
              <stop offset="100%" stopColor="rgba(12, 16, 22, 0.16)" />
            </radialGradient>
            <filter id="gtavSelectedWeaponGlow" x="-45%" y="-45%" width="190%" height="190%">
              <feDropShadow dx="0" dy="0" stdDeviation="4.2" floodColor={wheelSecondary} floodOpacity="0.95" />
              <feDropShadow dx="0" dy="0" stdDeviation="1.8" floodColor="#ffffff" floodOpacity="0.85" />
            </filter>
            <filter id="gtavSelectedArcGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor={wheelAccent} floodOpacity="0.9" />
            </filter>
          </defs>

          {/* Subtle translucent backing inside center hole for crisp white text legibility */}
          <circle cx={CENTER} cy={CENTER} r={R_INNER} fill="url(#gtavCenterHaze)" />

          {/* 8 GTA V Wedge Sectors (active sector rendered last so its zoom & glow sit cleanly on top) */}
          {WHEEL_SLOTS.map((slot, idx) => ({ slot, idx }))
            .sort((a, b) => Number(selectedSlot === a.slot.id) - Number(selectedSlot === b.slot.id))
            .map(({ slot, idx }) => {
              const a0 = START_OFFSET + idx * SECTOR_STEP;
              const a1 = a0 + SECTOR_STEP;
              const mid = (a0 + a1) / 2;
              const isSelected = selectedSlot === slot.id;
              const isEquippedSlot = currentWeaponSlot === slot.id;
              const slotInfo = getSlotActiveWeapon(slot.id);
              const w = slotInfo.weapon;
              const iconR = (R_OUTER + R_INNER) / 2 - 4;
              const [ix, iy] = polar(CENTER, CENTER, iconR, mid);
              const iconScale = isSelected ? 0.96 : 0.74;

              return (
                <g
                  key={slot.id}
                  className="cursor-pointer"
                  onClick={() => {
                    if (isSelected) {
                      onClose();
                    } else {
                      activateSlot(slot.id);
                    }
                  }}
                >
                  <path
                    d={buildWedgePath(a0, a1)}
                    fill={
                      isSelected
                        ? 'url(#gtavSelectedWedgeGrad)'
                        : themeUi
                          ? 'rgba(24, 24, 34, 0.72)'
                          : 'rgba(78, 86, 98, 0.66)'
                    }
                    stroke={
                      isSelected
                        ? themeUi
                          ? `${wheelSecondary}d9`
                          : 'rgba(186, 230, 253, 0.85)'
                        : 'rgba(10, 14, 20, 0.72)'
                    }
                    strokeWidth={isSelected ? '2.2' : '1.6'}
                  />

                  {/* Outer bright GTA V accent arc on selected or equipped wedge */}
                  {(isSelected || isEquippedSlot) && (
                    <path
                      d={buildOuterArcPath(a0, a1, isSelected ? R_OUTER + 0.5 : R_OUTER - 1.5)}
                      fill="none"
                      stroke={isSelected ? wheelAccent : themeUi ? wheelSecondary : '#2563eb'}
                      strokeWidth={isSelected ? 5.5 : 3.2}
                      strokeLinecap="butt"
                      filter={isSelected ? 'url(#gtavSelectedArcGlow)' : undefined}
                      style={{ pointerEvents: 'none' }}
                    />
                  )}

                  {/* Luminous radial aura behind zoomed weapon */}
                  {isSelected && w && (
                    <circle
                      cx={ix}
                      cy={iy - 5}
                      r={36}
                      fill="url(#gtavSelectedIconAura)"
                      style={{ pointerEvents: 'none' }}
                    />
                  )}

                  {w && (
                    <g
                      transform={`translate(${ix.toFixed(2)}, ${(iy - (isSelected ? 6 : 4)).toFixed(2)})`}
                      style={{ pointerEvents: 'none' }}
                    >
                      <g
                        filter={isSelected ? 'url(#gtavSelectedWeaponGlow)' : undefined}
                        style={{
                          transform: `scale(${iconScale})`,
                          transformBox: 'view-box',
                          transformOrigin: '0px 0px',
                          transition: 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1), filter 130ms ease-out',
                        }}
                      >
                        <WeaponSilhouette weapon={w} active={isSelected} />
                      </g>
                    </g>
                  )}

                  {/* Slot sub-weapon count (GTA V ammo-style crisp white/slate numerals) */}
                  {w && (
                    <text
                      x={ix}
                      y={iy + (isSelected ? 24 : 21)}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={isSelected ? '13.5' : '12.5'}
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                      stroke="#09090b"
                      strokeWidth="3.2"
                      paintOrder="stroke"
                      style={{ pointerEvents: 'none' }}
                    >
                      <tspan fill={isSelected ? '#e0f2fe' : '#ffffff'}>{slotInfo.pos}</tspan>
                      <tspan fill={isSelected ? '#bae6fd' : '#cbd5e1'} fontSize="10.5">
                        {` /${slotInfo.total}`}
                      </tspan>
                    </text>
                  )}
                </g>
              );
            })}
        </svg>

        {/* Center Hub: Weapon Name + < pos / total > Selector */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[46%] max-w-[195px] text-center flex flex-col items-center pointer-events-auto">
            <button
              type="button"
              onClick={onClose}
              title="Confirmar arma equipada"
              className="font-sans font-bold text-sm sm:text-[17px] leading-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.98)] hover:text-sky-200 transition-colors cursor-pointer px-1"
              style={{ textWrap: 'balance' }}
            >
              {activeWeapon.name}
            </button>

            <div className="mt-1.5 flex items-center justify-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => stepWithinSlot(-1)}
                aria-label="Arma anterior na categoria"
                style={{ color: themeUi ? wheelAccent : '#45a3ff' }}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center hover:text-white active:scale-90 transition cursor-pointer touch-manipulation drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3]" />
              </button>

              <span className="font-num text-xs sm:text-sm font-bold text-white tabular-nums drop-shadow-[0_2px_3px_rgba(0,0,0,0.98)] min-w-[44px]">
                {activeSlotInfo.pos} / {activeSlotInfo.total}
              </span>

              <button
                type="button"
                onClick={() => stepWithinSlot(1)}
                aria-label="Próxima arma na categoria"
                style={{ color: themeUi ? wheelAccent : '#45a3ff' }}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center hover:text-white active:scale-90 transition cursor-pointer touch-manipulation drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3]" />
              </button>
            </div>

            {specialTags.length > 0 && (
              <div
                className="mt-1 text-[10px] sm:text-[11px] font-semibold text-sky-200/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] truncate max-w-full"
                style={themeUi ? { color: wheelSecondary } : undefined}
              >
                {specialTags.join(' · ')}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subtle Bottom Helper / Touch Confirm */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3 text-[11px] text-white/85 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] pointer-events-none">
        <span className="hidden sm:inline">
          WASD move · Mouse escolhe · Scroll ou Setas troca arma · Solte TAB para equipar
        </span>
        <button
          type="button"
          onClick={onClose}
          className="sm:hidden px-3.5 py-1.5 bg-black/75 border border-white/25 text-white font-semibold text-xs touch-manipulation pointer-events-auto"
        >
          Equipar e Fechar
        </button>
      </div>
    </div>
  );
};
