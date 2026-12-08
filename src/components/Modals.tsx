import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  applySkinToPapaPauRig,
  createPapaPauRig,
  type PapaPauRig,
} from '../game/models';
import {
  createBrushedMetalBumpMap,
  createContactShadowTexture,
  createFabricWeaveBumpMap,
  createLakersJerseyTexture,
  createSkinOrganicBumpMap,
} from '../game/textures';
import {
  ArrowRight,
  Backpack,
  Ban,
  Bomb,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Crown,
  ExternalLink,
  Eye,
  Flame,
  Gamepad2,
  Gauge,
  Globe,
  Keyboard,
  Loader2,
  Lock,
  Megaphone,
  Monitor,
  Music,
  Palette,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  Shield,
  Shuffle,
  Smartphone,
  Sparkles,
  Sun,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  AimAssistStrength,
  CrosshairColorMode,
  CrosshairSize,
  CrosshairStyle,
  DEFAULT_GRAPHICS_SETTINGS,
  DEFAULT_KEYBINDS,
  formatKeyCodeLabel,
  FpsTarget,
  GraphicsSettings,
  isMobileHardware,
  KEYBIND_META,
  KeybindActionId,
  ParticleDensityPreset,
  QualityScale,
  RenderDistancePreset,
  TouchControlsMode,
} from '../game/settings';
import {
  getServerBase,
  hasRemoteServerConfigured,
  isDesktopElectronApp,
  isNativeCapacitorApp,
  type OAuthProviderId,
} from '../game/serverConfig';
import {
  ADMIN_MP_OPTIONS,
  ADMIN_SOLO_OPTIONS,
  AnnouncementAudience,
  OWNER_MP_OPTIONS,
  OWNER_SOLO_OPTIONS,
  PanelOptionDef,
} from '../game/panelActions';
import { getAuthHeaders } from '../game/sessionToken';
import {
  AbuseEventCategory,
  ADMIN_ABUSE_CATEGORIES,
  ADMIN_ABUSE_EVENTS,
  ALL_SKINS_WITH_OWNER,
  type AuthUser,
  buildCustomSkinDef,
  CAMERA_MODE_META,
  CAMERA_MODE_ORDER,
  CameraMode,
  createDefaultKratosEquippedRunics,
  CUSTOM_SKIN_ID,
  type CustomSkinConfig,
  DEFAULT_CUSTOM_SKIN_CONFIG,
  GamePhase,
  getKratosRunicById,
  getKratosWeaponRunicPool,
  getKratosWeaponStats,
  GLOBAL_THEME_EVENTS,
  GlobalThemeId,
  HudSnapshot,
  ITEM_CATALOG,
  KRATOS_WEAPON_ORDER,
  KRATOS_WEAPONS,
  type KratosRunicCategory,
  type KratosWeaponId,
  OWNER_KRATOS_SKINS,
  PHASE_META,
  PublicRoomInfo,
  randomizeCustomSkinConfig,
  RankEntry,
  SKIN_CATALOG,
  SkinBackAccessory,
  SkinBodyVariant,
  SkinCategory,
  SkinDef,
  SkinEyewear,
  SkinFacialHair,
  SkinHairStyle,
  SkinHatStyle,
  SkinHeadgearExtra,
  SkinId,
  SkinMaterialFinish,
  SkinPattern,
  SkinSurfaceStyle,
  SkinUniqueProp,
  SkinWingStyle,
} from '../game/types';
import { KratosWeaponIconSvg } from './weaponIcons';

