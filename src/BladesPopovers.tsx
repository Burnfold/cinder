import { Focusable, GamepadButton, TextField } from "@decky/ui";
import React, { useEffect, useRef, useState } from "react";
import type {
  BladesGame,
  DisplayScaleSetting,
  HomeTileAspect,
  HomeWideSize,
  LibDensity,
  LibPlatformV8,
  LibScopeV8,
  LibSortV8,
  PadStyleSetting,
  ResolvedPadStyle,
  SelectMenuMode,
  SoundPackId,
  StoreDetailsData,
  StoreTrailer,
  TileAspect,
} from "./bladesTypes";
import {
  BluetoothIcon,
  CheckIcon,
  ChevronIcon,
  DriveIcon,
  ExternalIcon,
  EyeOffIcon,
  FlagIcon,
  GearSolidIcon,
  HeartIcon,
  ImageIcon,
  MonitorIcon,
  MoonIcon,
  PadGlyph,
  PaletteIcon,
  PinIcon,
  PlayIcon,
  PowerIcon,
  QuickZapIcon,
  RestartIcon,
  RestoreIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SlidersIcon,
  SoundSolidIcon,
  SquareCardIcon,
  StopIcon,
  SunIcon,
  TallCardIcon,
  TrashIcon,
  UpdateIcon,
  VolumeIcon,
  WideCardIcon,
  WifiIcon,
} from "./PadGlyph";
import {
  getStoreDetails,
  type VideoBgOption,
} from "./state";
import { cinderAudio } from "./soundEngine";
import {
  readSystemAudioState,
  setSystemAudioVolume,
  setSystemBrightness,
  subscribeSystemBrightness,
  type SystemAudioState,
} from "./steamData";
import { StoreTrailerPlayer } from "./StoreTrailerPlayer";

const FOCUS_TRAP_PROPS = {
  onMoveUp: () => true,
  onMoveDown: () => true,
  onMoveLeft: () => true,
  onMoveRight: () => true,
} as Record<string, () => boolean>;

function focusFirstInside(container: HTMLElement | null, selector: string): void {
  const attempt = () => {
    const target = container?.querySelector<HTMLElement>(selector);
    if (!target) return false;
    const win = target.ownerDocument?.defaultView || window;
    target.dispatchEvent(
      new win.CustomEvent("vgp_requestfocus", {
        bubbles: true,
        cancelable: true,
        detail: {},
      })
    );
    try {
      target.focus?.({ preventScroll: true });
    } catch (err) {
      console.warn("[Cinder:Focus] Focus fallback skipped:", err);
    }
    return true;
  };
  requestAnimationFrame(() => {
    if (!attempt()) {
      window.setTimeout(attempt, 60);
    }
  });
}

const MiniThumb: React.FC<{ game: BladesGame; className: string }> = ({ game, className }) => {
  const candidates = [...game.headerCandidates, ...game.heroCandidates, ...game.posterCandidates];
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    setIdx(0);
  }, [game.appid]);
  const src = idx < candidates.length ? candidates[idx] : "";
  return (
    <div className={className} style={{ background: game.fallbackGradient }}>
      {src ? <img src={src} alt="" onError={() => setIdx((n) => n + 1)} /> : null}
    </div>
  );
};

/* =========================================================
   Full-Height Control Drawer (Vertical Left Icon Rail)
   ========================================================= */
export type CustomizeTab = "quick" | "look" | "sound" | "system";
const CONTROL_TABS_FULL: CustomizeTab[] = ["quick", "look", "sound", "system"];
const CONTROL_TABS_CUSTOMIZE_ONLY: CustomizeTab[] = ["look", "sound", "system"];
const TAB_TITLES: Record<CustomizeTab, string> = {
  quick: "Quick Controls",
  look: "Look",
  sound: "Sound",
  system: "System",
};
const SYS_VOL_STEPS = Array.from({ length: 21 }, (_, i) => Number((i * 0.05).toFixed(2)));
const BRIGHTNESS_STEPS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
const SOUND_PACK_OPTIONS: Array<[SoundPackId, string]> = [
  ["ember", "Ember"],
  ["nocturne", "Nocturne"],
  ["theater", "Theater"],
  ["hearth", "Hearth"],
  ["horizon", "Horizon"],
  ["off", "Off"],
];
const PAD_STYLE_OPTIONS: Array<{ id: PadStyleSetting; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "xbox", label: "Xbox (ABXY)" },
  { id: "ps", label: "PlayStation" },
  { id: "nintendo", label: "Switch (Nintendo)" },
  { id: "dots", label: "Minimal Dots" },
];
const AMB_VOL_STEPS = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.7, 1.0];
const SFX_VOL_STEPS = [0, 0.15, 0.3, 0.45, 0.55, 0.7, 0.85, 1.0];

function stepValue(current: number, steps: number[], dir: -1 | 1): number {
  let closestIdx = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < steps.length; i++) {
    const d = Math.abs(steps[i] - current);
    if (d < bestDiff) {
      bestDiff = d;
      closestIdx = i;
    }
  }
  const nextIdx = Math.max(0, Math.min(steps.length - 1, closestIdx + dir));
  return steps[nextIdx];
}

interface DropdownOption {
  id: string;
  label: string;
  tag?: string;
  icon?: React.ReactNode;
}

const InlineDropdownRow: React.FC<{
  label: string;
  options: DropdownOption[];
  selectedId: string;
  open: boolean;
  onToggleOpen: () => void;
  onSelect: (id: string) => void;
}> = ({ label, options, selectedId, open, onToggleOpen, onSelect }) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const prevOpenRef = useRef(open);

  const scrollDropdownItem = (el: HTMLElement | null, idx: number, total: number) => {
    const panel = panelRef.current;
    if (!panel || !el) return;
    const maxScroll = Math.max(0, panel.scrollHeight - panel.clientHeight);
    if (maxScroll <= 0) return;
    if (idx === 0) {
      panel.scrollTop = 0;
      return;
    }
    if (idx >= total - 1) {
      panel.scrollTop = maxScroll;
      return;
    }
    const pRect = panel.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const top = eRect.top - pRect.top + panel.scrollTop;
    const h = el.offsetHeight || eRect.height || 30;
    const margin = 28;
    if (top < panel.scrollTop + margin) {
      panel.scrollTop = Math.max(0, top - margin);
    } else if (top + h > panel.scrollTop + panel.clientHeight - margin) {
      panel.scrollTop = Math.min(maxScroll, top + h - panel.clientHeight + margin);
    }
  };

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      focusFirstInside(wrapRef.current, ".bh-dd-item.is-active, .bh-dd-item");
      window.setTimeout(() => {
        const panel = panelRef.current;
        if (!panel) return;
        const activeEl = panel.querySelector<HTMLElement>(".bh-dd-item.is-active, .bh-dd-item");
        if (activeEl) {
          const idx = Math.max(0, options.findIndex((o) => o.id === selectedId));
          scrollDropdownItem(activeEl, idx, options.length);
        }
        try {
          panel.scrollIntoView?.({ block: "nearest" });
        } catch (err) {
          console.warn("[Cinder:Dropdown] scrollIntoView skipped:", err);
        }
      }, 45);
    } else if (!open && prevOpenRef.current) {
      focusFirstInside(wrapRef.current, ".bh-set-row");
    }
    prevOpenRef.current = open;
  }, [open]);

  const active = options.find((o) => o.id === selectedId) || options[0];
  return (
    <div ref={wrapRef} className="bh-dd-wrap">
      <Focusable
        className={`bh-set-row${open ? " is-open" : ""}`}
        noFocusRing
        role="button"
        aria-expanded={open}
        onActivate={() => {
          cinderAudio.play("confirm");
          onToggleOpen();
        }}
        onClick={() => {
          cinderAudio.play("confirm");
          onToggleOpen();
        }}
      >
        <span className="bh-set-label">{label}</span>
        <span className="bh-set-val-wrap">
          {active?.icon ? <span className="bh-set-val-icon">{active.icon}</span> : null}
          <span className="bh-set-val">{active?.label || ""}</span>
          <span className={`bh-dd-chev${open ? " is-open" : ""}`}>
            <ChevronIcon dir="right" size={13} />
          </span>
        </span>
      </Focusable>
      {open ? (
        <div ref={panelRef} className="bh-dd-panel">
          <Focusable flow-children="column" noFocusRing>
            {options.map((opt, idx) => {
              const isSel = opt.id === selectedId;
              return (
                <Focusable
                  key={opt.id}
                  className={`bh-dd-item${isSel ? " is-active" : ""}`}
                  noFocusRing
                  role="option"
                  aria-selected={isSel}
                  onGamepadFocus={(ev: any) =>
                    scrollDropdownItem((ev?.currentTarget || ev?.target) as HTMLElement | null, idx, options.length)
                  }
                  onFocus={(ev: any) =>
                    scrollDropdownItem((ev?.currentTarget || ev?.target) as HTMLElement | null, idx, options.length)
                  }
                  onActivate={() => onSelect(opt.id)}
                  onClick={() => onSelect(opt.id)}
                >
                  <span className="bh-dd-item-left">
                    {opt.icon ? <span className="bh-dd-item-icon">{opt.icon}</span> : null}
                    <span className="bh-dd-item-label">{opt.label}</span>
                    {opt.tag ? <span className="bh-dd-tag">{opt.tag}</span> : null}
                  </span>
                  {isSel ? <CheckIcon size={13} /> : null}
                </Focusable>
              );
            })}
          </Focusable>
        </div>
      ) : null}
    </div>
  );
};

