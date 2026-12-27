import { Focusable, GamepadButton } from "@decky/ui";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ConfirmRemoveModal,
  CustomizePopover,
  FilterPopover,
  OptionsDrawer,
  SearchPopover,
  StoreSheet,
  pickVideoBg,
} from "./BladesPopovers";
import { BLADES_HOME_CSS } from "./bladesStyles";
import type {
  BladeMode,
  BladesGame,
  BladesSectionId,
  DownloadHudState,
  FocusStyle,
  HomeTileAspect,
  HomeWideSize,
  LavaSpeed,
  LibDensity,
  LibPlatformV8,
  LibScopeV8,
  LibSortV8,
  PadStyleSetting,
  ResolvedPadStyle,
  RunningAppState,
  StoreDetailsData,
  TileAspect,
  ToastItem,
} from "./bladesTypes";
import { LavaBackdrop } from "./LavaBackdrop";
import { cinderAudio } from "./soundEngine";
import {
  BoltIcon,
  ClockIcon,
  ControllerStatusIcon,
  DownloadIcon,
  EyeOffIcon,
  FilterIcon,
  FlagIcon,
  PadGlyph,
  PinIcon,
  SearchIcon,
  SlidersIcon,
  UpdateIcon,
} from "./PadGlyph";
import {
  getStore,
  getStoreDetails,
  loadLocalArtForApps,
  refreshAmbienceTracks,
  refreshLocalArtForApps,
  refreshSystemTelemetry,
  refreshVideoBackgrounds,
  triggerSwitchToDesktop,
  updateSettings,
  usePluginStore,
} from "./state";
import {
  cancelActiveLaunch,
  consumeEditedArtAppIds,
  formatEtaDuration,
  formatRelativeEventTime,
  formatTransferRate,
  getActiveLaunchState,
  getCinderSenseBridge,
  getCurrentSteamRoute,
  getHomeNavTree,
  getRunningAppInfo,
  getSharedSteamWindow,
  installSteamApp,
  isSteamOverlayOrMenuOpen,
  launchSteamGameId,
  openAppProperties,
  openControllerConfig,
  openProtonDbPage,
  openSteamAppPage,
  openSteamDownloadsPage,
  openSteamGridDB,
  openSteamQuickAccessMenu,
  openSteamSettingsRoute,
  openSteamStorePage,
  openUninstallDialog,
  openMoveInstallDialog,
  prioritizeQueuedDownload,
  queueAppUpdate,
  readCustomArtMtimes,
  readDownloadHudState,
  readFullBladesCatalog,
  readInstallDriveInfo,
  removeNonSteamShortcut,
  resolveControllerHud,
  resolveNetworkHud,
  resumeRunningApp,
  setAppFavorite,
  skipActiveLaunchShaders,
  terminateRunningApp,
  toggleActiveDownloadPause,
  toLocalMediaUrl,
  triggerSystemPower,
  type ActiveLaunchState,
  type CinderSenseBridgeState,
} from "./steamData";

const SECTIONS: { id: BladesSectionId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "family", label: "New" },
  { id: "library", label: "Library" },
];

const FOURTEEN_DAYS_SEC = 14 * 86400;

const INTERACTIVE_LEAF_SELECTOR =
  ".bh-sq-tile, .bh-poster-tile, .bh-wide-tile, .bh-sel-card, .bh-cta, .bh-glass-btn, .bh-circle-icon-btn, .bh-proton-stamp, .bh-top-chip, .bh-top-icon-btn, .bh-download-pill, .bh-dl-peek-q-btn, .bh-edge-btn, .bh-legend-btn, .bh-pop-tab, .bh-pop-opt, .bh-pop-bg-btn, .bh-pop-list-row, .bh-pop-reset-btn, .bh-set-row, .bh-dd-item, .bh-vol-row, .bh-opt-toggle-chip, .bh-opt-row, .bh-pinned-empty-btn, .bh-fs-arrow, .bh-fs-stage, .bh-action-row, .bh-mini-btn, .bh-thumb-card, .bh-toast-action, input";

interface ChaseScrollState {
  rafId: number;
  target: number;
  lastTs: number;
  lastTriggerTs: number;
  rapidCount: number;
  lastFadeTs: number;
}

function getLayoutOffset(el: HTMLElement, ancestor: HTMLElement, axis: "x" | "y"): number {
  let total = 0;
  let cur: HTMLElement | null = el;
  while (cur && cur !== ancestor) {
    total += axis === "x" ? cur.offsetLeft : cur.offsetTop;
    const parent = cur.offsetParent as HTMLElement | null;
    if (!parent || !ancestor.contains(parent)) {
      if (parent === ancestor) break;
      const aRect = ancestor.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      return axis === "x"
        ? eRect.left - aRect.left + ancestor.scrollLeft
        : eRect.top - aRect.top + ancestor.scrollTop;
    }
    cur = parent;
  }
  return total;
}

function formatArrivalMeta(game: BladesGame): string {
  if (game.isFamilyShared) {
    const owner = game.ownerName || "Family";
    const time = game.purchasedTs > 0 ? formatRelativeEventTime(game.purchasedTs) : "";
    return time ? `Family · ${owner} · ${time}` : `Family · ${owner}`;
  }
  if (game.isNonSteam) {
    const time = game.addedTs > 0 ? formatRelativeEventTime(game.addedTs) : "";
    return time ? `Added · ${game.platform} · ${time}` : `Added · ${game.platform}`;
  }
  const time = game.purchasedTs > 0 ? formatRelativeEventTime(game.purchasedTs) : "";
  return time ? `New · ${time}` : "New";
}

function formatHeroMeta(game: BladesGame, isRunning: boolean): string {
  const parts: string[] = [];
  if (isRunning) parts.push("Running");
  parts.push(game.platform);
  if (game.needsUpdate) parts.push("Update available");
  else if (!game.installed) parts.push("Not installed");
  else if (game.playtimeHours > 0) parts.push(`${game.playtimeHours} hrs`);
  else parts.push("Ready");
  if (game.installed && game.lastPlayedTs > 0) parts.push(game.lastPlayedLabel);
  return parts.join(" · ");
}

function resolvePadStyleFromSetting(
  setting: PadStyleSetting,
  detectedKind: "xbox" | "playstation" | "switch"
): ResolvedPadStyle {
  if (setting === "xbox" || setting === "ps" || setting === "nintendo" || setting === "dots") {
    return setting;
  }
  if (detectedKind === "playstation") return "ps";
  if (detectedKind === "switch") return "nintendo";
  return "xbox";
}

const HeroArtBuffer: React.FC<{
  game: BladesGame | null;
  overrideSrc?: string;
  className?: string;
  showMonogram?: boolean;
}> = ({ game, overrideSrc, className, showMonogram = false }) => {
  const fallbackSrc = game
    ? game.heroCandidates[0] || game.headerCandidates[0] || game.posterCandidates[0] || ""
    : "";
  const [overrideFailed, setOverrideFailed] = useState(false);
  useEffect(() => {
    setOverrideFailed(false);
  }, [overrideSrc, game?.appid]);
  const src = overrideSrc && !overrideFailed ? overrideSrc : fallbackSrc;
  const [buf, setBuf] = useState<0 | 1>(0);
  const [urls, setUrls] = useState<[string, string]>([src, ""]);
  const [failed, setFailed] = useState<[boolean, boolean]>([false, false]);
  const lastSrcRef = useRef(src);
  const swapTimerRef = useRef<number | null>(null);
  const bufRef = useRef<0 | 1>(0);
  bufRef.current = buf;

  useEffect(() => {
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (src === lastSrcRef.current) return;
    if (!urls[0] && !urls[1]) {
      lastSrcRef.current = src;
      setUrls([src, ""]);
      setFailed([false, false]);
      setBuf(0);
      return;
    }
    swapTimerRef.current = window.setTimeout(() => {
      swapTimerRef.current = null;
      lastSrcRef.current = src;
      const next: 0 | 1 = bufRef.current === 0 ? 1 : 0;
      setUrls((prev) => {
        const copy: [string, string] = [prev[0], prev[1]];
        copy[next] = src;
        return copy;
      });
      setFailed((prev) => {
        const copy: [boolean, boolean] = [prev[0], prev[1]];
        copy[next] = false;
        return copy;
      });
      setBuf(next);
    }, 70);
    return () => {
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
        swapTimerRef.current = null;
      }
    };
  }, [src]);

  const activeMissing = !urls[buf] || failed[buf];

  return (
    <div
      className={className}
      style={{ background: game?.fallbackGradient || "linear-gradient(135deg, #101828 0%, #0a0f18 100%)" }}
    >
      {urls[0] && !failed[0] ? (
        <img
          src={urls[0]}
          alt=""
          decoding="async"
          className={`bh-hero-art-layer${buf === 0 ? " is-visible" : ""}`}
          onError={() => {
            if (overrideSrc && urls[0] === overrideSrc) setOverrideFailed(true);
            setFailed((prev) => [true, prev[1]]);
          }}
        />
      ) : null}
      {urls[1] && !failed[1] ? (
        <img
          src={urls[1]}
          alt=""
          decoding="async"
          className={`bh-hero-art-layer${buf === 1 ? " is-visible" : ""}`}
          onError={() => {
            if (overrideSrc && urls[1] === overrideSrc) setOverrideFailed(true);
            setFailed((prev) => [prev[0], true]);
          }}
        />
      ) : null}
      {showMonogram && activeMissing && game ? (
        <div className="bh-fam-art-monogram">
          <strong>{game.monogram || game.platform}</strong>
          <span>{game.runtime || game.platform}</span>
        </div>
      ) : null}
    </div>
  );
};

const HeroLogoOrTitle: React.FC<{ game: BladesGame }> = ({ game }) => {
  const key = game.logoCandidates.join("|");
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    setIdx(0);
  }, [key]);

  if (!game.logoCandidates.length || idx >= game.logoCandidates.length) {
    return <h2 className="bh-hero-title-fallback">{game.title}</h2>;
  }
  return (
    <img
      src={game.logoCandidates[idx]}
      alt={game.title}
      className="bh-hero-logo-img"
      decoding="async"
      onError={() => setIdx((n) => n + 1)}
    />
  );
};

const GameTile: React.FC<{
  game: BladesGame;
  index: number;
  mode: HomeTileAspect;
  focused: boolean;
  isRunning?: boolean;
  isPinned?: boolean;
  isDismissed?: boolean;
  inFinish?: boolean;
  isQueued?: boolean;
  downloadProgress?: { pct: number; isAllocating: boolean; paused: boolean } | null;
  preferredOnMount?: boolean;
  onFocusTile: (game: BladesGame, index: number, el: HTMLElement | null) => void;
  onActivateTile: (game: BladesGame) => void;
  onMoveUp?: () => boolean;
  onMoveDown?: () => boolean;
}> = React.memo(
  ({
    game,
    index,
    mode,
    focused,
    isRunning,
    isPinned,
    isDismissed,
    inFinish,
    isQueued,
    downloadProgress,
    preferredOnMount,
    onFocusTile,
    onActivateTile,
    onMoveUp,
    onMoveDown,
  }) => {
    const isTall = mode === "tall";
    const isWide = mode === "wide";
    const bgCandidates = isTall
      ? [...game.posterCandidates, ...game.heroCandidates, ...game.headerCandidates]
      : isWide
      ? [...game.headerCandidates, ...game.heroCandidates]
      : [...game.heroCandidates, ...game.headerCandidates, ...game.posterCandidates];
    const logoCandidates = game.logoCandidates;
    const bgKey = bgCandidates.join("|");
    const logoKey = logoCandidates.join("|");
    const [bgIdx, setBgIdx] = useState(0);
    const [logoIdx, setLogoIdx] = useState(0);

    useEffect(() => {
      setBgIdx(0);
    }, [bgKey]);
    useEffect(() => {
      setLogoIdx(0);
    }, [logoKey]);

    const hasBgArt = bgCandidates.length > 0 && bgIdx < bgCandidates.length;
    const hasLogo = logoCandidates.length > 0 && logoIdx < logoCandidates.length;
    const showCenterOverlay = isTall
      ? !hasBgArt || game.posterCandidates.length === 0
      : isWide
      ? !hasBgArt || !game.hasWideCover
      : true;

    return (
      <Focusable
        className={`${isTall ? "bh-poster-tile" : isWide ? "bh-wide-tile" : "bh-sq-tile"}${focused ? " is-focused" : ""}`}
        noFocusRing
        preferredFocus={preferredOnMount}
        data-appid={game.appid}
        role="button"
        aria-label={game.title}
        style={{ ["--game-accent" as string]: game.accent }}
        onGamepadFocus={(ev: any) => onFocusTile(game, index, (ev?.currentTarget || ev?.target) as HTMLElement | null)}
        onFocus={(ev: any) => onFocusTile(game, index, (ev?.currentTarget || ev?.target) as HTMLElement | null)}
        onActivate={() => onActivateTile(game)}
        onClick={() => onActivateTile(game)}
        onGamepadDirection={
          onMoveUp || onMoveDown
            ? (ev: any) => {
                if (ev.detail.button === GamepadButton.DIR_UP && onMoveUp) return onMoveUp();
                if (ev.detail.button === GamepadButton.DIR_DOWN && onMoveDown) return onMoveDown();
                return false;
              }
            : undefined
        }
      >
        <div className="bh-tile-media">
          <div className="bh-sq-bg-grad" style={{ background: game.fallbackGradient }} />
          {hasBgArt ? (
            <img
              className="bh-sq-bg"
              src={bgCandidates[bgIdx]}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setBgIdx((n) => n + 1)}
            />
          ) : null}
          <div className="bh-sq-scrim" />
          {isDismissed ? (
            <span className="bh-sq-status-icon is-dismissed" aria-label="Dismissed">
              <EyeOffIcon size={11} />
            </span>
          ) : game.needsUpdate ? (
            <span className="bh-sq-status-icon is-update" aria-label="Update available">
              <UpdateIcon size={11} />
            </span>
          ) : inFinish ? (
            <span className="bh-tile-finish-corner" aria-label="Finish">
              <FlagIcon size={10} filled />
            </span>
          ) : null}
          {isPinned ? (
            <span className="bh-tile-pin-corner" aria-label="Pinned">
              <PinIcon size={10} filled />
            </span>
          ) : null}
          {!game.installed && !downloadProgress && !isQueued ? (
            <span className="bh-sq-install-tag">
              <DownloadIcon size={11} />
            </span>
          ) : null}
          {isQueued && !downloadProgress && !isRunning ? (
            <span className="bh-sq-queued-tag" aria-label="Queued for download">
              <ClockIcon size={11} />
            </span>
          ) : null}
          {showCenterOverlay ? (
            <div className={`bh-sq-center${!hasBgArt ? " is-no-art" : ""}`}>
              {!hasBgArt && game.monogram ? (
                <span className="bh-sq-monogram">{game.monogram}</span>
              ) : null}
              {hasLogo ? (
                <img
                  className="bh-sq-logo"
                  src={logoCandidates[logoIdx]}
                  alt=""
                  decoding="async"
                  loading="lazy"
                  onError={() => setLogoIdx((n) => n + 1)}
                />
              ) : (
                <span className="bh-sq-wordmark">{game.title}</span>
              )}
            </div>
          ) : null}
          {downloadProgress ? (
            <div
              className={`bh-tile-dl-bar${downloadProgress.isAllocating ? " is-indeterminate" : ""}${downloadProgress.paused ? " is-paused" : ""}`}
              aria-label={
                downloadProgress.isAllocating
                  ? "Allocating disk space"
                  : downloadProgress.paused
                  ? "Download paused"
                  : `Downloading ${downloadProgress.pct}%`
              }
            >
              <div
                className="bh-tile-dl-fill"
                style={
                  downloadProgress.isAllocating
                    ? undefined
                    : { width: `${Math.max(3, downloadProgress.pct)}%` }
                }
              />
            </div>
          ) : isRunning ? (
            <div className="bh-tile-running-bar" aria-label="Running" />
          ) : null}
        </div>
      </Focusable>
    );
  }
);

