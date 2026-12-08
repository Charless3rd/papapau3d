import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crown,
  ExternalLink,
  Flame,
  Globe,
  History,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  Palette,
  RefreshCw,
  Settings,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { PapaPau3DEngine } from './game/engine';
import {
  getGoogleHandoffLaunchUrl,
  getServerBase,
  hasRemoteServerConfigured,
  isDesktopElectronApp,
  isEmbeddedAppShell,
} from './game/serverConfig';
import { getAuthHeaders, getStoredSessionToken, setStoredSessionToken } from './game/sessionToken';
import {
  getFirestoreUserNick,
  getGoogleRedirectResult,
  isCurrentFirebaseUser,
  isCurrentVerifiedFirebaseUser,
  isNativeAndroidGoogleAuthAvailable,
  signInWithNativeAndroidGoogle,
  signInWithOAuthPopup,
  signInWithOAuthRedirect,
  signOutFirebase,
  upsertUserAccountDoc,
  type SocialOAuthProvider,
} from './firebase';
import { GoogleHandoffScreen } from './components/GoogleHandoffScreen';
import { isTrustedOAuthMessageOrigin } from './utils/discordOAuth';
import {
  GraphicsSettings,
  loadGraphicsSettings,
  saveGraphicsSettings,
} from './game/settings';
import {
  ActiveGlobalThemeState,
  ALL_SKINS_WITH_OWNER,
  AuthUser,
  ChatBubbleLabel,
  createDefaultKratosEquippedRunics,
  createDefaultKratosLevels,
  CUSTOM_SKIN_ID,
  type CustomSkinConfig,
  FloatingLabel,
  getGlobalThemeDef,
  GlobalAnnouncementBanner,
  GlobalThemeId,
  HudSnapshot,
  isKratosSkin,
  loadCustomSkinConfig,
  OWNER_KRATOS_SKINS,
  PhaseBannerInfo,
  PublicRoomInfo,
  RankEntry,
  REGULAR_WEAPON_MAX_INDEX,
  RemoteTagLabel,
  RoomTier,
  RoomVisibility,
  saveCustomSkinConfig,
  SKIN_CATALOG,
  SkinId,
  WEAPONS,
} from './game/types';
import { GameHUD } from './components/GameHUD';
import { ChangelogModal, ChangelogTableCard } from './components/ChangelogPanel';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import {
  AdminAbuseModal,
  AdminModal,
  InventoryModal,
  OwnerModal,
  PublicRoomsModal,
  RankingModal,
  SettingsModal,
  SkinsModal,
} from './components/Modals';

const SKIN_STORAGE_KEY = 'papapau3d_skin_v1';