const VolumeSettingRow: React.FC<{
  label: string;
  value: number;
  steps: number[];
  onChange: (next: number) => void;
  onPreview?: () => void;
}> = ({ label, value, steps, onChange, onPreview }) => {
  const lastBumpTsRef = useRef(0);
  const pct = Math.round(value * 100);
  const bump = (dir: -1 | 1, fromClick = false) => {
    const now = performance.now();
    if (!fromClick && now - lastBumpTsRef.current < 35) return;
    lastBumpTsRef.current = now;
    const next = stepValue(value, steps, dir);
    onChange(next);
    if (next > 0) onPreview?.();
  };
  return (
    <Focusable
      className="bh-vol-row"
      noFocusRing
      tabIndex={0}
      role="slider"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      onActivate={() => {
        onPreview?.();
      }}
      onGamepadDirection={(e: any) => {
        const btn = e?.detail?.button;
        if (btn === GamepadButton.DIR_LEFT) {
          bump(-1);
          return true;
        }
        if (btn === GamepadButton.DIR_RIGHT) {
          bump(1);
          return true;
        }
        return false;
      }}
      {...({
        onMoveLeft: () => {
          bump(-1);
          return true;
        },
        onMoveRight: () => {
          bump(1);
          return true;
        },
      } as any)}
    >
      <div className="bh-pop-label-row">
        <span className="bh-set-label is-muted">{label}</span>
        <span className="bh-vol-pct">{pct}%</span>
      </div>
      <div className="bh-vol-bar">
        <button
          type="button"
          tabIndex={-1}
          className="bh-vol-ghost-btn"
          aria-label={`Decrease ${label}`}
          onClick={(e) => {
            e.stopPropagation();
            bump(-1, true);
          }}
        >
          -
        </button>
        <div className="bh-vol-track" aria-hidden="true">
          <div className="bh-vol-fill" style={{ width: `${pct}%` }} />
          <div className="bh-vol-thumb" style={{ left: `${pct}%` }} />
        </div>
        <button
          type="button"
          tabIndex={-1}
          className="bh-vol-ghost-btn"
          aria-label={`Increase ${label}`}
          onClick={(e) => {
            e.stopPropagation();
            bump(1, true);
          }}
        >
          +
        </button>
      </div>
    </Focusable>
  );
};

const SwitchSettingRow: React.FC<{
  label: string;
  checked: boolean;
  onToggle: () => void;
}> = ({ label, checked, onToggle }) => (
  <Focusable
    className="bh-set-row"
    noFocusRing
    role="switch"
    aria-checked={checked}
    onActivate={onToggle}
    onClick={onToggle}
  >
    <span className="bh-set-label">{label}</span>
    <span className={`bh-switch${checked ? " is-on" : ""}`} aria-hidden="true">
      <span className="bh-switch-thumb" />
    </span>
  </Focusable>
);

export interface AmbienceChoice {
  id: string;
  label: string;
  isCustom?: boolean;
}

export interface CustomizePopoverProps {
  padStyle: ResolvedPadStyle;
  selectMenuMode: SelectMenuMode;
  hasBacklight: boolean;
  controllerLabel: string;
  networkLabel: string;
  displayScale: DisplayScaleSetting;
  hideSteamFooter: boolean;
  cinderSenseInstalled?: boolean;
  cinderSenseEnabled?: boolean;
  cinderSenseAudioHapticsMode?: "off" | "subtle" | "normal" | "strong";
  homeTileMode: HomeTileAspect;
  homeWideSize: HomeWideSize;
  libTileMode: TileAspect;
  libSize: LibDensity;
  padStyleSetting: PadStyleSetting;
  bgId: string;
  soundPack: SoundPackId;
  sfxVolume: number;
  ambienceId: string;
  ambienceVolume: number;
  ambienceOptions: AmbienceChoice[];
  themeSideMenus: boolean;
  lowBatteryToast: boolean;
  onChangeSelectMenuMode: (mode: SelectMenuMode) => void;
  onChangeDisplayScale: (scale: DisplayScaleSetting) => void;
  onToggleHideSteamFooter: (enabled: boolean) => void;
  onToggleCinderSense?: () => void;
  onCycleCinderSenseHaptics?: () => void;
  onOpenBluetoothSettings: () => void;
  onOpenNetworkSettings: () => void;
  onOpenSteamSettings: () => void;
  onOpenSteamQuickAccess: () => void;
  onPowerAction: (action: "sleep" | "restart" | "shutdown" | "desktop") => void;
  onChangeHomeTileMode: (m: HomeTileAspect) => void;
  onChangeHomeWideSize: (s: HomeWideSize) => void;
  onChangeLibTileMode: (m: TileAspect) => void;
  onChangeLibSize: (d: LibDensity) => void;
  onChangePadStyle: (p: PadStyleSetting) => void;
  onChangeBgId: (id: string) => void;
  onChangeSoundPack: (p: SoundPackId) => void;
  onChangeSfxVolume: (v: number) => void;
  onChangeAmbienceId: (id: string) => void;
  onChangeAmbienceVolume: (v: number) => void;
  onToggleThemeSideMenus: (enabled: boolean) => void;
  onToggleLowBatteryToast: (enabled: boolean) => void;
  onPreviewSound?: (kind: "focus" | "confirm" | "tab", packOverride?: SoundPackId) => void;
  onClose: () => void;
}

const HAPTICS_MODE_LABELS: Record<"off" | "subtle" | "normal" | "strong", string> = {
  off: "Off",
  subtle: "Subtle",
  normal: "Normal",
  strong: "Strong",
};

const DISPLAY_SCALE_OPTIONS: { id: DisplayScaleSetting; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "tv", label: "TV" },
  { id: "handheld", label: "Handheld" },
];

let lastCustomizeTab: CustomizeTab | null = null;

