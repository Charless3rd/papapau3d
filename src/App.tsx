import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Trophy, Users } from 'lucide-react';
import { PapaPau3DEngine } from './game/engine';
import {
  FloatingLabel,
  HudSnapshot,
  PhaseBannerInfo,
  RankEntry,
  RemoteTagLabel,
} from './game/types';
import { GameHUD } from './components/GameHUD';
import { AdminModal, InventoryModal, RankingModal } from './components/Modals';

const RANK_STORAGE_KEY = 'papapau3d_ranking_v1';
const NAME_STORAGE_KEY = 'papapau3d_player_name_v1';

const INITIAL_HUD: HudSnapshot = {
  status: 'MENU',
  phase: 1,
  meters: 1.0,
  hp: 100,
  maxHp: 100,
  eaten: 0,
  kills: 0,
  phase2Goal: 35,
  demolishedCount: 0,
  totalBuildings: 0,
  furyMultiplier: 1.0,
  stageName: 'Fase 1: Faminto da Floresta',
  nextStageLabel: 'Chefão em 25m · Fase 2: 100m',
  growthPct: 0,
  weaponIndex: 0,
  weaponName: 'METRALHADORA',
  boss: {
    active: false,
    name: '',
    hp: 0,
    maxHp: 1,
    isExuBolinha: false,
    isLakersCrow: false,
  },
  skills: {
    s1: { cd: 0, maxCd: 8.5, unlocked: false, unlockMeters: 3, active: false },
    s2: { cd: 0, maxCd: 10.5, unlocked: false, unlockMeters: 8, active: false },
    s3: { cd: 0, maxCd: 14.0, unlocked: false, unlockMeters: 20, active: false },
    s4: { cd: 0, maxCd: 7.0, unlocked: false, unlockMeters: 45, active: false },
  },
  inventory: [],
  equippedRelic: null,
  godMode: false,
  speedBoost: false,
  cameraMode: 'chase',
  multiplayer: {
    mode: 'solo',
    connected: false,
    connecting: false,
    roomCode: 'ARENA1',
    playerId: null,
    playersOnline: 0,
    leaderboard: [],
    killFeed: [],
    respawnTimer: 0,
    eliminatedBy: null,
    error: null,
    pvpEnabled: true,
    damageMult: 1,
  },
};

interface PublicRoomInfo {
  code: string;
  players: number;
  maxPlayers: number;
}