const OAUTH_LABELS: Record<SocialOAuthProvider, string> = {
  google: 'Google',
  github: 'GitHub',
  facebook: 'Facebook',
  discord: 'Discord',
};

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
    weaponName: WEAPONS[0].name,
    weaponCategory: WEAPONS[0].category,
    weaponsUnlocked: false,
    isKratos: false,
    kratosWeaponId: 'leviathan_axe',
    kratosLevels: createDefaultKratosLevels(),
    kratosEquippedRunics: createDefaultKratosEquippedRunics(),
    spartanRageLeft: 0,
    kratosRunics: {
      r1: { cd: 0, maxCd: 7.5, active: false },
      r2: { cd: 0, maxCd: 11.0, active: false },
      r3: { cd: 0, maxCd: 1.0, active: false },
      r4: { cd: 0, maxCd: 16.0, active: false },
    },
    playerGrounded: true,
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
    ownerUnlocked: false,
    panelToggles: {},
    superDamage: false,
    megaMagnet: false,
    infiniteFury: false,
    infiniteShield: false,
    skillsAllUnlocked: false,
    oneHitKill: false,
    autoAim: false,
    vampireMode: false,
    lowGravity: false,
    giantBite: false,
    timeSlowLeft: 0,
    invisibleLeft: 0,
    unlimitedDash: false,
    weaponsPhase1: false,
    cameraMode: 'gta_medium',
    pointerLocked: false,
    adsActive: false,
    adsZoomMult: 1,
    isSniperScoped: false,
    sniperRangeMeters: null,
    hitmarker: { active: false, kill: false },
    crosshairBloom: 0,
    frozenCursor: null,
    cursorReleased: false,
    activeStickyCount: 0,
    activeMineCount: 0,
    fps: 60,
    globalTheme: null,
  multiplayer: {
    mode: 'solo',
    connected: false,
    connecting: false,
    roomCode: 'ARENA1',
    visibility: 'public',
    roomTier: 'normal',
    roomLocked: false,
    slowChat: false,
    fastRespawn: false,
    hostName: '',
    playerId: null,
    playersOnline: 0,
    leaderboard: [],
    killFeed: [],
    chatMessages: [],
    chatMuted: false,
    respawnTimer: 0,
    eliminatedBy: null,
    error: null,
    pvpEnabled: true,
    damageMult: 1,
    speedArena: false,
    lowGravity: false,
    vampirePvp: false,
    chatMutedAll: false,
  },
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PapaPau3DEngine | null>(null);
  const globalBannerTimerRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [labels, setLabels] = useState<FloatingLabel[]>([]);
  const [remoteTags, setRemoteTags] = useState<RemoteTagLabel[]>([]);
  const [chatBubbles, setChatBubbles] = useState<ChatBubbleLabel[]>([]);
  const [banner, setBanner] = useState<PhaseBannerInfo | null>(null);
  const [globalBanner, setGlobalBanner] = useState<GlobalAnnouncementBanner | null>(null);

  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [showInventory, setShowInventory] = useState(false);
  const [showSkins, setShowSkins] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [showOwner, setShowOwner] = useState(false);
  const [ownerUnlocked, setOwnerUnlocked] = useState(false);
  const [showAdminAbuse, setShowAdminAbuse] = useState(false);
  const [showRanking, setShowRanking] = useState(false);
  const [showPublicRooms, setShowPublicRooms] = useState(false);
  const [showChangelog, setShowChangelog] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [graphicsSettings, setGraphicsSettings] = useState<GraphicsSettings>(() =>
    loadGraphicsSettings(),
  );
  const [weaponWheelOpen, setWeaponWheelOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [customSkinConfig, setCustomSkinConfig] = useState<CustomSkinConfig>(() =>
    loadCustomSkinConfig(),
  );
  const [selectedSkin, setSelectedSkin] = useState<SkinId>(() => {
    try {
      const saved = localStorage.getItem(SKIN_STORAGE_KEY) as SkinId | null;
      if (
        saved &&
        (saved === CUSTOM_SKIN_ID ||
          SKIN_CATALOG.some((s) => s.id === saved) ||
          OWNER_KRATOS_SKINS.some((s) => s.id === saved))
      ) {
        return saved;
      }
    } catch {
      // Ignore storage error
    }
    return 'papa_pau';
  });
  const initialSkinRef = useRef({ skinId: selectedSkin, customSkinConfig });
  const selectedSkinRef = useRef(selectedSkin);
  selectedSkinRef.current = selectedSkin;

  const [googleHandoffParam] = useState<string | null>(() => {
    if (typeof window === 'undefined' || isEmbeddedAppShell()) return null;
    const raw = new URLSearchParams(window.location.search).get('google_handoff');
    const clean = raw?.trim() || '';
    return clean.length >= 16 ? clean : null;
  });
  const [oauthHandoffProvider] = useState<SocialOAuthProvider>(() => {
    if (typeof window === 'undefined') return 'google';
    const raw = new URLSearchParams(window.location.search).get('provider');
    return raw === 'github' || raw === 'facebook' || raw === 'discord' ? raw : 'google';
  });
  const [authChecked, setAuthChecked] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [serverBase] = useState(() => getServerBase());
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authNick, setAuthNick] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [activeOAuthProvider, setActiveOAuthProvider] = useState<SocialOAuthProvider | null>(null);
  const [linkingProvider, setLinkingProvider] = useState<SocialOAuthProvider | null>(null);
  const [accountLinkFeedback, setAccountLinkFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [settingsOpenOnAccountTab, setSettingsOpenOnAccountTab] = useState(false);
  const discordFlowCleanupRef = useRef<(() => void) | null>(null);
  const [googleHandoffSession, setGoogleHandoffSession] = useState<{
    handoffId: string;
    launchUrl: string;
    isDesktop: boolean;
    provider: SocialOAuthProvider;
    mode: 'login' | 'link';
  } | null>(null);
  const [pendingGoogleAuth, setPendingGoogleAuth] = useState<{
    uid: string;
    idToken: string;
    discordToken?: string;
    email: string;
    displayName: string;
    provider: SocialOAuthProvider;
  } | null>(null);

  const [roomCode, setRoomCode] = useState<string>('ARENA1');
  const [roomVisibility, setRoomVisibility] = useState<RoomVisibility>('public');
  const [roomTier, setRoomTier] = useState<RoomTier>('normal');
  const [roomTitle, setRoomTitle] = useState<string>('');
  const [activeRooms, setActiveRooms] = useState<PublicRoomInfo[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [ranking, setRanking] = useState<RankEntry[]>([]);
  const [rankingLoading, setRankingLoading] = useState(false);

  const sessionStartRef = useRef<number | null>(null);
  const lastSyncAtRef = useRef<number | null>(null);
  const prevStatusRef = useRef<string>('MENU');
  const hudLatestRef = useRef<{ status: string; meters: number; kills: number }>({
    status: 'MENU',
    meters: 1.0,
    kills: 0,
  });
  hudLatestRef.current = {
    status: hud.status,
    meters: hud.meters,
    kills: hud.kills,
  };

  const activeThemeDef = hud.globalTheme ? getGlobalThemeDef(hud.globalTheme.id) : null;

  const soloMenuPaused =
    hud.status === 'PLAYING' &&
    hud.multiplayer.mode === 'solo' &&
    (showInventory ||
      showSkins ||
      showAdmin ||
      showOwner ||
      showAdminAbuse ||
      showSettings ||
      showChangelog ||
      showRanking ||
      showPublicRooms ||
      mobileMenuOpen);

  useEffect(() => {
    engineRef.current?.setSoloMenuPaused(soloMenuPaused);
  }, [soloMenuPaused]);

  useEffect(() => {
    engineRef.current?.setWeaponWheelUiOpen(weaponWheelOpen);
  }, [weaponWheelOpen]);

  useEffect(() => {
    document.body.dataset.gameStatus = hud.status;
    const overlayOpen = Boolean(
      showInventory ||
        showSkins ||
        showAdmin ||
        showOwner ||
        showAdminAbuse ||
        showSettings ||
        showChangelog ||
        showRanking ||
        showPublicRooms ||
        mobileMenuOpen ||
        hud.phasePromptOpen ||
        hud.status !== 'PLAYING',
    );
    engineRef.current?.setUiOverlayOpen(overlayOpen);
    if (overlayOpen) {
      engineRef.current?.exitPointerLock(true);
    }
  }, [
    showInventory,
    showSkins,
    showAdmin,
    showOwner,
    showAdminAbuse,
    showSettings,
    showChangelog,
    showRanking,
    showPublicRooms,
    mobileMenuOpen,
    hud.phasePromptOpen,
    hud.status,
  ]);

  useEffect(() => {
    const root = document.documentElement;
    const varNames = [
      '--t-surface',
      '--t-card',
      '--t-border',
      '--t-accent',
      '--t-secondary',
      '--t-btn-top',
      '--t-btn-bot',
      '--t-btn-border',
      '--t-btn-shadow',
      '--t-btn-text',
      '--t-sec-btn-bg',
      '--t-sec-btn-border',
      '--t-sec-btn-text',
      '--t-glow',
    ];
    if (!activeThemeDef) {
      varNames.forEach((name) => root.style.removeProperty(name));
      return;
    }
    const { ui } = activeThemeDef;
    root.style.setProperty('--t-surface', ui.surfaceBg);
    root.style.setProperty('--t-card', ui.cardBg);
    root.style.setProperty('--t-border', ui.borderHex);
    root.style.setProperty('--t-accent', ui.accentHex);
    root.style.setProperty('--t-secondary', ui.secondaryHex);
    root.style.setProperty('--t-btn-top', ui.btnTopHex);
    root.style.setProperty('--t-btn-bot', ui.btnBotHex);
    root.style.setProperty('--t-btn-border', ui.btnBorderHex);
    root.style.setProperty('--t-btn-shadow', ui.btnShadowHex);
    root.style.setProperty('--t-btn-text', ui.btnTextHex);
    root.style.setProperty('--t-sec-btn-bg', ui.secondaryBtnBg);
    root.style.setProperty('--t-sec-btn-border', ui.secondaryBtnBorder);
    root.style.setProperty('--t-sec-btn-text', ui.secondaryBtnText);
    root.style.setProperty('--t-glow', `${ui.accentHex}38`);
  }, [activeThemeDef]);

  const fetchRanking = useCallback(async () => {
    if (!hasRemoteServerConfigured()) return;
    setRankingLoading(true);
    try {
      const res = await fetch(`${getServerBase()}/api/ranking`, {
        credentials: 'include',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.entries)) {
        setRanking(data.entries);
      }
    } catch {
      // Ignore offline fetch failure
    } finally {
      setRankingLoading(false);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    if (!hasRemoteServerConfigured()) {
      setAuthChecked(true);
      return;
    }
    try {
      const res = await fetch(`${getServerBase()}/api/auth/me`, {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        setAuthChecked(true);
        return;
      }
      const data = await res.json();
      const user = (data?.user as AuthUser | null) ?? null;
      setAuthUser(user);
      if (user) {
        const isAdmin = Boolean(user.isAdmin);
        const isOwner = Boolean(user.isOwner);
        setAdminUnlocked(isAdmin);
        setOwnerUnlocked(isOwner);
        engineRef.current?.setAdminUnlocked(isAdmin);
        engineRef.current?.setOwnerUnlocked(isOwner);
        if (isOwner && isKratosSkin(selectedSkinRef.current)) {
          engineRef.current?.setSkin(selectedSkinRef.current);
        }
      } else {
        setStoredSessionToken(null);
        engineRef.current?.setAuthToken('');
        setAdminUnlocked(false);
        setOwnerUnlocked(false);
        engineRef.current?.setAdminUnlocked(false);
        engineRef.current?.setOwnerUnlocked(false);
      }
    } catch {
      // Ignore offline fetch failure
    } finally {
      setAuthChecked(true);
    }
  }, []);

  const fetchRooms = useCallback(async () => {
    if (!hasRemoteServerConfigured()) return;
    setRoomsLoading(true);
    try {
      const res = await fetch(`${getServerBase()}/api/rooms`, {
        credentials: 'include',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.rooms)) {
        setActiveRooms(data.rooms);
      }
    } catch {
      // Ignore offline fetch failure
    } finally {
      setRoomsLoading(false);
    }
  }, []);

  const fetchGlobalTheme = useCallback(async () => {
    if (!hasRemoteServerConfigured()) return;
    try {
      const res = await fetch(`${getServerBase()}/api/global-theme`, {
        credentials: 'include',
      });
      if (!res.ok) return;
      const data = await res.json();
      const theme = (data?.theme ?? null) as ActiveGlobalThemeState | null;
      engineRef.current?.setGlobalTheme(theme, true);
    } catch {
      // Ignore offline fetch failure
    }
  }, []);

  useEffect(() => {
    if (googleHandoffParam) return;
    const container = mountRef.current;
    if (!container) return;

    const engine = new PapaPau3DEngine(container, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onLabelsUpdate: (nextLabels) => setLabels(nextLabels),
      onRemoteTagsUpdate: (tags) => setRemoteTags(tags),
      onChatBubblesUpdate: (bubbles) => setChatBubbles(bubbles),
      onPhaseBanner: (info) => setBanner(info),
      onToggleWeaponWheel: () => {
        setWeaponWheelOpen((prev) => {
          const next = !prev;
          if (next) {
            engineRef.current?.clearInputHeldState();
          }
          return next;
        });
      },
      onSetWeaponWheelOpen: (open) => {
        if (open) {
          engineRef.current?.clearInputHeldState();
        }
        setWeaponWheelOpen(open);
      },
      onGlobalAnnounce: (ev) => {
        setGlobalBanner(ev);
        if (globalBannerTimerRef.current) {
          window.clearTimeout(globalBannerTimerRef.current);
        }
        globalBannerTimerRef.current = window.setTimeout(() => {
          setGlobalBanner(null);
        }, 7000);
        engine.sound.playMilestone();
      },
    });
    engineRef.current = engine;
    const savedToken = getStoredSessionToken();
    if (savedToken) {
      engine.setAuthToken(savedToken);
    }
    engine.setCustomSkinConfig(initialSkinRef.current.customSkinConfig);
    engine.setSkin(initialSkinRef.current.skinId);
    refreshAuth();
    fetchRanking();
    void fetchGlobalTheme();

    return () => {
      if (globalBannerTimerRef.current) {
        window.clearTimeout(globalBannerTimerRef.current);
        globalBannerTimerRef.current = null;
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [refreshAuth, fetchRanking, fetchGlobalTheme]);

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

  const handleChangeCustomSkin = useCallback(
    (next: CustomSkinConfig) => {
      setCustomSkinConfig(next);
      saveCustomSkinConfig(next);
      engineRef.current?.setCustomSkinConfig(next);
      if (selectedSkin !== CUSTOM_SKIN_ID) {
        handleSelectSkin(CUSTOM_SKIN_ID);
      }
    },
    [selectedSkin, handleSelectSkin],
  );

  const handleUpdateGraphicsSettings = useCallback((next: GraphicsSettings) => {
    setGraphicsSettings(next);
    saveGraphicsSettings(next);
    engineRef.current?.applyGraphicsSettings(next);
  }, []);

  useEffect(() => {
    const isAdmin = Boolean(authUser?.isAdmin);
    const isOwner = Boolean(authUser?.isOwner);
    engineRef.current?.setAdminUnlocked(isAdmin);
    engineRef.current?.setOwnerUnlocked(isOwner);
    setAdminUnlocked(isAdmin);
    setOwnerUnlocked(isOwner);
  }, [authUser]);

  useEffect(() => {
    const canUseOwner = ownerUnlocked || hud.ownerUnlocked;
    if (canUseOwner && isKratosSkin(selectedSkin)) {
      engineRef.current?.setSkin(selectedSkin);
    } else if (authChecked && !canUseOwner && isKratosSkin(selectedSkin)) {
      setSelectedSkin('papa_pau');
      try {
        localStorage.setItem(SKIN_STORAGE_KEY, 'papa_pau');
      } catch {
        // Ignore storage error
      }
    }
  }, [ownerUnlocked, hud.ownerUnlocked, authChecked, selectedSkin]);

  useEffect(() => {
    if (hud.status !== 'PLAYING') {
      setMobileMenuOpen(false);
    }
    if (hud.status !== 'PLAYING' || !hud.weaponsUnlocked) {
      setWeaponWheelOpen(false);
    }
  }, [hud.status, hud.weaponsUnlocked]);

  useEffect(() => {
    if (showRanking) {
      fetchRanking();
    }
  }, [showRanking, fetchRanking]);

  useEffect(() => {
    if (hud.status !== 'MENU') return;
    fetchRooms();
    const id = window.setInterval(fetchRooms, 4500);
    return () => window.clearInterval(id);
  }, [hud.status, fetchRooms]);

  useEffect(() => {
    if (hud.multiplayer.mode === 'multiplayer' && hud.multiplayer.connected) return;
    void fetchGlobalTheme();
    const id = window.setInterval(() => {
      void fetchGlobalTheme();
    }, 8000);
    return () => window.clearInterval(id);
  }, [hud.multiplayer.mode, hud.multiplayer.connected, fetchGlobalTheme]);

  const handleSetGlobalTheme = useCallback(
    async (themeId: GlobalThemeId | null): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch(`${getServerBase()}/api/owner/global-theme`, {
          method: 'POST',
          credentials: 'include',
          headers: getAuthHeaders({
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          }),
          body: JSON.stringify({ themeId }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Falha ao atualizar tema global.' };
        }
        const nextTheme = (data.theme ?? null) as ActiveGlobalThemeState | null;
        engineRef.current?.setGlobalTheme(nextTheme, false);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erro de conexão com o servidor.' };
      }
    },
    [],
  );

  const recordRankingProgress = useCallback(
    async (completedRun: boolean, keepalive = false) => {
      if (!authUser || authUser.isAdmin || authUser.isOwner) return;
      const adminUsed = engineRef.current?.wasAdminUsed() ?? false;
      const now = performance.now();
      const baseTime = lastSyncAtRef.current ?? sessionStartRef.current ?? now;
      const addSeconds = Math.max(0, Math.round((now - baseTime) / 1000));
      lastSyncAtRef.current = now;

      const latest = hudLatestRef.current;
      try {
        const res = await fetch(`${getServerBase()}/api/ranking/record`, {
          method: 'POST',
          credentials: 'include',
          keepalive,
          headers: getAuthHeaders({
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          }),
          body: JSON.stringify({
            meters: Number(latest.meters.toFixed(1)),
            kills: latest.kills,
            addSeconds,
            completedRun,
            adminUsed,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.entries)) {
            setRanking(data.entries);
          }
        }
      } catch {
        // Ignore network interruption
      }
    },
    [authUser],
  );

  // Automatically record normal player stats during and at end of matches (admins excluded)
  useEffect(() => {
    const prev = prevStatusRef.current;
    const cur = hud.status;
    if (cur === 'PLAYING' && prev !== 'PLAYING') {
      const now = performance.now();
      sessionStartRef.current = now;
      lastSyncAtRef.current = now;
    } else if (prev === 'PLAYING' && cur !== 'PLAYING' && sessionStartRef.current !== null) {
      sessionStartRef.current = null;
      void recordRankingProgress(true);
    }
    prevStatusRef.current = cur;
  }, [hud.status, recordRankingProgress]);

  useEffect(() => {
    if (hud.status !== 'PLAYING' || !authUser || authUser.isAdmin || authUser.isOwner) return;
    const intervalId = window.setInterval(() => {
      void recordRankingProgress(false);
    }, 15000);
    const onBeforeUnload = () => {
      void recordRankingProgress(true, true);
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [hud.status, authUser, recordRankingProgress]);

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
      const res = await fetch(`${getServerBase()}${endpoint}`, {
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
      if (typeof data.sessionToken === 'string' && data.sessionToken) {
        setStoredSessionToken(data.sessionToken);
        engineRef.current?.setAuthToken(data.sessionToken);
      }
      setAuthUser(user);
      setPendingGoogleAuth(null);
      setAdminUnlocked(Boolean(user.isAdmin));
      setOwnerUnlocked(Boolean(user.isOwner));
      engineRef.current?.setAdminUnlocked(Boolean(user.isAdmin));
      engineRef.current?.setOwnerUnlocked(Boolean(user.isOwner));
      setAuthPassword('');
      void fetchRanking();
    } catch {
      setAuthError('Erro de conexão com o servidor.');
    } finally {
      setAuthBusy(false);
    }
  };

  const applyAuthenticatedUser = useCallback(
    (user: AuthUser, sessionToken?: string) => {
      if (typeof sessionToken === 'string' && sessionToken) {
        setStoredSessionToken(sessionToken);
        engineRef.current?.setAuthToken(sessionToken);
      }
      setPendingGoogleAuth(null);
      setGoogleHandoffSession(null);
      setAuthUser(user);
      setAdminUnlocked(Boolean(user.isAdmin));
      setOwnerUnlocked(Boolean(user.isOwner));
      engineRef.current?.setAdminUnlocked(Boolean(user.isAdmin));
      engineRef.current?.setOwnerUnlocked(Boolean(user.isOwner));
      setAuthPassword('');
      void fetchRanking();
    },
    [fetchRanking],
  );

  const completeGoogleServerAuth = useCallback(
    async (
      fbUser: { uid: string; email: string | null; displayName: string | null },
      idToken: string,
    ) => {
      const res = await fetch(`${getServerBase()}/api/auth/google`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Não foi possível autenticar com o Google.');
        return;
      }

      if (data.status === 'authenticated' && data.user) {
        const user = data.user as AuthUser;
        if (fbUser.uid && fbUser.email && isCurrentVerifiedFirebaseUser(fbUser.uid)) {
          void upsertUserAccountDoc(fbUser.uid, user.nick, fbUser.email).catch(() => {});
        }
        applyAuthenticatedUser(user, data.sessionToken);
        return;
      }

      if (data.status === 'needs_profile') {
        const savedFirestoreNick = isCurrentFirebaseUser(fbUser.uid)
          ? await getFirestoreUserNick(fbUser.uid).catch(() => null)
          : null;
        const rawDisplay = (data.google?.displayName || fbUser.displayName || '')
          .replace(/[\r\n\t<>]/g, '')
          .trim()
          .slice(0, 18);
        const rawProvider = data.google?.provider;
        const resolvedProvider: SocialOAuthProvider =
          rawProvider === 'github' || rawProvider === 'facebook' || rawProvider === 'discord'
            ? rawProvider
            : 'google';
        setAuthNick((prev) => savedFirestoreNick || prev.trim() || rawDisplay);
        setAuthPassword('');
        setPendingGoogleAuth({
          uid: fbUser.uid,
          idToken,
          email: data.google?.email || fbUser.email || '',
          displayName: rawDisplay,
          provider: resolvedProvider,
        });
      }
    },
    [applyAuthenticatedUser],
  );

  const submitAccountLink = useCallback(
    async (
      providerHint: SocialOAuthProvider,
      payload: { idToken?: string; discordToken?: string; fbUid?: string; fbEmail?: string | null },
    ): Promise<boolean> => {
      try {
        const res = await fetch(`${getServerBase()}/api/auth/link`, {
          method: 'POST',
          credentials: 'include',
          headers: getAuthHeaders({
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          }),
          body: JSON.stringify({
            provider: providerHint,
            ...(payload.discordToken
              ? { discordToken: payload.discordToken }
              : { idToken: payload.idToken }),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.user) {
          setAccountLinkFeedback({
            type: 'error',
            text: data.error || `Não foi possível vincular sua conta ${OAUTH_LABELS[providerHint]}.`,
          });
          return false;
        }
        const updatedUser = data.user as AuthUser;
        const resolvedProvider: SocialOAuthProvider =
          data.provider === 'github' ||
          data.provider === 'facebook' ||
          data.provider === 'discord' ||
          data.provider === 'google'
            ? data.provider
            : providerHint;
        if (payload.fbUid && payload.fbEmail && isCurrentVerifiedFirebaseUser(payload.fbUid)) {
          void upsertUserAccountDoc(payload.fbUid, updatedUser.nick, payload.fbEmail).catch(
            () => {},
          );
        }
        setAuthUser(updatedUser);
        setAccountLinkFeedback({
          type: 'ok',
          text: `Conta ${OAUTH_LABELS[resolvedProvider]} vinculada ao nick ${updatedUser.nick}!`,
        });
        return true;
      } catch {
        setAccountLinkFeedback({
          type: 'error',
          text: 'Erro de conexão com o servidor ao vincular a conta.',
        });
        return false;
      }
    },
    [],
  );

  useEffect(() => {
    if (googleHandoffParam || isEmbeddedAppShell() || !hasRemoteServerConfigured()) return;
    let cancelled = false;
    void getGoogleRedirectResult()
      .then(async (res) => {
        if (!res || cancelled) return;
        let pendingLinkProvider: SocialOAuthProvider | null = null;
        try {
          const raw = window.sessionStorage.getItem('papapau_pending_link_provider');
          window.sessionStorage.removeItem('papapau_pending_link_provider');
          if (raw === 'google' || raw === 'github' || raw === 'facebook') {
            pendingLinkProvider = raw;
          }
        } catch {
          // Ignore storage issues
        }
        if (pendingLinkProvider) {
          setSettingsOpenOnAccountTab(true);
          setShowSettings(true);
          setLinkingProvider(pendingLinkProvider);
          setAccountLinkFeedback(null);
          try {
            await submitAccountLink(pendingLinkProvider, {
              idToken: res.idToken,
              fbUid: res.user.uid,
              fbEmail: res.user.email,
            });
          } finally {
            if (!cancelled) setLinkingProvider(null);
          }
          return;
        }
        setActiveOAuthProvider('google');
        setAuthError(null);
        try {
          await completeGoogleServerAuth(res.user, res.idToken);
        } finally {
          if (!cancelled) setActiveOAuthProvider(null);
        }
      })
      .catch(() => {
        // Ignore stale redirect errors on initial load
      });
    return () => {
      cancelled = true;
    };
  }, [googleHandoffParam, completeGoogleServerAuth, submitAccountLink]);

  const openExternalHandoffBrowser = useCallback((launchUrl: string, isDesktop: boolean) => {
    if (isDesktop) {
      window.open(launchUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    window.location.href = launchUrl;
  }, []);

  const startExternalBrowserGoogleHandoff = useCallback(
    async (provider: SocialOAuthProvider = 'google', mode: 'login' | 'link' = 'login') => {
      const res = await fetch(`${getServerBase()}/api/auth/google/handoff/start`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ provider, mode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.handoffId !== 'string' || !data.handoffId) {
        const msg =
          data.error ||
          (mode === 'link'
            ? 'Não foi possível iniciar a vinculação no navegador.'
            : 'Não foi possível iniciar o login no navegador.');
        if (mode === 'link') {
          setAccountLinkFeedback({ type: 'error', text: msg });
        } else {
          setAuthError(msg);
        }
        return false;
      }
      const launchUrl = getGoogleHandoffLaunchUrl(data.handoffId, provider);
      const isDesktop = isDesktopElectronApp();
      setGoogleHandoffSession({
        handoffId: data.handoffId,
        launchUrl,
        isDesktop,
        provider,
        mode,
      });
      openExternalHandoffBrowser(launchUrl, isDesktop);
      return true;
    },
    [openExternalHandoffBrowser],
  );

  useEffect(() => {
    if (!googleHandoffSession) return;
    let cancelled = false;
    let inFlight = false;

    const pollStatus = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const res = await fetch(
          `${getServerBase()}/api/auth/google/handoff/status?handoffId=${encodeURIComponent(
            googleHandoffSession.handoffId,
          )}`,
          {
            credentials: 'include',
            cache: 'no-store',
          },
        );
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (res.status === 404 || data.status === 'expired') {
          const wasLinkMode = googleHandoffSession.mode === 'link';
          setGoogleHandoffSession(null);
          if (wasLinkMode) {
            setLinkingProvider(null);
            setAccountLinkFeedback({
              type: 'error',
              text: data.error || 'Tempo esgotado no navegador. Tente vincular novamente.',
            });
          } else {
            setAuthError(data.error || 'Tempo esgotado no navegador. Tente entrar novamente.');
          }
          return;
        }

        if (data.status === 'authenticated' && data.user && googleHandoffSession.mode !== 'link') {
          applyAuthenticatedUser(data.user as AuthUser, data.sessionToken);
          return;
        }

        if (data.status === 'needs_profile' && data.idToken && data.google) {
          const g = data.google as {
            uid?: string;
            email?: string;
            displayName?: string;
            firestoreNick?: string | null;
            provider?: SocialOAuthProvider;
          };
          const rawDisplay = (g.displayName || '')
            .replace(/[\r\n\t<>]/g, '')
            .trim()
            .slice(0, 18);
          const fsNick = (g.firestoreNick || '')
            .replace(/[\r\n\t<>]/g, '')
            .trim()
            .slice(0, 18);
          const resolvedProvider: SocialOAuthProvider =
            g.provider === 'github' || g.provider === 'facebook' || g.provider === 'discord'
              ? g.provider
              : 'google';
          const isDiscordHandoff =
            resolvedProvider === 'discord' && data.idToken.startsWith('discord:');

          if (googleHandoffSession.mode === 'link') {
            setGoogleHandoffSession(null);
            try {
              await submitAccountLink(resolvedProvider, {
                ...(isDiscordHandoff
                  ? { discordToken: data.idToken.slice('discord:'.length) }
                  : { idToken: data.idToken }),
                fbUid: g.uid || '',
                fbEmail: g.email || '',
              });
            } finally {
              if (!cancelled) setLinkingProvider(null);
            }
            return;
          }

          setGoogleHandoffSession(null);
          setAuthNick((prev) => fsNick || prev.trim() || rawDisplay);
          setAuthPassword('');
          setPendingGoogleAuth({
            uid: g.uid || '',
            idToken: isDiscordHandoff ? '' : data.idToken,
            ...(isDiscordHandoff ? { discordToken: data.idToken.slice('discord:'.length) } : {}),
            email: g.email || '',
            displayName: rawDisplay,
            provider: resolvedProvider,
          });
        }
      } catch {
        // Keep polling on brief network hiccups while switching apps
      } finally {
        inFlight = false;
      }
    };

    const intervalId = window.setInterval(() => {
      void pollStatus();
    }, 1200);
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void pollStatus();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    void pollStatus();

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [googleHandoffSession, applyAuthenticatedUser, submitAccountLink]);

  useEffect(() => {
    return () => {
      discordFlowCleanupRef.current?.();
      discordFlowCleanupRef.current = null;
    };
  }, []);

  const startDiscordPopupSignIn = async (mode: 'login' | 'link' = 'login'): Promise<boolean> => {
    discordFlowCleanupRef.current?.();
    discordFlowCleanupRef.current = null;

    const finishBusy = () => {
      if (mode === 'link') {
        setLinkingProvider(null);
      } else {
        setActiveOAuthProvider(null);
      }
    };
    const reportError = (text: string) => {
      if (mode === 'link') {
        setAccountLinkFeedback({ type: 'error', text });
      } else {
        setAuthError(text);
      }
    };

    const urlRes = await fetch(
      `${getServerBase()}/api/auth/discord/url?mode=${encodeURIComponent(mode)}&origin=${encodeURIComponent(window.location.origin)}`,
      { cache: 'no-store' },
    );
    const urlData = await urlRes.json().catch(() => ({}));
    if (!urlRes.ok || typeof urlData.url !== 'string' || !urlData.url) {
      reportError(
        urlData.error ||
          (mode === 'link'
            ? 'Não foi possível iniciar a vinculação com Discord.'
            : 'Não foi possível iniciar o login com Discord.'),
      );
      finishBusy();
      return false;
    }

    const popup = window.open(
      urlData.url,
      'discord_oauth_popup',
      'width=540,height=720,scrollbars=yes',
    );
    if (!popup) {
      reportError('O navegador bloqueou o pop-up (Discord). Permita pop-ups para continuar.');
      finishBusy();
      return false;
    }

    const pollKey = typeof urlData.pollKey === 'string' ? urlData.pollKey : '';
    let settled = false;
    let inFlight = false;
    let closedAt: number | null = null;
    let pollTimer = 0;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      if (pollTimer) {
        window.clearInterval(pollTimer);
        pollTimer = 0;
      }
      if (discordFlowCleanupRef.current === cleanup) {
        discordFlowCleanupRef.current = null;
      }
    };
    discordFlowCleanupRef.current = cleanup;

    const tryExchange = async (params: { resultCode?: string; pollKey?: string }) => {
      if (settled || inFlight) return;
      inFlight = true;
      try {
        const res = await fetch(`${getServerBase()}/api/auth/discord/exchange`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify(params),
        });
        const data = await res.json().catch(() => ({}));
        if (settled) return;

        if (data.status === 'pending') {
          return;
        }

        settled = true;
        cleanup();

        if (!res.ok || data.status === 'error') {
          finishBusy();
          reportError(data.error || 'Não foi possível conectar com a conta Discord.');
          return;
        }

        if (mode === 'link') {
          if (data.status === 'needs_profile' && data.discordToken) {
            await submitAccountLink('discord', { discordToken: data.discordToken });
          } else {
            reportError('Não foi possível confirmar a conta Discord para vincular.');
          }
          finishBusy();
          return;
        }

        finishBusy();

        if (data.status === 'authenticated' && data.user) {
          applyAuthenticatedUser(data.user as AuthUser, data.sessionToken);
          return;
        }

        if (data.status === 'needs_profile' && data.discordToken) {
          const rawDisplay = (data.discord?.displayName || '')
            .replace(/[\r\n\t<>]/g, '')
            .trim()
            .slice(0, 18);
          setAuthNick((prev) => prev.trim() || rawDisplay);
          setAuthPassword('');
          setPendingGoogleAuth({
            uid: '',
            idToken: '',
            discordToken: data.discordToken,
            email: data.discord?.email || '',
            displayName: rawDisplay,
            provider: 'discord',
          });
        }
      } catch {
        // Retry on next poll tick if transient
      } finally {
        inFlight = false;
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (settled) return;
      if (!isTrustedOAuthMessageOrigin(event.origin, window.location.origin, getServerBase())) {
        return;
      }
      if (event.data?.type === 'DISCORD_OAUTH_RESULT' && typeof event.data.resultCode === 'string') {
        void tryExchange({ resultCode: event.data.resultCode });
      }
    };

    window.addEventListener('message', onMessage);
    pollTimer = window.setInterval(() => {
      if (settled) return;
      if (popup.closed) {
        if (closedAt === null) {
          closedAt = Date.now();
          if (pollKey) void tryExchange({ pollKey });
          return;
        }
        if (Date.now() - closedAt > 1400 && !inFlight) {
          settled = true;
          cleanup();
          finishBusy();
          reportError(
            mode === 'link' ? 'Vinculação com Discord cancelada.' : 'Login com Discord cancelado.',
          );
          return;
        }
      }
      if (pollKey) {
        void tryExchange({ pollKey });
      }
    }, 850);
    return true;
  };

  const handleOAuthSignIn = async (provider: SocialOAuthProvider) => {
    if (!hasRemoteServerConfigured()) return;
    const label = OAUTH_LABELS[provider];
    setActiveOAuthProvider(provider);
    setAuthError(null);
    let keepSpinnerActive = false;
    try {
      if (provider === 'discord') {
        if (isEmbeddedAppShell()) {
          await startExternalBrowserGoogleHandoff('discord', 'login');
          return;
        }
        keepSpinnerActive = await startDiscordPopupSignIn('login');
        return;
      }
      if (provider === 'google' && isNativeAndroidGoogleAuthAvailable()) {
        try {
          const { user: fbUser, idToken } = await signInWithNativeAndroidGoogle();
          await completeGoogleServerAuth(fbUser, idToken);
          return;
        } catch (nativeErr) {
          const nativeCode = (nativeErr as { code?: string })?.code || '';
          const nativeMsg = nativeErr instanceof Error ? nativeErr.message : String(nativeErr || '');
          if (nativeCode === 'CANCELLED' || /cancel/i.test(nativeMsg)) {
            setAuthError('Login com Google cancelado.');
            return;
          }
          if (
            nativeCode === 'NO_CREDENTIAL' &&
            !/whitelist|developer|sha|10:|16:|config/i.test(nativeMsg)
          ) {
            await startExternalBrowserGoogleHandoff('google', 'login');
            return;
          }
          throw nativeErr;
        }
      }
      if (isEmbeddedAppShell()) {
        await startExternalBrowserGoogleHandoff(provider, 'login');
        return;
      }
      const { user: fbUser, idToken } = await signInWithOAuthPopup(provider);
      await completeGoogleServerAuth(fbUser, idToken);
    } catch (err) {
      keepSpinnerActive = false;
      const code = (err as { code?: string })?.code || '';
      const message = err instanceof Error ? err.message : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(`Login com ${label} cancelado.`);
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthError(
          `Domínio não autorizado no Firebase Auth (${host}). Adicione-o em Authentication → Domínios autorizados.`,
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          `O provedor ${label} ainda não está ativado no Firebase Console (Authentication → Sign-in method).`,
        );
      } else if (code === 'auth/account-exists-with-different-credential') {
        setAuthError(
          `Este e-mail já está conectado com outro método (ex.: Google). Entre pelo método original ou por Nick + Senha e vincule o ${label} em Configurações → Conta (ou habilite várias contas por e-mail no Firebase Console).`,
        );
      } else if (code === 'auth/popup-blocked') {
        if (isEmbeddedAppShell()) {
          try {
            await startExternalBrowserGoogleHandoff(provider, 'login');
            return;
          } catch {
            setAuthError(`Não foi possível abrir o navegador para o login com ${label}.`);
          }
        } else if (provider !== 'discord') {
          try {
            await signInWithOAuthRedirect(provider);
            return;
          } catch {
            setAuthError(`O navegador bloqueou o pop-up (${label}). Permita pop-ups para continuar.`);
          }
        }
      } else {
        const detail = code || message;
        setAuthError(
          detail
            ? `Não foi possível conectar com a conta ${label} (${detail}).`
            : `Não foi possível conectar com a conta ${label}.`,
        );
      }
    } finally {
      if (!keepSpinnerActive) {
        setActiveOAuthProvider(null);
      }
    }
  };

  const handleLinkProviderFromSettings = async (provider: SocialOAuthProvider) => {
    if (!authUser || !hasRemoteServerConfigured()) return;
    const label = OAUTH_LABELS[provider];
    setLinkingProvider(provider);
    setAccountLinkFeedback(null);
    let keepSpinnerActive = false;
    try {
      if (provider === 'discord') {
        if (isEmbeddedAppShell()) {
          keepSpinnerActive = await startExternalBrowserGoogleHandoff('discord', 'link');
          return;
        }
        keepSpinnerActive = await startDiscordPopupSignIn('link');
        return;
      }
      if (provider === 'google' && isNativeAndroidGoogleAuthAvailable()) {
        try {
          const { user: fbUser, idToken } = await signInWithNativeAndroidGoogle();
          await submitAccountLink('google', {
            idToken,
            fbUid: fbUser.uid,
            fbEmail: fbUser.email,
          });
          return;
        } catch (nativeErr) {
          const nativeCode = (nativeErr as { code?: string })?.code || '';
          const nativeMsg = nativeErr instanceof Error ? nativeErr.message : String(nativeErr || '');
          if (nativeCode === 'CANCELLED' || /cancel/i.test(nativeMsg)) {
            setAccountLinkFeedback({ type: 'error', text: 'Vinculação com Google cancelada.' });
            return;
          }
          if (
            nativeCode === 'NO_CREDENTIAL' &&
            !/whitelist|developer|sha|10:|16:|config/i.test(nativeMsg)
          ) {
            keepSpinnerActive = await startExternalBrowserGoogleHandoff('google', 'link');
            return;
          }
          throw nativeErr;
        }
      }
      if (isEmbeddedAppShell()) {
        keepSpinnerActive = await startExternalBrowserGoogleHandoff(provider, 'link');
        return;
      }
      const { user: fbUser, idToken } = await signInWithOAuthPopup(provider, {
        linkCurrentUserOnConflict: true,
      });
      await submitAccountLink(provider, {
        idToken,
        fbUid: fbUser.uid,
        fbEmail: fbUser.email,
      });
    } catch (err) {
      keepSpinnerActive = false;
      const code = (err as { code?: string })?.code || '';
      const message = err instanceof Error ? err.message : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAccountLinkFeedback({ type: 'error', text: `Vinculação com ${label} cancelada.` });
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAccountLinkFeedback({
          type: 'error',
          text: `Domínio não autorizado no Firebase Auth (${host}). Adicione-o em Authentication → Domínios autorizados.`,
        });
      } else if (code === 'auth/operation-not-allowed') {
        setAccountLinkFeedback({
          type: 'error',
          text: `O provedor ${label} ainda não está ativado no Firebase Console (Authentication → Sign-in method).`,
        });
      } else if (code === 'auth/account-exists-with-different-credential') {
        setAccountLinkFeedback({
          type: 'error',
          text: `Este e-mail do ${label} já está em uso por outro provedor no Firebase. Use outra conta ou libere múltiplas contas por e-mail no Firebase Console.`,
        });
      } else if (code === 'auth/popup-blocked') {
        if (isEmbeddedAppShell()) {
          try {
            keepSpinnerActive = await startExternalBrowserGoogleHandoff(provider, 'link');
            return;
          } catch {
            keepSpinnerActive = false;
            setAccountLinkFeedback({
              type: 'error',
              text: `Não foi possível abrir o navegador para vincular com ${label}.`,
            });
          }
        } else if (provider !== 'discord') {
          try {
            window.sessionStorage.setItem('papapau_pending_link_provider', provider);
            await signInWithOAuthRedirect(provider);
            return;
          } catch {
            try {
              window.sessionStorage.removeItem('papapau_pending_link_provider');
            } catch {
              // Ignore storage error
            }
            setAccountLinkFeedback({
              type: 'error',
              text: `O navegador bloqueou o pop-up (${label}). Permita pop-ups para continuar.`,
            });
          }
        }
      } else {
        const detail = code || message;
        setAccountLinkFeedback({
          type: 'error',
          text: detail
            ? `Não foi possível vincular a conta ${label} (${detail}).`
            : `Não foi possível vincular a conta ${label}.`,
        });
      }
    } finally {
      if (!keepSpinnerActive) {
        setLinkingProvider(null);
      }
    }
  };

  const handleUnlinkProviderFromSettings = async (provider: SocialOAuthProvider) => {
    if (!authUser || !hasRemoteServerConfigured()) return;
    const label = OAUTH_LABELS[provider];
    setLinkingProvider(provider);
    setAccountLinkFeedback(null);
    try {
      const res = await fetch(`${getServerBase()}/api/auth/unlink`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        }),
        body: JSON.stringify({ provider }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user) {
        setAccountLinkFeedback({
          type: 'error',
          text: data.error || `Não foi possível desvincular a conta ${label}.`,
        });
        return;
      }
      setAuthUser(data.user as AuthUser);
      setAccountLinkFeedback({
        type: 'ok',
        text: `Conta ${label} desvinculada de ${authUser.nick}.`,
      });
    } catch {
      setAccountLinkFeedback({
        type: 'error',
        text: 'Erro de conexão com o servidor ao desvincular a conta.',
      });
    } finally {
      setLinkingProvider(null);
    }
  };

  const handleGoogleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingGoogleAuth) return;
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
      const res = await fetch(`${getServerBase()}/api/auth/google/complete`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          ...(pendingGoogleAuth.discordToken
            ? { discordToken: pendingGoogleAuth.discordToken }
            : { idToken: pendingGoogleAuth.idToken }),
          nick,
          password: authPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setAuthError(data.error || 'Não foi possível finalizar o cadastro.');
        return;
      }
      const user = data.user as AuthUser;
      if (
        pendingGoogleAuth.uid &&
        pendingGoogleAuth.email &&
        isCurrentVerifiedFirebaseUser(pendingGoogleAuth.uid)
      ) {
        void upsertUserAccountDoc(pendingGoogleAuth.uid, user.nick, pendingGoogleAuth.email).catch(
          () => {},
        );
      }
      applyAuthenticatedUser(user, data.sessionToken);
    } catch {
      setAuthError('Erro de conexão com o servidor.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCancelGoogleSetup = () => {
    void signOutFirebase();
    setPendingGoogleAuth(null);
    setAuthError(null);
    setAuthPassword('');
  };

  const handleLogout = async () => {
    void signOutFirebase();
    setPendingGoogleAuth(null);
    if (hasRemoteServerConfigured()) {
      try {
        await fetch(`${getServerBase()}/api/auth/logout`, {
          method: 'POST',
          credentials: 'include',
          headers: getAuthHeaders({
            'X-Requested-With': 'XMLHttpRequest',
          }),
        });
      } catch {
        // Clear local session state even if offline
      }
    }
    setStoredSessionToken(null);
    engineRef.current?.setAuthToken('');
    engineRef.current?.setAdminKey('');
    engineRef.current?.setOwnerKey('');
    setAuthUser(null);
    setLinkingProvider(null);
    setAccountLinkFeedback(null);
    setSettingsOpenOnAccountTab(false);
    setGoogleHandoffSession((prev) => (prev?.mode === 'link' ? null : prev));
    discordFlowCleanupRef.current?.();
    discordFlowCleanupRef.current = null;
    setAdminUnlocked(false);
    setOwnerUnlocked(false);
    setShowAdmin(false);
    setShowOwner(false);
    setShowAdminAbuse(false);
    engineRef.current?.setAdminUnlocked(false);
    engineRef.current?.setOwnerUnlocked(false);
  };

  const handleClaimAdmin = async (password: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`${getServerBase()}/api/admin/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        }),
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok || !data.isAdmin) {
        engineRef.current?.sound.playHit();
        return { ok: false, error: data.error || 'Acesso negado.' };
      }
      if (password.trim()) {
        engineRef.current?.setAdminKey(password.trim());
      }
      await refreshAuth();
      await fetchRanking();
      engineRef.current?.sound.playMilestone();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Erro de conexão com o servidor.' };
    }
  };

  const handleClaimOwner = async (password: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`${getServerBase()}/api/owner/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        }),
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok || !data.isOwner) {
        engineRef.current?.sound.playHit();
        return { ok: false, error: data.error || 'Chave Owner inválida.' };
      }
      if (password.trim()) {
        engineRef.current?.setOwnerKey(password.trim());
      }
      await refreshAuth();
      await fetchRanking();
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
    setShowOwner(false);
    setShowAdminAbuse(false);
    setShowRanking(false);
    setShowPublicRooms(false);
    setShowChangelog(false);
    setShowSettings(false);
    engineRef.current?.startNewGame();
  }, [authUser]);

  const handleStartMultiplayer = useCallback(
    (forcedCode?: string, forcedVisibility?: RoomVisibility, forcedTier?: RoomTier) => {
      if (!authUser) return;
      setShowInventory(false);
      setShowSkins(false);
      setShowAdmin(false);
      setShowOwner(false);
      setShowAdminAbuse(false);
      setShowRanking(false);
      setShowPublicRooms(false);
      setShowChangelog(false);
      setShowSettings(false);
      const code = (forcedCode ?? roomCode).trim().toUpperCase() || 'ARENA1';
      const vis = forcedVisibility ?? roomVisibility;
      const tier = forcedTier ?? roomTier;
      const title = vis === 'public' ? roomTitle.trim() : '';
      setRoomCode(code);
      engineRef.current?.startMultiplayerGame(code, authUser.nick, vis, title, tier);
    },
    [authUser, roomCode, roomVisibility, roomTier, roomTitle],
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
        !showSkins &&
        !showAdmin &&
        !showOwner &&
        !showAdminAbuse &&
        !showPublicRooms &&
        !showChangelog &&
        !showSettings
      ) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (hud.status === 'PLAYING' && (e.code === 'KeyI' || e.code === 'KeyB')) {
        setShowInventory((v) => !v);
      }
      if (e.code === 'Escape') {
        const hadFullModal =
          showInventory ||
          showSkins ||
          showAdmin ||
          showOwner ||
          showAdminAbuse ||
          showRanking ||
          showPublicRooms ||
          showChangelog ||
          showSettings;
        setWeaponWheelOpen(false);
        setShowInventory(false);
        setShowSkins(false);
        setShowAdmin(false);
        setShowOwner(false);
        setShowAdminAbuse(false);
        setShowRanking(false);
        setShowPublicRooms(false);
        setShowChangelog(false);
        setShowSettings(false);
        if (hud.status === 'PLAYING' && hud.cameraMode === 'first_person') {
          e.preventDefault();
          if (hadFullModal) {
            engineRef.current?.requestFirstPersonLock();
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hud.status,
    hud.cameraMode,
    authUser,
    showInventory,
    showRanking,
    showSkins,
    showAdmin,
    showOwner,
    showAdminAbuse,
    showPublicRooms,
    showChangelog,
    showSettings,
    handleStart,
  ]);

  if (googleHandoffParam) {
    return (
      <GoogleHandoffScreen
        handoffId={googleHandoffParam}
        initialProvider={oauthHandoffProvider}
      />
    );
  }

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-zinc-950">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      <OfflineIndicator />

      {/* Global Theme Atmospheric Vignette Overlay */}
      {activeThemeDef && (
        <div
          className="fixed inset-0 pointer-events-none z-[5] transition-opacity duration-500"
          style={{ background: activeThemeDef.ui.vignetteCss }}
        />
      )}

      {/* Global Owner Announcement Banner (All or Special Rooms) */}
      {globalBanner && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg pointer-events-auto">
          <div
            className="theme-surface backdrop-blur-md border-2 border-amber-400 rounded-2xl px-4 py-3 shadow-2xl flex items-start gap-3"
            style={activeThemeDef ? { borderColor: activeThemeDef.ui.accentHex } : undefined}
          >
            <div
              className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/60 flex items-center justify-center text-amber-300 shrink-0 mt-0.5"
              style={
                activeThemeDef
                  ? {
                      borderColor: activeThemeDef.ui.accentHex,
                      color: activeThemeDef.ui.accentHex,
                    }
                  : undefined
              }
            >
              <Megaphone className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="bg-amber-400 text-zinc-950 text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0"
                    style={
                      activeThemeDef
                        ? { backgroundColor: activeThemeDef.ui.accentHex, color: '#09090b' }
                        : undefined
                    }
                  >
                    OWNER
                  </span>
                  <span
                    className="font-game text-sm sm:text-base text-amber-300 truncate"
                    style={activeThemeDef ? { color: activeThemeDef.ui.accentHex } : undefined}
                  >
                    {globalBanner.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {globalBanner.audienceLabel && (
                    <span className="bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
                      {globalBanner.audienceLabel}
                    </span>
                  )}
                  <span className="text-[10px] font-semibold text-amber-200">
                    {globalBanner.byName}
                  </span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-white font-medium mt-0.5 break-words">
                {globalBanner.text}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGlobalBanner(null)}
              className="text-zinc-400 hover:text-white p-1 shrink-0 cursor-pointer"
              title="Fechar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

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

        {/* Roblox-Style Overhead Chat Bubbles */}
        {hud.status === 'PLAYING' &&
          hud.multiplayer.mode === 'multiplayer' &&
          chatBubbles.map((b) => (
            <div
              key={b.id}
              style={{
                transform: `translate(${b.x}px, ${b.y}px) translate(-50%, -100%)`,
                opacity: b.alpha,
              }}
              className="absolute top-0 left-0 flex flex-col items-center pointer-events-none"
            >
              <div
                style={{
                  borderColor: b.isOwner ? '#fbbf24' : b.isAdmin ? '#fb7185' : b.colorCss,
                }}
                className="bg-white text-zinc-950 rounded-2xl px-2.5 py-1 shadow-xl border-2 text-[11px] sm:text-xs font-semibold leading-snug max-w-[190px] sm:max-w-[235px] break-words text-center"
              >
                {b.isOwner ? (
                  <span className="bg-amber-400 text-zinc-950 text-[9px] font-bold px-1 py-0.2 rounded mr-1">
                    OWNER
                  </span>
                ) : b.isAdmin ? (
                  <span className="bg-rose-600 text-white text-[9px] font-bold px-1 py-0.2 rounded mr-1">
                    ADMIN
                  </span>
                ) : null}
                <span>{b.text}</span>
              </div>
              <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[7px] border-l-transparent border-r-transparent border-t-white -mt-[1px] drop-shadow" />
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
          potatoMode={graphicsSettings.potatoMode}
          graphicsSettings={graphicsSettings}
          soloPaused={soloMenuPaused}
          weaponWheelOpen={weaponWheelOpen}
          onMobileMenuOpenChange={setMobileMenuOpen}
          onToggleWeaponWheel={() => {
            if (!hud.weaponsUnlocked) return;
            setWeaponWheelOpen((prev) => {
              const next = !prev;
              if (next) {
                engineRef.current?.clearInputHeldState();
              }
              return next;
            });
          }}
          onCloseWeaponWheel={() => setWeaponWheelOpen(false)}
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
          onSelectCameraMode={(mode) => engineRef.current?.setCameraMode(mode)}
          onResetCamera={() => engineRef.current?.resetCamera()}
          onToggleAds={() => engineRef.current?.toggleTouchAds()}
          onCycleWeapon={() => engineRef.current?.cycleWeapon()}
          onSelectWeapon={(idx) => engineRef.current?.selectWeapon(idx)}
          onSelectKratosWeapon={(id) => engineRef.current?.selectKratosWeapon(id)}
          onKratosSpecial={() => engineRef.current?.triggerKratosSpecial()}
          onKratosLightAttack={() => engineRef.current?.triggerKratosLightAttack()}
          onKratosHeavyAttack={() => engineRef.current?.triggerKratosHeavyAttack()}
          onUseKratosRunic={(slot) => engineRef.current?.useKratosRunic(slot)}
          onJump={() => engineRef.current?.triggerJump()}
          onOpenInventory={() => setShowInventory(true)}
          onOpenSkins={() => setShowSkins(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenAdmin={() => setShowAdmin(true)}
          onOpenOwner={() => setShowOwner(true)}
          onOpenAdminAbuse={
            ownerUnlocked || hud.ownerUnlocked ? () => setShowAdminAbuse(true) : undefined
          }
          onLeaveRoom={() => engineRef.current?.leaveToMenu()}
          onUseSkill={(slot) => engineRef.current?.useSkill(slot)}
          onAdvancePhase={() => engineRef.current?.advanceToUnlockedPhase()}
          onDismissPhasePrompt={() => engineRef.current?.dismissPhasePrompt()}
          onOpenPhasePrompt={() => engineRef.current?.openPhasePrompt()}
          onDashOrFire={() => engineRef.current?.triggerDash()}
          onDetonateSticky={() => engineRef.current?.detonateStickyBombs()}
          onToggleCursorRelease={() => engineRef.current?.toggleCursorRelease()}
          onSendChat={(text) => engineRef.current?.sendChatMessage(text)}
          onClearNetError={() => engineRef.current?.clearNetError()}
          onTouchMove={(dx, dy, active, firing, aimDx, aimDy, aimActive) =>
            engineRef.current?.setTouchInput(dx, dy, active, firing, aimDx, aimDy, aimActive)
          }
        />
      )}

      {/* Phase Transition Banner */}
      {banner && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center z-30 px-4">
          <div
            className="theme-surface backdrop-blur-md border-2 border-amber-400 rounded-3xl px-6 py-5 text-center shadow-2xl max-w-xl"
            style={activeThemeDef ? { borderColor: activeThemeDef.ui.accentHex } : undefined}
          >
            <h2
              className="font-game text-2xl sm:text-4xl text-amber-300 tracking-wide"
              style={activeThemeDef ? { color: activeThemeDef.ui.accentHex } : undefined}
            >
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
        <div className="fixed inset-0 h-[100dvh] flex flex-col justify-between items-center p-2 sm:p-3.5 [@media(max-height:520px)]:p-1.5 [@media(max-height:520px)]:gap-1 z-30 pointer-events-none overflow-y-auto">
          <div className="w-full flex justify-between items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
            <div className="min-w-0">
              {hud.globalTheme && (
                <div
                  style={{ borderColor: hud.globalTheme.accent }}
                  className="theme-surface backdrop-blur-md border rounded-xl px-2.5 py-1 [@media(min-width:640px)_and_(min-height:521px)]:px-3 [@media(min-width:640px)_and_(min-height:521px)]:py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-0.5 text-xs [@media(max-height:520px)]:text-[11px] flex items-center gap-1.5 shadow-lg max-w-[230px] sm:max-w-xs"
                >
                  <Sparkles
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: hud.globalTheme.accent }}
                  />
                  <span
                    className="text-zinc-950 text-[9px] font-bold px-1.5 py-0.2 rounded shrink-0"
                    style={{ backgroundColor: hud.globalTheme.accent }}
                  >
                    {hud.globalTheme.badge}
                  </span>
                  <span className="font-game text-white truncate">
                    {hud.globalTheme.name}
                  </span>
                </div>
              )}
            </div>
            <div className="flex justify-end flex-wrap gap-1.5 sm:gap-2 shrink-0">
              <PWAInstallButton accentHex={activeThemeDef?.ui.accentHex} />
              {authUser && (
                <button
                  onClick={handleLogout}
                  className="theme-surface hover:bg-red-950/80 border border-red-500/60 rounded-xl px-2.5 py-1 [@media(min-width:640px)_and_(min-height:521px)]:px-3 [@media(min-width:640px)_and_(min-height:521px)]:py-1.5 text-red-300 font-game text-xs [@media(min-width:640px)_and_(min-height:521px)]:text-sm flex items-center gap-1 shadow-lg transition active:scale-95 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Deslogar</span>
                </button>
              )}
              <button
                onClick={() => setShowSettings(true)}
                className={`theme-surface hover:brightness-110 border rounded-xl px-2.5 py-1 [@media(min-width:640px)_and_(min-height:521px)]:px-3 [@media(min-width:640px)_and_(min-height:521px)]:py-1.5 font-game text-xs [@media(min-width:640px)_and_(min-height:521px)]:text-sm flex items-center gap-1 shadow-lg transition active:scale-95 cursor-pointer ${
                  graphicsSettings.potatoMode
                    ? 'border-emerald-400 text-emerald-300'
                    : 'text-zinc-100'
                }`}
                style={
                  !graphicsSettings.potatoMode
                    ? activeThemeDef
                      ? { borderColor: activeThemeDef.ui.borderHex }
                      : { borderColor: 'rgba(255, 255, 255, 0.28)' }
                    : undefined
                }
                title="Configurações & Modo Batata (Celular Fraco)"
              >
                <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>{graphicsSettings.potatoMode ? 'Batata ON' : 'Config'}</span>
              </button>
              <button
                onClick={() => setShowChangelog(true)}
                className="theme-surface hover:brightness-110 border rounded-xl px-2.5 py-1 [@media(min-width:640px)_and_(min-height:521px)]:px-3 [@media(min-width:640px)_and_(min-height:521px)]:py-1.5 font-game text-xs [@media(min-width:640px)_and_(min-height:521px)]:text-sm flex items-center gap-1 shadow-lg transition active:scale-95 cursor-pointer text-zinc-100"
                style={
                  activeThemeDef
                    ? { borderColor: activeThemeDef.ui.borderHex }
                    : { borderColor: 'rgba(255, 255, 255, 0.28)' }
                }
              >
                <History className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Changelog</span>
              </button>
              <button
                onClick={() => setShowSkins(true)}
                className="theme-surface hover:brightness-110 border rounded-xl px-2.5 py-1 [@media(min-width:640px)_and_(min-height:521px)]:px-3 [@media(min-width:640px)_and_(min-height:521px)]:py-1.5 font-game text-xs [@media(min-width:640px)_and_(min-height:521px)]:text-sm flex items-center gap-1 shadow-lg transition active:scale-95 cursor-pointer text-emerald-300"
                style={
                  activeThemeDef
                    ? { borderColor: activeThemeDef.ui.secondaryHex, color: activeThemeDef.ui.secondaryHex }
                    : { borderColor: 'rgba(52, 211, 153, 0.75)' }
                }
              >
                <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Skins</span>
              </button>
              <button
                onClick={() => setShowRanking(true)}
                className="theme-surface hover:brightness-110 border rounded-xl px-2.5 py-1 [@media(min-width:640px)_and_(min-height:521px)]:px-3 [@media(min-width:640px)_and_(min-height:521px)]:py-1.5 font-game text-xs [@media(min-width:640px)_and_(min-height:521px)]:text-sm flex items-center gap-1 shadow-lg transition active:scale-95 cursor-pointer text-amber-300"
                style={
                  activeThemeDef
                    ? { borderColor: activeThemeDef.ui.accentHex, color: activeThemeDef.ui.accentHex }
                    : { borderColor: 'rgba(251, 191, 36, 0.75)' }
                }
              >
                <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Ranking</span>
              </button>
            </div>
          </div>

          <div className="w-full max-w-md sm:max-w-lg [@media(max-height:520px)]:max-w-2xl lg:max-w-5xl flex flex-col lg:flex-row lg:items-stretch justify-center gap-3.5 [@media(max-height:520px)]:gap-2 my-auto pointer-events-auto">
            <div className="w-full lg:w-[468px] shrink-0 theme-surface backdrop-blur-xl border rounded-2xl p-3.5 [@media(min-width:640px)_and_(min-height:521px)]:p-5 [@media(max-height:520px)]:p-2.5 text-center flex flex-col justify-center">
            {/* Bespoke SVG Title Lockup */}
            <div className="[@media(max-height:520px)]:flex [@media(max-height:520px)]:items-center [@media(max-height:520px)]:justify-between [@media(max-height:520px)]:gap-3 [@media(max-height:520px)]:mb-1.5">
              <svg
                viewBox="0 0 360 72"
                className="w-full max-w-[180px] [@media(min-width:640px)_and_(min-height:521px)]:max-w-[225px] [@media(max-height:520px)]:max-w-[140px] mx-auto [@media(max-height:520px)]:mx-0 mb-1 [@media(max-height:520px)]:mb-0 shrink-0"
                aria-label="Papa-Pau 3D"
              >
                <defs>
                  <linearGradient id="papaTitleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={activeThemeDef?.ui.titleTopHex ?? '#fef08a'} />
                    <stop offset="100%" stopColor={activeThemeDef?.ui.titleBotHex ?? '#d97706'} />
                  </linearGradient>
                </defs>
                <text
                  x="180"
                  y="52"
                  textAnchor="middle"
                  fill="url(#papaTitleGrad)"
                  stroke="#09090b"
                  strokeWidth="4"
                  paintOrder="stroke"
                  style={{ fontFamily: 'Fredoka, sans-serif', fontWeight: 700, fontSize: '46px' }}
                >
                  PAPA-PAU 3D
                </text>
              </svg>
              <p
                className="w-full text-zinc-300 font-medium text-[11px] sm:text-xs mb-2.5 [@media(max-height:520px)]:mb-0 [@media(max-height:520px)]:text-right leading-snug"
                style={activeThemeDef ? { color: activeThemeDef.ui.secondaryHex } : undefined}
              >
                {activeThemeDef?.ui.tagline ?? `Solo 20 Fases · Arena Aberta · ${REGULAR_WEAPON_MAX_INDEX + 1} Armas & ${SKIN_CATALOG.length} Skins`}
              </p>
            </div>

            {!authChecked ? (
              <div className="theme-card border rounded-xl p-5 text-sm text-zinc-300">
                Verificando sessão salva...
              </div>
            ) : !authUser ? (
              pendingGoogleAuth ? (
                <form
                  onSubmit={handleGoogleCompleteSubmit}
                  className="theme-card border rounded-2xl p-3 [@media(min-width:640px)_and_(min-height:521px)]:p-4 [@media(max-height:520px)]:p-2.5 text-left space-y-2.5 [@media(max-height:520px)]:space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 bg-zinc-950/90 border border-white/15 rounded-xl px-2.5 py-2 [@media(max-height:520px)]:py-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      {pendingGoogleAuth.provider === 'github' ? (
                        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-white" aria-hidden="true">
                          <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                        </svg>
                      ) : pendingGoogleAuth.provider === 'facebook' ? (
                        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-[#1877F2]" aria-hidden="true">
                          <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0Z" />
                        </svg>
                      ) : pendingGoogleAuth.provider === 'discord' ? (
                        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-[#5865F2]" aria-hidden="true">
                          <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                          <path
                            fill="#4285F4"
                            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                          />
                        </svg>
                      )}
                      <div className="min-w-0">
                        <div className="text-[10px] text-emerald-300 font-semibold uppercase tracking-wide">
                          {OAUTH_LABELS[pendingGoogleAuth.provider]} conectado
                        </div>
                        <div className="text-xs text-white font-semibold truncate">
                          {pendingGoogleAuth.email || pendingGoogleAuth.displayName || 'Conta vinculada'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelGoogleSetup}
                      className="text-[11px] font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 border border-white/10 rounded-lg px-2 py-1 shrink-0 cursor-pointer"
                    >
                      Trocar
                    </button>
                  </div>

                  <div>
                    <div className="font-game text-sm text-amber-300">
                      Escolha seu Nick e Senha
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-snug mt-0.5">
                      Defina seu nick na arena e uma senha para também poder entrar com nick e senha se quiser.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 [@media(max-height:520px)]:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-400 mb-0.5">
                        Nick da Conta
                      </label>
                      <input
                        type="text"
                        maxLength={18}
                        value={authNick}
                        onChange={(e) => setAuthNick(e.target.value)}
                        placeholder="Ex: CayoRei"
                        autoComplete="username"
                        className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-1.5 [@media(min-width:640px)_and_(min-height:521px)]:py-2 text-sm text-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-400 mb-0.5">
                        Senha
                      </label>
                      <input
                        type="password"
                        maxLength={64}
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="Mínimo 4 caracteres"
                        autoComplete="new-password"
                        className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-1.5 [@media(min-width:640px)_and_(min-height:521px)]:py-2 text-sm text-white outline-none"
                      />
                    </div>
                  </div>

                  {authError && (
                    <div className="text-xs text-red-400 font-semibold text-center">{authError}</div>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy || !hasRemoteServerConfigured()}
                    className="btn-arcade w-full py-2.5 [@media(min-width:640px)_and_(min-height:521px)]:py-3 [@media(max-height:520px)]:py-2 rounded-xl font-game text-sm [@media(min-width:640px)_and_(min-height:521px)]:text-base font-bold tracking-wide cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{authBusy ? 'Salvando...' : 'Concluir Cadastro e Entrar'}</span>
                  </button>
                </form>
              ) : (
                <div className="theme-card border rounded-2xl p-3 [@media(min-width:640px)_and_(min-height:521px)]:p-4 [@media(max-height:520px)]:p-2.5 text-left space-y-2.5 [@media(max-height:520px)]:space-y-2">
                  {googleHandoffSession ? (
                    <div className="bg-zinc-950/90 border border-amber-400/45 rounded-xl p-3 space-y-2.5 text-center">
                      <div className="flex items-center justify-center gap-2 text-amber-300 font-game text-sm">
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Aguardando login no navegador...</span>
                      </div>
                      <p className="text-[11px] text-zinc-300 leading-snug">
                        Conclua o login com {OAUTH_LABELS[googleHandoffSession.provider]} na aba do
                        navegador que abriu e volte para esta tela — a conta entra automaticamente.
                      </p>
                      <div className="flex items-center justify-center gap-2">
                        <a
                          href={googleHandoffSession.launchUrl}
                          onClick={(e) => {
                            if (googleHandoffSession.isDesktop) {
                              e.preventDefault();
                              openExternalHandoffBrowser(googleHandoffSession.launchUrl, true);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 bg-white hover:bg-zinc-100 text-zinc-900 font-semibold text-xs py-1.5 px-3 rounded-lg shadow transition cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Abrir navegador</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setGoogleHandoffSession(null)}
                          className="bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-zinc-300 text-xs font-semibold py-1.5 px-3 rounded-lg cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => handleOAuthSignIn('google')}
                        disabled={
                          activeOAuthProvider !== null || authBusy || !hasRemoteServerConfigured()
                        }
                        aria-label="Entrar com Google"
                        title="Entrar com Google"
                        className="w-full h-10 [@media(max-height:520px)]:h-9 bg-white hover:bg-zinc-100 text-zinc-900 rounded-xl shadow transition active:scale-[0.97] cursor-pointer disabled:opacity-60 flex items-center justify-center"
                      >
                        {activeOAuthProvider === 'google' ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                            <path
                              fill="#4285F4"
                              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                            />
                            <path
                              fill="#34A853"
                              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                            />
                            <path
                              fill="#EA4335"
                              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                            />
                          </svg>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOAuthSignIn('github')}
                        disabled={
                          activeOAuthProvider !== null || authBusy || !hasRemoteServerConfigured()
                        }
                        aria-label="Entrar com GitHub"
                        title="Entrar com GitHub"
                        className="w-full h-10 [@media(max-height:520px)]:h-9 bg-zinc-800 hover:bg-zinc-700 border border-white/15 text-white rounded-xl shadow transition active:scale-[0.97] cursor-pointer disabled:opacity-60 flex items-center justify-center"
                      >
                        {activeOAuthProvider === 'github' ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-current" aria-hidden="true">
                            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                          </svg>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOAuthSignIn('facebook')}
                        disabled={
                          activeOAuthProvider !== null || authBusy || !hasRemoteServerConfigured()
                        }
                        aria-label="Entrar com Facebook"
                        title="Entrar com Facebook"
                        className="w-full h-10 [@media(max-height:520px)]:h-9 bg-[#1877F2] hover:bg-[#166fe5] text-white rounded-xl shadow transition active:scale-[0.97] cursor-pointer disabled:opacity-60 flex items-center justify-center"
                      >
                        {activeOAuthProvider === 'facebook' ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-current" aria-hidden="true">
                            <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0Z" />
                          </svg>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOAuthSignIn('discord')}
                        disabled={
                          activeOAuthProvider !== null || authBusy || !hasRemoteServerConfigured()
                        }
                        aria-label="Entrar com Discord"
                        title="Entrar com Discord"
                        className="w-full h-10 [@media(max-height:520px)]:h-9 bg-[#5865F2] hover:bg-[#4752C4] text-white rounded-xl shadow transition active:scale-[0.97] cursor-pointer disabled:opacity-60 flex items-center justify-center"
                      >
                        {activeOAuthProvider === 'discord' ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-current" aria-hidden="true">
                            <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                    <div className="flex-1 h-px bg-white/10" />
                    <span>ou entre com nick e senha</span>
                    <div className="flex-1 h-px bg-white/10" />
                  </div>

                  <form onSubmit={handleAuthSubmit} className="space-y-2.5 [@media(max-height:520px)]:space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('login');
                          setAuthError(null);
                        }}
                        className={`py-1.5 [@media(min-width:640px)_and_(min-height:521px)]:py-2 rounded-xl font-game text-xs [@media(min-width:640px)_and_(min-height:521px)]:text-sm transition cursor-pointer ${
                          authMode === 'login'
                            ? 'bg-amber-400 text-zinc-950 font-bold'
                            : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700'
                        }`}
                        style={
                          authMode === 'login' && activeThemeDef
                            ? { backgroundColor: activeThemeDef.ui.accentHex, color: '#09090b' }
                            : undefined
                        }
                      >
                        Entrar na Conta
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('register');
                          setAuthError(null);
                        }}
                        className={`py-1.5 [@media(min-width:640px)_and_(min-height:521px)]:py-2 rounded-xl font-game text-xs [@media(min-width:640px)_and_(min-height:521px)]:text-sm transition cursor-pointer ${
                          authMode === 'register'
                            ? 'bg-emerald-500 text-zinc-950 font-bold'
                            : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                        }`}
                      >
                        Criar Conta
                      </button>
                    </div>

                    <div className="grid grid-cols-1 [@media(max-height:520px)]:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-400 mb-0.5">
                          Nick da Conta
                        </label>
                        <input
                          type="text"
                          maxLength={18}
                          value={authNick}
                          onChange={(e) => setAuthNick(e.target.value)}
                          placeholder="Ex: CayoRei"
                          autoComplete="username"
                          className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-1.5 [@media(min-width:640px)_and_(min-height:521px)]:py-2 text-sm text-white outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-400 mb-0.5">
                          Senha
                        </label>
                        <input
                          type="password"
                          maxLength={64}
                          value={authPassword}
                          onChange={(e) => setAuthPassword(e.target.value)}
                          placeholder="Mínimo 4 caracteres"
                          autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                          className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-1.5 [@media(min-width:640px)_and_(min-height:521px)]:py-2 text-sm text-white outline-none"
                        />
                      </div>
                    </div>

                    {authError && (
                      <div className="text-xs text-red-400 font-semibold text-center">{authError}</div>
                    )}

                    <button
                      type="submit"
                      disabled={authBusy || activeOAuthProvider !== null || !hasRemoteServerConfigured()}
                      className="btn-arcade w-full py-2.5 [@media(min-width:640px)_and_(min-height:521px)]:py-3 [@media(max-height:520px)]:py-2 rounded-xl font-game text-sm [@media(min-width:640px)_and_(min-height:521px)]:text-base font-bold tracking-wide cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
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

                    <p className="text-[10px] [@media(min-width:640px)_and_(min-height:521px)]:text-[11px] text-zinc-400 text-center leading-tight">
                      Sessão salva neste dispositivo. Admins liberam o painel automaticamente.
                    </p>
                  </form>
                </div>
              )
            ) : (
              <div className="space-y-1.5">
                {/* Compact Logged Account + Skin + Room Controls (Zero-Scroll Layout) */}
                <div className="theme-card border rounded-2xl p-2 sm:p-2.5 text-left grid grid-cols-1 [@media(max-height:520px)]:grid-cols-2 gap-1.5">
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      <div
                        className="flex items-center justify-between gap-1 theme-surface border rounded-xl px-2 py-1 min-w-0"
                        title={
                          authUser.googleEmail
                            ? `Conta vinculada ao Google (${authUser.googleEmail})`
                            : undefined
                        }
                      >
                        <div className="flex items-center gap-1 min-w-0">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="text-xs font-bold text-white truncate">
                            {authUser.nick}
                          </span>
                          {authUser.hasGoogle && (
                            <span
                              className="text-[9px] font-bold px-1 py-0.2 rounded bg-white/10 text-sky-300 border border-sky-400/35 shrink-0"
                              title={authUser.googleEmail || 'Conta Google vinculada'}
                            >
                              G
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {authUser.isOwner && (
                            <>
                              <button
                                type="button"
                                onClick={() => setShowOwner(true)}
                                className="bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/80 text-amber-200 text-[10px] font-game px-1.5 py-0.5 rounded-md flex items-center gap-0.5 cursor-pointer"
                                title="Abrir Painel Owner (Donos)"
                              >
                                <Crown className="w-2.5 h-2.5 text-amber-300" />
                                <span>OWN</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowAdminAbuse(true)}
                                className="bg-orange-500/20 hover:bg-orange-500/35 border border-orange-400/80 text-orange-200 text-[10px] font-game px-1.5 py-0.5 rounded-md flex items-center gap-0.5 cursor-pointer"
                                title="Abrir Admin Abuse (Temas Globais, Eventos & Anúncio Global)"
                              >
                                <Flame className="w-2.5 h-2.5 text-orange-300" />
                              </button>
                            </>
                          )}
                          {authUser.isAdmin && (
                            <button
                              type="button"
                              onClick={() => setShowAdmin(true)}
                              className="bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/70 text-rose-200 text-[10px] font-game px-1.5 py-0.5 rounded-md flex items-center gap-0.5 cursor-pointer"
                              title="Abrir Painel Admin"
                            >
                              <Crown className="w-2.5 h-2.5 text-rose-400" />
                              <span>ADM</span>
                            </button>
                          )}
                          {!authUser.isOwner && !authUser.isAdmin && (
                            <button
                              type="button"
                              onClick={() => setShowOwner(true)}
                              className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-amber-300 text-[9px] font-game px-1.5 py-0.5 rounded-md flex items-center gap-0.5 cursor-pointer"
                              title="Ativar Owner / Dono"
                            >
                              <Crown className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowSkins(true)}
                        className="bg-zinc-950 hover:bg-zinc-900 border border-emerald-400/50 rounded-xl px-2 py-1 flex items-center justify-between gap-1 text-xs transition cursor-pointer min-w-0"
                        title={`Escolher entre ${SKIN_CATALOG.length} Skins 3D`}
                      >
                        <Palette className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span className="font-bold text-amber-300 truncate text-[11px]">
                          {selectedSkin === CUSTOM_SKIN_ID
                            ? 'Skin Personalizada'
                            : (ALL_SKINS_WITH_OWNER.find((s) => s.id === selectedSkin)?.name ?? 'Papa-Pau')}
                        </span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() => setRoomVisibility('public')}
                        className={`py-1 px-1.5 rounded-xl border text-[10px] sm:text-[11px] font-game flex items-center justify-center gap-1 cursor-pointer transition ${
                          roomVisibility === 'public'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-zinc-950 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <Globe className="w-3 h-3 shrink-0" />
                        <span>Pública</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRoomVisibility('private')}
                        className={`py-1 px-1.5 rounded-xl border text-[10px] sm:text-[11px] font-game flex items-center justify-center gap-1 cursor-pointer transition ${
                          roomVisibility === 'private'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-zinc-950 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>Privada</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRoomTier((t) => (t === 'normal' ? 'especial' : 'normal'))
                        }
                        title="Marcar sala como Sala Especial (recebe avisos especiais dos Donos)"
                        className={`py-1 px-1.5 rounded-xl border text-[10px] sm:text-[11px] font-game flex items-center justify-center gap-1 cursor-pointer transition ${
                          roomTier !== 'normal'
                            ? 'bg-amber-400/25 border-amber-400 text-amber-200'
                            : 'bg-zinc-950 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <Crown className="w-3 h-3 shrink-0" />
                        <span>Especial</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 flex flex-col justify-between">
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        maxLength={16}
                        value={roomCode}
                        onChange={(e) =>
                          setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                        }
                        placeholder="Código: ARENA1"
                        aria-label="Código da Sala"
                        className="w-full bg-zinc-950 border border-zinc-700 focus:border-emerald-400 rounded-xl px-2 py-1 text-xs font-num text-emerald-300 outline-none uppercase"
                      />
                      {roomVisibility === 'public' ? (
                        <input
                          type="text"
                          maxLength={28}
                          value={roomTitle}
                          onChange={(e) => setRoomTitle(e.target.value)}
                          placeholder="Nome da sala"
                          title="Nome da sala pública (opcional)"
                          aria-label="Nome da sala pública"
                          className="w-full bg-zinc-950 border border-zinc-700 focus:border-emerald-400 rounded-xl px-2 py-1 text-xs text-white outline-none"
                        />
                      ) : (
                        <div className="bg-zinc-950/70 border border-amber-500/30 rounded-xl px-2 py-1 text-[10px] text-amber-200/90 flex items-center truncate">
                          Oculta · por código
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setShowPublicRooms(true);
                          void fetchRooms();
                        }}
                        className="flex-1 bg-zinc-950 hover:bg-emerald-950/60 border border-emerald-500/50 rounded-xl px-2 py-1 text-[11px] font-game text-emerald-300 flex items-center justify-between gap-1 cursor-pointer transition min-w-0"
                      >
                        <span className="flex items-center gap-1 truncate">
                          <Globe className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span className="truncate">Salas ({activeRooms.length})</span>
                        </span>
                        <span className="text-[10px] font-sans text-zinc-400 shrink-0">Ver</span>
                      </button>
                      <button
                        type="button"
                        onClick={fetchRooms}
                        className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 rounded-xl p-1 text-zinc-300 cursor-pointer shrink-0"
                        title="Atualizar Salas Públicas"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {activeRooms.length > 0 && (
                  <div className="flex items-center justify-center gap-1 overflow-hidden">
                    {activeRooms.slice(0, 3).map((rm) => (
                      <button
                        key={rm.code}
                        type="button"
                        onClick={() => handleStartMultiplayer(rm.code, 'public', rm.roomTier)}
                        className="bg-zinc-900 hover:bg-emerald-950/60 border border-emerald-500/45 rounded-lg px-2 py-0.5 text-[10px] font-num text-emerald-300 cursor-pointer transition truncate"
                      >
                        {rm.roomTier && rm.roomTier !== 'normal' ? '★ ' : ''}
                        {rm.code} ({rm.players}/{rm.maxPlayers})
                      </button>
                    ))}
                  </div>
                )}

                {(hud.multiplayer.error || hud.multiplayer.connecting) && (
                  <div className="text-center">
                    {hud.multiplayer.error && (
                      <div className="text-[11px] text-red-400 font-semibold">
                        {hud.multiplayer.error}
                      </div>
                    )}
                    {hud.multiplayer.connecting && (
                      <div className="text-[11px] text-emerald-300 font-semibold">
                        Conectando à sala {roomCode}...
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handleStart}
                    className="btn-arcade w-full py-2 sm:py-2.5 [@media(max-height:520px)]:py-1.5 rounded-xl sm:rounded-2xl font-game text-sm sm:text-base font-bold tracking-wide cursor-pointer"
                  >
                    Jogar Solo
                  </button>
                  <button
                    onClick={() => handleStartMultiplayer()}
                    disabled={hud.multiplayer.connecting}
                    className={`w-full py-2 sm:py-2.5 [@media(max-height:520px)]:py-1.5 rounded-xl sm:rounded-2xl font-game text-sm sm:text-base font-bold tracking-wide cursor-pointer shadow-lg transition active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                      activeThemeDef
                        ? 'theme-btn-secondary border-2 hover:brightness-110'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Multiplayer</span>
                  </button>
                </div>
              </div>
            )}
            </div>

            <div className="hidden lg:flex [@media(max-height:560px)]:hidden flex-1 min-w-0 max-h-[430px]">
              <ChangelogTableCard
                activeThemeDef={activeThemeDef}
                compact
                onExpand={() => setShowChangelog(true)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {hud.status === 'GAMEOVER' && (
        <div className="fixed inset-0 bg-zinc-950/78 backdrop-blur-md flex items-center justify-center p-4 z-30">
          <div className="max-w-md w-full theme-surface border border-red-500/45 rounded-2xl p-6 sm:p-7 text-center shadow-2xl">
            <h2 className="font-game text-3xl sm:text-4xl text-red-400 mb-1">
              Papa-Pau Parado!
            </h2>
            <p className="text-zinc-300 text-sm mb-6">
              As forças humanas conseguiram conter o seu avanço.
            </p>

            <div className="grid grid-cols-3 gap-2.5 mb-6">
              <div className="theme-card border rounded-xl p-3">
                <div className="text-[11px] text-zinc-400 font-semibold">Tamanho Máx.</div>
                <div
                  className="font-num text-xl font-bold text-amber-400 mt-1"
                  style={activeThemeDef ? { color: activeThemeDef.ui.accentHex } : undefined}
                >
                  {hud.meters >= 1000 ? `${Math.round(hud.meters)}m` : `${hud.meters.toFixed(1)}m`}
                </div>
              </div>
              <div className="theme-card border rounded-xl p-3">
                <div className="text-[11px] text-zinc-400 font-semibold">Devorados</div>
                <div
                  className="font-num text-xl font-bold text-emerald-400 mt-1"
                  style={activeThemeDef ? { color: activeThemeDef.ui.secondaryHex } : undefined}
                >
                  {hud.eaten}
                </div>
              </div>
              <div className="theme-card border rounded-xl p-3">
                <div className="text-[11px] text-zinc-400 font-semibold">Eliminados</div>
                <div className="font-num text-xl font-bold text-red-400 mt-1">
                  {hud.kills}
                </div>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                onClick={handleStart}
                className="btn-arcade flex-1 py-3 rounded-xl font-game text-lg font-bold cursor-pointer whitespace-nowrap"
              >
                Jogar de Novo
              </button>
              <button
                onClick={() => setShowRanking(true)}
                className="theme-btn-secondary border hover:brightness-110 px-4 rounded-xl font-game text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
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
          onSelectKratosWeapon={(id) => engineRef.current?.selectKratosWeapon(id)}
          onUpgradeKratosWeapon={(id) => engineRef.current?.upgradeKratosWeapon(id) ?? false}
          onEquipKratosRunic={(wId, category, runicId) =>
            engineRef.current?.equipKratosRunic(wId, category, runicId) ?? false
          }
        />
      )}

      {showAdmin && (
        <AdminModal
          unlocked={adminUnlocked}
          hud={hud}
          playerNick={authUser?.nick ?? 'Papa-Pau'}
          onClaimAdmin={handleClaimAdmin}
          onClose={() => setShowAdmin(false)}
          onRunSoloAction={(actionId) => engineRef.current?.runSoloPanelAction('admin', actionId)}
          onRunMpAction={(actionId, targetId) =>
            engineRef.current?.runMpPanelAction('admin', actionId, targetId)
          }
          onSetSize={(m) => engineRef.current?.setAdminSize(m)}
          onClearNetError={() => engineRef.current?.clearNetError()}
        />
      )}

      {showOwner && (
        <OwnerModal
          unlocked={ownerUnlocked}
          isSuperOwner={Boolean(authUser?.isSuperOwner)}
          hud={hud}
          playerNick={authUser?.nick ?? 'Papa-Pau'}
          serverBase={serverBase}
          onClaimOwner={handleClaimOwner}
          onListsChanged={async () => {
            await refreshAuth();
            await fetchRanking();
          }}
          onClose={() => setShowOwner(false)}
          onRunSoloAction={(actionId) => engineRef.current?.runSoloPanelAction('owner', actionId)}
          onRunMpAction={(actionId, targetId) =>
            engineRef.current?.runMpPanelAction('owner', actionId, targetId)
          }
          onSetSize={(m) => engineRef.current?.setAdminSize(m)}
          onJumpPhase={(phase) => engineRef.current?.jumpToPhase(phase)}
          onRoomAnnounce={(text) =>
            engineRef.current?.adminTriggerAction({ action: 'announce', text })
          }
          onClearNetError={() => engineRef.current?.clearNetError()}
        />
      )}

      {showAdminAbuse && (ownerUnlocked || hud.ownerUnlocked) && (
        <AdminAbuseModal
          unlocked={ownerUnlocked}
          hud={hud}
          playerNick={authUser?.nick ?? 'Papa-Pau'}
          serverBase={serverBase}
          onClose={() => setShowAdminAbuse(false)}
          onTriggerEvent={(eventId) => engineRef.current?.triggerAdminAbuseEvent(eventId)}
          onSetGlobalTheme={handleSetGlobalTheme}
          onClearNetError={() => engineRef.current?.clearNetError()}
        />
      )}

      {showSkins && (
        <SkinsModal
          currentSkinId={selectedSkin}
          customSkinConfig={customSkinConfig}
          ownerUnlocked={ownerUnlocked || hud.ownerUnlocked}
          onSelectSkin={handleSelectSkin}
          onChangeCustomSkin={handleChangeCustomSkin}
          onClose={() => setShowSkins(false)}
        />
      )}

      {showRanking && (
        <RankingModal
          entries={ranking}
          currentNick={authUser?.nick ?? null}
          isAdmin={Boolean(authUser?.isAdmin || authUser?.isOwner)}
          loading={rankingLoading}
          onRefresh={fetchRanking}
          onClose={() => setShowRanking(false)}
        />
      )}

      {showPublicRooms && (
        <PublicRoomsModal
          rooms={activeRooms}
          loading={roomsLoading}
          onRefresh={fetchRooms}
          onJoinRoom={(code) => {
            const rm = activeRooms.find((r) => r.code === code);
            handleStartMultiplayer(code, 'public', rm?.roomTier);
          }}
          onCreatePublicRoom={() => {
            setShowPublicRooms(false);
            setRoomVisibility('public');
            const randomCode = `SALA${Math.floor(100 + Math.random() * 900)}`;
            handleStartMultiplayer(randomCode, 'public', roomTier);
          }}
          onClose={() => setShowPublicRooms(false)}
        />
      )}
      {showChangelog && (
        <ChangelogModal
          activeThemeDef={activeThemeDef}
          onClose={() => setShowChangelog(false)}
        />
      )}
      {showSettings && (
        <SettingsModal
          settings={graphicsSettings}
          cameraMode={hud.cameraMode}
          muted={muted}
          musicOn={musicOn}
          authUser={authUser}
          initialTab={settingsOpenOnAccountTab && authUser ? 'account' : 'graphics'}
          linkingProvider={linkingProvider}
          accountLinkFeedback={accountLinkFeedback}
          linkHandoffSession={
            googleHandoffSession?.mode === 'link' ? googleHandoffSession : null
          }
          onOpenLinkHandoff={(url, isDesktop) => openExternalHandoffBrowser(url, isDesktop)}
          onCancelLinkHandoff={() => {
            setGoogleHandoffSession(null);
            setLinkingProvider(null);
          }}
          onLinkProvider={(provider) => void handleLinkProviderFromSettings(provider)}
          onUnlinkProvider={(provider) => void handleUnlinkProviderFromSettings(provider)}
          onUpdateSettings={handleUpdateGraphicsSettings}
          onSelectCameraMode={(mode) => engineRef.current?.setCameraMode(mode)}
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
          onClose={() => {
            setShowSettings(false);
            setSettingsOpenOnAccountTab(false);
            setAccountLinkFeedback(null);
          }}
        />
      )}
    </div>
  );
}