export const CustomizePopover: React.FC<CustomizePopoverProps> = ({
  padStyle,
  selectMenuMode,
  hasBacklight,
  controllerLabel,
  networkLabel,
  displayScale,
  hideSteamFooter,
  cinderSenseInstalled = false,
  cinderSenseEnabled = false,
  cinderSenseAudioHapticsMode = "off",
  homeTileMode,
  homeWideSize,
  libTileMode,
  libSize,
  padStyleSetting,
  bgId,
  soundPack,
  sfxVolume,
  ambienceId,
  ambienceVolume,
  ambienceOptions,
  themeSideMenus,
  lowBatteryToast,
  onChangeSelectMenuMode,
  onChangeDisplayScale,
  onToggleHideSteamFooter,
  onToggleCinderSense,
  onCycleCinderSenseHaptics,
  onOpenBluetoothSettings,
  onOpenNetworkSettings,
  onOpenSteamSettings,
  onOpenSteamQuickAccess,
  onPowerAction,
  onChangeHomeTileMode,
  onChangeHomeWideSize,
  onChangeLibTileMode,
  onChangeLibSize,
  onChangePadStyle,
  onChangeBgId,
  onChangeSoundPack,
  onChangeSfxVolume,
  onChangeAmbienceId,
  onChangeAmbienceVolume,
  onToggleThemeSideMenus,
  onToggleLowBatteryToast,
  onPreviewSound,
  onClose,
}) => {
  const isControlMode = selectMenuMode === "control";
  const activeTabs = isControlMode ? CONTROL_TABS_FULL : CONTROL_TABS_CUSTOMIZE_ONLY;
  const [tab, setTab] = useState<CustomizeTab>(() =>
    lastCustomizeTab && activeTabs.includes(lastCustomizeTab)
      ? lastCustomizeTab
      : isControlMode
      ? "quick"
      : "look"
  );
  const [focusInRail, setFocusInRail] = useState(false);
  const [openDd, setOpenDd] = useState<null | "pack" | "amb" | "pad">(null);
  const [sysAudio, setSysAudio] = useState<SystemAudioState | null>(null);
  const [brightness, setBrightness] = useState<number>(0.85);
  const [pendingPower, setPendingPower] = useState<null | "sleep" | "restart" | "shutdown" | "desktop">(null);
  const powerResetTimerRef = useRef<number | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const focusBodyFirst = () => {
    focusFirstInside(
      wrapRef.current,
      ".bh-ctrl-body .bh-vol-row, .bh-ctrl-body .bh-vis-card, .bh-ctrl-body .bh-set-row, .bh-ctrl-body .bh-pop-opt, .bh-ctrl-body .bh-power-dock-btn"
    );
  };

  const focusActiveRail = () => {
    focusFirstInside(wrapRef.current, ".bh-ctrl-rail-btn.is-active, .bh-ctrl-rail-btn");
  };

  useEffect(() => {
    if (!isControlMode && tab === "quick") {
      setTab("system");
    }
  }, [isControlMode, tab]);

  useEffect(() => {
    lastCustomizeTab = tab;
  }, [tab]);

  useEffect(() => {
    let alive = true;
    readSystemAudioState().then((res) => {
      if (alive && res) setSysAudio(res);
    });
    const unsubBrightness = hasBacklight
      ? subscribeSystemBrightness((val) => {
          if (alive) setBrightness(val);
        })
      : () => {};
    focusBodyFirst();
    return () => {
      alive = false;
      unsubBrightness();
      if (powerResetTimerRef.current !== null) {
        window.clearTimeout(powerResetTimerRef.current);
      }
    };
  }, [hasBacklight]);

  const selectTab = (next: CustomizeTab, moveFocusIntoBody = false) => {
    const changed = next !== tab;
    if (changed) {
      setOpenDd(null);
      setPendingPower(null);
      setTab(next);
      onPreviewSound?.("tab");
    } else if (moveFocusIntoBody) {
      onPreviewSound?.("confirm");
    }
    if (moveFocusIntoBody) {
      setFocusInRail(false);
      window.setTimeout(() => {
        focusBodyFirst();
      }, 28);
    }
  };

  const cycleTab = (dir: -1 | 1) => {
    const idx = Math.max(0, activeTabs.indexOf(tab));
    const next = activeTabs[(idx + dir + activeTabs.length) % activeTabs.length];
    selectTab(next, true);
  };

  const handlePowerPress = (action: "sleep" | "restart" | "shutdown" | "desktop") => {
    if (pendingPower === action) {
      if (powerResetTimerRef.current !== null) {
        window.clearTimeout(powerResetTimerRef.current);
        powerResetTimerRef.current = null;
      }
      setPendingPower(null);
      cinderAudio.play("confirm");
      onPowerAction(action);
      return;
    }
    setPendingPower(action);
    cinderAudio.play("focus");
    if (powerResetTimerRef.current !== null) {
      window.clearTimeout(powerResetTimerRef.current);
    }
    powerResetTimerRef.current = window.setTimeout(() => {
      setPendingPower(null);
      powerResetTimerRef.current = null;
    }, 4000);
  };

  const activeBg =
    bgId === "auto-section-lava" || bgId === "pure-black" ? bgId : "adaptive-lava";

  const packDropdownOptions: DropdownOption[] = SOUND_PACK_OPTIONS.map(([id, label]) => ({
    id,
    label,
  }));

  const ambDropdownOptions: DropdownOption[] = [
    { id: "off", label: "Off" },
    ...ambienceOptions.map((o) => ({
      id: o.id,
      label: o.label,
      tag: o.isCustom ? "Custom" : undefined,
    })),
  ];

  const padDropdownOptions: DropdownOption[] = PAD_STYLE_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.label,
    icon:
      opt.id === "auto" ? undefined : (
        <PadGlyph type="south" padStyle={opt.id} tone="light" />
      ),
  }));

  const renderRailIcon = (id: CustomizeTab) => {
    if (id === "quick") return <QuickZapIcon size={21} />;
    if (id === "look") return <PaletteIcon size={20} />;
    if (id === "sound") return <SoundSolidIcon size={21} />;
    return <GearSolidIcon size={21} />;
  };

  return (
    <div
      className="bh-overlay is-side-drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={wrapRef}>
        <Focusable
          className="bh-ctrl-drawer"
          flow-children="row"
          noFocusRing
          onCancel={() => {
            if (openDd) {
              cinderAudio.play("back");
              setOpenDd(null);
              return;
            }
            if (pendingPower) {
              cinderAudio.play("back");
              setPendingPower(null);
              return;
            }
            const inRail = Boolean(wrapRef.current?.querySelector(".bh-ctrl-rail .gpfocus, .bh-ctrl-rail :focus"));
            if (!inRail) {
              cinderAudio.play("back");
              setFocusInRail(true);
              focusActiveRail();
              return;
            }
            onClose();
          }}
          onButtonDown={(e: any) => {
            const btn = e?.detail?.button;
            if (btn === GamepadButton.BUMPER_LEFT) {
              cycleTab(-1);
            } else if (btn === GamepadButton.BUMPER_RIGHT) {
              cycleTab(1);
            }
          }}
          {...FOCUS_TRAP_PROPS}
        >
          {/* SteamOS-style Vertical Left Icon Rail */}
          <Focusable className="bh-ctrl-rail" flow-children="column" noFocusRing>
            {activeTabs.map((id) => (
              <Focusable
                key={id}
                className={`bh-ctrl-rail-btn${tab === id ? " is-active" : ""}`}
                noFocusRing
                role="tab"
                aria-label={TAB_TITLES[id]}
                aria-selected={tab === id}
                onGamepadFocus={() => {
                  setFocusInRail(true);
                  selectTab(id, false);
                }}
                onFocus={() => setFocusInRail(true)}
                onActivate={() => {
                  setFocusInRail(false);
                  selectTab(id, true);
                }}
                onClick={() => {
                  setFocusInRail(false);
                  selectTab(id, true);
                }}
                {...({
                  onMoveRight: () => {
                    setFocusInRail(false);
                    focusBodyFirst();
                    return true;
                  },
                } as any)}
              >
                {renderRailIcon(id)}
              </Focusable>
            ))}
          </Focusable>

          {/* Right Content Column */}
          <Focusable
            className="bh-ctrl-main"
            flow-children="column"
            noFocusRing
            onFocusCapture={() => setFocusInRail(false)}
          >
            <div className="bh-ctrl-header">
              <span className="bh-cust-title">{TAB_TITLES[tab]}</span>
              <span className="bh-pop-hint">
                <PadGlyph type="bumpers" padStyle={padStyle} tone="light" />
              </span>
            </div>

            <div className="bh-ctrl-body">
              {tab === "quick" ? (
                <div className="bh-quick-layout">
                  <div className="bh-set-sheet">
                    {sysAudio ? (
                      <>
                        <VolumeSettingRow
                          label="System Volume"
                          value={sysAudio.volume}
                          steps={SYS_VOL_STEPS}
                          onChange={(next) => {
                            setSysAudio((prev) => (prev ? { ...prev, volume: next } : prev));
                            setSystemAudioVolume(sysAudio.deviceId, next);
                          }}
                        />
                        <div className="bh-ctrl-device-note">{sysAudio.deviceName}</div>
                      </>
                    ) : null}

                    {hasBacklight ? (
                      <VolumeSettingRow
                        label="Brightness"
                        value={brightness}
                        steps={BRIGHTNESS_STEPS}
                        onChange={(next) => {
                          setBrightness(next);
                          setSystemBrightness(next);
                        }}
                      />
                    ) : null}

                    {(sysAudio || hasBacklight) ? <div className="bh-set-divider" /> : null}

                    <Focusable
                      className="bh-set-row"
                      noFocusRing
                      role="button"
                      onActivate={onOpenBluetoothSettings}
                      onClick={onOpenBluetoothSettings}
                    >
                      <span className="bh-ctrl-row-left">
                        <BluetoothIcon size={14} />
                        <span className="bh-set-label">Controller</span>
                      </span>
                      <span className="bh-set-val-wrap">
                        <span className="bh-set-val">{controllerLabel}</span>
                        <ChevronIcon dir="right" size={13} />
                      </span>
                    </Focusable>

                    <Focusable
                      className="bh-set-row"
                      noFocusRing
                      role="button"
                      onActivate={onOpenNetworkSettings}
                      onClick={onOpenNetworkSettings}
                    >
                      <span className="bh-ctrl-row-left">
                        <WifiIcon size={14} />
                        <span className="bh-set-label">Network</span>
                      </span>
                      <span className="bh-set-val-wrap">
                        <span className="bh-set-val">{networkLabel}</span>
                        <ChevronIcon dir="right" size={13} />
                      </span>
                    </Focusable>

                    {cinderSenseInstalled ? (
                      <>
                        <div className="bh-set-divider" />
                        <SwitchSettingRow
                          label="CinderSense · DualSense"
                          checked={cinderSenseEnabled}
                          onToggle={() => {
                            onToggleCinderSense?.();
                            onPreviewSound?.("confirm");
                          }}
                        />
                        {cinderSenseEnabled && onCycleCinderSenseHaptics ? (
                          <Focusable
                            className="bh-set-row"
                            noFocusRing
                            role="button"
                            onActivate={() => {
                              onCycleCinderSenseHaptics();
                              onPreviewSound?.("confirm");
                            }}
                            onClick={() => {
                              onCycleCinderSenseHaptics();
                              onPreviewSound?.("confirm");
                            }}
                          >
                            <span className="bh-set-label">Audio to Haptics</span>
                            <span className="bh-set-val-wrap">
                              <span className="bh-set-val">
                                {HAPTICS_MODE_LABELS[cinderSenseAudioHapticsMode] || "Off"}
                              </span>
                              <ChevronIcon dir="right" size={13} />
                            </span>
                          </Focusable>
                        ) : null}
                      </>
                    ) : null}

                    <div className="bh-set-divider" />

                    <Focusable
                      className="bh-set-row"
                      noFocusRing
                      role="button"
                      onActivate={onOpenSteamQuickAccess}
                      onClick={onOpenSteamQuickAccess}
                    >
                      <span className="bh-ctrl-row-left">
                        <ExternalIcon size={14} />
                        <span className="bh-set-label">Steam Quick Access</span>
                      </span>
                      <span className="bh-set-val-wrap">
                        <ChevronIcon dir="right" size={13} />
                      </span>
                    </Focusable>

                    <Focusable
                      className="bh-set-row"
                      noFocusRing
                      role="button"
                      onActivate={onOpenSteamSettings}
                      onClick={onOpenSteamSettings}
                    >
                      <span className="bh-ctrl-row-left">
                        <GearSolidIcon size={14} />
                        <span className="bh-set-label">Steam Settings</span>
                      </span>
                      <span className="bh-set-val-wrap">
                        <ChevronIcon dir="right" size={13} />
                      </span>
                    </Focusable>

                    {hasBacklight ? (
                      <div className="bh-ctrl-device-note is-hint">
                        <SunIcon size={11} />
                        <span>Handheld display controls active</span>
                      </div>
                    ) : null}
                  </div>

                  {/* Bottom-anchored Console Power Dock */}
                  <div className="bh-power-dock-wrap">
                    <div className="bh-power-dock-head">
                      <span className={`bh-pop-label${pendingPower ? " is-armed-text" : ""}`}>
                        {pendingPower ? "Press again to confirm" : "Power"}
                      </span>
                    </div>
                    <Focusable className="bh-power-dock" flow-children="row" noFocusRing>
                      {([
                        ["sleep", "Sleep", MoonIcon],
                        ["restart", "Restart", RestartIcon],
                        ["desktop", "Desktop", MonitorIcon],
                        ["shutdown", "Power", PowerIcon],
                      ] as const).map(([act, lbl, Icon]) => {
                        const armed = pendingPower === act;
                        return (
                          <Focusable
                            key={act}
                            className={`bh-power-dock-btn${armed ? " is-armed" : ""}${act === "shutdown" ? " is-danger" : ""}`}
                            noFocusRing
                            role="button"
                            aria-label={armed ? `Confirm ${lbl}` : lbl}
                            onActivate={() => handlePowerPress(act)}
                            onClick={() => handlePowerPress(act)}
                          >
                            <span className="bh-power-dock-circle">
                              <Icon size={16} />
                            </span>
                            <span className="bh-power-dock-lbl">{armed ? "Confirm?" : lbl}</span>
                          </Focusable>
                        );
                      })}
                    </Focusable>
                  </div>
                </div>
              ) : null}

          {tab === "look" ? (
            <div className="bh-look-stack">
              {/* Live Mini Console Preview */}
              <div className="bh-look-preview" data-bg={activeBg} data-home-mode={homeTileMode} data-home-size={homeWideSize}>
                <div className="bh-lp-topbar">
                  <span className="bh-lp-dot" />
                  <span className="bh-lp-caption">
                    {`${homeTileMode === "wide" ? "Wide" : homeTileMode === "tall" ? "Tall" : "Square"} · ${
                      homeWideSize === "compact" ? "Compact" : homeWideSize === "large" ? "Large" : "Mid"
                    }`}
                  </span>
                  <span className="bh-lp-bg-tag">
                    {activeBg === "pure-black" ? "Pure Black" : activeBg === "auto-section-lava" ? "Section" : "Adaptive"}
                  </span>
                </div>
                <div className="bh-lp-hero">
                  <div className="bh-lp-hero-line is-title" />
                  <div className="bh-lp-hero-line is-meta" />
                </div>
                <div className="bh-lp-shelf">
                  <div className="bh-lp-tile is-focus" />
                  <div className="bh-lp-tile" />
                  <div className="bh-lp-tile" />
                  <div className="bh-lp-tile" />
                </div>
              </div>

              <div className="bh-pop-group">
                <span className="bh-pop-label">Home Covers</span>
                <div className="bh-pop-subgap">
                  <Focusable className="bh-vis-grid is-3" flow-children="row" noFocusRing>
                    {([
                      ["wide", "Wide"],
                      ["square", "Square"],
                      ["tall", "Tall"],
                    ] as [HomeTileAspect, string][]).map(([val, lbl]) => (
                      <Focusable
                        key={val}
                        className={`bh-vis-card${homeTileMode === val ? " is-active" : ""}`}
                        noFocusRing
                        role="button"
                        onActivate={() => {
                          cinderAudio.play("confirm");
                          onChangeHomeTileMode(val);
                        }}
                        onClick={() => {
                          cinderAudio.play("confirm");
                          onChangeHomeTileMode(val);
                        }}
                      >
                        <span className="bh-vis-glyph">
                          <span className={`bh-mini-shape is-${val}`} />
                        </span>
                        <span className="bh-vis-lbl">{lbl}</span>
                      </Focusable>
                    ))}
                  </Focusable>

                  <Focusable className="bh-pop-track" flow-children="row" noFocusRing>
                    {([["compact", "Compact"], ["balanced", "Mid"], ["large", "Large"]] as [HomeWideSize, string][]).map(([val, lbl]) => (
                      <Focusable
                        key={val}
                        className={`bh-pop-opt${homeWideSize === val ? " is-active" : ""}`}
                        noFocusRing
                        role="button"
                        onActivate={() => {
                          cinderAudio.play("confirm");
                          onChangeHomeWideSize(val);
                        }}
                        onClick={() => {
                          cinderAudio.play("confirm");
                          onChangeHomeWideSize(val);
                        }}
                      >
                        {lbl}
                      </Focusable>
                    ))}
                  </Focusable>
                </div>
              </div>

              <div className="bh-pop-group">
                <span className="bh-pop-label">Library Grid</span>
                <div className="bh-pop-subgap">
                  <Focusable className="bh-vis-grid is-2" flow-children="row" noFocusRing>
                    <Focusable
                      className={`bh-vis-card is-horiz${libTileMode === "tall" ? " is-active" : ""}`}
                      noFocusRing
                      role="button"
                      onActivate={() => {
                        cinderAudio.play("confirm");
                        onChangeLibTileMode("tall");
                      }}
                      onClick={() => {
                        cinderAudio.play("confirm");
                        onChangeLibTileMode("tall");
                      }}
                    >
                      <span className="bh-mini-shape is-tall-sm" />
                      <span className="bh-vis-lbl">Tall Posters</span>
                    </Focusable>
                    <Focusable
                      className={`bh-vis-card is-horiz${libTileMode === "square" ? " is-active" : ""}`}
                      noFocusRing
                      role="button"
                      onActivate={() => {
                        cinderAudio.play("confirm");
                        onChangeLibTileMode("square");
                      }}
                      onClick={() => {
                        cinderAudio.play("confirm");
                        onChangeLibTileMode("square");
                      }}
                    >
                      <span className="bh-mini-shape is-square-sm" />
                      <span className="bh-vis-lbl">Square Tiles</span>
                    </Focusable>
                  </Focusable>

                  <Focusable className="bh-vis-grid is-3" flow-children="row" noFocusRing>
                    {([
                      ["cozy", "Cozy", 4],
                      ["balanced", "Mid", 6],
                      ["compact", "Dense", 8],
                    ] as [LibDensity, string, number][]).map(([val, lbl, cellCount]) => (
                      <Focusable
                        key={val}
                        className={`bh-vis-card${libSize === val ? " is-active" : ""}`}
                        noFocusRing
                        role="button"
                        onActivate={() => {
                          cinderAudio.play("confirm");
                          onChangeLibSize(val);
                        }}
                        onClick={() => {
                          cinderAudio.play("confirm");
                          onChangeLibSize(val);
                        }}
                      >
                        <span className={`bh-mini-density is-${val}`}>
                          {Array.from({ length: cellCount }).map((_, i) => (
                            <i key={i} />
                          ))}
                        </span>
                        <span className="bh-vis-lbl">{lbl}</span>
                      </Focusable>
                    ))}
                  </Focusable>
                </div>
              </div>

              <div className="bh-pop-group">
                <span className="bh-pop-label">Background</span>
                <Focusable className="bh-vis-grid is-3" flow-children="row" noFocusRing>
                  {([
                    ["adaptive-lava", "Adaptive"],
                    ["auto-section-lava", "Section"],
                    ["pure-black", "Pure Black"],
                  ] as const).map(([val, lbl]) => (
                    <Focusable
                      key={val}
                      className={`bh-vis-card is-swatch${activeBg === val ? " is-active" : ""}`}
                      noFocusRing
                      role="button"
                      onActivate={() => {
                        cinderAudio.play("confirm");
                        onChangeBgId(val);
                      }}
                      onClick={() => {
                        cinderAudio.play("confirm");
                        onChangeBgId(val);
                      }}
                    >
                      <span className={`bh-bg-swatch is-${val}`} />
                      <span className="bh-vis-lbl">{lbl}</span>
                    </Focusable>
                  ))}
                </Focusable>
              </div>
            </div>
          ) : null}

          {tab === "sound" ? (
            <div className="bh-set-sheet">
              <div className="bh-ctrl-section-note">Navigation & click sound kit</div>
              <InlineDropdownRow
                label="UI Sounds"
                options={packDropdownOptions}
                selectedId={soundPack}
                open={openDd === "pack"}
                onToggleOpen={() => setOpenDd(openDd === "pack" ? null : "pack")}
                onSelect={(id) => {
                  const next = id as SoundPackId;
                  onChangeSoundPack(next);
                  setOpenDd(null);
                  if (next !== "off") onPreviewSound?.("confirm", next);
                }}
              />

              <VolumeSettingRow
                label="Effects Volume"
                value={sfxVolume}
                steps={SFX_VOL_STEPS}
                onChange={onChangeSfxVolume}
                onPreview={() => onPreviewSound?.("focus")}
              />

              <div className="bh-set-divider" />

              <div className="bh-ctrl-section-note">Gapless home background loop</div>
              <InlineDropdownRow
                label="Home Ambience"
                options={ambDropdownOptions}
                selectedId={ambienceId}
                open={openDd === "amb"}
                onToggleOpen={() => setOpenDd(openDd === "amb" ? null : "amb")}
                onSelect={(id) => {
                  onChangeAmbienceId(id);
                  setOpenDd(null);
                  onPreviewSound?.("confirm");
                }}
              />

              <VolumeSettingRow
                label="Ambience Volume"
                value={ambienceVolume}
                steps={AMB_VOL_STEPS}
                onChange={onChangeAmbienceVolume}
              />

              <div className="bh-pop-note">Drop custom audio in ~/Music/Cinder/</div>
            </div>
          ) : null}

          {tab === "system" ? (
            <div className="bh-set-sheet">
              <div className="bh-pop-group">
                <span className="bh-pop-label">Select Button Mode</span>
                <Focusable className="bh-vis-grid is-2" flow-children="row" noFocusRing>
                  <Focusable
                    className={`bh-vis-card is-mode${isControlMode ? " is-active" : ""}`}
                    noFocusRing
                    role="button"
                    onActivate={() => {
                      cinderAudio.play("confirm");
                      onChangeSelectMenuMode("control");
                    }}
                    onClick={() => {
                      cinderAudio.play("confirm");
                      onChangeSelectMenuMode("control");
                    }}
                  >
                    <span className="bh-vis-lbl">Control Drawer</span>
                    <span className="bh-vis-sub">Quick + Settings</span>
                  </Focusable>
                  <Focusable
                    className={`bh-vis-card is-mode${!isControlMode ? " is-active" : ""}`}
                    noFocusRing
                    role="button"
                    onActivate={() => {
                      cinderAudio.play("confirm");
                      onChangeSelectMenuMode("customize");
                    }}
                    onClick={() => {
                      cinderAudio.play("confirm");
                      onChangeSelectMenuMode("customize");
                    }}
                  >
                    <span className="bh-vis-lbl">Customize Only</span>
                    <span className="bh-vis-sub">Look, Sound & System</span>
                  </Focusable>
                </Focusable>
              </div>

              <div className="bh-set-divider" />

              <InlineDropdownRow
                label="Button Icons"
                options={padDropdownOptions}
                selectedId={padStyleSetting}
                open={openDd === "pad"}
                onToggleOpen={() => setOpenDd(openDd === "pad" ? null : "pad")}
                onSelect={(id) => {
                  onChangePadStyle(id as PadStyleSetting);
                  setOpenDd(null);
                  onPreviewSound?.("confirm");
                }}
              />

              <div className="bh-set-divider" />

              <div className="bh-vis-section">
                <div className="bh-vis-heading">Display Scale</div>
                <Focusable className="bh-vis-grid is-3" flow-children="row" noFocusRing>
                  {DISPLAY_SCALE_OPTIONS.map((opt) => (
                    <Focusable
                      key={opt.id}
                      className={`bh-vis-card is-size${displayScale === opt.id ? " is-active" : ""}`}
                      noFocusRing
                      role="button"
                      onActivate={() => {
                        cinderAudio.play("confirm");
                        onChangeDisplayScale(opt.id);
                      }}
                      onClick={() => {
                        cinderAudio.play("confirm");
                        onChangeDisplayScale(opt.id);
                      }}
                    >
                      <span className="bh-vis-lbl">{opt.label}</span>
                    </Focusable>
                  ))}
                </Focusable>
              </div>

              <div className="bh-set-divider" />

              <SwitchSettingRow
                label="Theme Side Menus"
                checked={themeSideMenus}
                onToggle={() => {
                  onToggleThemeSideMenus(!themeSideMenus);
                  onPreviewSound?.("confirm");
                }}
              />

              <SwitchSettingRow
                label="Hide Steam Footer"
                checked={hideSteamFooter}
                onToggle={() => {
                  onToggleHideSteamFooter(!hideSteamFooter);
                  onPreviewSound?.("confirm");
                }}
              />

              <SwitchSettingRow
                label="Low-Battery Alerts"
                checked={lowBatteryToast}
                onToggle={() => {
                  onToggleLowBatteryToast(!lowBatteryToast);
                  onPreviewSound?.("confirm");
                }}
              />
            </div>
          ) : null}
          </div>

            <div className="bh-cust-footer">
              <span className="bh-pop-hint">
                <PadGlyph type="east" padStyle={padStyle} tone="light" />
                <span>{focusInRail ? "Close" : "Back"}</span>
              </span>
            </div>
          </Focusable>
        </Focusable>
      </div>
    </div>
  );
};

