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

import { WeaponSilhouette } from './weaponIcons';


export const WeaponWheel: React.FC<WeaponWheelProps> = ({
  open,
  currentWeaponIndex,
  ownerUnlocked,
  globalTheme,
  onSelectWeapon,
  onClose,
}) => {
  const wheelBoxRef = useRef<HTMLDivElement | null>(null);
  const virtualCursorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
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
    if (!open) return;
    virtualCursorRef.current = { x: 0, y: 0 };
    if (!currentWeapon) return;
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

  const updateSlotFromDelta = useCallback(
    (dx: number, dy: number, minDeadzone = 20) => {
      const dist = Math.hypot(dx, dy);
      if (dist < minDeadzone) return;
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

  // Radial mouse tracking across the full viewport while open (supports both unlocked & FPS pointer-locked movement)
  const updateSlotFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = wheelBoxRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const scale = rect.width / SVG_SIZE;
      const innerDeadzone = (R_INNER - 4) * scale;
      updateSlotFromDelta(dx, dy, innerDeadzone);
    },
    [updateSlotFromDelta],
  );

  useEffect(() => {
    if (!open) return;
    const onWinPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (document.pointerLockElement) {
        const vx = virtualCursorRef.current.x + (e.movementX || 0);
        const vy = virtualCursorRef.current.y + (e.movementY || 0);
        const len = Math.hypot(vx, vy);
        const maxR = 160;
        if (len > maxR) {
          virtualCursorRef.current.x = (vx / len) * maxR;
          virtualCursorRef.current.y = (vy / len) * maxR;
        } else {
          virtualCursorRef.current.x = vx;
          virtualCursorRef.current.y = vy;
        }
        updateSlotFromDelta(virtualCursorRef.current.x, virtualCursorRef.current.y, 24);
        return;
      }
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
  }, [open, updateSlotFromClientPoint, updateSlotFromDelta, stepWithinSlot]);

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