function loadRanking(): RankEntry[] {
  try {
    const raw = localStorage.getItem(RANK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PapaPau3DEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [labels, setLabels] = useState<FloatingLabel[]>([]);
  const [remoteTags, setRemoteTags] = useState<RemoteTagLabel[]>([]);
  const [banner, setBanner] = useState<PhaseBannerInfo | null>(null);

  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [showInventory, setShowInventory] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [showRanking, setShowRanking] = useState(false);

  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem(NAME_STORAGE_KEY) || 'Papa-Pau';
    } catch {
      return 'Papa-Pau';
    }
  });
  const [roomCode, setRoomCode] = useState<string>('ARENA1');
  const [activeRooms, setActiveRooms] = useState<PublicRoomInfo[]>([]);
  const [ranking, setRanking] = useState<RankEntry[]>(loadRanking);

  const sessionStartRef = useRef<number | null>(null);
  const prevStatusRef = useRef<string>('MENU');

  const fetchRooms = useCallback(async () => {
    try {
      const serverBase =
        (import.meta.env.VITE_SERVER_URL as string | undefined)?.trim().replace(/\/+$/, '') || '';
      const res = await fetch(`${serverBase}/api/rooms`);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.rooms)) {
        setActiveRooms(data.rooms);
      }
    } catch {
      // Ignore offline fetch failure
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new PapaPau3DEngine(container, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onLabelsUpdate: (nextLabels) => setLabels(nextLabels),
      onRemoteTagsUpdate: (tags) => setRemoteTags(tags),
      onPhaseBanner: (info) => setBanner(info),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (hud.status !== 'MENU') return;
    fetchRooms();
    const id = window.setInterval(fetchRooms, 4500);
    return () => window.clearInterval(id);
  }, [hud.status, fetchRooms]);

  // Track game sessions into local ranking
  useEffect(() => {
    const prev = prevStatusRef.current;
    const cur = hud.status;
    if (cur === 'PLAYING' && prev !== 'PLAYING') {
      sessionStartRef.current = performance.now();
    } else if (prev === 'PLAYING' && cur !== 'PLAYING' && sessionStartRef.current !== null) {
      const elapsedSec = Math.max(1, Math.round((performance.now() - sessionStartRef.current) / 1000));
      sessionStartRef.current = null;
      const tainted = engineRef.current?.wasAdminUsed() ?? false;

      setRanking((old) => {
        const next = [...old];
        const idx = next.findIndex((r) => r.name === playerName);
        const existing: RankEntry =
          idx >= 0
            ? { ...next[idx] }
            : { name: playerName, bestMeters: 0, bestKills: 0, games: 0, seconds: 0 };
        existing.games += 1;
        existing.seconds += elapsedSec;
        if (!tainted) {
          existing.bestMeters = Math.max(existing.bestMeters, Number(hud.meters.toFixed(1)));
          existing.bestKills = Math.max(existing.bestKills, hud.kills);
        }
        if (idx >= 0) next[idx] = existing;
        else next.push(existing);
        try {
          localStorage.setItem(RANK_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
    }
    prevStatusRef.current = cur;
  }, [hud.status, hud.meters, hud.kills, playerName]);

  const handleStart = useCallback(() => {
    setShowInventory(false);
    setShowAdmin(false);
    setShowRanking(false);
    engineRef.current?.startNewGame();
  }, []);

  const handleStartMultiplayer = useCallback(
    (forcedCode?: string) => {
      setShowInventory(false);
      setShowAdmin(false);
      setShowRanking(false);
      const code = (forcedCode ?? roomCode).trim().toUpperCase() || 'ARENA1';
      setRoomCode(code);
      engineRef.current?.startMultiplayerGame(code, playerName);
    },
    [roomCode, playerName],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (hud.status === 'MENU' && (e.code === 'Enter' || e.code === 'Space') && !showRanking) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (hud.status === 'PLAYING' && (e.code === 'KeyI' || e.code === 'KeyB')) {
        setShowInventory((v) => !v);
      }
      if (e.code === 'Escape') {
        setShowInventory(false);
        setShowAdmin(false);
        setShowRanking(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.status, showRanking, handleStart]);

  const handleSaveName = (name: string) => {
    setPlayerName(name);
    try {
      localStorage.setItem(NAME_STORAGE_KEY, name);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-zinc-950">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {/* Projected 3D Remote Player Nametags & Floating Combat Text */}
      <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden">
        {hud.status === 'PLAYING' &&
          hud.multiplayer.mode === 'multiplayer' &&
          remoteTags.map((tag) => (
            <div
              key={tag.id}
              style={{
                transform: `translate(${tag.x}px, ${tag.y}px) translate(-50%, -100%)`,
              }}
              className="absolute top-0 left-0 flex flex-col items-center gap-0.5 whitespace-nowrap"
            >
              <div
                style={{ borderColor: tag.colorCss }}
                className="bg-zinc-950/88 border rounded-lg px-2 py-0.5 text-[11px] font-bold text-white shadow flex items-center gap-1.5"
              >
                <span style={{ color: tag.colorCss }}>{tag.name}</span>
                <span className="font-num text-amber-300">{tag.meters.toFixed(1)}m</span>
              </div>
              <div className="w-16 h-1.5 bg-zinc-950/90 rounded-full overflow-hidden border border-zinc-700/80">
                <div
                  className="h-full bg-emerald-400 transition-all duration-100"
                  style={{ width: `${tag.hpPct}%`, backgroundColor: tag.colorCss }}
                />
              </div>
            </div>
          ))}

        {labels.map((lb) => (
          <div
            key={lb.id}
            style={{
              transform: `translate(${lb.x}px, ${lb.y}px) translate(-50%, -50%)`,
              opacity: lb.alpha,
              color: lb.color,
              textShadow: '0 2px 6px rgba(0,0,0,0.95)',
            }}
            className="absolute top-0 left-0 font-game text-sm sm:text-base font-bold whitespace-nowrap"
          >
            {lb.text}
          </div>
        ))}
      </div>

      {/* Active Gameplay HUD */}
      {hud.status === 'PLAYING' && (
        <GameHUD
          hud={hud}
          muted={muted}
          musicOn={musicOn}
          onToggleMute={() => {
            const eng = engineRef.current;
            if (!eng) return;
            eng.sound.init();
            setMuted(eng.sound.toggleMute());
          }}
          onToggleMusic={() => {
            const eng = engineRef.current;
            if (!eng) return;
            eng.sound.init();
            setMusicOn(eng.sound.toggleMusic());
          }}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onCycleWeapon={() => engineRef.current?.cycleWeapon()}
          onOpenInventory={() => setShowInventory(true)}
          onOpenAdmin={() => setShowAdmin(true)}
          onLeaveRoom={() => engineRef.current?.leaveToMenu()}
          onUseSkill={(slot) => engineRef.current?.useSkill(slot)}
          onDashOrFire={() => engineRef.current?.triggerDash()}
          onTouchMove={(dx, dy, active, firing) =>
            engineRef.current?.setTouchInput(dx, dy, active, firing)
          }
        />
      )}

      {/* Phase Transition Banner */}
      {banner && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center z-30 px-4">
          <div className="bg-zinc-950/92 border-2 border-amber-400 rounded-3xl px-6 py-5 text-center shadow-2xl max-w-xl">
            <h2 className="font-game text-2xl sm:text-4xl text-amber-300 tracking-wide">
              {banner.title}
            </h2>
            <p className="text-zinc-200 text-xs sm:text-sm font-semibold mt-1.5">
              {banner.desc}
            </p>
          </div>
        </div>
      )}

      {/* Title Screen over Live 3D Moonlit Forest */}
      {hud.status === 'MENU' && (
        <div className="fixed inset-0 flex flex-col justify-between items-center p-6 sm:p-10 z-30 pointer-events-none">
          <div className="w-full flex justify-end pointer-events-auto">
            <button
              onClick={() => setShowRanking(true)}
              className="bg-zinc-950/88 hover:bg-zinc-900 border border-amber-400/75 rounded-xl px-3.5 py-2 text-amber-300 font-game text-sm flex items-center gap-2 shadow-lg transition active:scale-95"
            >
              <Trophy className="w-4 h-4" />
              <span>Ranking</span>
            </button>
          </div>

          <div className="max-w-lg w-full bg-zinc-950/82 border border-zinc-700/80 rounded-3xl p-6 sm:p-8 text-center shadow-2xl pointer-events-auto">
            {/* Bespoke SVG Title Lockup */}
            <svg viewBox="0 0 360 76" className="w-full max-w-xs mx-auto mb-1" aria-label="Papa-Pau 3D">
              <defs>
                <linearGradient id="papaTitleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
              </defs>
              <text
                x="180"
                y="54"
                textAnchor="middle"
                fill="url(#papaTitleGrad)"
                stroke="#09090b"
                strokeWidth="4"
                paintOrder="stroke"
                style={{ fontFamily: 'Fredoka, sans-serif', fontWeight: 700, fontSize: '48px' }}
              >
                PAPA-PAU 3D
              </text>
            </svg>
            <p className="text-emerald-300 font-semibold text-sm sm:text-base mb-5">
              Floresta Noturna &amp; Exu Bolinha
            </p>

            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 text-left text-xs sm:text-sm text-zinc-200 space-y-2 mb-4">
              <div>
                <strong className="text-amber-300">Fase 1 (1m–100m):</strong> Cace na Floresta Noturna em 3D e libere poderes em 3m, 8m, 20m e 45m.
              </div>
              <div>
                <strong className="text-amber-300">Fase 2 &amp; Exu Bolinha:</strong> Aos 100m equipe armas pesadas e enfrente o Corvo dos Lakers #67 e o Chefão Final Exu Bolinha.
              </div>
              <div>
                <strong className="text-amber-300">Fase 3 (500m):</strong> Modo Godzilla — demula arranha-céus e esmague tanques e caças.
              </div>
            </div>

            {/* Nickname + Multiplayer Room Selector */}
            <div className="bg-zinc-900/90 border border-emerald-500/35 rounded-2xl p-3.5 mb-5 text-left space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                    Seu Apelido
                  </label>
                  <input
                    type="text"
                    maxLength={18}
                    value={playerName}
                    onChange={(e) => handleSaveName(e.target.value)}
                    placeholder="Papa-Pau"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                    Código da Sala Online
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={roomCode}
                    onChange={(e) =>
                      setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                    }
                    placeholder="ARENA1"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-emerald-400 rounded-xl px-3 py-2 text-sm font-num text-emerald-300 outline-none uppercase"
                  />
                </div>
              </div>

              {activeRooms.length > 0 && (
                <div className="pt-1">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Salas Ativas Agora</span>
                    </span>
                    <button
                      type="button"
                      onClick={fetchRooms}
                      className="text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Atualizar</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeRooms.slice(0, 6).map((rm) => (
                      <button
                        key={rm.code}
                        type="button"
                        onClick={() => handleStartMultiplayer(rm.code)}
                        className="bg-zinc-950 hover:bg-emerald-950/60 border border-emerald-500/45 rounded-lg px-2.5 py-1 text-xs font-num text-emerald-300 cursor-pointer transition"
                      >
                        {rm.code} ({rm.players}/{rm.maxPlayers})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hud.multiplayer.error && (
                <div className="text-xs text-red-400 font-semibold">{hud.multiplayer.error}</div>
              )}
              {hud.multiplayer.connecting && (
                <div className="text-xs text-emerald-300 font-semibold">
                  Conectando à sala {roomCode}...
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={handleStart}
                className="btn-arcade w-full py-3 rounded-2xl font-game text-lg sm:text-xl text-zinc-950 font-bold tracking-wide cursor-pointer"
              >
                Jogar Solo
              </button>
              <button
                onClick={() => handleStartMultiplayer()}
                disabled={hud.multiplayer.connecting}
                className="w-full py-3 rounded-2xl font-game text-lg sm:text-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-bold tracking-wide cursor-pointer shadow-lg transition active:scale-95 flex items-center justify-center gap-2"
              >
                <Users className="w-5 h-5" />
                <span>Multiplayer</span>
              </button>
            </div>
          </div>

          <div className="bg-zinc-950/85 border border-zinc-800 rounded-xl px-4 py-2 text-xs text-zinc-300 text-center">
            WASD Mover · Espaço / Clique Bote ou Atirar · Q E R F Habilidades · Tab Arma · V Câmera
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {hud.status === 'GAMEOVER' && (
        <div className="fixed inset-0 bg-zinc-950/85 flex items-center justify-center p-4 z-30">
          <div className="max-w-md w-full bg-zinc-900 border-2 border-red-500/80 rounded-3xl p-6 sm:p-8 text-center shadow-2xl">
            <h2 className="font-game text-3xl sm:text-4xl text-red-400 mb-1">
              Papa-Pau Parado!
            </h2>
            <p className="text-zinc-300 text-sm mb-6">
              As forças humanas conseguiram conter o seu avanço.
            </p>

            <div className="grid grid-cols-3 gap-2.5 mb-6">
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
                <div className="text-[11px] text-zinc-400 font-semibold">Tamanho Máx.</div>
                <div className="font-num text-xl font-bold text-amber-400 mt-1">
                  {hud.meters.toFixed(1)}m
                </div>
              </div>
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
                <div className="text-[11px] text-zinc-400 font-semibold">Devorados</div>
                <div className="font-num text-xl font-bold text-emerald-400 mt-1">
                  {hud.eaten}
                </div>
              </div>
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
                <div className="text-[11px] text-zinc-400 font-semibold">Eliminados</div>
                <div className="font-num text-xl font-bold text-red-400 mt-1">
                  {hud.kills}
                </div>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                onClick={handleStart}
                className="btn-arcade flex-1 py-3.5 rounded-2xl font-game text-xl text-zinc-950 font-bold cursor-pointer"
              >
                Jogar de Novo
              </button>
              <button
                onClick={() => setShowRanking(true)}
                className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 px-4 rounded-2xl font-game text-sm text-amber-300 flex items-center gap-1.5"
              >
                <Trophy className="w-4 h-4" />
                <span>Ranking</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showInventory && (
        <InventoryModal
          hud={hud}
          onClose={() => setShowInventory(false)}
          onUseItem={(idx) => engineRef.current?.useInventoryItem(idx)}
          onDropItem={(idx) => engineRef.current?.dropInventoryItem(idx)}
        />
      )}

      {showAdmin && (
        <AdminModal
          unlocked={adminUnlocked}
          hud={hud}
          onUnlock={(pwd) => {
            const clean = pwd.trim();
            if (clean === '88702144') {
              setAdminUnlocked(true);
              engineRef.current?.setAdminKey(clean);
              engineRef.current?.sound.playMilestone();
              return true;
            }
            engineRef.current?.sound.playHit();
            return false;
          }}
          onClose={() => setShowAdmin(false)}
          onSetSize={(m) => engineRef.current?.setAdminSize(m)}
          onToggleGodMode={() => engineRef.current?.setGodMode(!hud.godMode)}
          onToggleSpeedBoost={() => engineRef.current?.setAdminSpeedBoost(!hud.speedBoost)}
          onHeal={() => engineRef.current?.adminHeal()}
          onGiveAllItems={() => engineRef.current?.adminGiveAllItems()}
          onClearEnemies={() => engineRef.current?.adminClearEnemies()}
          onJumpPhase2={() => {
            if (hud.multiplayer.mode === 'multiplayer') {
              engineRef.current?.setAdminSize(100);
            } else {
              engineRef.current?.startPhase2();
            }
          }}
          onJumpPhase3={() => {
            if (hud.multiplayer.mode === 'multiplayer') {
              engineRef.current?.setAdminSize(500);
            } else {
              engineRef.current?.startPhase3();
            }
          }}
          onSpawnCrowBoss={() =>
            engineRef.current?.spawnBoss({
              tier: 'p2_boss1',
              isLakersCrow: true,
              name: 'CHEFÃO: CORVO DOS LAKERS #67',
              hp: 2600,
              radius: 9.2,
              speed: 16,
              colorHex: 0xfacc15,
            })
          }
          onSpawnExuBoss={() =>
            engineRef.current?.spawnBoss({
              tier: 'p2_boss2',
              isExuBolinha: true,
              name: 'CHEFÃO FINAL: EXU BOLINHA',
              hp: 3400,
              radius: 9.5,
              speed: 17,
              colorHex: 0x0c0c0e,
            })
          }
          onMpAction={(action) => engineRef.current?.adminTriggerAction(action)}
        />
      )}

      {showRanking && (
        <RankingModal
          entries={ranking}
          playerName={playerName}
          onSaveName={handleSaveName}
          onClose={() => setShowRanking(false)}
        />
      )}
    </div>
  );
}