/* =========================================================
   Dedicated Quick Search Popover (Top Bar Magnifying Glass)
   ========================================================= */
export interface SearchPopoverProps {
  padStyle: ResolvedPadStyle;
  searchQuery: string;
  matchCount: number;
  onChangeSearch: (q: string) => void;
  onClear: () => void;
  onClose: () => void;
}

export const SearchPopover: React.FC<SearchPopoverProps> = ({
  padStyle,
  searchQuery,
  matchCount,
  onChangeSearch,
  onClear,
  onClose,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    focusFirstInside(wrapRef.current, "input");
  }, []);

  return (
    <div
      className="bh-popover-layer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={wrapRef}>
        <Focusable
          className="bh-popover is-search"
          flow-children="column"
          noFocusRing
          onCancel={onClose}
          {...FOCUS_TRAP_PROPS}
        >
          <div className="bh-search-field-wrap">
            <TextField
              placeholder="Search your library..."
              value={searchQuery}
              focusOnMount
              onChange={(e) => onChangeSearch(e?.target?.value ?? "")}
            />
          </div>
          <div className="bh-pop-footer">
            <span className="bh-search-count">
              {matchCount} {matchCount === 1 ? "game" : "games"}
            </span>
            {searchQuery.trim() ? (
              <Focusable
                className="bh-pop-reset-btn"
                noFocusRing
                role="button"
                onActivate={onClear}
                onClick={onClear}
              >
                Clear
              </Focusable>
            ) : null}
            <span className="bh-pop-hint">
              <PadGlyph type="east" padStyle={padStyle} tone="light" />
              <span>Done</span>
            </span>
          </div>
        </Focusable>
      </div>
    </div>
  );
};

