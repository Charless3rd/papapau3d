import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Backpack,
  Bomb,
  Bot,
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Crosshair,
  Crown,
  Flame,
  Globe,
  HeartPulse,
  Lock,
  LogOut,
  Magnet,
  Menu,
  MessageSquare,
  Moon,
  Music,
  Orbit,
  Palette,
  Radio,
  RefreshCw,
  Rocket,
  RotateCcw,
  Send,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Sword,
  Swords,
  Users,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  CAMERA_MODE_META,
  CAMERA_MODE_ORDER,
  CameraMode,
  getGlobalThemeDef,
  getKratosRunicDef,
  HudSnapshot,
  KRATOS_WEAPONS,
  type KratosRunicSlot,
  type KratosWeaponId,
  PHASE_META,
  REGULAR_WEAPON_MAX_INDEX,
  SkillSlot,
  WEAPONS,
} from '../game/types';
import {
  DEFAULT_GRAPHICS_SETTINGS,
  DEFAULT_KEYBINDS,
  formatKeyCodeLabel,
  GraphicsSettings,
} from '../game/settings';
import { SKIN_CATALOG } from '../game/skins';
import { WeaponWheel } from './WeaponWheel';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  musicOn: boolean;
  potatoMode?: boolean;
  graphicsSettings?: GraphicsSettings;
  soloPaused?: boolean;
  weaponWheelOpen: boolean;
  onMobileMenuOpenChange?: (open: boolean) => void;
  onToggleWeaponWheel: () => void;
  onCloseWeaponWheel: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleCamera: () => void;
  onSelectCameraMode: (mode: CameraMode) => void;
  onResetCamera: () => void;
  onToggleAds?: () => void;
  onCycleWeapon: () => void;
  onSelectWeapon: (index: number) => void;
  onSelectKratosWeapon: (id: KratosWeaponId) => void;
  onKratosSpecial?: () => void;
  onKratosLightAttack?: () => void;
  onKratosHeavyAttack?: () => void;
  onUseKratosRunic?: (slot: KratosRunicSlot) => void;
  onJump: () => void;
  onOpenInventory: () => void;
  onOpenSkins: () => void;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
  onOpenOwner: () => void;
  onOpenAdminAbuse?: () => void;
  onLeaveRoom?: () => void;
  onUseSkill: (slot: SkillSlot) => void;
  onAdvancePhase: () => void;
  onDismissPhasePrompt: () => void;
  onOpenPhasePrompt: () => void;
  onDashOrFire: () => void;
  onDetonateSticky?: () => void;
  onToggleCursorRelease?: () => void;
  onSendChat: (text: string) => void;
  onClearNetError?: () => void;
  onTouchMove: (
    dx: number,
    dy: number,
    active: boolean,
    firing?: boolean,
    aimDx?: number,
    aimDy?: number,
    aimActive?: boolean,
  ) => void;
}

function formatMeters(m: number): string {
  if (m >= 1000) return `${Math.round(m).toLocaleString('pt-BR')}m`;
  return `${m.toFixed(1)}m`;
}

