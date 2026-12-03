import { useCallback, useEffect, useRef, useState } from 'react';
import { Crown, Lock, LogOut, Palette, RefreshCw, Trophy, UserCheck, Users } from 'lucide-react';
import { PapaPau3DEngine } from './game/engine';
import {
  AuthUser,
  FloatingLabel,
  HudSnapshot,
  PhaseBannerInfo,
  RankEntry,
  RemoteTagLabel,
  SKIN_CATALOG,
  SkinId,
} from './game/types';
import { GameHUD } from './components/GameHUD';
import { AdminModal, InventoryModal, RankingModal, SkinsModal } from './components/Modals';

const RANK_STORAGE_KEY = 'papapau3d_ranking_v1';
const NAME_STORAGE_KEY = 'papapau3d_player_name_v1';
const SKIN_STORAGE_KEY = 'papapau3d_skin_v1';

const SERVER_BASE =
  (import.meta.env.VITE_SERVER_URL as string | undefined)?.trim().replace(/\/+$/, '') || '';

const INITIAL_HUD: HudSnapshot = {
  status: 'MENU',
  phase: 1,
  skinId: 'papa_pau',
  meters: 1.0,
  hp: 100,
  maxHp: 100,
  eaten: 0,
  kills: 0,
  phase2Goal: 35,
  demolishedCount: 0,
  totalBuildings: 0,
  phaseProgress: 0,
  phaseGoal: 100,
  phaseObjectiveLabel: 'evolução',
  furyMultiplier: 1.0,
  stageName: 'Fase 1: Faminto da Floresta',
  nextStageLabel: 'Chefão em 25m · Fase 2: 100m',
  growthPct: 0,
  weaponIndex: 0,
  weaponName: 'MICRO-SMG',
  unlockedNextPhase: null,
  phasePromptOpen: false,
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
    s5: { cd: 0, maxCd: 9.5, unlocked: false, unlockMeters: 14, active: false },
    s6: { cd: 0, maxCd: 13.0, unlocked: false, unlockMeters: 32, active: false },
    s7: { cd: 0, maxCd: 12.0, unlocked: false, unlockMeters: 60, active: false },
    s8: { cd: 0, maxCd: 15.0, unlocked: false, unlockMeters: 75, active: false },
    s9: { cd: 0, maxCd: 16.0, unlocked: false, unlockMeters: 88, active: false },
    s10: { cd: 0, maxCd: 18.0, unlocked: false, unlockMeters: 95, active: false },
  },
  inventory: [],
  equippedRelic: null,
  godMode: false,
  speedBoost: false,
  adminUnlocked: false,
  superDamage: false,
  megaMagnet: false,
  infiniteFury: false,
  infiniteShield: false,
  skillsAllUnlocked: false,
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
  const [showSkins, setShowSkins] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [showRanking, setShowRanking] = useState(false);

  const [selectedSkin, setSelectedSkin] = useState<SkinId>(() => {
    try {
      const saved = localStorage.getItem(SKIN_STORAGE_KEY) as SkinId | null;
      if (saved && SKIN_CATALOG.some((s) => s.id === saved)) return saved;
    } catch {
      // Ignore storage error
    }
    return 'papa_pau';
  });

  const [authChecked, setAuthChecked] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authNick, setAuthNick] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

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

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch(`${SERVER_BASE}/api/auth/me`, {
        credentials: 'include',
      });
      if (!res.ok) {
        setAuthChecked(true);
        return;
      }
      const data = await res.json();
      const user = (data?.user as AuthUser | null) ?? null;
      setAuthUser(user);
      if (user) {
        setPlayerName(user.nick);
        setAdminUnlocked(Boolean(user.isAdmin));
        engineRef.current?.setAdminUnlocked(Boolean(user.isAdmin));
        try {
          localStorage.setItem(NAME_STORAGE_KEY, user.nick);
        } catch {
          // Ignore storage failure
        }
      } else {
        setAdminUnlocked(false);
        engineRef.current?.setAdminUnlocked(false);
      }
    } catch {
      // Ignore offline fetch failure
    } finally {
      setAuthChecked(true);
    }
  }, []);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch(`${SERVER_BASE}/api/rooms`, {
        credentials: 'include',
      });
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
    engine.setSkin(selectedSkin);
    refreshAuth();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [refreshAuth]);

  const handleSelectSkin = useCallback((skinId: SkinId) => {
    setSelectedSkin(skinId);
    engineRef.current?.setSkin(skinId);
    engineRef.current?.sound.playMilestone();
    try {
      localStorage.setItem(SKIN_STORAGE_KEY, skinId);
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    engineRef.current?.setAdminUnlocked(Boolean(authUser?.isAdmin));
    setAdminUnlocked(Boolean(authUser?.isAdmin));
  }, [authUser]);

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

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nick = authNick.trim();
    if (nick.length < 2) {
      setAuthError('O nick precisa ter pelo menos 2 caracteres.');
      return;
    }
    if (authPassword.length < 4) {
      setAuthError('A senha precisa ter pelo menos 4 caracteres.');
      return;
    }

    setAuthBusy(true);
    setAuthError(null);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(`${SERVER_BASE}${endpoint}`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ nick, password: authPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setAuthError(data.error || 'Não foi possível entrar.');
        return;
      }
      const user = data.user as AuthUser;
      setAuthUser(user);
      setPlayerName(user.nick);
      setAdminUnlocked(Boolean(user.isAdmin));
      engineRef.current?.setAdminUnlocked(Boolean(user.isAdmin));
      setAuthPassword('');
      try {
        localStorage.setItem(NAME_STORAGE_KEY, user.nick);
      } catch {
        // Ignore
      }
    } catch {
      setAuthError('Erro de conexão com o servidor.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${SERVER_BASE}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
    } catch {
      // Clear local session state even if offline
    }
    setAuthUser(null);
    setAdminUnlocked(false);
    setShowAdmin(false);
    engineRef.current?.setAdminUnlocked(false);
  };

  const handleClaimAdmin = async (password: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`${SERVER_BASE}/api/admin/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok || !data.isAdmin) {
        engineRef.current?.sound.playHit();
        return { ok: false, error: data.error || 'Acesso negado.' };
      }
      await refreshAuth();
      engineRef.current?.sound.playMilestone();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Erro de conexão com o servidor.' };
    }
  };

  const handleStart = useCallback(() => {
    if (!authUser) return;
    setShowInventory(false);
    setShowSkins(false);
    setShowAdmin(false);
    setShowRanking(false);
    engineRef.current?.startNewGame();
  }, [authUser]);

  const handleStartMultiplayer = useCallback(
    (forcedCode?: string) => {
      if (!authUser) return;
      setShowInventory(false);
      setShowSkins(false);
      setShowAdmin(false);
      setShowRanking(false);
      const code = (forcedCode ?? roomCode).trim().toUpperCase() || 'ARENA1';
      setRoomCode(code);
      engineRef.current?.startMultiplayerGame(code, authUser.nick);
    },
    [authUser, roomCode],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (
        hud.status === 'MENU' &&
        authUser &&
        (e.code === 'Enter' || e.code === 'Space') &&
        !showRanking &&
        !showSkins
      ) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (hud.status === 'PLAYING' && (e.code === 'KeyI' || e.code === 'KeyB')) {
        setShowInventory((v) => !v);
      }
      if (e.code === 'Escape') {
        setShowInventory(false);
        setShowSkins(false);
        setShowAdmin(false);
        setShowRanking(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.status, authUser, showRanking, showSkins, handleStart]);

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
                <span className="font-num text-amber-300">
                  {tag.meters >= 1000 ? `${Math.round(tag.meters)}m` : `${tag.meters.toFixed(1)}m`}
                </span>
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
          onOpenSkins={() => setShowSkins(true)}
          onOpenAdmin={() => setShowAdmin(true)}
          onLeaveRoom={() => engineRef.current?.leaveToMenu()}
          onUseSkill={(slot) => engineRef.current?.useSkill(slot)}
          onAdvancePhase={() => engineRef.current?.advanceToUnlockedPhase()}
          onDismissPhasePrompt={() => engineRef.current?.dismissPhasePrompt()}
          onOpenPhasePrompt={() => engineRef.current?.openPhasePrompt()}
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
        <div className="fixed inset-0 flex flex-col justify-between items-center p-4 sm:p-8 z-30 pointer-events-none overflow-y-auto">
          <div className="w-full flex justify-end gap-2 pointer-events-auto">
            {authUser && (
              <button
                onClick={handleLogout}
                className="bg-zinc-950/88 hover:bg-red-950/80 border border-red-500/60 rounded-xl px-3.5 py-2 text-red-300 font-game text-sm flex items-center gap-1.5 shadow-lg transition active:scale-95 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Deslogar</span>
              </button>
            )}
            <button
              onClick={() => setShowSkins(true)}
              className="bg-zinc-950/88 hover:bg-zinc-900 border border-emerald-400/75 rounded-xl px-3.5 py-2 text-emerald-300 font-game text-sm flex items-center gap-2 shadow-lg transition active:scale-95 cursor-pointer"
            >
              <Palette className="w-4 h-4" />
              <span>Skins</span>
            </button>
            <button
              onClick={() => setShowRanking(true)}
              className="bg-zinc-950/88 hover:bg-zinc-900 border border-amber-400/75 rounded-xl px-3.5 py-2 text-amber-300 font-game text-sm flex items-center gap-2 shadow-lg transition active:scale-95 cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>Ranking</span>
            </button>
          </div>

          <div className="max-w-lg w-full bg-zinc-950/86 border border-zinc-700/80 rounded-3xl p-5 sm:p-7 text-center shadow-2xl pointer-events-auto my-3">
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
            <p className="text-emerald-300 font-semibold text-sm sm:text-base mb-4">
              20 Fases · 10 Habilidades · Minigun Admin
            </p>

            {!authChecked ? (
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-6 text-sm text-zinc-300">
                Verificando sessão salva...
              </div>
            ) : !authUser ? (
              <form
                onSubmit={handleAuthSubmit}
                className="bg-zinc-900/95 border border-amber-400/40 rounded-2xl p-4 text-left space-y-3"
              >
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError(null);
                    }}
                    className={`py-2 rounded-xl font-game text-sm transition cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-amber-400 text-zinc-950 font-bold'
                        : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                    }`}
                  >
                    Entrar na Conta
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setAuthError(null);
                    }}
                    className={`py-2 rounded-xl font-game text-sm transition cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-emerald-500 text-zinc-950 font-bold'
                        : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                    }`}
                  >
                    Criar Conta
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                    Nick da Conta
                  </label>
                  <input
                    type="text"
                    maxLength={18}
                    value={authNick}
                    onChange={(e) => setAuthNick(e.target.value)}
                    placeholder="Ex: CayoRei"
                    autoComplete="username"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                    Senha
                  </label>
                  <input
                    type="password"
                    maxLength={64}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Mínimo 4 caracteres"
                    autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>

                {authError && (
                  <div className="text-xs text-red-400 font-semibold text-center">{authError}</div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="btn-arcade w-full py-3 rounded-xl font-game text-base text-zinc-950 font-bold tracking-wide cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {authBusy
                      ? 'Conectando...'
                      : authMode === 'register'
                        ? 'Criar Conta e Entrar'
                        : 'Entrar'}
                  </span>
                </button>

                <p className="text-[11px] text-zinc-400 text-center">
                  Sua sessão fica salva neste navegador até clicar em Deslogar. Se seu nick estiver na lista de Admin, o painel já abre liberado.
                </p>
              </form>
            ) : (
              <>
                <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 text-left text-xs sm:text-sm text-zinc-200 space-y-1.5 mb-3.5">
                  <div>
                    <strong className="text-amber-300">Fase 1 (1m–100m):</strong> Floresta Noturna 3D com 10 poderes evolutivos (Q E R F X Z G T Y U).
                  </div>
                  <div>
                    <strong className="text-amber-300">Fases 2–4 (100m–1.000m):</strong> Base Militar, Metrópole Godzilla e Cayo Perico com Micro-SMG, Minigun, Plasma e Bazuca.
                  </div>
                  <div>
                    <strong className="text-cyan-300">Fases 5–20 (2.500m–500.000m):</strong> Vulcão Abissal, Base Orbital, Atlântida, Tóquio Neon, Marte, Núcleo de Nêutrons até Trono da Eternidade.
                  </div>
                </div>

                {/* Logged Account Banner + Room Selector */}
                <div className="bg-zinc-900/90 border border-emerald-500/35 rounded-2xl p-3.5 mb-4 text-left space-y-2.5">
                  <div className="flex items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {authUser.nick}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          Login salvo neste navegador
                        </div>
                      </div>
                    </div>
                    {authUser.isAdmin && (
                      <button
                        type="button"
                        onClick={() => setShowAdmin(true)}
                        className="bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/70 text-rose-200 text-[11px] font-game px-2.5 py-1 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Crown className="w-3.5 h-3.5 text-rose-400" />
                        <span>ADMIN LIBERADO</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowSkins(true)}
                    className="w-full bg-zinc-950 hover:bg-zinc-900 border border-emerald-400/50 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2 text-emerald-300 font-game">
                      <Palette className="w-4 h-4" />
                      <span>Skin 3D Equipada:</span>
                    </span>
                    <span className="font-bold text-amber-300 truncate">
                      {SKIN_CATALOG.find((s) => s.id === selectedSkin)?.name ?? 'Papa-Pau Clássico'}
                    </span>
                  </button>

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
              </>
            )}
          </div>

          <div className="bg-zinc-950/85 border border-zinc-800 rounded-xl px-4 py-2 text-xs text-zinc-300 text-center">
            WASD Mover · Espaço / Clique Bote ou Atirar · Q E R F X Z G T Y U Habilidades · Tab/Scroll Arma · V Câmera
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
                  {hud.meters >= 1000 ? `${Math.round(hud.meters)}m` : `${hud.meters.toFixed(1)}m`}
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
          playerNick={authUser?.nick ?? playerName}
          serverBase={SERVER_BASE}
          onClaimAdmin={handleClaimAdmin}
          onAdminListChanged={refreshAuth}
          onClose={() => setShowAdmin(false)}
          onSetSize={(m) => engineRef.current?.setAdminSize(m)}
          onToggleGodMode={() => engineRef.current?.setGodMode(!hud.godMode)}
          onToggleSpeedBoost={() => engineRef.current?.setAdminSpeedBoost(!hud.speedBoost)}
          onHeal={() => engineRef.current?.adminHeal()}
          onGiveAllItems={() => engineRef.current?.adminGiveAllItems()}
          onClearEnemies={() => engineRef.current?.adminClearEnemies()}
          onJumpPhase={(phase) => engineRef.current?.jumpToPhase(phase)}
          onEquipAdminMinigun={() => engineRef.current?.equipAdminMinigun()}
          onResetCooldowns={() => engineRef.current?.adminResetCooldowns()}
          onToggleSkillsAllUnlocked={() =>
            engineRef.current?.setSkillsAllUnlocked(!hud.skillsAllUnlocked)
          }
          onToggleSuperDamage={() => engineRef.current?.setSuperDamage(!hud.superDamage)}
          onToggleMegaMagnet={() => engineRef.current?.setMegaMagnet(!hud.megaMagnet)}
          onToggleInfiniteFury={() => engineRef.current?.setInfiniteFury(!hud.infiniteFury)}
          onToggleInfiniteShield={() => engineRef.current?.setInfiniteShield(!hud.infiniteShield)}
          onDemolishAll={() => engineRef.current?.adminDemolishAll()}
          onMeteorShower={() => engineRef.current?.adminMeteorShower()}
          onFreezeEnemies={() => engineRef.current?.adminFreezeEnemies()}
          onSpawnPhaseBoss={() => engineRef.current?.adminSpawnPhaseBoss()}
          onDoubleSize={() => engineRef.current?.adminDoubleSize()}
          onTitanHp={() => engineRef.current?.adminTitanHp()}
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

      {showSkins && (
        <SkinsModal
          currentSkinId={selectedSkin}
          onSelectSkin={handleSelectSkin}
          onClose={() => setShowSkins(false)}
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