export const BladesHome: React.FC = () => {
  const {
    loaded,
    hasBacklight,
    settings,
    mediaPort,
    mediaToken,
    shortcutsMeta,
    localArtMap,
    telemetry,
    ambienceTracks,
    videoBackgrounds,
  } = usePluginStore();

  const rootHostRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const homeRowRef = useRef<HTMLDivElement | null>(null);
  const homeRowScrollRef = useRef<HTMLDivElement | null>(null);
  const newScrollRef = useRef<HTMLDivElement | null>(null);
  const libScrollRef = useRef<HTMLDivElement | null>(null);
  const homeChaseRef = useRef<ChaseScrollState>({ rafId: 0, target: 0, lastTs: 0, lastTriggerTs: 0, rapidCount: 0, lastFadeTs: 0 });
  const newChaseRef = useRef<ChaseScrollState>({ rafId: 0, target: 0, lastTs: 0, lastTriggerTs: 0, rapidCount: 0, lastFadeTs: 0 });
  const libChaseRef = useRef<ChaseScrollState>({ rafId: 0, target: 0, lastTs: 0, lastTriggerTs: 0, rapidCount: 0, lastFadeTs: 0 });
  const focusRecoveryTimersRef = useRef<number[]>([]);
  const externalModalWatchRef = useRef<number | null>(null);
  const wasSteamOverlayOpenRef = useRef<boolean>(false);
  const restoreActiveFocusRef = useRef<() => void>(() => {});
  const scheduleFocusRecoveryRef = useRef<(forceReclaim?: boolean) => void>(() => {});
  const seenSaveTimerRef = useRef<number | null>(null);
  const didInitialFocusRef = useRef(false);
  const didBaselineRef = useRef(false);
  const customArtMtimeRef = useRef<Record<number, number> | null>(null);

  const [catalogVersion, setCatalogVersion] = useState(0);
  const [ctrlVersion, setCtrlVersion] = useState(0);
  const [sectionIdx, setSectionIdx] = useState(0);
  const [homeLayer, setHomeLayer] = useState<"recent" | "pinned">("recent");
  const [focusedHomeId, setFocusedHomeId] = useState<number>(0);
  const [focusedPinnedId, setFocusedPinnedId] = useState<number>(0);
  const [focusedNewId, setFocusedNewId] = useState<number>(0);
  const [focusedLibId, setFocusedLibId] = useState<number>(0);
  const [lastDismissed, setLastDismissed] = useState<{ game: BladesGame; wasPinned: boolean; ts: number } | null>(null);
  const [libraryLimit, setLibraryLimit] = useState(84);

  const [libSearch, setLibSearch] = useState("");
  const libSort: LibSortV8 = settings.bladesLibSort || "recent";
  const libScope: LibScopeV8 = settings.bladesLibScope || "installed";
  const [libPlatform, setLibPlatform] = useState<LibPlatformV8>("all");
  const setLibSort = useCallback((next: LibSortV8) => {
    updateSettings({ bladesLibSort: next });
  }, []);
  const setLibScope = useCallback((next: LibScopeV8) => {
    updateSettings({ bladesLibScope: next });
  }, []);

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [optionsGameId, setOptionsGameId] = useState<number | null>(null);
  const [storeGameId, setStoreGameId] = useState<number | null>(null);
  const [trailerAudioActive, setTrailerAudioActive] = useState(false);
  const [confirmRemoveGame, setConfirmRemoveGame] = useState<BladesGame | null>(null);

  const [localSeenIds, setLocalSeenIds] = useState<Set<number>>(new Set());
  const [newSpotlightDetails, setNewSpotlightDetails] = useState<StoreDetailsData | null>(null);
  const [runningApp, setRunningApp] = useState<RunningAppState | null>(null);
  const [activeLaunch, setActiveLaunch] = useState<ActiveLaunchState | null>(() =>
    getActiveLaunchState()
  );
  const activeLaunchRef = useRef<ActiveLaunchState | null>(null);
  activeLaunchRef.current = activeLaunch;

  useEffect(() => {
    const onLaunchState = (e: Event) => {
      setActiveLaunch(((e as CustomEvent)?.detail as ActiveLaunchState | null) || null);
    };
    window.addEventListener("cinder:launch-state", onLaunchState);
    return () => window.removeEventListener("cinder:launch-state", onLaunchState);
  }, []);
  const [downloadHud, setDownloadHud] = useState<DownloadHudState>({
    active: false,
    appid: 0,
    title: "",
    pct: 0,
    paused: false,
    state: "",
    stateLabel: "",
    isAllocating: false,
    netBps: 0,
    diskBps: 0,
    etaSec: -1,
    queuedCount: 0,
    queuedItems: [],
  });
  const [downloadPeekOpen, setDownloadPeekOpen] = useState(false);
  const [downloadPeekFocusedRow, setDownloadPeekFocusedRow] = useState<number | null>(null);
  const downloadWrapRef = useRef<HTMLDivElement | null>(null);
  const closeDownloadPeek = useCallback(() => {
    setDownloadPeekOpen(false);
    setDownloadPeekFocusedRow(null);
  }, []);
  const [appDriveMap, setAppDriveMap] = useState<Record<number, string>>({});
  const [mountedDriveCount, setMountedDriveCount] = useState(1);
  const [clockText, setClockText] = useState("");
  const [docHidden, setDocHidden] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastSeqRef = useRef(1);

  const ownerDoc = rootHostRef.current?.ownerDocument || document;
  const activeSection = SECTIONS[sectionIdx] || SECTIONS[0];

  const focusStyle: FocusStyle = "blend";
  const bladeMode: BladeMode = "glide";
  const lavaSpeed: LavaSpeed = "flow";
  const homeTileMode: HomeTileAspect = settings.bladesHomeTileMode || "square";
  const homeWideSize: HomeWideSize = settings.bladesHomeWideSize || "balanced";
  const libTileMode: TileAspect = settings.bladesLibTileMode || "tall";
  const libSize: LibDensity = settings.bladesLibSize || "balanced";
  const bgId: string =
    settings.bladesBgId === "auto-section-lava" || settings.bladesBgId === "pure-black"
      ? settings.bladesBgId
      : "adaptive-lava";
  const soundPack = settings.bladesSoundPack || "ember";
  const sfxVolume = typeof settings.bladesSfxVolume === "number" ? settings.bladesSfxVolume : 0.55;
  const ambienceId = settings.bladesAmbienceId || "weightless_drift";
  const ambienceVolume =
    typeof settings.bladesAmbienceVolume === "number" ? settings.bladesAmbienceVolume : 0.1;
  const themeSideMenus = settings.bladesThemeSideMenus !== false;
  const lowBatteryToast = settings.bladesLowBatteryToast !== false;
  const hideSteamFooter = settings.hideSteamFooter !== false;
  const displayScale = settings.bladesDisplayScale || "auto";
  const customShelfLabel = "";

  const detectHandheldViewport = (win?: Window | null): boolean => {
    const w = win?.innerWidth || (typeof window !== "undefined" ? window.innerWidth : 1920);
    const h = win?.innerHeight || (typeof window !== "undefined" ? window.innerHeight : 1080);
    const dpr = win?.devicePixelRatio || (typeof window !== "undefined" ? window.devicePixelRatio : 1);
    const aspect = h > 0 ? w / h : 16 / 9;
    return w <= 1360 && aspect <= 1.66 && dpr <= 1.25;
  };
  const [autoHandheld, setAutoHandheld] = useState<boolean>(() =>
    typeof window !== "undefined" ? detectHandheldViewport(window) : false
  );

  useEffect(() => {
    const win = ownerDoc?.defaultView || window;
    const syncVp = () => setAutoHandheld(detectHandheldViewport(win));
    syncVp();
    win.addEventListener("resize", syncVp);
    return () => win.removeEventListener("resize", syncVp);
  }, [ownerDoc]);

  const isHandheld = displayScale === "handheld" ? true : displayScale === "tv" ? false : autoHandheld;

  // Resilient Steam footer fallback in case a future SteamOS client changes its legend CSS hash
  useEffect(() => {
    if (!hideSteamFooter) return;
    const doc = ownerDoc || document;
    const hiddenNodes = new Set<HTMLElement>();
    const scan = () => {
      const host = rootHostRef.current;
      const vh = doc.defaultView?.innerHeight || window.innerHeight || 800;
      const nodes = doc.querySelectorAll<HTMLElement>("div[style*='bottom'], footer");
      nodes.forEach((el) => {
        if (host && (host.contains(el) || el.contains(host))) return;
        if (hiddenNodes.has(el)) return;
        const st = doc.defaultView?.getComputedStyle(el);
        if (!st || st.display === "none") return;
        if (st.position !== "fixed" && st.position !== "absolute") return;
        const z = parseInt(st.zIndex || "0", 10);
        if (Number.isNaN(z) || z < 5000) return;
        const rect = el.getBoundingClientRect();
        if (rect.height > 0 && rect.height <= 56 && vh - rect.bottom <= 4 && rect.width >= (doc.defaultView?.innerWidth || 0) * 0.6) {
          el.dataset.cinderPrevDisplay = el.style.display || "";
          el.style.display = "none";
          hiddenNodes.add(el);
        }
      });
    };
    scan();
    const tid = window.setInterval(scan, 2500);
    return () => {
      window.clearInterval(tid);
      hiddenNodes.forEach((el) => {
        el.style.display = el.dataset.cinderPrevDisplay || "";
        delete el.dataset.cinderPrevDisplay;
      });
    };
  }, [hideSteamFooter, ownerDoc]);

  // Optional CinderSense companion bridge (appears automatically when installed)
  const [cinderSense, setCinderSense] = useState<CinderSenseBridgeState | null>(() => {
    const b = getCinderSenseBridge(ownerDoc);
    return b ? b.getState() : null;
  });

  useEffect(() => {
    let unsub: (() => void) | void;
    const bind = () => {
      const b = getCinderSenseBridge(ownerDoc);
      if (!b) {
        setCinderSense(null);
        return;
      }
      setCinderSense(b.getState());
      if (typeof unsub === "function") unsub();
      unsub = b.subscribe?.((next) => setCinderSense(next));
    };
    bind();
    window.addEventListener("cinder:sense-bridge", bind);
    return () => {
      window.removeEventListener("cinder:sense-bridge", bind);
      if (typeof unsub === "function") unsub();
    };
  }, [ownerDoc]);

  const pinnedSet = useMemo(() => new Set(settings.bladesPinnedIds || []), [settings.bladesPinnedIds]);
  const dismissedSet = useMemo(() => new Set(settings.bladesDismissedIds || []), [settings.bladesDismissedIds]);
  const finishSet = useMemo(() => new Set(settings.finishAppIds || []), [settings.finishAppIds]);
  const customShelfSet = useMemo(() => new Set<number>(), []);
  const baselineNonSteamSet = useMemo(
    () => new Set(settings.bladesBaselineNonSteamIds || []),
    [settings.bladesBaselineNonSteamIds]
  );

  // Sync persisted seen IDs into local fast Set
  useEffect(() => {
    setLocalSeenIds((prev) => {
      const merged = new Set(prev);
      for (const id of settings.bladesSeenArrivalIds || []) merged.add(id);
      return merged;
    });
  }, [settings.bladesSeenArrivalIds]);

  const showToast = useCallback(
    (
      message: string,
      actionLabel?: string,
      onAction?: () => void,
      opts?: { subtitle?: string; variant?: "default" | "amber" }
    ) => {
      const id = toastSeqRef.current++;
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, message, actionLabel, onAction, subtitle: opts?.subtitle, variant: opts?.variant },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, actionLabel ? 4600 : opts?.variant === "amber" ? 4200 : 2900);
    },
    []
  );

  const allGames = useMemo(
    () => readFullBladesCatalog(shortcutsMeta, localArtMap, mediaPort, mediaToken),
    [shortcutsMeta, localArtMap, mediaPort, mediaToken, catalogVersion]
  );

  const gameMap = useMemo(() => {
    const m = new Map<number, BladesGame>();
    for (const g of allGames) m.set(g.appid, g);
    return m;
  }, [allGames]);

  // First-boot 14-day baseline for non-Steam shortcuts so old ROMs do not flood New
  useEffect(() => {
    if (!loaded || didBaselineRef.current || settings.bladesBaselineInitialized || allGames.length === 0) {
      return;
    }
    didBaselineRef.current = true;
    const cutoff = Math.floor(Date.now() / 1000) - FOURTEEN_DAYS_SEC;
    const baseline = allGames
      .filter((g) => g.isNonSteam && (g.lastPlayedTs > 0 || g.addedTs === 0 || g.addedTs < cutoff))
      .map((g) => g.appid);
    updateSettings({
      bladesBaselineInitialized: true,
      bladesBaselineNonSteamIds: baseline,
    });
  }, [loaded, settings.bladesBaselineInitialized, allGames]);

  // Compute New blade arrivals (last 14 days Steam purchases/Family + newly added non-Steam)
  const newArrivals = useMemo(() => {
    const nowSec = Math.floor(Date.now() / 1000);
    const cutoff = nowSec - FOURTEEN_DAYS_SEC;
    const list = allGames.filter((g) => {
      if (dismissedSet.has(g.appid)) return false;
      if (g.lastPlayedTs > 0) return false;
      if (runningApp?.appid === g.appid) return false;
      if (g.isNonSteam) {
        const isFreshFile = g.addedTs >= cutoff;
        const isNewAfterBaseline = settings.bladesBaselineInitialized && !baselineNonSteamSet.has(g.appid);
        return isFreshFile || isNewAfterBaseline;
      }
      return g.purchasedTs >= cutoff;
    });
    list.sort((a, b) => {
      const aTs = a.isNonSteam ? a.addedTs : a.purchasedTs;
      const bTs = b.isNonSteam ? b.addedTs : b.purchasedTs;
      return bTs - aTs || a.title.localeCompare(b.title);
    });
    return list;
  }, [allGames, dismissedSet, runningApp?.appid, settings.bladesBaselineInitialized, baselineNonSteamSet]);

  const unseenCount = useMemo(
    () => newArrivals.filter((g) => !localSeenIds.has(g.appid)).length,
    [newArrivals, localSeenIds]
  );

  // Home Recent lineup: Running -> Recently Played (strictly chronological, never polluted with pinned/new)
  const recentLineup = useMemo(() => {
    const runningGame = runningApp ? gameMap.get(runningApp.appid) || null : null;
    const recent = allGames
      .filter((g) => !dismissedSet.has(g.appid) && g.appid !== runningApp?.appid && g.lastPlayedTs > 0)
      .sort((a, b) => b.lastPlayedTs - a.lastPlayedTs);
    let combined = [
      ...(runningGame ? [runningGame] : []),
      ...recent,
    ];
    if (combined.length === 0) {
      combined = allGames.filter((g) => g.installed && !dismissedSet.has(g.appid));
    }
    return combined.slice(0, homeTileMode === "tall" ? 14 : homeTileMode === "wide" ? 12 : 10);
  }, [allGames, gameMap, runningApp, dismissedSet, homeTileMode]);

  // Hidden Down-to-Reveal Pinned tray: keeps user's pinned go-tos in exact order
  const pinnedLineup = useMemo(() => {
    const list: BladesGame[] = [];
    for (const id of settings.bladesPinnedIds || []) {
      const g = gameMap.get(id);
      if (g && !dismissedSet.has(g.appid)) list.push(g);
    }
    return list;
  }, [settings.bladesPinnedIds, gameMap, dismissedSet]);

  const homeLineup = homeLayer === "pinned" ? pinnedLineup : recentLineup;

  const queuedSet = useMemo(
    () => new Set((downloadHud.queuedItems || []).map((q) => q.appid)),
    [downloadHud.queuedItems]
  );

  const hasEmulators = useMemo(() => allGames.some((g) => g.isNonSteam), [allGames]);
  const hasAnyInstalled = useMemo(() => allGames.some((g) => g.installed), [allGames]);
  const normalizedLibScope: LibScopeV8 = libScope === "dismissed" ? "installed" : libScope;
  const effectiveLibScope: LibScopeV8 =
    normalizedLibScope === "installed" && allGames.length > 0 && !hasAnyInstalled
      ? "all"
      : normalizedLibScope;

  const availablePlatforms = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of allGames) {
      const p = String(g.platform || "").trim();
      if (!p) continue;
      counts.set(p, (counts.get(p) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([id, count]) => ({ id, label: id, count }))
      .sort((a, b) => {
        if (a.id === "Steam") return -1;
        if (b.id === "Steam") return 1;
        if (b.count !== a.count) return b.count - a.count;
        return a.label.localeCompare(b.label);
      });
  }, [allGames]);

  const effectiveLibPlatform: LibPlatformV8 =
    libPlatform !== "all" && availablePlatforms.some((p) => p.id === libPlatform)
      ? libPlatform
      : "all";

  const cycleableScopes = useMemo<LibScopeV8[]>(() => {
    const list: LibScopeV8[] = ["installed", "all", "favorites", "finish"];
    if (customShelfLabel) list.push("custom");
    if (hasEmulators) list.push("emulators");
    return list;
  }, [customShelfLabel, hasEmulators]);

  const matchesPlatform = useCallback((g: BladesGame, plat: LibPlatformV8): boolean => {
    if (plat === "all") return true;
    return g.platform === plat;
  }, []);

  const libCounts = useMemo<Record<LibScopeV8, number>>(() => {
    const q = libSearch.trim().toLowerCase();
    const out: Record<LibScopeV8, number> = {
      all: 0,
      installed: 0,
      favorites: 0,
      finish: 0,
      custom: 0,
      emulators: 0,
      dismissed: 0,
    };
    for (const g of allGames) {
      if (!matchesPlatform(g, effectiveLibPlatform)) continue;
      if (q && !g.title.toLowerCase().includes(q) && !g.platform.toLowerCase().includes(q)) continue;
      out.all += 1;
      if (g.installed) out.installed += 1;
      if (g.favorite) out.favorites += 1;
      if (finishSet.has(g.appid)) out.finish += 1;
      if (customShelfSet.has(g.appid)) out.custom += 1;
      if (g.isNonSteam) out.emulators += 1;
      if (dismissedSet.has(g.appid)) out.dismissed += 1;
    }
    return out;
  }, [allGames, libSearch, effectiveLibPlatform, finishSet, customShelfSet, dismissedSet, matchesPlatform]);

  const filteredLibrary = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    const list = allGames.filter((g) => {
      if (effectiveLibScope === "installed" && !g.installed) return false;
      if (effectiveLibScope === "favorites" && !g.favorite) return false;
      if (effectiveLibScope === "finish" && !finishSet.has(g.appid)) return false;
      if (effectiveLibScope === "custom" && !customShelfSet.has(g.appid)) return false;
      if (effectiveLibScope === "emulators" && !g.isNonSteam) return false;
      if (!matchesPlatform(g, effectiveLibPlatform)) return false;
      if (q && !g.title.toLowerCase().includes(q) && !g.platform.toLowerCase().includes(q)) return false;
      return true;
    });
    if (libSort === "alpha") {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else if (libSort === "hours") {
      list.sort(
        (a, b) =>
          b.playtimeHours - a.playtimeHours ||
          b.recentActivityTs - a.recentActivityTs ||
          a.title.localeCompare(b.title)
      );
    } else if (libSort === "size") {
      list.sort((a, b) => b.storageBytes - a.storageBytes || a.title.localeCompare(b.title));
    } else {
      list.sort(
        (a, b) =>
          b.recentActivityTs - a.recentActivityTs ||
          b.playtimeHours - a.playtimeHours ||
          a.title.localeCompare(b.title)
      );
    }
    return list;
  }, [allGames, effectiveLibScope, libSort, effectiveLibPlatform, libSearch, finishSet, customShelfSet, dismissedSet, matchesPlatform]);

  // Reset pagination cleanly when Library filters change
  useEffect(() => {
    setLibraryLimit(84);
    if (libScrollRef.current) libScrollRef.current.scrollTop = 0;
  }, [effectiveLibScope, libSort, effectiveLibPlatform, libSearch]);

  // Batch local grid/librarycache art loading once per lineup/catalog (avoids mid-scroll churn)
  useEffect(() => {
    if (mediaPort <= 0 || allGames.length === 0) return;
    const priorityIds = [
      ...recentLineup.map((g) => g.appid),
      ...pinnedLineup.map((g) => g.appid),
      ...newArrivals.map((g) => g.appid),
      ...allGames.filter((g) => g.isNonSteam || g.installed).map((g) => g.appid),
    ];
    if (priorityIds.length > 0) {
      loadLocalArtForApps(priorityIds);
    }
  }, [mediaPort, allGames.length, recentLineup.length, pinnedLineup.length, newArrivals.length]);

  // Refresh custom SteamGridDB art immediately when edited or when rt_custom_image_mtime changes
  useEffect(() => {
    if (mediaPort <= 0) return;
    const curMtimes = readCustomArtMtimes();
    const prevMtimes = customArtMtimeRef.current;
    customArtMtimeRef.current = curMtimes;

    const toRefresh = new Set<number>(consumeEditedArtAppIds());
    if (prevMtimes !== null) {
      const allKeys = new Set<string>([
        ...Object.keys(prevMtimes),
        ...Object.keys(curMtimes),
      ]);
      for (const k of allKeys) {
        const id = Number(k);
        if (prevMtimes[id] !== curMtimes[id]) {
          toRefresh.add(id);
        }
      }
    }

    if (toRefresh.size === 0) return;
    const ids = Array.from(toRefresh);
    refreshLocalArtForApps(ids);
    const followUp = window.setTimeout(() => {
      refreshLocalArtForApps(ids);
    }, 700);
    return () => window.clearTimeout(followUp);
  }, [mediaPort, catalogVersion, docHidden]);

  // Keep focused IDs valid
  useEffect(() => {
    const missing = !recentLineup.some((g) => g.appid === focusedHomeId);
    if (recentLineup.length && missing) {
      setFocusedHomeId(recentLineup[0].appid);
      if (sectionIdx === 0 && homeLayer === "recent" && !anyModalOpenRef.current && !activeLaunchRef.current?.active && !isSteamOverlayOrMenuOpen(ownerDoc)) {
        scheduleFocusRecoveryRef.current(false);
      }
    } else if (!recentLineup.length && focusedHomeId !== 0) {
      setFocusedHomeId(0);
      if (sectionIdx === 0 && homeLayer === "recent" && !anyModalOpenRef.current && !activeLaunchRef.current?.active && !isSteamOverlayOrMenuOpen(ownerDoc)) {
        scheduleFocusRecoveryRef.current(false);
      }
    }
  }, [recentLineup, focusedHomeId, sectionIdx, homeLayer, ownerDoc]);
  useEffect(() => {
    const missing = !pinnedLineup.some((g) => g.appid === focusedPinnedId);
    if (pinnedLineup.length && missing) {
      setFocusedPinnedId(pinnedLineup[0].appid);
      if (sectionIdx === 0 && homeLayer === "pinned" && !anyModalOpenRef.current && !activeLaunchRef.current?.active && !isSteamOverlayOrMenuOpen(ownerDoc)) {
        scheduleFocusRecoveryRef.current(false);
      }
    } else if (!pinnedLineup.length && focusedPinnedId !== 0) {
      setFocusedPinnedId(0);
      if (sectionIdx === 0 && homeLayer === "pinned" && !anyModalOpenRef.current && !activeLaunchRef.current?.active && !isSteamOverlayOrMenuOpen(ownerDoc)) {
        scheduleFocusRecoveryRef.current(false);
      }
    }
  }, [pinnedLineup, focusedPinnedId, sectionIdx, homeLayer, ownerDoc]);
  useEffect(() => {
    const missing = !newArrivals.some((g) => g.appid === focusedNewId);
    if (newArrivals.length && missing) {
      setFocusedNewId(newArrivals[0].appid);
      if (sectionIdx === 1 && !anyModalOpenRef.current && !activeLaunchRef.current?.active && !isSteamOverlayOrMenuOpen(ownerDoc)) {
        scheduleFocusRecoveryRef.current(false);
      }
    } else if (!newArrivals.length && focusedNewId !== 0) {
      setFocusedNewId(0);
      if (sectionIdx === 1 && !anyModalOpenRef.current && !activeLaunchRef.current?.active && !isSteamOverlayOrMenuOpen(ownerDoc)) {
        scheduleFocusRecoveryRef.current(false);
      }
    }
  }, [newArrivals, focusedNewId, sectionIdx, ownerDoc]);
  useEffect(() => {
    const missing = !filteredLibrary.some((g) => g.appid === focusedLibId);
    if (filteredLibrary.length && missing) {
      setFocusedLibId(filteredLibrary[0].appid);
      if (sectionIdx === 2 && !anyModalOpenRef.current && !activeLaunchRef.current?.active && !isSteamOverlayOrMenuOpen(ownerDoc)) {
        scheduleFocusRecoveryRef.current(false);
      }
    } else if (!filteredLibrary.length && focusedLibId !== 0) {
      setFocusedLibId(0);
      if (sectionIdx === 2 && !anyModalOpenRef.current && !activeLaunchRef.current?.active && !isSteamOverlayOrMenuOpen(ownerDoc)) {
        scheduleFocusRecoveryRef.current(false);
      }
    }
  }, [filteredLibrary, focusedLibId, sectionIdx, ownerDoc]);

  const focusedHomeGame = useMemo(() => {
    if (homeLayer === "pinned" && pinnedLineup.length > 0) {
      return pinnedLineup.find((g) => g.appid === focusedPinnedId) || pinnedLineup[0];
    }
    return recentLineup.find((g) => g.appid === focusedHomeId) || recentLineup[0] || allGames[0] || null;
  }, [homeLayer, pinnedLineup, focusedPinnedId, recentLineup, focusedHomeId, allGames]);
  const focusedNewGame = useMemo(
    () => newArrivals.find((g) => g.appid === focusedNewId) || newArrivals[0] || null,
    [newArrivals, focusedNewId]
  );
  const focusedLibGame = useMemo(
    () => filteredLibrary.find((g) => g.appid === focusedLibId) || filteredLibrary[0] || null,
    [filteredLibrary, focusedLibId]
  );

  const activeFocusedGame =
    activeSection.id === "family"
      ? focusedNewGame || focusedHomeGame
      : activeSection.id === "library"
      ? focusedLibGame || focusedHomeGame
      : focusedHomeGame;

  const markArrivalSeen = useCallback(
    (appid: number) => {
      if (!appid || activeSection.id !== "family") return;
      setLocalSeenIds((prev) => {
        if (prev.has(appid)) return prev;
        const next = new Set(prev);
        next.add(appid);
        if (seenSaveTimerRef.current !== null) {
          window.clearTimeout(seenSaveTimerRef.current);
        }
        seenSaveTimerRef.current = window.setTimeout(() => {
          updateSettings({ bladesSeenArrivalIds: Array.from(next).slice(-500) });
        }, 500);
        return next;
      });
    },
    [activeSection.id]
  );

  useEffect(() => {
    if (activeSection.id === "family" && focusedNewGame) {
      markArrivalSeen(focusedNewGame.appid);
    }
  }, [activeSection.id, focusedNewGame?.appid, markArrivalSeen]);

  // Fetch cached Steam store pitch/genre/review details for New Games spotlight
  useEffect(() => {
    if (activeSection.id !== "family" || !focusedNewGame || focusedNewGame.isNonSteam) {
      setNewSpotlightDetails(null);
      return;
    }
    let alive = true;
    getStoreDetails(focusedNewGame.appid).then((res) => {
      if (!alive) return;
      setNewSpotlightDetails(res?.ok ? res : null);
    });
    return () => {
      alive = false;
    };
  }, [activeSection.id, focusedNewGame?.appid, focusedNewGame?.isNonSteam]);

  // Defense-in-depth: keep .bh-viewport scrollLeft pinned at 0
  useEffect(() => {
    if (viewportRef.current) viewportRef.current.scrollLeft = 0;
  }, [sectionIdx]);

  const anyModalOpen =
    customizeOpen ||
    searchOpen ||
    filterOpen ||
    optionsGameId !== null ||
    storeGameId !== null ||
    Boolean(confirmRemoveGame);
  const anyModalOpenRef = useRef(false);
  anyModalOpenRef.current = anyModalOpen;

  useEffect(() => {
    if (storeGameId === null) setTrailerAudioActive(false);
  }, [storeGameId]);

  useEffect(() => {
    if (!downloadHud.active || anyModalOpen) {
      setDownloadPeekOpen(false);
    }
  }, [downloadHud.active, anyModalOpen]);

  useEffect(() => {
    if (!downloadPeekOpen || !downloadHud.active) return;
    setDownloadHud(readDownloadHudState());
    const id = window.setInterval(() => {
      setDownloadHud(readDownloadHudState());
    }, 1000);
    return () => window.clearInterval(id);
  }, [downloadPeekOpen, downloadHud.active]);

  const closeAllOverlays = useCallback(() => {
    setCustomizeOpen(false);
    setSearchOpen(false);
    setFilterOpen(false);
    setOptionsGameId(null);
    setStoreGameId(null);
    setConfirmRemoveGame(null);
  }, []);

  const focusSelector = useCallback((selector: string, fallback?: string) => {
    const attempt = () => {
      const host = rootHostRef.current;
      const target =
        host?.querySelector<HTMLElement>(selector) ||
        (fallback ? host?.querySelector<HTMLElement>(fallback) : null);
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
        console.warn("[Cinder:Focus] Focus skipped:", err);
      }
      return true;
    };
    requestAnimationFrame(() => {
      if (!attempt()) {
        window.setTimeout(attempt, 70);
      }
    });
  }, []);

  const isHomeRouteActive = useCallback((): boolean => {
    const route = getCurrentSteamRoute();
    return !route || route === "/library/home" || route === "/library/home/";
  }, []);

  const hasValidLeafFocus = useCallback((): boolean => {
    const host = rootHostRef.current;
    if (!host || !host.isConnected) return false;
    const cur = host.querySelector<HTMLElement>(".gpfocus");
    return Boolean(cur && cur.matches(INTERACTIVE_LEAF_SELECTOR));
  }, []);

  const restoreActiveFocus = useCallback(() => {
    if (activeSection.id === "library") {
      focusSelector(
        focusedLibId
          ? `.bh-lib-grid [data-appid="${focusedLibId}"]`
          : ".bh-lib-grid .bh-sq-tile, .bh-lib-grid .bh-poster-tile",
        ".bh-lib-grid .bh-sq-tile, .bh-lib-grid .bh-poster-tile, #bh-lib-filter-btn"
      );
    } else if (activeSection.id === "family") {
      focusSelector(
        focusedNewId
          ? `.bh-new-sel-track [data-appid="${focusedNewId}"]`
          : ".bh-new-sel-track .bh-sel-card",
        "#bh-search-btn"
      );
    } else {
      if (homeLayer === "pinned") {
        focusSelector(
          focusedPinnedId
            ? `.bh-home-row[data-layer="pinned"] [data-appid="${focusedPinnedId}"]`
            : `.bh-home-row[data-layer="pinned"] .bh-sq-tile, .bh-home-row[data-layer="pinned"] .bh-poster-tile, .bh-home-row[data-layer="pinned"] .bh-wide-tile`,
          `#bh-pinned-empty-btn`
        );
      } else {
        focusSelector(
          focusedHomeId
            ? `.bh-home-row[data-layer="recent"] [data-appid="${focusedHomeId}"]`
            : `.bh-home-row[data-layer="recent"] .bh-sq-tile, .bh-home-row[data-layer="recent"] .bh-poster-tile, .bh-home-row[data-layer="recent"] .bh-wide-tile`,
          `.bh-home-row .bh-sq-tile, .bh-home-row .bh-poster-tile, .bh-home-row .bh-wide-tile, #bh-search-btn`
        );
      }
    }
  }, [activeSection.id, homeLayer, focusedHomeId, focusedPinnedId, focusedNewId, focusedLibId, focusSelector]);
  restoreActiveFocusRef.current = restoreActiveFocus;

  const enterPinnedLayer = useCallback(() => {
    cinderAudio.play("tab");
    setHomeLayer("pinned");
    window.setTimeout(() => {
      focusSelector(
        focusedPinnedId
          ? `.bh-home-row[data-layer="pinned"] [data-appid="${focusedPinnedId}"]`
          : `.bh-home-row[data-layer="pinned"] .bh-sq-tile, .bh-home-row[data-layer="pinned"] .bh-poster-tile, .bh-home-row[data-layer="pinned"] .bh-wide-tile`,
        "#bh-pinned-empty-btn"
      );
    }, 60);
  }, [focusedPinnedId, focusSelector]);

  const exitPinnedLayer = useCallback(() => {
    cinderAudio.play("tab");
    setHomeLayer("recent");
    window.setTimeout(() => {
      focusSelector(
        focusedHomeId
          ? `.bh-home-row[data-layer="recent"] [data-appid="${focusedHomeId}"]`
          : `.bh-home-row[data-layer="recent"] .bh-sq-tile, .bh-home-row[data-layer="recent"] .bh-poster-tile, .bh-home-row[data-layer="recent"] .bh-wide-tile`,
        ".bh-home-row .bh-sq-tile, .bh-home-row .bh-poster-tile, .bh-home-row .bh-wide-tile"
      );
    }, 60);
  }, [focusedHomeId, focusSelector]);

  const clearExternalModalWatch = useCallback(() => {
    if (externalModalWatchRef.current !== null) {
      window.clearInterval(externalModalWatchRef.current);
      externalModalWatchRef.current = null;
    }
  }, []);

  const scheduleFocusRecovery = useCallback(
    (forceReclaim = false) => {
      for (const id of focusRecoveryTimersRef.current) window.clearTimeout(id);
      focusRecoveryTimersRef.current = [];
      let reclaimed = false;
      [0, 140, 420, 920].forEach((delay, idx) => {
        const timerId = window.setTimeout(() => {
          const host = rootHostRef.current;
          if (!host || !host.isConnected) return;
          if (document.hidden || ownerDoc?.hidden) return;
          if (!isHomeRouteActive()) return;
          if (anyModalOpenRef.current || activeLaunchRef.current?.active || isSteamOverlayOrMenuOpen(ownerDoc)) return;
          const tree = getHomeNavTree(ownerDoc);
          const treeActive = !tree || Boolean(tree.BIsActiveFocus?.());
          const valid = hasValidLeafFocus();
          if (valid && treeActive && (!forceReclaim || reclaimed || idx > 0)) return;
          if (tree && !treeActive) {
            try {
              tree.Activate?.();
            } catch (err) {
              console.warn("[Cinder:Focus] Tree activate failed:", err);
            }
          }
          reclaimed = true;
          restoreActiveFocusRef.current();
        }, delay);
        focusRecoveryTimersRef.current.push(timerId);
      });
    },
    [ownerDoc, isHomeRouteActive, hasValidLeafFocus]
  );
  scheduleFocusRecoveryRef.current = scheduleFocusRecovery;

  const watchExternalModalReturn = useCallback(() => {
    clearExternalModalWatch();
    const startedAt = Date.now();
    let sawOverlay = isSteamOverlayOrMenuOpen(ownerDoc);
    externalModalWatchRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      if (!rootHostRef.current?.isConnected || elapsed > 120000) {
        clearExternalModalWatch();
        return;
      }
      if (!isHomeRouteActive()) {
        if (elapsed > 15000) {
          clearExternalModalWatch();
        }
        return;
      }
      if (anyModalOpenRef.current || activeLaunchRef.current?.active) {
        clearExternalModalWatch();
        return;
      }
      const overlayOpen = isSteamOverlayOrMenuOpen(ownerDoc);
      if (overlayOpen) {
        sawOverlay = true;
        return;
      }
      if (sawOverlay) {
        clearExternalModalWatch();
        scheduleFocusRecoveryRef.current(true);
      } else if (elapsed >= 900) {
        clearExternalModalWatch();
        if (!hasValidLeafFocus()) {
          scheduleFocusRecoveryRef.current(false);
        }
      }
    }, 250);
  }, [ownerDoc, clearExternalModalWatch, isHomeRouteActive, hasValidLeafFocus]);

  const launchExternalModal = useCallback(
    (openFn: () => void) => {
      closeAllOverlays();
      restoreActiveFocusRef.current();
      window.setTimeout(() => {
        openFn();
        watchExternalModalReturn();
      }, 40);
    },
    [closeAllOverlays, watchExternalModalReturn]
  );

  // Initial focus onto Home row
  useEffect(() => {
    if (!didInitialFocusRef.current && homeLineup.length > 0 && !anyModalOpen) {
      didInitialFocusRef.current = true;
      focusSelector(".bh-home-row .bh-sq-tile, .bh-home-row .bh-poster-tile, .bh-home-row .bh-wide-tile");
    }
  }, [homeLineup.length, anyModalOpen, focusSelector]);

  // Live clock, running app, downloads, drives & Steam event subscriptions
  useEffect(() => {
    const syncClock = () => {
      setClockText(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    };
    const syncLiveStatus = () => {
      const nextRun = getRunningAppInfo();
      setRunningApp((prev) =>
        prev?.appid === nextRun?.appid && prev?.gameid === nextRun?.gameid && prev?.title === nextRun?.title
          ? prev
          : nextRun
      );
      const nextDl = readDownloadHudState();
      setDownloadHud((prev) =>
        prev.active === nextDl.active &&
        prev.appid === nextDl.appid &&
        prev.pct === nextDl.pct &&
        prev.paused === nextDl.paused &&
        prev.state === nextDl.state &&
        prev.isAllocating === nextDl.isAllocating &&
        prev.netBps === nextDl.netBps &&
        prev.diskBps === nextDl.diskBps &&
        prev.etaSec === nextDl.etaSec &&
        prev.queuedCount === nextDl.queuedCount
          ? prev
          : nextDl
      );
      const nextHidden = Boolean(document.hidden || ownerDoc?.hidden);
      setDocHidden((prev) => (prev === nextHidden ? prev : nextHidden));

      const overlayNow = isSteamOverlayOrMenuOpen(ownerDoc);
      if (wasSteamOverlayOpenRef.current && !overlayNow) {
        scheduleFocusRecovery(true);
      } else if (
        !overlayNow &&
        !anyModalOpenRef.current &&
        !activeLaunchRef.current?.active &&
        !nextHidden &&
        isHomeRouteActive() &&
        !hasValidLeafFocus()
      ) {
        scheduleFocusRecovery(false);
      }
      wasSteamOverlayOpenRef.current = overlayNow;
    };
    syncClock();
    syncLiveStatus();
    readInstallDriveInfo().then((s) => {
      setAppDriveMap(s.appDriveMap);
      setMountedDriveCount(s.mountedCount);
    });

    let lastWallClockMs = Date.now();
    let wakeFollowupTimer: number | null = null;
    let overviewDebounceTimer: number | null = null;
    const triggerWakeAudioRecovery = () => {
      cinderAudio.handleSystemResume();
      if (wakeFollowupTimer !== null) window.clearTimeout(wakeFollowupTimer);
      wakeFollowupTimer = window.setTimeout(() => {
        wakeFollowupTimer = null;
        cinderAudio.handleSystemResume();
      }, 1800);
    };

    const clockId = window.setInterval(syncClock, 15000);
    const liveId = window.setInterval(() => {
      const nowMs = Date.now();
      if (nowMs - lastWallClockMs > 10000) {
        triggerWakeAudioRecovery();
      }
      lastWallClockMs = nowMs;
      syncLiveStatus();
    }, 5000);
    const telemetryId = window.setInterval(() => {
      if (!document.hidden) {
        refreshSystemTelemetry();
      }
    }, 15000);

    const win = window as any;
    const sharedWin = getSharedSteamWindow(ownerDoc);
    const onOverview = () => {
      if (overviewDebounceTimer !== null) window.clearTimeout(overviewDebounceTimer);
      overviewDebounceTimer = window.setTimeout(() => {
        overviewDebounceTimer = null;
        setCatalogVersion((v) => v + 1);
      }, 1200);
    };
    const onDownload = () => {
      const nextDl = readDownloadHudState();
      setDownloadHud((prev) =>
        prev.active === nextDl.active &&
        prev.appid === nextDl.appid &&
        prev.pct === nextDl.pct &&
        prev.paused === nextDl.paused &&
        prev.state === nextDl.state &&
        prev.isAllocating === nextDl.isAllocating &&
        prev.netBps === nextDl.netBps &&
        prev.diskBps === nextDl.diskBps &&
        prev.etaSec === nextDl.etaSec &&
        prev.queuedCount === nextDl.queuedCount
          ? prev
          : nextDl
      );
    };
    const onCtrl = () => {
      setCtrlVersion((v) => v + 1);
      refreshSystemTelemetry();
    };
    const onFolders = () => {
      readInstallDriveInfo().then((s) => {
        setAppDriveMap(s.appDriveMap);
        setMountedDriveCount(s.mountedCount);
      });
      setCatalogVersion((v) => v + 1);
      if (!isSteamOverlayOrMenuOpen(ownerDoc) && !anyModalOpenRef.current && !hasValidLeafFocus()) {
        scheduleFocusRecovery(false);
      }
    };
    const onWinFocus = () => {
      scheduleFocusRecovery(false);
    };
    const onTreeActivate = () => {
      scheduleFocusRecovery(false);
    };
    const onNavTreeActivated = (tree: any) => {
      if (tree?.m_ID === "GamepadUI_Full_Root") {
        scheduleFocusRecovery(false);
      }
    };
    const onLifetime = (info: any) => {
      setRunningApp(getRunningAppInfo());
      if (info && info.bRunning === false) {
        setCatalogVersion((v) => v + 1);
        scheduleFocusRecovery(true);
      }
    };
    const onVis = () => {
      const hidden = Boolean(document.hidden || ownerDoc?.hidden);
      setDocHidden(hidden);
      if (!hidden) {
        setRunningApp(getRunningAppInfo());
        cinderAudio.handleSystemResume();
        scheduleFocusRecovery(false);
      }
    };

    const homeTree = getHomeNavTree(ownerDoc);
    const ownerWin = ownerDoc?.defaultView || window;

    const subs = [
      win.SteamClient?.Apps?.RegisterForAppOverviewChanges?.(onOverview),
      win.SteamClient?.Downloads?.RegisterForDownloadOverview?.(onDownload),
      win.SteamClient?.Downloads?.RegisterForDownloadItems?.(onDownload),
      win.SteamClient?.InstallFolder?.RegisterForInstallFolderChanges?.(onFolders),
      sharedWin?.SteamClient?.GameSessions?.RegisterForAppLifetimeNotifications?.(onLifetime),
      sharedWin?.SteamClient?.Apps?.RegisterForGameActionEnd?.(() => {
        setRunningApp(getRunningAppInfo());
        setCatalogVersion((v) => v + 1);
        scheduleFocusRecovery(true);
      }),
      sharedWin?.SteamClient?.System?.RegisterForOnResumeFromSuspend?.(triggerWakeAudioRecovery),
      sharedWin?.FocusNavController?.NavigationSourceGlyphInfo?.Subscribe?.(onCtrl),
      sharedWin?.SteamClient?.Input?.RegisterForActiveControllerChanges?.(onCtrl),
      homeTree?.OnActivateCallbacks?.Register?.(onTreeActivate),
      sharedWin?.FocusNavController?.GetActiveContext?.()?.m_NavTreeActivatedOrReactivatedCallbacks?.Register?.(
        onNavTreeActivated
      ),
    ];

    ownerWin?.addEventListener?.("focus", onWinFocus);
    document.addEventListener("visibilitychange", onVis);
    if (ownerDoc && ownerDoc !== document) {
      ownerDoc.addEventListener("visibilitychange", onVis);
    }

    return () => {
      window.clearInterval(clockId);
      window.clearInterval(liveId);
      window.clearInterval(telemetryId);
      clearExternalModalWatch();
      if (overviewDebounceTimer !== null) window.clearTimeout(overviewDebounceTimer);
      if (wakeFollowupTimer !== null) window.clearTimeout(wakeFollowupTimer);
      if (seenSaveTimerRef.current !== null) window.clearTimeout(seenSaveTimerRef.current);
      for (const id of focusRecoveryTimersRef.current) window.clearTimeout(id);
      ownerWin?.removeEventListener?.("focus", onWinFocus);
      document.removeEventListener("visibilitychange", onVis);
      if (ownerDoc && ownerDoc !== document) {
        ownerDoc.removeEventListener("visibilitychange", onVis);
      }
      subs.forEach((sub) => {
        try {
          sub?.unregister?.();
          sub?.Unregister?.();
          sub?.Unsubscribe?.();
        } catch (err) {
          console.warn("[Cinder:Sync] Failed unregistering listener:", err);
        }
      });
    };
  }, [ownerDoc, scheduleFocusRecovery, clearExternalModalWatch, isHomeRouteActive, hasValidLeafFocus]);

  // Dynamic edge-aware scroll fade helpers
  const syncHorizontalFades = useCallback((scroller: HTMLElement | null) => {
    if (!scroller) return;
    const canLeft = scroller.scrollLeft > 8;
    const canRight = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 8;
    scroller.dataset.fadeLeft = canLeft ? "true" : "false";
    scroller.dataset.fadeRight = canRight ? "true" : "false";
  }, []);

  const syncLibraryFades = useCallback((scroller: HTMLElement | null) => {
    if (!scroller) return;
    const canUp = scroller.scrollTop > 6;
    const canDown = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 6;
    scroller.dataset.fadeTop = canUp ? "true" : "false";
    scroller.dataset.fadeBottom = canDown ? "true" : "false";
  }, []);

  const libCols =
    libTileMode === "tall"
      ? libSize === "cozy"
        ? 5
        : libSize === "compact"
        ? 8
        : 7
      : libSize === "cozy"
      ? 4
      : libSize === "compact"
      ? 8
      : 6;

  const chaseScroll = useCallback(
    (
      stateRef: React.MutableRefObject<ChaseScrollState>,
      scroller: HTMLElement | null,
      axis: "x" | "y",
      rawTarget: number,
      onUpdate: (el: HTMLElement) => void
    ) => {
      if (!scroller) return;
      const maxScroll = Math.max(
        0,
        axis === "x"
          ? scroller.scrollWidth - scroller.clientWidth
          : scroller.scrollHeight - scroller.clientHeight
      );
      const clamped = Math.max(0, Math.min(maxScroll, rawTarget));
      const st = stateRef.current;
      const now = performance.now();
      if (now - st.lastTriggerTs < 190) {
        st.rapidCount = Math.min(12, st.rapidCount + 1);
      } else {
        st.rapidCount = 0;
      }
      st.lastTriggerTs = now;
      st.target = clamped;

      if (st.rafId) return;

      st.lastTs = now;
      const step = (ts: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (ts - st.lastTs) / 1000));
        st.lastTs = ts;
        const current = axis === "x" ? scroller.scrollLeft : scroller.scrollTop;
        const diff = st.target - current;
        if (Math.abs(diff) <= 0.75) {
          if (axis === "x") scroller.scrollLeft = st.target;
          else scroller.scrollTop = st.target;
          st.rafId = 0;
          onUpdate(scroller);
          return;
        }
        const speed = st.rapidCount >= 2 ? 22 : 14;
        const alpha = 1 - Math.exp(-speed * dt);
        const next = current + diff * alpha;
        if (axis === "x") scroller.scrollLeft = next;
        else scroller.scrollTop = next;
        if (ts - st.lastFadeTs > 150) {
          st.lastFadeTs = ts;
          onUpdate(scroller);
        }
        st.rafId = requestAnimationFrame(step);
      };
      st.rafId = requestAnimationFrame(step);
    },
    []
  );

  const stopAllChaseScrolls = useCallback(() => {
    [homeChaseRef, newChaseRef, libChaseRef].forEach((r) => {
      if (r.current.rafId) {
        cancelAnimationFrame(r.current.rafId);
        r.current.rafId = 0;
      }
      r.current.rapidCount = 0;
    });
  }, []);

  useEffect(() => () => stopAllChaseScrolls(), [stopAllChaseScrolls]);

  useEffect(() => {
    stopAllChaseScrolls();
  }, [sectionIdx, homeLayer, stopAllChaseScrolls]);

  const scrollLibTileCleanly = useCallback(
    (tileEl: HTMLElement | null, index: number) => {
      const scroller = libScrollRef.current;
      if (!tileEl || !scroller) return;
      const total = Math.min(filteredLibrary.length, libraryLimit);
      const rowIdx = Math.floor(index / libCols);
      const lastRowIdx = Math.floor(Math.max(0, total - 1) / libCols);
      const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      let targetTop = 0;
      if (rowIdx === 0) targetTop = 0;
      else if (rowIdx === lastRowIdx) targetTop = maxScroll;
      else {
        const tileTopInScroll = getLayoutOffset(tileEl, scroller, "y");
        const tileH = tileEl.offsetHeight || 0;
        const safeOffset = Math.max(54, Math.round((scroller.clientHeight - tileH) * 0.26));
        targetTop = Math.max(0, Math.min(maxScroll, tileTopInScroll - safeOffset));
      }
      chaseScroll(libChaseRef, scroller, "y", targetTop, syncLibraryFades);
    },
    [libCols, filteredLibrary.length, libraryLimit, chaseScroll, syncLibraryFades]
  );

  const scrollHomeTileCleanly = useCallback(
    (tileEl: HTMLElement | null, index: number, total: number) => {
      const scroller = homeRowScrollRef.current;
      if (!tileEl || !scroller) return;
      const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      const currentTarget = homeChaseRef.current.rafId ? homeChaseRef.current.target : scroller.scrollLeft;
      let targetLeft = currentTarget;
      if (index === 0) {
        targetLeft = 0;
      } else if (index >= total - 1) {
        targetLeft = maxScroll;
      } else {
        const tileLeftInScroll = getLayoutOffset(tileEl, scroller, "x");
        const tileRightInScroll = tileLeftInScroll + (tileEl.offsetWidth || 0);
        const safeLeft = Math.round(scroller.clientWidth * 0.05);
        const safeRight = scroller.clientWidth - Math.round(scroller.clientWidth * 0.14);
        const tileLeftInView = tileLeftInScroll - currentTarget;
        const tileRightInView = tileRightInScroll - currentTarget;
        if (tileRightInView > safeRight) {
          targetLeft = Math.min(maxScroll, Math.max(0, tileRightInScroll - safeRight));
        } else if (tileLeftInView < safeLeft) {
          targetLeft = Math.max(0, Math.min(maxScroll, tileLeftInScroll - safeLeft));
        } else {
          syncHorizontalFades(scroller);
          return;
        }
      }
      chaseScroll(homeChaseRef, scroller, "x", targetLeft, syncHorizontalFades);
    },
    [chaseScroll, syncHorizontalFades]
  );

  const scrollNewCardCleanly = useCallback(
    (cardEl: HTMLElement | null, index: number, total: number) => {
      const scroller = newScrollRef.current;
      if (!cardEl || !scroller) return;
      const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      let targetLeft = 0;
      if (index === 0) targetLeft = 0;
      else if (index >= total - 1) targetLeft = maxScroll;
      else {
        const leftInScroll = getLayoutOffset(cardEl, scroller, "x");
        const cardW = cardEl.offsetWidth || 0;
        targetLeft = Math.max(0, Math.min(maxScroll, leftInScroll - (scroller.clientWidth - cardW) * 0.5));
      }
      chaseScroll(newChaseRef, scroller, "x", targetLeft, syncHorizontalFades);
    },
    [chaseScroll, syncHorizontalFades]
  );

  useEffect(() => {
    const t = window.setTimeout(() => {
      syncLibraryFades(libScrollRef.current);
      syncHorizontalFades(newScrollRef.current);
      syncHorizontalFades(homeRowScrollRef.current);
    }, 120);
    return () => window.clearTimeout(t);
  }, [
    sectionIdx,
    homeLayer,
    recentLineup.length,
    pinnedLineup.length,
    homeTileMode,
    filteredLibrary.length,
    newArrivals.length,
    libSize,
    libTileMode,
    syncLibraryFades,
    syncHorizontalFades,
  ]);

  const triggerEdgeBump = useCallback((dir: -1 | 1) => {
    cinderAudio.play("back");
    const node = trackRef.current;
    if (!node) return;
    const cls = dir < 0 ? "is-bump-left" : "is-bump-right";
    node.classList.remove("is-bump-left", "is-bump-right");
    void node.offsetWidth;
    node.classList.add(cls);
    window.setTimeout(() => node.classList.remove(cls), 260);
  }, []);

  const goToSection = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0) {
        triggerEdgeBump(-1);
        return;
      }
      if (nextIdx >= SECTIONS.length) {
        triggerEdgeBump(1);
        return;
      }
      if (nextIdx === sectionIdx) return;
      cinderAudio.play("tab");
      if (viewportRef.current) viewportRef.current.scrollLeft = 0;
      setSectionIdx(nextIdx);
      window.setTimeout(() => {
        if (nextIdx === 0) focusSelector(".bh-home-row .bh-sq-tile, .bh-home-row .bh-poster-tile, .bh-home-row .bh-wide-tile");
        else if (nextIdx === 1) focusSelector(".bh-new-sel-track .bh-sel-card", "#bh-search-btn");
        else focusSelector(".bh-lib-grid .bh-sq-tile, .bh-lib-grid .bh-poster-tile", "#bh-lib-filter-btn");
      }, 90);
    },
    [sectionIdx, triggerEdgeBump, focusSelector]
  );

  // Actions
  const clearDismissedIfPresent = useCallback((appid: number) => {
    const fresh = getStore().settings;
    const list = fresh.bladesDismissedIds || [];
    if (list.includes(appid)) {
      updateSettings({ bladesDismissedIds: list.filter((id) => id !== appid) });
    }
  }, []);

  const handlePrimaryAction = useCallback(
    (game: BladesGame | null) => {
      if (!game) return;
      closeAllOverlays();
      if (runningApp?.appid === game.appid) {
        clearDismissedIfPresent(game.appid);
        cinderAudio.play("launch");
        resumeRunningApp(game.appid, game.gameid);
        return;
      }
      if (activeLaunch?.active) {
        return;
      }
      clearDismissedIfPresent(game.appid);
      if (game.needsUpdate) {
        cinderAudio.play("confirm");
        queueAppUpdate(game.appid, game.gameid);
        showToast(`Updating ${game.title}`);
        scheduleFocusRecovery(false);
        return;
      }
      if (game.installed) {
        cinderAudio.play("launch");
        launchSteamGameId(game.gameid, game.appid, {
          gameid: game.gameid,
          title: game.title,
          heroUrl: game.heroCandidates[0] || game.headerCandidates[0] || "",
          logoUrl: game.logoCandidates[0] || "",
          accent: game.accent,
        });
        return;
      }
      cinderAudio.play("confirm");
      launchExternalModal(() => installSteamApp(game.appid));
    },
    [runningApp?.appid, activeLaunch, closeAllOverlays, clearDismissedIfPresent, showToast, scheduleFocusRecovery, launchExternalModal]
  );

  const handleDismiss = useCallback(
    (game: BladesGame) => {
      const fresh = getStore().settings;
      const wasPinned = (fresh.bladesPinnedIds || []).includes(game.appid);
      const next = Array.from(new Set([game.appid, ...(fresh.bladesDismissedIds || [])]));
      const nextPins = (fresh.bladesPinnedIds || []).filter((id) => id !== game.appid);
      setLastDismissed({ game, wasPinned, ts: Date.now() });
      updateSettings({ bladesDismissedIds: next, bladesPinnedIds: nextPins });
      closeAllOverlays();
      showToast(`Dismissed ${game.title} · Press Menu to undo`);
      scheduleFocusRecovery(false);
    },
    [closeAllOverlays, showToast, scheduleFocusRecovery]
  );

  const handleUndoRecentDismiss = useCallback(() => {
    if (!lastDismissed) return;
    const fresh = getStore().settings;
    const target = lastDismissed.game;
    const nextDismissed = (fresh.bladesDismissedIds || []).filter((id) => id !== target.appid);
    const nextPins = lastDismissed.wasPinned
      ? Array.from(new Set([target.appid, ...(fresh.bladesPinnedIds || [])]))
      : fresh.bladesPinnedIds || [];
    updateSettings({ bladesDismissedIds: nextDismissed, bladesPinnedIds: nextPins });
    setLastDismissed(null);
    closeAllOverlays();
    showToast(`Restored ${target.title}`);
    scheduleFocusRecovery(false);
  }, [lastDismissed, closeAllOverlays, showToast, scheduleFocusRecovery]);

  const handleRestore = useCallback(
    (game: BladesGame) => {
      const fresh = getStore().settings;
      updateSettings({
        bladesDismissedIds: (fresh.bladesDismissedIds || []).filter((id) => id !== game.appid),
      });
      setFocusedNewId(game.appid);
      showToast(`Restored ${game.title}`);
    },
    [showToast]
  );

  const togglePin = useCallback(
    (game: BladesGame) => {
      const fresh = getStore().settings;
      const curPins = fresh.bladesPinnedIds || [];
      const exists = curPins.includes(game.appid);
      const next = exists ? curPins.filter((id) => id !== game.appid) : [game.appid, ...curPins];
      updateSettings({
        bladesPinnedIds: next,
        ...(exists ? {} : { bladesDismissedIds: (fresh.bladesDismissedIds || []).filter((id) => id !== game.appid) }),
      });
      showToast(exists ? `Unpinned ${game.title}` : `Pinned ${game.title} · Down on Home`);
    },
    [showToast]
  );

  const toggleFinish = useCallback(
    (game: BladesGame) => {
      const exists = finishSet.has(game.appid);
      const next = exists
        ? (settings.finishAppIds || []).filter((id) => id !== game.appid)
        : [game.appid, ...(settings.finishAppIds || [])];
      updateSettings({ finishAppIds: next });
    },
    [finishSet, settings.finishAppIds]
  );

  const toggleCustomShelf = useCallback((_game: BladesGame) => {}, []);

  const toggleFavorite = useCallback((game: BladesGame) => {
    setAppFavorite(game.appid, !game.favorite);
    window.setTimeout(() => setCatalogVersion((v) => v + 1), 160);
  }, []);

  const handleToggleDownloadPause = useCallback(() => {
    if (!downloadHud.active) return;
    const ok = toggleActiveDownloadPause(downloadHud.appid, downloadHud.paused);
    if (ok) {
      showToast(
        downloadHud.paused
          ? `Resumed ${downloadHud.title}`
          : `Paused ${downloadHud.title}`
      );
      window.setTimeout(() => setDownloadHud(readDownloadHudState()), 160);
      window.setTimeout(() => setDownloadHud(readDownloadHudState()), 500);
    }
  }, [downloadHud.active, downloadHud.appid, downloadHud.paused, downloadHud.title, showToast]);

  const cycleLibScope = useCallback(
    (dir: -1 | 1) => {
      if (cycleableScopes.length <= 1) return;
      const curIdx = cycleableScopes.indexOf(effectiveLibScope);
      const baseIdx = curIdx >= 0 ? curIdx : 0;
      const next = cycleableScopes[(baseIdx + dir + cycleableScopes.length) % cycleableScopes.length];
      cinderAudio.play("tab");
      setLibScope(next);
      setLibraryLimit(84);
      if (libScrollRef.current) libScrollRef.current.scrollTop = 0;
      window.setTimeout(() => {
        focusSelector(".bh-lib-grid .bh-sq-tile, .bh-lib-grid .bh-poster-tile", "#bh-lib-filter-btn");
      }, 60);
    },
    [cycleableScopes, effectiveLibScope, setLibScope, focusSelector]
  );

  // Controller & keyboard shortcuts
  const handleRootButtonDown = useCallback(
    (e: any) => {
      const btn = e?.detail?.button;
      if (anyModalOpen) return;
      if (activeLaunch?.active) {
        if (btn === GamepadButton.SECONDARY && activeLaunch.canSkipShaders) {
          cinderAudio.play("confirm");
          skipActiveLaunchShaders();
        }
        return;
      }
      if (downloadPeekOpen && downloadHud.active) {
        if (btn === GamepadButton.SECONDARY) {
          handleToggleDownloadPause();
          return;
        }
        if (btn === GamepadButton.OPTIONS) {
          return;
        }
      }
      if (btn === GamepadButton.BUMPER_LEFT) {
        goToSection(sectionIdx - 1);
      } else if (btn === GamepadButton.BUMPER_RIGHT) {
        goToSection(sectionIdx + 1);
      } else if (activeSection.id === "library" && btn === GamepadButton.TRIGGER_LEFT) {
        cycleLibScope(-1);
      } else if (activeSection.id === "library" && btn === GamepadButton.TRIGGER_RIGHT) {
        cycleLibScope(1);
      } else if (btn === GamepadButton.OPTIONS && activeFocusedGame) {
        setStoreGameId(activeFocusedGame.appid);
      } else if (btn === GamepadButton.SECONDARY) {
        if (activeSection.id === "library") {
          setFilterOpen(true);
        } else {
          goToSection(2);
        }
      } else if (btn === GamepadButton.START && activeFocusedGame) {
        setOptionsGameId(activeFocusedGame.appid);
      } else if (btn === GamepadButton.SELECT) {
        refreshVideoBackgrounds();
        refreshAmbienceTracks();
        setCustomizeOpen(true);
      }
    },
    [
      anyModalOpen,
      activeLaunch,
      downloadPeekOpen,
      downloadHud.active,
      handleToggleDownloadPause,
      goToSection,
      sectionIdx,
      activeFocusedGame,
      activeSection.id,
      cycleLibScope,
    ]
  );

  const handleGlobalCancel = useCallback((): boolean => {
    if (activeLaunch?.active && activeLaunch.taskName !== "Completed") {
      cinderAudio.play("back");
      cancelActiveLaunch();
      return true;
    }
    if (confirmRemoveGame) {
      setConfirmRemoveGame(null);
      restoreActiveFocus();
      return true;
    }
    if (anyModalOpen) {
      closeAllOverlays();
      restoreActiveFocus();
      return true;
    }
    if (downloadPeekOpen) {
      closeDownloadPeek();
      restoreActiveFocus();
      return true;
    }
    if (sectionIdx === 0 && homeLayer === "pinned") {
      exitPinnedLayer();
      return true;
    }
    if (sectionIdx !== 0) {
      goToSection(0);
      return true;
    }
    return false;
  }, [
    activeLaunch,
    confirmRemoveGame,
    anyModalOpen,
    downloadPeekOpen,
    closeDownloadPeek,
    closeAllOverlays,
    restoreActiveFocus,
    sectionIdx,
    homeLayer,
    exitPinnedLayer,
    goToSection,
  ]);

  const ctrlHud = useMemo(
    () => resolveControllerHud(telemetry, ownerDoc),
    [telemetry, ownerDoc, catalogVersion, ctrlVersion]
  );
  const activeCtrl = ctrlHud.controllers.find((c) => c.isActive) || ctrlHud.controllers[0] || null;
  const activeCtrlIconKind = activeCtrl?.iconKind || (ctrlHud.kind === "playstation" ? "ps5" : "xbox");
  const activeCtrlPct = activeCtrl?.batteryPct ?? ctrlHud.batteryPct;
  const activeCtrlCharging = Boolean(activeCtrl?.charging);
  const padStyle = resolvePadStyleFromSetting(settings.bladesPadStyle || "auto", ctrlHud.kind);

  // Sync spatial UI sound engine and seamless Lyria home ambience
  const activeAmbTrack = useMemo(
    () => ambienceTracks.find((t) => t.id === ambienceId) || null,
    [ambienceTracks, ambienceId]
  );
  const activeAmbUrl = activeAmbTrack?.path
    ? toLocalMediaUrl(activeAmbTrack.path, mediaPort, mediaToken)
    : "";

  useEffect(() => {
    cinderAudio.configure({
      pack: soundPack,
      sfxVol: sfxVolume,
      ambId: ambienceId,
      ambUrl: activeAmbUrl,
      ambVol: ambienceVolume,
      paused: Boolean(docHidden || runningApp || activeLaunch?.active),
      ducked: trailerAudioActive,
      deckSafeBack: isHandheld,
    });
  }, [soundPack, sfxVolume, ambienceId, activeAmbUrl, ambienceVolume, docHidden, runningApp, activeLaunch?.active, trailerAudioActive, isHandheld]);

  useEffect(() => {
    return () => {
      cinderAudio.pauseAmbience();
    };
  }, []);

  // Subtle focus tick when moving between games on Home, New, or Library
  const activeFocusAudioKey = `${sectionIdx}:${homeLayer}:${focusedHomeId}:${focusedPinnedId}:${focusedNewId}:${focusedLibId}`;
  const didMountAudioRef = useRef(false);
  useEffect(() => {
    if (!didMountAudioRef.current) {
      didMountAudioRef.current = true;
      return;
    }
    if (anyModalOpen || docHidden || runningApp || activeLaunch?.active) return;
    cinderAudio.play("focus");
  }, [activeFocusAudioKey]);

  // Modal open/close spatial cues
  const prevAnyModalRef = useRef(false);
  useEffect(() => {
    if (anyModalOpen !== prevAnyModalRef.current) {
      cinderAudio.play(anyModalOpen ? "modalOpen" : "modalClose");
      prevAnyModalRef.current = anyModalOpen;
    }
  }, [anyModalOpen]);

  // Download peek open/close spatial cues
  const prevDownloadPeekRef = useRef(false);
  useEffect(() => {
    if (downloadPeekOpen !== prevDownloadPeekRef.current) {
      if (!anyModalOpen) {
        cinderAudio.play(downloadPeekOpen ? "modalOpen" : "modalClose");
      }
      prevDownloadPeekRef.current = downloadPeekOpen;
    }
  }, [downloadPeekOpen, anyModalOpen]);

  // Optional Cinder Low-Battery Toast (replaces Controller Tools)
  const lowBatStageRef = useRef<0 | 1 | 2>(0);
  useEffect(() => {
    if (!lowBatteryToast) {
      lowBatStageRef.current = 0;
      return;
    }
    if (activeCtrlCharging || activeCtrlPct === null || activeCtrlPct === undefined) {
      if (activeCtrlCharging) lowBatStageRef.current = 0;
      return;
    }
    if (activeCtrlPct > 25) {
      lowBatStageRef.current = 0;
      return;
    }
    const ctrlName = activeCtrl?.name || "Controller";
    if (activeCtrlPct <= 10 && lowBatStageRef.current < 2) {
      lowBatStageRef.current = 2;
      cinderAudio.play("toast");
      showToast("Controller Battery Critical", undefined, undefined, {
        variant: "amber",
        subtitle: `${ctrlName} · ${activeCtrlPct}% remaining`,
      });
    } else if (activeCtrlPct <= 20 && lowBatStageRef.current < 1) {
      lowBatStageRef.current = 1;
      cinderAudio.play("toast");
      showToast("Controller Battery Low", undefined, undefined, {
        variant: "amber",
        subtitle: `${ctrlName} · ${activeCtrlPct}% remaining`,
      });
    }
  }, [lowBatteryToast, activeCtrlCharging, activeCtrlPct, activeCtrl?.name, showToast]);

  const activeVideoBg = pickVideoBg(videoBackgrounds, settings.customVideoPath);
  const activeVideoUrl = activeVideoBg?.videoPath
    ? toLocalMediaUrl(activeVideoBg.videoPath, mediaPort, mediaToken)
    : "";
  const activePosterUrl = activeVideoBg?.posterPath
    ? toLocalMediaUrl(activeVideoBg.posterPath, mediaPort, mediaToken)
    : "";
  const spotlightUrl = activeFocusedGame
    ? activeFocusedGame.heroCandidates[0] || activeFocusedGame.headerCandidates[0] || ""
    : "";

  const activeFilterCount =
    (effectiveLibPlatform !== "all" ? 1 : 0) +
    (libSort !== "recent" ? 1 : 0) +
    (libSearch.trim() ? 1 : 0);

  const optionsGame = optionsGameId !== null ? gameMap.get(optionsGameId) || null : null;
  const storeGame = storeGameId !== null ? gameMap.get(storeGameId) || null : null;

  const activeDownloadProgress = useMemo(() => {
    if (!downloadHud.active) return null;
    return {
      pct: downloadHud.pct,
      isAllocating: downloadHud.isAllocating,
      paused: downloadHud.paused,
    };
  }, [downloadHud.active, downloadHud.pct, downloadHud.isAllocating, downloadHud.paused]);

  const homeLayerRef = useRef(homeLayer);
  homeLayerRef.current = homeLayer;
  const homeLineupLenRef = useRef(homeLineup.length);
  homeLineupLenRef.current = homeLineup.length;
  const focusedHomeIdRef = useRef(focusedHomeId);
  focusedHomeIdRef.current = focusedHomeId;
  const focusedPinnedIdRef = useRef(focusedPinnedId);
  focusedPinnedIdRef.current = focusedPinnedId;
  const focusedLibIdRef = useRef(focusedLibId);
  focusedLibIdRef.current = focusedLibId;
  const filteredLibLenRef = useRef(filteredLibrary.length);
  filteredLibLenRef.current = filteredLibrary.length;
  const libraryLimitRef = useRef(libraryLimit);
  libraryLimitRef.current = libraryLimit;
  const handlePrimaryActionRef = useRef(handlePrimaryAction);
  handlePrimaryActionRef.current = handlePrimaryAction;
  const scrollHomeTileRef = useRef(scrollHomeTileCleanly);
  scrollHomeTileRef.current = scrollHomeTileCleanly;
  const scrollLibTileRef = useRef(scrollLibTileCleanly);
  scrollLibTileRef.current = scrollLibTileCleanly;

  const lastHomeFocusEvRef = useRef<{ appid: number; ts: number }>({ appid: 0, ts: 0 });
  const lastLibFocusEvRef = useRef<{ appid: number; ts: number }>({ appid: 0, ts: 0 });

  const handleHomeTileFocus = useCallback((game: BladesGame, index: number, el: HTMLElement | null) => {
    const now = performance.now();
    if (lastHomeFocusEvRef.current.appid === game.appid && now - lastHomeFocusEvRef.current.ts < 60) {
      return;
    }
    lastHomeFocusEvRef.current = { appid: game.appid, ts: now };
    if (homeLayerRef.current === "pinned") setFocusedPinnedId(game.appid);
    else setFocusedHomeId(game.appid);
    scrollHomeTileRef.current(el, index, homeLineupLenRef.current);
  }, []);

  const handleHomeTileActivate = useCallback((game: BladesGame) => {
    const activeId =
      homeLayerRef.current === "pinned" ? focusedPinnedIdRef.current : focusedHomeIdRef.current;
    if (activeId === game.appid) handlePrimaryActionRef.current(game);
    else if (homeLayerRef.current === "pinned") setFocusedPinnedId(game.appid);
    else setFocusedHomeId(game.appid);
  }, []);

  const handleLibTileFocus = useCallback((game: BladesGame, index: number, el: HTMLElement | null) => {
    const now = performance.now();
    if (lastLibFocusEvRef.current.appid === game.appid && now - lastLibFocusEvRef.current.ts < 60) {
      return;
    }
    lastLibFocusEvRef.current = { appid: game.appid, ts: now };
    setFocusedLibId(game.appid);
    scrollLibTileRef.current(el, index);
    if (index >= libraryLimitRef.current - 24 && filteredLibLenRef.current > libraryLimitRef.current) {
      setLibraryLimit((n) => Math.max(n, index + 84));
    }
  }, []);

  const handleLibTileActivate = useCallback((game: BladesGame) => {
    if (focusedLibIdRef.current === game.appid) handlePrimaryActionRef.current(game);
    else setFocusedLibId(game.appid);
  }, []);

  const focusTopBar = useCallback(() => {
    focusSelector("#bh-download-btn", "#bh-search-btn");
    return true;
  }, [focusSelector]);

  const handleLibTopRowUp = useCallback(() => {
    focusSelector("#bh-lib-filter-btn", "#bh-search-btn");
    return true;
  }, [focusSelector]);

  const focusActiveContent = useCallback(() => {
    restoreActiveFocus();
    return true;
  }, [restoreActiveFocus]);

  const primaryLabel = (g: BladesGame | null) => {
    if (!g) return "Play";
    if (runningApp?.appid === g.appid) return "Resume";
    if (g.needsUpdate) return "Update";
    return g.installed ? "Play" : "Install";
  };

  const hasPrev = sectionIdx > 0;
  const hasNext = sectionIdx < SECTIONS.length - 1;
  const pausedBackdrop = docHidden || Boolean(activeLaunch?.active);

  const scopeNames: Record<LibScopeV8, string> = {
    all: "All Games",
    installed: "Installed",
    favorites: "Favorites",
    finish: "Finish",
    custom: customShelfLabel || "Custom",
    emulators: "Emulators",
    dismissed: "Dismissed",
  };
  const sortLabels: Record<LibSortV8, string> = {
    recent: "Recent",
    alpha: "A-Z",
    hours: "Hours",
    size: "Size",
  };
  const filterSummaryParts: string[] = [];
  if (libSort !== "recent") filterSummaryParts.push(sortLabels[libSort]);
  if (effectiveLibPlatform !== "all") filterSummaryParts.push(effectiveLibPlatform);
  if (libSearch.trim()) filterSummaryParts.push(`"${libSearch.trim()}"`);

  return (
    <div ref={rootHostRef}>
      <Focusable
        className="bh-root"
        noFocusRing
        data-section={activeSection.id}
        data-focus-style={focusStyle}
        data-blade-mode={bladeMode}
        data-viewport={isHandheld ? "handheld" : "tv"}
        data-hide-footer={hideSteamFooter ? "true" : "false"}
        onButtonDown={handleRootButtonDown}
        onCancel={handleGlobalCancel}
        onGamepadDirection={() => {
          if (!anyModalOpen && !isSteamOverlayOrMenuOpen(ownerDoc)) {
            const cur = rootHostRef.current?.querySelector<HTMLElement>(".gpfocus");
            if (!cur || !cur.matches(INTERACTIVE_LEAF_SELECTOR)) {
              restoreActiveFocus();
              return true;
            }
          }
          return false;
        }}
      >
        <style>{BLADES_HOME_CSS}</style>
        {hideSteamFooter ? (
          <style>{`._7byyHZsSfW4-, div[style*="z-index: 7002"][style*="bottom: 0px"] { display: none !important; }`}</style>
        ) : null}

        <LavaBackdrop
          bgId={bgId}
          sectionId={activeSection.id}
          lavaSpeed={lavaSpeed}
          accentHex={activeFocusedGame?.accent || "#5aa3f0"}
          spotlightUrl={spotlightUrl}
          videoUrl={activeVideoUrl}
          posterUrl={activePosterUrl}
          paused={pausedBackdrop}
        />

        {/* Calm Top Bar */}
        <Focusable className="bh-topbar" flow-children="row" noFocusRing>
          <Focusable className="bh-top-left" flow-children="row" noFocusRing>
            {unseenCount > 0 ? (
              <Focusable
                className="bh-top-chip bh-family-chip"
                noFocusRing
                role="button"
                aria-label={`${unseenCount} new arrivals`}
                onActivate={() => goToSection(1)}
                onClick={() => goToSection(1)}
                onGamepadDirection={(ev: any) =>
                  ev.detail.button === GamepadButton.DIR_DOWN ? focusActiveContent() : false
                }
              >
                <span className="bh-family-dot" />
                <span>New</span>
                <span className="bh-family-count">{unseenCount}</span>
              </Focusable>
            ) : null}
          </Focusable>

          <Focusable className="bh-top-right" flow-children="row" noFocusRing>
            {downloadHud.active ? (
              <div
                ref={downloadWrapRef}
                className="bh-download-wrap"
                onMouseLeave={() => {
                  if (!downloadWrapRef.current?.querySelector(".gpfocus")) {
                    closeDownloadPeek();
                  }
                }}
              >
                <Focusable
                  id="bh-download-btn"
                  className="bh-download-pill"
                  noFocusRing
                  role="button"
                  aria-label={
                    downloadHud.isAllocating
                      ? `${downloadHud.title}, allocating disk space`
                      : downloadHud.paused
                      ? `${downloadHud.title}, paused`
                      : `${downloadHud.title}, ${downloadHud.pct}%`
                  }
                  onFocus={() => {
                    setDownloadPeekOpen(true);
                    setDownloadPeekFocusedRow(null);
                  }}
                  onGamepadFocus={() => {
                    setDownloadPeekOpen(true);
                    setDownloadPeekFocusedRow(null);
                  }}
                  onMouseEnter={() => {
                    setDownloadPeekOpen(true);
                    setDownloadPeekFocusedRow(null);
                  }}
                  onBlur={() => {
                    window.setTimeout(() => {
                      const wrap = downloadWrapRef.current;
                      if (
                        !wrap?.querySelector(".gpfocus") &&
                        !wrap?.contains(ownerDoc.activeElement)
                      ) {
                        closeDownloadPeek();
                      }
                    }, 20);
                  }}
                  onGamepadBlur={() => {
                    window.setTimeout(() => {
                      const wrap = downloadWrapRef.current;
                      if (
                        !wrap?.querySelector(".gpfocus") &&
                        !wrap?.contains(ownerDoc.activeElement)
                      ) {
                        closeDownloadPeek();
                      }
                    }, 20);
                  }}
                  onActivate={() => {
                    closeDownloadPeek();
                    openSteamDownloadsPage();
                  }}
                  onClick={() => {
                    closeDownloadPeek();
                    openSteamDownloadsPage();
                  }}
                  onGamepadDirection={(ev: any) => {
                    const dir = ev?.detail?.button;
                    if (dir === GamepadButton.DIR_DOWN) {
                      if (downloadHud.queuedItems.length > 0) {
                        focusSelector(".bh-dl-peek-q-btn");
                        return true;
                      }
                      closeDownloadPeek();
                      return focusActiveContent();
                    }
                    if (dir === GamepadButton.DIR_RIGHT) {
                      closeDownloadPeek();
                      focusSelector("#bh-search-btn", "#bh-customize-btn");
                      return true;
                    }
                    if (dir === GamepadButton.DIR_LEFT) {
                      closeDownloadPeek();
                      return focusActiveContent();
                    }
                    if (dir === GamepadButton.DIR_UP) {
                      return true;
                    }
                    return false;
                  }}
                >
                  <DownloadIcon size={13} />
                  <span className="bh-download-label">{downloadHud.title}</span>
                  {downloadHud.isAllocating ? (
                    <>
                      <div className="bh-download-track is-indeterminate">
                        <div className="bh-download-fill" />
                      </div>
                      <span className="bh-download-pct">{downloadHud.stateLabel || "Allocating"}</span>
                    </>
                  ) : downloadHud.stateLabel === "Pausing" ? (
                    <>
                      <div className="bh-download-track">
                        <div
                          className="bh-download-fill is-paused"
                          style={{ width: `${downloadHud.pct}%` }}
                        />
                      </div>
                      <span className="bh-download-pct">Pausing</span>
                    </>
                  ) : downloadHud.paused ? (
                    <>
                      <div className="bh-download-track">
                        <div
                          className="bh-download-fill is-paused"
                          style={{ width: `${downloadHud.pct}%` }}
                        />
                      </div>
                      <span className="bh-download-pct">Paused</span>
                    </>
                  ) : (
                    <>
                      <div className="bh-download-track">
                        <div
                          className="bh-download-fill"
                          style={{ width: `${downloadHud.pct}%` }}
                        />
                      </div>
                      <span className="bh-download-pct">{downloadHud.pct}%</span>
                    </>
                  )}
                  {downloadHud.queuedItems.length > 0 ? (
                    <span className="bh-download-queue-badge">
                      +{downloadHud.queuedItems.length}
                    </span>
                  ) : null}
                </Focusable>

                {downloadPeekOpen && !anyModalOpen ? (
                  <div className="bh-download-peek" role="status" aria-live="polite">
                    <div className="bh-dl-peek-metrics">
                      <div className="bh-dl-peek-stat">
                        <span className="bh-dl-peek-k">Network</span>
                        <span className="bh-dl-peek-v">{formatTransferRate(downloadHud.netBps)}</span>
                      </div>
                      <div className="bh-dl-peek-stat">
                        <span className="bh-dl-peek-k">Disk</span>
                        <span className="bh-dl-peek-v">{formatTransferRate(downloadHud.diskBps)}</span>
                      </div>
                      <div className="bh-dl-peek-stat">
                        <span className="bh-dl-peek-k">Remaining</span>
                        <span className="bh-dl-peek-v">
                          {downloadHud.paused
                            ? "Paused"
                            : downloadHud.stateLabel === "Pausing"
                            ? "Pausing"
                            : downloadHud.isAllocating
                            ? downloadHud.stateLabel || "Allocating"
                            : formatEtaDuration(downloadHud.etaSec)}
                        </span>
                      </div>
                    </div>
                    {downloadHud.queuedItems.length > 0 ? (
                      <Focusable className="bh-dl-peek-queue" flow-children="column" noFocusRing>
                        <span className="bh-dl-peek-q-head">Up next</span>
                        {downloadHud.queuedItems.slice(0, 3).map((item, idx) => {
                          const rowCount = Math.min(3, downloadHud.queuedItems.length);
                          const promote = () => {
                            if (prioritizeQueuedDownload(item.appid)) {
                              showToast(`Downloading ${item.title} now`);
                              window.setTimeout(() => setDownloadHud(readDownloadHudState()), 220);
                              window.setTimeout(() => setDownloadHud(readDownloadHudState()), 700);
                              setDownloadPeekFocusedRow(null);
                              focusSelector("#bh-download-btn");
                            }
                          };
                          return (
                            <Focusable
                              key={item.appid}
                              className="bh-dl-peek-q-btn"
                              noFocusRing
                              role="button"
                              aria-label={`Download ${item.title} now`}
                              onFocus={() => {
                                setDownloadPeekOpen(true);
                                setDownloadPeekFocusedRow(item.appid);
                              }}
                              onGamepadFocus={() => {
                                setDownloadPeekOpen(true);
                                setDownloadPeekFocusedRow(item.appid);
                              }}
                              onMouseEnter={() => {
                                setDownloadPeekOpen(true);
                                setDownloadPeekFocusedRow(item.appid);
                              }}
                              onBlur={() => {
                                window.setTimeout(() => {
                                  const wrap = downloadWrapRef.current;
                                  if (
                                    !wrap?.querySelector(".gpfocus") &&
                                    !wrap?.contains(ownerDoc.activeElement)
                                  ) {
                                    closeDownloadPeek();
                                  }
                                }, 20);
                              }}
                              onActivate={promote}
                              onClick={promote}
                              onGamepadDirection={(ev: any) => {
                                const dir = ev?.detail?.button;
                                if (dir === GamepadButton.DIR_UP && idx === 0) {
                                  setDownloadPeekFocusedRow(null);
                                  focusSelector("#bh-download-btn");
                                  return true;
                                }
                                if (dir === GamepadButton.DIR_DOWN && idx === rowCount - 1) {
                                  closeDownloadPeek();
                                  return focusActiveContent();
                                }
                                if (dir === GamepadButton.DIR_LEFT || dir === GamepadButton.DIR_RIGHT) {
                                  return true;
                                }
                                return false;
                              }}
                            >
                              <span className="bh-dl-peek-q-badge">{idx + 1}</span>
                              <span className="bh-dl-peek-q-title">{item.title}</span>
                              {downloadPeekFocusedRow === item.appid ? (
                                <span className="bh-dl-peek-q-act">Prioritize</span>
                              ) : null}
                            </Focusable>
                          );
                        })}
                        {downloadHud.queuedItems.length > 3 ? (
                          <span className="bh-dl-peek-q-more">
                            +{downloadHud.queuedItems.length - 3} more
                          </span>
                        ) : null}
                      </Focusable>
                    ) : null}
                    <div className="bh-dl-peek-foot">
                      <span className="bh-dl-peek-hint">
                        <PadGlyph type="south" padStyle={padStyle} tone="light" />
                        <span>{downloadPeekFocusedRow !== null ? "Download now" : "Downloads"}</span>
                      </span>
                      <span className="bh-dl-peek-hint">
                        <PadGlyph type="west" padStyle={padStyle} tone="light" />
                        <span>{downloadHud.paused ? "Resume" : "Pause"}</span>
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <Focusable
              id="bh-search-btn"
              className="bh-top-icon-btn"
              noFocusRing
              role="button"
              aria-label="Search library"
              onActivate={() => {
                setSectionIdx(2);
                window.setTimeout(() => setSearchOpen(true), 120);
              }}
              onClick={() => {
                setSectionIdx(2);
                window.setTimeout(() => setSearchOpen(true), 120);
              }}
              onGamepadDirection={(ev: any) =>
                ev.detail.button === GamepadButton.DIR_DOWN ? focusActiveContent() : false
              }
            >
              <SearchIcon size={15} />
            </Focusable>

            <Focusable
              id="bh-customize-btn"
              className="bh-top-icon-btn"
              noFocusRing
              role="button"
              aria-label="Customize home screen"
              onActivate={() => {
                refreshVideoBackgrounds();
                refreshAmbienceTracks();
                setCustomizeOpen(true);
              }}
              onClick={() => {
                refreshVideoBackgrounds();
                refreshAmbienceTracks();
                setCustomizeOpen(true);
              }}
              onGamepadDirection={(ev: any) =>
                ev.detail.button === GamepadButton.DIR_DOWN ? focusActiveContent() : false
              }
            >
              <SlidersIcon size={15} />
            </Focusable>

            {ctrlHud.connected ? (
              <div
                className={`bh-status-pill${activeCtrlCharging ? " is-charging" : ""}`}
                aria-label={
                  activeCtrlCharging
                    ? `${activeCtrl?.shortName || "Controller"} charging${activeCtrlPct !== null ? `, ${activeCtrlPct}%` : ""}`
                    : `${activeCtrl?.shortName || "Controller"} battery`
                }
              >
                <ControllerStatusIcon iconKind={activeCtrlIconKind} size={16} />
                <span>{activeCtrlPct !== null ? `${activeCtrlPct}%` : "Pad"}</span>
                {activeCtrlCharging ? <BoltIcon size={11} className="bh-bolt-icon" /> : null}
              </div>
            ) : null}

            <span className="bh-clock">{clockText}</span>
          </Focusable>
        </Focusable>

        {/* Bounded 3-Blade Accordion Stage */}
        <div className="bh-stage">
          <div className="bh-shell">
            <div className={`bh-edge-slot bh-edge-left${hasPrev ? "" : " is-collapsed"}`}>
              <button
                type="button"
                className="bh-edge-btn"
                aria-label={hasPrev ? SECTIONS[sectionIdx - 1].label : undefined}
                onClick={() => goToSection(sectionIdx - 1)}
              >
                <span className="bh-edge-label">{hasPrev ? SECTIONS[sectionIdx - 1].label : ""}</span>
              </button>
            </div>

            <div ref={viewportRef} className="bh-viewport">
              <div
                ref={trackRef}
                className="bh-track"
                style={
                  bladeMode === "glide"
                    ? { transform: `translate3d(-${sectionIdx * 100}%, 0, 0)` }
                    : undefined
                }
              >
                {/* Blade 0: Home (Running -> Recently Played, Down for Pinned) */}
                <section
                  className={`bh-pane${sectionIdx === 0 ? " is-active" : sectionIdx > 0 ? " is-before" : " is-after"}`}
                  data-sec-id="home"
                  aria-hidden={sectionIdx !== 0}
                >
                  {homeLayer === "pinned" ? (
                    <div className="bh-home-pinned-header">
                      <h1 className="bh-sb-title">Pinned</h1>
                      <div className="bh-sb-submeta">
                        {pinnedLineup.length} {pinnedLineup.length === 1 ? "game" : "games"} · Up for Recent
                      </div>
                    </div>
                  ) : null}
                  <div className="bh-pane-body">
                    <div className="bh-hero-band bh-parallax-body">
                      <HeroArtBuffer game={focusedHomeGame} className="bh-backdrop-art" />
                      {focusedHomeGame ? (
                        <div className="bh-hero-copy">
                          <div className="bh-hero-logo-slot">
                            <HeroLogoOrTitle game={focusedHomeGame} />
                          </div>
                          <div className="bh-hero-meta-line">
                            {runningApp?.appid === focusedHomeGame.appid ? (
                              <span className="bh-hero-meta-running">Running · </span>
                            ) : null}
                            {formatHeroMeta(focusedHomeGame, false)}
                          </div>
                          <Focusable
                            className="bh-hero-cta-row"
                            flow-children="row"
                            noFocusRing
                            {...({
                              onMoveDown: () => {
                                focusActiveContent();
                                return true;
                              },
                              onMoveLeft: () => true,
                              onMoveRight: () => true,
                            } as any)}
                          >
                            <Focusable
                              className="bh-cta"
                              noFocusRing
                              role="button"
                              onActivate={() => handlePrimaryAction(focusedHomeGame)}
                              onClick={() => handlePrimaryAction(focusedHomeGame)}
                              onGamepadDirection={(ev: any) =>
                                ev.detail.button === GamepadButton.DIR_UP ? focusTopBar() : false
                              }
                            >
                              <PadGlyph type="south" padStyle={padStyle} tone="dark" />
                              <span>{primaryLabel(focusedHomeGame)}</span>
                            </Focusable>
                            <Focusable
                              className="bh-glass-btn"
                              noFocusRing
                              role="button"
                              onActivate={() => setStoreGameId(focusedHomeGame.appid)}
                              onClick={() => setStoreGameId(focusedHomeGame.appid)}
                              onGamepadDirection={(ev: any) =>
                                ev.detail.button === GamepadButton.DIR_UP ? focusTopBar() : false
                              }
                            >
                              <PadGlyph type="north" padStyle={padStyle} tone="light" />
                              <span>{focusedHomeGame.isNonSteam ? "Game Info" : "Store"}</span>
                            </Focusable>
                            <Focusable
                              className="bh-glass-btn"
                              noFocusRing
                              role="button"
                              onActivate={() => setOptionsGameId(focusedHomeGame.appid)}
                              onClick={() => setOptionsGameId(focusedHomeGame.appid)}
                              onGamepadDirection={(ev: any) =>
                                ev.detail.button === GamepadButton.DIR_UP ? focusTopBar() : false
                              }
                            >
                              <PadGlyph type="menu" padStyle={padStyle} tone="light" />
                              <span>Options</span>
                            </Focusable>
                          </Focusable>
                        </div>
                      ) : null}
                    </div>

                    <div ref={homeRowRef} className="bh-home-rail-stage">
                      {homeLayer === "pinned" && pinnedLineup.length === 0 ? (
                        <div className="bh-home-row is-layer-enter" data-layer="pinned">
                          <Focusable
                            id="bh-pinned-empty-btn"
                            className="bh-pinned-empty-btn"
                            noFocusRing
                            role="button"
                            onActivate={exitPinnedLayer}
                            onClick={exitPinnedLayer}
                            {...({
                              onMoveUp: () => {
                                exitPinnedLayer();
                                return true;
                              },
                              onMoveDown: () => true,
                              onMoveLeft: () => true,
                              onMoveRight: () => true,
                            } as any)}
                          >
                            <PinIcon size={14} />
                            <span>No pinned games yet · Press Menu on any game to pin</span>
                          </Focusable>
                        </div>
                      ) : (
                        <div
                          ref={homeRowScrollRef}
                          className="bh-home-row-scroll"
                          data-fade-left="false"
                          data-fade-right="false"
                          onScroll={(e) => syncHorizontalFades(e.currentTarget)}
                        >
                          <Focusable
                            key={homeLayer}
                            className="bh-home-row is-layer-enter"
                            data-layer={homeLayer}
                            data-wide-size={homeWideSize}
                            flow-children="row"
                            noFocusRing
                            {...({
                              onMoveDown: () => {
                                if (homeLayer === "recent") enterPinnedLayer();
                                return true;
                              },
                              onMoveLeft: () => true,
                              onMoveRight: () => true,
                              onMoveUp: () => {
                                if (homeLayer === "pinned") exitPinnedLayer();
                                else focusSelector('.bh-pane[data-sec-id="home"] .bh-hero-cta-row .bh-cta', "#bh-search-btn");
                                return true;
                              },
                            } as any)}
                          >
                            {homeLineup.map((g, idx) => {
                              const activeId = homeLayer === "pinned" ? focusedPinnedId : focusedHomeId;
                              return (
                                <GameTile
                                  key={`${homeLayer}-${g.appid}`}
                                  game={g}
                                  index={idx}
                                  mode={homeTileMode}
                                  focused={sectionIdx === 0 && g.appid === activeId}
                                  isRunning={runningApp?.appid === g.appid}
                                  isPinned={pinnedSet.has(g.appid)}
                                  inFinish={finishSet.has(g.appid)}
                                  isQueued={queuedSet.has(g.appid)}
                                  downloadProgress={
                                    downloadHud.active && downloadHud.appid === g.appid
                                      ? activeDownloadProgress
                                      : null
                                  }
                                  preferredOnMount={homeLayer === "recent" && idx === 0 && sectionIdx === 0}
                                  onFocusTile={handleHomeTileFocus}
                                  onActivateTile={handleHomeTileActivate}
                                />
                              );
                            })}
                          </Focusable>
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {/* Blade 1: New Games (Family shares, recent purchases, newly added non-Steam) */}
                <section
                  className={`bh-pane${sectionIdx === 1 ? " is-active" : sectionIdx > 1 ? " is-before" : " is-after"}`}
                  data-sec-id="family"
                  aria-hidden={sectionIdx !== 1}
                >
                  <div className="bh-sb-header-row">
                    <div className="bh-sb-header-left">
                      <h1 className="bh-sb-title">New Games</h1>
                      <div className="bh-sb-submeta">
                        {newArrivals.length > 0
                          ? `${Math.max(1, newArrivals.findIndex((g) => g.appid === focusedNewGame?.appid) + 1)} of ${newArrivals.length}`
                          : "Family shares, new purchases, and newly added games"}
                      </div>
                    </div>
                  </div>

                  <div className="bh-pane-body">
                    {newArrivals.length === 0 ? (
                      <div className="bh-new-empty">
                        <div>All caught up. No unplayed arrivals from the last 14 days.</div>
                      </div>
                    ) : (
                      <div className="bh-new-layout bh-parallax-body">
                        <div className="bh-new-spotlight">
                          <HeroArtBuffer
                            game={focusedNewGame}
                            overrideSrc={
                              newSpotlightDetails?.ok &&
                              newSpotlightDetails.appid === focusedNewGame?.appid &&
                              newSpotlightDetails.screenshots?.[0]?.full
                                ? newSpotlightDetails.screenshots[0].full
                                : focusedNewGame?.headerCandidates[0] &&
                                  focusedNewGame.headerCandidates[0] !== focusedNewGame.heroCandidates[0]
                                ? focusedNewGame.headerCandidates[0]
                                : undefined
                            }
                            className="bh-new-hero-art"
                            showMonogram
                          />
                          {focusedNewGame ? (
                            <div className="bh-hero-copy" style={{ maxWidth: "100%" }}>
                              <div className="bh-fam-source-tag">{formatArrivalMeta(focusedNewGame)}</div>
                              <div className="bh-hero-logo-slot">
                                <HeroLogoOrTitle game={focusedNewGame} />
                              </div>
                              <div className="bh-hero-meta-line">
                                {(() => {
                                  const metaParts: string[] = [];
                                  if (newSpotlightDetails?.ok && !focusedNewGame.isNonSteam) {
                                    if (newSpotlightDetails.genres?.[0]) metaParts.push(newSpotlightDetails.genres[0]);
                                    if (typeof newSpotlightDetails.reviewPct === "number") {
                                      metaParts.push(`${newSpotlightDetails.reviewPct}% Positive`);
                                    }
                                  }
                                  metaParts.push(formatHeroMeta(focusedNewGame, false));
                                  return metaParts.join(" · ");
                                })()}
                              </div>
                              {newSpotlightDetails?.shortDescription || focusedNewGame.isNonSteam ? (
                                <p className="bh-hero-hook">
                                  {focusedNewGame.isNonSteam
                                    ? `Runs via ${focusedNewGame.runtime}. Ready to play straight from Home.`
                                    : newSpotlightDetails?.shortDescription}
                                </p>
                              ) : null}
                              <Focusable
                                className="bh-hero-cta-row"
                                flow-children="row"
                                noFocusRing
                                {...({
                                  onMoveDown: () => {
                                    focusActiveContent();
                                    return true;
                                  },
                                  onMoveLeft: () => true,
                                  onMoveRight: () => true,
                                } as any)}
                              >
                                <Focusable
                                  className="bh-cta"
                                  noFocusRing
                                  role="button"
                                  onActivate={() => handlePrimaryAction(focusedNewGame)}
                                  onClick={() => handlePrimaryAction(focusedNewGame)}
                                  onGamepadDirection={(ev: any) =>
                                    ev.detail.button === GamepadButton.DIR_UP ? focusTopBar() : false
                                  }
                                >
                                  <PadGlyph type="south" padStyle={padStyle} tone="dark" />
                                  <span>{primaryLabel(focusedNewGame)}</span>
                                </Focusable>
                                <Focusable
                                  className="bh-glass-btn"
                                  noFocusRing
                                  role="button"
                                  onActivate={() => setStoreGameId(focusedNewGame.appid)}
                                  onClick={() => setStoreGameId(focusedNewGame.appid)}
                                  onGamepadDirection={(ev: any) =>
                                    ev.detail.button === GamepadButton.DIR_UP ? focusTopBar() : false
                                  }
                                >
                                  <PadGlyph type="north" padStyle={padStyle} tone="light" />
                                  <span>{focusedNewGame.isNonSteam ? "Game Info" : "Store"}</span>
                                </Focusable>
                                <Focusable
                                  className="bh-glass-btn"
                                  noFocusRing
                                  role="button"
                                  onActivate={() => setOptionsGameId(focusedNewGame.appid)}
                                  onClick={() => setOptionsGameId(focusedNewGame.appid)}
                                  onGamepadDirection={(ev: any) =>
                                    ev.detail.button === GamepadButton.DIR_UP ? focusTopBar() : false
                                  }
                                >
                                  <PadGlyph type="menu" padStyle={padStyle} tone="light" />
                                  <span>Options</span>
                                </Focusable>
                              </Focusable>
                            </div>
                          ) : null}
                        </div>

                        <div
                          ref={newScrollRef}
                          className="bh-new-sel-scroll"
                          data-fade-left="false"
                          data-fade-right="false"
                          onScroll={(e) => syncHorizontalFades(e.currentTarget)}
                        >
                          <Focusable
                            className="bh-new-sel-track"
                            flow-children="row"
                            noFocusRing
                            {...({
                              onMoveDown: () => true,
                              onMoveLeft: () => true,
                              onMoveRight: () => true,
                              onMoveUp: () => {
                                focusSelector('.bh-pane[data-sec-id="family"] .bh-hero-cta-row .bh-cta', "#bh-search-btn");
                                return true;
                              },
                            } as any)}
                          >
                            {newArrivals.map((g, idx) => {
                              const thumb =
                                g.heroCandidates[0] || g.headerCandidates[0] || g.posterCandidates[0] || "";
                              const unseen = !localSeenIds.has(g.appid);
                              return (
                                <Focusable
                                  key={g.appid}
                                  className={`bh-sel-card${g.appid === focusedNewGame?.appid ? " is-focused" : ""}`}
                                  noFocusRing
                                  data-appid={g.appid}
                                  role="button"
                                  style={{ ["--game-accent" as string]: g.accent }}
                                  onGamepadFocus={(ev: any) => {
                                    setFocusedNewId(g.appid);
                                    scrollNewCardCleanly(ev?.currentTarget as HTMLElement | null, idx, newArrivals.length);
                                  }}
                                  onFocus={(ev: any) => {
                                    setFocusedNewId(g.appid);
                                    scrollNewCardCleanly(ev?.currentTarget as HTMLElement | null, idx, newArrivals.length);
                                  }}
                                  onActivate={() => {
                                    if (focusedNewGame?.appid === g.appid) handlePrimaryAction(g);
                                    else setFocusedNewId(g.appid);
                                  }}
                                  onClick={() => {
                                    if (focusedNewGame?.appid === g.appid) handlePrimaryAction(g);
                                    else setFocusedNewId(g.appid);
                                  }}
                                >
                                  <div className="bh-card-clip" style={{ background: g.fallbackGradient }}>
                                    {thumb ? <img src={thumb} alt="" loading="lazy" /> : null}
                                    <div className="bh-sel-scrim" />
                                  </div>
                                  <div className="bh-sel-copy">
                                    <span className="bh-sel-meta">
                                      {unseen ? <span className="bh-unseen-dot" aria-hidden="true" /> : null}
                                      {formatArrivalMeta(g)}
                                    </span>
                                    <span className="bh-sel-title">{g.title}</span>
                                  </div>
                                </Focusable>
                              );
                            })}
                          </Focusable>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* Blade 2: Library (Art-first, zero captions, edge-aware fades) */}
                <section
                  className={`bh-pane${sectionIdx === 2 ? " is-active" : sectionIdx > 2 ? " is-before" : " is-after"}`}
                  data-sec-id="library"
                  aria-hidden={sectionIdx !== 2}
                >
                  <div className="bh-sb-header-row">
                    <div className="bh-sb-header-left">
                      <h1 className="bh-sb-title">Library</h1>
                      <div className="bh-sb-submeta">
                        {filteredLibrary.length} {filteredLibrary.length === 1 ? "game" : "games"}
                      </div>
                    </div>

                    <Focusable className="bh-sb-head-right" flow-children="row" noFocusRing>
                      {cycleableScopes.length > 1 ? (
                        <div className="bh-lib-scope-hint" aria-label={`Collection: ${scopeNames[effectiveLibScope]}`}>
                          <button
                            type="button"
                            className="bh-lib-scope-step"
                            tabIndex={-1}
                            aria-label="Previous collection"
                            onClick={() => cycleLibScope(-1)}
                          >
                            <PadGlyph type="lt" padStyle={padStyle} tone="light" />
                          </button>
                          <span className="bh-lib-scope-name">{scopeNames[effectiveLibScope]}</span>
                          <button
                            type="button"
                            className="bh-lib-scope-step"
                            tabIndex={-1}
                            aria-label="Next collection"
                            onClick={() => cycleLibScope(1)}
                          >
                            <PadGlyph type="rt" padStyle={padStyle} tone="light" />
                          </button>
                        </div>
                      ) : null}
                      <Focusable
                        id="bh-lib-filter-btn"
                        className={`bh-circle-icon-btn${activeFilterCount > 0 ? " is-pill" : ""}`}
                        noFocusRing
                        role="button"
                        aria-label={
                          activeFilterCount > 0
                            ? `Filter and sort library (${filterSummaryParts.join(", ")})`
                            : "Filter and sort library"
                        }
                        onActivate={() => setFilterOpen(true)}
                        onClick={() => setFilterOpen(true)}
                        onGamepadDirection={(ev: any) =>
                          ev.detail.button === GamepadButton.DIR_UP ? focusTopBar() : false
                        }
                      >
                        <FilterIcon size={14} />
                        {activeFilterCount > 0 ? (
                          <span className="bh-lib-filter-label">
                            {filterSummaryParts.join(" · ")}
                          </span>
                        ) : null}
                      </Focusable>
                    </Focusable>
                  </div>

                  <div className="bh-lib-wrap">
                    <div
                      ref={libScrollRef}
                      className="bh-lib-scroll"
                      data-fade-top="false"
                      data-fade-bottom="false"
                      onScroll={(e) => syncLibraryFades(e.currentTarget)}
                    >
                      <Focusable
                        className="bh-lib-grid"
                        data-size={libSize}
                        data-aspect={libTileMode}
                        flow-children="grid"
                        noFocusRing
                        {...({
                          onMoveDown: () => true,
                          onMoveLeft: () => true,
                          onMoveRight: () => true,
                        } as any)}
                      >
                        {filteredLibrary.length === 0 ? (
                          <div className="bh-lib-empty">No games match your current filters.</div>
                        ) : (
                          filteredLibrary.slice(0, libraryLimit).map((g, idx) => (
                            <GameTile
                              key={g.appid}
                              game={g}
                              index={idx}
                              mode={libTileMode}
                              focused={sectionIdx === 2 && g.appid === focusedLibId}
                              isRunning={runningApp?.appid === g.appid}
                              isPinned={pinnedSet.has(g.appid)}
                              inFinish={finishSet.has(g.appid)}
                              isQueued={queuedSet.has(g.appid)}
                              downloadProgress={
                                downloadHud.active && downloadHud.appid === g.appid
                                  ? activeDownloadProgress
                                  : null
                              }
                              onFocusTile={handleLibTileFocus}
                              onActivateTile={handleLibTileActivate}
                              onMoveUp={idx < libCols ? handleLibTopRowUp : undefined}
                            />
                          ))
                        )}
                      </Focusable>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            <div className={`bh-edge-slot bh-edge-right${hasNext ? "" : " is-collapsed"}`}>
              <button
                type="button"
                className="bh-edge-btn"
                aria-label={hasNext ? SECTIONS[sectionIdx + 1].label : undefined}
                onClick={() => goToSection(sectionIdx + 1)}
              >
                <span className="bh-edge-label">{hasNext ? SECTIONS[sectionIdx + 1].label : ""}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Controller Legend Bar */}
        <footer className="bh-legend">
          <div className="bh-legend-left">
            {activeFocusedGame ? activeFocusedGame.title : ""}
            {activeFocusedGame && downloadHud.active && downloadHud.appid === activeFocusedGame.appid
              ? ` · ${
                  downloadHud.isAllocating
                    ? "Allocating"
                    : downloadHud.paused
                    ? "Paused"
                    : `Downloading ${downloadHud.pct}%`
                }`
              : activeFocusedGame && queuedSet.has(activeFocusedGame.appid)
              ? " · Queued"
              : ""}
          </div>
          <div className="bh-legend-right">
            <button
              type="button"
              className="bh-legend-btn"
              onClick={() => goToSection(sectionIdx < SECTIONS.length - 1 ? sectionIdx + 1 : sectionIdx - 1)}
            >
              <PadGlyph type="bumpers" padStyle={padStyle} tone="light" />
              <span>Pages</span>
            </button>
            <button
              type="button"
              className="bh-legend-btn"
              onClick={() => handlePrimaryAction(activeFocusedGame)}
            >
              <PadGlyph type="south" padStyle={padStyle} tone="light" />
              <span>{primaryLabel(activeFocusedGame)}</span>
            </button>
            <button
              type="button"
              className="bh-legend-btn"
              onClick={() => activeFocusedGame && setStoreGameId(activeFocusedGame.appid)}
            >
              <PadGlyph type="north" padStyle={padStyle} tone="light" />
              <span>{activeFocusedGame?.isNonSteam ? "Game Info" : "Store Info"}</span>
            </button>
            <button
              type="button"
              className="bh-legend-btn"
              onClick={() => activeFocusedGame && setOptionsGameId(activeFocusedGame.appid)}
            >
              <PadGlyph type="menu" padStyle={padStyle} tone="light" />
              <span>Options</span>
            </button>
            <button
              type="button"
              className="bh-legend-btn"
              onClick={() => {
                if (activeSection.id === "library") {
                  setFilterOpen(true);
                } else {
                  goToSection(2);
                }
              }}
            >
              <PadGlyph type="west" padStyle={padStyle} tone="light" />
              <span>{activeSection.id === "library" ? "Filter" : "All Games"}</span>
            </button>
          </div>
        </footer>

        {/* Overlays & Anchored Popovers */}
        {customizeOpen ? (() => {
          const netHud = resolveNetworkHud(ownerDoc);
          const networkLabel = !netHud.connected
            ? "Offline"
            : netHud.isWifi
            ? netHud.ssid || "Wi-Fi"
            : "Ethernet";
          const controllerLabel = ctrlHud.connected
            ? `${activeCtrl?.shortName || "Controller"}${activeCtrlPct !== null ? ` · ${activeCtrlPct}%` : ""}`
            : "Bluetooth";
          return (
            <CustomizePopover
              padStyle={padStyle}
              selectMenuMode={settings.bladesSelectMode || "control"}
              hasBacklight={hasBacklight}
              controllerLabel={controllerLabel}
              networkLabel={networkLabel}
              displayScale={displayScale}
              hideSteamFooter={hideSteamFooter}
              cinderSenseInstalled={Boolean(cinderSense?.installed)}
              cinderSenseEnabled={Boolean(cinderSense?.enabled)}
              cinderSenseAudioHapticsMode={cinderSense?.audioHapticsMode || "off"}
              homeTileMode={homeTileMode}
              homeWideSize={homeWideSize}
              libTileMode={libTileMode}
              libSize={libSize}
              padStyleSetting={settings.bladesPadStyle || "auto"}
              bgId={bgId}
              soundPack={soundPack}
              sfxVolume={sfxVolume}
              ambienceId={ambienceId}
              ambienceVolume={ambienceVolume}
              ambienceOptions={ambienceTracks.map((t) => ({ id: t.id, label: t.label, isCustom: t.isCustom }))}
              themeSideMenus={themeSideMenus}
              lowBatteryToast={lowBatteryToast}
              onChangeSelectMenuMode={(mode) => updateSettings({ bladesSelectMode: mode })}
              onChangeDisplayScale={(scale) => updateSettings({ bladesDisplayScale: scale })}
              onToggleHideSteamFooter={(enabled) => updateSettings({ hideSteamFooter: enabled })}
              onToggleCinderSense={() => {
                const bridge = getCinderSenseBridge(ownerDoc);
                if (bridge) void bridge.setEnabled(!Boolean(cinderSense?.enabled));
              }}
              onCycleCinderSenseHaptics={() => {
                const bridge = getCinderSenseBridge(ownerDoc);
                if (bridge?.cycleAudioHaptics) void bridge.cycleAudioHaptics();
              }}
              onOpenBluetoothSettings={() => {
                closeAllOverlays();
                openSteamSettingsRoute("/settings/bluetooth");
              }}
              onOpenNetworkSettings={() => {
                closeAllOverlays();
                openSteamSettingsRoute("/settings/internet");
              }}
              onOpenSteamSettings={() => {
                closeAllOverlays();
                openSteamSettingsRoute("/settings/general");
              }}
              onOpenSteamQuickAccess={() => {
                closeAllOverlays();
                restoreActiveFocusRef.current();
                window.setTimeout(() => {
                  openSteamQuickAccessMenu();
                  watchExternalModalReturn();
                }, 80);
              }}
              onPowerAction={(action) => {
                closeAllOverlays();
                if (action === "desktop") {
                  void triggerSwitchToDesktop().then((ok) => {
                    if (!ok) showToast("Desktop switch unavailable on this system");
                  });
                } else {
                  triggerSystemPower(action);
                }
              }}
              onChangeHomeTileMode={(m) => updateSettings({ bladesHomeTileMode: m })}
              onChangeHomeWideSize={(s) => updateSettings({ bladesHomeWideSize: s })}
              onChangeLibTileMode={(m) => updateSettings({ bladesLibTileMode: m })}
              onChangeLibSize={(d) => updateSettings({ bladesLibSize: d })}
              onChangePadStyle={(p) => updateSettings({ bladesPadStyle: p })}
              onChangeBgId={(id) => updateSettings({ bladesBgId: id })}
              onChangeSoundPack={(p) => updateSettings({ bladesSoundPack: p })}
              onChangeSfxVolume={(v) => updateSettings({ bladesSfxVolume: v })}
              onChangeAmbienceId={(id) => updateSettings({ bladesAmbienceId: id })}
              onChangeAmbienceVolume={(v) => updateSettings({ bladesAmbienceVolume: v })}
              onToggleThemeSideMenus={(enabled) => updateSettings({ bladesThemeSideMenus: enabled })}
              onToggleLowBatteryToast={(enabled) => updateSettings({ bladesLowBatteryToast: enabled })}
              onPreviewSound={(kind, packOverride) => cinderAudio.play(kind, packOverride)}
              onClose={() => {
                setCustomizeOpen(false);
                restoreActiveFocus();
              }}
            />
          );
        })() : null}

        {searchOpen ? (
          <SearchPopover
            padStyle={padStyle}
            searchQuery={libSearch}
            matchCount={filteredLibrary.length}
            onChangeSearch={setLibSearch}
            onClear={() => setLibSearch("")}
            onClose={() => {
              setSearchOpen(false);
              restoreActiveFocus();
            }}
          />
        ) : null}

        {filterOpen ? (
          <FilterPopover
            padStyle={padStyle}
            sort={libSort}
            scope={effectiveLibScope}
            platform={effectiveLibPlatform}
            availablePlatforms={availablePlatforms}
            customShelfLabel={customShelfLabel}
            hasEmulators={hasEmulators}
            hasSearch={Boolean(libSearch.trim())}
            counts={libCounts}
            onChangeSort={setLibSort}
            onChangeScope={setLibScope}
            onChangePlatform={setLibPlatform}
            onResetFilters={() => {
              setLibSearch("");
              setLibSort("recent");
              setLibScope("installed");
              setLibPlatform("all");
            }}
            onClose={() => {
              setFilterOpen(false);
              restoreActiveFocus();
            }}
          />
        ) : null}

        {optionsGame ? (
          <OptionsDrawer
            game={optionsGame}
            padStyle={padStyle}
            isRunning={runningApp?.appid === optionsGame.appid}
            isPinned={pinnedSet.has(optionsGame.appid)}
            isDismissed={dismissedSet.has(optionsGame.appid)}
            inFinish={finishSet.has(optionsGame.appid)}
            inCustomShelf={customShelfSet.has(optionsGame.appid)}
            customShelfLabel={customShelfLabel}
            driveLabel={appDriveMap[optionsGame.appid] || ""}
            mountedDriveCount={mountedDriveCount}
            recentDismissed={
              lastDismissed &&
              Date.now() - lastDismissed.ts < 20000 &&
              dismissedSet.has(lastDismissed.game.appid)
                ? lastDismissed
                : null
            }
            onUndoRecentDismiss={handleUndoRecentDismiss}
            onPrimaryAction={() => handlePrimaryAction(optionsGame)}
            onExitRunning={() => {
              terminateRunningApp(optionsGame.gameid);
              closeAllOverlays();
              showToast(`Closing ${optionsGame.title}`);
              scheduleFocusRecovery(false);
            }}
            onOpenStore={() => {
              setOptionsGameId(null);
              setStoreGameId(optionsGame.appid);
            }}
            onToggleDismiss={() => {
              if (dismissedSet.has(optionsGame.appid)) handleRestore(optionsGame);
              else handleDismiss(optionsGame);
              setOptionsGameId(null);
              scheduleFocusRecovery(false);
            }}
            onTogglePin={() => togglePin(optionsGame)}
            onToggleFinish={() => toggleFinish(optionsGame)}
            onToggleCustomShelf={() => toggleCustomShelf(optionsGame)}
            onToggleFavorite={() => toggleFavorite(optionsGame)}
            onOpenController={() => {
              closeAllOverlays();
              openControllerConfig(optionsGame as any);
            }}
            onOpenProperties={() => {
              const target = optionsGame;
              launchExternalModal(() => openAppProperties(target as any));
            }}
            onOpenArtwork={() => {
              closeAllOverlays();
              openSteamGridDB(optionsGame as any);
            }}
            onOpenMoveDrive={() => {
              const target = optionsGame;
              launchExternalModal(() => openMoveInstallDialog(target as any, ownerDoc));
            }}
            onOpenSteamPage={() => {
              closeAllOverlays();
              openSteamAppPage(optionsGame);
            }}
            onUninstallOrRemove={() => {
              if (optionsGame.isNonSteam) {
                setOptionsGameId(null);
                setConfirmRemoveGame(optionsGame);
              } else {
                const target = optionsGame;
                launchExternalModal(() => openUninstallDialog(target as any, ownerDoc));
              }
            }}
            onClose={() => {
              setOptionsGameId(null);
              restoreActiveFocus();
            }}
          />
        ) : null}

        {storeGame ? (
          <StoreSheet
            game={storeGame}
            padStyle={padStyle}
            isRunning={runningApp?.appid === storeGame.appid}
            isDismissed={dismissedSet.has(storeGame.appid)}
            inFinish={finishSet.has(storeGame.appid)}
            onPrimaryAction={() => handlePrimaryAction(storeGame)}
            onToggleDismiss={() => {
              if (dismissedSet.has(storeGame.appid)) handleRestore(storeGame);
              else handleDismiss(storeGame);
            }}
            onToggleFinish={() => toggleFinish(storeGame)}
            onOpenArtwork={() => {
              closeAllOverlays();
              openSteamGridDB(storeGame as any);
            }}
            onOpenSteamStore={() => {
              closeAllOverlays();
              openSteamStorePage(storeGame.appid);
            }}
            onOpenProtonDb={() => {
              closeAllOverlays();
              openProtonDbPage(storeGame.appid);
            }}
            onTrailerAudioChange={setTrailerAudioActive}
            onClose={() => {
              setStoreGameId(null);
              restoreActiveFocus();
            }}
          />
        ) : null}

        {confirmRemoveGame ? (
          <ConfirmRemoveModal
            game={confirmRemoveGame}
            onCancel={() => {
              setConfirmRemoveGame(null);
              restoreActiveFocus();
            }}
            onConfirm={() => {
              removeNonSteamShortcut(confirmRemoveGame.appid);
              showToast(`Removed ${confirmRemoveGame.title}`);
              setConfirmRemoveGame(null);
              window.setTimeout(() => setCatalogVersion((v) => v + 1), 160);
              restoreActiveFocus();
            }}
          />
        ) : null}

        {/* Non-Blocking Toast Stack */}
        {toasts.length > 0 ? (
          <div className="bh-toast-region" aria-live="polite">
            {toasts.map((t) => (
              <div key={t.id} className={`bh-toast${t.variant === "amber" ? " is-amber" : ""}`}>
                {t.variant === "amber" ? (
                  <span className="bh-toast-icon" aria-hidden="true">
                    <ControllerStatusIcon iconKind={activeCtrlIconKind} size={20} />
                  </span>
                ) : null}
                <div className="bh-toast-body">
                  <span className="bh-toast-title">{t.message}</span>
                  {t.subtitle ? <span className="bh-toast-sub">{t.subtitle}</span> : null}
                </div>
                {t.actionLabel && t.onAction ? (
                  <button
                    type="button"
                    className="bh-toast-action"
                    onClick={() => {
                      t.onAction?.();
                      setToasts((prev) => prev.filter((item) => item.id !== t.id));
                    }}
                  >
                    {t.actionLabel}
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </Focusable>
    </div>
  );
};
