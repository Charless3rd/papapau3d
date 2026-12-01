import React, { useRef } from 'react';
import {
  Backpack,
  Camera,
  Crosshair,
  Crown,
  Flame,
  LogOut,
  Music,
  Shield,
  Skull,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  musicOn: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleCamera: () => void;
  onCycleWeapon: () => void;
  onOpenInventory: () => void;
  onOpenAdmin: () => void;
  onLeaveRoom?: () => void;
  onUseSkill: (slot: 's1' | 's2' | 's3' | 's4') => void;
  onDashOrFire: () => void;
  onTouchMove: (dx: number, dy: number, active: boolean, firing?: boolean) => void;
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
  onOpenAdmin,
  onLeaveRoom,
  onUseSkill,
  onDashOrFire,
  onTouchMove,
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const touchIdRef = useRef<number | null>(null);

  const totalInv = hud.inventory.reduce((sum, item) => sum + item.qty, 0);
  const isArmed = hud.phase === 2 || hud.phase === 3;

  const primaryValue =
    hud.phase === 3
      ? '500.0m'
      : hud.phase === 2
        ? `${hud.kills} / ${hud.phase2Goal}`
        : `${hud.meters.toFixed(1)}m`;

  const primaryLabel =
    hud.phase === 3
      ? 'Modo Godzilla'
      : hud.phase === 2
        ? 'Inimigos Armados'
        : 'Tamanho 3D';

  const secondaryText =
    hud.phase === 3
      ? `${hud.furyMultiplier.toFixed(1)}x Fúria · ${hud.demolishedCount}/${hud.totalBuildings} prédios`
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
      ]
    : [
        { slot: 's1' as const, keyHint: 'Q/1', name: 'Vórtice', icon: Wind, border: 'border-emerald-400/80', text: 'text-emerald-300' },
        { slot: 's2' as const, keyHint: 'E/2', name: 'Grito', icon: Sparkles, border: 'border-purple-400/80', text: 'text-purple-300' },
        { slot: 's3' as const, keyHint: 'R/3', name: 'Fúria', icon: Flame, border: 'border-red-400/80', text: 'text-red-300' },
        { slot: 's4' as const, keyHint: 'F/4', name: 'Ímpeto', icon: Zap, border: 'border-amber-400/80', text: 'text-amber-300' },
      ];

  return (
    <>
      {/* Top Perimeter Bar */}
      <div className="fixed top-0 left-0 w-full p-3 sm:p-4 flex justify-between items-start gap-2 pointer-events-none z-20">
        <div className="flex flex-col gap-1.5">
          <div className="bg-zinc-950/88 border border-zinc-700/80 rounded-2xl px-3.5 py-2 shadow-xl flex items-center gap-3">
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

          <div className="bg-zinc-950/85 border border-zinc-800 rounded-xl px-3 py-1 text-xs text-zinc-300 font-medium font-num">
            {secondaryText}
          </div>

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
                        {p.meters.toFixed(1)}m · {p.kills}k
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
                className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/75 rounded-xl px-3 py-2 text-amber-200 font-game text-xs sm:text-sm flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0"
                title="Trocar Arma (Tab)"
              >
                <Crosshair className="w-4 h-4" />
                <span>{hud.weaponName}</span>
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
              onClick={onOpenAdmin}
              className="bg-zinc-950/90 hover:bg-zinc-800 border border-rose-500/75 rounded-xl px-3 py-2 text-white flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0"
              title="Painel Admin"
            >
              <Crown className="w-4 h-4 text-rose-400" />
              <span className="hidden sm:inline font-game text-xs text-rose-300">Admin</span>
            </button>

            {hud.multiplayer.mode === 'multiplayer' && onLeaveRoom && (
              <button
                onClick={onLeaveRoom}
                className="bg-zinc-950/90 hover:bg-red-950/90 border border-red-500/70 rounded-xl px-2.5 py-2 text-red-300 font-game text-xs flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0"
                title="Sair da Sala"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sair</span>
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

      {/* Bottom Dock: Boss HP + Skills + Player HP/Stage */}
      <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 w-[94%] max-w-xl z-20 flex flex-col items-center gap-2 pointer-events-none">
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

        {/* Skills Row */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {skillDefs.map((def) => {
            const st = hud.skills[def.slot];
            const Icon = def.icon;
            const locked = !st.unlocked;
            const onCd = st.cd > 0;
            return (
              <button
                key={def.slot}
                onClick={() => onUseSkill(def.slot)}
                className={`relative w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-zinc-950/92 border-2 ${def.border} flex flex-col items-center justify-center text-white shadow-lg transition active:scale-95 overflow-hidden`}
                title={`${def.name} (${def.keyHint})`}
              >
                <Icon className={`w-5 h-5 ${def.text}`} />
                <span className={`text-[10px] font-bold font-num mt-0.5 ${def.text}`}>{def.keyHint}</span>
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
            <span className="text-xs font-bold font-num text-red-400 w-14">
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
      <div className="fixed bottom-28 left-0 w-full px-5 flex justify-between items-end z-20 pointer-events-none lg:hidden">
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