/* =========================================================
   Library Filter & Sort Popover (X Button / Filter Icon)
   ========================================================= */
export interface FilterPlatformChoice {
  id: string;
  label: string;
  count: number;
}

export interface FilterPopoverProps {
  padStyle: ResolvedPadStyle;
  sort: LibSortV8;
  scope: LibScopeV8;
  platform: LibPlatformV8;
  availablePlatforms: FilterPlatformChoice[];
  customShelfLabel: string;
  hasEmulators: boolean;
  hasSearch?: boolean;
  counts: Record<LibScopeV8, number>;
  onChangeSort: (s: LibSortV8) => void;
  onChangeScope: (s: LibScopeV8) => void;
  onChangePlatform: (p: LibPlatformV8) => void;
  onResetFilters: () => void;
  onClose: () => void;
}

export const FilterPopover: React.FC<FilterPopoverProps> = ({
  padStyle,
  sort,
  scope,
  platform,
  availablePlatforms,
  customShelfLabel,
  hasEmulators,
  hasSearch = false,
  counts,
  onChangeSort,
  onChangeScope,
  onChangePlatform,
  onResetFilters,
  onClose,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [platformDdOpen, setPlatformDdOpen] = useState(false);
  const hasFilters = Boolean(scope !== "installed" || platform !== "all" || sort !== "recent" || hasSearch);

  useEffect(() => {
    focusFirstInside(wrapRef.current, ".bh-pop-opt");
  }, []);

  const sorts: { id: LibSortV8; label: string }[] = [
    { id: "recent", label: "Recent" },
    { id: "alpha", label: "A-Z" },
    { id: "hours", label: "Hours" },
    { id: "size", label: "Size" },
  ];

  const collections: { id: LibScopeV8; label: string }[] = [
    { id: "installed", label: "Installed" },
    { id: "all", label: "All Games" },
    { id: "favorites", label: "Favorites" },
    { id: "finish", label: "Finish" },
    ...(customShelfLabel ? [{ id: "custom" as LibScopeV8, label: customShelfLabel }] : []),
    ...(hasEmulators ? [{ id: "emulators" as LibScopeV8, label: "Emulators" }] : []),
  ];

  const platformDropdownOptions: DropdownOption[] = [
    { id: "all", label: "All Platforms", tag: String(availablePlatforms.length) },
    ...availablePlatforms.map((p) => ({
      id: p.id,
      label: p.label,
      tag: String(p.count),
    })),
  ];

  return (
    <div
      className="bh-popover-layer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={wrapRef}>
        <Focusable
          className="bh-popover is-filter"
          flow-children="column"
          noFocusRing
          onCancel={() => {
            if (platformDdOpen) {
              cinderAudio.play("back");
              setPlatformDdOpen(false);
            } else {
              onClose();
            }
          }}
          {...FOCUS_TRAP_PROPS}
        >
          <div className="bh-pop-group">
            <span className="bh-pop-label">Sort</span>
            <Focusable className="bh-pop-track" flow-children="row" noFocusRing>
              {sorts.map((s) => (
                <Focusable
                  key={s.id}
                  className={`bh-pop-opt${sort === s.id ? " is-active" : ""}`}
                  noFocusRing
                  role="button"
                  onActivate={() => {
                    cinderAudio.play("confirm");
                    onChangeSort(s.id);
                  }}
                  onClick={() => {
                    cinderAudio.play("confirm");
                    onChangeSort(s.id);
                  }}
                >
                  {s.label}
                </Focusable>
              ))}
            </Focusable>
          </div>

          <div className="bh-pop-group">
            <span className="bh-pop-label">Collection</span>
            <Focusable className="bh-pop-list" flow-children="column" noFocusRing>
              {collections.map((c) => {
                const active = scope === c.id;
                return (
                  <Focusable
                    key={c.id}
                    className={`bh-pop-list-row${active ? " is-active" : ""}`}
                    noFocusRing
                    role="button"
                    onActivate={() => {
                      cinderAudio.play("confirm");
                      onChangeScope(c.id);
                    }}
                    onClick={() => {
                      cinderAudio.play("confirm");
                      onChangeScope(c.id);
                    }}
                  >
                    <span>{c.label}</span>
                    <span className="bh-pop-list-right">
                      <span className="bh-pop-list-count">{counts[c.id] ?? 0}</span>
                      <span className="bh-pop-list-check">{active ? <CheckIcon size={14} /> : null}</span>
                    </span>
                  </Focusable>
                );
              })}
            </Focusable>
          </div>

          {availablePlatforms.length >= 2 ? (
            <div className="bh-pop-group">
              <InlineDropdownRow
                label="Platform"
                options={platformDropdownOptions}
                selectedId={platform}
                open={platformDdOpen}
                onToggleOpen={() => setPlatformDdOpen((v) => !v)}
                onSelect={(id) => {
                  onChangePlatform(id);
                  setPlatformDdOpen(false);
                }}
              />
            </div>
          ) : null}

          <div className="bh-pop-footer">
            {hasFilters ? (
              <Focusable
                className="bh-pop-reset-btn"
                noFocusRing
                role="button"
                onActivate={() => {
                  cinderAudio.play("confirm");
                  onResetFilters();
                }}
                onClick={() => {
                  cinderAudio.play("confirm");
                  onResetFilters();
                }}
              >
                Reset
              </Focusable>
            ) : null}
            <span className="bh-pop-hint">
              <PadGlyph type="east" padStyle={padStyle} tone="light" />
              <span>Close</span>
            </span>
          </div>
        </Focusable>
      </div>
    </div>
  );
};

/* =========================================================
   Options Side Drawer
   ========================================================= */
export interface OptionsDrawerProps {
  game: BladesGame;
  padStyle: ResolvedPadStyle;
  isRunning: boolean;
  isPinned: boolean;
  isDismissed: boolean;
  inFinish: boolean;
  inCustomShelf: boolean;
  customShelfLabel: string;
  driveLabel: string;
  mountedDriveCount: number;
  recentDismissed?: { game: BladesGame; ts: number } | null;
  onUndoRecentDismiss?: () => void;
  onPrimaryAction: () => void;
  onExitRunning: () => void;
  onOpenStore: () => void;
  onToggleDismiss: () => void;
  onTogglePin: () => void;
  onToggleFinish: () => void;
  onToggleCustomShelf: () => void;
  onToggleFavorite: () => void;
  onOpenController: () => void;
  onOpenProperties: () => void;
  onOpenArtwork: () => void;
  onOpenMoveDrive: () => void;
  onOpenSteamPage: () => void;
  onUninstallOrRemove: () => void;
  onClose: () => void;
}

export const OptionsDrawer: React.FC<OptionsDrawerProps> = ({
  game,
  padStyle,
  isRunning,
  isPinned,
  isDismissed,
  inFinish,
  inCustomShelf,
  customShelfLabel,
  driveLabel,
  mountedDriveCount,
  recentDismissed,
  onUndoRecentDismiss,
  onPrimaryAction,
  onExitRunning,
  onToggleDismiss,
  onTogglePin,
  onToggleFinish,
  onToggleCustomShelf,
  onToggleFavorite,
  onOpenController,
  onOpenProperties,
  onOpenArtwork,
  onOpenMoveDrive,
  onOpenSteamPage,
  onUninstallOrRemove,
  onClose,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    focusFirstInside(wrapRef.current, ".bh-opt-row.is-undo, .bh-opt-toggle-chip, .bh-opt-row");
  }, []);

  const rows: {
    key: string;
    icon: React.ReactNode;
    label: string;
    meta?: string;
    danger?: boolean;
    sep?: boolean;
    undo?: boolean;
    onSelect: () => void;
  }[] = [
    ...(recentDismissed && onUndoRecentDismiss
      ? [
          {
            key: "undo-dismiss",
            icon: <RestoreIcon size={15} />,
            label: `Undo Dismiss: ${recentDismissed.game.title}`,
            undo: true,
            onSelect: onUndoRecentDismiss,
          },
        ]
      : []),
    ...(isRunning
      ? [
          {
            key: "resume",
            icon: <PlayIcon size={14} />,
            label: "Resume Game",
            onSelect: onPrimaryAction,
          },
          {
            key: "exit",
            icon: <StopIcon size={14} />,
            label: "Exit Game",
            danger: true,
            onSelect: onExitRunning,
          },
        ]
      : game.needsUpdate
      ? [
          {
            key: "update",
            icon: <UpdateIcon size={15} />,
            label: "Update Game",
            onSelect: onPrimaryAction,
          },
        ]
      : []),
    {
      key: "dismiss",
      icon: isDismissed ? <RestoreIcon size={15} /> : <EyeOffIcon size={15} />,
      label: isDismissed ? "Restore to Lineup" : "Dismiss from Lineup",
      danger: !isDismissed,
      onSelect: onToggleDismiss,
    },
    {
      key: "artwork",
      icon: <ImageIcon size={15} />,
      label: "Change Artwork",
      meta: "SteamGridDB",
      onSelect: onOpenArtwork,
    },
    {
      key: "controller",
      icon: <SettingsIcon size={15} />,
      label: "Controller Layout",
      onSelect: onOpenController,
    },
    {
      key: "properties",
      icon: <SettingsIcon size={15} />,
      label: "Game Properties",
      onSelect: onOpenProperties,
    },
    ...(!game.isNonSteam && game.installed && mountedDriveCount > 1
      ? [
          {
            key: "move",
            icon: <DriveIcon size={15} />,
            label: "Move Install Drive",
            meta: driveLabel || undefined,
            onSelect: onOpenMoveDrive,
          },
        ]
      : []),
    {
      key: "steam",
      icon: <ExternalIcon size={15} />,
      label: "Open Steam Page",
      onSelect: onOpenSteamPage,
    },
    ...((!game.isNonSteam && game.installed) || game.isNonSteam
      ? [
          {
            key: "remove",
            icon: <TrashIcon size={15} />,
            label: game.isNonSteam ? "Remove Shortcut" : "Uninstall Game",
            meta: !game.isNonSteam ? game.storageSize : undefined,
            danger: true,
            sep: true,
            onSelect: onUninstallOrRemove,
          },
        ]
      : []),
  ];

  return (
    <div
      className="bh-overlay is-options"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={wrapRef}>
        <Focusable
          className="bh-options-card"
          flow-children="column"
          noFocusRing
          onCancel={onClose}
          {...FOCUS_TRAP_PROPS}
        >
          <div className="bh-opt-header">
            <div className="bh-sheet-game-head">
              <MiniThumb game={game} className="bh-sheet-mini-tile is-sm" />
              <div className="bh-sheet-head-copy">
                <h2 className="bh-sheet-title is-sm">{game.title}</h2>
                <p className="bh-sheet-subtitle">
                  {game.platform} · {game.installed ? game.storageSize : "Not installed"}
                </p>
              </div>
            </div>
            <Focusable
              className="bh-legend-btn"
              noFocusRing
              role="button"
              onActivate={onClose}
              onClick={onClose}
            >
              <PadGlyph type="east" padStyle={padStyle} tone="light" />
              <span>Back</span>
            </Focusable>
          </div>

          <Focusable className="bh-opt-toggles" flow-children="row" noFocusRing>
            <Focusable
              className={`bh-opt-toggle-chip${isPinned ? " is-active" : ""}`}
              noFocusRing
              role="button"
              onActivate={() => {
                cinderAudio.play("confirm");
                onTogglePin();
              }}
              onClick={() => {
                cinderAudio.play("confirm");
                onTogglePin();
              }}
            >
              <PinIcon size={13} filled={isPinned} />
              <span>Pin</span>
            </Focusable>
            <Focusable
              className={`bh-opt-toggle-chip${inFinish ? " is-active" : ""}`}
              noFocusRing
              role="button"
              onActivate={() => {
                cinderAudio.play("confirm");
                onToggleFinish();
              }}
              onClick={() => {
                cinderAudio.play("confirm");
                onToggleFinish();
              }}
            >
              <FlagIcon size={13} filled={inFinish} />
              <span>Finish</span>
            </Focusable>
            {customShelfLabel ? (
              <Focusable
                className={`bh-opt-toggle-chip${inCustomShelf ? " is-active" : ""}`}
                noFocusRing
                role="button"
                onActivate={() => {
                  cinderAudio.play("confirm");
                  onToggleCustomShelf();
                }}
                onClick={() => {
                  cinderAudio.play("confirm");
                  onToggleCustomShelf();
                }}
              >
                <HeartIcon size={13} filled={inCustomShelf} />
                <span>{customShelfLabel}</span>
              </Focusable>
            ) : null}
            <Focusable
              className={`bh-opt-toggle-chip${game.favorite ? " is-active" : ""}`}
              noFocusRing
              role="button"
              onActivate={() => {
                cinderAudio.play("confirm");
                onToggleFavorite();
              }}
              onClick={() => {
                cinderAudio.play("confirm");
                onToggleFavorite();
              }}
            >
              <HeartIcon size={13} filled={game.favorite} />
              <span>Fav</span>
            </Focusable>
          </Focusable>

          <Focusable className="bh-opt-rows" flow-children="column" noFocusRing>
            {rows.map((row) => (
              <Focusable
                key={row.key}
                className={`bh-opt-row${row.danger ? " is-danger" : ""}${row.sep ? " is-sep" : ""}${row.undo ? " is-undo" : ""}`}
                noFocusRing
                role="button"
                onActivate={() => {
                  cinderAudio.play("confirm");
                  row.onSelect();
                }}
                onClick={() => {
                  cinderAudio.play("confirm");
                  row.onSelect();
                }}
              >
                {row.icon}
                <span className="bh-opt-row-label">{row.label}</span>
                {row.meta ? <span className="bh-opt-row-meta">{row.meta}</span> : null}
              </Focusable>
            ))}
          </Focusable>
        </Focusable>
      </div>
    </div>
  );
};

