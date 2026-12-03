import React, { useRef } from 'react';
import {
  ArrowRight,
  Backpack,
  Bot,
  Camera,
  Crosshair,
  Crown,
  Flame,
  HeartPulse,
  LogOut,
  Magnet,
  Moon,
  Music,
  Orbit,
  Palette,
  Radio,
  Rocket,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Users,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { HudSnapshot, PHASE_META, SkillSlot, WEAPONS } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  musicOn: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleCamera: () => void;
  onCycleWeapon: () => void;
  onOpenInventory: () => void;
  onOpenSkins: () => void;
  onOpenAdmin: () => void;
  onLeaveRoom?: () => void;
  onUseSkill: (slot: SkillSlot) => void;
  onAdvancePhase: () => void;
  onDismissPhasePrompt: () => void;
  onOpenPhasePrompt: () => void;
  onDashOrFire: () => void;
  onTouchMove: (dx: number, dy: number, active: boolean, firing?: boolean) => void;
}

function formatMeters(m: number): string {
  if (m >= 1000) return `${Math.round(m).toLocaleString('pt-BR')}m`;
  return `${m.toFixed(1)}m`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  musicOn,
  onToggleMute,
  onToggleMusic,
  onToggleCamera,
  onCycleWeapon,
  onOpenInventory,
  onOpenSkins,
  onOpenAdmin,
  onLeaveRoom,
  onUseSkill,
  onAdvancePhase,
  onDismissPhasePrompt,
  onOpenPhasePrompt,
  onDashOrFire,
  onTouchMove,
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const touchIdRef = useRef<number | null>(null);

  const totalInv = hud.inventory.reduce((sum, item) => sum + item.qty, 0);
  const isArmed = hud.phase >= 2;
  const maxWeapons = hud.adminUnlocked ? WEAPONS.length : 6;
  const phaseMeta = PHASE_META[hud.phase];

  const primaryValue =
    hud.phase >= 3
      ? formatMeters(hud.meters)
      : hud.phase === 2
        ? `${hud.kills} / ${hud.phase2Goal}`
        : `${hud.meters.toFixed(1)}m`;

  const primaryLabel =
    hud.phase >= 3
      ? `Fase ${hud.phase}: ${phaseMeta.title}`
      : hud.phase === 2
        ? 'Inimigos Armados'
        : 'Tamanho 3D';

  const secondaryText =
    hud.phase >= 3
      ? phaseMeta.objectiveMode === 'boss_rush' && hud.boss.active
        ? `${hud.furyMultiplier.toFixed(1)}x Fúria · Chefão na Arena`
        : `${hud.furyMultiplier.toFixed(1)}x Fúria · ${hud.phaseProgress}/${hud.phaseGoal} ${hud.phaseObjectiveLabel}`
      : hud.phase === 2
        ? `${hud.kills} eliminados`
        : `${hud.eaten} devorados`;

  const handleJoystick = (clientX: number, clientY: number) => {
    const zone = joyRef.current;
    const knob = knobRef.current;
    if (!zone || !knob) return;
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxDist = rect.width / 2 - 14;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxDist) {
      dx = (dx / dist) * maxDist;
      dy = (dy / dist) * maxDist;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    onTouchMove(dx / maxDist, dy / maxDist, true);
  };

  const resetJoystick = () => {
    touchIdRef.current = null;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    onTouchMove(0, 0, false);
  };

  const skillDefs = isArmed
    ? [
        { slot: 's1' as const, keyHint: 'Q/1', name: 'Chuva 360', icon: Wind, border: 'border-emerald-400/80', text: 'text-emerald-300' },
        { slot: 's2' as const, keyHint: 'E/2', name: 'Granadas', icon: Flame, border: 'border-purple-400/80', text: 'text-purple-300' },
        { slot: 's3' as const, keyHint: 'R/3', name: 'Escudo', icon: Shield, border: 'border-sky-400/80', text: 'text-sky-300' },
        { slot: 's4' as const, keyHint: 'F/4', name: 'Orbital', icon: Zap, border: 'border-red-400/80', text: 'text-red-300' },
        { slot: 's5' as const, keyHint: 'X/5', name: 'PEM', icon: Radio, border: 'border-cyan-400/80', text: 'text-cyan-300' },
        { slot: 's6' as const, keyHint: 'Z/6', name: 'Laser', icon: Sparkles, border: 'border-amber-400/80', text: 'text-amber-300' },
        { slot: 's7' as const, keyHint: 'G/7', name: 'Mísseis', icon: Rocket, border: 'border-orange-400/80', text: 'text-orange-300' },
        { slot: 's8' as const, keyHint: 'T/8', name: 'Drones', icon: Bot, border: 'border-teal-400/80', text: 'text-teal-300' },
        { slot: 's9' as const, keyHint: 'Y/9', name: 'B. Negro', icon: Orbit, border: 'border-violet-400/80', text: 'text-violet-300' },
        { slot: 's10' as const, keyHint: 'U/0', name: 'Supernova', icon: Sun, border: 'border-yellow-400/80', text: 'text-yellow-300' },
      ]
    : [
        { slot: 's1' as const, keyHint: 'Q/1', name: 'Vórtice', icon: Wind, border: 'border-emerald-400/80', text: 'text-emerald-300' },
        { slot: 's2' as const, keyHint: 'E/2', name: 'Grito', icon: Sparkles, border: 'border-purple-400/80', text: 'text-purple-300' },
        { slot: 's3' as const, keyHint: 'R/3', name: 'Fúria', icon: Flame, border: 'border-red-400/80', text: 'text-red-300' },
        { slot: 's4' as const, keyHint: 'F/4', name: 'Ímpeto', icon: Zap, border: 'border-amber-400/80', text: 'text-amber-300' },
        { slot: 's5' as const, keyHint: 'X/5', name: 'Sísmico', icon: Waves, border: 'border-orange-400/80', text: 'text-orange-300' },
        { slot: 's6' as const, keyHint: 'Z/6', name: 'Magnético', icon: Magnet, border: 'border-cyan-400/80', text: 'text-cyan-300' },
        { slot: 's7' as const, keyHint: 'G/7', name: 'Espinhos', icon: Shield, border: 'border-lime-400/80', text: 'text-lime-300' },
        { slot: 's8' as const, keyHint: 'T/8', name: 'Regen', icon: HeartPulse, border: 'border-emerald-400/80', text: 'text-emerald-300' },
        { slot: 's9' as const, keyHint: 'Y/9', name: 'Eclipse', icon: Moon, border: 'border-indigo-400/80', text: 'text-indigo-300' },
        { slot: 's10' as const, keyHint: 'U/0', name: 'Rugido', icon: Volume2, border: 'border-rose-400/80', text: 'text-rose-300' },
      ];

  const unlockedMeta = hud.unlockedNextPhase ? PHASE_META[hud.unlockedNextPhase] : null;
  const isAdminWeapon = hud.weaponIndex === 6;

  return (
    <>
      {/* Top Perimeter Bar */}
      <div className="fixed top-0 left-0 w-full p-3 sm:p-4 flex justify-between items-start gap-2 pointer-events-none z-20">
        <div className="flex flex-col gap-1.5">
          <div className="bg-zinc-950/90 border border-zinc-700/80 rounded-2xl px-3.5 py-2 shadow-xl flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
              {hud.phase === 2 ? <Skull className="w-5 h-5" /> : <Crown className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-[11px] text-zinc-400 font-semibold leading-tight">{primaryLabel}</div>
              <div className="font-num text-xl sm:text-2xl font-bold text-amber-300 leading-none">
                {primaryValue}
              </div>
            </div>
          </div>

          <div className="bg-zinc-950/90 border border-zinc-800 rounded-xl px-3 py-1 text-xs text-zinc-300 font-medium font-num">
            {secondaryText}
          </div>

          {hud.unlockedNextPhase !== null && (
            <button
              onClick={onOpenPhasePrompt}
              className="pointer-events-auto bg-emerald-950/95 hover:bg-emerald-900 border border-emerald-400/85 rounded-xl px-3 py-1.5 text-xs font-game text-emerald-200 flex items-center justify-between gap-2 shadow-lg transition active:scale-95 cursor-pointer"
            >
              <span>Fase {hud.unlockedNextPhase} Liberada</span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-300" />
            </button>
          )}

          {hud.multiplayer.mode === 'multiplayer' && (
            <div className="bg-zinc-950/88 border border-emerald-500/45 rounded-xl px-2.5 py-1.5 text-[11px] text-zinc-200 shadow-lg w-52 sm:w-56">
              <div className="flex items-center justify-between text-emerald-300 font-bold mb-1">
                <span className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  <span>Sala {hud.multiplayer.roomCode}</span>
                </span>
                <span className="font-num text-zinc-300">
                  {hud.multiplayer.playersOnline} online
                </span>
              </div>
              <div className="space-y-0.5">
                {hud.multiplayer.leaderboard.slice(0, 5).map((p, idx) => {
                  const isMe = p.id === hud.multiplayer.playerId;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between gap-1.5 px-1.5 py-0.5 rounded ${
                        isMe ? 'bg-amber-500/15 text-amber-200 font-bold' : 'text-zinc-300'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: p.colorCss }}
                        />
                        <span className="truncate">
                          {idx + 1}. {p.name}
                        </span>
                      </span>
                      <span className="font-num shrink-0 text-[10px] text-zinc-400">
                        {formatMeters(p.meters)} · {p.kills}k
                      </span>
                    </div>
                  );
                })}
              </div>
              {(!hud.multiplayer.pvpEnabled || hud.multiplayer.damageMult > 1) && (
                <div className="flex flex-wrap gap-1 mt-1.5 pt-1 border-t border-zinc-800">
                  {!hud.multiplayer.pvpEnabled && (
                    <span className="bg-sky-500/20 border border-sky-400/50 text-sky-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                      TRÉGUA (SEM PVP)
                    </span>
                  )}
                  {hud.multiplayer.damageMult > 1 && (
                    <span className="bg-red-500/20 border border-red-400/50 text-red-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                      CAOS {hud.multiplayer.damageMult}x DANO
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto flex-wrap justify-end">
            {isArmed && (
              <button
                onClick={onCycleWeapon}
                className={`rounded-xl px-3 py-2 font-game text-xs sm:text-sm flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0 border ${
                  isAdminWeapon
                    ? 'bg-rose-600/30 hover:bg-rose-600/45 border-rose-400 text-rose-200'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/75 text-amber-200'
                }`}
                title="Trocar Arma (Tab / C / Roda do Mouse)"
              >
                <Crosshair className="w-4 h-4" />
                <span>({hud.weaponIndex + 1}/{maxWeapons}) {hud.weaponName}</span>
              </button>
            )}

            <button
              onClick={onToggleCamera}
              className="bg-zinc-950/90 hover:bg-zinc-800 border border-sky-400/60 rounded-xl px-2.5 py-2 text-sky-200 font-game text-xs flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0"
              title="Alternar Câmera (V)"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">{hud.cameraMode === 'chase' ? '3D Perto' : 'Tática'}</span>
            </button>

            <button
              onClick={onOpenInventory}
              className="bg-zinc-950/90 hover:bg-zinc-800 border border-amber-400/70 rounded-xl px-3 py-2 text-white flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0"
              title="Mochila (I)"
            >
              <Backpack className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline font-game text-xs text-amber-300">Mochila</span>
              <span className="font-num text-xs font-bold text-amber-200">{totalInv}</span>
            </button>

            <button
              onClick={onOpenSkins}
              className="bg-zinc-950/90 hover:bg-zinc-800 border border-emerald-400/70 rounded-xl px-3 py-2 text-white flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0"
              title="Trocar Skin 3D"
            >
              <Palette className="w-4 h-4 text-emerald-300" />
              <span className="hidden sm:inline font-game text-xs text-emerald-300">Skins</span>
            </button>

            <button
              onClick={onOpenAdmin}
              className={`bg-zinc-950/90 hover:bg-zinc-800 border rounded-xl px-3 py-2 text-white flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0 ${
                hud.adminUnlocked ? 'border-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.35)]' : 'border-rose-500/75'
              }`}
              title="Painel Admin"
            >
              <Crown className="w-4 h-4 text-rose-400" />
              <span className="hidden sm:inline font-game text-xs text-rose-300">Admin</span>
            </button>

            {onLeaveRoom && (
              <button
                onClick={onLeaveRoom}
                className="bg-zinc-950/90 hover:bg-red-950/90 border border-red-500/70 rounded-xl px-2.5 py-2 text-red-300 font-game text-xs flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0"
                title={hud.multiplayer.mode === 'multiplayer' ? 'Sair da Sala' : 'Voltar ao Menu'}
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">{hud.multiplayer.mode === 'multiplayer' ? 'Sair' : 'Menu'}</span>
              </button>
            )}

            <button
              onClick={onToggleMusic}
              className={`bg-zinc-950/90 hover:bg-zinc-800 border rounded-xl p-2 transition active:scale-95 ${
                musicOn ? 'border-emerald-400/70 text-emerald-300' : 'border-zinc-700 text-zinc-500'
              }`}
              title="Alternar Música"
            >
              <Music className="w-4 h-4" />
            </button>

            <button
              onClick={onToggleMute}
              className="bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-700 rounded-xl p-2 text-zinc-200 transition active:scale-95"
              title="Alternar Som"
            >
              {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {hud.multiplayer.mode === 'multiplayer' && hud.multiplayer.killFeed.length > 0 && (
            <div className="hidden sm:flex flex-col items-end gap-1 max-w-[240px]">
              {hud.multiplayer.killFeed.slice(0, 4).map((ev) => (
                <div
                  key={ev.id}
                  style={{ color: ev.color }}
                  className="bg-zinc-950/85 border border-zinc-800 rounded-lg px-2.5 py-1 text-[11px] font-semibold truncate max-w-full shadow"
                >
                  {ev.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Optional Phase Advancement Choice Banner */}
      {hud.phasePromptOpen && hud.unlockedNextPhase !== null && unlockedMeta && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-md px-2 pointer-events-auto">
          <div className="bg-zinc-950/94 border-2 border-emerald-400/85 rounded-2xl p-3.5 shadow-2xl text-white">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  Requisitos Alcançados · Fase {hud.unlockedNextPhase} Liberada
                </div>
                <div className="font-game text-lg text-amber-300 leading-tight mt-0.5">
                  {unlockedMeta.title} ({unlockedMeta.metersLabel})
                </div>
                <p className="text-xs text-zinc-300 mt-0.5">{unlockedMeta.subtitle}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                onClick={onAdvancePhase}
                className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-game font-bold text-xs sm:text-sm py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
              >
                <span>Ir para Fase {hud.unlockedNextPhase}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onDismissPhasePrompt}
                className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-200 font-game text-xs sm:text-sm py-2 px-3 rounded-xl transition active:scale-95 cursor-pointer"
              >
                Continuar nesta Fase
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Respawn Countdown Banner in Multiplayer */}
      {hud.multiplayer.mode === 'multiplayer' && hud.multiplayer.respawnTimer > 0 && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center z-30 px-4">
          <div className="bg-zinc-950/92 border-2 border-red-500/85 rounded-3xl px-6 py-5 text-center shadow-2xl max-w-sm">
            <h3 className="font-game text-2xl text-red-400">Você Foi Derrotado!</h3>
            <p className="text-zinc-200 text-sm mt-1">
              Eliminado por{' '}
              <span className="font-bold text-amber-300">
                {hud.multiplayer.eliminatedBy || 'Rival'}
              </span>
            </p>
            <div className="font-num text-xl font-bold text-emerald-300 mt-3">
              Renascendo em {hud.multiplayer.respawnTimer.toFixed(1)}s...
            </div>
          </div>
        </div>
      )}

      {/* Bottom Dock: Boss HP + 10 Skills + Player HP/Stage */}
      <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 w-[96%] max-w-xl z-20 flex flex-col items-center gap-1.5 pointer-events-none">
        {hud.boss.active && (
          <div className="w-full bg-red-950/92 border-2 border-red-500/90 rounded-2xl px-3.5 py-2 shadow-xl">
            <div className="flex justify-between items-center text-xs font-bold text-red-100 mb-1">
              <span className="truncate">{hud.boss.name}</span>
              <span className="font-num shrink-0 ml-2">
                {hud.boss.hp} / {hud.boss.maxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-amber-400 transition-all duration-150"
                style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* 10 Skills Dock (5x2 on mobile, 10x1 on sm+) */}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 sm:gap-1.5 pointer-events-auto">
          {skillDefs.map((def) => {
            const st = hud.skills[def.slot] ?? {
              cd: 0,
              maxCd: 10,
              unlocked: false,
              unlockMeters: 0,
              active: false,
            };
            const Icon = def.icon;
            const locked = !st.unlocked;
            const onCd = st.cd > 0;
            return (
              <button
                key={def.slot}
                onClick={() => onUseSkill(def.slot)}
                className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-zinc-950/92 border-2 ${def.border} flex flex-col items-center justify-center text-white shadow-lg transition active:scale-95 overflow-hidden ${
                  st.active ? 'ring-2 ring-amber-300/90' : ''
                }`}
                title={`${def.name} (${def.keyHint})`}
              >
                <Icon className={`w-4 h-4 ${def.text}`} />
                <span className={`text-[9px] font-bold font-num leading-none mt-0.5 ${def.text}`}>
                  {def.keyHint}
                </span>
                {(locked || onCd) && (
                  <div className="absolute inset-0 bg-zinc-950/85 flex items-center justify-center text-[10px] font-bold font-num text-amber-300">
                    {locked ? `${st.unlockMeters}m` : `${st.cd.toFixed(1)}s`}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* HP & Stage Bar */}
        <div className="w-full bg-zinc-950/90 border border-zinc-700/80 rounded-2xl px-3.5 py-2 shadow-xl flex flex-col gap-1.5">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold font-num text-red-400 w-16 truncate">
              HP {hud.hp}
            </span>
            <div className="flex-1 h-2.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-emerald-400 transition-all duration-150"
                style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
              />
            </div>
          </div>
          <div className="flex justify-between items-center text-[11px] font-semibold text-zinc-300 gap-2">
            <span className="text-amber-300 truncate">{hud.stageName}</span>
            <span className="text-zinc-400 shrink-0 truncate">{hud.nextStageLabel}</span>
          </div>
          <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-150"
              style={{ width: `${hud.growthPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Mobile Touch Controls (< lg) */}
      <div className="fixed bottom-36 left-0 w-full px-5 flex justify-between items-end z-20 pointer-events-none lg:hidden">
        <div
          ref={joyRef}
          onTouchStart={(e) => {
            e.preventDefault();
            const t = e.changedTouches[0];
            touchIdRef.current = t.identifier;
            handleJoystick(t.clientX, t.clientY);
          }}
          onTouchMove={(e) => {
            e.preventDefault();
            for (const t of Array.from(e.changedTouches)) {
              if (t.identifier === touchIdRef.current) handleJoystick(t.clientX, t.clientY);
            }
          }}
          onTouchEnd={resetJoystick}
          onTouchCancel={resetJoystick}
          className="w-28 h-28 rounded-full bg-zinc-900/60 border-2 border-zinc-400/35 relative pointer-events-auto flex items-center justify-center shadow-lg"
        >
          <div
            ref={knobRef}
            className="w-11 h-11 rounded-full bg-zinc-200/90 border-2 border-white shadow-md"
          />
        </div>

        <button
          onTouchStart={(e) => {
            e.preventDefault();
            if (isArmed) onTouchMove(0, 0, false, true);
            onDashOrFire();
          }}
          onTouchEnd={() => {
            if (isArmed) onTouchMove(0, 0, false, false);
          }}
          onClick={onDashOrFire}
          className="w-20 h-20 rounded-full bg-red-700/90 border-2 border-red-300 pointer-events-auto flex flex-col items-center justify-center text-white font-game shadow-xl active:scale-95"
        >
          {isArmed ? <Crosshair className="w-6 h-6" /> : <Zap className="w-6 h-6" />}
          <span className="text-[11px] font-bold mt-0.5">{isArmed ? 'ATIRAR' : 'BOTE'}</span>
        </button>
      </div>
    </>
  );
};