interface InventoryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onUseItem: (index: number) => void;
  onDropItem: (index: number) => void;
  onSelectKratosWeapon?: (id: KratosWeaponId) => void;
  onUpgradeKratosWeapon?: (id: KratosWeaponId) => boolean;
  onEquipKratosRunic?: (
    weaponId: KratosWeaponId,
    category: KratosRunicCategory,
    runicId: string,
  ) => boolean;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hud,
  onClose,
  onUseItem,
  onDropItem,
  onSelectKratosWeapon,
  onUpgradeKratosWeapon,
  onEquipKratosRunic,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [runicWeaponTab, setRunicWeaponTab] = useState<KratosWeaponId>(hud.kratosWeaponId);
  const [forgeFeedback, setForgeFeedback] = useState<string | null>(null);
  const current = hud.inventory[selectedIdx] ?? null;
  const relicDef = hud.equippedRelic ? ITEM_CATALOG[hud.equippedRelic] : null;
  const isUpgradeMat = current?.type === 'upgrade';

  return (
    <div className="fixed inset-0 bg-zinc-950/76 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 [@media(max-height:520px)]:p-1.5 z-40">
      <div className="max-w-2xl [@media(max-height:520px)]:max-w-3xl w-full max-h-[90dvh] [@media(max-height:520px)]:max-h-[96dvh] flex flex-col theme-surface backdrop-blur-2xl border border-amber-400/45 rounded-2xl p-4 [@media(min-width:640px)_and_(min-height:521px)]:p-6 [@media(max-height:520px)]:p-3 text-white shadow-2xl">
        <div className="flex justify-between items-center gap-2 mb-3 [@media(max-height:520px)]:mb-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Backpack className="w-6 h-6 [@media(max-height:520px)]:w-5 [@media(max-height:520px)]:h-5 text-amber-300 theme-accent-text shrink-0" />
            <div className="min-w-0">
              <h2 className="font-game text-lg [@media(min-width:640px)_and_(min-height:521px)]:text-2xl text-amber-300 theme-accent-text leading-none truncate">
                Mochila do Papa-Pau
              </h2>
              <p className="text-xs text-zinc-400 mt-1 [@media(max-height:520px)]:hidden">
                Selecione um item para usar, equipar ou forjar armas divinas (Atalho: I)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="theme-card hover:brightness-110 border rounded-xl px-3 py-1.5 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1 text-sm [@media(max-height:520px)]:text-xs font-medium flex items-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 [@media(max-height:520px)]:w-3.5 [@media(max-height:520px)]:h-3.5" />
            <span>Fechar</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto pr-1">

        {hud.isKratos && (
          <div className="mb-4 bg-gradient-to-br from-amber-950/60 via-zinc-950/90 to-red-950/50 border-2 border-amber-400/70 rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div>
                <div className="flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span className="font-game text-sm sm:text-base text-amber-300">
                    Arsenal Espartano · Evolução God of War Ragnarök
                  </span>
                </div>
                <p className="text-[11px] text-zinc-300 mt-0.5">
                  Equipe qualquer uma das 4 armas divinas e evolua com itens de forja (chamas e vento).
                </p>
              </div>
              {forgeFeedback && (
                <span className="text-[11px] font-game px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-400/60 text-amber-200">
                  {forgeFeedback}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {KRATOS_WEAPON_ORDER.map((wId) => {
                const lvl = hud.kratosLevels[wId] ?? 1;
                const kStats = getKratosWeaponStats(wId, lvl);
                const def = KRATOS_WEAPONS[wId];
                const isEquipped = hud.kratosWeaponId === wId;
                const matQty =
                  hud.inventory.find((s) => s.id === def.upgradeItemId)?.qty ?? 0;
                const canUpgrade = kStats.nextCost !== null && matQty >= kStats.nextCost;

                return (
                  <div
                    key={wId}
                    className={`rounded-2xl border p-2.5 flex flex-col justify-between gap-2 transition ${
                      isEquipped
                        ? 'bg-zinc-900/95 border-amber-400 shadow-lg'
                        : 'bg-zinc-950/85 border-zinc-700/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-16 h-11 rounded-xl bg-zinc-900 border flex items-center justify-center shrink-0"
                        style={{ borderColor: `${def.colorCss}88` }}
                      >
                        <KratosWeaponIconSvg
                          id={wId}
                          level={lvl}
                          active={isEquipped}
                          className="w-14 h-9"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="font-game text-xs sm:text-sm font-bold truncate"
                            style={{ color: def.glowCss }}
                          >
                            {kStats.levelName}
                          </span>
                          <span className="font-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-amber-300 shrink-0">
                            Nv.{lvl}/{def.maxLevel}
                          </span>
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5 flex flex-wrap gap-x-2">
                          <span>Dano: <strong className="text-zinc-200">{kStats.damage}</strong></span>
                          <span>Área: <strong className="text-zinc-200">{kStats.explosiveRadius.toFixed(1)}m</strong></span>
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">
                          Forja: <span className="text-amber-200 font-semibold">{def.upgradeItemName}</span>{' '}
                          <span className="font-num text-zinc-300">({matQty})</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectKratosWeapon?.(wId)}
                        className={`flex-1 py-1.5 px-2 rounded-xl font-game text-[11px] font-bold transition cursor-pointer ${
                          isEquipped
                            ? 'bg-amber-400 text-zinc-950'
                            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-600'
                        }`}
                      >
                        {isEquipped ? 'Equipada' : 'Equipar'}
                      </button>

                      {kStats.nextCost !== null ? (
                        <button
                          type="button"
                          disabled={!canUpgrade}
                          onClick={() => {
                            const ok = onUpgradeKratosWeapon?.(wId) ?? false;
                            if (ok) {
                              setForgeFeedback(`${def.shortName} evoluída para Nv.${lvl + 1}!`);
                            } else {
                              setForgeFeedback(
                                `Precisa de ${kStats.nextCost}x ${def.upgradeItemName}.`,
                              );
                            }
                          }}
                          className={`flex-1 py-1.5 px-2 rounded-xl font-game text-[11px] font-bold transition ${
                            canUpgrade
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer'
                              : 'bg-zinc-800/80 text-zinc-500 border border-zinc-700/60 cursor-not-allowed'
                          }`}
                        >
                          Evoluir ({kStats.nextCost}x)
                        </button>
                      ) : (
                        <span className="flex-1 py-1.5 px-2 rounded-xl text-center font-game text-[10px] font-bold bg-amber-500/20 border border-amber-400/50 text-amber-200">
                          NÍVEL MÁXIMO
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Ataques Rúnicos por Arma (2 ativos: 1 Leve + 1 Pesado, dentre 10 opções por arma) */}
            {(() => {
              const equippedMap = hud.kratosEquippedRunics ?? createDefaultKratosEquippedRunics();
              const activePair = equippedMap[runicWeaponTab] ?? createDefaultKratosEquippedRunics()[runicWeaponTab];
              const lightPool = getKratosWeaponRunicPool(runicWeaponTab, 'light');
              const heavyPool = getKratosWeaponRunicPool(runicWeaponTab, 'heavy');
              const eqLight = getKratosRunicById(runicWeaponTab, activePair.light) ?? lightPool[0];
              const eqHeavy = getKratosRunicById(runicWeaponTab, activePair.heavy) ?? heavyPool[0];
              const tabWeaponDef = KRATOS_WEAPONS[runicWeaponTab];

              return (
                <div className="mt-3 pt-3 border-t border-amber-500/30">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div>
                      <div className="font-game text-xs sm:text-sm text-amber-200 flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-300" />
                        <span>Ataques Rúnicos · 2 Ativos por Arma (10 Opções)</span>
                      </div>
                      <p className="text-[10px] text-zinc-400">
                        Escolha 1 Rúnico Leve e 1 Rúnico Pesado para equipar em {tabWeaponDef.name}.
                      </p>
                    </div>
                  </div>

                  {/* Seletor de arma para configurar Rúnicos */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2.5">
                    {KRATOS_WEAPON_ORDER.map((wId) => {
                      const wDef = KRATOS_WEAPONS[wId];
                      const activeTab = runicWeaponTab === wId;
                      return (
                        <button
                          key={wId}
                          type="button"
                          onClick={() => setRunicWeaponTab(wId)}
                          className={`px-2 py-1.5 rounded-xl border text-[11px] font-game transition truncate cursor-pointer ${
                            activeTab
                              ? 'bg-zinc-800 border-amber-400 text-amber-200 font-bold shadow'
                              : 'bg-zinc-950/75 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {wDef.shortName}
                        </button>
                      );
                    })}
                  </div>

                  {/* Resumo dos 2 Slots Ativos */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2.5 text-[11px]">
                    <div className="rounded-xl bg-sky-950/45 border border-sky-400/50 px-2.5 py-1.5">
                      <div className="text-[9px] uppercase tracking-wider text-sky-300 font-bold">
                        Ativo 1 · Ataque Rúnico Leve
                      </div>
                      <div className="font-game text-xs text-white truncate">
                        {eqLight?.name}
                      </div>
                    </div>
                    <div className="rounded-xl bg-amber-950/45 border border-amber-400/50 px-2.5 py-1.5">
                      <div className="text-[9px] uppercase tracking-wider text-amber-300 font-bold">
                        Ativo 2 · Ataque Rúnico Pesado
                      </div>
                      <div className="font-game text-xs text-white truncate">
                        {eqHeavy?.name}
                      </div>
                    </div>
                  </div>

                  {/* 5 Leves + 5 Pesados = 10 Opções para esta arma */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Coluna Leve */}
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-game font-bold text-sky-300 uppercase tracking-wider">
                        Ataques Rúnicos Leves (5)
                      </div>
                      {lightPool.map((opt) => {
                        const equipped = activePair.light === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              const ok = onEquipKratosRunic?.(runicWeaponTab, 'light', opt.id);
                              if (ok) {
                                setForgeFeedback(`Rúnico Leve equipado em ${tabWeaponDef.shortName}: ${opt.name}`);
                              }
                            }}
                            className={`w-full text-left rounded-xl border p-2 transition cursor-pointer ${
                              equipped
                                ? 'bg-sky-950/70 border-sky-400 shadow'
                                : 'bg-zinc-950/80 border-zinc-800 hover:border-zinc-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-game text-[11px] font-bold text-sky-200 truncate">
                                {opt.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="font-num text-[9px] text-zinc-400">{opt.cd.toFixed(1)}s</span>
                                {equipped && (
                                  <span className="px-1.5 py-0.5 rounded bg-sky-400 text-zinc-950 font-game text-[9px] font-bold">
                                    ATIVO
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-[10px] text-zinc-400 leading-snug mt-0.5">{opt.desc}</p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Coluna Pesado */}
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-game font-bold text-amber-300 uppercase tracking-wider">
                        Ataques Rúnicos Pesados (5)
                      </div>
                      {heavyPool.map((opt) => {
                        const equipped = activePair.heavy === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              const ok = onEquipKratosRunic?.(runicWeaponTab, 'heavy', opt.id);
                              if (ok) {
                                setForgeFeedback(`Rúnico Pesado equipado em ${tabWeaponDef.shortName}: ${opt.name}`);
                              }
                            }}
                            className={`w-full text-left rounded-xl border p-2 transition cursor-pointer ${
                              equipped
                                ? 'bg-amber-950/70 border-amber-400 shadow'
                                : 'bg-zinc-950/80 border-zinc-800 hover:border-zinc-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-game text-[11px] font-bold text-amber-200 truncate">
                                {opt.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="font-num text-[9px] text-zinc-400">{opt.cd.toFixed(1)}s</span>
                                {equipped && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-zinc-950 font-game text-[9px] font-bold">
                                    ATIVO
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-[10px] text-zinc-400 leading-snug mt-0.5">{opt.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 [@media(max-height:520px)]:gap-2 mb-3 [@media(max-height:520px)]:mb-2 text-xs">
          <div className="theme-card border rounded-2xl [@media(max-height:520px)]:rounded-xl p-2.5 [@media(min-width:640px)_and_(min-height:521px)]:p-3 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1.5 flex [@media(max-height:520px)]:items-center [@media(max-height:520px)]:justify-between flex-col [@media(max-height:520px)]:flex-row gap-1">
            <div className="text-zinc-400 font-semibold [@media(max-height:520px)]:text-[11px]">Relíquia Equipada</div>
            <div className="font-game text-sm [@media(max-height:520px)]:text-xs text-emerald-300 theme-secondary-text">
              {relicDef ? relicDef.name : 'Nenhuma'}
            </div>
          </div>
          <div className="theme-card border rounded-2xl [@media(max-height:520px)]:rounded-xl p-2.5 [@media(min-width:640px)_and_(min-height:521px)]:p-3 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1.5 flex [@media(max-height:520px)]:items-center [@media(max-height:520px)]:justify-between flex-col [@media(max-height:520px)]:flex-row gap-1">
            <div className="text-zinc-400 font-semibold [@media(max-height:520px)]:text-[11px]">Capacidade</div>
            <div className="font-num text-sm [@media(max-height:520px)]:text-xs font-bold text-amber-300 theme-accent-text">
              {hud.inventory.length} / 12 Slots
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 [@media(max-height:520px)]:grid-cols-6 gap-2 [@media(max-height:520px)]:gap-1.5 pb-1">
          {Array.from({ length: 12 }).map((_, i) => {
            const slot = hud.inventory[i];
            const isSelected = i === selectedIdx && Boolean(slot);
            const isEq = slot && hud.equippedRelic === slot.id;
            return (
              <button
                key={i}
                disabled={!slot}
                onClick={() => setSelectedIdx(i)}
                className={`relative h-[68px] [@media(min-width:640px)_and_(min-height:521px)]:h-20 [@media(max-height:520px)]:h-14 rounded-2xl [@media(max-height:520px)]:rounded-xl border-2 flex flex-col items-center justify-center p-1.5 [@media(min-width:640px)_and_(min-height:521px)]:p-2 transition ${
                  slot
                    ? isSelected
                      ? 'bg-amber-950/60 border-amber-400'
                      : 'bg-zinc-950 border-zinc-700 hover:border-zinc-500'
                    : 'bg-zinc-950/40 border-zinc-800/60 cursor-default'
                }`}
              >
                {slot ? (
                  <>
                    <div
                      className="w-3.5 h-3.5 [@media(max-height:520px)]:w-2.5 [@media(max-height:520px)]:h-2.5 rounded-sm mb-1 [@media(max-height:520px)]:mb-0.5"
                      style={{ backgroundColor: slot.accent }}
                    />
                    <span className="text-[11px] [@media(max-height:520px)]:text-[10px] font-semibold text-zinc-100 truncate w-full text-center leading-tight">
                      {slot.name}
                    </span>
                    <span className="absolute top-1 right-1.5 text-[10px] [@media(max-height:520px)]:text-[9px] font-num font-bold text-amber-300">
                      x{slot.qty}
                    </span>
                    {isEq && (
                      <span className="absolute top-1 left-1.5 text-[9px] bg-emerald-500 text-zinc-950 font-bold px-1 rounded">
                        EQ
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-zinc-700 text-xs [@media(max-height:520px)]:text-[11px]">Vazio</span>
                )}
              </button>
            );
          })}
        </div>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl [@media(max-height:520px)]:rounded-xl p-3 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-2 mt-3 [@media(max-height:520px)]:mt-2 flex flex-col sm:flex-row items-center justify-between gap-2.5 [@media(max-height:520px)]:gap-2 shrink-0">
          <div className="text-center sm:text-left min-w-0">
            <div className="font-game text-sm [@media(min-width:640px)_and_(min-height:521px)]:text-base text-amber-300 truncate">
              {current ? `${current.name} (x${current.qty})` : 'Nenhum item selecionado'}
            </div>
            <div className="text-xs [@media(max-height:520px)]:text-[11px] text-zinc-300 mt-0.5 truncate">
              {current
                ? current.desc
                : 'Colete caixas brilhantes no mapa ao derrotar inimigos.'}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              disabled={!current || isUpgradeMat}
              title={
                isUpgradeMat
                  ? 'Use este material no painel Arsenal Espartano acima para evoluir as armas de Kratos.'
                  : undefined
              }
              onClick={() => onUseItem(selectedIdx)}
              className="bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 hover:bg-emerald-400 text-zinc-950 font-game font-bold text-xs sm:text-sm px-4 py-2 [@media(max-height:520px)]:py-1.5 rounded-xl transition cursor-pointer disabled:cursor-not-allowed"
            >
              {isUpgradeMat
                ? 'Material de Forja'
                : current?.type === 'relic'
                  ? 'Equipar'
                  : 'Usar'}
            </button>
            <button
              disabled={!current}
              onClick={() => onDropItem(selectedIdx)}
              className="bg-red-900/80 disabled:bg-zinc-800 disabled:text-zinc-500 hover:bg-red-800 text-red-100 font-game font-bold text-xs sm:text-sm px-3 py-2 [@media(max-height:520px)]:py-1.5 rounded-xl transition cursor-pointer disabled:cursor-not-allowed"
            >
              Descartar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function isOptionActive(opt: PanelOptionDef, hud: HudSnapshot): boolean {
  if (opt.id === 'adm_m_vis_public' || opt.id === 'own_m_vis_public') {
    return hud.multiplayer.mode === 'multiplayer' && hud.multiplayer.visibility === 'public';
  }
  if (opt.id === 'adm_m_vis_private' || opt.id === 'own_m_vis_private') {
    return hud.multiplayer.mode === 'multiplayer' && hud.multiplayer.visibility === 'private';
  }
  if (opt.id === 'own_m_tier_especial') return hud.multiplayer.roomTier === 'especial';
  if (opt.id === 'own_m_tier_vip') return hud.multiplayer.roomTier === 'vip';
  if (opt.id === 'own_m_tier_evento') return hud.multiplayer.roomTier === 'evento';
  if (opt.id === 'own_m_tier_normal') return hud.multiplayer.roomTier === 'normal';

  const key = opt.toggleKey;
  if (!key) return false;
  switch (key) {
    case 'pvpDisabled':
      return !hud.multiplayer.pvpEnabled;
    case 'roomLocked':
      return hud.multiplayer.roomLocked;
    case 'slowChat':
      return hud.multiplayer.slowChat;
    case 'fastRespawn':
      return hud.multiplayer.fastRespawn;
    case 'speedArena':
      return hud.multiplayer.speedArena;
    case 'lowGravity':
      return hud.multiplayer.mode === 'multiplayer'
        ? hud.multiplayer.lowGravity
        : hud.lowGravity;
    case 'vampirePvp':
      return hud.multiplayer.vampirePvp;
    case 'chatMutedAll':
      return hud.multiplayer.chatMutedAll;
    case 'godMode':
      return hud.godMode;
    case 'oneHitKill':
      return hud.oneHitKill;
    case 'superDamage':
      return hud.superDamage;
    case 'megaMagnet':
      return hud.megaMagnet;
    case 'infiniteFury':
      return hud.infiniteFury;
    case 'infiniteShield':
      return hud.infiniteShield;
    case 'skillsAllUnlocked':
      return hud.skillsAllUnlocked;
    case 'autoAim':
      return hud.autoAim;
    case 'vampireMode':
      return hud.vampireMode;
    case 'giantBite':
      return hud.giantBite;
    case 'unlimitedDash':
      return hud.unlimitedDash;
    case 'weaponsPhase1':
      return hud.weaponsPhase1;
    case 'speedBoost':
      return hud.speedBoost;
    default:
      return Boolean(hud.panelToggles[key]);
  }
}

interface OptionCatalogGridProps {
  options: PanelOptionDef[];
  hud: HudSnapshot;
  accent: 'rose' | 'amber' | 'emerald';
  hasTargetSelected?: boolean;
  disabledAll?: boolean;
  onTrigger: (opt: PanelOptionDef) => void;
}

const OptionCatalogGrid: React.FC<OptionCatalogGridProps> = ({
  options,
  hud,
  accent,
  hasTargetSelected = true,
  disabledAll = false,
  onTrigger,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of options) {
      counts.set(o.category, (counts.get(o.category) ?? 0) + 1);
    }
    return [
      { name: 'Todas', count: options.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({ name, count })),
    ];
  }, [options]);

  const activeTotalCount = useMemo(
    () => options.reduce((acc, opt) => acc + (isOptionActive(opt, hud) ? 1 : 0), 0),
    [options, hud],
  );

  const indexedOptions = useMemo(
    () => options.map((opt, idx) => ({ opt, num: idx + 1 })),
    [options],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return indexedOptions.filter(({ opt, num }) => {
      if (selectedCategory !== 'Todas' && opt.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        opt.label.toLowerCase().includes(q) ||
        opt.desc.toLowerCase().includes(q) ||
        opt.category.toLowerCase().includes(q) ||
        String(num) === q
      );
    });
  }, [indexedOptions, selectedCategory, search]);

  const activePillClass =
    accent === 'amber'
      ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
      : accent === 'emerald'
        ? 'bg-emerald-500 text-zinc-950 font-bold border-emerald-400'
        : 'bg-rose-500 text-white font-bold border-rose-400';

  const activeCardClass =
    accent === 'amber'
      ? 'bg-amber-500/18 border-amber-400/80 text-amber-100'
      : 'bg-emerald-500/18 border-emerald-400/80 text-emerald-100';

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Buscar entre ${options.length} opções (nome, número ou categoria)...`}
            className="w-full bg-zinc-950/75 border border-white/15 focus:border-amber-400 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white outline-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2 shrink-0">
          {activeTotalCount > 0 && (
            <span className="text-[10px] font-num font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
              {activeTotalCount} ativos
            </span>
          )}
          <span className="text-[11px] font-num text-zinc-400">
            {filtered.length}/{options.length}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        {categories.map((cat) => (
          <button
            key={cat.name}
            type="button"
            onClick={() => setSelectedCategory(cat.name)}
            className={`px-2 py-1 rounded-lg border text-[11px] font-game transition cursor-pointer whitespace-nowrap shrink-0 ${
              selectedCategory === cat.name
                ? activePillClass
                : 'bg-zinc-950/65 border-white/10 text-zinc-300 hover:border-white/25'
            }`}
          >
            {cat.name} <span className="font-num opacity-75">({cat.count})</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {filtered.map(({ opt, num }) => {
          const active = isOptionActive(opt, hud);
          const needsTarget = Boolean(opt.requiresTarget) && !hasTargetSelected;
          const isDisabled = disabledAll || needsTarget;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={isDisabled}
              onClick={() => onTrigger(opt)}
              className={`text-left rounded-xl border px-2.5 py-2 transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex flex-col justify-between gap-0.5 ${
                active
                  ? activeCardClass
                  : 'bg-zinc-950/65 hover:bg-zinc-900/90 border-white/10 hover:border-white/25 text-zinc-100'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-game text-xs leading-tight truncate">
                  <span className="font-num text-zinc-400 mr-1">#{num}</span>
                  {opt.label}
                </span>
                {active ? (
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 shrink-0">
                    ATIVO
                  </span>
                ) : opt.requiresTarget ? (
                  <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-zinc-800 text-amber-300 border border-zinc-700 shrink-0">
                    Alvo
                  </span>
                ) : (
                  <span className="text-[9px] text-zinc-500 shrink-0">{opt.category}</span>
                )}
              </div>
              <div className="text-[10px] text-zinc-400 leading-snug line-clamp-1">
                {needsTarget ? 'Selecione um jogador alvo acima para usar.' : opt.desc}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface AdminModalProps {
  unlocked: boolean;
  hud: HudSnapshot;
  playerNick: string;
  onClaimAdmin: (password: string) => Promise<{ ok: boolean; error?: string }>;
  onClose: () => void;
  onRunSoloAction: (actionId: string) => void;
  onRunMpAction: (actionId: string, targetId?: string) => void;
  onSetSize: (meters: number) => void;
  onClearNetError?: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  unlocked,
  hud,
  playerNick,
  onClaimAdmin,
  onClose,
  onRunSoloAction,
  onRunMpAction,
  onSetSize,
  onClearNetError,
}) => {
  const isMp = hud.multiplayer.mode === 'multiplayer';
  const freeAdminActive = Boolean(isMp && hud.multiplayer.freeAdminActive);
  const isPermanentAdmin = unlocked || hud.adminUnlocked;
  const isAdminReady = isPermanentAdmin || freeAdminActive;
  const [pwd, setPwd] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);

  const [tab, setTab] = useState<'solo' | 'multiplayer'>(isMp ? 'multiplayer' : 'solo');
  const [sizeInput, setSizeInput] = useState(String(Math.min(80, Math.round(hud.meters))));
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (selectedTargetId && !hud.multiplayer.leaderboard.some((p) => p.id === selectedTargetId)) {
      setSelectedTargetId('');
    }
  }, [hud.multiplayer.leaderboard, selectedTargetId]);

  const tryClaim = async () => {
    setClaimBusy(true);
    setClaimError(null);
    const result = await onClaimAdmin(pwd);
    setClaimBusy(false);
    if (!result.ok) {
      setClaimError(result.error || 'Acesso negado.');
    } else {
      setPwd('');
    }
  };

  return (
    <div className="fixed inset-0 bg-zinc-950/76 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 z-40">
      <div className="max-w-3xl w-full max-h-[92dvh] flex flex-col theme-surface backdrop-blur-2xl border border-rose-500/55 rounded-2xl p-4 sm:p-5 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-3 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-400/45 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-rose-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-game text-lg sm:text-2xl text-rose-400 leading-none truncate">
                Painel Admin · {ADMIN_SOLO_OPTIONS.length + ADMIN_MP_OPTIONS.length} Opções
              </h2>
              <p className="text-[11px] text-zinc-400 mt-1 truncate">
                {isMp
                  ? `Sala ${hud.multiplayer.roomCode} · ${ADMIN_SOLO_OPTIONS.length} Solo + ${ADMIN_MP_OPTIONS.length} MP`
                  : `Conta: ${playerNick || 'Papa-Pau'} · Atalhos rápidos e moderação`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="theme-card hover:brightness-110 border rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Fechar</span>
          </button>
        </div>

        {!isAdminReady ? (
          <div className="theme-card border rounded-2xl p-4 space-y-3">
            <div className="text-xs text-zinc-300 leading-relaxed">
              O nick <span className="font-bold text-amber-300">{playerNick || 'atual'}</span> não
              está na lista de Admins comuns. Somente um <strong className="text-amber-300">Owner (Dono)</strong> pode
              adicioná-lo, ou aguarde um evento <strong className="text-rose-300">Free Admin</strong> na sala, ou insira a
              chave de Admin abaixo.
            </div>
            <input
              type="password"
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') tryClaim();
              }}
              placeholder="Chave Admin do servidor"
              className="w-full bg-zinc-900 border border-zinc-600 rounded-xl px-3 py-2.5 text-center text-sm tracking-wide text-amber-300 font-bold focus:outline-none focus:border-rose-400"
            />
            {claimError && (
              <div className="text-xs text-red-400 font-bold text-center">{claimError}</div>
            )}
            <button
              onClick={tryClaim}
              disabled={claimBusy}
              className="btn-arcade w-full py-2.5 rounded-xl font-game text-base text-zinc-950 font-bold disabled:opacity-60 cursor-pointer"
            >
              {claimBusy ? 'Verificando...' : 'Ativar Painel Admin'}
            </button>
          </div>
        ) : (
          <>
            {freeAdminActive && !isPermanentAdmin && (
              <div className="mb-2.5 bg-rose-950/75 border border-rose-400/75 rounded-xl px-3 py-2 text-xs text-rose-100 font-semibold flex items-center justify-between gap-2 shrink-0">
                <span className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>FREE ADMIN ATIVO! Painel Admin Multiplayer liberado temporariamente na sala.</span>
                </span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 mb-3 shrink-0">
              <button
                onClick={() => setTab('solo')}
                className={`py-2 px-2 rounded-xl font-game text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                  tab === 'solo'
                    ? 'bg-rose-500 text-white shadow'
                    : 'bg-zinc-900/80 border border-white/10 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>Solo ({ADMIN_SOLO_OPTIONS.length})</span>
              </button>
              <button
                onClick={() => setTab('multiplayer')}
                className={`py-2 px-2 rounded-xl font-game text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                  tab === 'multiplayer'
                    ? 'bg-emerald-500 text-zinc-950 font-bold shadow'
                    : 'bg-zinc-900/80 border border-white/10 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Multiplayer ({ADMIN_MP_OPTIONS.length})</span>
              </button>
            </div>

            {isMp && hud.multiplayer.error && (
              <div className="mb-2 bg-red-950/85 border border-red-500/75 rounded-xl px-3 py-1.5 text-xs text-red-200 font-semibold flex items-center justify-between shrink-0 gap-2">
                <span>{hud.multiplayer.error}</span>
                {onClearNetError && (
                  <button onClick={onClearNetError} className="text-red-300 hover:text-white cursor-pointer shrink-0">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {feedback && (
              <div className="mb-2 bg-zinc-950 border border-emerald-500/50 rounded-xl px-3 py-1.5 text-xs text-emerald-300 font-semibold flex items-center justify-between shrink-0">
                <span>{feedback}</span>
                <button onClick={() => setFeedback(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              {tab === 'solo' ? (
                <>
                  {isMp && (
                    <div className="bg-zinc-950 border border-amber-500/40 rounded-2xl p-3 text-xs text-amber-200 font-semibold">
                      Você está em uma sala Multiplayer. As 70 opções Solo ficam ativas quando jogar no Modo Solo.
                    </div>
                  )}

                  {/* Balanced Solo Size Cap (max 80m) */}
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-rose-300">
                      <span>Tamanho Moderado Admin (1m até 80m)</span>
                      <span className="font-num text-zinc-400">Atual: {hud.meters.toFixed(1)}m</span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step="1"
                        min="1"
                        max="80"
                        disabled={isMp}
                        value={sizeInput}
                        onChange={(e) => setSizeInput(e.target.value)}
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-sm font-num font-bold text-amber-300 outline-none disabled:opacity-45"
                      />
                      <button
                        disabled={isMp}
                        onClick={() => {
                          const v = Math.min(80, Math.max(1, parseFloat(sizeInput) || 1));
                          setSizeInput(String(v));
                          onSetSize(v);
                        }}
                        className="bg-rose-500 hover:bg-rose-400 disabled:opacity-45 text-white font-game text-xs px-3.5 py-1.5 rounded-xl cursor-pointer"
                      >
                        Aplicar
                      </button>
                      {[1, 20, 50, 80].map((v) => (
                        <button
                          key={v}
                          disabled={isMp}
                          onClick={() => {
                            setSizeInput(String(v));
                            onSetSize(v);
                          }}
                          className="hidden sm:inline-flex bg-zinc-800 hover:bg-zinc-700 disabled:opacity-45 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs font-num text-zinc-200 cursor-pointer"
                        >
                          {v}m
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick Actions Strip (Solo) */}
                  <div className="bg-zinc-950/70 border border-white/10 rounded-xl p-2.5">
                    <div className="text-[10px] font-game uppercase tracking-wider text-zinc-400 mb-1.5">
                      Atalhos Rápidos · Solo
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'adm_s_equip_sticky', label: 'Equipar C4' },
                        { id: 'adm_s_detonate_c4', label: 'Detonar C4' },
                        { id: 'adm_s_equip_molotov', label: 'Molotov' },
                        { id: 'adm_s_clear_hazards', label: 'Limpar Explosivos' },
                        { id: 'adm_s_god', label: 'Modo Deus' },
                        { id: 'adm_s_speed', label: 'Super Vel.' },
                      ].map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          disabled={isMp}
                          onClick={() => {
                            onRunSoloAction(q.id);
                            setFeedback(`Atalho Solo: ${q.label}`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-[11px] font-game cursor-pointer disabled:opacity-45 whitespace-nowrap shrink-0"
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <OptionCatalogGrid
                    options={ADMIN_SOLO_OPTIONS}
                    hud={hud}
                    accent="rose"
                    disabledAll={isMp}
                    onTrigger={(opt) => {
                      onRunSoloAction(opt.id);
                      setFeedback(`Solo Admin: ${opt.label}`);
                    }}
                  />
                </>
              ) : !isMp ? (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 text-center space-y-2">
                  <Users className="w-8 h-8 text-emerald-400 mx-auto" />
                  <div className="font-game text-base text-amber-300">
                    Entre em uma Sala Multiplayer
                  </div>
                  <p className="text-xs text-zinc-400">
                    As 70 opções de moderação, eventos justos e kits de armas ficam liberadas dentro de uma arena online.
                  </p>
                </div>
              ) : (
                <>
                  {/* Target Player Picker (Owners Protected) */}
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-emerald-300">
                        Jogador Alvo ({hud.multiplayer.leaderboard.length} na sala {hud.multiplayer.roomCode})
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        Admins não podem afetar Owners
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {hud.multiplayer.leaderboard.map((p) => {
                        const isOwnerTarget = Boolean(p.isOwner);
                        const isMe = p.id === hud.multiplayer.playerId;
                        const selected = selectedTargetId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            disabled={isOwnerTarget}
                            onClick={() => setSelectedTargetId(selected ? '' : p.id)}
                            className={`px-2.5 py-1 rounded-xl border text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                              selected
                                ? 'bg-emerald-500/20 border-emerald-400 text-white font-bold'
                                : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-zinc-500'
                            }`}
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: p.colorCss }}
                            />
                            <span>{p.name}</span>
                            {isMe && (
                              <span className="text-[9px] font-bold text-sky-300 bg-sky-500/20 px-1 rounded">
                                Você
                              </span>
                            )}
                            <span className="font-num text-[10px] text-zinc-400">
                              {p.meters.toFixed(0)}m
                            </span>
                            {isOwnerTarget && (
                              <span className="text-[9px] font-bold text-amber-300 bg-amber-500/20 px-1 rounded">
                                OWNER
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Actions Strip (MP) */}
                  <div className="bg-zinc-950/70 border border-white/10 rounded-xl p-2.5">
                    <div className="text-[10px] font-game uppercase tracking-wider text-zinc-400 mb-1.5">
                      Atalhos Rápidos · Sala
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'adm_m_truce', label: 'Alternar Trégua' },
                        { id: 'adm_m_all_sticky', label: 'Guerra de C4' },
                        { id: 'adm_m_all_throwables', label: 'Sortear Granadas' },
                        { id: 'adm_m_heal_all', label: 'Curar Todos' },
                        { id: 'adm_m_loot_rain', label: 'Chuva de Loot' },
                      ].map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            onClearNetError?.();
                            onRunMpAction(q.id);
                            setFeedback(`Atalho MP: ${q.label}`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-[11px] font-game cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <OptionCatalogGrid
                    options={ADMIN_MP_OPTIONS}
                    hud={hud}
                    accent="emerald"
                    hasTargetSelected={Boolean(selectedTargetId)}
                    onTrigger={(opt) => {
                      onClearNetError?.();
                      onRunMpAction(opt.id, selectedTargetId || undefined);
                      setFeedback(`Admin MP: ${opt.label}`);
                    }}
                  />
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface OwnerModalProps {
  unlocked: boolean;
  isSuperOwner?: boolean;
  hud: HudSnapshot;
  playerNick: string;
  serverBase: string;
  onClaimOwner: (password: string) => Promise<{ ok: boolean; error?: string }>;
  onListsChanged: () => Promise<void>;
  onClose: () => void;
  onRunSoloAction: (actionId: string) => void;
  onRunMpAction: (actionId: string, targetId?: string) => void;
  onSetSize: (meters: number) => void;
  onJumpPhase: (phase: GamePhase) => void;
  onRoomAnnounce: (text: string) => void;
  onClearNetError?: () => void;
}

const ALL_PHASES: GamePhase[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
];

export const OwnerModal: React.FC<OwnerModalProps> = ({
  unlocked,
  isSuperOwner = false,
  hud,
  playerNick,
  serverBase,
  onClaimOwner,
  onListsChanged,
  onClose,
  onRunSoloAction,
  onRunMpAction,
  onSetSize,
  onJumpPhase,
  onRoomAnnounce,
  onClearNetError,
}) => {
  const isMp = hud.multiplayer.mode === 'multiplayer';
  const isOwnerReady = unlocked || hud.ownerUnlocked;

  const [pwd, setPwd] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);

  const [tab, setTab] = useState<'solo' | 'multiplayer' | 'global'>(
    isMp ? 'multiplayer' : 'solo',
  );
  const [sizeInput, setSizeInput] = useState(String(Math.round(hud.meters)));
  const [selectedPhase, setSelectedPhase] = useState<GamePhase>(hud.phase);
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [roomAnnounceText, setRoomAnnounceText] = useState('');

  // Owner & Admin roster state
  const [ownerNicks, setOwnerNicks] = useState<string[]>([]);
  const [newOwnerNick, setNewOwnerNick] = useState('');
  const [ownerListMsg, setOwnerListMsg] = useState<string | null>(null);

  const [adminNicks, setAdminNicks] = useState<string[]>([]);
  const [newAdminNick, setNewAdminNick] = useState('');
  const [adminListMsg, setAdminListMsg] = useState<string | null>(null);

  const loadLists = useCallback(async () => {
    if (!isOwnerReady) return;
    try {
      const [resOwners, resAdmins] = await Promise.all([
        fetch(`${serverBase}/api/owner/list`, { credentials: 'include', headers: getAuthHeaders() }),
        fetch(`${serverBase}/api/admin/list`, { credentials: 'include', headers: getAuthHeaders() }),
      ]);
      if (resOwners.ok) {
        const d1 = await resOwners.json();
        if (Array.isArray(d1.ownerNicks)) setOwnerNicks(d1.ownerNicks);
      }
      if (resAdmins.ok) {
        const d2 = await resAdmins.json();
        if (Array.isArray(d2.adminNicks)) setAdminNicks(d2.adminNicks);
      }
    } catch {
      // Ignore offline fetch failure
    }
  }, [isOwnerReady, serverBase]);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  useEffect(() => {
    if (selectedTargetId && !hud.multiplayer.leaderboard.some((p) => p.id === selectedTargetId)) {
      setSelectedTargetId('');
    }
  }, [hud.multiplayer.leaderboard, selectedTargetId]);

  const tryClaimOwner = async () => {
    setClaimBusy(true);
    setClaimError(null);
    const result = await onClaimOwner(pwd);
    setClaimBusy(false);
    if (!result.ok) {
      setClaimError(result.error || 'Chave Owner incorreta.');
    } else {
      setPwd('');
    }
  };

  const handleOwnerListAction = async (action: 'add' | 'remove', nick: string) => {
    const clean = nick.trim();
    if (!clean) return;
    setOwnerListMsg(null);
    try {
      const res = await fetch(`${serverBase}/api/owner/list`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        }),
        body: JSON.stringify({ action, nick: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOwnerListMsg(data.error || 'Erro ao atualizar lista de donos.');
        return;
      }
      if (Array.isArray(data.ownerNicks)) setOwnerNicks(data.ownerNicks);
      if (action === 'add') setNewOwnerNick('');
      await onListsChanged();
    } catch {
      setOwnerListMsg('Erro de conexão com o servidor.');
    }
  };

  const handleAdminListAction = async (action: 'add' | 'remove', nick: string) => {
    const clean = nick.trim();
    if (!clean) return;
    setAdminListMsg(null);
    try {
      const res = await fetch(`${serverBase}/api/admin/list`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        }),
        body: JSON.stringify({ action, nick: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminListMsg(data.error || 'Erro ao atualizar lista de admins.');
        return;
      }
      if (Array.isArray(data.adminNicks)) setAdminNicks(data.adminNicks);
      if (action === 'add') setNewAdminNick('');
      await onListsChanged();
    } catch {
      setAdminListMsg('Erro de conexão com o servidor.');
    }
  };

  return (
    <div className="fixed inset-0 bg-zinc-950/76 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 z-40">
      <div className="max-w-3xl w-full max-h-[92dvh] flex flex-col theme-surface backdrop-blur-2xl border border-amber-400/55 rounded-2xl p-4 sm:p-5 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-3 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-amber-300 theme-accent-text" />
            </div>
            <div className="min-w-0">
              <h2 className="font-game text-lg sm:text-2xl text-amber-300 theme-accent-text leading-none truncate">
                Painel Owner · {OWNER_SOLO_OPTIONS.length + OWNER_MP_OPTIONS.length} Opções Supremas
              </h2>
              <p className="text-[11px] text-zinc-400 mt-1 truncate">
                {isMp
                  ? `Dono: ${playerNick} · Sala ${hud.multiplayer.roomCode} (${hud.multiplayer.roomTier.toUpperCase()})`
                  : `Exclusivo dos Donos · ${OWNER_SOLO_OPTIONS.length} Solo + ${OWNER_MP_OPTIONS.length} MP + Gestão`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="theme-card hover:brightness-110 border rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Fechar</span>
          </button>
        </div>

        {!isOwnerReady ? (
          <div className="theme-card border rounded-2xl p-4 space-y-3">
            <div className="text-xs text-zinc-200 leading-relaxed">
              A conta <span className="font-bold text-amber-300">{playerNick || 'atual'}</span> não
              está registrada como <strong className="text-amber-300">Owner (Dono)</strong>. Peça a um
              Owner (ou ao Owner Geral <strong className="text-amber-200">PapadorMaster</strong>) para
              adicioná-lo, ou digite a chave de Owner configurada no servidor.
            </div>
            <input
              type="password"
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') tryClaimOwner();
              }}
              placeholder="Chave Owner do servidor"
              className="w-full bg-zinc-900 border border-amber-500/50 rounded-xl px-3 py-2.5 text-center text-sm tracking-wide text-amber-300 font-bold focus:outline-none focus:border-amber-400"
            />
            {claimError && (
              <div className="text-xs text-red-400 font-bold text-center">{claimError}</div>
            )}
            <button
              onClick={tryClaimOwner}
              disabled={claimBusy}
              className="btn-arcade w-full py-2.5 rounded-xl font-game text-base text-zinc-950 font-bold disabled:opacity-60 cursor-pointer"
            >
              {claimBusy ? 'Verificando...' : 'Ativar Painel Owner'}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-1.5 mb-3 shrink-0">
              <button
                onClick={() => setTab('solo')}
                className={`py-2 px-1.5 rounded-xl font-game text-[11px] sm:text-xs flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap ${
                  tab === 'solo'
                    ? 'bg-amber-400 text-zinc-950 font-bold shadow'
                    : 'bg-zinc-900/80 border border-white/10 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Solo ({OWNER_SOLO_OPTIONS.length})</span>
              </button>
              <button
                onClick={() => setTab('multiplayer')}
                className={`py-2 px-1.5 rounded-xl font-game text-[11px] sm:text-xs flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap ${
                  tab === 'multiplayer'
                    ? 'bg-emerald-500 text-zinc-950 font-bold shadow'
                    : 'bg-zinc-900/80 border border-white/10 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Multiplayer ({OWNER_MP_OPTIONS.length})</span>
              </button>
              <button
                onClick={() => setTab('global')}
                className={`py-2 px-1.5 rounded-xl font-game text-[11px] sm:text-xs flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap ${
                  tab === 'global'
                    ? 'bg-rose-500 text-white font-bold shadow'
                    : 'bg-zinc-900/80 border border-white/10 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Donos &amp; Admins</span>
              </button>
            </div>

            {isMp && hud.multiplayer.error && (
              <div className="mb-2 bg-red-950/85 border border-red-500/75 rounded-xl px-3 py-1.5 text-xs text-red-200 font-semibold flex items-center justify-between shrink-0 gap-2">
                <span>{hud.multiplayer.error}</span>
                {onClearNetError && (
                  <button onClick={onClearNetError} className="text-red-300 hover:text-white cursor-pointer shrink-0">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {feedback && (
              <div className="mb-2 bg-zinc-950 border border-amber-400/60 rounded-xl px-3 py-1.5 text-xs text-amber-200 font-semibold flex items-center justify-between shrink-0">
                <span>{feedback}</span>
                <button onClick={() => setFeedback(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              {tab === 'global' ? (
                <div className="space-y-3">
                  {/* Quick Room Announce when inside MP */}
                  {isMp && (
                    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                        <Megaphone className="w-4 h-4" />
                        <span>Aviso Rápido na Sala Atual ({hud.multiplayer.roomCode})</span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={90}
                          value={roomAnnounceText}
                          onChange={(e) => setRoomAnnounceText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && roomAnnounceText.trim()) {
                              onRoomAnnounce(roomAnnounceText.trim());
                              setRoomAnnounceText('');
                            }
                          }}
                          placeholder="Aviso direto nesta sala..."
                          className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                        />
                        <button
                          onClick={() => {
                            if (!roomAnnounceText.trim()) return;
                            onRoomAnnounce(roomAnnounceText.trim());
                            setRoomAnnounceText('');
                          }}
                          className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-game font-bold text-xs px-3 py-1.5 rounded-xl cursor-pointer"
                        >
                          Enviar
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Owners Management */}
                  <div className="bg-zinc-950 border border-amber-400/50 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-amber-300">
                      <span className="flex items-center gap-1.5">
                        <Crown className="w-4 h-4" />
                        <span>Lista de Donos (Owners · Somente adicionar)</span>
                      </span>
                      <span className="text-[10px] text-zinc-400 font-normal">
                        {isSuperOwner ? 'Owner Geral: pode remover' : 'Apenas PapadorMaster remove'}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={18}
                        value={newOwnerNick}
                        onChange={(e) => setNewOwnerNick(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleOwnerListAction('add', newOwnerNick);
                        }}
                        placeholder="Adicionar nick de Owner..."
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                      />
                      <button
                        onClick={() => handleOwnerListAction('add', newOwnerNick)}
                        className="bg-amber-400 hover:bg-amber-300 text-zinc-950 font-game font-bold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar</span>
                      </button>
                    </div>
                    {ownerListMsg && (
                      <div className="text-[11px] text-rose-300 font-semibold">{ownerListMsg}</div>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {ownerNicks.map((nick) => {
                        const isMaster = nick.toLowerCase() === 'papadormaster';
                        return (
                          <div
                            key={nick}
                            className={`bg-zinc-900 border rounded-lg px-2 py-1 text-xs flex items-center gap-1.5 ${
                              isMaster
                                ? 'border-amber-300 text-amber-100'
                                : 'border-amber-400/60 text-amber-200'
                            }`}
                          >
                            <span className="font-semibold">{nick}</span>
                            {isMaster && (
                              <span className="bg-amber-400 text-zinc-950 text-[9px] font-bold px-1 rounded">
                                GERAL
                              </span>
                            )}
                            {isSuperOwner && !isMaster && (
                              <button
                                onClick={() => handleOwnerListAction('remove', nick)}
                                className="text-zinc-400 hover:text-red-400 cursor-pointer"
                                title={`Remover ${nick}`}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Regular Admins Management (Owner-only) */}
                  <div className="bg-zinc-950 border border-rose-500/40 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-rose-300">
                      <span className="flex items-center gap-1.5">
                        <UserPlus className="w-4 h-4" />
                        <span>Lista de Admins Comuns (Exclusivo Owners)</span>
                      </span>
                      <span className="text-[10px] text-zinc-400 font-normal">
                        {isSuperOwner ? 'Owner Geral: pode remover' : 'Somente adicionar'}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={18}
                        value={newAdminNick}
                        onChange={(e) => setNewAdminNick(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAdminListAction('add', newAdminNick);
                        }}
                        placeholder="Adicionar nick de admin comum..."
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-rose-400"
                      />
                      <button
                        onClick={() => handleAdminListAction('add', newAdminNick)}
                        className="bg-rose-500 hover:bg-rose-400 text-white font-game text-xs px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar</span>
                      </button>
                    </div>
                    {adminListMsg && (
                      <div className="text-[11px] text-amber-300 font-semibold">{adminListMsg}</div>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {adminNicks.map((nick) => (
                        <div
                          key={nick}
                          className="bg-zinc-900 border border-rose-400/50 rounded-lg px-2 py-1 text-xs text-rose-200 flex items-center gap-1.5"
                        >
                          <span className="font-semibold">{nick}</span>
                          {isSuperOwner && (
                            <button
                              onClick={() => handleAdminListAction('remove', nick)}
                              className="text-zinc-400 hover:text-red-400 cursor-pointer"
                              title={`Remover ${nick}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : tab === 'solo' ? (
                <>
                  {!isMp ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2">
                        <label className="block text-xs font-semibold text-emerald-300">
                          Saltar para Qualquer Fase (1 a 20)
                        </label>
                        <div className="flex gap-1.5">
                          <select
                            value={selectedPhase}
                            onChange={(e) => setSelectedPhase(Number(e.target.value) as GamePhase)}
                            className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none"
                          >
                            {ALL_PHASES.map((ph) => (
                              <option key={ph} value={ph}>
                                F{ph}: {PHASE_META[ph].title} ({PHASE_META[ph].metersLabel})
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => {
                              onJumpPhase(selectedPhase);
                              onClose();
                            }}
                            className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-game font-bold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <span>Ir</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2">
                        <label className="block text-xs font-semibold text-amber-300">
                          Tamanho Livre Owner (1m até 500.000m)
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            step="1"
                            min="1"
                            max="500000"
                            value={sizeInput}
                            onChange={(e) => setSizeInput(e.target.value)}
                            className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs font-num font-bold text-amber-300 outline-none"
                          />
                          <button
                            onClick={() => onSetSize(parseFloat(sizeInput) || 1)}
                            className="bg-amber-400 hover:bg-amber-300 text-zinc-950 font-game font-bold text-xs px-3 py-1.5 rounded-xl cursor-pointer shrink-0"
                          >
                            Aplicar
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-zinc-950 border border-amber-500/40 rounded-2xl p-3 text-xs text-amber-200 font-semibold">
                      Você está em sala Multiplayer. Entre no Solo para usar saltos de fase e as 70 ações Solo.
                    </div>
                  )}

                  {/* Owner Solo Quick Strip */}
                  <div className="bg-zinc-950/70 border border-white/10 rounded-xl p-2.5">
                    <div className="text-[10px] font-game uppercase tracking-wider text-zinc-400 mb-1.5">
                      Atalhos Supremos · Solo
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'own_s_equip_flamethrower', label: 'Lança-Chamas' },
                        { id: 'own_s_equip_gauss', label: 'Rifle Gauss' },
                        { id: 'own_s_c4_ring', label: 'Anel de C4' },
                        { id: 'own_s_minefield', label: 'Campo Minado' },
                        { id: 'own_s_jump_p12', label: 'Fase 12' },
                        { id: 'own_s_onehit', label: '1-Hit Kill' },
                      ].map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          disabled={isMp}
                          onClick={() => {
                            onRunSoloAction(q.id);
                            setFeedback(`Atalho Owner: ${q.label}`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-200 text-[11px] font-game cursor-pointer disabled:opacity-45 whitespace-nowrap shrink-0"
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <OptionCatalogGrid
                    options={OWNER_SOLO_OPTIONS}
                    hud={hud}
                    accent="amber"
                    disabledAll={isMp}
                    onTrigger={(opt) => {
                      onRunSoloAction(opt.id);
                      setFeedback(`Owner Solo: ${opt.label}`);
                    }}
                  />
                </>
              ) : !isMp ? (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 text-center space-y-2">
                  <Users className="w-8 h-8 text-amber-400 mx-auto" />
                  <div className="font-game text-base text-amber-300">
                    Entre em uma Sala Multiplayer
                  </div>
                  <p className="text-xs text-zinc-400">
                    As 70 funções supremas Multiplayer (Salas Especiais, VIP, Expulsar, Banir, Nuke e Minigun) ficam ativas dentro da sala.
                  </p>
                </div>
              ) : (
                <>
                  {/* Room Tier Switcher + Size */}
                  <div className="bg-zinc-950 border border-amber-400/40 rounded-2xl p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-amber-300">
                        Tipo da Sala ({hud.multiplayer.roomCode})
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            { id: 'normal', action: 'own_m_tier_normal', label: 'Normal' },
                            { id: 'especial', action: 'own_m_tier_especial', label: 'Especial' },
                            { id: 'vip', action: 'own_m_tier_vip', label: 'VIP Owner' },
                            { id: 'evento', action: 'own_m_tier_evento', label: 'Evento' },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => onRunMpAction(t.action)}
                            className={`px-2 py-1 rounded-lg border text-[11px] font-game cursor-pointer transition ${
                              hud.multiplayer.roomTier === t.id
                                ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                                : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-800">
                      <span className="font-semibold text-emerald-300">
                        Jogador Alvo ({hud.multiplayer.leaderboard.length} online)
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {selectedTargetId ? 'Alvo selecionado' : 'Clique para ações em alvo'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {hud.multiplayer.leaderboard.map((p) => {
                        const isMe = p.id === hud.multiplayer.playerId;
                        const selected = selectedTargetId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedTargetId(selected ? '' : p.id)}
                            className={`px-2.5 py-1 rounded-xl border text-xs flex items-center gap-1.5 transition cursor-pointer ${
                              selected
                                ? 'bg-amber-400/20 border-amber-400 text-amber-100 font-bold'
                                : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-zinc-500'
                            }`}
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: p.colorCss }}
                            />
                            <span>{p.name}</span>
                            {isMe && (
                              <span className="text-[9px] font-bold text-sky-300 bg-sky-500/20 px-1 rounded">
                                Você
                              </span>
                            )}
                            <span className="font-num text-[10px] text-zinc-400">
                              {p.meters.toFixed(0)}m
                            </span>
                            {p.isOwner && (
                              <span className="text-[9px] font-bold text-amber-300 bg-amber-500/20 px-1 rounded">
                                OWN
                              </span>
                            )}
                            {!p.isOwner && p.isAdmin && (
                              <span className="text-[9px] font-bold text-rose-300 bg-rose-500/20 px-1 rounded">
                                ADM
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Owner MP Quick Strip */}
                  <div className="bg-zinc-950/70 border border-white/10 rounded-xl p-2.5">
                    <div className="text-[10px] font-game uppercase tracking-wider text-zinc-400 mb-1.5">
                      Atalhos Supremos · Sala MP
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'own_m_all_sticky', label: 'Todos C4' },
                        { id: 'own_m_all_flamethrower', label: 'Todos Lança-Chamas' },
                        { id: 'own_m_all_gauss', label: 'Todos Gauss' },
                        { id: 'own_m_all_cluster', label: 'Todos Cluster' },
                        { id: 'own_m_nuke', label: 'Nuke Arena' },
                      ].map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            onClearNetError?.();
                            onRunMpAction(q.id);
                            setFeedback(`Atalho Owner MP: ${q.label}`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-200 text-[11px] font-game cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <OptionCatalogGrid
                    options={OWNER_MP_OPTIONS}
                    hud={hud}
                    accent="amber"
                    hasTargetSelected={Boolean(selectedTargetId)}
                    onTrigger={(opt) => {
                      onClearNetError?.();
                      onRunMpAction(opt.id, selectedTargetId || undefined);
                      setFeedback(`Owner MP: ${opt.label}`);
                    }}
                  />
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface RankingModalProps {
  entries: RankEntry[];
  currentNick: string | null;
  isAdmin: boolean;
  loading?: boolean;
  onRefresh: () => void;
  onClose: () => void;
}

function formatRankMeters(m: number): string {
  if (m >= 1000) return `${Math.round(m).toLocaleString('pt-BR')}m`;
  return `${m.toFixed(1)}m`;
}

export const RankingModal: React.FC<RankingModalProps> = ({
  entries,
  currentNick,
  isAdmin,
  loading = false,
  onRefresh,
  onClose,
}) => {
  const [tab, setTab] = useState<'alto' | 'jogado'>('alto');

  const fmtTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${m}min` : m > 0 ? `${m}min` : `${s}s`;
  };

  const rows =
    tab === 'alto'
      ? [...entries]
          .filter((p) => p.bestMeters > 0)
          .sort((a, b) => b.bestMeters - a.bestMeters || b.bestKills - a.bestKills)
      : [...entries]
          .filter((p) => p.games > 0 || p.seconds > 0)
          .sort((a, b) => b.games - a.games || b.seconds - a.seconds);

  return (
    <div className="fixed inset-0 bg-zinc-950/76 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="max-w-md w-full max-h-[88vh] flex flex-col theme-surface backdrop-blur-2xl border border-amber-400/45 rounded-2xl p-5 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-3 gap-2">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-300 theme-accent-text" />
            <div>
              <h2 className="font-game text-xl sm:text-2xl text-amber-300 theme-accent-text leading-none">
                Ranking Automático
              </h2>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Apenas jogadores normais contam
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onRefresh}
              disabled={loading}
              className="theme-card hover:brightness-110 disabled:opacity-50 border rounded-xl p-2 text-amber-300 theme-accent-text transition cursor-pointer"
              title="Atualizar Ranking"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="theme-card hover:brightness-110 border rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Fechar</span>
            </button>
          </div>
        </div>

        {isAdmin && (
          <div className="mb-3 bg-rose-950/50 border border-rose-500/60 rounded-2xl px-3 py-2 text-xs text-rose-200 flex items-center gap-2">
            <Crown className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              Conta Admin/Owner: suas partidas não são registradas e admins/donos nunca aparecem no ranking.
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 mb-3">
          <button
            onClick={() => setTab('alto')}
            className={`py-2 rounded-xl font-game text-sm ${
              tab === 'alto' ? 'bg-amber-400 text-zinc-950 font-bold' : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            Mais Alto
          </button>
          <button
            onClick={() => setTab('jogado')}
            className={`py-2 rounded-xl font-game text-sm ${
              tab === 'jogado' ? 'bg-amber-400 text-zinc-950 font-bold' : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            Mais Jogado
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-[160px]">
          {loading && rows.length === 0 ? (
            <div className="text-center text-zinc-400 text-sm py-10">
              Carregando ranking...
            </div>
          ) : rows.length === 0 ? (
            <div className="text-center text-zinc-500 text-sm py-10">
              Nenhum jogador normal no ranking ainda. Jogue uma partida sem usar admin!
            </div>
          ) : (
            rows.slice(0, 50).map((p, i) => {
              const isMe =
                !isAdmin &&
                Boolean(currentNick) &&
                p.name.toLowerCase() === currentNick!.toLowerCase();
              return (
                <div
                  key={p.name}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl border ${
                    isMe
                      ? 'bg-amber-400/15 border-amber-400/70'
                      : 'bg-zinc-950 border-zinc-800'
                  }`}
                >
                  <div className="w-8 text-center font-num font-bold text-amber-300">
                    {i + 1}º
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-white truncate">
                      {p.name}
                      {isMe ? ' (você)' : ''}
                    </div>
                    <div className="text-[11px] text-zinc-400 font-num">
                      {tab === 'alto'
                        ? `${p.bestKills} eliminados`
                        : `${fmtTime(p.seconds)} jogados`}
                    </div>
                  </div>
                  <div className="font-num font-bold text-amber-300 text-base">
                    {tab === 'alto'
                      ? formatRankMeters(p.bestMeters)
                      : `${p.games} partida${p.games !== 1 ? 's' : ''}`}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-3 pt-2.5 border-t border-zinc-800 text-[11px] text-zinc-400 text-center">
          Pontuações salvas automaticamente pela sua conta ao jogar.
        </div>
      </div>
    </div>
  );
};

const SURFACE_STYLE_LABELS: Record<SkinDef['surfaceStyle'], string> = {
  organic: 'Pele Orgânica',
  fur: 'Pelagem Realista',
  scales: 'Escamas Blindadas',
  snake_skin: 'Couro de Cobra',
  pinstripe: 'Risca de Giz',
  velvet: 'Veludo Nobre',
  denim_jeans: 'Jeans Estonado',
  woven_leather: 'Couro Trançado',
  tartan_plaid: 'Xadrez Tartã',
  floral_tropical: 'Estampa Tropical',
  floral_cherry: 'Flor de Cerejeira',
  tiger_stripes: 'Listras de Tigre',
  zebra_stripes: 'Listras de Zebra',
  leopard_spots: 'Pintado Leopardo',
  polka_dots: 'Bolinhas Retrô',
  harlequin: 'Losangos Harlequim',
  camo_woodland: 'Camuflagem Selva',
  camo_desert: 'Camuflagem Deserto',
  camo_arctic: 'Camuflagem Ártica',
  carbon_circuit: 'Fibra de Carbono',
  carbon_kevlar: 'Kevlar Tático',
  cyber_hex: 'Hexagonal Cyber',
  circuit_neon: 'Circuito Neon',
  diamond_plate: 'Chapa Diamantada',
  damascus_steel: 'Aço Damasco',
  chrome_ripples: 'Ondas Cromadas',
  gold_bars: 'Barras de Ouro',
  gold_filigree: 'Filigrana de Ouro',
  marble_gold: 'Mármore & Ouro',
  brick_wall: 'Tijolos Urbanos',
  wood_bark: 'Casca Ancestral',
  mummy_wraps: 'Bandagens Linho',
  magma_cracks: 'Basalto & Lava',
  lava_ember: 'Brasa Vulcânica',
  glacier_ice: 'Gelo Glacial',
  crystal_facets: 'Cristal Lapidado',
  obsidian_glass: 'Obsidiana Polida',
  slime_gel: 'Gel Bioluminescente',
  bioluminescent: 'Bioluminescente',
  cosmic_nebula: 'Nebulosa Estelar',
  galaxy_vortex: 'Vórtice Galáctico',
  rainbow_prism: 'Prisma Arco-Íris',
};

const MATERIAL_FINISH_LABELS: Record<SkinDef['materialFinish'], string> = {
  organic: 'Orgânico',
  matte: 'Fosco Tático',
  rubber: 'Borracha Fosca',
  velvet: 'Veludo',
  satin: 'Acetinado',
  porcelain: 'Porcelana Polida',
  stone: 'Rocha Mineral',
  metallic: 'Metálico',
  anodized: 'Metal Anodizado',
  chrome: 'Cromado Espelho',
  clearcoat: 'Verniz Alto-Brilho',
  crystal: 'Cristal Iridescente',
  holographic: 'Holográfico',
  neon_glow: 'Brilho Neon',
};

const UNIQUE_PROP_LABELS: Partial<Record<NonNullable<SkinDef['uniqueProp']>, string>> = {
  energy_sword: 'Espada de Energia',
  flame_sword: 'Espada Flamejante',
  katana_hand: 'Katana na Mão',
  trident: 'Tridente Dourado',
  war_axe: 'Machado de Guerra',
  arcane_staff: 'Cajado Arcano',
  golden_mic: 'Microfone Dourado',
  angel_harp: 'Harpa Celestial',
  lightning_orb: 'Orbe de Relâmpago',
  boxing_gloves: 'Luvas de Boxe',
  mech_claw: 'Garra Mecânica',
  pirate_hook: 'Gancho Corsário',
  shield_aegis: 'Escudo Égide',
  viking_shield: 'Escudo Nórdico',
  katanas: 'Katanas Cruzadas',
  halo_blades: 'Lâminas Orbitais',
  shoulder_railguns: 'Canhões nos Ombros',
  tactical_radio: 'Rádio Tático',
  floating_pet_drone: 'Drone Companheiro',
  seraph_rings: 'Anéis de Serafim',
  steampunk_cogs: 'Engrenagens a Vapor',
  scorpion_tail: 'Cauda de Escorpião',
  skull_flames: 'Chamas Espectrais',
  pharaoh_nemes: 'Nemes Faraônico',
  jackal_anubis: 'Cabeça de Chacal',
  medusa_snakes: 'Coroa de Serpentes',
  dragon_crest: 'Crista de Dragão',
  wendigo_antlers: 'Galhada Glacial',
  bull_horns: 'Chifres de Touro',
  shaman_feathers: 'Cocar de Penas',
  gasmask: 'Máscara Tática',
  astronaut_dome: 'Domo EVA Dourado',
  plague_beak: 'Máscara de Bico',
  knight_visor: 'Elmo de Cavaleiro',
  oni_mask: 'Máscara Oni',
  nvg_array: 'Visão Noturna 4x',
  dj_headphones: 'Fones DJ Luminosos',
  wolf_snout: 'Focinho & Presas',
  clown_ruff: 'Gola & Nariz',
  cyclops_eye: 'Olho Único Gigante',
  mummy_ribbons: 'Faixas & Escaravelho',
};

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const software = /swiftshader|llvmpipe|softpipe|mesa offscreen/i.test(rendererStr);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return software;
  } catch {
    return false;
  }
}

const Skin3DPreviewCanvas: React.FC<{
  skinId: SkinId;
  customSkinConfig?: CustomSkinConfig;
}> = ({ skinId, customSkinConfig }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<PapaPauRig | null>(null);
  const skinIdRef = useRef<SkinId>(skinId);
  const customSkinRef = useRef<CustomSkinConfig | undefined>(customSkinConfig);
  const yawRef = useRef<number>(0.35);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });

  useEffect(() => {
    skinIdRef.current = skinId;
    customSkinRef.current = customSkinConfig;
    if (rigRef.current) {
      applySkinToPapaPauRig(rigRef.current, skinId, customSkinConfig);
    }
  }, [skinId, customSkinConfig]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(96, container.clientWidth || 220);
    const height = Math.max(96, container.clientHeight || 160);
    const isSoftware = detectSoftwareWebGL();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 2.35, 6.2);
    camera.lookAt(0, 1.95, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.9);
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(3.5, 6.5, 4.5);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rimLight.position.set(-4.2, 4.0, -3.5);
    scene.add(hemi, keyLight, rimLight);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.62, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.72 }),
    );
    pedestal.position.y = -0.07;
    const pedestalRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.025, 8, 36),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.65, metalness: 0.8, roughness: 0.25 }),
    );
    pedestalRim.rotation.x = Math.PI / 2;
    pedestalRim.position.y = 0.01;
    scene.add(pedestal, pedestalRim);

    const shadowTex = createContactShadowTexture();
    const skinBump = createSkinOrganicBumpMap(2);
    const fabricBump = createFabricWeaveBumpMap(2);
    const metalBump = createBrushedMetalBumpMap(2);
    const jerseyTex = createLakersJerseyTexture(2);

    const rig = createPapaPauRig(shadowTex, { skinBump, fabricBump, metalBump, jerseyTex });
    rig.weaponMount.visible = false;
    rig.group.position.set(0, 0, 0);
    applySkinToPapaPauRig(rig, skinIdRef.current, customSkinRef.current);
    scene.add(rig.group);
    rigRef.current = rig;

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(96, container.clientWidth);
      const h = Math.max(96, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(container);

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();

    const stepFrame = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!dragRef.current.active) {
        yawRef.current += dt * 0.52;
      }
      rig.group.rotation.y = yawRef.current;
      const t = now * 0.001;
      rig.bodyGroup.position.y = Math.sin(t * 2.2) * 0.03;
      if (rig.stormHaloGroup.visible) {
        rig.stormHaloGroup.rotation.z += dt * 1.1;
      }
      if (rig.skinControls.propSeraphRingsGroup.visible) {
        rig.skinControls.propSeraphRingsGroup.rotation.y += dt * 0.9;
      }
      if (rig.skinControls.monsterMawGroup.visible) {
        rig.jaw.rotation.x = 0.1 + Math.sin(t * 2.5) * 0.04;
      }
      const drone = rig.skinControls.extraCustomizer.extraPropGroups.floating_pet_drone;
      if (drone && drone.visible) {
        drone.position.y = 3.25 + Math.sin(t * 3.1) * 0.12;
        drone.rotation.y = Math.sin(t * 1.4) * 0.35;
      }
      renderer.render(scene, camera);

      if (isSoftware) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          if (sync) {
            gl.flush();
            const poll = () => {
              if (disposed) {
                gl.deleteSync(sync);
                return;
              }
              const res = gl.clientWaitSync(sync, 0, 0);
              if (res === gl.WAIT_FAILED || res === gl.ALREADY_SIGNALED || res === gl.CONDITION_SATISFIED) {
                gl.deleteSync(sync);
                rafId = requestAnimationFrame(stepFrame);
              } else {
                setTimeout(poll, 4);
              }
            };
            poll();
            return;
          }
        }
      }
      rafId = requestAnimationFrame(stepFrame);
    };
    rafId = requestAnimationFrame(stepFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
      rigRef.current = null;
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) m.dispose();
        }
      });
      shadowTex.dispose();
      skinBump.dispose();
      fabricBump.dispose();
      metalBump.dispose();
      jerseyTex.dispose();
      envRT.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        dragRef.current = { active: true, lastX: e.clientX };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.lastX = e.clientX;
        yawRef.current += dx * 0.014;
      }}
      onPointerUp={(e) => {
        dragRef.current.active = false;
        if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        }
      }}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      className="w-full shrink-0 h-36 [@media(max-height:520px)]:h-auto [@media(max-height:520px)]:min-h-[150px] [@media(max-height:520px)]:flex-1 sm:h-48 md:h-52 lg:h-72 rounded-2xl bg-gradient-to-b from-zinc-900 via-zinc-950 to-black border border-zinc-800 cursor-grab active:cursor-grabbing touch-none overflow-hidden select-none"
    />
  );
};

interface SkinsModalProps {
  currentSkinId: SkinId;
  customSkinConfig: CustomSkinConfig;
  ownerUnlocked?: boolean;
  onSelectSkin: (skinId: SkinId) => void;
  onChangeCustomSkin: (next: CustomSkinConfig) => void;
  onClose: () => void;
}

const SkinAvatarPreview: React.FC<{ skin: SkinDef }> = ({ skin }) => {
  const arch = skin.archetype;
  const variant =
    skin.bodyVariant ??
    (arch === 'crow'
      ? 'crow_lakers'
      : arch === 'zeus'
        ? 'olympian_robe'
        : arch === 'general'
          ? 'general_pods'
          : arch === 'blonde_boss'
            ? 'tuxedo_open'
            : arch === 'suit' || arch === 'fedora' || arch === 'cape_skull'
              ? 'suit'
              : arch === 'cyber'
                ? 'cyber_armor'
                : arch === 'king'
                  ? 'royal_armor'
                  : arch === 'angel'
                    ? 'astral_robe'
                    : arch === 'horned'
                      ? 'demon_armor'
                      : 'papa');

  const isPapaFace = variant === 'papa';
  const isSuited = variant === 'suit' || variant === 'tuxedo_open' || variant === 'general_pods';
  const isRobed =
    variant === 'olympian_robe' || variant === 'astral_robe' || variant === 'cosmic_emperor';
  const isArmored =
    variant === 'cyber_armor' ||
    variant === 'royal_armor' ||
    variant === 'demon_armor' ||
    variant === 'titan_core' ||
    variant === 'kaiju';

  const hatStyle =
    skin.hatStyle ??
    (arch === 'fedora' || arch === 'cape_skull'
      ? 'fedora'
      : arch === 'general'
        ? 'cap'
        : 'none');
  const eyewear =
    skin.eyewear ??
    (arch === 'suit' || arch === 'blonde_boss' || arch === 'general' ? 'shades' : 'none');
  const backAcc =
    skin.backAccessory ??
    (arch === 'cape_skull' ? 'cape' : arch === 'angel' || variant === 'crow_lakers' ? 'wings' : 'none');
  const headgearExtra =
    skin.headgearExtra ??
    (arch === 'horned'
      ? 'horns'
      : arch === 'king' || arch === 'zeus'
        ? 'crown'
        : arch === 'angel'
          ? 'halo'
          : 'none');
  const facialHair = skin.facialHair ?? (arch === 'zeus' ? 'full_beard' : 'none');
  const pattern = skin.pattern ?? 'solid';
  const torsoFill =
    isSuited || isRobed || isArmored || variant === 'crow_lakers' || variant === 'beast_alpha'
      ? skin.secondaryCss
      : skin.primaryCss;
  const uProp = skin.uniqueProp ?? 'none';

  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="14" fill="#09090b" stroke="#27272a" strokeWidth="2" />

      {/* Back accessories behind torso/head */}
      {backAcc === 'wings' && (
        <g fill={variant === 'crow_lakers' ? '#18181b' : skin.accentCss} opacity="0.9">
          {skin.wingStyle === 'bat' ? (
            <>
              <path d="M20 46 L5 24 L14 28 L10 17 L22 36 Z" />
              <path d="M44 46 L59 24 L50 28 L54 17 L42 36 Z" />
            </>
          ) : skin.wingStyle === 'mecha' ? (
            <>
              <polygon points="20,45 5,27 8,21 22,36" />
              <polygon points="44,45 59,27 56,21 42,36" />
            </>
          ) : skin.wingStyle === 'seraph' ? (
            <>
              <path d="M18 46 Q4 30 8 14 Q18 22 22 40 Z" />
              <path d="M46 46 Q60 30 56 14 Q46 22 42 40 Z" />
              <path d="M20 52 Q8 46 11 36 Q18 41 23 48 Z" opacity="0.75" />
              <path d="M44 52 Q56 46 53 36 Q46 41 41 48 Z" opacity="0.75" />
            </>
          ) : (
            <>
              <path d="M18 47 Q5 32 9 18 Q19 25 22 42 Z" />
              <path d="M46 47 Q59 32 55 18 Q45 25 42 42 Z" />
            </>
          )}
        </g>
      )}
      {backAcc === 'cape' && (
        <path d="M12 58 L19 39 H45 L52 58 Z" fill={skin.accentCss} opacity="0.88" />
      )}
      {backAcc === 'jetpack' && (
        <g fill={skin.accentCss}>
          <rect x="12" y="38" width="5.5" height="14" rx="2" />
          <rect x="46.5" y="38" width="5.5" height="14" rx="2" />
        </g>
      )}
      {(backAcc === 'spikes_back' || variant === 'kaiju') && (
        <g fill={skin.accentCss}>
          <polygon points="15,48 8,40 18,42" />
          <polygon points="49,48 56,40 46,42" />
          {variant === 'kaiju' && (
            <>
              <polygon points="29,18 32,7 35,18" />
              <polygon points="22,20 20,11 26,18" />
              <polygon points="42,20 44,11 38,18" />
            </>
          )}
        </g>
      )}

      {/* Katanas / Viking Shield / Steampunk Cogs / Seraph Rings */}
      {uProp === 'katanas' && (
        <g stroke="#facc15" strokeWidth="2.2" strokeLinecap="round">
          <line x1="12" y1="14" x2="50" y2="54" />
          <line x1="52" y1="14" x2="14" y2="54" />
        </g>
      )}
      {uProp === 'viking_shield' && (
        <g>
          <circle cx="32" cy="43" r="14" fill="#7c2d12" stroke="#94a3b8" strokeWidth="2.2" />
          <circle cx="32" cy="43" r="4" fill="#facc15" />
        </g>
      )}
      {uProp === 'steampunk_cogs' && (
        <g stroke="#f59e0b" strokeWidth="2" fill="none">
          <circle cx="13" cy="36" r="5" strokeDasharray="3 2" />
          <circle cx="51" cy="38" r="4.5" strokeDasharray="3 2" />
        </g>
      )}
      {uProp === 'seraph_rings' && (
        <g fill="none" stroke="#facc15" strokeWidth="1.4" opacity="0.85">
          <ellipse cx="32" cy="34" rx="22" ry="9" transform="rotate(-24 32 34)" />
          <ellipse cx="32" cy="34" rx="22" ry="9" transform="rotate(24 32 34)" />
        </g>
      )}
      {uProp === 'halo_blades' && (
        <g fill={skin.accentCss} opacity="0.9">
          <polygon points="10,20 14,13 17,21" />
          <polygon points="54,20 50,13 47,21" />
          <polygon points="8,36 12,29 14,38" />
          <polygon points="56,36 52,29 50,38" />
        </g>
      )}
      {uProp === 'shoulder_railguns' && (
        <g>
          <rect x="7" y="33" width="11" height="5" rx="1.2" fill="#334155" stroke={skin.accentCss} strokeWidth="0.9" />
          <rect x="46" y="33" width="11" height="5" rx="1.2" fill="#334155" stroke={skin.accentCss} strokeWidth="0.9" />
          <circle cx="9" cy="35.5" r="1.3" fill={skin.accentCss} />
          <circle cx="55" cy="35.5" r="1.3" fill={skin.accentCss} />
        </g>
      )}
      {uProp === 'tactical_radio' && (
        <g>
          <rect x="47" y="35" width="5" height="9" rx="1" fill="#18181b" stroke={skin.accentCss} strokeWidth="0.8" />
          <line x1="49.5" y1="35" x2="49.5" y2="23" stroke={skin.accentCss} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}
      {uProp === 'scorpion_tail' && (
        <path
          d="M38 52 Q55 44 52 24 Q49 14 42 17"
          fill="none"
          stroke={skin.accentCss}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}

      {/* Zeus / Cosmic Emperor orbiting storm halo */}
      {(variant === 'olympian_robe' || variant === 'cosmic_emperor') && (
        <g opacity="0.9">
          <circle
            cx="32"
            cy="28"
            r="22"
            fill="none"
            stroke={skin.accentCss}
            strokeWidth="1.8"
            strokeDasharray="5 3"
          />
          <circle cx="11" cy="22" r="2" fill={skin.accentCss} />
          <circle cx="53" cy="22" r="2" fill={skin.accentCss} />
          <circle cx="32" cy="6" r="2" fill={skin.accentCss} />
        </g>
      )}

      {/* General shoulder rocket pods */}
      {variant === 'general_pods' && (
        <g>
          <rect x="9" y="34" width="9" height="10" rx="1.5" fill="#1f2937" stroke={skin.accentCss} strokeWidth="0.9" />
          <circle cx="12" cy="37" r="1.2" fill="#ef4444" />
          <circle cx="15" cy="37" r="1.2" fill="#ef4444" />
          <circle cx="12" cy="41" r="1.2" fill="#f59e0b" />
          <circle cx="15" cy="41" r="1.2" fill="#f59e0b" />
          <rect x="46" y="34" width="9" height="10" rx="1.5" fill="#1f2937" stroke={skin.accentCss} strokeWidth="0.9" />
          <circle cx="49" cy="37" r="1.2" fill="#ef4444" />
          <circle cx="52" cy="37" r="1.2" fill="#ef4444" />
          <circle cx="49" cy="41" r="1.2" fill="#f59e0b" />
          <circle cx="52" cy="41" r="1.2" fill="#f59e0b" />
        </g>
      )}

      {/* Halo / Laurel / Antenna / Skull Flames above head */}
      {headgearExtra === 'halo' && (
        <ellipse
          cx="32"
          cy="10"
          rx="11"
          ry="3"
          fill="none"
          stroke={skin.accentCss}
          strokeWidth="2.2"
        />
      )}
      {headgearExtra === 'antenna' && (
        <g>
          <line x1="32" y1="18" x2="32" y2="8" stroke={skin.accentCss} strokeWidth="2" />
          <circle cx="32" cy="7.5" r="2.6" fill={skin.accentCss} />
        </g>
      )}
      {headgearExtra === 'laurel' && (
        <path
          d="M19 23 Q17 13 28 13 M45 23 Q47 13 36 13"
          fill="none"
          stroke={skin.accentCss}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
      {uProp === 'skull_flames' && (
        <g fill={skin.accentCss} opacity="0.85">
          <polygon points="22,16 25,7 29,15" />
          <polygon points="29,14 32,5 35,14" />
          <polygon points="35,15 39,7 42,16" />
        </g>
      )}

      {/* Torso */}
      {isPapaFace ? (
        <path d="M19 56 C19 42, 45 42, 45 56 Z" fill={skin.primaryCss} />
      ) : (
        <path d="M15 56 C15 41, 49 41, 49 56 Z" fill={torsoFill} />
      )}

      {/* Surface Texture Indicators */}
      {(pattern === 'striped' || skin.surfaceStyle === 'tiger_stripes') && (
        <g stroke={skin.surfaceStyle === 'tiger_stripes' ? '#18181b' : skin.accentCss} strokeWidth="1.5" opacity="0.8">
          <line x1="22" y1="45" x2="24" y2="56" />
          <line x1="27" y1="44" x2="28" y2="56" />
          <line x1="37" y1="44" x2="36" y2="56" />
          <line x1="42" y1="45" x2="40" y2="56" />
        </g>
      )}
      {skin.surfaceStyle === 'harlequin' && (
        <g fill={skin.secondaryCss} opacity="0.85">
          <polygon points="26,44 30,49 26,54 22,49" />
          <polygon points="38,44 42,49 38,54 34,49" />
        </g>
      )}
      {skin.surfaceStyle === 'mummy_wraps' && (
        <g stroke="#78350f" strokeWidth="1.2" opacity="0.65">
          <line x1="19" y1="46" x2="44" y2="51" />
          <line x1="19" y1="53" x2="45" y2="48" />
        </g>
      )}
      {skin.surfaceStyle === 'magma_cracks' && (
        <path d="M23 55 L28 48 L33 52 L39 45" fill="none" stroke={skin.accentCss} strokeWidth="1.6" />
      )}
      {skin.surfaceStyle === 'leopard_spots' && (
        <g fill={skin.secondaryCss} opacity="0.72">
          <circle cx="24" cy="48" r="2" />
          <circle cx="38" cy="49" r="2.2" />
          <circle cx="31" cy="52" r="1.8" />
        </g>
      )}
      {skin.surfaceStyle === 'tartan_plaid' && (
        <g stroke={skin.accentCss} strokeWidth="1.2" opacity="0.65">
          <line x1="20" y1="48" x2="44" y2="48" />
          <line x1="20" y1="53" x2="44" y2="53" />
          <line x1="26" y1="44" x2="26" y2="56" />
          <line x1="38" y1="44" x2="38" y2="56" />
        </g>
      )}
      {skin.surfaceStyle === 'cyber_hex' && (
        <path d="M22 49 L27 46 L32 49 L37 46 L42 49" fill="none" stroke={skin.accentCss} strokeWidth="1.3" opacity="0.85" />
      )}
      {(skin.surfaceStyle === 'glacier_ice' || skin.surfaceStyle === 'wood_bark' || skin.surfaceStyle === 'gold_filigree' || skin.surfaceStyle === 'bioluminescent') && (
        <path d="M23 53 L29 46 L35 52 L41 46" fill="none" stroke={skin.accentCss} strokeWidth="1.3" opacity="0.78" />
      )}
      {(pattern === 'camo' || skin.surfaceStyle.startsWith('camo_')) && (
        <g fill={skin.accentCss} opacity="0.55">
          <circle cx="22" cy="50" r="2.8" />
          <circle cx="39" cy="49" r="3" />
          <circle cx="31" cy="53" r="2.4" />
        </g>
      )}
      {pattern === 'neon_trim' && (
        <path d="M17 55 C18 43, 46 43, 47 55" fill="none" stroke={skin.accentCss} strokeWidth="1.8" />
      )}

      {/* Body variant torso details */}
      {variant === 'crow_lakers' && (
        <>
          <path d="M17 56 C18 44, 46 44, 47 56 Z" fill="#581c87" />
          <path d="M25 43 L32 51 L39 43" fill="none" stroke="#facc15" strokeWidth="2.2" />
          <text x="32" y="55" textAnchor="middle" fill="#facc15" fontSize="6.5" fontWeight="900">
            67
          </text>
        </>
      )}
      {variant === 'olympian_robe' && (
        <>
          <polygon points="18,45 25,43 44,56 36,56" fill={skin.accentCss} />
          <ellipse cx="18" cy="45" rx="4.5" ry="2.6" fill={skin.accentCss} />
          <ellipse cx="46" cy="45" rx="4.5" ry="2.6" fill={skin.accentCss} />
        </>
      )}
      {variant === 'cosmic_emperor' && (
        <>
          <path d="M21 43 L32 49 L43 43 L40 39 L24 39 Z" fill={skin.accentCss} opacity="0.85" />
          <circle cx="32" cy="51" r="3.4" fill={skin.accentCss} />
        </>
      )}
      {variant === 'astral_robe' && (
        <>
          <path d="M23 44 L32 55 L41 44" fill="none" stroke={skin.accentCss} strokeWidth="2" />
          <circle cx="32" cy="50" r="2.4" fill={skin.accentCss} />
        </>
      )}
      {(variant === 'cyber_armor' || variant === 'titan_core' || variant === 'demon_armor') && (
        <>
          <path d="M16 47 L25 43 H39 L48 47 L46 56 H18 Z" fill={skin.secondaryCss} stroke={skin.accentCss} strokeWidth="1.1" />
          <polygon points="32,46 36,50 32,54 28,50" fill={skin.accentCss} />
        </>
      )}
      {variant === 'royal_armor' && (
        <>
          <rect x="18" y="44" width="28" height="12" rx="3" fill={skin.secondaryCss} stroke={skin.accentCss} strokeWidth="1.2" />
          <polygon points="27,45 37,45 32,54" fill={skin.accentCss} />
        </>
      )}
      {variant === 'kaiju' && (
        <>
          <path d="M22 45 H42 M24 50 H40" stroke={skin.accentCss} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="49" r="2.6" fill={skin.accentCss} />
        </>
      )}
      {variant === 'beast_alpha' && (
        <path d="M20 44 Q32 50 44 44" fill="none" stroke={skin.accentCss} strokeWidth="3" strokeLinecap="round" />
      )}
      {isSuited && (
        <>
          <polygon points="27,43 37,43 32,56" fill={skin.shirtCss || '#f8fafc'} />
          {variant !== 'tuxedo_open' && variant !== 'general_pods' && (
            <polygon points="30,44 34,44 32,55" fill={skin.accentCss} />
          )}
          {variant === 'general_pods' && (
            <>
              <rect x="16" y="42" width="7" height="2.4" rx="1" fill="#facc15" />
              <rect x="41" y="42" width="7" height="2.4" rx="1" fill="#facc15" />
              <rect x="21" y="47" width="6" height="2.5" rx="0.6" fill="#ef4444" />
            </>
          )}
        </>
      )}
      {isPapaFace && uProp !== 'mummy_ribbons' && (
        <g stroke="#27272a" strokeWidth="1.2" strokeLinecap="round" opacity="0.72">
          <line x1="25" y1="47" x2="29" y2="47" />
          <line x1="35" y1="47" x2="39" y2="47" />
          <line x1="26" y1="51" x2="29" y2="51" />
          <line x1="35" y1="51" x2="38" y2="51" />
        </g>
      )}
      {uProp === 'mummy_ribbons' && <polygon points="32,45 35,49 32,53 29,49" fill="#10b981" />}
      {uProp === 'clown_ruff' && (
        <path d="M20 42 Q26 46 32 42 Q38 46 44 42" fill="none" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
      )}
      {backAcc === 'scarf' && (
        <rect x="21" y="40" width="22" height="4.5" rx="2" fill={skin.accentCss} />
      )}
      {(variant === 'tuxedo_open' || arch === 'blonde_boss') && (
        <path d="M24 44 Q32 51 40 44" fill="none" stroke="#facc15" strokeWidth="2.4" />
      )}

      {/* Hand-held Unique Props (Cane / Trident / Arcane Staff / Pirate Hook) */}
      {skin.hasCane && (
        <g>
          <line x1="53" y1="39" x2="53" y2="57" stroke="#18181b" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="53" cy="38" r="2.7" fill="#facc15" stroke="#78350f" strokeWidth="0.6" />
        </g>
      )}
      {uProp === 'trident' && (
        <g stroke="#facc15" strokeWidth="2" strokeLinecap="round">
          <line x1="11" y1="18" x2="11" y2="57" />
          <path d="M7 18 V24 H15 V18" fill="none" />
          <line x1="11" y1="14" x2="11" y2="24" />
        </g>
      )}
      {uProp === 'arcane_staff' && (
        <g>
          <line x1="11" y1="22" x2="11" y2="57" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="11" cy="18" r="4" fill="#a855f7" stroke="#facc15" strokeWidth="1" />
        </g>
      )}
      {uProp === 'pirate_hook' && (
        <path d="M11 49 V54 Q11 58 15 56" fill="none" stroke="#cbd5e1" strokeWidth="2.3" strokeLinecap="round" />
      )}
      {uProp === 'war_axe' && (
        <g>
          <line x1="11" y1="22" x2="11" y2="57" stroke="#78350f" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M6 21 Q11 26 6 32 L11 29 L16 32 Q11 26 16 21 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="0.6" />
        </g>
      )}

      {/* Head */}
      {isPapaFace ? (
        <g>
          <polygon points="21,27 12,24 20,33" fill={skin.primaryCss} stroke="#18181b" strokeWidth="0.8" />
          <polygon points="43,27 52,24 44,33" fill={skin.primaryCss} stroke="#18181b" strokeWidth="0.8" />
          <path
            d="M22 17 Q32 15 42 17 L44 26 L41 34 L37 41 Q32 42 27 41 L23 34 L20 26 Z"
            fill={skin.primaryCss}
            stroke="#18181b"
            strokeWidth="0.9"
          />
          {hatStyle === 'none' && uProp !== 'mummy_ribbons' && (
            <g stroke="#18181b" strokeWidth="1.1" strokeLinecap="round">
              <line x1="24" y1="17" x2="22" y2="12" />
              <line x1="28" y1="16" x2="28" y2="11" />
              <line x1="33" y1="16" x2="34" y2="11" />
              <line x1="38" y1="17" x2="40" y2="12" />
            </g>
          )}
        </g>
      ) : (
        <g>
          {(variant === 'beast_alpha' || uProp === 'jackal_anubis') && (
            <g fill={skin.primaryCss}>
              <polygon points="21,21 17,7 26,18" />
              <polygon points="43,21 47,7 38,18" />
            </g>
          )}
          <rect
            x="21"
            y="18"
            width="22"
            height="22"
            rx={variant === 'crow_lakers' ? 8 : 6}
            fill={variant === 'crow_lakers' ? '#111116' : skin.primaryCss}
          />
        </g>
      )}

      {/* Medusa Snakes / Wendigo Antlers / Dragon Crest / Pharaoh Nemes */}
      {uProp === 'medusa_snakes' && (
        <g stroke="#10b981" strokeWidth="2.2" fill="none" strokeLinecap="round">
          <path d="M23 19 Q17 11 21 8" />
          <path d="M28 18 Q26 9 30 7" />
          <path d="M36 18 Q38 9 34 7" />
          <path d="M41 19 Q47 11 43 8" />
        </g>
      )}
      {uProp === 'wendigo_antlers' && (
        <g stroke="#e2e8f0" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M22 19 L14 8 M18 13 L21 8 M15 11 L11 12" />
          <path d="M42 19 L50 8 M46 13 L43 8 M49 11 L53 12" />
        </g>
      )}
      {uProp === 'dragon_crest' && (
        <polygon points="32,18 28,9 32,13 36,9" fill="#facc15" />
      )}
      {uProp === 'pharaoh_nemes' && (
        <g>
          <path d="M16 40 L20 16 H44 L48 40 L43 41 L41 21 H23 L21 41 Z" fill="#1e40af" stroke="#facc15" strokeWidth="1.2" />
          <circle cx="32" cy="17" r="2" fill="#facc15" />
        </g>
      )}

      {arch === 'cyber' && !isPapaFace && hatStyle === 'none' && (
        <g fill={skin.accentCss}>
          <polygon points="24,18 27,10 30,18" />
          <polygon points="30,18 32,8 34,18" />
          <polygon points="34,18 37,10 40,18" />
        </g>
      )}
      {headgearExtra === 'horns' && (
        <g fill={skin.accentCss}>
          <polygon points="21,21 14,9 26,18" />
          <polygon points="43,21 50,9 38,18" />
        </g>
      )}
      {headgearExtra === 'crown' && uProp !== 'pharaoh_nemes' && (
        <polygon
          points="21,19 23,11 28,16 32,9 36,16 41,11 43,19"
          fill={skin.accentCss}
        />
      )}
      {uProp === 'bull_horns' && (
        <g fill="#fef3c7" stroke="#78350f" strokeWidth="0.7">
          <path d="M21 22 Q10 18 11 9 Q15 15 22 18 Z" />
          <path d="M43 22 Q54 18 53 9 Q49 15 42 18 Z" />
        </g>
      )}
      {uProp === 'shaman_feathers' && (
        <g stroke="#facc15" strokeWidth="2.2" strokeLinecap="round">
          <line x1="25" y1="18" x2="19" y2="7" stroke={skin.accentCss} />
          <line x1="29" y1="17" x2="27" y2="6" stroke="#ef4444" />
          <line x1="35" y1="17" x2="37" y2="6" stroke="#38bdf8" />
          <line x1="39" y1="18" x2="45" y2="7" stroke={skin.accentCss} />
        </g>
      )}
      {uProp === 'dj_headphones' && (
        <g>
          <path d="M19 28 C19 14, 45 14, 45 28" fill="none" stroke={skin.accentCss} strokeWidth="2.4" />
          <rect x="16.5" y="24" width="4.5" height="9" rx="2" fill="#18181b" stroke={skin.accentCss} strokeWidth="1" />
          <rect x="43" y="24" width="4.5" height="9" rx="2" fill="#18181b" stroke={skin.accentCss} strokeWidth="1" />
        </g>
      )}
      {arch === 'blonde_boss' && hatStyle === 'none' && (
        <rect x="20" y="14" width="24" height="7" rx="3" fill={skin.hairCss || '#fde047'} />
      )}

      {/* Hats & Helmets */}
      {(hatStyle === 'fedora' || hatStyle === 'panama' || hatStyle === 'cowboy_hat') && (
        <g>
          <rect
            x={hatStyle === 'cowboy_hat' ? 11 : 13}
            y="17"
            width={hatStyle === 'cowboy_hat' ? 42 : 38}
            height="4"
            rx="2"
            fill={hatStyle === 'panama' ? '#fafaf9' : skin.secondaryCss}
            stroke="#18181b"
            strokeWidth="0.8"
          />
          <rect
            x="20"
            y="8"
            width="24"
            height="10"
            rx="2"
            fill={hatStyle === 'panama' ? '#fafaf9' : skin.secondaryCss}
            stroke="#18181b"
            strokeWidth="0.8"
          />
          <rect x="20" y="14" width="24" height="3" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'top_hat' && (
        <g>
          <rect x="14" y="17" width="36" height="3.5" rx="1.5" fill={skin.secondaryCss} stroke="#18181b" strokeWidth="0.8" />
          <rect x="21" y="5" width="22" height="13" rx="1.5" fill={skin.secondaryCss} stroke="#18181b" strokeWidth="0.8" />
          <rect x="21" y="14" width="22" height="3" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'straw_hat' && (
        <g>
          <rect x="12" y="17" width="40" height="3.5" rx="2" fill="#fde68a" stroke="#78350f" strokeWidth="0.8" />
          <rect x="21" y="11" width="22" height="6.5" rx="1.5" fill="#fde68a" stroke="#78350f" strokeWidth="0.8" />
          <rect x="21" y="14.5" width="22" height="2.5" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'wizard_hat' && (
        <g>
          <ellipse cx="32" cy="19" rx="17" ry="3.2" fill={skin.secondaryCss} />
          <polygon points="21,19 33,4 43,19" fill={skin.secondaryCss} />
          <circle cx="32" cy="13" r="2" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'viking_helm' && (
        <g>
          <path d="M20 20 C20 11, 44 11, 44 20 Z" fill="#94a3b8" />
          <path d="M20 16 Q11 10 15 6 Q18 11 22 14 Z" fill="#fef3c7" />
          <path d="M44 16 Q53 10 49 6 Q46 11 42 14 Z" fill="#fef3c7" />
        </g>
      )}
      {hatStyle === 'samurai_helm' && (
        <g>
          <path d="M16 20 L21 11 H43 L48 20 Z" fill={skin.secondaryCss} />
          <polygon points="32,12 24,5 29,12 32,7 35,12 40,5" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'pirate_tricorn' && (
        <g>
          <path d="M14 19 L22 9 L32 14 L42 9 L50 19 Z" fill={skin.secondaryCss} stroke="#f59e0b" strokeWidth="1.2" />
          <circle cx="32" cy="15" r="1.8" fill="#facc15" />
        </g>
      )}
      {hatStyle === 'cap' && (
        <g>
          <rect x="19" y="11" width="26" height="8" rx="3" fill={skin.secondaryCss} />
          <rect x="18" y="17" width="28" height="3" rx="1" fill="#09090b" />
          <circle cx="32" cy="14" r="2.2" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'beret' && (
        <g>
          <ellipse cx="34" cy="15" rx="13" ry="5" fill={skin.secondaryCss} />
          <rect x="20" y="17" width="24" height="2.5" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'ushanka' && (
        <g>
          <rect x="18" y="10" width="28" height="10" rx="3" fill={skin.secondaryCss} stroke="#18181b" strokeWidth="0.8" />
          <rect x="16" y="18" width="5" height="10" rx="2" fill={skin.secondaryCss} />
          <rect x="43" y="18" width="5" height="10" rx="2" fill={skin.secondaryCss} />
          <circle cx="32" cy="14" r="2" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'turban' && (
        <g>
          <ellipse cx="32" cy="15" rx="14" ry="7" fill={skin.secondaryCss} stroke={skin.accentCss} strokeWidth="0.9" />
          <circle cx="32" cy="13" r="2.4" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'jester_cap' && (
        <g>
          <path d="M21 18 Q13 9 12 15 Q18 17 26 17 Z" fill={skin.secondaryCss} />
          <path d="M43 18 Q51 9 52 15 Q46 17 38 17 Z" fill={skin.accentCss} />
          <circle cx="12" cy="15" r="2" fill="#facc15" />
          <circle cx="52" cy="15" r="2" fill="#facc15" />
        </g>
      )}
      {hatStyle === 'helmet_tactical' && (
        <g>
          <path d="M18 21 C18 10, 46 10, 46 21 Z" fill={skin.secondaryCss} stroke="#09090b" strokeWidth="0.8" />
          <rect x="27" y="12" width="10" height="4" rx="1" fill={skin.accentCss} opacity="0.85" />
        </g>
      )}

      {/* Eyewear / Eyes */}
      {uProp === 'cyclops_eye' ? (
        <g>
          <circle cx="32" cy="26.5" r="6" fill="#fef08a" stroke={skin.accentCss} strokeWidth="1.6" />
          <ellipse cx="32" cy="26.5" rx="2" ry="4" fill="#09090b" />
        </g>
      ) : eyewear === 'neon_visor' ? (
        <rect x="22" y="25" width="20" height="5.5" rx="2.5" fill={skin.accentCss} />
      ) : eyewear === 'shades' || eyewear === 'gold_shades' ? (
        <g>
          <rect
            x="22"
            y="25"
            width="9"
            height="6"
            rx="1.5"
            fill={eyewear === 'gold_shades' ? '#f59e0b' : '#09090b'}
            stroke={skin.accentCss}
            strokeWidth="0.9"
          />
          <rect
            x="33"
            y="25"
            width="9"
            height="6"
            rx="1.5"
            fill={eyewear === 'gold_shades' ? '#f59e0b' : '#09090b'}
            stroke={skin.accentCss}
            strokeWidth="0.9"
          />
          <line x1="31" y1="27" x2="33" y2="27" stroke={skin.accentCss} strokeWidth="1.5" />
        </g>
      ) : isPapaFace ? (
        <g>
          <circle cx="26.5" cy="25.5" r="4.6" fill={skin.eyeCss} stroke={skin.accentCss} strokeWidth="1.4" />
          <circle cx="37.5" cy="25.5" r="4.6" fill={skin.eyeCss} stroke={skin.accentCss} strokeWidth="1.4" />
          <circle cx="26" cy="25.2" r="2.6" fill="#09090b" />
          <circle cx="37" cy="25.2" r="2.6" fill="#09090b" />
          {eyewear === 'monocle' && (
            <circle cx="37.5" cy="25.5" r="5.6" fill="none" stroke={skin.accentCss} strokeWidth="1.3" />
          )}
        </g>
      ) : (
        <g>
          <circle cx="27" cy="28" r="2.7" fill={skin.eyeCss} />
          <circle cx="37" cy="28" r="2.7" fill={skin.eyeCss} />
          {eyewear === 'monocle' && (
            <circle cx="37" cy="28" r="4.4" fill="none" stroke={skin.accentCss} strokeWidth="1.4" />
          )}
        </g>
      )}

      {/* Clown Red Nose */}
      {uProp === 'clown_ruff' && <circle cx="32" cy="30" r="2.8" fill="#dc2626" />}

      {/* Tactical Gasmask / Plague Beak / Knight Visor / Oni Mask / NVG */}
      {uProp === 'gasmask' && (
        <g>
          <circle cx="25" cy="35" r="3.4" fill="#27272a" stroke={skin.accentCss} strokeWidth="1" />
          <circle cx="39" cy="35" r="3.4" fill="#27272a" stroke={skin.accentCss} strokeWidth="1" />
          <rect x="28" y="32" width="8" height="6" rx="2" fill="#18181b" />
        </g>
      )}
      {uProp === 'plague_beak' && (
        <g>
          <polygon points="27,27 37,27 32,39" fill="#d6d3d1" stroke="#18181b" strokeWidth="0.8" />
          <circle cx="27" cy="25" r="2.8" fill="#18181b" stroke={skin.accentCss} strokeWidth="0.9" />
          <circle cx="37" cy="25" r="2.8" fill="#18181b" stroke={skin.accentCss} strokeWidth="0.9" />
        </g>
      )}
      {uProp === 'knight_visor' && (
        <g>
          <rect x="21" y="21" width="22" height="15" rx="3" fill="#64748b" stroke="#0f172a" strokeWidth="0.9" />
          <line x1="24" y1="26" x2="40" y2="26" stroke="#09090b" strokeWidth="2.2" />
        </g>
      )}
      {uProp === 'oni_mask' && (
        <g>
          <path d="M23 31 H41 L37 39 H27 Z" fill="#dc2626" stroke="#18181b" strokeWidth="0.7" />
          <polygon points="26,31 27,27 29,31" fill="#f8fafc" />
          <polygon points="35,31 37,27 38,31" fill="#f8fafc" />
        </g>
      )}
      {uProp === 'nvg_array' && (
        <g>
          <rect x="21" y="19" width="22" height="3.5" rx="1" fill="#18181b" />
          <circle cx="24" cy="23.5" r="2.3" fill="#18181b" stroke="#22c55e" strokeWidth="1.1" />
          <circle cx="29" cy="23.5" r="2.3" fill="#18181b" stroke="#22c55e" strokeWidth="1.1" />
          <circle cx="35" cy="23.5" r="2.3" fill="#18181b" stroke="#22c55e" strokeWidth="1.1" />
          <circle cx="40" cy="23.5" r="2.3" fill="#18181b" stroke="#22c55e" strokeWidth="1.1" />
        </g>
      )}

      {/* Authentic Papa-Pau sharp nose, plump crimson O-lips & white drool */}
      {isPapaFace && (
        <g>
          {uProp !== 'clown_ruff' && (
            <path d="M32 27 L31 30.5 L33 31" fill="none" stroke="#18181b" strokeWidth="1" strokeLinecap="round" />
          )}
          <ellipse cx="32" cy="36.2" rx="5.2" ry="4.1" fill="#991b1b" stroke="#09090b" strokeWidth="0.7" />
          <ellipse cx="32" cy="36.4" rx="2.7" ry="2.4" fill="#09090b" />
          <path
            d="M29.8 37.5 Q32 38.8 34.2 37.5 L34.6 41.2 L33.2 40 L32.2 42.4 L31 40.2 L29.6 41.6 Z"
            fill="#f8fafc"
          />
        </g>
      )}

      {/* Facial hair */}
      {facialHair === 'mustache' && (
        <path d="M25 34 Q28.5 32 32 34 Q35.5 32 39 34" fill="none" stroke={skin.hairCss || '#18181b'} strokeWidth="2.3" strokeLinecap="round" />
      )}
      {facialHair === 'goatee' && (
        <polygon points="29,35 35,35 32,41" fill={skin.hairCss || '#18181b'} />
      )}
      {facialHair === 'full_beard' && (
        <polygon points="24,33 40,33 32,45" fill={skin.hairCss || '#f8fafc'} />
      )}

      {/* Crow Beak */}
      {(variant === 'crow_lakers' || arch === 'crow') && (
        <polygon points="29,30 35,30 32,37.5" fill="#facc15" stroke="#78350f" strokeWidth="0.5" />
      )}

      {/* Translucent Gold Astronaut EVA Dome */}
      {uProp === 'astronaut_dome' && (
        <circle cx="32" cy="29" r="14.5" fill="#f59e0b" fillOpacity="0.28" stroke="#fbbf24" strokeWidth="1.5" />
      )}
    </svg>
  );
};

const SKINS_PER_PAGE = 24;

const CUSTOM_BODY_VARIANTS: Array<{ id: SkinBodyVariant; label: string }> = [
  { id: 'clean', label: 'Branca / Sem Roupa' },
  { id: 'papa', label: 'Papa-Pau Clássico' },
  { id: 'suit', label: 'Terno Social' },
  { id: 'tuxedo_open', label: 'Smoking & Corrente' },
  { id: 'hoodie', label: 'Moletom Urbano' },
  { id: 'trench_coat', label: 'Sobretudo Detetive' },
  { id: 'leather_jacket', label: 'Jaqueta Motociclista' },
  { id: 'street_jersey', label: 'Camisa Street #10' },
  { id: 'lab_coat', label: 'Jaleco Cientista' },
  { id: 'pirate_coat', label: 'Casaco Pirata' },
  { id: 'ninja_gi', label: 'Traje Ninja' },
  { id: 'samurai_yoroi', label: 'Armadura Samurai' },
  { id: 'gladiator', label: 'Armadura Gladiador' },
  { id: 'royal_armor', label: 'Armadura Real' },
  { id: 'cyber_armor', label: 'Armadura Cyber' },
  { id: 'mecha_suit', label: 'Traje Mecha' },
  { id: 'demon_armor', label: 'Armadura Demoníaca' },
  { id: 'titan_core', label: 'Núcleo Titã' },
  { id: 'kaiju', label: 'Kaiju Blindado' },
  { id: 'beast_alpha', label: 'Fera Alfa' },
  { id: 'general_pods', label: 'Farda General' },
  { id: 'hazmat_suit', label: 'Traje Hazmat' },
  { id: 'space_suit', label: 'Traje Espacial EVA' },
  { id: 'olympian_robe', label: 'Manto Olímpico' },
  { id: 'astral_robe', label: 'Manto Astral' },
  { id: 'pharaoh_regalia', label: 'Manto Faraó' },
  { id: 'cosmic_emperor', label: 'Imperador Cósmico' },
  { id: 'crow_lakers', label: 'Regata #67' },
];

const CUSTOM_HAIR_STYLES: Array<{ id: SkinHairStyle; label: string }> = [
  { id: 'none', label: 'Sem Cabelo' },
  { id: 'swept', label: 'Penteado' },
  { id: 'spiky', label: 'Espetado' },
  { id: 'long_back', label: 'Longo Atrás' },
  { id: 'afro', label: 'Black Power' },
  { id: 'mohawk', label: 'Moicano' },
  { id: 'pompadour', label: 'Topete Pompadour' },
  { id: 'dreads', label: 'Dreads' },
  { id: 'ponytail', label: 'Rabo de Cavalo' },
  { id: 'twin_tails', label: 'Maria Chiquinha' },
  { id: 'bob_cut', label: 'Corte Chanel' },
  { id: 'anime_wild', label: 'Anime Selvagem' },
  { id: 'bald_fade', label: 'Degradê Curto' },
];

const CUSTOM_FACIAL_HAIRS: Array<{ id: SkinFacialHair; label: string }> = [
  { id: 'none', label: 'Sem Barba' },
  { id: 'mustache', label: 'Bigode' },
  { id: 'goatee', label: 'Cavanhaque' },
  { id: 'full_beard', label: 'Barba Cheia' },
  { id: 'viking_beard', label: 'Barba Viking' },
  { id: 'stubble', label: 'Barba Rala' },
  { id: 'imperial_stache', label: 'Bigode Imperial' },
  { id: 'mutton_chops', label: 'Costeletas' },
  { id: 'soul_patch', label: 'Mosquinha' },
];

const CUSTOM_HAT_STYLES: Array<{ id: SkinHatStyle; label: string }> = [
  { id: 'none', label: 'Sem Chapéu' },
  { id: 'fedora', label: 'Fedora' },
  { id: 'panama', label: 'Chapéu Panamá' },
  { id: 'top_hat', label: 'Cartola' },
  { id: 'straw_hat', label: 'Chapéu de Palha' },
  { id: 'cowboy_hat', label: 'Cowboy' },
  { id: 'sombrero', label: 'Sombrero' },
  { id: 'cap', label: 'Boné' },
  { id: 'beanie', label: 'Gorro' },
  { id: 'bunny_beanie', label: 'Gorro Orelhinhas' },
  { id: 'beret', label: 'Boina' },
  { id: 'military_cap', label: 'Quepe Militar' },
  { id: 'police_cap', label: 'Quepe Polícia' },
  { id: 'chef_hat', label: 'Chapéu Chef' },
  { id: 'graduate_cap', label: 'Capelo Formatura' },
  { id: 'wizard_hat', label: 'Chapéu Mago' },
  { id: 'pirate_tricorn', label: 'Tricórnio Pirata' },
  { id: 'viking_helm', label: 'Elmo Viking' },
  { id: 'samurai_helm', label: 'Elmo Samurai' },
  { id: 'helmet_tactical', label: 'Capacete Tático' },
  { id: 'cyber_helm', label: 'Capacete Cyber' },
  { id: 'astronaut_helm', label: 'Capacete Espacial' },
  { id: 'hood', label: 'Capuz Sombrio' },
  { id: 'ushanka', label: 'Ushanka' },
  { id: 'turban', label: 'Turbante' },
  { id: 'pharaoh_crown', label: 'Coroa Faraó' },
  { id: 'jester_cap', label: 'Chapéu Bobo' },
];

const CUSTOM_EYEWEAR: Array<{ id: SkinEyewear; label: string }> = [
  { id: 'none', label: 'Nenhum' },
  { id: 'shades', label: 'Óculos Escuros' },
  { id: 'gold_shades', label: 'Óculos Dourado' },
  { id: 'round_glasses', label: 'Óculos Redondo' },
  { id: 'star_shades', label: 'Óculos Estrela' },
  { id: 'neon_visor', label: 'Visor Neon' },
  { id: 'cyber_goggles', label: 'Óculos Cyber' },
  { id: 'vr_headset', label: 'Headset VR' },
  { id: 'scouter', label: 'Scouter Energia' },
  { id: 'monocle', label: 'Monóculo' },
  { id: 'eyepatch', label: 'Tapa-Olho Pirata' },
  { id: 'oni_half_mask', label: 'Meia-Máscara Oni' },
];

const CUSTOM_BACK_ACCESSORIES: Array<{ id: SkinBackAccessory; label: string }> = [
  { id: 'none', label: 'Nenhum' },
  { id: 'cape', label: 'Capa Real' },
  { id: 'wings', label: 'Asas' },
  { id: 'jetpack', label: 'Jetpack' },
  { id: 'scarf', label: 'Cachecol' },
  { id: 'spikes_back', label: 'Espinhos' },
  { id: 'backpack', label: 'Mochila Aventura' },
  { id: 'katana_pack', label: 'Bainha Katanas' },
  { id: 'demon_tail', label: 'Cauda Demoníaca' },
  { id: 'dual_cannons', label: 'Canhões Duplos' },
  { id: 'banner_flags', label: 'Bandeiras Samurai' },
  { id: 'energy_halo_back', label: 'Anel Energia Costas' },
  { id: 'guitar_back', label: 'Guitarra nas Costas' },
];

const CUSTOM_WING_STYLES: Array<{ id: SkinWingStyle; label: string }> = [
  { id: 'feathered', label: 'Penas' },
  { id: 'bat', label: 'Morcego' },
  { id: 'mecha', label: 'Mecha' },
  { id: 'seraph', label: 'Serafim' },
  { id: 'dragon', label: 'Dragão' },
  { id: 'cyber_holo', label: 'Cyber Holo' },
  { id: 'butterfly', label: 'Borboleta' },
  { id: 'bone_wings', label: 'Ossos' },
];

const CUSTOM_HEADGEAR_EXTRAS: Array<{ id: SkinHeadgearExtra; label: string }> = [
  { id: 'none', label: 'Nenhum' },
  { id: 'crown', label: 'Coroa Real' },
  { id: 'flaming_crown', label: 'Coroa Flamejante' },
  { id: 'horns', label: 'Chifres' },
  { id: 'devil_horns_long', label: 'Chifres Longos' },
  { id: 'oni_horns', label: 'Chifres Oni' },
  { id: 'laurel', label: 'Louros' },
  { id: 'antenna', label: 'Antena' },
  { id: 'cat_ears', label: 'Orelhas de Gato' },
  { id: 'bunny_ears', label: 'Orelhas de Coelho' },
  { id: 'cyber_ears', label: 'Orelhas Cyber' },
  { id: 'third_eye', label: 'Terceiro Olho' },
  { id: 'halo', label: 'Auréola Topo' },
];

const CUSTOM_PATTERNS: Array<{ id: SkinPattern; label: string }> = [
  { id: 'solid', label: 'Sólido' },
  { id: 'striped', label: 'Listras' },
  { id: 'neon_trim', label: 'Neon Trim' },
  { id: 'camo', label: 'Camuflado' },
  { id: 'checkered', label: 'Quadriculado' },
  { id: 'lightning', label: 'Raios' },
  { id: 'tribal', label: 'Tribal' },
  { id: 'starfield', label: 'Estrelas' },
  { id: 'hazard', label: 'Faixa Perigo' },
  { id: 'royal_crest', label: 'Brasão Real' },
];

const CUSTOM_SKIN_TONE_SWATCHES = [
  '#f8fafc',
  '#f5d0b5',
  '#e0ac84',
  '#b6784e',
  '#6b422a',
  '#3f2618',
  '#8e9093',
  '#18181b',
  '#22c55e',
  '#38bdf8',
  '#ef4444',
  '#a855f7',
  '#facc15',
  '#ec4899',
];

const CUSTOM_OUTFIT_SWATCHES = [
  '#f8fafc',
  '#0c0c0e',
  '#1e293b',
  '#7f1d1d',
  '#dc2626',
  '#14532d',
  '#16a34a',
  '#1e3a8a',
  '#2563eb',
  '#581c87',
  '#a855f7',
  '#ca8a04',
  '#facc15',
  '#06b6d4',
  '#f97316',
  '#ec4899',
];

type CustomizerSectionId = 'all' | 'skin' | 'body' | 'hair' | 'head' | 'eyeback' | 'material';

export const SkinsModal: React.FC<SkinsModalProps> = ({
  currentSkinId,
  customSkinConfig,
  ownerUnlocked = false,
  onSelectSkin,
  onChangeCustomSkin,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | 'custom' | SkinCategory>(() =>
    currentSkinId === CUSTOM_SKIN_ID ? 'custom' : 'all',
  );
  const [customSection, setCustomSection] = useState<CustomizerSectionId>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const gridScrollRef = useRef<HTMLDivElement | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<SkinCategory, number> = {
      papa: 0,
      terno: 0,
      chefes: 0,
      militar: 0,
      cosmico: 0,
    };
    for (const s of SKIN_CATALOG) {
      counts[s.category] += 1;
    }
    return counts;
  }, []);

  const query = search.trim().toLowerCase();
  const items = useMemo(() => {
    return SKIN_CATALOG.filter((s) => {
      if (filter !== 'all' && filter !== 'custom' && s.category !== filter) return false;
      if (!query) return true;
      return s.name.toLowerCase().includes(query) || s.desc.toLowerCase().includes(query);
    });
  }, [filter, query]);

  const totalPages = Math.max(1, Math.ceil(items.length / SKINS_PER_PAGE));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [filter, query]);

  useEffect(() => {
    if (gridScrollRef.current) {
      gridScrollRef.current.scrollTop = 0;
    }
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = 0;
    }
  }, [safePage, filter]);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * SKINS_PER_PAGE;
    return items.slice(start, start + SKINS_PER_PAGE);
  }, [items, safePage]);

  const jumpToEquipped = () => {
    if (currentSkinId === CUSTOM_SKIN_ID) {
      setFilter('custom');
      return;
    }
    setFilter('all');
    setSearch('');
    const idx = SKIN_CATALOG.findIndex((s) => s.id === currentSkinId);
    if (idx >= 0) {
      setPage(Math.floor(idx / SKINS_PER_PAGE) + 1);
    } else {
      setPage(1);
    }
  };

  const equippedSkin = useMemo(() => {
    if (currentSkinId === CUSTOM_SKIN_ID) {
      return buildCustomSkinDef(customSkinConfig);
    }
    return ALL_SKINS_WITH_OWNER.find((s) => s.id === currentSkinId) ?? SKIN_CATALOG[0];
  }, [currentSkinId, customSkinConfig]);

  const updateCustom = <K extends keyof CustomSkinConfig>(
    key: K,
    value: CustomSkinConfig[K],
  ) => {
    onChangeCustomSkin({
      ...customSkinConfig,
      [key]: value,
    });
  };

  const tabs: Array<{ id: 'all' | 'custom' | SkinCategory; label: string }> = [
    { id: 'all', label: `Todas (${SKIN_CATALOG.length})` },
    { id: 'papa', label: `Papa-Pau (${categoryCounts.papa})` },
    { id: 'terno', label: `Terno & Exus (${categoryCounts.terno})` },
    { id: 'chefes', label: `Chefes & Deuses (${categoryCounts.chefes})` },
    { id: 'militar', label: `Militar & Cyber (${categoryCounts.militar})` },
    { id: 'cosmico', label: `Cósmico (${categoryCounts.cosmico})` },
    { id: 'custom', label: 'Customizar' },
  ];

  const propLabel =
    equippedSkin.uniqueProp && equippedSkin.uniqueProp !== 'none'
      ? UNIQUE_PROP_LABELS[equippedSkin.uniqueProp]
      : null;

  return (
    <div className="fixed inset-0 bg-zinc-950/92 flex items-center justify-center p-1.5 sm:p-3 lg:p-4 z-50">
      <div className="max-w-5xl w-full h-[95dvh] [@media(max-height:520px)]:h-[96dvh] lg:h-[90dvh] max-h-[840px] flex flex-col bg-zinc-900 border-2 border-amber-400/80 rounded-2xl sm:rounded-3xl p-2.5 sm:p-3.5 [@media(max-height:520px)]:p-2 lg:p-5 text-white shadow-2xl overflow-hidden">
        <div className="flex justify-between items-center mb-2 [@media(max-height:520px)]:mb-1.5 shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Palette className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300 theme-accent-text shrink-0" />
            <div className="min-w-0">
              <h2 className="font-game text-base sm:text-lg [@media(max-height:520px)]:text-sm lg:text-2xl text-amber-300 theme-accent-text leading-none truncate">
                Skins 3D ({SKIN_CATALOG.length})
              </h2>
              <p className="text-[10px] sm:text-xs text-zinc-400 mt-0.5 sm:mt-1 truncate [@media(max-height:520px)]:hidden">
                Equipada:{' '}
                <span className="text-emerald-300 theme-secondary-text font-semibold">{equippedSkin.name}</span>
              </p>
            </div>
          </div>

          {filter !== 'custom' && (
            <div className="relative hidden [@media(max-height:520px)]:block flex-1 max-w-[230px]">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar skin..."
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-lg pl-8 pr-2.5 py-1 text-xs text-white outline-none"
              />
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={jumpToEquipped}
              className="theme-btn-secondary border rounded-xl px-2 py-1.5 [@media(max-height:520px)]:py-1 text-xs font-semibold cursor-pointer inline-flex items-center gap-1 hover:brightness-110"
              title="Localizar skin equipada"
            >
              <Check className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Equipada</span>
            </button>
            <button
              onClick={onClose}
              className="theme-card hover:brightness-110 border rounded-xl px-2.5 sm:px-3 py-1.5 [@media(max-height:520px)]:py-1 text-xs sm:text-sm font-medium flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Fechar</span>
            </button>
          </div>
        </div>

        {filter !== 'custom' && (
          <div className="relative mb-2 [@media(max-height:520px)]:hidden shrink-0">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Buscar entre as ${SKIN_CATALOG.length} skins...`}
              className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm text-white outline-none"
            />
          </div>
        )}

        <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5 mb-2 [@media(max-height:520px)]:mb-1.5 shrink-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:pb-0">
          {tabs.map((tabItem) => (
            <button
              key={tabItem.id}
              onClick={() => {
                setFilter(tabItem.id);
                if (tabItem.id === 'custom' && currentSkinId !== CUSTOM_SKIN_ID) {
                  onSelectSkin(CUSTOM_SKIN_ID);
                }
              }}
              className={`py-1.5 [@media(max-height:520px)]:py-1 px-2.5 lg:px-2 rounded-xl font-game text-[11px] sm:text-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                filter === tabItem.id
                  ? tabItem.id === 'custom'
                    ? 'bg-emerald-400 text-zinc-950 font-bold'
                    : 'bg-amber-400 text-zinc-950 font-bold'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>

        <div
          ref={bodyScrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain [@media(min-width:560px)_and_(orientation:landscape)]:overflow-hidden md:overflow-hidden grid grid-cols-1 [@media(min-width:560px)_and_(orientation:landscape)]:grid-cols-[190px_1fr] md:grid-cols-[240px_1fr] lg:grid-cols-[270px_1fr] gap-2.5 sm:gap-3 pr-0.5"
        >
          {/* Live Interactive 3D Studio Preview */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-2.5 sm:p-3 [@media(max-height:520px)]:p-2 flex flex-col gap-1.5 sm:gap-2 [@media(max-height:520px)]:gap-1 shrink-0 [@media(min-width:560px)_and_(orientation:landscape)]:min-h-0 [@media(max-height:520px)]:overflow-hidden md:min-h-0 md:overflow-y-auto">
            <Skin3DPreviewCanvas skinId={equippedSkin.id} customSkinConfig={customSkinConfig} />
            <div className="min-w-0 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-game text-xs sm:text-sm md:text-base text-amber-300 truncate">{equippedSkin.name}</h3>
                <span className="text-[10px] font-semibold text-zinc-400 shrink-0">360°</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5 sm:mt-1 line-clamp-2 sm:line-clamp-3 [@media(max-height:520px)]:hidden">{equippedSkin.desc}</p>
              <div className="mt-1.5 sm:mt-2 flex flex-wrap gap-1 [@media(max-height:520px)]:hidden">
                <span className="text-[10px] bg-zinc-900 border border-zinc-700 text-zinc-200 px-2 py-0.5 rounded-md">
                  {SURFACE_STYLE_LABELS[equippedSkin.surfaceStyle]}
                </span>
                <span className="text-[10px] bg-zinc-900 border border-zinc-700 text-amber-200 px-2 py-0.5 rounded-md">
                  {MATERIAL_FINISH_LABELS[equippedSkin.materialFinish]}
                </span>
                {propLabel && (
                  <span className="text-[10px] bg-emerald-950/70 border border-emerald-700/70 text-emerald-300 px-2 py-0.5 rounded-md">
                    {propLabel}
                  </span>
                )}
              </div>
            </div>
          </div>

          {filter === 'custom' ? (
            <div
              ref={gridScrollRef}
              className="[@media(min-width:560px)_and_(orientation:landscape)]:min-h-0 [@media(min-width:560px)_and_(orientation:landscape)]:overflow-y-auto md:min-h-0 md:overflow-y-auto overscroll-contain pr-0.5 space-y-3"
            >
              <div className="bg-zinc-950 border border-emerald-500/40 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-game text-sm text-emerald-300">
                    Estúdio de Customização 3D ({CUSTOM_BODY_VARIANTS.length} roupas · {CUSTOM_HAT_STYLES.length} chapéus · {Object.keys(SURFACE_STYLE_LABELS).length} texturas)
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Combine roupas, armaduras, cabelos, chapéus, acessórios, texturas, materiais e estampas em tempo real.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeCustomSkin(randomizeCustomSkinConfig())}
                    className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-xl px-3 py-1.5 text-xs font-game font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Aleatório</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCustomSkin({ ...DEFAULT_CUSTOM_SKIN_CONFIG })}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-600 rounded-xl px-3 py-1.5 text-xs font-game text-zinc-100 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                    <span>Resetar Branca</span>
                  </button>
                </div>
              </div>

              {/* Sub-category navigation inside Customizar */}
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Todas Categorias' },
                    { id: 'skin', label: 'Pele & Rosto' },
                    { id: 'body', label: `Roupas & Armaduras (${CUSTOM_BODY_VARIANTS.length})` },
                    { id: 'hair', label: `Cabelo & Barba (${CUSTOM_HAIR_STYLES.length + CUSTOM_FACIAL_HAIRS.length})` },
                    { id: 'head', label: `Chapéus & Cabeça (${CUSTOM_HAT_STYLES.length + CUSTOM_HEADGEAR_EXTRAS.length})` },
                    { id: 'eyeback', label: `Óculos & Costas (${CUSTOM_EYEWEAR.length + CUSTOM_BACK_ACCESSORIES.length})` },
                    { id: 'material', label: `Props, Texturas & Estampas (${Object.keys(SURFACE_STYLE_LABELS).length})` },
                  ] as Array<{ id: CustomizerSectionId; label: string }>
                ).map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setCustomSection(sec.id)}
                    className={`px-2.5 py-1 rounded-xl border text-[11px] font-game transition cursor-pointer ${
                      customSection === sec.id
                        ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </div>

              {/* Pele & Rosto */}
              {(customSection === 'all' || customSection === 'skin') && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
                  <div className="font-game text-xs text-amber-300">Pele, Rosto & Olhos</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-[11px] text-zinc-400 mb-1 flex items-center justify-between">
                        <span>Cor da Pele</span>
                        <input
                          type="color"
                          value={customSkinConfig.primaryCss}
                          onChange={(e) => updateCustom('primaryCss', e.target.value)}
                          aria-label="Cor da Pele"
                          className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {CUSTOM_SKIN_TONE_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateCustom('primaryCss', hex)}
                            className={`w-6 h-6 rounded-lg border-2 cursor-pointer ${
                              customSkinConfig.primaryCss.toLowerCase() === hex
                                ? 'border-amber-400 scale-110'
                                : 'border-zinc-700'
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Cor de pele ${hex}`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-[11px] text-zinc-400">Tipo de Rosto</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCustom('humanFace', true)}
                          className={`py-1.5 rounded-xl border text-xs font-game cursor-pointer ${
                            customSkinConfig.humanFace
                              ? 'bg-emerald-500 text-zinc-950 font-bold border-emerald-400'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                          }`}
                        >
                          Humano
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCustom('humanFace', false)}
                          className={`py-1.5 rounded-xl border text-xs font-game cursor-pointer ${
                            !customSkinConfig.humanFace
                              ? 'bg-rose-500 text-white font-bold border-rose-400'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                          }`}
                        >
                          Monstro
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-zinc-400">Cor dos Olhos</span>
                        <input
                          type="color"
                          value={customSkinConfig.eyeCss}
                          onChange={(e) => updateCustom('eyeCss', e.target.value)}
                          aria-label="Cor dos Olhos"
                          className="w-10 h-6 bg-transparent border-0 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Corpo, Roupas & Armaduras */}
              {(customSection === 'all' || customSection === 'body') && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
                  <div className="font-game text-xs text-amber-300">
                    Roupas, Trajes & Armaduras ({CUSTOM_BODY_VARIANTS.length})
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                    {CUSTOM_BODY_VARIANTS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => updateCustom('bodyVariant', v.id)}
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-game text-left truncate cursor-pointer ${
                          customSkinConfig.bodyVariant === v.id
                            ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                    <div>
                      <div className="text-[11px] text-zinc-400 mb-1 flex items-center justify-between">
                        <span>Cor Roupa / Armadura</span>
                        <input
                          type="color"
                          value={customSkinConfig.secondaryCss}
                          onChange={(e) => updateCustom('secondaryCss', e.target.value)}
                          aria-label="Cor da Roupa ou Armadura"
                          className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {CUSTOM_OUTFIT_SWATCHES.slice(0, 8).map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateCustom('secondaryCss', hex)}
                            className={`w-5 h-5 rounded-md border cursor-pointer ${
                              customSkinConfig.secondaryCss.toLowerCase() === hex
                                ? 'border-amber-400 scale-110'
                                : 'border-zinc-700'
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Cor secundária ${hex}`}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-zinc-400 mb-1 flex items-center justify-between">
                        <span>Cor da Camisa</span>
                        <input
                          type="color"
                          value={customSkinConfig.shirtCss}
                          onChange={(e) => updateCustom('shirtCss', e.target.value)}
                          aria-label="Cor da Camisa"
                          className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {['#f8fafc', '#18181b', '#ef4444', '#38bdf8', '#facc15', '#a855f7', '#10b981', '#f97316'].map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateCustom('shirtCss', hex)}
                            className={`w-5 h-5 rounded-md border cursor-pointer ${
                              customSkinConfig.shirtCss.toLowerCase() === hex
                                ? 'border-amber-400 scale-110'
                                : 'border-zinc-700'
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Cor da camisa ${hex}`}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-zinc-400 mb-1 flex items-center justify-between">
                        <span>Cor de Destaque</span>
                        <input
                          type="color"
                          value={customSkinConfig.accentCss}
                          onChange={(e) => updateCustom('accentCss', e.target.value)}
                          aria-label="Cor de Destaque"
                          className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {CUSTOM_OUTFIT_SWATCHES.slice(8).map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateCustom('accentCss', hex)}
                            className={`w-5 h-5 rounded-md border cursor-pointer ${
                              customSkinConfig.accentCss.toLowerCase() === hex
                                ? 'border-amber-400 scale-110'
                                : 'border-zinc-700'
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Cor de destaque ${hex}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Cabelo & Barba */}
              {(customSection === 'all' || customSection === 'hair') && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-game text-xs text-amber-300">
                      Cabelos ({CUSTOM_HAIR_STYLES.length}) & Barbas ({CUSTOM_FACIAL_HAIRS.length})
                    </span>
                    <label className="flex items-center gap-1.5 text-[11px] text-zinc-300">
                      <span>Cor do Cabelo/Barba</span>
                      <input
                        type="color"
                        value={customSkinConfig.hairCss}
                        onChange={(e) => updateCustom('hairCss', e.target.value)}
                        className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                    {CUSTOM_HAIR_STYLES.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => updateCustom('hairStyle', h.id)}
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-game truncate cursor-pointer ${
                          customSkinConfig.hairStyle === h.id
                            ? 'bg-emerald-500 text-zinc-950 font-bold border-emerald-400'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
                    {CUSTOM_FACIAL_HAIRS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateCustom('facialHair', f.id)}
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-game truncate cursor-pointer ${
                          customSkinConfig.facialHair === f.id
                            ? 'bg-emerald-500 text-zinc-950 font-bold border-emerald-400'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Auréola, Chapéus & Cabeça */}
              {(customSection === 'all' || customSection === 'head') && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-game text-xs text-amber-300">
                      Chapéus, Capacetes ({CUSTOM_HAT_STYLES.length}) & Enfeites ({CUSTOM_HEADGEAR_EXTRAS.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCustom('hasHalo', !customSkinConfig.hasHalo)}
                      className={`px-3 py-1 rounded-xl border text-xs font-game cursor-pointer ${
                        customSkinConfig.hasHalo
                          ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-zinc-500'
                      }`}
                    >
                      {customSkinConfig.hasHalo ? 'Auréola: ATIVADA' : 'Auréola: Desativada'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                    {CUSTOM_HAT_STYLES.map((hat) => (
                      <button
                        key={hat.id}
                        type="button"
                        onClick={() => updateCustom('hatStyle', hat.id)}
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-game text-left truncate cursor-pointer ${
                          customSkinConfig.hatStyle === hat.id
                            ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                        }`}
                      >
                        {hat.label}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] text-zinc-400 pt-1">Coroas, Chifres, Orelhas & Auréolas</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                    {CUSTOM_HEADGEAR_EXTRAS.map((hg) => (
                      <button
                        key={hg.id}
                        type="button"
                        onClick={() => updateCustom('headgearExtra', hg.id)}
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-game truncate cursor-pointer ${
                          customSkinConfig.headgearExtra === hg.id
                            ? 'bg-emerald-500 text-zinc-950 font-bold border-emerald-400'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                        }`}
                      >
                        {hg.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Óculos, Costas & Asas */}
              {(customSection === 'all' || customSection === 'eyeback') && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
                  <div className="font-game text-xs text-amber-300">
                    Óculos / Máscaras ({CUSTOM_EYEWEAR.length}) & Costas / Asas ({CUSTOM_BACK_ACCESSORIES.length})
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                    {CUSTOM_EYEWEAR.map((ew) => (
                      <button
                        key={ew.id}
                        type="button"
                        onClick={() => updateCustom('eyewear', ew.id)}
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-game truncate cursor-pointer ${
                          customSkinConfig.eyewear === ew.id
                            ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                        }`}
                      >
                        {ew.label}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] text-zinc-400 pt-1">Acessórios nas Costas</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                    {CUSTOM_BACK_ACCESSORIES.map((bk) => (
                      <button
                        key={bk.id}
                        type="button"
                        onClick={() => updateCustom('backAccessory', bk.id)}
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-game truncate cursor-pointer ${
                          customSkinConfig.backAccessory === bk.id
                            ? 'bg-emerald-500 text-zinc-950 font-bold border-emerald-400'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                        }`}
                      >
                        {bk.label}
                      </button>
                    ))}
                  </div>
                  {customSkinConfig.backAccessory === 'wings' && (
                    <>
                      <div className="text-[11px] text-zinc-400 pt-1">
                        Estilo das Asas ({CUSTOM_WING_STYLES.length})
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {CUSTOM_WING_STYLES.map((ws) => (
                          <button
                            key={ws.id}
                            type="button"
                            onClick={() => updateCustom('wingStyle', ws.id)}
                            className={`px-2 py-1.5 rounded-xl border text-[11px] font-game truncate cursor-pointer ${
                              customSkinConfig.wingStyle === ws.id
                                ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                            }`}
                          >
                            Asa: {ws.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Acessórios Especiais, Texturas, Materiais & Estampas */}
              {(customSection === 'all' || customSection === 'material') && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-game text-xs text-amber-300">
                      Acessórios Especiais ({Object.keys(UNIQUE_PROP_LABELS).length + 1}), Texturas ({Object.keys(SURFACE_STYLE_LABELS).length}), Materiais ({Object.keys(MATERIAL_FINISH_LABELS).length}) & Estampas ({CUSTOM_PATTERNS.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCustom('hasCane', !customSkinConfig.hasCane)}
                      className={`px-3 py-1 rounded-xl border text-xs font-game cursor-pointer ${
                        customSkinConfig.hasCane
                          ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-zinc-500'
                      }`}
                    >
                      {customSkinConfig.hasCane ? 'Bengala Dourada: SIM' : 'Bengala Dourada: NÃO'}
                    </button>
                  </div>

                  <div>
                    <div className="text-[11px] text-zinc-400 mb-1">Estampa Extra no Corpo ({CUSTOM_PATTERNS.length})</div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      {CUSTOM_PATTERNS.map((pat) => (
                        <button
                          key={pat.id}
                          type="button"
                          onClick={() => updateCustom('pattern', pat.id)}
                          className={`px-2 py-1.5 rounded-xl border text-[11px] font-game truncate cursor-pointer ${
                            customSkinConfig.pattern === pat.id
                              ? 'bg-emerald-500 text-zinc-950 font-bold border-emerald-400'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                          }`}
                        >
                          {pat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-zinc-400 mb-1">Acabamento PBR do Material ({Object.keys(MATERIAL_FINISH_LABELS).length})</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-1.5">
                      {(Object.keys(MATERIAL_FINISH_LABELS) as SkinMaterialFinish[]).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => updateCustom('materialFinish', k)}
                          className={`px-2 py-1.5 rounded-xl border text-[11px] font-game truncate cursor-pointer ${
                            customSkinConfig.materialFinish === k
                              ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                          }`}
                        >
                          {MATERIAL_FINISH_LABELS[k]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-zinc-400 mb-1">Texturas & Padronagens 3D ({Object.keys(SURFACE_STYLE_LABELS).length})</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto pr-1">
                      {(Object.keys(SURFACE_STYLE_LABELS) as SkinSurfaceStyle[]).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => updateCustom('surfaceStyle', k)}
                          className={`px-2 py-1.5 rounded-xl border text-[11px] font-game text-left truncate cursor-pointer ${
                            customSkinConfig.surfaceStyle === k
                              ? 'bg-emerald-500 text-zinc-950 font-bold border-emerald-400'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                          }`}
                        >
                          {SURFACE_STYLE_LABELS[k]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-zinc-400 mb-1">Acessórios & Props Únicos 3D ({Object.keys(UNIQUE_PROP_LABELS).length + 1})</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto pr-1">
                      <button
                        type="button"
                        onClick={() => updateCustom('uniqueProp', 'none')}
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-game text-left truncate cursor-pointer ${
                          customSkinConfig.uniqueProp === 'none'
                            ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                        }`}
                      >
                        Nenhum Acessório
                      </button>
                      {(Object.keys(UNIQUE_PROP_LABELS) as Array<keyof typeof UNIQUE_PROP_LABELS>).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => updateCustom('uniqueProp', k as SkinUniqueProp)}
                          className={`px-2 py-1.5 rounded-xl border text-[11px] font-game text-left truncate cursor-pointer ${
                            customSkinConfig.uniqueProp === k
                              ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
                          }`}
                        >
                          {UNIQUE_PROP_LABELS[k]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Skin Selection Cards Grid */
            <div
              ref={gridScrollRef}
              className="[@media(min-width:560px)_and_(orientation:landscape)]:min-h-0 [@media(min-width:560px)_and_(orientation:landscape)]:overflow-y-auto md:min-h-0 md:overflow-y-auto overscroll-contain pr-0.5 grid grid-cols-1 sm:grid-cols-2 gap-2 content-start"
            >
              {(filter === 'all' || filter === 'chefes') &&
                safePage === 1 &&
                (!query ||
                  OWNER_KRATOS_SKINS.some(
                    (ks) =>
                      ks.name.toLowerCase().includes(query) ||
                      ks.desc.toLowerCase().includes(query) ||
                      'kratos'.includes(query) ||
                      'god of war'.includes(query),
                  )) && (
                  <div className="col-span-full bg-gradient-to-br from-amber-950/60 via-zinc-950 to-red-950/50 border-2 border-amber-400/75 rounded-2xl p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5">
                        <Crown className="w-4 h-4 text-amber-300" />
                        <span className="font-game text-xs sm:text-sm text-amber-300">
                          Exclusivo Owner — Kratos (God of War)
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                          ownerUnlocked
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                        }`}
                      >
                        {ownerUnlocked ? (
                          <>
                            <Crown className="w-3 h-3" />
                            <span>OWNER LIBERADO · 4 ARMAS DIVINAS</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>BLOQUEADO (EXCLUSIVO OWNER)</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {OWNER_KRATOS_SKINS.map((skin) => {
                        const equipped = skin.id === currentSkinId;
                        return (
                          <button
                            key={skin.id}
                            type="button"
                            disabled={!ownerUnlocked}
                            onClick={() => {
                              if (ownerUnlocked) onSelectSkin(skin.id);
                            }}
                            className={`text-left rounded-2xl border-2 p-2.5 flex items-center gap-2.5 transition ${
                              !ownerUnlocked
                                ? 'bg-zinc-950/75 border-zinc-800 opacity-60 cursor-not-allowed'
                                : equipped
                                  ? 'bg-amber-950/65 border-amber-400 shadow-lg cursor-pointer'
                                  : 'bg-zinc-950 border-amber-500/40 hover:border-amber-300 cursor-pointer'
                            }`}
                          >
                            <SkinAvatarPreview skin={skin} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="font-game text-xs sm:text-sm text-amber-200 truncate">
                                  {skin.name}
                                </span>
                                {equipped ? (
                                  <span className="bg-emerald-500 text-zinc-950 text-[9px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0">
                                    <Check className="w-2.5 h-2.5" />
                                    <span>USO</span>
                                  </span>
                                ) : !ownerUnlocked ? (
                                  <span className="bg-zinc-800 text-zinc-400 text-[9px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0">
                                    <Lock className="w-2.5 h-2.5" />
                                    <span>OWNER</span>
                                  </span>
                                ) : (
                                  <span className="bg-amber-400/20 text-amber-300 border border-amber-400/50 text-[9px] font-bold px-1.5 py-0.5 rounded-md shrink-0">
                                    OWNER
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                                {skin.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              {pageItems.length === 0 ? (
                <div className="col-span-full text-center text-zinc-500 text-sm py-10">
                  Nenhuma skin encontrada para &ldquo;{search}&rdquo;.
                </div>
              ) : (
                pageItems.map((skin) => {
                  const equipped = skin.id === currentSkinId;
                  return (
                    <button
                      key={skin.id}
                      onClick={() => onSelectSkin(skin.id)}
                      className={`text-left rounded-2xl border-2 p-2.5 flex items-center gap-2.5 transition cursor-pointer ${
                        equipped
                          ? 'bg-amber-950/50 border-amber-400 shadow-lg'
                          : 'bg-zinc-950 border-zinc-800 hover:border-zinc-500'
                      }`}
                    >
                      <SkinAvatarPreview skin={skin} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-game text-xs sm:text-sm text-white truncate">
                            {skin.name}
                          </span>
                          {equipped && (
                            <span className="bg-emerald-500 text-zinc-950 text-[9px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0">
                              <Check className="w-2.5 h-2.5" />
                              <span>USO</span>
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">{skin.desc}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Pagination / Footer */}
        <div className="mt-2 [@media(max-height:520px)]:mt-1.5 pt-2 [@media(max-height:520px)]:pt-1.5 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
          {filter === 'custom' ? (
            <>
              <span className="text-emerald-300 font-semibold">
                Skin Personalizada salva automaticamente no seu dispositivo e sincronizada no Multiplayer.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-game font-bold px-4 py-1.5 rounded-xl cursor-pointer"
              >
                Usar Skin Personalizada
              </button>
            </>
          ) : (
            <>
              <span className="text-zinc-400 font-num">
                {items.length} skin{items.length !== 1 ? 's' : ''} · Página {safePage} de {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                {totalPages > 2 && (
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage(1)}
                    className="hidden sm:inline-flex bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 border border-zinc-700 rounded-xl px-2 py-1.5 text-zinc-300 font-num cursor-pointer disabled:cursor-default"
                    title="Primeira página"
                  >
                    1
                  </button>
                )}
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 border border-zinc-600 rounded-xl px-2.5 py-1.5 text-zinc-200 font-game flex items-center gap-1 cursor-pointer disabled:cursor-default"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Anterior</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 border border-zinc-600 rounded-xl px-2.5 py-1.5 text-zinc-200 font-game flex items-center gap-1 cursor-pointer disabled:cursor-default"
                >
                  <span>Próxima</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                {totalPages > 2 && (
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage(totalPages)}
                    className="hidden sm:inline-flex bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 border border-zinc-700 rounded-xl px-2 py-1.5 text-zinc-300 font-num cursor-pointer disabled:cursor-default"
                    title="Última página"
                  >
                    {totalPages}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface PublicRoomsModalProps {
  rooms: PublicRoomInfo[];
  loading?: boolean;
  onRefresh: () => void;
  onJoinRoom: (code: string) => void;
  onCreatePublicRoom: () => void;
  onClose: () => void;
}

export const PublicRoomsModal: React.FC<PublicRoomsModalProps> = ({
  rooms,
  loading = false,
  onRefresh,
  onJoinRoom,
  onCreatePublicRoom,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  const filtered = rooms.filter((r) => {
    if (!q) return true;
    return (
      r.code.toLowerCase().includes(q) ||
      r.title.toLowerCase().includes(q) ||
      r.hostName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 bg-zinc-950/76 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 z-50">
      <div className="max-w-2xl w-full max-h-[90dvh] flex flex-col theme-surface backdrop-blur-2xl border border-emerald-400/45 rounded-2xl p-4 sm:p-6 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-3 gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <Globe className="w-6 h-6 text-emerald-400 theme-secondary-text shrink-0" />
            <div>
              <h2 className="font-game text-xl sm:text-2xl text-emerald-300 theme-secondary-text leading-none">
                Salas Públicas ({rooms.length})
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Salas privadas com código não aparecem aqui
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onRefresh}
              disabled={loading}
              className="theme-card hover:brightness-110 disabled:opacity-50 border rounded-xl p-2 text-emerald-300 theme-secondary-text transition cursor-pointer"
              title="Atualizar Lista"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="theme-card hover:brightness-110 border rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Fechar</span>
            </button>
          </div>
        </div>

        <div className="relative mb-3 shrink-0">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar sala por nome, código ou anfitrião..."
            className="w-full bg-zinc-950 border border-zinc-700 focus:border-emerald-400 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-white outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[180px]">
          {loading && rooms.length === 0 ? (
            <div className="text-center text-zinc-400 text-sm py-12">
              Buscando salas públicas...
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-10 space-y-3 bg-zinc-950/60 border border-zinc-800 rounded-2xl px-4">
              <Globe className="w-8 h-8 text-zinc-500 mx-auto" />
              <div className="text-sm font-semibold text-zinc-300">
                {rooms.length === 0
                  ? 'Nenhuma sala pública ativa no momento.'
                  : `Nenhuma sala encontrada para "${search}".`}
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onRefresh}
                  className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl px-3 py-2 text-xs font-game text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Atualizar</span>
                </button>
                <button
                  type="button"
                  onClick={onCreatePublicRoom}
                  className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-xl px-3.5 py-2 text-xs font-game font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Criar Sala Pública</span>
                </button>
              </div>
            </div>
          ) : (
            filtered.map((rm) => {
              const full = rm.players >= rm.maxPlayers;
              return (
                <div
                  key={rm.code}
                  className="bg-zinc-950 border border-zinc-800 hover:border-emerald-500/60 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-game text-sm sm:text-base text-white truncate">
                        {rm.title || `Arena ${rm.code}`}
                      </span>
                      <span className="bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 font-num text-[10px] font-bold px-2 py-0.5 rounded-md">
                        {rm.code}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap text-[11px] text-zinc-400">
                      <span>Anfitrião: <strong className="text-zinc-200">{rm.hostName || 'Jogador'}</strong></span>
                      <span>·</span>
                      <span className="font-num text-emerald-300 font-bold">
                        {rm.players}/{rm.maxPlayers} jogadores
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {rm.roomTier && rm.roomTier !== 'normal' && (
                        <span className="bg-amber-400/20 border border-amber-400/60 text-amber-200 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase">
                          {rm.roomTier === 'vip'
                            ? 'VIP Owner'
                            : rm.roomTier === 'evento'
                              ? 'Evento'
                              : 'Sala Especial'}
                        </span>
                      )}
                      {rm.roomLocked && (
                        <span className="bg-rose-500/20 border border-rose-400/50 text-rose-200 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Trancada
                        </span>
                      )}
                      {!rm.pvpEnabled && (
                        <span className="bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Trégua
                        </span>
                      )}
                      {rm.damageMult > 1 && (
                        <span className="bg-red-500/20 border border-red-400/40 text-red-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Dano {rm.damageMult}x
                        </span>
                      )}
                      {rm.speedArena && (
                        <span className="bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Turbo
                        </span>
                      )}
                      {rm.lowGravity && (
                        <span className="bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Baixa Grav.
                        </span>
                      )}
                      {rm.vampirePvp && (
                        <span className="bg-rose-500/20 border border-rose-400/40 text-rose-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Vampiro
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={full}
                    onClick={() => onJoinRoom(rm.code)}
                    className="bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-game font-bold text-xs sm:text-sm px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition"
                  >
                    <span>{full ? 'Lotada' : 'Entrar'}</span>
                    {!full && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

interface AdminAbuseModalProps {
  unlocked: boolean;
  hud: HudSnapshot;
  playerNick: string;
  serverBase: string;
  onClose: () => void;
  onTriggerEvent: (eventId: string) => void;
  onSetGlobalTheme: (themeId: GlobalThemeId | null) => Promise<{ ok: boolean; error?: string }>;
  onClearNetError?: () => void;
}

export const AdminAbuseModal: React.FC<AdminAbuseModalProps> = ({
  unlocked,
  hud,
  playerNick,
  serverBase,
  onClose,
  onTriggerEvent,
  onSetGlobalTheme,
  onClearNetError,
}) => {
  const isOwnerReady = unlocked || hud.ownerUnlocked;
  const isMp = hud.multiplayer.mode === 'multiplayer';
  const [tab, setTab] = useState<'themes' | 'events' | 'announce'>('themes');
  const [themeSearch, setThemeSearch] = useState('');
  const [themeGroup, setThemeGroup] = useState<'all' | 'myth' | 'festive' | 'scifi'>('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'Todas' | AbuseEventCategory>('Todas');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [themeBusyId, setThemeBusyId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Global Announcements state (moved from OwnerModal into Admin Abuse)
  const [audience, setAudience] = useState<AnnouncementAudience>('all');
  const [globalTitle, setGlobalTitle] = useState('COMUNICADO DOS DONOS');
  const [globalText, setGlobalText] = useState('');
  const [globalBusy, setGlobalBusy] = useState(false);
  const [globalFeedback, setGlobalFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const activeEv = isMp ? hud.multiplayer.activeEvent : null;
  const remainingSec = activeEv ? Math.max(0, Math.ceil((activeEv.endsAt - nowMs) / 1000)) : 0;
  const activeGlobalTheme = hud.globalTheme;

  const filteredThemes = useMemo(() => {
    const q = themeSearch.trim().toLowerCase();
    const mythIds = new Set<string>([
      'grecia_olimpo',
      'mitologia_nordica',
      'roma_imperio',
      'era_medieval',
      'egito',
      'samurai',
      'dinossauros',
      'piratas',
      'faroeste',
      'atlantida_abismo',
    ]);
    const festiveIds = new Set<string>([
      'halloween',
      'natal',
      'ano_novo',
      'pascoa',
      'carnaval',
      'sao_joao',
      'dia_mortos',
      'olimpiadas',
      'copa',
      'doce',
    ]);
    return GLOBAL_THEME_EVENTS.filter((th) => {
      if (themeGroup === 'myth' && !mythIds.has(th.id)) return false;
      if (themeGroup === 'festive' && !festiveIds.has(th.id)) return false;
      if (themeGroup === 'scifi' && (mythIds.has(th.id) || festiveIds.has(th.id))) return false;
      if (!q) return true;
      return (
        th.name.toLowerCase().includes(q) ||
        th.badge.toLowerCase().includes(q) ||
        th.desc.toLowerCase().includes(q) ||
        th.propsLabel.toLowerCase().includes(q)
      );
    });
  }, [themeSearch, themeGroup]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ADMIN_ABUSE_EVENTS.filter((ev) => {
      if (category !== 'Todas' && ev.category !== category) return false;
      if (!q) return true;
      return (
        ev.name.toLowerCase().includes(q) ||
        ev.desc.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  const handleToggleGlobalTheme = async (themeId: GlobalThemeId | null, label: string) => {
    if (themeBusyId) return;
    setThemeBusyId(themeId ?? 'off');
    setFeedback(null);
    const res = await onSetGlobalTheme(themeId);
    setThemeBusyId(null);
    if (!res.ok) {
      setFeedback(res.error || 'Falha ao atualizar tema global.');
      return;
    }
    setFeedback(
      themeId
        ? `Tema "${label}" ATIVADO para todos os jogadores!`
        : 'Tema global DESATIVADO. O jogo voltou ao normal para todos!',
    );
  };

  const sendOwnerGlobalAnnouncement = async () => {
    const clean = globalText.trim();
    if (!clean || globalBusy) return;
    setGlobalBusy(true);
    setGlobalFeedback(null);
    try {
      const res = await fetch(`${serverBase}/api/owner/global-announce`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        }),
        body: JSON.stringify({
          title: globalTitle.trim() || 'COMUNICADO DOS DONOS',
          text: clean,
          audience,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGlobalFeedback({ ok: false, text: data.error || 'Falha ao disparar anúncio.' });
        return;
      }
      setGlobalText('');
      setGlobalFeedback({
        ok: true,
        text: `Enviado para ${data.delivered ?? 0} jogador(es) em ${data.roomsCount ?? 0} sala(s)!`,
      });
    } catch {
      setGlobalFeedback({ ok: false, text: 'Erro de conexão com o servidor.' });
    } finally {
      setGlobalBusy(false);
    }
  };

  if (!isOwnerReady) {
    return (
      <div className="fixed inset-0 bg-zinc-950/85 flex items-center justify-center p-4 z-50">
        <div className="max-w-md w-full bg-zinc-900 border-2 border-red-500/80 rounded-3xl p-5 text-white shadow-2xl space-y-4 text-center">
          <Lock className="w-10 h-10 text-red-400 mx-auto" />
          <h2 className="font-game text-xl text-red-300">Painel Exclusivo dos Owners</h2>
          <p className="text-xs text-zinc-300">
            O painel <strong className="text-amber-300">Admin Abuse</strong> é restrito exclusivamente aos Owners (Donos).
          </p>
          <button
            onClick={onClose}
            className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl px-4 py-2 text-sm font-game cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-zinc-950/76 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 z-50">
      <div className="max-w-4xl w-full max-h-[92dvh] flex flex-col theme-surface backdrop-blur-2xl border border-orange-500/55 rounded-2xl p-4 sm:p-5 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-3 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-400/80 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-orange-300 theme-accent-text" />
            </div>
            <div className="min-w-0">
              <h2 className="font-game text-lg sm:text-2xl text-orange-300 theme-accent-text leading-none truncate">
                Admin Abuse · Temas, Eventos &amp; Anúncios
              </h2>
              <p className="text-[11px] text-zinc-400 mt-1 truncate">
                Exclusivo Owner ({playerNick}) · {isMp ? `Sala ${hud.multiplayer.roomCode}` : 'Menu / Modo Solo'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isMp && (
              <button
                type="button"
                onClick={() => {
                  onClearNetError?.();
                  onTriggerEvent('ev_stop_events');
                  setFeedback('Eventos da sala encerrados e arena restaurada!');
                }}
                className="bg-red-950/80 hover:bg-red-900 border border-red-500/70 rounded-xl px-2.5 py-1.5 text-xs font-game text-red-200 flex items-center gap-1 cursor-pointer"
                title="Encerrar evento ativo da sala e restaurar clima/regras"
              >
                <Ban className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Encerrar Sala</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="theme-card hover:brightness-110 border rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Fechar</span>
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="grid grid-cols-3 gap-1.5 mb-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setTab('themes')}
            className={`py-2 px-2 rounded-xl font-game text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
              tab === 'themes'
                ? 'bg-amber-400 text-zinc-950 font-bold shadow'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Temas Globais ({GLOBAL_THEME_EVENTS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('events')}
            className={`py-2 px-2 rounded-xl font-game text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
              tab === 'events'
                ? 'bg-orange-500 text-zinc-950 font-bold shadow'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Eventos ({ADMIN_ABUSE_EVENTS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('announce')}
            className={`py-2 px-2 rounded-xl font-game text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
              tab === 'announce'
                ? 'bg-rose-500 text-white font-bold shadow'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            <Radio className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Anúncio Global</span>
          </button>
        </div>

        {activeGlobalTheme && (
          <div
            style={{ borderColor: activeGlobalTheme.accent }}
            className="mb-2.5 bg-zinc-950/90 border rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles
                className="w-4 h-4 shrink-0"
                style={{ color: activeGlobalTheme.accent }}
              />
              <span className="bg-amber-400 text-zinc-950 text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0">
                TEMA ATIVO PARA TODOS
              </span>
              <span className="font-game text-xs sm:text-sm text-white truncate">
                {activeGlobalTheme.name}
              </span>
              <span className="text-[11px] text-zinc-400 hidden sm:inline">
                (por {activeGlobalTheme.byName})
              </span>
            </div>
            <button
              type="button"
              disabled={Boolean(themeBusyId)}
              onClick={() => void handleToggleGlobalTheme(null, activeGlobalTheme.name)}
              className="bg-red-500 hover:bg-red-400 disabled:opacity-60 text-white font-game font-bold text-[11px] px-3 py-1 rounded-xl flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Ban className="w-3 h-3" />
              <span>{themeBusyId === 'off' ? 'Desativando...' : 'Desativar Tema'}</span>
            </button>
          </div>
        )}

        {activeEv && remainingSec > 0 && (
          <div className="mb-2.5 bg-orange-950/75 border border-orange-400/80 rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: activeEv.freeAdmin ? '#f43f5e' : '#fb923c' }}
              />
              <span className="font-game text-xs sm:text-sm text-orange-100 truncate">
                EVENTO NA SALA: {activeEv.name}
              </span>
              {activeEv.freeAdmin && (
                <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0">
                  FREE ADMIN
                </span>
              )}
            </div>
            <div className="text-[11px] font-num text-amber-200 shrink-0">
              Por {activeEv.byName} · {remainingSec}s restantes
            </div>
          </div>
        )}

        {isMp && hud.multiplayer.error && (
          <div className="mb-2 bg-red-950/85 border border-red-500/75 rounded-xl px-3 py-1.5 text-xs text-red-200 font-semibold flex items-center justify-between shrink-0 gap-2">
            <span>{hud.multiplayer.error}</span>
            {onClearNetError && (
              <button onClick={onClearNetError} className="text-red-300 hover:text-white cursor-pointer shrink-0">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {feedback && (
          <div className="mb-2 bg-zinc-950 border border-orange-400/60 rounded-xl px-3 py-1.5 text-xs text-orange-200 font-semibold flex items-center justify-between shrink-0">
            <span>{feedback}</span>
            <button onClick={() => setFeedback(null)} className="text-zinc-400 hover:text-white cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {tab === 'themes' ? (
          <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
            <div className="bg-zinc-950 border border-amber-400/40 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-zinc-300 leading-snug">
                <span className="font-game text-amber-300 block sm:inline sm:mr-1.5">
                  Eventos Temáticos Prontos:
                </span>
                Ao ativar, muda o céu, clima, partículas e decorações 3D no mundo inteiro (Menu, Solo e todas as Salas) até você desativar!
              </div>
              {activeGlobalTheme && (
                <button
                  type="button"
                  disabled={Boolean(themeBusyId)}
                  onClick={() => void handleToggleGlobalTheme(null, activeGlobalTheme.name)}
                  className="bg-zinc-800 hover:bg-red-950 border border-red-500/70 text-red-200 font-game text-xs px-3 py-1.5 rounded-xl cursor-pointer shrink-0"
                >
                  Voltar ao Normal
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={themeSearch}
                  onChange={(e) => setThemeSearch(e.target.value)}
                  placeholder="Buscar tema (Grego, Nórdico, Romano, Steampunk, Atlântida, Medieval...)"
                  className="w-full bg-zinc-950/75 border border-white/15 focus:border-amber-400 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white outline-none"
                />
              </div>
              <span className="text-[11px] font-num text-zinc-400 shrink-0 text-right">
                {filteredThemes.length}/{GLOBAL_THEME_EVENTS.length} temas
              </span>
            </div>

            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'all', label: 'Todos os Temas' },
                  { id: 'myth', label: 'Mitologia & História' },
                  { id: 'festive', label: 'Festas & Épocas' },
                  { id: 'scifi', label: 'Sci-Fi & Mundo' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setThemeGroup(g.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-game transition cursor-pointer whitespace-nowrap shrink-0 ${
                    themeGroup === g.id
                      ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                      : 'bg-zinc-950/65 border-white/10 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredThemes.map((theme) => {
                const isActive = activeGlobalTheme?.id === theme.id;
                const isBusy = themeBusyId === theme.id || (isActive && themeBusyId === 'off');
                return (
                  <div
                    key={theme.id}
                    style={{
                      borderColor: isActive ? theme.accent : undefined,
                    }}
                    className={`rounded-2xl border p-3.5 transition flex flex-col justify-between gap-2.5 ${
                      isActive ? 'bg-zinc-950 shadow-lg' : 'bg-zinc-950/90 border-zinc-800'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: theme.accent }}
                          />
                          <span className="font-game text-sm sm:text-base text-white truncate">
                            {theme.name}
                          </span>
                        </div>
                        <span
                          style={{
                            borderColor: theme.accent,
                            color: theme.accent,
                          }}
                          className="bg-zinc-900 border text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0"
                        >
                          {isActive ? 'ATIVO' : theme.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-snug">{theme.desc}</p>
                      <div className="text-[10px] text-amber-200/90 font-semibold">
                        Cenário 3D: {theme.propsLabel}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(themeBusyId)}
                      onClick={() =>
                        void handleToggleGlobalTheme(isActive ? null : theme.id, theme.name)
                      }
                      className={`w-full py-2 rounded-xl font-game font-bold text-xs sm:text-sm transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5 ${
                        isActive
                          ? 'bg-red-500 hover:bg-red-400 text-white'
                          : 'bg-amber-400 hover:bg-amber-300 text-zinc-950'
                      }`}
                    >
                      {isActive ? (
                        <>
                          <Ban className="w-3.5 h-3.5" />
                          <span>{isBusy ? 'Desativando...' : 'Desativar para Todos'}</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{isBusy ? 'Ativando...' : 'Ativar para Todos'}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : tab === 'events' ? (
          <>
            <div className="space-y-2 mb-2.5 shrink-0">
              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar evento (Halloween, Natal, Free Admin, Minigun, Exu...)"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-orange-400 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white outline-none"
                  />
                </div>
                <span className="text-[11px] font-num text-zinc-400 shrink-0 text-right">
                  {filtered.length}/{ADMIN_ABUSE_EVENTS.length} eventos
                </span>
              </div>

              <div className="flex flex-wrap gap-1">
                {(['Todas', ...ADMIN_ABUSE_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-game transition cursor-pointer ${
                      category === cat
                        ? 'bg-orange-400 text-zinc-950 font-bold border-orange-300'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2 content-start">
              {filtered.map((ev) => {
                const isActive = activeEv?.id === ev.id && remainingSec > 0;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      onClearNetError?.();
                      onTriggerEvent(ev.id);
                      setFeedback(`Evento ativado: ${ev.name}`);
                    }}
                    className={`text-left rounded-2xl border p-3 transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                      isActive
                        ? 'bg-orange-500/20 border-orange-400 shadow-lg'
                        : 'bg-zinc-950 hover:bg-zinc-800/90 border-zinc-800 hover:border-orange-400/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: ev.accent }}
                        />
                        <span className="font-game text-xs sm:text-sm text-white truncate">
                          {ev.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {ev.grantsFreeAdmin && (
                          <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            FREE ADM
                          </span>
                        )}
                        <span className="bg-zinc-900 border border-zinc-700 text-zinc-300 font-num text-[10px] px-1.5 py-0.5 rounded">
                          {ev.durationSec > 0 ? `${ev.durationSec}s` : 'Reset'}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-snug">{ev.desc}</p>
                    <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-0.5">
                      <span>{ev.category}</span>
                      <span className="text-orange-300 font-semibold">
                        {isActive ? 'ATIVO AGORA' : isMp ? 'Disparar na Sala' : 'Prévia Visual'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto pr-1 space-y-3">
            {/* Global Announcement Exclusively for Owners (Moved into Admin Abuse) */}
            <div className="bg-zinc-950 border border-amber-400/60 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2.5 text-amber-300">
                <Radio className="w-5 h-5 shrink-0" />
                <div>
                  <div className="font-game text-sm sm:text-base leading-none">
                    Anúncio Global Exclusivo dos Donos
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Escolha enviar um banner com som para todas as salas ou somente para Salas Especiais, Públicas ou Privadas.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Todas as Salas' },
                    { id: 'special', label: 'Salas Especiais' },
                    { id: 'public', label: 'Salas Públicas' },
                    { id: 'private', label: 'Salas Privadas' },
                  ] as { id: AnnouncementAudience; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAudience(opt.id)}
                    className={`py-2 px-2 rounded-xl border text-[11px] font-game cursor-pointer transition ${
                      audience === opt.id
                        ? 'bg-amber-400 text-zinc-950 font-bold border-amber-300'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <input
                type="text"
                maxLength={36}
                value={globalTitle}
                onChange={(e) => setGlobalTitle(e.target.value)}
                placeholder="Título do Banner (ex: COMUNICADO DOS DONOS)"
                className="w-full bg-zinc-900 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs sm:text-sm text-amber-300 font-game outline-none"
              />

              <textarea
                rows={3}
                maxLength={140}
                value={globalText}
                onChange={(e) => setGlobalText(e.target.value)}
                placeholder="Mensagem global (até 140 caracteres)..."
                className="w-full bg-zinc-900 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none resize-none"
              />

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Evento temático ativado para todos! Aproveitem!',
                  'Evento VIP na Sala Especial! Entrem agora!',
                  'Os Donos entraram na arena!',
                  'Chuva de loot e bênçãos liberadas!',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGlobalText(preset)}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg px-2.5 py-1 text-[10px] text-zinc-300 cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {globalFeedback && (
                <div
                  className={`rounded-xl px-3 py-2 text-xs font-semibold border ${
                    globalFeedback.ok
                      ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                      : 'bg-red-950/70 border-red-500/60 text-red-200'
                  }`}
                >
                  {globalFeedback.text}
                </div>
              )}

              <button
                type="button"
                disabled={globalBusy || !globalText.trim()}
                onClick={sendOwnerGlobalAnnouncement}
                className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-zinc-950 font-game font-bold text-sm py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Send className="w-4 h-4" />
                <span>
                  {globalBusy
                    ? 'Disparando...'
                    : audience === 'special'
                      ? 'Enviar para Todas as Salas Especiais'
                      : audience === 'all'
                        ? 'Enviar para Todas as Salas'
                        : audience === 'public'
                          ? 'Enviar para Salas Públicas'
                          : 'Enviar para Salas Privadas'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

type SettingsTab = 'graphics' | 'camera' | 'controls' | 'keybinds' | 'audio' | 'hud' | 'account';

interface SettingsModalProps {
  settings: GraphicsSettings;
  cameraMode?: CameraMode;
  muted: boolean;
  musicOn: boolean;
  authUser?: AuthUser | null;
  initialTab?: SettingsTab;
  linkingProvider?: OAuthProviderId | null;
  accountLinkFeedback?: { type: 'ok' | 'error'; text: string } | null;
  linkHandoffSession?: {
    handoffId: string;
    launchUrl: string;
    isDesktop: boolean;
    provider: OAuthProviderId;
  } | null;
  onOpenLinkHandoff?: (launchUrl: string, isDesktop: boolean) => void;
  onCancelLinkHandoff?: () => void;
  onLinkProvider?: (provider: OAuthProviderId) => void;
  onUnlinkProvider?: (provider: OAuthProviderId) => void;
  onUpdateSettings: (next: GraphicsSettings) => void;
  onSelectCameraMode?: (mode: CameraMode) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onClose: () => void;
}

const ACCOUNT_PROVIDER_CARDS: Array<{
  id: OAuthProviderId;
  label: string;
  btnClass: string;
  badgeClass: string;
}> = [
  {
    id: 'google',
    label: 'Google',
    btnClass: 'bg-white hover:bg-zinc-100 text-zinc-900 border-white/20',
    badgeClass: 'bg-white text-zinc-900',
  },
  {
    id: 'github',
    label: 'GitHub',
    btnClass: 'bg-zinc-800 hover:bg-zinc-700 text-white border-white/15',
    badgeClass: 'bg-zinc-800 text-white border border-white/15',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    btnClass: 'bg-[#1877F2] hover:bg-[#166fe5] text-white border-[#1877F2]/60',
    badgeClass: 'bg-[#1877F2] text-white',
  },
  {
    id: 'discord',
    label: 'Discord',
    btnClass: 'bg-[#5865F2] hover:bg-[#4752C4] text-white border-[#5865F2]/60',
    badgeClass: 'bg-[#5865F2] text-white',
  },
];

function AccountProviderIcon({ provider }: { provider: OAuthProviderId }) {
  if (provider === 'github') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
      </svg>
    );
  }
  if (provider === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
        <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0Z" />
      </svg>
    );
  }
  if (provider === 'discord') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
        <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
      </svg>
    );
  }
  return (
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
  );
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  cameraMode = 'gta_medium',
  muted,
  musicOn,
  authUser = null,
  initialTab = 'graphics',
  linkingProvider = null,
  accountLinkFeedback = null,
  linkHandoffSession = null,
  onOpenLinkHandoff,
  onCancelLinkHandoff,
  onLinkProvider,
  onUnlinkProvider,
  onUpdateSettings,
  onSelectCameraMode,
  onToggleMute,
  onToggleMusic,
  onClose,
}) => {
  const isMobile = isMobileHardware();
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    initialTab === 'account' && authUser ? 'account' : initialTab,
  );
  const [updateCheckStatus, setUpdateCheckStatus] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [listeningKeybind, setListeningKeybind] = useState<KeybindActionId | null>(null);

  useEffect(() => {
    if (!authUser && activeTab === 'account') {
      setActiveTab('graphics');
    }
  }, [authUser, activeTab]);

  useEffect(() => {
    if (initialTab === 'account' && authUser) {
      setActiveTab('account');
    }
  }, [initialTab, authUser]);

  useEffect(() => {
    if (!listeningKeybind) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningKeybind(null);
        return;
      }
      onUpdateSettings({
        ...settings,
        keybinds: {
          ...DEFAULT_KEYBINDS,
          ...settings.keybinds,
          [listeningKeybind]: e.code,
        },
      });
      setListeningKeybind(null);
    };
    const onMouse = (e: MouseEvent) => {
      if (e.button === 1 || e.button === 2) {
        e.preventDefault();
        e.stopPropagation();
        onUpdateSettings({
          ...settings,
          keybinds: {
            ...DEFAULT_KEYBINDS,
            ...settings.keybinds,
            [listeningKeybind]: `Mouse${e.button}`,
          },
        });
        setListeningKeybind(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onMouse, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onMouse, true);
    };
  }, [listeningKeybind, settings, onUpdateSettings]);

  const currentBuildId =
    typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';
  const platformLabel = isNativeCapacitorApp()
    ? 'App Android (APK Ao Vivo)'
    : isDesktopElectronApp()
      ? 'App Windows (EXE Ao Vivo)'
      : 'Navegador / PWA';

  const handleTogglePotato = () => {
    const nextPotato = !settings.potatoMode;
    onUpdateSettings({
      ...settings,
      potatoMode: nextPotato,
      cap30Fps: nextPotato ? true : false,
      fpsLimit: nextPotato ? '30' : 'unlimited',
      shadows: nextPotato ? false : true,
      resolutionScale: nextPotato ? 'low' : 'high',
      renderDistance: nextPotato ? 'short' : 'medium',
      particleDensity: nextPotato ? 'low' : 'normal',
      atmosphereFx: !nextPotato,
    });
  };

  const handleResetDefaults = () => {
    onUpdateSettings({
      ...DEFAULT_GRAPHICS_SETTINGS,
      keybinds: { ...DEFAULT_KEYBINDS },
    });
  };

  const handleCheckSiteUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateCheckStatus('Consultando servidor ao vivo...');
    try {
      const base = getServerBase();
      const res = await fetch(`${base}/api/version?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
        },
      });
      if (!res.ok) {
        setUpdateCheckStatus('Servidor não respondeu agora. Tente novamente em instantes.');
        return;
      }
      const data = (await res.json()) as { buildId?: string; builtAt?: string | null };
      const remoteBuild = data.buildId || 'dev';
      if (remoteBuild !== 'dev' && currentBuildId !== 'dev' && remoteBuild !== currentBuildId) {
        setUpdateCheckStatus(`Nova atualização (${remoteBuild}) encontrada! Recarregando...`);
        try {
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.unregister()));
          }
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
        } catch {
          // Ignore cache clear issues
        }
        window.setTimeout(() => window.location.reload(), 450);
      } else {
        setUpdateCheckStatus(
          `Você já está na versão mais recente (${remoteBuild === 'dev' ? 'Desenvolvimento' : remoteBuild}).`,
        );
      }
    } catch {
      setUpdateCheckStatus('Sem conexão com o servidor no momento.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  const tabItems: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: 'graphics', label: 'Gráficos', icon: <Monitor className="w-3.5 h-3.5" /> },
    { id: 'camera', label: 'Câmera & Mira', icon: <Camera className="w-3.5 h-3.5" /> },
    { id: 'controls', label: 'Controles', icon: <Gamepad2 className="w-3.5 h-3.5" /> },
    { id: 'keybinds', label: 'Teclas', icon: <Keyboard className="w-3.5 h-3.5" /> },
    { id: 'audio', label: 'Áudio', icon: <Volume2 className="w-3.5 h-3.5" /> },
    { id: 'hud', label: 'HUD & Sistema', icon: <Eye className="w-3.5 h-3.5" /> },
    ...(authUser
      ? [{ id: 'account' as SettingsTab, label: 'Conta', icon: <UserCheck className="w-3.5 h-3.5" /> }]
      : []),
  ];

  const linkedProviders = authUser?.linkedProviders ?? {};
  const linkedCount = ACCOUNT_PROVIDER_CARDS.filter((p) => Boolean(linkedProviders[p.id])).length;

  const previewCrosshairColor =
    settings.crosshairColor === 'weapon' ? '#facc15' : settings.crosshairColor;
  const previewCrosshairScale =
    settings.crosshairSize === 'small' ? 0.8 : settings.crosshairSize === 'large' ? 1.25 : 1;

  return (
    <div className="fixed inset-0 bg-zinc-950/76 backdrop-blur-md flex items-center justify-center p-2.5 [@media(min-width:640px)_and_(min-height:521px)]:p-4 [@media(max-height:520px)]:p-1.5 z-40">
      <div className="max-w-3xl w-full max-h-[92dvh] [@media(max-height:520px)]:max-h-[96dvh] flex flex-col theme-surface backdrop-blur-2xl border border-emerald-400/45 rounded-2xl p-4 [@media(min-width:640px)_and_(min-height:521px)]:p-6 [@media(max-height:520px)]:p-2.5 text-white shadow-2xl">
        {/* Header */}
        <div className="flex justify-between items-center gap-3 mb-3 [@media(max-height:520px)]:mb-1.5 shrink-0">
          <div className="flex items-center gap-2.5 [@media(max-height:520px)]:gap-2 min-w-0">
            <Settings className="w-6 h-6 [@media(max-height:520px)]:w-5 [@media(max-height:520px)]:h-5 text-emerald-300 theme-secondary-text shrink-0" />
            <div className="min-w-0">
              <h2 className="font-game text-lg [@media(min-width:640px)_and_(min-height:521px)]:text-2xl text-emerald-300 theme-secondary-text leading-none truncate">
                Central de Configurações
              </h2>
              <p className="text-[11px] text-zinc-400 mt-0.5 truncate [@media(max-height:520px)]:hidden">
                Gráficos, Câmera GTA, Mira, Controles, Áudio e Sistema
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-2.5 py-1.5 [@media(max-height:520px)]:py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-game text-zinc-300 flex items-center gap-1 cursor-pointer transition"
              title="Voltar todas as configurações para o padrão"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restaurar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-zinc-400 hover:text-white p-1.5 [@media(max-height:520px)]:p-1 rounded-xl hover:bg-zinc-800 cursor-pointer"
              aria-label="Fechar configurações"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-nowrap [@media(min-width:640px)]:flex-wrap [@media(max-height:520px)]:flex-wrap gap-1.5 [@media(max-height:520px)]:gap-1 overflow-x-auto [@media(min-width:640px)]:overflow-visible [@media(max-height:520px)]:overflow-visible pb-2 [@media(max-height:520px)]:pb-1.5 mb-3 [@media(max-height:520px)]:mb-2 border-b border-zinc-800 shrink-0">
          {tabItems.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1 rounded-xl [@media(max-height:520px)]:rounded-lg text-xs [@media(max-height:520px)]:text-[11px] font-game flex items-center gap-1.5 [@media(max-height:520px)]:gap-1 whitespace-nowrap border transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-sm'
                    : 'bg-zinc-900/75 border-zinc-700/70 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Content */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3 [@media(max-height:520px)]:space-y-2">
          {activeTab === 'graphics' && (
            <>
              {/* Presets Rápidos de Qualidade */}
              <div className="theme-card border rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-game uppercase tracking-wider text-zinc-400">
                    Perfis Rápidos de Desempenho
                  </span>
                  <span className="text-[10px] text-zinc-400">1 clique</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    {
                      id: 'potato',
                      label: 'Batata',
                      apply: () =>
                        onUpdateSettings({
                          ...settings,
                          potatoMode: true,
                          cap30Fps: true,
                          fpsLimit: '30',
                          shadows: false,
                          resolutionScale: 'low',
                          renderDistance: 'short',
                          particleDensity: 'low',
                          atmosphereFx: false,
                          screenFlashFx: false,
                        }),
                      active: settings.potatoMode,
                    },
                    {
                      id: 'balanced',
                      label: 'Equilibrado',
                      apply: () =>
                        onUpdateSettings({
                          ...settings,
                          potatoMode: false,
                          cap30Fps: false,
                          fpsLimit: '60',
                          shadows: true,
                          resolutionScale: 'medium',
                          renderDistance: 'medium',
                          particleDensity: 'normal',
                          atmosphereFx: true,
                          screenFlashFx: true,
                        }),
                      active: !settings.potatoMode && settings.resolutionScale === 'medium' && settings.fpsLimit === '60',
                    },
                    {
                      id: 'high',
                      label: 'Alto',
                      apply: () =>
                        onUpdateSettings({
                          ...settings,
                          potatoMode: false,
                          cap30Fps: false,
                          fpsLimit: 'unlimited',
                          shadows: true,
                          resolutionScale: 'high',
                          renderDistance: 'medium',
                          particleDensity: 'normal',
                          atmosphereFx: true,
                          screenFlashFx: true,
                        }),
                      active: !settings.potatoMode && settings.resolutionScale === 'high' && settings.renderDistance === 'medium',
                    },
                    {
                      id: 'ultra',
                      label: 'Ultra',
                      apply: () =>
                        onUpdateSettings({
                          ...settings,
                          potatoMode: false,
                          cap30Fps: false,
                          fpsLimit: 'unlimited',
                          shadows: true,
                          resolutionScale: 'ultra',
                          renderDistance: 'far',
                          particleDensity: 'high',
                          atmosphereFx: true,
                          screenFlashFx: true,
                        }),
                      active: !settings.potatoMode && settings.resolutionScale === 'ultra' && settings.renderDistance === 'far',
                    },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={p.apply}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-game border transition cursor-pointer whitespace-nowrap ${
                        p.active
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold'
                          : 'bg-zinc-900/75 border-white/10 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modo Batata (Celular Fraco) */}
              <div
                className={`rounded-xl border p-3.5 transition ${
                  settings.potatoMode
                    ? 'bg-emerald-950/55 border-emerald-400/80'
                    : 'theme-card'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Smartphone className="w-4 h-4 text-emerald-300 shrink-0" />
                      <span className="font-game text-base text-white">
                        Modo Batata (Desempenho Máximo)
                      </span>
                    </div>
                    {isMobile && (
                      <span className="inline-block mt-1 bg-amber-400/15 border border-amber-400/50 text-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-md">
                        Recomendado para celular
                      </span>
                    )}
                    <p className="text-[11px] text-zinc-300 mt-1.5 leading-relaxed">
                      Reduz resolução 3D, trava em 30 FPS e desativa sombras, reflexos, estrelas,
                      vaga-lumes e excesso de partículas para rodar liso em aparelhos fracos.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleTogglePotato}
                    className={`shrink-0 px-3 py-1.5 rounded-xl font-game text-xs font-bold border transition cursor-pointer active:scale-95 whitespace-nowrap ${
                      settings.potatoMode
                        ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-200 hover:bg-zinc-700'
                    }`}
                  >
                    {settings.potatoMode ? 'ATIVADO' : 'DESATIVADO'}
                  </button>
                </div>
              </div>

              <div className="theme-card border rounded-2xl p-3.5 space-y-3">
                <div className="text-[11px] font-game uppercase tracking-wider text-zinc-400">
                  Qualidade 3D &amp; Desempenho
                </div>

                {/* Resolução 3D */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">Resolução de Renderização 3D</span>
                    <span className="text-[10px] text-zinc-400">
                      {settings.potatoMode ? 'Fixa em 0.75x (Batata)' : 'Nitidez do 3D'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'low', label: 'Baixa' },
                        { id: 'medium', label: 'Média' },
                        { id: 'high', label: 'Alta' },
                        { id: 'ultra', label: 'Ultra' },
                      ] as Array<{ id: QualityScale; label: string }>
                    ).map((opt) => {
                      const active = settings.resolutionScale === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={settings.potatoMode}
                          onClick={() =>
                            onUpdateSettings({ ...settings, resolutionScale: opt.id })
                          }
                          className={`py-1.5 rounded-xl text-[11px] font-game border transition ${
                            settings.potatoMode
                              ? 'bg-zinc-900 border-zinc-800 text-zinc-500 cursor-not-allowed'
                              : active
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 cursor-pointer'
                                : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800 cursor-pointer'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Limite de FPS */}
                <div className="space-y-1.5 pt-2 border-t border-zinc-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5 text-sky-300" />
                      Limite de FPS
                    </span>
                    <span className="text-[10px] text-zinc-400">Economiza bateria / aquece menos</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'unlimited', label: 'Livre (Máx)' },
                        { id: '60', label: '60 FPS' },
                        { id: '30', label: '30 FPS' },
                      ] as Array<{ id: FpsTarget; label: string }>
                    ).map((opt) => {
                      const active = settings.fpsLimit === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              ...settings,
                              fpsLimit: opt.id,
                              cap30Fps: opt.id === '30',
                            })
                          }
                          className={`py-1.5 rounded-xl text-[11px] font-game border transition cursor-pointer ${
                            active
                              ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Distância de Visão */}
                <div className="space-y-1.5 pt-2 border-t border-zinc-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">Distância de Visão</span>
                    <span className="text-[10px] text-zinc-400">Alcance da câmera no mapa</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'short', label: 'Curta (420m)' },
                        { id: 'medium', label: 'Média (900m)' },
                        { id: 'far', label: 'Longa (1450m)' },
                      ] as Array<{ id: RenderDistancePreset; label: string }>
                    ).map((opt) => {
                      const active = settings.renderDistance === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={settings.potatoMode}
                          onClick={() =>
                            onUpdateSettings({ ...settings, renderDistance: opt.id })
                          }
                          className={`py-1.5 rounded-xl text-[11px] font-game border transition ${
                            settings.potatoMode
                              ? 'bg-zinc-900 border-zinc-800 text-zinc-500 cursor-not-allowed'
                              : active
                                ? 'bg-amber-500/25 border-amber-400 text-amber-200 cursor-pointer'
                                : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800 cursor-pointer'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Densidade de Partículas */}
                <div className="space-y-1.5 pt-2 border-t border-zinc-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                      Densidade de Partículas
                    </span>
                    <span className="text-[10px] text-zinc-400">Explosões, fogos e impactos</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'off', label: 'Deslig.' },
                        { id: 'low', label: 'Baixa' },
                        { id: 'normal', label: 'Normal' },
                        { id: 'high', label: 'Alta' },
                      ] as Array<{ id: ParticleDensityPreset; label: string }>
                    ).map((opt) => {
                      const active = settings.particleDensity === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ ...settings, particleDensity: opt.id })
                          }
                          className={`py-1.5 rounded-xl text-[11px] font-game border transition cursor-pointer ${
                            active
                              ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sombras 3D + Atmosfera */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-zinc-800">
                  <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1">
                        <Sun className="w-3.5 h-3.5 text-amber-300" />
                        Sombras 3D
                      </div>
                      <div className="text-[10px] text-zinc-400">Desligar melhora FPS</div>
                    </div>
                    <button
                      type="button"
                      disabled={settings.potatoMode}
                      onClick={() => onUpdateSettings({ ...settings, shadows: !settings.shadows })}
                      className={`px-2.5 py-1 rounded-lg font-game text-[11px] font-bold border transition ${
                        settings.potatoMode
                          ? 'bg-zinc-900 border-zinc-800 text-zinc-500 cursor-not-allowed'
                          : settings.shadows
                            ? 'bg-amber-400 border-amber-300 text-zinc-950 cursor-pointer'
                            : 'bg-zinc-800 border-zinc-600 text-zinc-300 cursor-pointer'
                      }`}
                    >
                      {!settings.potatoMode && settings.shadows ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                    <div>
                      <div className="text-xs font-bold text-white">Estrelas &amp; Reflexos</div>
                      <div className="text-[10px] text-zinc-400">Luzes, vaga-lumes e IBL</div>
                    </div>
                    <button
                      type="button"
                      disabled={settings.potatoMode}
                      onClick={() =>
                        onUpdateSettings({ ...settings, atmosphereFx: !settings.atmosphereFx })
                      }
                      className={`px-2.5 py-1 rounded-lg font-game text-[11px] font-bold border transition ${
                        settings.potatoMode
                          ? 'bg-zinc-900 border-zinc-800 text-zinc-500 cursor-not-allowed'
                          : settings.atmosphereFx
                            ? 'bg-emerald-400 border-emerald-300 text-zinc-950 cursor-pointer'
                            : 'bg-zinc-800 border-zinc-600 text-zinc-300 cursor-pointer'
                      }`}
                    >
                      {!settings.potatoMode && settings.atmosphereFx ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                {/* Efeitos de Flash & Vinheta */}
                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">Efeitos de Flash &amp; Vinheta</div>
                    <div className="text-[10px] text-zinc-400">
                      Vinheta de mira avançada e flashes de impacto
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, screenFlashFx: !settings.screenFlashFx })
                    }
                    className={`px-2.5 py-1 rounded-lg font-game text-[11px] font-bold border cursor-pointer transition whitespace-nowrap shrink-0 ${
                      settings.screenFlashFx
                        ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.screenFlashFx ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Brilho da Cena */}
                <div className="pt-2 border-t border-zinc-800">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-white">Brilho da Cena 3D</span>
                    <span className="font-num text-amber-300 font-bold">
                      {Math.round(settings.brightness * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.55}
                    step={0.05}
                    value={settings.brightness}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, brightness: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'camera' && (
            <>
              {/* Seleção Rápida de Câmera */}
              {onSelectCameraMode && (
                <div className="theme-card border rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-game uppercase tracking-wider text-zinc-400">
                      Modo de Câmera Ativo (Tecla V)
                    </span>
                    <span className="text-[11px] font-game text-sky-300">
                      {CAMERA_MODE_META[cameraMode]?.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CAMERA_MODE_ORDER.map((mode) => {
                      const meta = CAMERA_MODE_META[mode];
                      const active = cameraMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => onSelectCameraMode(mode)}
                          className={`px-2 py-1.5 rounded-xl text-[11px] font-game border transition cursor-pointer truncate ${
                            active
                              ? mode === 'first_person'
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                                : meta.group === 'fixed'
                                  ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                                  : 'bg-sky-500/25 border-sky-400 text-sky-100'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* FOV e Sensibilidade */}
              <div className="theme-card border rounded-2xl p-3.5 space-y-3">
                <div className="text-[11px] font-game uppercase tracking-wider text-zinc-400">
                  Campo de Visão (FOV) &amp; Giro
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-white">FOV 3ª Pessoa (Estilo GTA)</span>
                    <span className="font-num text-sky-300 font-bold">{settings.thirdPersonFov}°</span>
                  </div>
                  <input
                    type="range"
                    min={44}
                    max={75}
                    step={1}
                    value={settings.thirdPersonFov}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, thirdPersonFov: Number(e.target.value) })
                    }
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-white">FOV 1ª Pessoa</span>
                    <span className="font-num text-emerald-300 font-bold">
                      {settings.firstPersonFov}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={55}
                    max={95}
                    step={1}
                    value={settings.firstPersonFov}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, firstPersonFov: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-white">Sensibilidade do Mouse</span>
                    <span className="font-num text-amber-300 font-bold">
                      {settings.mouseSensitivity.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={2.5}
                    step={0.05}
                    value={settings.mouseSensitivity}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, mouseSensitivity: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-white">Sensibilidade na Mira (ADS / Zoom)</span>
                    <span className="font-num text-emerald-300 font-bold">
                      {Math.round((settings.adsSensitivityMult ?? 0.65) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={1.0}
                    step={0.05}
                    value={settings.adsSensitivityMult ?? 0.65}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, adsSensitivityMult: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-white">Suavidade da Câmera</span>
                    <span className="font-num text-sky-300 font-bold">
                      {Math.round((settings.cameraSmoothness ?? 0.85) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1.0}
                    step={0.05}
                    value={settings.cameraSmoothness ?? 0.85}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, cameraSmoothness: Number(e.target.value) })
                    }
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-zinc-800">
                  <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                    <div>
                      <div className="text-xs font-bold text-white">Inverter Eixo Y</div>
                      <div className="text-[10px] text-zinc-400">Olhar vertical invertido</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ ...settings, invertLookY: !settings.invertLookY })
                      }
                      className={`px-2.5 py-1 rounded-lg font-game text-[11px] font-bold border cursor-pointer transition ${
                        settings.invertLookY
                          ? 'bg-sky-400 border-sky-300 text-zinc-950'
                          : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                      }`}
                    >
                      {settings.invertLookY ? 'SIM' : 'NÃO'}
                    </button>
                  </div>

                  <div className="bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                    <div className="text-xs font-bold text-white mb-1.5">Tremor da Câmera</div>
                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { v: 0, label: '0%' },
                        { v: 0.5, label: '50%' },
                        { v: 1, label: '100%' },
                        { v: 1.5, label: '150%' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ ...settings, cameraShakeScale: opt.v })
                          }
                          className={`py-1 rounded-lg text-[10px] font-num font-bold border cursor-pointer ${
                            settings.cameraShakeScale === opt.v
                              ? 'bg-amber-400 border-amber-300 text-zinc-950'
                              : 'bg-zinc-800 border-zinc-700 text-zinc-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Personalização da Mira */}
              <div className="theme-card border rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-game uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <Crosshair className="w-3.5 h-3.5 text-emerald-300" />
                    Personalização da Mira
                  </div>
                  <div className="w-16 h-12 rounded-xl bg-zinc-950 border border-zinc-700 flex items-center justify-center relative overflow-hidden">
                    <div
                      className="relative flex items-center justify-center"
                      style={{ transform: `scale(${previewCrosshairScale * 0.72})` }}
                    >
                      {(settings.crosshairStyle === 'tactical' ||
                        settings.crosshairStyle === 'circle') && (
                        <div
                          className={`${
                            settings.crosshairStyle === 'circle'
                              ? 'w-6 h-6 border-2'
                              : 'w-9 h-9 border opacity-70'
                          } rounded-full`}
                          style={{ borderColor: previewCrosshairColor }}
                        />
                      )}
                      {(settings.crosshairStyle === 'tactical' ||
                        settings.crosshairStyle === 'cross') && (
                        <>
                          <div
                            className="absolute -top-2.5 w-[2px] h-2.5 rounded-full"
                            style={{ backgroundColor: previewCrosshairColor }}
                          />
                          <div
                            className="absolute -bottom-2.5 w-[2px] h-2.5 rounded-full"
                            style={{ backgroundColor: previewCrosshairColor }}
                          />
                          <div
                            className="absolute -left-2.5 h-[2px] w-2.5 rounded-full"
                            style={{ backgroundColor: previewCrosshairColor }}
                          />
                          <div
                            className="absolute -right-2.5 h-[2px] w-2.5 rounded-full"
                            style={{ backgroundColor: previewCrosshairColor }}
                          />
                        </>
                      )}
                      <div
                        className={`rounded-full ${
                          settings.crosshairStyle === 'dot' ? 'w-2 h-2' : 'w-1 h-1 bg-white'
                        }`}
                        style={{
                          backgroundColor:
                            settings.crosshairStyle === 'dot' ? previewCrosshairColor : '#ffffff',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'tactical', label: 'Tática' },
                      { id: 'cross', label: 'Cruz' },
                      { id: 'dot', label: 'Ponto' },
                      { id: 'circle', label: 'Círculo' },
                    ] as Array<{ id: CrosshairStyle; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, crosshairStyle: opt.id })}
                      className={`py-1.5 rounded-xl text-[11px] font-game border cursor-pointer ${
                        settings.crosshairStyle === opt.id
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'small', label: 'Pequena' },
                      { id: 'medium', label: 'Média' },
                      { id: 'large', label: 'Grande' },
                    ] as Array<{ id: CrosshairSize; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, crosshairSize: opt.id })}
                      className={`py-1.5 rounded-xl text-[11px] font-game border cursor-pointer ${
                        settings.crosshairSize === opt.id
                          ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'weapon', label: 'Cor da Arma' },
                      { id: '#34d399', label: 'Verde' },
                      { id: '#facc15', label: 'Amarelo' },
                      { id: '#ef4444', label: 'Vermelho' },
                      { id: '#38bdf8', label: 'Azul' },
                      { id: '#ffffff', label: 'Branco' },
                    ] as Array<{ id: CrosshairColorMode; label: string }>
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, crosshairColor: c.id })}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-game border flex items-center gap-1.5 cursor-pointer ${
                        settings.crosshairColor === c.id
                          ? 'bg-zinc-800 border-white text-white'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/40"
                        style={{
                          background:
                            c.id === 'weapon'
                              ? 'linear-gradient(135deg,#facc15,#38bdf8,#ef4444)'
                              : c.id,
                        }}
                      />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">Mira também em 3ª Pessoa</div>
                    <div className="text-[10px] text-zinc-400">
                      Mostra mira central nas câmeras GTA além da 1ª Pessoa
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        showCrosshairThirdPerson: !settings.showCrosshairThirdPerson,
                      })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer ${
                      settings.showCrosshairThirdPerson
                        ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.showCrosshairThirdPerson ? 'ATIVADA' : 'SÓ 1ª PESSOA'}
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === 'controls' && (
            <div className="theme-card border rounded-2xl p-3.5 space-y-3">
              <div className="text-[11px] font-game uppercase tracking-wider text-zinc-400">
                Controles Touch, Combate &amp; Progressão
              </div>

              <div>
                <div className="text-xs font-bold text-white mb-1.5">
                  Botões Touch na Tela (Celular / Tablet)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'auto', label: 'Automático' },
                      { id: 'always', label: 'Sempre Ligados' },
                      { id: 'off', label: 'Ocultar' },
                    ] as Array<{ id: TouchControlsMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, touchControlsMode: opt.id })}
                      className={`py-1.5 px-2 rounded-xl text-[11px] font-game border cursor-pointer transition ${
                        settings.touchControlsMode === opt.id
                          ? 'bg-emerald-400 border-emerald-300 text-zinc-950 font-bold'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="text-[10px] text-zinc-400 mt-1">
                  No modo Automático os controles aparecem no celular, tablet ou ao tocar na tela.
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-white">Sensibilidade Touch (Celular)</span>
                  <span className="font-num text-emerald-300 font-bold">
                    {settings.touchSensitivity.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.05}
                  value={settings.touchSensitivity}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, touchSensitivity: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-white">Tamanho do Joystick &amp; Botão Touch</span>
                  <span className="font-num text-sky-300 font-bold">
                    {Math.round(settings.touchControlScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.3}
                  step={0.05}
                  value={settings.touchControlScale}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, touchControlScale: Number(e.target.value) })
                  }
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-zinc-800">
                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">Vibração Tátil (Celular)</div>
                    <div className="text-[10px] text-zinc-400">
                      Vibra no bote e ao liberar nova fase
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        vibrationEnabled: !settings.vibrationEnabled,
                      })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer ${
                      settings.vibrationEnabled
                        ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.vibrationEnabled ? 'LIGADA' : 'DESLIGADA'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">Textos Flutuantes de Combate</div>
                    <div className="text-[10px] text-zinc-400">
                      Mostra dano, avisos e +metros flutuando no 3D
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        floatingTextsEnabled: !settings.floatingTextsEnabled,
                      })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer ${
                      settings.floatingTextsEnabled
                        ? 'bg-amber-400 border-amber-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.floatingTextsEnabled ? 'LIGADOS' : 'DESLIGADOS'}
                  </button>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">Assistência de Mira</span>
                    <span className="text-[10px] text-zinc-400">Suaviza alvos próximos à mira</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'off', label: 'Desligado' },
                        { id: 'soft', label: 'Suave' },
                        { id: 'strong', label: 'Forte' },
                      ] as Array<{ id: AimAssistStrength; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, aimAssistStrength: opt.id })}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-game border cursor-pointer transition whitespace-nowrap ${
                          (settings.aimAssistStrength ?? 'soft') === opt.id
                            ? 'bg-emerald-400 border-emerald-300 text-zinc-950 font-bold'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">Corrida Automática (Auto Sprint)</div>
                    <div className="text-[10px] text-zinc-400">
                      Mantém velocidade máxima ao mover sem precisar segurar Shift
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        autoSprint: !settings.autoSprint,
                      })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer whitespace-nowrap shrink-0 ${
                      settings.autoSprint
                        ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.autoSprint ? 'LIGADO' : 'DESLIGADO'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-amber-300" />
                      Avançar Fase Automaticamente (Solo)
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      Entra direto na próxima fase ao vencer o chefão sem precisar clicar
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        autoAdvancePhase: !settings.autoAdvancePhase,
                      })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer whitespace-nowrap shrink-0 ${
                      settings.autoAdvancePhase
                        ? 'bg-sky-400 border-sky-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.autoAdvancePhase ? 'AUTOMÁTICO' : 'MANUAL'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'keybinds' && (
            <div className="space-y-3">
              <div className="theme-card border border-amber-400/40 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-game text-amber-300">
                    Editor de Teclas (Keybinds)
                  </div>
                  <div className="text-[11px] text-zinc-300">
                    Clique em qualquer tecla para redefinir. Pressione <span className="text-amber-300 font-bold">ESC</span> para cancelar.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setListeningKeybind(null);
                    onUpdateSettings({
                      ...settings,
                      keybinds: { ...DEFAULT_KEYBINDS },
                    });
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-game text-amber-300 flex items-center gap-1 cursor-pointer transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar Teclas</span>
                </button>
              </div>

              {(
                [
                  { id: 'movement', title: 'Movimento, Câmera & Armas', accent: 'text-emerald-300' },
                  { id: 'kratos', title: 'Kratos / God of War (Ataques & Rúnicos)', accent: 'text-amber-300' },
                  { id: 'soloSkills', title: 'Habilidades Clássicas (Apenas Modo Solo)', accent: 'text-sky-300' },
                ] as const
              ).map((section) => {
                const items = KEYBIND_META.filter((m) => m.group === section.id);
                const currentKb = settings.keybinds ?? DEFAULT_KEYBINDS;
                return (
                  <div key={section.id} className="theme-card border rounded-2xl p-3.5 space-y-2">
                    <div className={`text-[11px] font-game uppercase tracking-wider ${section.accent}`}>
                      {section.title}
                    </div>
                    <div className="space-y-1.5">
                      {items.map((item) => {
                        const isListening = listeningKeybind === item.id;
                        const boundCode = currentKb[item.id] ?? DEFAULT_KEYBINDS[item.id];
                        return (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 border transition ${
                              isListening
                                ? 'bg-amber-500/15 border-amber-400'
                                : 'bg-zinc-900/70 border-zinc-800'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">{item.label}</div>
                              <div className="text-[10px] text-zinc-400 truncate">{item.desc}</div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {isListening && (item.id === 'kratosLight' || item.id === 'kratosHeavy') && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onUpdateSettings({
                                      ...settings,
                                      keybinds: {
                                        ...DEFAULT_KEYBINDS,
                                        ...settings.keybinds,
                                        [item.id]: 'Mouse0',
                                      },
                                    });
                                    setListeningKeybind(null);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-[10px] font-game text-zinc-200 cursor-pointer"
                                  title="Definir como Clique Esquerdo do Mouse (LMB)"
                                >
                                  LMB
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setListeningKeybind(isListening ? null : item.id)}
                                className={`min-w-[78px] px-2.5 py-1 rounded-xl text-[11px] font-game font-bold border cursor-pointer transition ${
                                  isListening
                                    ? 'bg-amber-400 border-amber-300 text-zinc-950 animate-pulse'
                                    : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-600 text-emerald-300'
                                }`}
                              >
                                {isListening ? 'Pressione...' : formatKeyCodeLabel(boundCode)}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'audio' && (
            <div className="theme-card border rounded-2xl p-3.5 space-y-3.5">
              <div className="text-[11px] font-game uppercase tracking-wider text-zinc-400">
                Misturador de Áudio
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`border rounded-xl py-2.5 px-3 text-xs font-game flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    !muted
                      ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200'
                      : 'bg-zinc-900 border-zinc-700 text-red-300'
                  }`}
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-red-400" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  <span>{muted ? 'Efeitos Mutados' : 'Efeitos Ligados'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleMusic}
                  className={`border rounded-xl py-2.5 px-3 text-xs font-game flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    musicOn
                      ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                  }`}
                >
                  <Music className="w-4 h-4" />
                  <span>{musicOn ? 'Música Ligada' : 'Música Desligada'}</span>
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-white">Volume dos Efeitos (Tiros, Mordida, Skills)</span>
                  <span className="font-num text-emerald-300 font-bold">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-white">Volume da Música de Fundo</span>
                  <span className="font-num text-amber-300 font-bold">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                <div>
                  <div className="text-xs font-bold text-white">Som Tático de Acerto (Hitmarker)</div>
                  <div className="text-[10px] text-zinc-400">
                    Reproduz confirmação sonora quando seus projéteis acertam alvos
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      hitSoundEnabled: !(settings.hitSoundEnabled ?? true),
                    })
                  }
                  className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer whitespace-nowrap shrink-0 ${
                    settings.hitSoundEnabled ?? true
                      ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                      : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                  }`}
                >
                  {settings.hitSoundEnabled ?? true ? 'LIGADO' : 'MUTADO'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'hud' && (
            <>
              <div className="theme-card border rounded-2xl p-3.5 space-y-2.5">
                <div className="text-[11px] font-game uppercase tracking-wider text-zinc-400">
                  Interface em Partida
                </div>

                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">Mostrar Contador de FPS</div>
                    <div className="text-[10px] text-zinc-400">
                      Exibe FPS em tempo real no topo esquerdo
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, showFpsCounter: !settings.showFpsCounter })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer ${
                      settings.showFpsCounter
                        ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.showFpsCounter ? 'VISÍVEL' : 'OCULTO'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">Nomes &amp; HP sobre Jogadores (MP)</div>
                    <div className="text-[10px] text-zinc-400">
                      Exibe nick, metros e vida dos rivais na arena
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, showPlayerTags: !settings.showPlayerTags })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer ${
                      settings.showPlayerTags
                        ? 'bg-sky-400 border-sky-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.showPlayerTags ? 'LIGADO' : 'OCULTO'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">Balões de Chat sobre a Cabeça</div>
                    <div className="text-[10px] text-zinc-400">
                      Mostra mensagens flutuando sobre os personagens
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, showChatBubbles: !settings.showChatBubbles })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer ${
                      settings.showChatBubbles
                        ? 'bg-sky-400 border-sky-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.showChatBubbles ? 'LIGADO' : 'OCULTO'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">HUD Limpa / Compacta</div>
                    <div className="text-[10px] text-zinc-400">
                      Oculta dicas secundárias de câmera e rótulo da mira
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, compactHud: !settings.compactHud })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer ${
                      settings.compactHud
                        ? 'bg-amber-400 border-amber-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.compactHud ? 'COMPACTA' : 'COMPLETA'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">Feed de Eliminações (Kill Feed MP)</div>
                    <div className="text-[10px] text-zinc-400">
                      Mostra notificações de abates no canto superior direito
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        showKillFeed: !(settings.showKillFeed ?? true),
                      })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer whitespace-nowrap shrink-0 ${
                      settings.showKillFeed ?? true
                        ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.showKillFeed ?? true ? 'VISÍVEL' : 'OCULTO'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 bg-zinc-900/70 rounded-xl p-2.5 border border-zinc-800">
                  <div>
                    <div className="text-xs font-bold text-white">Expansão Dinâmica da Mira (Bloom)</div>
                    <div className="text-[10px] text-zinc-400">
                      Expande os traços da mira ao disparar em rajada
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        showCrosshairBloom: !(settings.showCrosshairBloom ?? true),
                      })
                    }
                    className={`px-3 py-1 rounded-xl font-game text-[11px] font-bold border cursor-pointer whitespace-nowrap shrink-0 ${
                      settings.showCrosshairBloom ?? true
                        ? 'bg-sky-400 border-sky-300 text-zinc-950'
                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                    }`}
                  >
                    {settings.showCrosshairBloom ?? true ? 'ATIVO' : 'FIXO'}
                  </button>
                </div>

                <div className="pt-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-white">Escala da HUD</span>
                    <span className="font-num text-sky-300 font-bold">
                      {Math.round((settings.hudScale ?? 1) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.2}
                    step={0.05}
                    value={settings.hudScale ?? 1}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, hudScale: Number(e.target.value) })
                    }
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>

                <div className="pt-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-white">Opacidade da HUD</span>
                    <span className="font-num text-emerald-300 font-bold">
                      {Math.round(settings.hudOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1}
                    step={0.05}
                    value={settings.hudOpacity}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, hudOpacity: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Sistema & Auto-Update Ao Vivo */}
              <div className="theme-card border border-sky-400/40 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-game text-sky-300">
                      Plataforma &amp; Atualização Automática
                    </div>
                    <div className="text-[11px] text-zinc-300 mt-0.5">
                      {platformLabel} · Build:{' '}
                      <span className="font-num text-amber-300 font-bold">{currentBuildId}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={checkingUpdate}
                    onClick={() => void handleCheckSiteUpdate()}
                    className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/70 text-sky-200 font-game text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                    <span>Verificar Atualização</span>
                  </button>
                </div>
                {updateCheckStatus && (
                  <p className="text-[11px] text-emerald-300 bg-zinc-950/70 border border-zinc-800 rounded-xl px-2.5 py-1.5">
                    {updateCheckStatus}
                  </p>
                )}
              </div>
            </>
          )}

          {activeTab === 'account' && authUser && (
            <div className="space-y-3 [@media(max-height:520px)]:space-y-2">
              <div className="theme-card border border-emerald-400/35 rounded-2xl p-3.5 [@media(max-height:520px)]:p-2 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 [@media(max-height:520px)]:w-8 [@media(max-height:520px)]:h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/45 flex items-center justify-center text-emerald-300 shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-game text-white truncate">
                      Conta: <span className="text-amber-300">{authUser.nick}</span>
                    </div>
                    <div className="text-[11px] [@media(max-height:520px)]:text-[10px] text-zinc-400 leading-snug truncate">
                      Nick e Senha ativos · Entre com qualquer método vinculado abaixo
                    </div>
                  </div>
                </div>
                <span
                  className={`shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-game font-bold border whitespace-nowrap ${
                    linkedCount > 0
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                  }`}
                >
                  {linkedCount} / 4 vinculados
                </span>
              </div>

              {accountLinkFeedback && (
                <div
                  className={`rounded-xl border px-3 py-2 [@media(max-height:520px)]:py-1.5 text-xs font-semibold flex items-center gap-2 ${
                    accountLinkFeedback.type === 'ok'
                      ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200'
                      : 'bg-red-950/60 border-red-400/60 text-red-200'
                  }`}
                >
                  {accountLinkFeedback.type === 'ok' ? (
                    <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                  ) : (
                    <X className="w-4 h-4 text-red-300 shrink-0" />
                  )}
                  <span className="min-w-0">{accountLinkFeedback.text}</span>
                </div>
              )}

              {linkHandoffSession && (
                <div className="bg-zinc-950/90 border border-amber-400/45 rounded-xl p-3 space-y-2 text-center">
                  <div className="flex items-center justify-center gap-2 text-amber-300 font-game text-xs sm:text-sm">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>
                      Aguardando vinculação com{' '}
                      {ACCOUNT_PROVIDER_CARDS.find((p) => p.id === linkHandoffSession.provider)?.label ||
                        linkHandoffSession.provider}{' '}
                      no navegador...
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300 leading-snug">
                    Autorize no navegador que abriu e volte para esta tela para concluir automaticamente.
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenLinkHandoff?.(linkHandoffSession.launchUrl, linkHandoffSession.isDesktop)
                      }
                      className="inline-flex items-center gap-1.5 bg-white hover:bg-zinc-100 text-zinc-900 font-semibold text-xs py-1.5 px-3 rounded-lg shadow transition cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir navegador</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCancelLinkHandoff?.()}
                      className="bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-zinc-300 text-xs font-semibold py-1.5 px-3 rounded-lg cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {!hasRemoteServerConfigured() && (
                <div className="bg-amber-950/50 border border-amber-400/50 rounded-xl px-3 py-2 text-[11px] text-amber-200">
                  Conecte-se ao servidor online para vincular ou desvincular outros modos de login.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 [@media(max-height:520px)]:gap-2">
                {ACCOUNT_PROVIDER_CARDS.map((card) => {
                  const linkedLabel = linkedProviders[card.id];
                  const isLinked = Boolean(linkedLabel);
                  const isBusy = linkingProvider === card.id;
                  const disabled = linkingProvider !== null || !hasRemoteServerConfigured();

                  return (
                    <div
                      key={card.id}
                      className={`theme-card border rounded-2xl p-3 [@media(max-height:520px)]:p-2 flex items-center justify-between gap-2.5 transition ${
                        isLinked ? 'border-emerald-400/50 bg-emerald-950/20' : 'border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 [@media(max-height:520px)]:w-8 [@media(max-height:520px)]:h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${card.badgeClass}`}
                        >
                          <AccountProviderIcon provider={card.id} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-game text-sm text-white">{card.label}</span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${
                                isLinked
                                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                              }`}
                            >
                              {isLinked ? 'Vinculada' : 'Livre'}
                            </span>
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                            {isLinked ? linkedLabel : `Login via ${card.label}`}
                          </div>
                        </div>
                      </div>

                      {isLinked ? (
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => onUnlinkProvider?.(card.id)}
                          className="shrink-0 px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-red-950/60 border border-zinc-700 hover:border-red-400/60 text-zinc-300 hover:text-red-200 font-game text-[11px] font-bold transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap"
                        >
                          {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Desvincular</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => onLinkProvider?.(card.id)}
                          className={`shrink-0 px-3 py-1.5 rounded-xl border font-game text-[11px] font-bold transition active:scale-95 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shadow-sm ${card.btnClass}`}
                        >
                          {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Vincular</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="text-[10px] text-zinc-400 leading-relaxed px-1">
                Seu login principal por <span className="text-zinc-200 font-semibold">Nick + Senha</span>{' '}
                continua funcionando normalmente mesmo se você desvincular qualquer método social.
              </div>
            </div>
          )}
        </div>

        <div className="mt-2.5 [@media(max-height:520px)]:mt-1.5 pt-2 [@media(max-height:520px)]:pt-1.5 border-t border-white/10 flex flex-col [@media(max-height:520px)]:flex-row items-center justify-between gap-2 shrink-0">
          <p className="text-[10px] text-zinc-400 text-center [@media(max-height:520px)]:text-left">
            Preferências salvas automaticamente neste dispositivo.
          </p>

          <button
            type="button"
            onClick={onClose}
            className="btn-arcade w-full [@media(max-height:520px)]:w-auto [@media(max-height:520px)]:px-8 py-2.5 [@media(max-height:520px)]:py-1.5 rounded-xl font-game text-sm font-bold cursor-pointer shrink-0"
          >
            Pronto
          </button>
        </div>
      </div>
    </div>
  );
};