/* =========================================================
   Console-Native Store Preview / Game Info Sheet
   ========================================================= */
export interface StoreSheetProps {
  game: BladesGame;
  padStyle: ResolvedPadStyle;
  isRunning: boolean;
  isDismissed: boolean;
  inFinish: boolean;
  onPrimaryAction: () => void;
  onToggleDismiss: () => void;
  onToggleFinish: () => void;
  onOpenArtwork: () => void;
  onOpenSteamStore: () => void;
  onOpenProtonDb: () => void;
  onTrailerAudioChange?: (active: boolean) => void;
  onClose: () => void;
}

export const StoreSheet: React.FC<StoreSheetProps> = ({
  game,
  padStyle,
  isRunning,
  isDismissed,
  inFinish,
  onPrimaryAction,
  onToggleDismiss,
  onToggleFinish,
  onOpenArtwork,
  onOpenSteamStore,
  onOpenProtonDb,
  onTrailerAudioChange,
  onClose,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [details, setDetails] = useState<StoreDetailsData | null>(null);
  const [loading, setLoading] = useState(!game.isNonSteam);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [playingTrailer, setPlayingTrailer] = useState(false);
  const [muted, setMuted] = useState(true);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [fsHudVisible, setFsHudVisible] = useState(true);
  const fsHudTimerRef = useRef<number | null>(null);
  const fsWrapRef = useRef<HTMLDivElement | null>(null);
  const didAutoPickShotRef = useRef(false);

  const wakeFsHud = () => {
    setFsHudVisible(true);
    if (fsHudTimerRef.current !== null) {
      window.clearTimeout(fsHudTimerRef.current);
    }
    fsHudTimerRef.current = window.setTimeout(() => {
      setFsHudVisible(false);
    }, 1800);
  };

  useEffect(() => {
    focusFirstInside(wrapRef.current, ".bh-cta");
    return () => {
      if (fsHudTimerRef.current !== null) window.clearTimeout(fsHudTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (fullscreenOpen) {
      wakeFsHud();
      focusFirstInside(fsWrapRef.current, ".bh-fs-stage");
    } else {
      if (fsHudTimerRef.current !== null) {
        window.clearTimeout(fsHudTimerRef.current);
        fsHudTimerRef.current = null;
      }
      focusFirstInside(wrapRef.current, ".bh-cta");
    }
  }, [fullscreenOpen]);

  useEffect(() => {
    let alive = true;
    didAutoPickShotRef.current = false;
    setActiveMediaIdx(0);
    setPlayingTrailer(false);
    setMuted(true);
    setFullscreenOpen(false);
    if (game.isNonSteam) {
      setDetails(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    getStoreDetails(game.appid).then((res) => {
      if (!alive) return;
      setDetails(res);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [game.appid, game.isNonSteam]);

  const baseArt = game.heroCandidates[0] || game.headerCandidates[0] || game.posterCandidates[0] || "";
  const trailers: StoreTrailer[] = !game.isNonSteam && details?.ok
    ? details.trailers?.length
      ? details.trailers.slice(0, 2)
      : details.trailer
      ? [details.trailer]
      : []
    : [];
  const shots = !game.isNonSteam && details?.ok && Array.isArray(details.screenshots)
    ? details.screenshots.slice(0, 6)
    : [];

  type MediaItem =
    | { kind: "trailer"; label: string; thumb: string; trailer: StoreTrailer }
    | { kind: "shot"; label: string; thumb: string; full: string };

  const mediaItems: MediaItem[] = [
    ...trailers.map((t, i) => ({
      kind: "trailer" as const,
      label: trailers.length > 1 ? `Trailer ${i + 1}` : "Trailer",
      thumb: t.thumbnail || baseArt,
      trailer: t,
    })),
    ...shots.map((s) => ({
      kind: "shot" as const,
      label: s.label,
      thumb: s.thumbnail || s.full,
      full: s.full || s.thumbnail,
    })),
  ];

  // Once store media arrives, default hero to first crisp screenshot so trailers play on demand
  useEffect(() => {
    if (didAutoPickShotRef.current || mediaItems.length === 0) return;
    didAutoPickShotRef.current = true;
    const firstShotIdx = mediaItems.findIndex((m) => m.kind === "shot");
    setActiveMediaIdx(firstShotIdx >= 0 ? firstShotIdx : 0);
  }, [mediaItems.length]);

  const activeItem = mediaItems[activeMediaIdx] || null;
  const firstTrailerIdx = mediaItems.findIndex((m) => m.kind === "trailer");
  const activeTrailer =
    playingTrailer && activeItem?.kind === "trailer"
      ? activeItem.trailer
      : playingTrailer && firstTrailerIdx >= 0
      ? (mediaItems[firstTrailerIdx] as Extract<MediaItem, { kind: "trailer" }>).trailer
      : null;

  useEffect(() => {
    onTrailerAudioChange?.(Boolean(activeTrailer && !muted));
    return () => {
      onTrailerAudioChange?.(false);
    };
  }, [activeTrailer, muted, onTrailerAudioChange]);

  const activeHeroUrl =
    activeItem?.kind === "shot"
      ? activeItem.full
      : activeItem?.kind === "trailer"
      ? activeItem.thumb || baseArt
      : baseArt;

  const logoSrc = game.logoCandidates[0] || "";
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => {
    setLogoFailed(false);
  }, [game.appid]);

  const subtitleParts: string[] = [];
  if (game.isNonSteam) {
    subtitleParts.push(game.platform, game.runtime);
    if (game.playtimeHours > 0) subtitleParts.push(`${game.playtimeHours.toFixed(1)} hrs played`);
  } else {
    if (details?.releaseYear) subtitleParts.push(details.releaseYear);
    if (details?.publishers?.[0]) subtitleParts.push(details.publishers[0]);
    if (typeof details?.reviewPct === "number") {
      subtitleParts.push(`${details.reviewPct}% Positive`);
    }
    if (game.installed && game.storageSize) subtitleParts.push(game.storageSize);
    if (!subtitleParts.length) {
      subtitleParts.push(game.installed ? game.storageSize : "Steam Library");
    }
  }

  const pitch = game.isNonSteam
    ? `${game.title} runs via ${game.runtime}. Launch it straight from Home or swap cover art with SteamGridDB.`
    : details?.shortDescription ||
      (loading
        ? "Loading Steam store details..."
        : game.installed
        ? `${game.title} is installed and ready to launch via ${game.runtime}.`
        : `${game.title} is in your Steam library. Select Install to download it.`);

  const specs: { label: string; value: string }[] = game.isNonSteam
    ? [
        { label: "Platform", value: game.platform },
        { label: "Runtime", value: game.runtime },
        { label: "Saves", value: game.cloudStatus },
        { label: game.exeHint ? "Launcher" : "Status", value: game.exeHint || "Ready" },
      ]
    : details?.ok
    ? [
        { label: "Genre", value: details.genres?.slice(0, 2).join(", ") || "Game" },
        { label: "Players", value: details.players || "Single-player" },
        { label: "Controller", value: details.controllerSupport || "Standard" },
        {
          label: "Reviews",
          value:
            typeof details.reviewPct === "number"
              ? `${details.reviewPct}% ${details.reviewLabel || "Positive"}`
              : details.reviewLabel || "No reviews yet",
        },
      ]
    : [
        { label: "Platform", value: game.platform },
        { label: "Runtime", value: game.runtime },
        { label: "Storage", value: game.installed ? game.storageSize : "Not installed" },
        { label: "Saves", value: game.cloudStatus },
      ];

  const primaryLabel = isRunning
    ? "Resume"
    : game.needsUpdate
    ? "Update"
    : game.installed
    ? "Play"
    : "Install";

  const scrollThumbIntoView = (el: HTMLElement | null) => {
    try {
      el?.scrollIntoView?.({ behavior: "smooth", block: "nearest", inline: "nearest" });
    } catch (err) {
      console.warn("[Cinder:Store] Thumb scroll skipped:", err);
    }
  };

  const stepMedia = (delta: -1 | 1, autoPlayTrailer: boolean) => {
    if (mediaItems.length <= 1) return;
    cinderAudio.play("tab");
    const nextIdx = (activeMediaIdx + delta + mediaItems.length) % mediaItems.length;
    setActiveMediaIdx(nextIdx);
    setPlayingTrailer(autoPlayTrailer && mediaItems[nextIdx].kind === "trailer");
    if (fullscreenOpen) wakeFsHud();
  };

  const openFullscreen = () => {
    cinderAudio.play("modalOpen");
    if (activeItem?.kind === "trailer") {
      setPlayingTrailer(true);
    }
    setFullscreenOpen(true);
  };

  const closeFullscreen = () => {
    cinderAudio.play("modalClose");
    setFullscreenOpen(false);
  };

  const canFullscreen = mediaItems.length > 0 || Boolean(baseArt);

  return (
    <div
      className="bh-overlay"
      onClick={(e) => {
        if (!fullscreenOpen && e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={wrapRef}>
        <Focusable
          className="bh-store-sheet"
          flow-children="column"
          noFocusRing
          onCancel={() => {
            if (fullscreenOpen) {
              closeFullscreen();
              return true;
            }
            if (playingTrailer) {
              setPlayingTrailer(false);
              return true;
            }
            onClose();
            return true;
          }}
          onButtonDown={(e: any) => {
            const btn = e?.detail?.button;
            if (fullscreenOpen) {
              if (btn === GamepadButton.CANCEL) {
                closeFullscreen();
              } else if (btn === GamepadButton.BUMPER_LEFT) {
                stepMedia(-1, true);
              } else if (btn === GamepadButton.BUMPER_RIGHT) {
                stepMedia(1, true);
              } else if (btn === GamepadButton.OPTIONS && activeTrailer) {
                setMuted((m) => !m);
                wakeFsHud();
              } else if (btn === GamepadButton.OK) {
                wakeFsHud();
              }
              return;
            }
            if (btn === GamepadButton.OPTIONS && canFullscreen) {
              openFullscreen();
            } else if (btn === GamepadButton.BUMPER_LEFT) {
              stepMedia(-1, false);
            } else if (btn === GamepadButton.BUMPER_RIGHT) {
              stepMedia(1, false);
            }
          }}
          {...FOCUS_TRAP_PROPS}
        >
          <div
            className={`bh-sc-hero${activeTrailer ? " is-playing-trailer" : ""}`}
            style={{ background: game.fallbackGradient }}
          >
            {activeHeroUrl && !activeTrailer && !fullscreenOpen ? (
              <img className="bh-sc-hero-img" src={activeHeroUrl} alt="" />
            ) : null}
            {activeTrailer && !fullscreenOpen ? (
              <StoreTrailerPlayer
                trailer={activeTrailer}
                poster={activeTrailer.thumbnail || baseArt}
                muted={muted}
                className="bh-sc-hero-video"
                onError={() => {
                  setPlayingTrailer(false);
                }}
              />
            ) : null}
            <div className="bh-sc-hero-scrim" />
            <div className="bh-sc-top-back">
              <Focusable
                className="bh-legend-btn"
                noFocusRing
                role="button"
                onActivate={() => {
                  if (playingTrailer) setPlayingTrailer(false);
                  else onClose();
                }}
                onClick={() => {
                  if (playingTrailer) setPlayingTrailer(false);
                  else onClose();
                }}
              >
                <PadGlyph type="east" padStyle={padStyle} tone="light" />
                <span>{playingTrailer ? "Stop Trailer" : "Back"}</span>
              </Focusable>
            </div>
            <div className="bh-sc-hero-content">
              {logoSrc && !logoFailed ? (
                <img
                  className="bh-sc-logo-img"
                  src={logoSrc}
                  alt={game.title}
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <h2 className="bh-sc-title-fallback">{game.title}</h2>
              )}
              <div className="bh-sc-meta-row">
                <div className="bh-sc-subtitle">{subtitleParts.join(" · ")}</div>
                {!game.isNonSteam && details?.protonTier ? (
                  <Focusable
                    className="bh-proton-stamp"
                    data-tier={details.protonTier}
                    noFocusRing
                    role="button"
                    aria-label={`Open ProtonDB ${details.protonTier} reports for ${game.title}`}
                    onActivate={onOpenProtonDb}
                    onClick={onOpenProtonDb}
                  >
                    <span className="bh-proton-stamp-left">ProtonDB</span>
                    <span className="bh-proton-stamp-right">
                      <span className="bh-proton-stamp-icon">
                        <ShieldCheckIcon size={12} />
                      </span>
                      <span>{`${details.protonTier.charAt(0).toUpperCase()}${details.protonTier.slice(1)}`}</span>
                    </span>
                  </Focusable>
                ) : null}
              </div>
              <Focusable className="bh-store-actions" flow-children="row" noFocusRing>
                <Focusable
                  className="bh-cta"
                  noFocusRing
                  role="button"
                  onActivate={onPrimaryAction}
                  onClick={onPrimaryAction}
                >
                  <PadGlyph type="south" padStyle={padStyle} tone="dark" />
                  <span>{primaryLabel}</span>
                </Focusable>
                {game.isNonSteam ? (
                  <Focusable
                    className="bh-glass-btn"
                    noFocusRing
                    role="button"
                    onActivate={onOpenArtwork}
                    onClick={onOpenArtwork}
                  >
                    <ImageIcon size={15} />
                    <span>Artwork</span>
                  </Focusable>
                ) : (
                  <Focusable
                    className="bh-glass-btn"
                    noFocusRing
                    role="button"
                    onActivate={onOpenSteamStore}
                    onClick={onOpenSteamStore}
                  >
                    <ExternalIcon size={14} />
                    <span>Steam Store</span>
                  </Focusable>
                )}
                {canFullscreen ? (
                  <Focusable
                    className="bh-glass-btn"
                    noFocusRing
                    role="button"
                    onActivate={openFullscreen}
                    onClick={openFullscreen}
                  >
                    <PadGlyph type="north" padStyle={padStyle} tone="light" />
                    <span>Fullscreen</span>
                  </Focusable>
                ) : null}
                {activeTrailer ? (
                  <Focusable
                    className="bh-glass-btn"
                    noFocusRing
                    role="button"
                    aria-label={muted ? "Unmute trailer" : "Mute trailer"}
                    onActivate={() => setMuted((m) => !m)}
                    onClick={() => setMuted((m) => !m)}
                  >
                    <VolumeIcon muted={muted} size={14} />
                    <span>{muted ? "Unmute" : "Mute"}</span>
                  </Focusable>
                ) : null}
                <Focusable
                  className={`bh-circle-icon-btn${isDismissed ? " is-active" : " is-danger"}`}
                  noFocusRing
                  role="button"
                  aria-label={isDismissed ? "Restore to lineup" : "Dismiss from lineup"}
                  onActivate={onToggleDismiss}
                  onClick={onToggleDismiss}
                >
                  {isDismissed ? <RestoreIcon size={15} /> : <EyeOffIcon size={15} />}
                </Focusable>
                <Focusable
                  className={`bh-circle-icon-btn${inFinish ? " is-active" : ""}`}
                  noFocusRing
                  role="button"
                  aria-label={inFinish ? "Remove from Finish" : "Add to Finish"}
                  onActivate={onToggleFinish}
                  onClick={onToggleFinish}
                >
                  <FlagIcon size={15} filled={inFinish} />
                </Focusable>
              </Focusable>
            </div>
          </div>

          <div className="bh-sc-body">
            {mediaItems.length > 0 ? (
              <div className="bh-store-thumbs-wrap">
                <Focusable className="bh-store-thumbs" flow-children="row" noFocusRing>
                  {mediaItems.map((item, idx) => {
                    const isActive = activeMediaIdx === idx && (item.kind !== "trailer" || playingTrailer);
                    const isFocusedMedia = activeMediaIdx === idx;
                    return (
                      <Focusable
                        key={`${item.kind}-${item.label}-${idx}`}
                        className={`bh-thumb-card${isActive || isFocusedMedia ? " is-active" : ""}`}
                        noFocusRing
                        role="button"
                        aria-label={item.kind === "trailer" ? item.trailer.name : item.label}
                        onGamepadFocus={(ev: any) => {
                          if (fullscreenOpen) return;
                          setActiveMediaIdx(idx);
                          if (item.kind === "shot") setPlayingTrailer(false);
                          scrollThumbIntoView(ev?.currentTarget as HTMLElement | null);
                        }}
                        onFocus={(ev: any) => {
                          if (fullscreenOpen) return;
                          setActiveMediaIdx(idx);
                          if (item.kind === "shot") setPlayingTrailer(false);
                          scrollThumbIntoView(ev?.currentTarget as HTMLElement | null);
                        }}
                        onActivate={() => {
                          setActiveMediaIdx(idx);
                          if (item.kind === "trailer") {
                            setPlayingTrailer((cur) => (activeMediaIdx === idx ? !cur : true));
                          } else {
                            setPlayingTrailer(false);
                          }
                        }}
                        onClick={() => {
                          setActiveMediaIdx(idx);
                          if (item.kind === "trailer") {
                            setPlayingTrailer((cur) => (activeMediaIdx === idx ? !cur : true));
                          } else {
                            setPlayingTrailer(false);
                          }
                        }}
                      >
                        <div className="bh-card-clip" style={{ background: game.fallbackGradient }}>
                          {item.thumb ? <img src={item.thumb} alt="" loading="lazy" /> : null}
                          <div className="bh-thumb-scrim" />
                        </div>
                        {item.kind === "trailer" ? (
                          <span className="bh-thumb-play">
                            {playingTrailer && activeMediaIdx === idx ? (
                              <StopIcon size={11} />
                            ) : (
                              <PlayIcon size={11} />
                            )}
                          </span>
                        ) : null}
                        <span className="bh-thumb-label">
                          {item.kind === "trailer" && playingTrailer && activeMediaIdx === idx
                            ? "Playing"
                            : item.label}
                        </span>
                      </Focusable>
                    );
                  })}
                </Focusable>
              </div>
            ) : null}

            <div className={`bh-sc-info-grid${mediaItems.length === 0 ? " is-no-strip" : ""}`}>
              <div className="bh-sc-left-col">
                <p className="bh-sc-pitch">{pitch}</p>
              </div>

              <div className="bh-sc-specs">
                {specs.map((spec) => (
                  <div key={spec.label} className="bh-sc-spec-item">
                    <span className="bh-sc-spec-label">{spec.label}</span>
                    <span className="bh-sc-spec-value">{spec.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Focusable>
      </div>

      {fullscreenOpen ? (
        <div
          ref={fsWrapRef}
          className="bh-fs-overlay"
          onMouseMove={wakeFsHud}
          onClick={wakeFsHud}
        >
          <Focusable
            className="bh-fs-stage"
            role="button"
            tabIndex={0}
            noFocusRing
            onActivate={() => wakeFsHud()}
            onCancel={() => {
              closeFullscreen();
              return true;
            }}
            onButtonDown={(e: any) => {
              const btn = e?.detail?.button;
              if (btn === GamepadButton.CANCEL) {
                e?.stopPropagation?.();
                closeFullscreen();
              } else if (btn === GamepadButton.BUMPER_LEFT) {
                e?.stopPropagation?.();
                stepMedia(-1, true);
              } else if (btn === GamepadButton.BUMPER_RIGHT) {
                e?.stopPropagation?.();
                stepMedia(1, true);
              } else if (btn === GamepadButton.OPTIONS && activeTrailer) {
                e?.stopPropagation?.();
                setMuted((m) => !m);
                wakeFsHud();
              } else if (btn === GamepadButton.OK) {
                e?.stopPropagation?.();
                wakeFsHud();
              }
            }}
            onGamepadDirection={(e: any) => {
              const btn = e?.detail?.button;
              if (btn === GamepadButton.DIR_LEFT) {
                stepMedia(-1, true);
                return true;
              }
              if (btn === GamepadButton.DIR_RIGHT) {
                stepMedia(1, true);
                return true;
              }
              wakeFsHud();
              return true;
            }}
            {...({ onMoveUp: () => true, onMoveDown: () => true } as any)}
          >
            {activeTrailer ? (
              <StoreTrailerPlayer
                trailer={activeTrailer}
                poster={activeTrailer.thumbnail || baseArt}
                muted={muted}
                className="bh-fs-video"
                onError={() => {
                  setPlayingTrailer(false);
                }}
              />
            ) : (
              <img className="bh-fs-img" src={activeHeroUrl} alt={game.title} />
            )}

            <div className={`bh-fs-hud${fsHudVisible ? "" : " is-faded"}`}>
              {mediaItems.length > 1 ? (
                <>
                  <button
                    type="button"
                    className="bh-fs-arrow is-left"
                    aria-label="Previous media"
                    onClick={(e) => {
                      e.stopPropagation();
                      stepMedia(-1, true);
                    }}
                  >
                    <ChevronIcon dir="left" size={20} />
                    <PadGlyph type="lb" padStyle={padStyle} tone="light" />
                  </button>
                  <button
                    type="button"
                    className="bh-fs-arrow is-right"
                    aria-label="Next media"
                    onClick={(e) => {
                      e.stopPropagation();
                      stepMedia(1, true);
                    }}
                  >
                    <PadGlyph type="rb" padStyle={padStyle} tone="light" />
                    <ChevronIcon dir="right" size={20} />
                  </button>
                </>
              ) : null}

              <div
                className="bh-fs-bottom"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="bh-fs-caption">
                  {mediaItems.length > 0
                    ? `${activeMediaIdx + 1} / ${mediaItems.length} · ${
                        activeItem?.kind === "trailer" ? activeItem.trailer.name : activeItem?.label
                      }`
                    : game.title}
                </span>
                {activeTrailer ? (
                  <button
                    type="button"
                    className="bh-legend-btn"
                    onClick={() => {
                      setMuted((m) => !m);
                      wakeFsHud();
                    }}
                  >
                    <PadGlyph type="north" padStyle={padStyle} tone="light" />
                    <span>{muted ? "Unmute" : "Mute"}</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  className="bh-legend-btn"
                  onClick={closeFullscreen}
                >
                  <PadGlyph type="east" padStyle={padStyle} tone="light" />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </Focusable>
        </div>
      ) : null}
    </div>
  );
};

/* =========================================================
   Single-Sheet Shortcut Remove Confirmation Modal
   ========================================================= */
export interface ConfirmRemoveModalProps {
  game: BladesGame;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmRemoveModal: React.FC<ConfirmRemoveModalProps> = ({
  game,
  onCancel,
  onConfirm,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    focusFirstInside(wrapRef.current, ".bh-glass-btn");
  }, []);

  return (
    <div
      className="bh-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div ref={wrapRef}>
        <Focusable
          className="bh-confirm-sheet"
          flow-children="column"
          noFocusRing
          onCancel={onCancel}
          {...FOCUS_TRAP_PROPS}
        >
          <h2>Remove Shortcut?</h2>
          <p>
            Remove {game.title} from your Steam library? Your emulator and game files on disk will not be touched.
          </p>
          <Focusable className="bh-confirm-foot" flow-children="row" noFocusRing>
            <Focusable
              className="bh-glass-btn"
              noFocusRing
              role="button"
              onActivate={onCancel}
              onClick={onCancel}
            >
              Cancel
            </Focusable>
            <Focusable
              className="bh-cta"
              noFocusRing
              role="button"
              onActivate={onConfirm}
              onClick={onConfirm}
            >
              Remove Shortcut
            </Focusable>
          </Focusable>
        </Focusable>
      </div>
    </div>
  );
};

export function pickVideoBg(videoBackgrounds: VideoBgOption[], customPath: string): VideoBgOption | null {
  if (customPath) {
    const match = videoBackgrounds.find((b) => b.videoPath === customPath);
    if (match) return match;
  }
  return videoBackgrounds[0] || null;
}
