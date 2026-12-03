import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Crosshair, ShieldAlert, X, Zap } from 'lucide-react';
import {
  WEAPON_CATEGORIES,
  WEAPONS,
  type WeaponCategory,
  type WeaponDef,
} from '../game/types';

interface WeaponWheelProps {
  open: boolean;
  currentWeaponIndex: number;
  ownerUnlocked: boolean;
  onSelectWeapon: (index: number) => void;
  onClose: () => void;
}

interface IndexedWeapon extends WeaponDef {
  index: number;
}

const WHEEL_SIZE = 300;
const WHEEL_CENTER = WHEEL_SIZE / 2;
const R_OUTER = 138;
const R_INNER = 54;
const GAP_RAD = 0.036;

function polarPoint(cx: number, cy: number, r: number, angleRad: number): [number, number] {
  return [cx + Math.cos(angleRad) * r, cy + Math.sin(angleRad) * r];
}

function buildWedgePath(startAng: number, endAng: number): string {
  const a0 = startAng + GAP_RAD / 2;
  const a1 = endAng - GAP_RAD / 2;
  const [x0, y0] = polarPoint(WHEEL_CENTER, WHEEL_CENTER, R_OUTER, a0);
  const [x1, y1] = polarPoint(WHEEL_CENTER, WHEEL_CENTER, R_OUTER, a1);
  const [x2, y2] = polarPoint(WHEEL_CENTER, WHEEL_CENTER, R_INNER, a1);
  const [x3, y3] = polarPoint(WHEEL_CENTER, WHEEL_CENTER, R_INNER, a0);
  const largeArc = a1 - a0 > Math.PI ? 1 : 0;
  return [
    `M ${x0.toFixed(2)} ${y0.toFixed(2)}`,
    `A ${R_OUTER} ${R_OUTER} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `L ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `A ${R_INNER} ${R_INNER} 0 ${largeArc} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function categoryGlyph(cat: WeaponCategory): string {
  switch (cat) {
    case 'pistols':
      return 'PST';
    case 'smgs':
      return 'SMG';
    case 'shotguns':
      return 'ESC';
    case 'assault_rifles':
      return 'RFL';
    case 'lmgs':
      return 'LMG';
    case 'snipers':
      return 'SNP';
    case 'heavy':
      return 'PSV';
  }
}

export const WeaponWheel: React.FC<WeaponWheelProps> = ({
  open,
  currentWeaponIndex,
  ownerUnlocked,
  onSelectWeapon,
  onClose,
}) => {
  const availableWeapons = useMemo<IndexedWeapon[]>(() => {
    const out: IndexedWeapon[] = [];
    WEAPONS.forEach((w, index) => {
      if (!w.adminOnly || ownerUnlocked) {
        out.push({ ...w, index });
      }
    });
    return out;
  }, [ownerUnlocked]);

  const currentWeapon = availableWeapons.find((w) => w.index === currentWeaponIndex) ?? availableWeapons[0];

  const [selectedCategory, setSelectedCategory] = useState<WeaponCategory>(
    currentWeapon?.category ?? 'pistols',
  );

  useEffect(() => {
    if (open && currentWeapon) {
      setSelectedCategory(currentWeapon.category);
    }
  }, [open, currentWeapon?.category]);

  const weaponsByCategory = useMemo(() => {
    const map = new Map<WeaponCategory, IndexedWeapon[]>();
    WEAPON_CATEGORIES.forEach((cat) => map.set(cat.id, []));
    availableWeapons.forEach((w) => {
      map.get(w.category)?.push(w);
    });
    return map;
  }, [availableWeapons]);

  const activeCategoryMeta =
    WEAPON_CATEGORIES.find((c) => c.id === selectedCategory) ?? WEAPON_CATEGORIES[0];
  const categoryWeapons = weaponsByCategory.get(selectedCategory) ?? [];

  const stepWithinCategory = (dir: 1 | -1) => {
    if (categoryWeapons.length === 0) return;
    const pos = categoryWeapons.findIndex((w) => w.index === currentWeaponIndex);
    const nextPos =
      pos === -1
        ? 0
        : (pos + dir + categoryWeapons.length) % categoryWeapons.length;
    onSelectWeapon(categoryWeapons[nextPos].index);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        stepWithinCategory(-1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        stepWithinCategory(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, categoryWeapons, currentWeaponIndex, onClose]);

  if (!open) return null;

  const sectorStep = (Math.PI * 2) / WEAPON_CATEGORIES.length;
  const startOffset = -Math.PI / 2 - sectorStep / 2;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-2.5 sm:p-4 pointer-events-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Roda de seleção de armas"
    >
      <div
        className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-zinc-950/96 border border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-zinc-800/90 bg-zinc-900/70 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Crosshair className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="font-display font-bold text-sm sm:text-base text-white tracking-wide truncate">
                RODA DE ARMAS ({availableWeapons.length})
              </div>
              <div className="text-[11px] text-zinc-400 truncate">
                Equipada: <span className="text-amber-300 font-semibold">{currentWeapon?.name}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 touch-manipulation shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Fechar</span>
          </button>
        </div>

        {/* Main body: Radial Wheel + Category Weapon List */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3 p-3 sm:p-4 overflow-y-auto md:overflow-hidden">
          {/* GTA V Style Radial Ring */}
          <div className="flex flex-col items-center justify-center shrink-0">
            <div className="relative w-[240px] h-[240px] sm:w-[292px] sm:h-[292px] select-none">
              <svg
                viewBox={`0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`}
                className="w-full h-full overflow-visible"
              >
                {/* Outer ambient ring */}
                <circle
                  cx={WHEEL_CENTER}
                  cy={WHEEL_CENTER}
                  r={R_OUTER + 5}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1.5"
                />

                {WEAPON_CATEGORIES.map((cat, idx) => {
                  const a0 = startOffset + idx * sectorStep;
                  const a1 = a0 + sectorStep;
                  const mid = (a0 + a1) / 2;
                  const labelR = (R_OUTER + R_INNER) / 2;
                  const [lx, ly] = polarPoint(WHEEL_CENTER, WHEEL_CENTER, labelR, mid);
                  const count = weaponsByCategory.get(cat.id)?.length ?? 0;
                  const isSelected = selectedCategory === cat.id;
                  const hasEquipped = currentWeapon?.category === cat.id;

                  return (
                    <g
                      key={cat.id}
                      onMouseEnter={() => setSelectedCategory(cat.id)}
                      onClick={() => setSelectedCategory(cat.id)}
                      className="cursor-pointer"
                    >
                      <path
                        d={buildWedgePath(a0, a1)}
                        fill={
                          isSelected
                            ? `${cat.accent}42`
                            : hasEquipped
                              ? `${cat.accent}24`
                              : 'rgba(24, 24, 27, 0.92)'
                        }
                        stroke={
                          isSelected
                            ? cat.accent
                            : hasEquipped
                              ? `${cat.accent}aa`
                              : 'rgba(63, 63, 70, 0.85)'
                        }
                        strokeWidth={isSelected ? 2.6 : 1.3}
                      />
                      <text
                        x={lx}
                        y={ly - 5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isSelected ? '#ffffff' : '#e4e4e7'}
                        fontSize="12"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                        style={{ pointerEvents: 'none' }}
                      >
                        {categoryGlyph(cat.id)}
                      </text>
                      <text
                        x={lx}
                        y={ly + 11}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isSelected ? cat.accent : '#a1a1aa'}
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                        style={{ pointerEvents: 'none' }}
                      >
                        {count}
                      </text>
                    </g>
                  );
                })}

                {/* Center Hub */}
                <circle
                  cx={WHEEL_CENTER}
                  cy={WHEEL_CENTER}
                  r={R_INNER - 5}
                  fill="rgba(9, 9, 11, 0.96)"
                  stroke={activeCategoryMeta.accent}
                  strokeWidth="2"
                />
              </svg>

              {/* Center Hub Interactive Overlay */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-[92px] text-center pointer-events-auto">
                  <div
                    className="text-[10px] font-bold uppercase tracking-wider truncate"
                    style={{ color: activeCategoryMeta.accent }}
                  >
                    {activeCategoryMeta.shortLabel}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-300 font-bold leading-tight mt-0.5">
                    {categoryWeapons.length} armas
                  </div>
                  <div className="mt-1.5 flex items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => stepWithinCategory(-1)}
                      title="Arma anterior na categoria"
                      className="w-7 h-7 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 flex items-center justify-center text-zinc-200 touch-manipulation"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepWithinCategory(1)}
                      title="Próxima arma na categoria"
                      className="w-7 h-7 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 flex items-center justify-center text-zinc-200 touch-manipulation"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-1.5 text-[10px] text-zinc-400 text-center">
              Toque ou passe o mouse nos setores · <span className="text-zinc-300 font-mono">TAB / ESC</span> fecha
            </div>
          </div>

          {/* Selected Category Weapons Panel */}
          <div className="flex-1 min-w-0 min-h-[210px] md:min-h-0 flex flex-col rounded-xl bg-zinc-900/70 border border-zinc-800 overflow-hidden">
            <div className="px-3 py-2 border-b border-zinc-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: activeCategoryMeta.accent }}
                />
                <span className="font-display font-bold text-sm text-white truncate">
                  {activeCategoryMeta.label}
                </span>
              </div>
              <span className="text-[11px] font-mono text-zinc-400 shrink-0">
                {categoryWeapons.length} disponíveis
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 content-start">
              {categoryWeapons.map((w) => {
                const isEquipped = w.index === currentWeaponIndex;
                const dps = Math.round((w.damage * w.count) / Math.max(0.02, w.cooldown));
                const badges: string[] = [];
                if (w.explosive) badges.push('Explosiva');
                if (w.homing) badges.push('Teleguiado');
                if (w.emp) badges.push('PEM');
                if (w.pierce) badges.push('Perfurante');
                if (w.firework) badges.push('Fogos');
                if (w.knockback) badges.push('Impulso');

                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      onSelectWeapon(w.index);
                      onClose();
                    }}
                    className={`min-h-[48px] text-left px-3 py-2 rounded-xl border transition-colors touch-manipulation flex flex-col justify-between gap-1 ${
                      isEquipped
                        ? 'bg-emerald-500/18 border-emerald-400 text-white'
                        : 'bg-zinc-950/75 hover:bg-zinc-800/85 border-zinc-800 text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: w.color }}
                        />
                        <span className="text-xs font-bold truncate">{w.name}</span>
                      </div>
                      {w.adminOnly ? (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-[9px] font-bold text-amber-300 flex items-center gap-0.5 shrink-0">
                          <ShieldAlert className="w-2.5 h-2.5" />
                          OWN
                        </span>
                      ) : isEquipped ? (
                        <span className="text-[9px] font-bold uppercase text-emerald-300 shrink-0">
                          Equipada
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
                      <span>
                        Dano {w.damage}
                        {w.count > 1 ? `×${w.count}` : ''} · DPS {dps}
                      </span>
                      {badges.length > 0 && (
                        <span className="text-amber-300 flex items-center gap-0.5 truncate">
                          <Zap className="w-2.5 h-2.5 shrink-0" />
                          {badges[0]}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