function useViewportInfo() {
  const [hadRealTouch, setHadRealTouch] = useState(false);

  const getInfo = (realTouch: boolean) => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const h = typeof window !== 'undefined' ? window.innerHeight : 720;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const isLandscape = w > h;
    const isCompact = w < 1024 || h < 580;
    const isShortLandscape = isLandscape && h < 520;
    const hasTouchApi =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) ||
        Boolean(window.matchMedia?.('(any-pointer: coarse)')?.matches) ||
        Boolean(window.matchMedia?.('(hover: none)')?.matches) ||
        Boolean(window.matchMedia?.('(any-hover: none)')?.matches));
    const isTabletUA = /iPad|Android|Tablet|Silk|Kindle|PlayBook/i.test(ua);
    const isTouchDevice = realTouch || hasTouchApi || isTabletUA || w <= 1180;
    const isTablet = isTouchDevice && w >= 768;
    return { w, h, isLandscape, isCompact, isShortLandscape, isTouchDevice, isTablet };
  };

  const [vp, setVp] = useState(() => getInfo(false));

  useEffect(() => {
    const onResize = () => setVp(getInfo(hadRealTouch));
    const onFirstTouch = () => setHadRealTouch(true);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    if (!hadRealTouch) {
      window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    }
    setVp(getInfo(hadRealTouch));
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.removeEventListener('touchstart', onFirstTouch);
    };
  }, [hadRealTouch]);

  return vp;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  musicOn,
  potatoMode = false,
  graphicsSettings = DEFAULT_GRAPHICS_SETTINGS,
  soloPaused = false,
  weaponWheelOpen,
  onMobileMenuOpenChange,
  onToggleWeaponWheel,
  onCloseWeaponWheel,
  onToggleMute,
  onToggleMusic,
  onToggleCamera,
  onSelectCameraMode,
  onResetCamera,
  onToggleAds,
  onCycleWeapon,
  onSelectWeapon,
  onSelectKratosWeapon,
  onKratosSpecial,
  onKratosLightAttack,
  onKratosHeavyAttack,
  onUseKratosRunic,
  onJump,
  onOpenInventory,
  onOpenSkins,
  onOpenSettings,
  onOpenAdmin,
  onOpenOwner,
  onOpenAdminAbuse,
  onLeaveRoom,
  onUseSkill,
  onAdvancePhase,
  onDismissPhasePrompt,
  onOpenPhasePrompt,
  onDashOrFire,
  onDetonateSticky,
  onToggleCursorRelease,
  onSendChat,
  onClearNetError,
  onTouchMove,
}) => {
  const vp = useViewportInfo();

  const joyRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const moveTouchIdRef = useRef<number | null>(null);
  const moveActiveRef = useRef(false);
  const moveVecRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const aimPadRef = useRef<HTMLDivElement | null>(null);
  const aimKnobRef = useRef<HTMLDivElement | null>(null);
  const aimTouchIdRef = useRef<number | null>(null);
  const aimActiveRef = useRef(false);
  const aimVecRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const lastInstantTouchRef = useRef(0);
  const lastInstantMouseRef = useRef(0);

  const instantActionProps = (fn: () => void) => ({
    onTouchStart: (e: React.TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      lastInstantTouchRef.current = performance.now();
      fn();
    },
    onMouseDown: (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      if (performance.now() - lastInstantTouchRef.current < 500) return;
      e.stopPropagation();
      lastInstantMouseRef.current = performance.now();
      fn();
    },
    onClick: (e: React.MouseEvent) => {
      if (
        performance.now() - lastInstantTouchRef.current < 500 ||
        performance.now() - lastInstantMouseRef.current < 350
      ) {
        return;
      }
      if (e.detail === 0) fn();
    },
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cameraMenuOpen, setCameraMenuOpen] = useState(false);
  const [roomCardExpanded, setRoomCardExpanded] = useState(() => !vp.isCompact);
  const [chatOpen, setChatOpen] = useState(() => !vp.isCompact && !vp.isTouchDevice);
  const [unreadChat, setUnreadChat] = useState(0);
  const lastSeenChatCountRef = useRef(hud.multiplayer.chatMessages.length);
  const [chatInput, setChatInput] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    onMobileMenuOpenChange?.(vp.isCompact && mobileMenuOpen);
  }, [vp.isCompact, mobileMenuOpen, onMobileMenuOpenChange]);

  useEffect(() => {
    return () => {
      onMobileMenuOpenChange?.(false);
    };
  }, [onMobileMenuOpenChange]);

  const isMp = hud.multiplayer.mode === 'multiplayer';
  const totalInv = hud.inventory.reduce((sum, item) => sum + item.qty, 0);
  const isArmed = hud.weaponsUnlocked;
  const allowAdminWeapon = hud.ownerUnlocked || Boolean(hud.lentAdminMinigun);
  const maxWeapons = allowAdminWeapon ? WEAPONS.length : REGULAR_WEAPON_MAX_INDEX + 1;
  const camMeta = CAMERA_MODE_META[hud.cameraMode] ?? CAMERA_MODE_META.gta_medium;
  const kratosDef = hud.isKratos ? KRATOS_WEAPONS[hud.kratosWeaponId] : null;
  const activeWeaponColor = kratosDef ? kratosDef.colorCss : (WEAPONS[hud.weaponIndex]?.color ?? '#facc15');
  const phaseMeta = PHASE_META[hud.phase];
  const activeEvent = isMp ? hud.multiplayer.activeEvent ?? null : null;
  const freeAdminActive = isMp && Boolean(hud.multiplayer.freeAdminActive);
  const eventRemainingSec = activeEvent
    ? Math.max(0, Math.ceil((activeEvent.endsAt - nowMs) / 1000))
    : 0;

  useEffect(() => {
    if (!activeEvent) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [activeEvent?.id, activeEvent?.endsAt]);

  // Track unread chat messages when collapsed on mobile
  useEffect(() => {
    const count = hud.multiplayer.chatMessages.length;
    if (chatOpen) {
      lastSeenChatCountRef.current = count;
      setUnreadChat(0);
    } else if (count > lastSeenChatCountRef.current) {
      setUnreadChat((prev) => prev + (count - lastSeenChatCountRef.current));
      lastSeenChatCountRef.current = count;
    } else if (count < lastSeenChatCountRef.current) {
      lastSeenChatCountRef.current = count;
      setUnreadChat(0);
    }
  }, [hud.multiplayer.chatMessages.length, chatOpen]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [hud.multiplayer.chatMessages.length, chatOpen]);

  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    onSendChat(clean);
    setChatInput('');
  };

  const primaryValue = isMp
    ? formatMeters(hud.meters)
    : hud.phase >= 3
      ? formatMeters(hud.meters)
      : hud.phase === 2
        ? `${hud.kills} / ${hud.phase2Goal}`
        : `${hud.meters.toFixed(1)}m`;

  const primaryLabel = isMp
    ? 'Arena Aberta MP'
    : hud.phase >= 3
      ? `Fase ${hud.phase}: ${phaseMeta.title}`
      : hud.phase === 2
        ? 'Inimigos Armados'
        : 'Tamanho 3D';

  const secondaryText = isMp
    ? `${hud.kills} eliminados · ${hud.eaten} devorados`
    : hud.phase >= 3
      ? phaseMeta.objectiveMode === 'boss_rush' && hud.boss.active
        ? `${hud.furyMultiplier.toFixed(1)}x Fúria · Chefão na Arena`
        : `${hud.furyMultiplier.toFixed(1)}x Fúria · ${hud.phaseProgress}/${hud.phaseGoal} ${hud.phaseObjectiveLabel}`
      : hud.phase === 2
        ? `${hud.kills} eliminados`
        : `${hud.eaten} devorados`;

  const pushTouchState = () => {
    onTouchMove(
      moveVecRef.current.dx,
      moveVecRef.current.dy,
      moveActiveRef.current,
      aimActiveRef.current && isArmed,
      aimVecRef.current.dx,
      aimVecRef.current.dy,
      aimActiveRef.current,
    );
  };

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
    moveActiveRef.current = true;
    moveVecRef.current = { dx: dx / maxDist, dy: dy / maxDist };
    pushTouchState();
  };

  const resetJoystick = () => {
    moveTouchIdRef.current = null;
    moveActiveRef.current = false;
    moveVecRef.current = { dx: 0, dy: 0 };
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    pushTouchState();
  };

  const handleAimPad = (clientX: number, clientY: number) => {
    const pad = aimPadRef.current;
    const knob = aimKnobRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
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
    if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
    aimActiveRef.current = true;
    if (dist > 6) {
      aimVecRef.current = { dx: dx / maxDist, dy: dy / maxDist };
    }
    pushTouchState();
  };

  const resetAimPad = () => {
    aimTouchIdRef.current = null;
    aimActiveRef.current = false;
    aimVecRef.current = { dx: 0, dy: 0 };
    if (aimKnobRef.current) aimKnobRef.current.style.transform = 'translate(0px, 0px)';
    pushTouchState();
  };

  const kb = graphicsSettings.keybinds ?? DEFAULT_KEYBINDS;

  const skillDefs = isArmed
    ? [
        { slot: 's1' as const, keyHint: formatKeyCodeLabel(kb.s1), name: 'Chuva 360', icon: Wind, border: 'border-emerald-400/80', text: 'text-emerald-300' },
        { slot: 's2' as const, keyHint: formatKeyCodeLabel(kb.s2), name: 'Granadas', icon: Flame, border: 'border-purple-400/80', text: 'text-purple-300' },
        { slot: 's3' as const, keyHint: formatKeyCodeLabel(kb.s3), name: 'Escudo', icon: Shield, border: 'border-sky-400/80', text: 'text-sky-300' },
        { slot: 's4' as const, keyHint: formatKeyCodeLabel(kb.s4), name: 'Orbital', icon: Zap, border: 'border-red-400/80', text: 'text-red-300' },
        { slot: 's5' as const, keyHint: formatKeyCodeLabel(kb.s5), name: 'PEM', icon: Radio, border: 'border-cyan-400/80', text: 'text-cyan-300' },
        { slot: 's6' as const, keyHint: formatKeyCodeLabel(kb.s6), name: 'Laser', icon: Sparkles, border: 'border-amber-400/80', text: 'text-amber-300' },
        { slot: 's7' as const, keyHint: formatKeyCodeLabel(kb.s7), name: 'Mísseis', icon: Rocket, border: 'border-orange-400/80', text: 'text-orange-300' },
        { slot: 's8' as const, keyHint: formatKeyCodeLabel(kb.s8), name: 'Drones', icon: Bot, border: 'border-teal-400/80', text: 'text-teal-300' },
        { slot: 's9' as const, keyHint: formatKeyCodeLabel(kb.s9), name: 'B. Negro', icon: Orbit, border: 'border-violet-400/80', text: 'text-violet-300' },
        { slot: 's10' as const, keyHint: formatKeyCodeLabel(kb.s10), name: 'Supernova', icon: Sun, border: 'border-yellow-400/80', text: 'text-yellow-300' },
      ]
    : [
        { slot: 's1' as const, keyHint: formatKeyCodeLabel(kb.s1), name: 'Vórtice', icon: Wind, border: 'border-emerald-400/80', text: 'text-emerald-300' },
        { slot: 's2' as const, keyHint: formatKeyCodeLabel(kb.s2), name: 'Grito', icon: Sparkles, border: 'border-purple-400/80', text: 'text-purple-300' },
        { slot: 's3' as const, keyHint: formatKeyCodeLabel(kb.s3), name: 'Fúria', icon: Flame, border: 'border-red-400/80', text: 'text-red-300' },
        { slot: 's4' as const, keyHint: formatKeyCodeLabel(kb.s4), name: 'Ímpeto', icon: Zap, border: 'border-amber-400/80', text: 'text-amber-300' },
        { slot: 's5' as const, keyHint: formatKeyCodeLabel(kb.s5), name: 'Sísmico', icon: Waves, border: 'border-orange-400/80', text: 'text-orange-300' },
        { slot: 's6' as const, keyHint: formatKeyCodeLabel(kb.s6), name: 'Magnético', icon: Magnet, border: 'border-cyan-400/80', text: 'text-cyan-300' },
        { slot: 's7' as const, keyHint: formatKeyCodeLabel(kb.s7), name: 'Espinhos', icon: Shield, border: 'border-lime-400/80', text: 'text-lime-300' },
        { slot: 's8' as const, keyHint: formatKeyCodeLabel(kb.s8), name: 'Regen', icon: HeartPulse, border: 'border-emerald-400/80', text: 'text-emerald-300' },
        { slot: 's9' as const, keyHint: formatKeyCodeLabel(kb.s9), name: 'Eclipse', icon: Moon, border: 'border-indigo-400/80', text: 'text-indigo-300' },
        { slot: 's10' as const, keyHint: formatKeyCodeLabel(kb.s10), name: 'Rugido', icon: Volume2, border: 'border-rose-400/80', text: 'text-rose-300' },
      ];

  const kratosRunicUiDefs: Array<{
    slot: KratosRunicSlot;
    keyHint: string;
    icon: typeof Flame;
  }> = [
    { slot: 'r1', keyHint: formatKeyCodeLabel(kb.runicLight), icon: Zap },
    { slot: 'r2', keyHint: formatKeyCodeLabel(kb.runicHeavy), icon: Sparkles },
    { slot: 'r3', keyHint: formatKeyCodeLabel(kb.runicSpecial), icon: Wind },
    { slot: 'r4', keyHint: formatKeyCodeLabel(kb.spartanRage), icon: Flame },
  ];

  const unlockedMeta = !isMp && hud.unlockedNextPhase ? PHASE_META[hud.unlockedNextPhase] : null;
  const isAdminWeapon = Boolean(WEAPONS[hud.weaponIndex]?.adminOnly);
  const themeUi = hud.globalTheme ? getGlobalThemeDef(hud.globalTheme.id)?.ui ?? null : null;
  const showTouchControls =
    graphicsSettings.touchControlsMode === 'always' ||
    (graphicsSettings.touchControlsMode !== 'off' && (vp.isTouchDevice || vp.isCompact));
  const showCrosshairNow =
    hud.cameraMode === 'first_person' ||
    (!hud.cameraMode.startsWith('fixed_') &&
      (graphicsSettings.showCrosshairThirdPerson || hud.pointerLocked || (!showTouchControls && isArmed)));
  const resolvedCrosshairColor =
    graphicsSettings.crosshairColor === 'weapon'
      ? isArmed
        ? activeWeaponColor
        : '#34d399'
      : graphicsSettings.crosshairColor;
  const crosshairSizeScale =
    graphicsSettings.crosshairSize === 'small'
      ? 0.78
      : graphicsSettings.crosshairSize === 'large'
        ? 1.28
        : 1.0;
  const hudScale = graphicsSettings.hudScale ?? 1;
  const effectiveBloom = graphicsSettings.showCrosshairBloom === false ? 0 : (hud.crosshairBloom ?? 0);
  const equippedWeapon = WEAPONS[hud.weaponIndex];
  const showStickyDetonator =
    isArmed &&
    !hud.isKratos &&
    (hud.activeStickyCount > 0 || equippedWeapon?.throwableKind === 'sticky');

  return (
    <>
      {/* Roblox-Style Frozen Cursor Indicator when holding RMB in 3rd-person */}
      {hud.frozenCursor?.active && (
        <div
          style={{
            transform: `translate(${hud.frozenCursor.x}px, ${hud.frozenCursor.y}px) translate(-3px, -2px)`,
          }}
          className="fixed top-0 left-0 pointer-events-none z-[70]"
        >
          <svg
            width="22"
            height="24"
            viewBox="0 0 22 24"
            fill="none"
            className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
          >
            <path
              d="M3 2L3 19.5L7.8 14.8L11.2 21.5L13.9 20.2L10.5 13.6L17.5 13.6L3 2Z"
              fill="#ffffff"
              stroke="#09090b"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* 1st-Person Optical Sniper Scope Overlay */}
      {hud.isSniperScoped && (
        <div className="fixed inset-0 pointer-events-none z-10 flex items-center justify-center overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(16,185,129,0.03) 0%, rgba(16,185,129,0.06) calc(min(38vw, 38vh) - 3px), rgba(5,10,9,0.96) calc(min(38vw, 38vh) + 2px), rgba(2,5,7,0.99) 100%)',
            }}
          />
          <div
            className="relative rounded-full border-2 border-zinc-800/95 shadow-[inset_0_0_40px_rgba(0,0,0,0.85)] flex items-center justify-center"
            style={{
              width: 'min(76vw, 76vh)',
              height: 'min(76vw, 76vh)',
            }}
          >
            <svg viewBox="0 0 200 200" className="w-full h-full">
              <circle cx="100" cy="100" r="98" fill="none" stroke="rgba(16,185,129,0.28)" strokeWidth="0.6" />
              {/* Main Crosshair Stadia Lines */}
              <line x1="2" y1="100" x2="72" y2="100" stroke="#09090b" strokeWidth="1.2" />
              <line x1="128" y1="100" x2="198" y2="100" stroke="#09090b" strokeWidth="1.2" />
              <line x1="100" y1="2" x2="100" y2="72" stroke="#09090b" strokeWidth="1.2" />
              <line x1="100" y1="128" x2="100" y2="198" stroke="#09090b" strokeWidth="1.2" />
              {/* Fine Inner Hairlines */}
              <line x1="72" y1="100" x2="128" y2="100" stroke="rgba(167,243,208,0.65)" strokeWidth="0.4" />
              <line x1="100" y1="72" x2="100" y2="128" stroke="rgba(167,243,208,0.65)" strokeWidth="0.4" />
              {/* Mil-Dots */}
              {[80, 88, 112, 120].map((pos) => (
                <React.Fragment key={pos}>
                  <circle cx={pos} cy="100" r="0.85" fill="#6ee7b7" />
                  <circle cx="100" cy={pos} r="0.85" fill="#6ee7b7" />
                </React.Fragment>
              ))}
              <circle cx="100" cy="100" r="1.2" fill="#ef4444" stroke="#09090b" strokeWidth="0.35" />
            </svg>
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-zinc-950/80 border border-emerald-500/35 rounded-lg px-3 py-1 font-mono tabular-nums text-[10px] sm:text-[11px] text-emerald-300">
              <span>ZOOM {hud.adsZoomMult.toFixed(1)}x</span>
              <span className="text-zinc-600">|</span>
              <span>
                DIST {hud.sniperRangeMeters !== null ? `${hud.sniperRangeMeters}m` : '---'}
              </span>
              {!vp.isTouchDevice && (
                <>
                  <span className="text-zinc-600">|</span>
                  <span className="text-zinc-400">Scroll +/-</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Smoke Grenade Obscured Fog Overlay */}
      {hud.smokeObscured && (
        <div
          className="fixed inset-0 pointer-events-none z-[12] transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(148,163,184,0.42) 0%, rgba(100,116,139,0.74) 70%, rgba(51,65,85,0.88) 100%)',
            backdropFilter: 'blur(3px)',
          }}
        />
      )}

      {/* Non-Sniper 1st-Person Advanced ADS Vignette */}
      {hud.adsActive && !hud.isSniperScoped && graphicsSettings.screenFlashFx !== false && (
        <div
          className="fixed inset-0 pointer-events-none z-10"
          style={{
            background: 'radial-gradient(circle at 50% 50%, transparent 48%, rgba(0,0,0,0.48) 100%)',
          }}
        />
      )}
      {soloPaused && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-[60] pointer-events-none">
          <div className="bg-amber-400/95 border border-amber-200/80 text-zinc-950 font-game text-[11px] font-bold px-3 py-0.5 rounded-full shadow-lg tracking-wide">
            JOGO PAUSADO · MODO SOLO
          </div>
        </div>
      )}
      {hud.cursorReleased && !soloPaused && !vp.isTouchDevice && (
        <div className="fixed top-2.5 left-1/2 -translate-x-1/2 z-[55] pointer-events-auto">
          <button
            type="button"
            onClick={() => onToggleCursorRelease?.()}
            className="theme-surface hover:brightness-110 border border-sky-400/60 text-sky-200 font-game text-[11px] px-3 py-1 rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer transition active:scale-95"
            title="Clique ou pressione a tecla configurada para travar o cursor de volta na câmera"
          >
            <span>Cursor solto</span>
            <span className="font-mono text-[10px] bg-sky-500/20 border border-sky-400/40 text-sky-300 px-1.5 py-0.2 rounded">
              {formatKeyCodeLabel(kb.toggleCursor)}
            </span>
          </button>
        </div>
      )}
      {/* Top Perimeter Bar */}
      <div
        style={{ opacity: graphicsSettings.hudOpacity }}
        className={`fixed top-0 left-0 w-full ${
          vp.isShortLandscape ? 'p-1.5 px-2' : 'p-2 sm:p-4'
        } flex justify-between items-start gap-1.5 sm:gap-2 pointer-events-none ${
          cameraMenuOpen ? 'z-40' : 'z-20'
        }`}
      >
        {/* Top-Left: Size / Kills + Room Badge + Mobile Chat Toggle */}
        <div
          style={hudScale !== 1 ? { transform: `scale(${hudScale})`, transformOrigin: 'top left' } : undefined}
          className={`flex flex-col gap-1 min-w-0 ${
            vp.isCompact
              ? vp.isLandscape
                ? 'max-w-[42vw]'
                : 'max-w-[43vw]'
              : 'max-w-[52vw] md:max-w-none'
          } shrink-0`}
        >
          <div
            className={`theme-surface backdrop-blur-xl border rounded-2xl ${
              vp.isShortLandscape
                ? 'px-2 py-1 gap-1.5'
                : vp.isCompact
                  ? 'px-2 py-1 gap-1.5'
                  : 'px-2.5 py-1.5 sm:px-3.5 sm:py-2 gap-2 sm:gap-3'
            } shadow-xl flex items-center`}
          >
            <div
              className={`${
                vp.isShortLandscape ? 'w-6 h-6' : 'w-7 h-7 sm:w-9 sm:h-9'
              } rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0`}
              style={
                themeUi
                  ? {
                      borderColor: themeUi.accentHex,
                      color: themeUi.accentHex,
                      backgroundColor: `${themeUi.accentHex}22`,
                    }
                  : undefined
              }
            >
              {!isMp && hud.phase === 2 ? <Skull className="w-3.5 h-3.5 sm:w-5 sm:h-5" /> : <Crown className="w-3.5 h-3.5 sm:w-5 sm:h-5" />}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] text-zinc-300 font-semibold leading-tight truncate">
                {primaryLabel}
              </div>
              <div
                className={`font-num ${
                  vp.isShortLandscape ? 'text-sm' : 'text-base sm:text-2xl'
                } font-bold text-amber-300 leading-none`}
                style={themeUi ? { color: themeUi.accentHex } : undefined}
              >
                {primaryValue}
              </div>
            </div>
            {graphicsSettings.showFpsCounter && (
              <div className="ml-1 px-1.5 py-0.5 rounded-lg bg-zinc-950/80 border border-emerald-400/40 font-num text-[10px] font-bold text-emerald-300 shrink-0">
                {hud.fps} FPS
              </div>
            )}
          </div>

          {!vp.isShortLandscape && (
            <div className="theme-surface backdrop-blur-md border rounded-xl px-2.5 py-0.5 text-[10px] sm:text-xs text-zinc-200 font-medium font-num truncate">
              {secondaryText}
            </div>
          )}

          {!isMp && hud.unlockedNextPhase !== null && (
            <button
              onClick={onOpenPhasePrompt}
              className="pointer-events-auto theme-btn-secondary border hover:brightness-110 rounded-xl px-2.5 py-1 text-[10px] sm:text-xs font-game flex items-center justify-between gap-2 shadow-lg transition active:scale-95 cursor-pointer"
            >
              <span className="truncate">Fase {hud.unlockedNextPhase} Liberada</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}

          {isMp && (
            <div className="flex flex-col gap-1 pointer-events-auto">
              <div className="theme-surface backdrop-blur-md border rounded-xl px-2.5 py-1 text-[11px] text-zinc-200 shadow-lg w-fit max-w-[48vw] sm:w-56">
                <button
                  type="button"
                  onClick={() => setRoomCardExpanded((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-emerald-300 font-bold cursor-pointer"
                  style={themeUi ? { color: themeUi.secondaryHex } : undefined}
                >
                  <span className="flex items-center gap-1 truncate">
                    {hud.multiplayer.visibility === 'private' ? (
                      <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                    ) : (
                      <Globe className="w-3 h-3 text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate">Sala {hud.multiplayer.roomCode}</span>
                  </span>
                  <span className="font-num text-zinc-300 flex items-center gap-1 shrink-0">
                    <span>{hud.multiplayer.playersOnline}</span>
                    {roomCardExpanded ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </span>
                </button>

                {roomCardExpanded && (
                  <>
                    <div className="space-y-0.5 mt-1 pt-1 border-t border-zinc-800/80">
                      {hud.multiplayer.roomTier !== 'normal' && (
                        <div className="mb-1 flex items-center justify-between gap-1 bg-amber-500/15 border border-amber-400/50 rounded px-1.5 py-0.5 text-[9px] font-bold text-amber-200 uppercase">
                          <span>
                            {hud.multiplayer.roomTier === 'vip'
                              ? 'Sala VIP Owner'
                              : hud.multiplayer.roomTier === 'evento'
                                ? 'Sala Evento'
                                : 'Sala Especial'}
                          </span>
                          {hud.multiplayer.roomLocked && <span>Trancada</span>}
                        </div>
                      )}
                      {(() => {
                        const normalPlayers = hud.multiplayer.leaderboard.filter(
                          (p) => !p.isAdmin && !p.isOwner,
                        );
                        if (normalPlayers.length === 0) {
                          return (
                            <div className="text-[10px] text-zinc-500 px-1 py-0.5">
                              Apenas staff na sala (fora do ranking)
                            </div>
                          );
                        }
                        return normalPlayers.slice(0, vp.isCompact ? 3 : 5).map((p, idx) => {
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
                        });
                      })()}
                    </div>
                    {(!hud.multiplayer.pvpEnabled ||
                      hud.multiplayer.damageMult > 1 ||
                      hud.multiplayer.speedArena ||
                      hud.multiplayer.lowGravity ||
                      hud.multiplayer.vampirePvp ||
                      hud.multiplayer.chatMutedAll) && (
                      <div className="flex flex-wrap gap-1 mt-1.5 pt-1 border-t border-zinc-800">
                        {!hud.multiplayer.pvpEnabled && (
                          <span className="bg-sky-500/20 border border-sky-400/50 text-sky-300 text-[9px] font-bold px-1.5 py-0.5 rounded">
                            TRÉGUA
                          </span>
                        )}
                        {hud.multiplayer.damageMult > 1 && (
                          <span className="bg-red-500/20 border border-red-400/50 text-red-300 text-[9px] font-bold px-1.5 py-0.5 rounded">
                            {hud.multiplayer.damageMult}x DANO
                          </span>
                        )}
                        {hud.multiplayer.speedArena && (
                          <span className="bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[9px] font-bold px-1.5 py-0.5 rounded">
                            TURBO
                          </span>
                        )}
                        {hud.multiplayer.lowGravity && (
                          <span className="bg-indigo-500/20 border border-indigo-400/50 text-indigo-300 text-[9px] font-bold px-1.5 py-0.5 rounded">
                            GRAV.
                          </span>
                        )}
                        {hud.multiplayer.vampirePvp && (
                          <span className="bg-rose-500/20 border border-rose-400/50 text-rose-300 text-[9px] font-bold px-1.5 py-0.5 rounded">
                            VAMPIRO
                          </span>
                        )}
                        {hud.multiplayer.chatMutedAll && (
                          <span className="bg-zinc-800 border border-zinc-600 text-zinc-300 text-[9px] font-bold px-1.5 py-0.5 rounded">
                            MUDO
                          </span>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {(vp.isCompact || vp.isTouchDevice) && !chatOpen && (
                <button
                  onClick={() => setChatOpen(true)}
                  aria-label="Abrir Chat"
                  title="Abrir Chat"
                  className="w-fit theme-surface hover:brightness-110 border rounded-xl p-2 text-emerald-300 flex items-center gap-1 shadow-lg cursor-pointer active:scale-95"
                  style={themeUi ? { color: themeUi.secondaryHex } : undefined}
                >
                  <MessageSquare className="w-4 h-4" />
                  {!vp.isCompact && <span className="text-[11px] font-game">Chat</span>}
                  {unreadChat > 0 && (
                    <span
                      className="bg-emerald-500 text-zinc-950 font-num text-[10px] font-bold px-1.5 rounded-full leading-tight"
                      style={themeUi ? { backgroundColor: themeUi.accentHex } : undefined}
                    >
                      {unreadChat}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Weapon Switcher + Desktop Controls OR Compact Icon Menu */}
        <div
          style={hudScale !== 1 ? { transform: `scale(${hudScale})`, transformOrigin: 'top right' } : undefined}
          className="flex flex-col items-end gap-1.5 shrink-0 min-w-0"
        >
          <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto justify-end relative">
            {showStickyDetonator && !vp.isCompact && (
              <button
                type="button"
                {...instantActionProps(() => onDetonateSticky?.())}
                disabled={hud.activeStickyCount === 0}
                className={`rounded-xl px-2.5 py-2 font-game text-xs flex items-center gap-1.5 border transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.activeStickyCount > 0
                    ? 'bg-orange-500/25 hover:bg-orange-500/40 border-orange-400 text-orange-100 shadow-lg'
                    : 'theme-surface opacity-55 text-zinc-400 cursor-default'
                }`}
                title={`Detonar todas as Bombas Adesivas C4 (${formatKeyCodeLabel(kb.detonateSticky)})`}
              >
                <Bomb className="w-3.5 h-3.5 text-orange-300 shrink-0" />
                <span>Detonar C4</span>
                <span className="font-num font-bold text-amber-300">
                  {hud.activeStickyCount}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-zinc-950/75 text-[10px] font-num border border-white/15">
                  {formatKeyCodeLabel(kb.detonateSticky)}
                </span>
              </button>
            )}
            {hud.activeMineCount > 0 && !hud.isKratos && !vp.isCompact && (
              <div
                className="theme-surface border rounded-xl px-2 py-1.5 text-[11px] font-num font-bold text-emerald-300 whitespace-nowrap shrink-0"
                title="Minas de Proximidade armadas no mapa"
              >
                Minas: {hud.activeMineCount}
              </div>
            )}
            {isArmed && (
              <div className="relative flex items-center min-w-0">
                <button
                  type="button"
                  {...instantActionProps(onToggleWeaponWheel)}
                  className={`rounded-l-xl ${
                    vp.isCompact ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 text-xs sm:text-sm'
                  } font-game flex items-center gap-1 sm:gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0 border cursor-pointer ${
                    hud.isKratos
                      ? 'bg-amber-950/75 hover:bg-amber-900/80 border-amber-400 text-amber-200'
                      : isAdminWeapon
                        ? 'bg-rose-600/30 hover:bg-rose-600/45 border-rose-400 text-rose-200'
                        : 'theme-surface hover:brightness-110 text-amber-200'
                  }`}
                  style={
                    hud.isKratos && kratosDef
                      ? { borderColor: kratosDef.colorCss, color: kratosDef.glowCss }
                      : !isAdminWeapon && themeUi
                        ? { borderColor: themeUi.accentHex, color: themeUi.accentHex }
                        : undefined
                  }
                  title="Segurar TAB para Roda · Toque rápido alterna arma"
                >
                  {hud.isKratos ? (
                    <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  ) : (
                    <Crosshair className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  )}
                  <span
                    className={`${
                      vp.isCompact
                        ? vp.isLandscape
                          ? 'max-w-[136px]'
                          : 'max-w-[22vw]'
                        : 'sm:max-w-[175px] lg:max-w-none'
                    } truncate`}
                  >
                    {hud.isKratos
                      ? hud.weaponName
                      : vp.isCompact
                        ? `${hud.weaponIndex + 1}/${maxWeapons} ${hud.weaponName}`
                        : `(${hud.weaponIndex + 1}/${maxWeapons}) ${hud.weaponName}`}
                  </span>
                  {!vp.isTouchDevice && !vp.isCompact && (
                    <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-zinc-950/75 text-[10px] font-num border border-white/20">
                      TAB
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  {...instantActionProps(onCycleWeapon)}
                  aria-label="Próxima Arma"
                  className={`rounded-r-xl ${
                    vp.isCompact ? 'px-1.5 py-1.5' : 'px-2.5 py-2'
                  } border border-l-0 font-num font-bold transition active:scale-95 cursor-pointer flex items-center justify-center ${
                    hud.isKratos
                      ? 'bg-amber-950/75 hover:bg-amber-900/80 border-amber-400 text-amber-200'
                      : isAdminWeapon
                        ? 'bg-rose-600/30 hover:bg-rose-600/45 border-rose-400 text-rose-200'
                        : 'theme-surface hover:brightness-110 text-amber-200'
                  }`}
                  style={
                    hud.isKratos && kratosDef
                      ? { borderColor: kratosDef.colorCss, color: kratosDef.glowCss }
                      : !isAdminWeapon && themeUi
                        ? { borderColor: themeUi.accentHex, color: themeUi.accentHex }
                        : undefined
                  }
                  title="Próxima Arma (C / Roda do Mouse)"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {vp.isCompact ? (
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-label={mobileMenuOpen ? 'Fechar Menu' : 'Abrir Menu'}
                  className={`theme-surface backdrop-blur-md hover:brightness-110 border rounded-xl ${
                    vp.isShortLandscape ? 'w-8 h-8' : 'w-9 h-9'
                  } text-white flex items-center justify-center shadow-lg active:scale-95`}
                  title="Abrir Menu de Opções"
                >
                  {mobileMenuOpen ? (
                    <X className="w-4 h-4 text-amber-300" style={themeUi ? { color: themeUi.accentHex } : undefined} />
                  ) : (
                    <Menu className="w-4 h-4 text-amber-300" style={themeUi ? { color: themeUi.accentHex } : undefined} />
                  )}
                </button>
              </div>
            ) : (
              <>
                <div className="relative flex items-center shrink-0">
                  <button
                    type="button"
                    {...instantActionProps(onToggleCamera)}
                    className={`theme-surface hover:brightness-110 border rounded-l-xl px-2.5 py-2 font-game text-xs flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap cursor-pointer ${
                      hud.cameraMode === 'first_person' ? 'border-emerald-400 text-emerald-200' : 'text-sky-200'
                    }`}
                    style={
                      hud.cameraMode !== 'first_person'
                        ? themeUi
                          ? { color: themeUi.secondaryHex }
                          : { borderColor: 'rgba(56, 189, 248, 0.6)' }
                        : undefined
                    }
                    title={`${camMeta.desc} · Pressione V para alternar`}
                  >
                    <Camera className="w-4 h-4" />
                    <span>{camMeta.label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraMenuOpen((v) => !v)}
                    className="theme-surface hover:brightness-110 border border-l-0 px-1.5 py-2 text-sky-300 transition active:scale-95 cursor-pointer"
                    style={themeUi ? { color: themeUi.secondaryHex } : { borderColor: 'rgba(56, 189, 248, 0.6)' }}
                    title="Escolher modo de câmera GTA / 1ª Pessoa / Fixas"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    {...instantActionProps(onResetCamera)}
                    className="theme-surface hover:brightness-110 border border-l-0 rounded-r-xl px-2 py-2 text-sky-300 transition active:scale-95 cursor-pointer"
                    style={themeUi ? { color: themeUi.secondaryHex } : { borderColor: 'rgba(56, 189, 248, 0.6)' }}
                    title="Centralizar Câmera (voltar ângulo e zoom padrão)"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  {cameraMenuOpen && (
                    <div className="absolute right-0 top-11 w-60 max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain theme-surface backdrop-blur-md border-2 border-sky-400/60 rounded-2xl p-2 shadow-2xl z-50 flex flex-col gap-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-2 pt-0.5">
                        Distâncias GTA &amp; 1ª Pessoa
                      </div>
                      {(['gta_very_close', 'gta_close', 'gta_medium', 'gta_far', 'gta_ultra_far', 'first_person'] as CameraMode[]).map((mode) => {
                        const m = CAMERA_MODE_META[mode];
                        const active = hud.cameraMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              onSelectCameraMode(mode);
                              setCameraMenuOpen(false);
                            }}
                            className={`w-full text-left rounded-xl px-2.5 py-1.5 text-xs font-game flex items-center justify-between border transition cursor-pointer ${
                              active
                                ? 'bg-sky-500/25 border-sky-400 text-white'
                                : 'bg-zinc-900/80 hover:bg-zinc-800 border-zinc-700/70 text-zinc-300'
                            }`}
                          >
                            <span>{m.label}</span>
                            {active && <span className="text-[10px] text-sky-300 font-num">ATIVA</span>}
                          </button>
                        );
                      })}
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-2 pt-1.5 border-t border-zinc-800">
                        Modos Fixos
                      </div>
                      {(['fixed_rear', 'fixed_iso', 'fixed_top'] as CameraMode[]).map((mode) => {
                        const m = CAMERA_MODE_META[mode];
                        const active = hud.cameraMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              onSelectCameraMode(mode);
                              setCameraMenuOpen(false);
                            }}
                            className={`w-full text-left rounded-xl px-2.5 py-1.5 text-xs font-game flex items-center justify-between border transition cursor-pointer ${
                              active
                                ? 'bg-amber-500/25 border-amber-400 text-white'
                                : 'bg-zinc-900/80 hover:bg-zinc-800 border-zinc-700/70 text-zinc-300'
                            }`}
                          >
                            <span>{m.label}</span>
                            {active && <span className="text-[10px] text-amber-300 font-num">ATIVA</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  onClick={onOpenInventory}
                  className="theme-surface hover:brightness-110 border rounded-xl px-2 py-1.5 xl:px-3 xl:py-2 text-white flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                  style={themeUi ? { borderColor: themeUi.accentHex } : { borderColor: 'rgba(251, 191, 36, 0.7)' }}
                  title="Mochila (I)"
                >
                  <Backpack className="w-4 h-4 text-amber-300" style={themeUi ? { color: themeUi.accentHex } : undefined} />
                  <span className="font-game text-xs text-amber-300" style={themeUi ? { color: themeUi.accentHex } : undefined}>Mochila</span>
                  <span className="font-num text-xs font-bold text-amber-200" style={themeUi ? { color: themeUi.accentHex } : undefined}>{totalInv}</span>
                </button>

                <button
                  onClick={onOpenSkins}
                  className="theme-surface hover:brightness-110 border rounded-xl px-2 py-1.5 xl:px-3 xl:py-2 text-white flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                  style={themeUi ? { borderColor: themeUi.secondaryHex } : { borderColor: 'rgba(52, 211, 153, 0.7)' }}
                  title="Trocar Skin 3D"
                >
                  <Palette className="w-4 h-4 text-emerald-300" style={themeUi ? { color: themeUi.secondaryHex } : undefined} />
                  <span className="font-game text-xs text-emerald-300" style={themeUi ? { color: themeUi.secondaryHex } : undefined}>Skins</span>
                </button>

                <button
                  onClick={onOpenAdmin}
                  className={`theme-surface hover:brightness-110 border rounded-xl px-2 py-1.5 xl:px-3 xl:py-2 text-white flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                    hud.adminUnlocked || freeAdminActive
                      ? 'border-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.35)]'
                      : 'border-rose-500/75'
                  }`}
                  title="Painel Admin"
                >
                  <Crown className="w-4 h-4 text-rose-400" />
                  <span className="font-game text-xs text-rose-300">Admin</span>
                  {freeAdminActive && !hud.adminUnlocked && !hud.ownerUnlocked && (
                    <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                      FREE
                    </span>
                  )}
                </button>

                <button
                  onClick={onOpenOwner}
                  className={`theme-surface hover:brightness-110 border rounded-xl px-2 py-1.5 xl:px-3 xl:py-2 text-white flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                    hud.ownerUnlocked ? 'border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.4)]' : 'border-amber-500/75'
                  }`}
                  title="Painel Owner (Donos)"
                >
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span className="font-game text-xs text-amber-300">Owner</span>
                </button>

                {hud.ownerUnlocked && onOpenAdminAbuse && (
                  <button
                    onClick={onOpenAdminAbuse}
                    className="bg-orange-950/85 hover:bg-orange-900 border border-orange-400 rounded-xl px-2 py-1.5 xl:px-3 xl:py-2 text-orange-200 flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0 shadow-[0_0_12px_rgba(249,115,22,0.4)] cursor-pointer"
                    title="Admin Abuse · Temas Globais, Eventos & Anúncio Global (Exclusivo Owner)"
                  >
                    <Flame className="w-4 h-4 text-orange-400" />
                    <span className="font-game text-xs text-orange-200">Admin Abuse</span>
                  </button>
                )}

                {onLeaveRoom && (
                  <button
                    onClick={onLeaveRoom}
                    className="theme-surface hover:bg-red-950/90 border border-red-500/70 rounded-xl px-2 py-1.5 xl:px-2.5 xl:py-2 text-red-300 font-game text-xs flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                    title={isMp ? 'Sair da Sala' : 'Voltar ao Menu'}
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{isMp ? 'Sair' : 'Menu'}</span>
                  </button>
                )}

                <button
                  onClick={onOpenSettings}
                  className={`theme-surface hover:brightness-110 border rounded-xl p-1.5 xl:p-2 transition active:scale-95 cursor-pointer flex items-center gap-1 ${
                    potatoMode ? 'border-emerald-400 text-emerald-300' : 'text-zinc-200'
                  }`}
                  title="Configurações & Modo Batata"
                >
                  <Settings className="w-4 h-4" />
                  {potatoMode && (
                    <span className="text-[10px] font-game font-bold text-emerald-300">
                      BATATA
                    </span>
                  )}
                </button>

                <button
                  onClick={onToggleMusic}
                  className={`theme-surface hover:brightness-110 border rounded-xl p-2 transition active:scale-95 cursor-pointer ${
                    musicOn ? 'border-emerald-400/70 text-emerald-300' : 'text-zinc-500'
                  }`}
                  style={musicOn && themeUi ? { borderColor: themeUi.secondaryHex, color: themeUi.secondaryHex } : undefined}
                  title="Alternar Música"
                >
                  <Music className="w-4 h-4" />
                </button>

                <button
                  onClick={onToggleMute}
                  className="theme-surface hover:brightness-110 border rounded-xl p-2 text-zinc-200 transition active:scale-95 cursor-pointer"
                  title="Alternar Som"
                >
                  {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </>
            )}
          </div>

          {isMp && graphicsSettings.showKillFeed !== false && hud.multiplayer.killFeed.length > 0 && !vp.isCompact && (
            <div className="flex flex-col items-end gap-1 max-w-[240px]">
              {hud.multiplayer.killFeed.slice(0, 4).map((ev) => (
                <div
                  key={ev.id}
                  style={{ color: ev.color }}
                  className="bg-zinc-950/78 backdrop-blur-md border border-white/10 rounded-lg px-2.5 py-1 text-[11px] font-semibold truncate max-w-full shadow"
                >
                  {ev.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Configurable Precision Crosshair (1ª Pessoa ou 3ª Pessoa GTA) */}
      {showCrosshairNow && !hud.isSniperScoped && (
        <div className="fixed inset-0 pointer-events-none z-10 flex items-center justify-center">
          <div
            className="relative flex items-center justify-center transition-transform duration-75"
            style={{
              transform: `scale(${
                hud.adsActive ? crosshairSizeScale * 0.72 : crosshairSizeScale
              })`,
            }}
          >
            {(graphicsSettings.crosshairStyle === 'tactical' ||
              graphicsSettings.crosshairStyle === 'circle') && (
              <div
                className={`${
                  graphicsSettings.crosshairStyle === 'circle' ? 'w-7 h-7 border-2' : 'w-10 h-10 border opacity-65'
                } rounded-full transition-transform duration-75`}
                style={{
                  borderColor: resolvedCrosshairColor,
                  transform: `scale(${1 + Math.min(0.65, effectiveBloom * 0.55)})`,
                  boxShadow: `0 0 10px ${resolvedCrosshairColor}55, inset 0 0 6px rgba(0,0,0,0.65)`,
                }}
              />
            )}
            {(graphicsSettings.crosshairStyle === 'tactical' ||
              graphicsSettings.crosshairStyle === 'cross') && (
              <>
                <div
                  className="absolute -top-3 w-[2.5px] h-3 rounded-full transition-transform duration-75"
                  style={{
                    backgroundColor: resolvedCrosshairColor,
                    transform: `translateY(${-Math.round(effectiveBloom * 12)}px)`,
                    boxShadow: '0 0 3px #000, 0 0 6px rgba(0,0,0,0.9)',
                  }}
                />
                <div
                  className="absolute -bottom-3 w-[2.5px] h-3 rounded-full transition-transform duration-75"
                  style={{
                    backgroundColor: resolvedCrosshairColor,
                    transform: `translateY(${Math.round(effectiveBloom * 12)}px)`,
                    boxShadow: '0 0 3px #000, 0 0 6px rgba(0,0,0,0.9)',
                  }}
                />
                <div
                  className="absolute -left-3 h-[2.5px] w-3 rounded-full transition-transform duration-75"
                  style={{
                    backgroundColor: resolvedCrosshairColor,
                    transform: `translateX(${-Math.round(effectiveBloom * 12)}px)`,
                    boxShadow: '0 0 3px #000, 0 0 6px rgba(0,0,0,0.9)',
                  }}
                />
                <div
                  className="absolute -right-3 h-[2.5px] w-3 rounded-full transition-transform duration-75"
                  style={{
                    backgroundColor: resolvedCrosshairColor,
                    transform: `translateX(${Math.round(effectiveBloom * 12)}px)`,
                    boxShadow: '0 0 3px #000, 0 0 6px rgba(0,0,0,0.9)',
                  }}
                />
              </>
            )}
            <div
              className={`absolute rounded-full ${
                graphicsSettings.crosshairStyle === 'dot' ? 'w-2.5 h-2.5' : 'w-1.5 h-1.5 bg-white'
              }`}
              style={{
                backgroundColor:
                  graphicsSettings.crosshairStyle === 'dot' ? resolvedCrosshairColor : '#ffffff',
                boxShadow: `0 0 4px #000, 0 0 8px ${resolvedCrosshairColor}`,
              }}
            />
            {isArmed && !graphicsSettings.compactHud && hud.cameraMode === 'first_person' && (
              <div
                className="absolute top-12 whitespace-nowrap text-[10px] font-game tracking-wide px-2 py-0.5 rounded bg-zinc-950/65 border border-white/15"
                style={{ color: resolvedCrosshairColor }}
              >
                {hud.weaponName}
                {hud.adsActive ? ` · MIRA ${hud.adsZoomMult.toFixed(1)}x` : ''}
              </div>
            )}
          </div>
        </div>
      )}

      {/* COD/CS Tactical Hitmarker Overlay */}
      {hud.hitmarker?.active && (
        <div className="fixed inset-0 pointer-events-none z-20 flex items-center justify-center">
          <div className="relative w-7 h-7 flex items-center justify-center">
            {[
              { rot: 45, tx: -6, ty: -6 },
              { rot: -45, tx: 6, ty: -6 },
              { rot: -45, tx: -6, ty: 6 },
              { rot: 45, tx: 6, ty: 6 },
            ].map((tick, idx) => (
              <div
                key={idx}
                className="absolute w-[2.5px] h-2.5 rounded-full"
                style={{
                  backgroundColor: hud.hitmarker.kill ? '#ef4444' : '#ffffff',
                  transform: `translate(${tick.tx}px, ${tick.ty}px) rotate(${tick.rot}deg)`,
                  boxShadow: hud.hitmarker.kill
                    ? '0 0 8px #ef4444, 0 0 3px #000'
                    : '0 0 6px rgba(255,255,255,0.9), 0 0 3px #000',
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Active First-Person Hint, Global Theme & Room Admin Abuse Event Pills */}
      {((!graphicsSettings.compactHud &&
        hud.cameraMode === 'first_person' &&
        !vp.isTouchDevice &&
        !hud.pointerLocked) ||
        hud.globalTheme ||
        (isMp && activeEvent && eventRemainingSec > 0)) && (
        <div
          style={{ opacity: graphicsSettings.hudOpacity }}
          className={`fixed ${
            vp.isShortLandscape ? 'top-2' : 'top-14 sm:top-16'
          } left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[92vw] flex flex-col items-center gap-1.5`}
        >
          {!graphicsSettings.compactHud &&
            hud.cameraMode === 'first_person' &&
            !vp.isTouchDevice &&
            !hud.pointerLocked && (
              <div className="bg-emerald-950/85 border border-emerald-400/75 rounded-xl px-3.5 py-1 shadow-xl flex items-center gap-2 text-[11px] sm:text-xs text-emerald-100">
                <Crosshair className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span className="font-game font-bold text-emerald-200">1ª PESSOA</span>
                <span className="text-emerald-100/85">
                  · Clique p/ travar mira · ESC e TAB mantêm cursor · Botão Direito Mira Avançada &amp; Zoom · V troca câmera (solta cursor)
                </span>
              </div>
            )}
          {hud.globalTheme && (
            <div
              style={{ borderColor: hud.globalTheme.accent }}
              className="theme-surface backdrop-blur-md border rounded-full px-3.5 py-1 shadow-xl flex items-center gap-2 text-[11px] sm:text-xs"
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
          {isMp && activeEvent && eventRemainingSec > 0 && (
            <div className="theme-surface backdrop-blur-md border border-orange-400/80 rounded-full px-3.5 py-1 shadow-xl flex items-center gap-2 text-[11px] sm:text-xs">
              <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span className="font-game text-orange-200 truncate">{activeEvent.name}</span>
              {activeEvent.freeAdmin && (
                <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.2 rounded shrink-0">
                  FREE ADMIN
                </span>
              )}
              <span className="font-num text-amber-300 font-bold shrink-0">
                {eventRemainingSec}s
              </span>
            </div>
          )}
        </div>
      )}

      {/* Multiplayer Server Rejection / Status Toast */}
      {isMp && hud.multiplayer.error && (
        <div
          className={`fixed ${
            vp.isShortLandscape ? 'top-11' : 'top-14 sm:top-18'
          } left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-md pointer-events-auto`}
        >
          <div className="bg-red-950/92 border border-red-500/80 rounded-xl px-3 py-2 text-xs text-red-100 font-semibold shadow-2xl flex items-center justify-between gap-2">
            <span>{hud.multiplayer.error}</span>
            {onClearNetError && (
              <button
                type="button"
                onClick={onClearNetError}
                className="text-red-300 hover:text-white cursor-pointer shrink-0"
                title="Fechar aviso"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Optional Phase Advancement Choice Banner (Solo Only) */}
      {!isMp && hud.phasePromptOpen && hud.unlockedNextPhase !== null && unlockedMeta && (
        <div
          className={`fixed ${
            vp.isShortLandscape ? 'top-12' : 'top-16 sm:top-20'
          } left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-md px-2 pointer-events-auto`}
        >
          <div
            className="theme-surface backdrop-blur-md border-2 border-emerald-400/85 rounded-2xl p-3 sm:p-3.5 shadow-2xl text-white"
            style={themeUi ? { borderColor: themeUi.secondaryHex } : undefined}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div
                  className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-300"
                  style={themeUi ? { color: themeUi.secondaryHex } : undefined}
                >
                  Requisitos &amp; Chefão Concluídos · Fase {hud.unlockedNextPhase} Liberada
                </div>
                <div
                  className="font-game text-base sm:text-lg text-amber-300 leading-tight mt-0.5"
                  style={themeUi ? { color: themeUi.accentHex } : undefined}
                >
                  {unlockedMeta.title} ({unlockedMeta.metersLabel})
                </div>
                <p className="text-[11px] sm:text-xs text-zinc-200 mt-0.5">{unlockedMeta.subtitle}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2.5">
              <button
                onClick={onAdvancePhase}
                className="btn-arcade font-game font-bold text-xs sm:text-sm py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Ir para Fase {hud.unlockedNextPhase}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onDismissPhasePrompt}
                className="theme-card border hover:brightness-110 text-zinc-200 font-game text-xs sm:text-sm py-2 px-3 rounded-xl transition active:scale-95 cursor-pointer"
              >
                Continuar nesta Fase
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Respawn Countdown Banner in Multiplayer */}
      {isMp && hud.multiplayer.respawnTimer > 0 && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center z-30 px-4">
          <div className="theme-surface backdrop-blur-md border-2 border-red-500/85 rounded-3xl px-6 py-5 text-center shadow-2xl max-w-sm">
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

      {/* Multiplayer Live Chat Panel (Bottom-Left Desktop, Non-Overlapping Overlay on Touch/Mobile) */}
      {isMp && ((!vp.isCompact && !vp.isTouchDevice) || chatOpen) && (
        <div
          className={`fixed z-25 pointer-events-auto ${
            vp.isCompact || vp.isTouchDevice
              ? vp.isShortLandscape
                ? 'left-2 top-12'
                : 'left-2.5 top-28'
              : 'left-3 bottom-3'
          }`}
        >
          {!chatOpen ? (
            <button
              onClick={() => setChatOpen(true)}
              className="theme-surface backdrop-blur-md hover:brightness-110 border rounded-xl px-2.5 py-1.5 text-xs font-game text-emerald-300 flex items-center gap-1.5 shadow-lg cursor-pointer"
              style={themeUi ? { color: themeUi.secondaryHex } : undefined}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Chat</span>
              {unreadChat > 0 && (
                <span
                  className="bg-emerald-500 text-zinc-950 font-num text-[10px] font-bold px-1.5 rounded-full"
                  style={themeUi ? { backgroundColor: themeUi.accentHex } : undefined}
                >
                  {unreadChat}
                </span>
              )}
            </button>
          ) : (
            <div className="w-56 sm:w-64 theme-surface backdrop-blur-md border rounded-2xl shadow-2xl overflow-hidden flex flex-col">
              <div className="px-3 py-1.5 border-b border-white/10 flex items-center justify-between theme-card">
                <span
                  className="text-[11px] font-game text-emerald-300 flex items-center gap-1.5 truncate"
                  style={themeUi ? { color: themeUi.secondaryHex } : undefined}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Chat · {hud.multiplayer.roomCode}</span>
                </span>
                <button
                  onClick={() => setChatOpen(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                  title="Minimizar Chat"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div
                ref={chatScrollRef}
                className={`${
                  vp.isShortLandscape ? 'h-20' : 'h-28 lg:h-36'
                } overflow-y-auto px-2.5 py-1.5 space-y-1 text-[11px] leading-snug`}
              >
                {hud.multiplayer.chatMessages.length === 0 ? (
                  <div className="text-zinc-500 text-[10px]">
                    Nenhuma mensagem ainda. Diga olá para a sala!
                  </div>
                ) : (
                  hud.multiplayer.chatMessages.map((msg) => (
                    <div key={msg.id} className="break-words">
                      {msg.isOwner ? (
                        <span className="bg-amber-400/25 border border-amber-400/70 text-amber-300 text-[9px] font-bold px-1 py-0.2 rounded mr-1">
                          OWNER
                        </span>
                      ) : msg.isAdmin ? (
                        <span className="bg-rose-500/25 border border-rose-400/60 text-rose-300 text-[9px] font-bold px-1 py-0.2 rounded mr-1">
                          ADMIN
                        </span>
                      ) : null}
                      <span style={{ color: msg.colorCss }} className="font-bold mr-1">
                        {msg.name}:
                      </span>
                      <span className="text-zinc-200">{msg.text}</span>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={submitChat} className="p-1.5 border-t border-white/10 flex gap-1 theme-card">
                <input
                  type="text"
                  maxLength={140}
                  disabled={hud.multiplayer.chatMuted}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                  placeholder={
                    hud.multiplayer.chatMuted
                      ? 'Silenciado pelo Admin'
                      : 'Mensagem...'
                  }
                  className="flex-1 min-w-0 bg-zinc-950/75 border border-zinc-700 focus:border-emerald-400 rounded-lg px-2 py-1 text-[11px] text-white outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={hud.multiplayer.chatMuted || !chatInput.trim()}
                  className="theme-btn-secondary border disabled:opacity-40 rounded-lg px-2 py-1 flex items-center justify-center transition cursor-pointer"
                  title="Enviar Mensagem"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Bottom Dock: Boss HP + Runics/Skills + Player HP/Stage (Strictly centered between touch pads in landscape) */}
      <div
        style={{
          opacity: graphicsSettings.hudOpacity,
          ...(hudScale !== 1 ? { transform: `translateX(-50%) scale(${hudScale})`, transformOrigin: 'bottom center' } : {}),
        }}
        className={`fixed ${
          showTouchControls && vp.isLandscape
            ? 'bottom-1.5 w-auto max-w-[calc(100vw-16.5rem)]'
            : showTouchControls
              ? 'bottom-1.5 w-[94%] max-w-sm'
              : vp.isShortLandscape
                ? 'bottom-1 w-auto max-w-[calc(100vw-11.5rem)]'
                : 'bottom-1.5 sm:bottom-2.5 w-[95%] max-w-md sm:max-w-xl'
        } ${hudScale === 1 ? 'left-1/2 -translate-x-1/2' : 'left-1/2'} z-20 flex flex-col items-center gap-1 sm:gap-1.5 pointer-events-none`}
      >
        {hud.boss.active && (
          <div className="w-full bg-red-950/92 border-2 border-red-500/90 rounded-2xl px-2.5 py-1 sm:px-3.5 sm:py-2 shadow-xl">
            <div className="flex justify-between items-center text-[10px] sm:text-xs font-bold text-red-100 mb-0.5 sm:mb-1">
              <span className="truncate">{hud.boss.name}</span>
              <span className="font-num shrink-0 ml-2">
                {hud.boss.hp} / {hud.boss.maxHp}
              </span>
            </div>
            <div className="w-full h-1.5 sm:h-2.5 bg-zinc-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-amber-400 transition-all duration-150"
                style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Kratos God of War Combat & Runics OR Solo-Only 10 Skills Dock (Icon-only & non-redundant in Touch Mode) */}
        {hud.isKratos ? (
          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 pointer-events-auto">
            {!showTouchControls && (
              <>
                {/* Ataque Leve (Desktop only — touch has icon button on right thumb cluster) */}
                <button
                  type="button"
                  {...instantActionProps(() => onKratosLightAttack?.())}
                  className="relative shrink-0 touch-manipulation select-none px-3 h-12 rounded-xl bg-sky-950/85 hover:bg-sky-900/90 backdrop-blur-md border-2 border-sky-400/85 flex items-center gap-1.5 text-sky-100 shadow-lg transition active:scale-95"
                  title={`Ataque Leve (${formatKeyCodeLabel(kb.kratosLight)}) — Golpe rápido corpo a corpo`}
                >
                  <Sword className="w-4 h-4 text-sky-300" />
                  <div className="flex flex-col items-start leading-none">
                    <span className="font-game text-[10px] font-bold">Leve</span>
                    <span className="font-num text-[8px] text-sky-300 font-bold">
                      {formatKeyCodeLabel(kb.kratosLight)}
                    </span>
                  </div>
                </button>

                {/* Ataque Pesado (Desktop only) */}
                <button
                  type="button"
                  {...instantActionProps(() => onKratosHeavyAttack?.())}
                  className="relative shrink-0 touch-manipulation select-none px-3 h-12 rounded-xl bg-amber-950/85 hover:bg-amber-900/90 backdrop-blur-md border-2 border-amber-400/90 flex items-center gap-1.5 text-amber-100 shadow-lg transition active:scale-95"
                  title={`Ataque Pesado (${formatKeyCodeLabel(kb.kratosHeavy)}) — Golpe devastador com impacto e atordoamento`}
                >
                  <Swords className="w-4 h-4 text-amber-300" />
                  <div className="flex flex-col items-start leading-none">
                    <span className="font-game text-[10px] font-bold">Pesado</span>
                    <span className="font-num text-[8px] text-amber-300 font-bold">
                      {formatKeyCodeLabel(kb.kratosHeavy)}
                    </span>
                  </div>
                </button>
              </>
            )}

            {/* 2 Ataques Rúnicos Equipados (r1 Leve, r2 Pesado) + Técnica (r3) + Fúria Espartana (r4) */}
            {kratosRunicUiDefs.map(({ slot, keyHint, icon: Icon }) => {
              const meta = getKratosRunicDef(hud.kratosWeaponId, slot, hud.kratosEquippedRunics);
              const st = hud.kratosRunics?.[slot] ?? { cd: 0, maxCd: meta.cd, active: false };
              const onCd = st.cd > 0;
              const slotKindLabel =
                slot === 'r1' ? 'Rúnico Leve' : slot === 'r2' ? 'Rúnico Pesado' : slot === 'r3' ? 'Técnica' : 'Fúria';
              return (
                <button
                  key={slot}
                  type="button"
                  aria-label={`${slotKindLabel}: ${meta.name}`}
                  {...instantActionProps(() => onUseKratosRunic?.(slot))}
                  className={`relative shrink-0 touch-manipulation select-none ${
                    showTouchControls
                      ? vp.isShortLandscape
                        ? 'w-8 h-8 rounded-lg'
                        : vp.isTablet
                          ? 'w-11 h-11 rounded-xl'
                          : 'w-9 h-9 rounded-xl'
                      : 'w-20 h-12 rounded-xl px-1'
                  } theme-surface backdrop-blur-md border-2 flex flex-col items-center justify-center text-white shadow-lg transition active:scale-95 overflow-hidden ${
                    st.active ? 'ring-2 ring-red-400 animate-pulse' : ''
                  }`}
                  style={{ borderColor: st.active ? '#f87171' : meta.colorCss }}
                  title={`${slotKindLabel}: ${meta.name} (${keyHint}) — ${meta.desc}`}
                >
                  {showTouchControls ? (
                    <>
                      <Icon
                        className={vp.isShortLandscape ? 'w-4 h-4' : 'w-[18px] h-[18px]'}
                        style={{ color: meta.colorCss }}
                      />
                      {st.active && (
                        <div className="absolute inset-0 bg-red-950/75 flex items-center justify-center text-[9px] font-bold font-num text-amber-200">
                          {hud.spartanRageLeft.toFixed(0)}s
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-1">
                        <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: meta.colorCss }} />
                        <span className="font-num text-[9px] font-bold leading-none" style={{ color: meta.colorCss }}>
                          {keyHint}
                        </span>
                      </div>
                      <span className="font-game text-[8px] text-zinc-100 leading-tight truncate max-w-full mt-0.5">
                        {st.active ? `${hud.spartanRageLeft.toFixed(0)}s` : meta.shortName}
                      </span>
                    </>
                  )}
                  {onCd && !st.active && (
                    <div className="absolute inset-0 bg-zinc-950/85 flex items-center justify-center text-[9px] sm:text-[10px] font-bold font-num text-amber-300">
                      {st.cd.toFixed(1)}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ) : !isMp ? (
          <div
            className={
              showTouchControls
                ? vp.isLandscape
                  ? 'grid grid-cols-10 gap-0.5 sm:gap-1 pointer-events-auto'
                  : 'grid grid-cols-5 gap-1.5 pointer-events-auto'
                : vp.isShortLandscape
                  ? 'grid grid-cols-10 gap-0.5 pointer-events-auto'
                  : 'grid grid-cols-10 gap-1 sm:gap-1.5 pointer-events-auto'
            }
          >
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
                  type="button"
                  aria-label={def.name}
                  {...instantActionProps(() => onUseSkill(def.slot))}
                  className={`relative shrink-0 touch-manipulation select-none ${
                    showTouchControls
                      ? vp.isLandscape
                        ? vp.w < 580
                          ? 'w-6 h-6 rounded-md'
                          : 'w-7 h-7 sm:w-8 sm:h-8 rounded-lg'
                        : vp.isTablet
                          ? 'w-11 h-10 rounded-xl'
                          : 'w-9 h-9 rounded-xl'
                      : vp.isShortLandscape
                        ? 'w-8 h-8 rounded-md'
                        : 'w-12 h-12 rounded-xl'
                  } theme-surface backdrop-blur-md border ${vp.isShortLandscape ? 'border' : 'border-2'} ${def.border} flex flex-col items-center justify-center text-white shadow-lg transition active:scale-95 overflow-hidden ${
                    st.active ? 'ring-2 ring-amber-300/90' : ''
                  }`}
                  style={themeUi && !st.active ? { borderColor: themeUi.borderHex } : undefined}
                  title={`${def.name} (${def.keyHint})`}
                >
                  <Icon
                    className={`${
                      showTouchControls && vp.isLandscape
                        ? 'w-3.5 h-3.5'
                        : showTouchControls
                          ? 'w-4 h-4'
                          : vp.isShortLandscape
                            ? 'w-3 h-3'
                            : 'w-4 h-4'
                    } ${def.text}`}
                  />
                  {!showTouchControls && (
                    <span
                      className={`${
                        vp.isShortLandscape ? 'text-[7px]' : 'text-[8px] sm:text-[9px]'
                      } font-bold font-num leading-none mt-0.5 ${def.text}`}
                    >
                      {def.keyHint}
                    </span>
                  )}
                  {(locked || onCd) && (
                    <div className="absolute inset-0 bg-zinc-950/85 flex items-center justify-center text-[8px] sm:text-[9px] font-bold font-num text-amber-300">
                      {locked ? `${st.unlockMeters}m` : `${st.cd.toFixed(1)}`}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* HP & Stage Bar */}
        <div
          className={`w-full theme-surface backdrop-blur-md border rounded-2xl ${
            showTouchControls || vp.isCompact
              ? 'px-2.5 py-1 gap-1'
              : 'px-3.5 py-2 gap-1.5'
          } shadow-xl flex flex-col`}
        >
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 shrink-0">
              <HeartPulse className="w-3.5 h-3.5 text-red-400" />
              <span className="text-[11px] sm:text-xs font-bold font-num text-red-400">
                {hud.hp}
              </span>
            </div>
            <div className="flex-1 h-2 sm:h-2.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-emerald-400 transition-all duration-150"
                style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
              />
            </div>
          </div>
          {!showTouchControls && !vp.isCompact && (
            <div className="flex justify-between items-center text-[11px] font-semibold text-zinc-200 gap-2">
              <span
                className="text-amber-300 truncate"
                style={themeUi ? { color: themeUi.accentHex } : undefined}
              >
                {hud.stageName}
              </span>
              <span className="text-zinc-300 shrink-0 truncate">{hud.nextStageLabel}</span>
            </div>
          )}
          <div className="w-full h-1 sm:h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-150"
              style={{
                width: `${hud.growthPct}%`,
                backgroundImage: themeUi
                  ? `linear-gradient(90deg, ${themeUi.accentHex}, ${themeUi.secondaryHex})`
                  : undefined,
              }}
            />
          </div>
        </div>
      </div>

      {/* Adaptive Responsive Mobile Menu Overlay (Never clips off-screen or overlaps touch buttons) */}
      {vp.isCompact && mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 pointer-events-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`${
              vp.isLandscape ? 'w-[min(95vw,580px)]' : 'w-[min(92vw,370px)]'
            } max-h-[calc(100dvh-16px)] overflow-y-auto overscroll-contain theme-surface backdrop-blur-md border-2 rounded-2xl p-2.5 sm:p-3.5 shadow-2xl flex flex-col gap-2`}
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-zinc-800/90">
              <div className="flex items-center gap-2 min-w-0">
                <Menu className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="font-game text-sm text-white truncate">Menu do Jogo</span>
                <span className="text-[10px] font-num text-sky-300 truncate">{camMeta.shortLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl px-2.5 py-1 text-zinc-200 font-game text-xs flex items-center gap-1 shrink-0 active:scale-95"
              >
                <X className="w-3.5 h-3.5 text-red-400" />
                <span>Fechar</span>
              </button>
            </div>

            <div className={`grid ${vp.isLandscape ? 'grid-cols-2 gap-2.5 items-start' : 'grid-cols-1 gap-2'}`}>
              {/* Column 1: Camera Presets */}
              <div className="bg-zinc-950/65 border border-zinc-800/80 rounded-xl p-2 space-y-1.5">
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleCamera()}
                    className={`flex-1 bg-zinc-900 hover:bg-zinc-800 border rounded-xl px-2 py-1.5 font-game text-[11px] flex items-center justify-between gap-1.5 ${
                      hud.cameraMode === 'first_person'
                        ? 'border-emerald-400 text-emerald-200'
                        : 'border-sky-400/50 text-sky-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Camera className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{camMeta.label}</span>
                    </span>
                    <span className="text-[9px] text-zinc-400 font-num shrink-0">V</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetCamera();
                      setMobileMenuOpen(false);
                    }}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl px-2 py-1.5 text-sky-300 font-game text-[11px] flex items-center gap-1 shrink-0"
                    title="Centralizar Câmera"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Centrar</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {CAMERA_MODE_ORDER.map((mode) => {
                    const m = CAMERA_MODE_META[mode];
                    const active = hud.cameraMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          onSelectCameraMode(mode);
                          setMobileMenuOpen(false);
                        }}
                        className={`rounded-lg px-1.5 py-1.5 text-[10px] font-game border transition truncate ${
                          active
                            ? 'bg-sky-500/25 border-sky-400 text-sky-100 font-bold'
                            : 'bg-zinc-900/90 border-zinc-700/80 text-zinc-300 hover:bg-zinc-800'
                        }`}
                      >
                        {m.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Column 2: Actions, Panels & Audio */}
              <div className="flex flex-col gap-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInventory();
                      setMobileMenuOpen(false);
                    }}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-amber-400/60 rounded-xl px-2.5 py-2 text-amber-200 font-game text-xs flex items-center justify-between gap-1"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Backpack className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span className="truncate">Mochila</span>
                    </span>
                    <span className="font-num font-bold shrink-0">{totalInv}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenSkins();
                      setMobileMenuOpen(false);
                    }}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-emerald-400/60 rounded-xl px-2.5 py-2 text-emerald-200 font-game text-xs flex items-center gap-1.5 truncate"
                  >
                    <Palette className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span className="truncate">{SKIN_CATALOG.length} Skins</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenSettings();
                      setMobileMenuOpen(false);
                    }}
                    className={`bg-zinc-900 hover:bg-zinc-800 border rounded-xl px-2.5 py-2 font-game text-xs flex items-center justify-between gap-1 ${
                      potatoMode
                        ? 'border-emerald-400 text-emerald-200'
                        : 'border-zinc-600 text-zinc-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Settings className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span className="truncate">Configurações</span>
                    </span>
                    {potatoMode && (
                      <span className="bg-emerald-500 text-zinc-950 text-[8px] font-bold px-1 rounded shrink-0">
                        BATATA
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenAdmin();
                      setMobileMenuOpen(false);
                    }}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-rose-400/60 rounded-xl px-2.5 py-2 text-rose-200 font-game text-xs flex items-center justify-between gap-1"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Crown className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="truncate">Admin</span>
                    </span>
                    {freeAdminActive && !hud.adminUnlocked && !hud.ownerUnlocked && (
                      <span className="bg-rose-500 text-white text-[8px] font-bold px-1 rounded shrink-0">
                        FREE!
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenOwner();
                      setMobileMenuOpen(false);
                    }}
                    className={`bg-zinc-900 hover:bg-zinc-800 border border-amber-400/75 rounded-xl px-2.5 py-2 text-amber-200 font-game text-xs flex items-center gap-1.5 truncate ${
                      !(hud.ownerUnlocked && onOpenAdminAbuse) ? 'col-span-2' : ''
                    }`}
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Painel Owner</span>
                  </button>

                  {hud.ownerUnlocked && onOpenAdminAbuse && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAdminAbuse();
                        setMobileMenuOpen(false);
                      }}
                      className="bg-orange-950/75 hover:bg-orange-900 border border-orange-400/80 rounded-xl px-2.5 py-2 text-orange-200 font-game text-xs flex items-center gap-1.5 truncate"
                    >
                      <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      <span className="truncate">Admin Abuse</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleMusic}
                    className={`border rounded-xl py-1.5 text-xs font-game flex items-center justify-center gap-1 ${
                      musicOn
                        ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                    }`}
                  >
                    <Music className="w-3.5 h-3.5" />
                    <span>Música</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className="bg-zinc-900 border border-zinc-700 rounded-xl py-1.5 text-xs font-game text-zinc-200 flex items-center justify-center gap-1"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>Som</span>
                  </button>
                </div>

                {onLeaveRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLeaveRoom();
                    }}
                    className="w-full bg-red-950/70 hover:bg-red-900 border border-red-500/60 rounded-xl px-2.5 py-2 text-red-200 font-game text-xs flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{isMp ? 'Sair da Sala' : 'Voltar ao Menu'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Touch Controls (Icon-Only, Zero Overlap in Both Portrait & Landscape) */}
      {showTouchControls && !mobileMenuOpen && (
        <div
          style={{ opacity: graphicsSettings.hudOpacity }}
          className={`fixed ${
            vp.isLandscape
              ? 'bottom-2 px-2.5 sm:px-4'
              : hud.isKratos
                ? hud.boss.active
                  ? 'bottom-32 px-3'
                  : 'bottom-24 px-3'
                : !isMp
                  ? hud.boss.active
                    ? 'bottom-40 px-3'
                    : 'bottom-32 px-3'
                  : hud.boss.active
                    ? 'bottom-20 px-3'
                    : 'bottom-14 px-3'
          } left-0 w-full flex justify-between items-end z-20 pointer-events-none`}
        >
          {/* Left Movement Joystick */}
          <div
            ref={joyRef}
            style={{
              transform: `scale(${graphicsSettings.touchControlScale})`,
              transformOrigin: 'bottom left',
            }}
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (moveTouchIdRef.current !== null) return;
              const t = e.changedTouches[0];
              if (!t) return;
              moveTouchIdRef.current = t.identifier;
              handleJoystick(t.clientX, t.clientY);
            }}
            onTouchMove={(e) => {
              e.preventDefault();
              for (const t of Array.from(e.changedTouches)) {
                if (t.identifier === moveTouchIdRef.current) handleJoystick(t.clientX, t.clientY);
              }
            }}
            onTouchEnd={(e) => {
              for (const t of Array.from(e.changedTouches)) {
                if (t.identifier === moveTouchIdRef.current) resetJoystick();
              }
            }}
            onTouchCancel={resetJoystick}
            className={`${
              vp.isShortLandscape ? 'w-[72px] h-[72px]' : vp.isTablet ? 'w-28 h-28' : 'w-[88px] h-[88px]'
            } rounded-full bg-zinc-900/60 border-2 border-zinc-300/35 relative pointer-events-auto flex items-center justify-center shadow-lg touch-none`}
          >
            {/* Subtle directional cross cues */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-25">
              <div className="w-px h-3/4 bg-white/60" />
              <div className="absolute h-px w-3/4 bg-white/60" />
            </div>
            <div
              ref={knobRef}
              className={`${
                vp.isShortLandscape ? 'w-8 h-8' : vp.isTablet ? 'w-12 h-12' : 'w-10 h-10'
              } rounded-full bg-zinc-100/90 border-2 border-white shadow-md pointer-events-none relative z-10`}
            />
          </div>

          {/* Right Dual-Action Pad + Compact Icon-Only Action Cluster */}
          <div
            style={{
              transform: `scale(${graphicsSettings.touchControlScale})`,
              transformOrigin: 'bottom right',
            }}
            className="flex flex-col items-end gap-1.5 pointer-events-auto"
          >
            <div
              className={`grid ${
                vp.isShortLandscape ? 'grid-cols-3 gap-1' : 'grid-cols-3 gap-1.5'
              } justify-items-end`}
            >
              {hud.isKratos && (
                <>
                  <button
                    type="button"
                    aria-label="Ataque Leve"
                    title="Ataque Leve"
                    {...instantActionProps(() => onKratosLightAttack?.())}
                    className={`${
                      vp.isShortLandscape ? 'w-8 h-8 rounded-lg' : vp.isTablet ? 'w-11 h-11 rounded-2xl' : 'w-10 h-10 rounded-xl'
                    } bg-sky-950/90 hover:bg-sky-900 border border-sky-400 text-sky-200 shadow-lg flex items-center justify-center active:scale-90 transition touch-manipulation`}
                  >
                    <Sword className={vp.isShortLandscape ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
                  </button>
                  <button
                    type="button"
                    aria-label="Ataque Pesado"
                    title="Ataque Pesado"
                    {...instantActionProps(() => onKratosHeavyAttack?.())}
                    className={`${
                      vp.isShortLandscape ? 'w-8 h-8 rounded-lg' : vp.isTablet ? 'w-11 h-11 rounded-2xl' : 'w-10 h-10 rounded-xl'
                    } bg-amber-950/90 hover:bg-amber-900 border border-amber-400 text-amber-200 shadow-lg flex items-center justify-center active:scale-90 transition touch-manipulation`}
                  >
                    <Swords className={vp.isShortLandscape ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
                  </button>
                  {onKratosSpecial && (
                    <button
                      type="button"
                      aria-label={kratosDef?.throwable ? 'Arremessar Arma' : 'Impacto Divino'}
                      title={kratosDef?.throwable ? 'Arremessar Arma' : 'Impacto Divino'}
                      {...instantActionProps(onKratosSpecial)}
                      className={`${
                        vp.isShortLandscape ? 'w-8 h-8 rounded-lg' : vp.isTablet ? 'w-11 h-11 rounded-2xl' : 'w-10 h-10 rounded-xl'
                      } bg-rose-950/90 hover:bg-rose-900 border border-rose-400 text-rose-200 shadow-lg flex items-center justify-center active:scale-90 transition touch-manipulation`}
                    >
                      <Flame className={vp.isShortLandscape ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
                    </button>
                  )}
                </>
              )}
              <button
                type="button"
                aria-label="Pular"
                title="Pular"
                {...instantActionProps(onJump)}
                className={`${
                  vp.isShortLandscape ? 'w-8 h-8 rounded-lg' : vp.isTablet ? 'w-11 h-11 rounded-2xl' : 'w-10 h-10 rounded-xl'
                } border shadow-lg flex items-center justify-center active:scale-90 transition touch-manipulation ${
                  !hud.playerGrounded
                    ? 'bg-sky-500/45 border-sky-300 text-white'
                    : 'bg-zinc-950/90 border-sky-400/75 text-sky-300'
                }`}
              >
                <ChevronUp className={vp.isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
              </button>
              {isArmed && (
                <>
                  {!hud.cameraMode.startsWith('fixed_') && onToggleAds && !hud.isKratos && (
                    <button
                      type="button"
                      aria-label="Mira / Zoom"
                      title="Mira / Zoom"
                      {...instantActionProps(onToggleAds)}
                      className={`${
                        vp.isShortLandscape ? 'w-8 h-8 rounded-lg' : vp.isTablet ? 'w-11 h-11 rounded-2xl' : 'w-10 h-10 rounded-xl'
                      } relative border shadow-lg flex items-center justify-center active:scale-90 transition touch-manipulation ${
                        hud.adsActive
                          ? 'bg-emerald-500/40 border-emerald-300 text-white'
                          : 'bg-zinc-950/90 border-emerald-500/70 text-emerald-300'
                      }`}
                    >
                      <Crosshair className={vp.isShortLandscape ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
                      {hud.adsActive && (
                        <span className="absolute -top-1 -right-1 bg-emerald-400 text-zinc-950 font-num text-[8px] font-bold px-1 rounded-full leading-tight">
                          {hud.adsZoomMult.toFixed(1)}x
                        </span>
                      )}
                    </button>
                  )}
                  {showStickyDetonator && (
                    <button
                      type="button"
                      aria-label="Detonar Bomba Adesiva C4"
                      title="Detonar C4"
                      {...instantActionProps(() => onDetonateSticky?.())}
                      className={`${
                        vp.isShortLandscape ? 'w-8 h-8 rounded-lg' : vp.isTablet ? 'w-11 h-11 rounded-2xl' : 'w-10 h-10 rounded-xl'
                      } relative border shadow-lg flex items-center justify-center active:scale-90 transition touch-manipulation ${
                        hud.activeStickyCount > 0
                          ? 'bg-orange-600/85 border-orange-300 text-white'
                          : 'bg-zinc-950/85 border-orange-500/45 text-orange-300/75'
                      }`}
                    >
                      <Bomb className={vp.isShortLandscape ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
                      {hud.activeStickyCount > 0 && (
                        <span className="absolute -top-1 -right-1 bg-amber-300 text-zinc-950 font-num text-[8px] font-bold px-1 rounded-full leading-tight">
                          {hud.activeStickyCount}
                        </span>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Roda de Armas"
                    title="Roda de Armas"
                    {...instantActionProps(onToggleWeaponWheel)}
                    className={`${
                      vp.isShortLandscape ? 'w-8 h-8 rounded-lg' : vp.isTablet ? 'w-11 h-11 rounded-2xl' : 'w-10 h-10 rounded-xl'
                    } bg-amber-950/85 hover:bg-amber-900 border border-amber-400 text-amber-200 shadow-lg flex items-center justify-center active:scale-90 transition touch-manipulation`}
                  >
                    <Orbit className={vp.isShortLandscape ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
                  </button>
                  <button
                    type="button"
                    aria-label="Próxima Arma"
                    title="Próxima Arma"
                    {...instantActionProps(onCycleWeapon)}
                    className={`${
                      vp.isShortLandscape ? 'w-8 h-8 rounded-lg' : vp.isTablet ? 'w-11 h-11 rounded-2xl' : 'w-10 h-10 rounded-xl'
                    } bg-zinc-950/90 border border-zinc-500/80 text-zinc-200 shadow-lg flex items-center justify-center active:scale-90 transition touch-manipulation`}
                  >
                    <RefreshCw className={vp.isShortLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                  </button>
                </>
              )}
            </div>
            <div
              ref={aimPadRef}
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (aimTouchIdRef.current !== null) return;
                const t = e.changedTouches[0];
                if (!t) return;
                aimTouchIdRef.current = t.identifier;
                handleAimPad(t.clientX, t.clientY);
                if (!isArmed) {
                  onDashOrFire();
                }
              }}
              onTouchMove={(e) => {
                e.preventDefault();
                for (const t of Array.from(e.changedTouches)) {
                  if (t.identifier === aimTouchIdRef.current) handleAimPad(t.clientX, t.clientY);
                }
              }}
              onTouchEnd={(e) => {
                for (const t of Array.from(e.changedTouches)) {
                  if (t.identifier === aimTouchIdRef.current) resetAimPad();
                }
              }}
              onTouchCancel={resetAimPad}
              onClick={() => {
                if (!aimActiveRef.current) onDashOrFire();
              }}
              className={`${
                vp.isShortLandscape ? 'w-[72px] h-[72px]' : vp.isTablet ? 'w-28 h-28' : 'w-[88px] h-[88px]'
              } rounded-full bg-red-700/80 border-2 border-red-300/90 relative flex items-center justify-center shadow-xl touch-none select-none`}
            >
              <div
                ref={aimKnobRef}
                className={`${
                  vp.isShortLandscape ? 'w-9 h-9' : vp.isTablet ? 'w-14 h-14' : 'w-11 h-11'
                } rounded-full bg-red-500/90 border-2 border-white/90 shadow flex items-center justify-center text-white pointer-events-none`}
              >
                {isArmed ? (
                  hud.isKratos ? (
                    <Flame className={vp.isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
                  ) : (
                    <Crosshair className={vp.isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
                  )
                ) : (
                  <Zap className={vp.isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GTA V Radial Weapon Wheel / Kratos Spartan Wheel */}
      <WeaponWheel
        open={weaponWheelOpen}
        currentWeaponIndex={hud.weaponIndex}
        ownerUnlocked={allowAdminWeapon}
        globalTheme={hud.globalTheme}
        onSelectWeapon={onSelectWeapon}
        onClose={onCloseWeaponWheel}
        isKratos={hud.isKratos}
        kratosWeaponId={hud.kratosWeaponId}
        kratosLevels={hud.kratosLevels}
        onSelectKratosWeapon={onSelectKratosWeapon}
      />
    </>
  );
};


