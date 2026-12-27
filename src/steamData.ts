import { Navigation, Router } from "@decky/ui";
import type {
  BladesGame,
  DownloadHudState,
  LibPlatformV8,
  QueuedTransferItem,
  RunningAppState,
} from "./bladesTypes";
import type { LocalArtEntry, ShortcutMeta, SystemTelemetry } from "./state";

export interface ConsoleGame {
  appid: number;
  gameid: string;
  title: string;
  platform: string;
  runtime: string;
  isNonSteam: boolean;
  isUtility: boolean;
  playtimeHours: number;
  lastPlayedTs: number;
  recentActivityTs: number;
  lastPlayedLabel: string;
  storageSize: string;
  cloudStatus: string;
  favorite: boolean;
  monogram: string;
  fallbackGradient: string;
  heroCandidates: string[];
  logoCandidates: string[];
  headerCandidates: string[];
  posterCandidates: string[];
}

export interface AchievementStats {
  unlocked: number;
  total: number;
  pct: number;
  tracked: boolean;
}

export interface InstallDriveSummary {
  appDriveMap: Record<number, string>;
  mountedCount: number;
}

export type ControllerKind = "xbox" | "playstation" | "switch";
export type ControllerIconKind = "ps5" | "triton" | "xbox";

export interface ControllerHudItem {
  id: string;
  name: string;
  shortName: string;
  iconKind: ControllerIconKind;
  kind: ControllerKind;
  batteryPct: number | null;
  charging: boolean;
  isActive: boolean;
}

export interface ControllerHudState {
  connected: boolean;
  name: string;
  batteryPct: number | null;
  kind: ControllerKind;
  controllers: ControllerHudItem[];
}

export interface BellGameItem {
  appid: number;
  gameid: string;
  title: string;
  installed: boolean;
  eventTs: number;
  statusLabel: string;
  timeLabel: string;
  sizeLabel: string;
  fallbackGradient: string;
  posterCandidates: string[];
  headerCandidates: string[];
}

export interface NetworkHudState {
  connected: boolean;
  isWifi: boolean;
  bars: number;
  ssid: string;
}

const IGNORED_PREFIXES = [
  "proton ",
  "proton-",
  "steam linux runtime",
  "steamworks common redistributables",
  "steamvr",
  "windowsdesktop-runtime",
];

function cleanShortcutDisplayTitle(rawTitle: string): string {
  const cleaned = rawTitle
    .replace(/\.(exe|msi|sh|appimage)$/i, "")
    .replace(/\s*\[(?:0100[0-9a-fA-F]{12}|v\d+(?:\.\d+)*|US|USA|EU|JP|XCI|NSP|APP|BASE|eShop)\]/gi, "")
    .replace(/\s+0100[0-9a-fA-F]{12}\b/g, "")
    .replace(/\s+v\d+\.\d+(?:\.\d+)?_?$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return cleaned || rawTitle;
}

const FALLBACK_GRADIENTS = [
  "radial-gradient(circle at 72% 28%, rgba(86, 168, 255, 0.36), transparent 55%), linear-gradient(135deg, #101828 0%, #1c2d4a 52%, #0a0f18 100%)",
  "radial-gradient(circle at 74% 30%, rgba(214, 104, 83, 0.32), transparent 54%), linear-gradient(135deg, #1f1415 0%, #3d2122 52%, #0d0a0c 100%)",
  "radial-gradient(circle at 72% 28%, rgba(94, 184, 155, 0.32), transparent 54%), linear-gradient(135deg, #10201f 0%, #1d3c3a 52%, #0a1212 100%)",
  "radial-gradient(circle at 72% 30%, rgba(204, 164, 82, 0.30), transparent 54%), linear-gradient(135deg, #1a1710 0%, #3a301a 52%, #0d0c09 100%)",
];

export function toLocalMediaUrl(
  absPath: string,
  mediaPort: number,
  mediaToken: string,
  cacheBust?: number
): string {
  if (!absPath || !mediaPort || !mediaToken) return "";
  const clean = absPath.replace(/^file:\/\//, "");
  const vParam = cacheBust && cacheBust > 0 ? `&v=${Math.floor(cacheBust)}` : "";
  return `http://127.0.0.1:${mediaPort}/media?token=${encodeURIComponent(mediaToken)}&path=${encodeURIComponent(clean)}${vParam}`;
}

export function formatPlaytimeHours(minutes?: number): number {
  const m = Number(minutes || 0);
  if (!Number.isFinite(m) || m <= 0) return 0;
  return Math.round((m / 60) * 10) / 10;
}

export function formatLastPlayed(ts?: number): string {
  if (!ts || ts <= 0) return "Never";
  const nowSec = Math.floor(Date.now() / 1000);
  const diffDays = Math.floor((nowSec - ts) / 86400);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  const d = new Date(ts * 1000);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatRelativeEventTime(ts?: number): string {
  if (!ts || ts <= 0) return "Recently";
  const nowSec = Math.floor(Date.now() / 1000);
  const diffSec = Math.max(0, nowSec - ts);
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const diffDays = Math.floor(diffSec / 86400);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(ts * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatBytes(sizeVal?: string | number): string {
  const bytes = Number(sizeVal || 0);
  if (!Number.isFinite(bytes) || bytes <= 0) return "Shortcut · SSD";
  const gb = bytes / (1024 ** 3);
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / (1024 ** 2);
  return `${Math.max(1, Math.round(mb))} MB`;
}

function getOverviewArray(): any[] {
  const win = window as any;
  const cs = win.collectionStore;
  const as = win.appStore;
  return [
    ...(Array.isArray(cs?.localGamesCollection?.allApps) ? cs.localGamesCollection.allApps : []),
    ...(Array.isArray(cs?.deckDesktopApps?.allApps) ? cs.deckDesktopApps.allApps : []),
    ...(Array.isArray(cs?.allGamesCollection?.allApps) ? cs.allGamesCollection.allApps : []),
    ...(Array.isArray(as?.allApps) ? as.allApps : []),
  ];
}

function buildAppArtCandidates(
  app: any,
  appid: number,
  isNonSteam: boolean,
  appStore: any,
  localArtMap: Record<string, LocalArtEntry>,
  mediaPort: number,
  mediaToken: string
) {
  const customHeroes: string[] = appStore?.GetCustomHeroImageURLs?.(app) || [];
  const customLogos: string[] = appStore?.GetCustomLogoImageURLs?.(app) || [];
  const customLands: string[] = appStore?.GetCustomLandcapeImageURLs?.(app) || [];
  const customVerts: string[] = appStore?.GetCustomVerticalCapsuleURLs?.(app) || [];
  const defaultVert: string = !isNonSteam ? (appStore?.GetVerticalCapsuleURLForApp?.(app) || "") : "";

  const localArt = localArtMap[String(appid)] || {};
  const localHero = localArt.hero ? toLocalMediaUrl(localArt.hero, mediaPort, mediaToken, localArt.v) : "";
  const localLogo = localArt.logo ? toLocalMediaUrl(localArt.logo, mediaPort, mediaToken, localArt.v) : "";
  const localHeader = localArt.header ? toLocalMediaUrl(localArt.header, mediaPort, mediaToken, localArt.v) : "";
  const localPoster = localArt.poster ? toLocalMediaUrl(localArt.poster, mediaPort, mediaToken, localArt.v) : "";

  const headerFn = String(app.header_filename || "");
  const capsuleFn = String(app.library_capsule_filename || "");
  const hashedCdnHeader =
    !isNonSteam && headerFn
      ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/${headerFn}`
      : "";
  const hashedCdnCapsule =
    !isNonSteam && capsuleFn
      ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/${capsuleFn}`
      : "";

  const steamHero = !isNonSteam
    ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/library_hero.jpg`
    : "";
  const steamLogo = !isNonSteam
    ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/logo.png`
    : "";
  const steamHeader = !isNonSteam
    ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`
    : "";
  const steamPoster2x = !isNonSteam
    ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/library_600x900_2x.jpg`
    : "";
  const steamPoster1x = !isNonSteam
    ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/library_600x900.jpg`
    : "";

  const heroCandidates = Array.from(
    new Set([...customHeroes, localHero, steamHero, ...customLands, localHeader, hashedCdnHeader].filter(Boolean))
  );
  const logoCandidates = Array.from(
    new Set([...customLogos, localLogo, steamLogo].filter(Boolean))
  );
  const headerCandidates = Array.from(
    new Set([...customLands, localHeader, hashedCdnHeader, steamHeader, localHero, steamHero].filter(Boolean))
  );
  const posterCandidates = Array.from(
    new Set([
      ...customVerts,
      localPoster,
      hashedCdnCapsule,
      defaultVert,
      steamPoster2x,
      steamPoster1x,
      ...customLands,
      localHeader,
      hashedCdnHeader,
    ].filter(Boolean))
  );

  return { heroCandidates, logoCandidates, headerCandidates, posterCandidates };
}

export function readInstalledCatalog(
  shortcutsMeta: Record<string, ShortcutMeta>,
  localArtMap: Record<string, LocalArtEntry>,
  mediaPort: number,
  mediaToken: string
): ConsoleGame[] {
  const win = window as any;
  const appStore = win.appStore;
  const collectionStore = win.collectionStore;
  const favSet = new Set<number>(
    (collectionStore?.favoriteCollection?.allApps || []).map((a: any) => Number(a.appid))
  );
  const recentOrder = new Map<number, number>();
  (collectionStore?.recentAppsCollection?.allApps || []).forEach((a: any, idx: number) => {
    recentOrder.set(Number(a.appid), idx);
  });

  const allApps = getOverviewArray();
  const seenIds = new Set<number>();
  const games: ConsoleGame[] = [];

  for (const app of allApps) {
    if (!app) continue;
    const appid = Number(app.appid);
    if (!appid || seenIds.has(appid)) continue;

    const appType = Number(app.app_type || 0);
    const isNonSteam = appType === 1073741824 || Boolean(app.BIsModOrShortcut?.());
    const isInstalledSteam = Boolean(app.installed) && (appType === 1 || appType === 8);
    if (!isNonSteam && !isInstalledSteam) continue;

    const rawTitle = String(app.display_name || "").trim();
    if (!rawTitle) continue;
    const lowerTitle = rawTitle.toLowerCase();
    if (IGNORED_PREFIXES.some((prefix) => lowerTitle.startsWith(prefix))) continue;
    if (isNonSteam && lowerTitle.endsWith(".msi")) continue;

    seenIds.add(appid);
    const keyStr = String(appid >>> 0);
    const sMeta = shortcutsMeta[keyStr];
    const isUtility = Boolean(sMeta?.isUtility);
    const title = isNonSteam ? cleanShortcutDisplayTitle(rawTitle) : rawTitle;

    const platform = isNonSteam ? (sMeta?.platform || "Linux App") : "Steam";
    const runtime = isNonSteam
      ? (sMeta?.runtime || "Non-Steam Shortcut")
      : (app.os_type === 16 ? "SteamOS Native" : "Proton Compatibility");

    const { heroCandidates, logoCandidates, headerCandidates, posterCandidates } =
      buildAppArtCandidates(app, appid, isNonSteam, appStore, localArtMap, mediaPort, mediaToken);

    const gameid = String(app.GetGameID?.() || app.gameid || appid);
    const lastPlayedTs = Math.max(
      Number(app.rt_last_time_played || 0),
      Number(app.rt_last_time_locally_played || 0)
    );
    const playedOrInstalledTs = Number(app.rt_last_time_played_or_installed || 0);
    const purchasedTs = Number(app.rt_purchased_time || 0);
    const recentBoost = recentOrder.has(appid) ? (1000000 - (recentOrder.get(appid) || 0)) : 0;
    const sortRankTs = lastPlayedTs > 0 ? lastPlayedTs : recentBoost;
    const activityTs = Math.max(
      lastPlayedTs,
      playedOrInstalledTs,
      lastPlayedTs === 0 ? purchasedTs : 0
    );
    const recentActivityTs = activityTs > 0 ? activityTs : recentBoost;

    games.push({
      appid,
      gameid,
      title,
      platform,
      runtime,
      isNonSteam,
      isUtility,
      playtimeHours: formatPlaytimeHours(app.minutes_playtime_forever),
      lastPlayedTs: sortRankTs,
      recentActivityTs,
      lastPlayedLabel: formatLastPlayed(lastPlayedTs),
      storageSize: isNonSteam ? "Shortcut · Local" : formatBytes(app.size_on_disk),
      cloudStatus: isNonSteam ? "Local Save" : "Steam Cloud Ready",
      favorite: favSet.has(appid) || Boolean(collectionStore?.BIsFavorite?.(app)),
      monogram: isNonSteam ? platform : "",
      fallbackGradient: FALLBACK_GRADIENTS[Math.abs(appid) % FALLBACK_GRADIENTS.length],
      heroCandidates,
      logoCandidates,
      headerCandidates,
      posterCandidates,
    });
  }

  games.sort((a, b) => {
    if (b.lastPlayedTs !== a.lastPlayedTs) return b.lastPlayedTs - a.lastPlayedTs;
    if (b.playtimeHours !== a.playtimeHours) return b.playtimeHours - a.playtimeHours;
    return a.title.localeCompare(b.title);
  });

  return games;
}

export function readRecentBellGames(
  localArtMap: Record<string, LocalArtEntry>,
  mediaPort: number,
  mediaToken: string
): BellGameItem[] {
  const win = window as any;
  const appStore = win.appStore;
  const allApps = Array.isArray(appStore?.allApps) ? appStore.allApps : getOverviewArray();
  const seenIds = new Set<number>();
  const items: BellGameItem[] = [];

  for (const app of allApps) {
    if (!app) continue;
    const appid = Number(app.appid);
    if (!appid || seenIds.has(appid)) continue;

    const appType = Number(app.app_type || 0);
    if (appType !== 1 && appType !== 8) continue;

    const title = String(app.display_name || "").trim();
    if (!title) continue;
    const lowerTitle = title.toLowerCase();
    if (IGNORED_PREFIXES.some((prefix) => lowerTitle.startsWith(prefix))) continue;

    const purchasedTs = Number(app.rt_purchased_time || 0);
    const lastPlayedTs = Math.max(
      Number(app.rt_last_time_played || 0),
      Number(app.rt_last_time_locally_played || 0)
    );
    const playedOrInstTs = Number(app.rt_last_time_played_or_installed || 0);
    const installed = Boolean(app.installed);
    const installedFreshTs = installed && playedOrInstTs > lastPlayedTs ? playedOrInstTs : 0;
    const eventTs = Math.max(purchasedTs, installedFreshTs);
    if (eventTs <= 0) continue;

    seenIds.add(appid);
    const { headerCandidates, posterCandidates } = buildAppArtCandidates(
      app,
      appid,
      false,
      appStore,
      localArtMap,
      mediaPort,
      mediaToken
    );

    const statusLabel = installed ? "Installed" : "Ready to install";
    const timeLabel =
      installedFreshTs >= purchasedTs && installedFreshTs > 0
        ? `Installed ${formatRelativeEventTime(installedFreshTs)}`
        : `Added ${formatRelativeEventTime(purchasedTs)}`;
    const sizeLabel =
      installed && Number(app.size_on_disk || 0) > 0
        ? formatBytes(app.size_on_disk)
        : "Steam Library";

    items.push({
      appid,
      gameid: String(app.GetGameID?.() || app.gameid || appid),
      title,
      installed,
      eventTs,
      statusLabel,
      timeLabel,
      sizeLabel,
      fallbackGradient: FALLBACK_GRADIENTS[Math.abs(appid) % FALLBACK_GRADIENTS.length],
      posterCandidates,
      headerCandidates,
    });
  }

  items.sort((a, b) => {
    if (b.eventTs !== a.eventTs) return b.eventTs - a.eventTs;
    return a.title.localeCompare(b.title);
  });

  return items.slice(0, 10);
}

export interface LaunchOverlayMeta {
  appid: number;
  gameid: string;
  title: string;
  heroUrl?: string;
  logoUrl?: string;
  accent?: string;
}

export interface ActiveLaunchState {
  appid: number;
  gameid: string;
  actionId: number;
  taskName: string;
  canSkipShaders: boolean;
  active: boolean;
}

let lastHomeLaunchedAppId = 0;
let lastHomeLaunchedTs = 0;
let lastHomeLaunchBounced = false;
let activeLaunchState: ActiveLaunchState | null = null;

export function getActiveLaunchState(): ActiveLaunchState | null {
  return activeLaunchState;
}

export function setActiveLaunchState(next: ActiveLaunchState | null): void {
  activeLaunchState = next;
  try {
    window.dispatchEvent(
      new CustomEvent("cinder:launch-state", { detail: next })
    );
  } catch (err) {
    console.warn("[Cinder:Launch] Failed dispatching launch-state event:", err);
  }
}

export function cancelActiveLaunch(): boolean {
  const st = activeLaunchState;
  if (!st || !st.active) return false;
  const win = window as any;
  const sharedWin = getSharedSteamWindow();
  const appsApi = sharedWin?.SteamClient?.Apps || win.SteamClient?.Apps;
  try {
    if (st.actionId > 0 && typeof appsApi?.CancelGameAction === "function") {
      appsApi.CancelGameAction(st.actionId);
    } else if (typeof appsApi?.CancelLaunch === "function") {
      appsApi.CancelLaunch(st.gameid);
    } else if (typeof appsApi?.TerminateApp === "function") {
      appsApi.TerminateApp(st.gameid, false);
    }
  } catch (err) {
    console.warn("[Cinder:Launch] Failed cancelling active launch:", err);
  }
  clearHomeLaunchedApp();
  try {
    window.dispatchEvent(new CustomEvent("cinder:launch-cancelled"));
  } catch (err) {
    console.warn("[Cinder:Launch] Failed dispatching launch-cancelled event:", err);
  }
  return true;
}

export function skipActiveLaunchShaders(): boolean {
  const st = activeLaunchState;
  if (!st || !st.active || !st.canSkipShaders || st.actionId <= 0) return false;
  const win = window as any;
  const sharedWin = getSharedSteamWindow();
  const appsApi = sharedWin?.SteamClient?.Apps || win.SteamClient?.Apps;
  try {
    if (typeof appsApi?.ContinueGameAction === "function") {
      appsApi.ContinueGameAction(st.actionId, "skip");
      return true;
    }
  } catch (err) {
    console.warn("[Cinder:Launch] Failed skipping shader processing:", err);
  }
  return false;
}

export function markHomeLaunchedApp(
  appid: number,
  titleOrMeta?: string | Partial<LaunchOverlayMeta>
): void {
  const meta: Partial<LaunchOverlayMeta> =
    typeof titleOrMeta === "string"
      ? { title: titleOrMeta }
      : { ...(titleOrMeta || {}) };
  lastHomeLaunchedAppId = appid >>> 0;
  lastHomeLaunchedTs = Date.now();
  lastHomeLaunchBounced = false;
  const gameid = String(meta.gameid || lastHomeLaunchedAppId);
  setActiveLaunchState({
    appid: lastHomeLaunchedAppId,
    gameid,
    actionId: 0,
    taskName: "Starting",
    canSkipShaders: false,
    active: true,
  });
  try {
    window.dispatchEvent(
      new CustomEvent("cinder:home-launch", {
        detail: {
          appid: lastHomeLaunchedAppId,
          gameid,
          title: String(meta.title || ""),
          heroUrl: String(meta.heroUrl || ""),
          logoUrl: String(meta.logoUrl || ""),
          accent: String(meta.accent || ""),
        },
      })
    );
  } catch (err) {
    console.warn("[Cinder:Launch] Failed dispatching home-launch event:", err);
  }
}

export function clearHomeLaunchedApp(): void {
  lastHomeLaunchedAppId = 0;
  lastHomeLaunchedTs = 0;
  lastHomeLaunchBounced = false;
  if (activeLaunchState !== null) {
    setActiveLaunchState(null);
  }
}

export function getLastHomeLaunchedApp(): number {
  return lastHomeLaunchedAppId;
}

export function getHomeLaunchState(): { appid: number; ts: number; bounced: boolean } {
  return {
    appid: lastHomeLaunchedAppId,
    ts: lastHomeLaunchedTs,
    bounced: lastHomeLaunchBounced,
  };
}

export function markHomeLaunchBounced(): void {
  lastHomeLaunchBounced = true;
}

export function getCurrentSteamRoute(): string {
  const win = window as any;
  const inst =
    win.SteamUIStore?.GetFocusedWindowInstance?.() ||
    win.SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance;
  return String(
    inst?.m_history?.location?.pathname ||
      inst?.Navigator?.m_history?.location?.pathname ||
      win.location?.pathname ||
      ""
  );
}

export function launchSteamGameId(
  gameid: string,
  appid: number,
  titleOrMeta?: string | Partial<LaunchOverlayMeta>
): void {
  const win = window as any;
  const sharedWin = getSharedSteamWindow();
  const unsignedId = appid >>> 0;
  const uiStore = sharedWin?.SteamUIStore || win.SteamUIStore;
  if (activeLaunchState?.active && activeLaunchState.appid === unsignedId) {
    try {
      uiStore?.SetRunningApp?.(unsignedId);
    } catch (err) {
      console.warn("[Cinder:Launch] SetRunningApp re-assert failed:", err);
    }
    return;
  }
  const meta: Partial<LaunchOverlayMeta> =
    typeof titleOrMeta === "string"
      ? { title: titleOrMeta, gameid }
      : { ...(titleOrMeta || {}), gameid };
  markHomeLaunchedApp(unsignedId, meta);
  try {
    const appsApi = sharedWin?.SteamClient?.Apps || win.SteamClient?.Apps;
    if (appsApi?.RunGame) {
      appsApi.RunGame(gameid, "", -1, 100);
      try {
        uiStore?.SetRunningApp?.(unsignedId);
      } catch (err) {
        console.warn("[Cinder:Launch] SetRunningApp failed:", err);
      }
      return;
    }
    Navigation.Navigate(`/library/app/${unsignedId}`);
  } catch (err) {
    console.warn("[Cinder:Launch] RunGame failed:", err);
    Navigation.Navigate(`/library/app/${unsignedId}`);
  }
}

let lastNativeDialogTs = 0;

function canOpenNativeDialog(cooldownMs = 400): boolean {
  const now = Date.now();
  if (now - lastNativeDialogTs < cooldownMs) return false;
  lastNativeDialogTs = now;
  return true;
}

export function installSteamApp(appid: number): void {
  if (!canOpenNativeDialog()) return;
  const win = window as any;
  const sharedWin = getSharedSteamWindow();
  try {
    const installsApi = sharedWin?.SteamClient?.Installs || win.SteamClient?.Installs;
    if (installsApi?.OpenInstallWizard) {
      installsApi.OpenInstallWizard([appid], "0");
      return;
    }
  } catch (err) {
    console.warn("[Cinder:Install] OpenInstallWizard failed:", err);
  }
  Navigation.Navigate(`/library/app/${appid}`);
}

export function launchGame(game: ConsoleGame): void {
  const win = window as any;
  const sharedWin = getSharedSteamWindow();
  const unsignedId = game.appid >>> 0;
  const uiStore = sharedWin?.SteamUIStore || win.SteamUIStore;
  markHomeLaunchedApp(unsignedId, {
    gameid: game.gameid,
    title: game.title,
    heroUrl: game.heroCandidates[0] || game.headerCandidates[0] || "",
    logoUrl: game.logoCandidates[0] || "",
  });
  try {
    const appsApi = sharedWin?.SteamClient?.Apps || win.SteamClient?.Apps;
    if (appsApi?.RunGame) {
      appsApi.RunGame(game.gameid, "", -1, 100);
      try {
        uiStore?.SetRunningApp?.(unsignedId);
      } catch (err) {
        console.warn("[Cinder:Launch] SetRunningApp failed:", err);
      }
      return;
    }
    Navigation.Navigate(`/library/app/${unsignedId}`);
  } catch (err) {
    console.warn("[Cinder:Launch] RunGame failed:", err);
  }
}

export function openControllerConfig(game: ConsoleGame): void {
  const win = window as any;
  clearHomeLaunchedApp();
  try {
    if (win.SteamClient?.Apps?.ShowControllerConfigurator) {
      win.SteamClient.Apps.ShowControllerConfigurator(game.appid);
      return;
    }
    Navigation.Navigate(`/controllerconfigurator/${game.appid}`);
  } catch (err) {
    console.warn("[Cinder:Controller] Failed opening configurator:", err);
    Navigation.Navigate(`/library/app/${game.appid}`);
  }
}

export function openAppProperties(game: ConsoleGame): void {
  const win = window as any;
  clearHomeLaunchedApp();
  try {
    if (win.SteamClient?.Apps?.OpenAppSettingsDialog) {
      win.SteamClient.Apps.OpenAppSettingsDialog(game.appid, "general");
      return;
    }
  } catch (err) {
    console.warn("[Cinder:Properties] OpenAppSettingsDialog failed:", err);
  }
  Navigation.Navigate(`/library/app/${game.appid}`);
}

export function openSteamAppPage(game: { appid: number }): void {
  clearHomeLaunchedApp();
  Navigation.Navigate(`/library/app/${game.appid}`);
}

export function openGlobalSearch(): void {
  clearHomeLaunchedApp();
  Navigation.Navigate("/search");
}

let pendingArtRefreshIds = new Set<number>();

export function markAppArtEdited(appid: number): void {
  const unsignedId = Number(appid) >>> 0;
  if (unsignedId > 0) pendingArtRefreshIds.add(unsignedId);
}

export function consumeEditedArtAppIds(): number[] {
  if (pendingArtRefreshIds.size === 0) return [];
  const out = Array.from(pendingArtRefreshIds);
  pendingArtRefreshIds.clear();
  return out;
}

export function readCustomArtMtimes(): Record<number, number> {
  const out: Record<number, number> = {};
  for (const app of getOverviewArray()) {
    const id = Number(app?.appid || 0) >>> 0;
    const mt = Number(app?.rt_custom_image_mtime || 0);
    if (id > 0 && mt > 0) out[id] = mt;
  }
  return out;
}

export function openSteamGridDB(game: ConsoleGame): void {
  clearHomeLaunchedApp();
  const unsignedId = game.appid >>> 0;
  markAppArtEdited(unsignedId);
  Navigation.Navigate(`/steamgriddb/${unsignedId}`);
}

type WebpackRequire = ((id: string) => any) & { m?: Record<string, any> };
type MoveAppsFn = (apps: number[], ownerWindow: Window) => void;
type UninstallAppsFn = (
  apps: number[],
  ownerWindow: Window,
  confirmPassword: boolean,
  remoteClientId: string
) => void;

let cachedWebpackReq: WebpackRequire | null = null;
let cachedMoveAppsFn: MoveAppsFn | null | undefined;
let cachedUninstallFn: UninstallAppsFn | null | undefined;

function getGamepadWindowInstance(): any {
  const win = window as any;
  return (
    win.SteamUIStore?.GetFocusedWindowInstance?.() ||
    win.SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance ||
    win.SteamUIStore?.WindowStore?.SteamUIWindows?.[0] ||
    null
  );
}

export function getSteamHistory(): any {
  const inst = getGamepadWindowInstance();
  return inst?.m_history || inst?.Navigator?.m_history || null;
}

function getGamepadBrowserWindow(ownerDoc?: Document | null): Window {
  const inst = getGamepadWindowInstance();
  return inst?.BrowserWindow || inst?.m_BrowserWindow || ownerDoc?.defaultView || window;
}

function getSteamWebpackRequire(): WebpackRequire | null {
  if (cachedWebpackReq) return cachedWebpackReq;
  try {
    const chunk = (window as any).webpackChunksteamui;
    if (!Array.isArray(chunk)) return null;
    let req: WebpackRequire | null = null;
    chunk.push([[Symbol()], {}, (r: WebpackRequire) => { req = r; }]);
    cachedWebpackReq = req;
    return cachedWebpackReq;
  } catch (err) {
    console.warn("[Cinder:Webpack] Failed acquiring Steam webpack require:", err);
    return null;
  }
}

function findMoveAppsModalFn(): MoveAppsFn | null {
  if (cachedMoveAppsFn !== undefined) return cachedMoveAppsFn;
  try {
    const req = getSteamWebpackRequire();
    const modules = req?.m;
    if (!req || !modules) {
      cachedMoveAppsFn = null;
      return null;
    }
    for (const id of Object.keys(modules)) {
      const modStr = String(modules[id]);
      if (modStr.includes("#ContentManagement_MoveApps_Title") && modStr.includes("toFolder")) {
        try {
          const exportsObj = req(id);
          if (exportsObj && typeof exportsObj === "object") {
            for (const key of Object.keys(exportsObj)) {
              const fn = exportsObj[key];
              if (typeof fn === "function" && String(fn).includes("#ContentManagement_MoveApps_Title")) {
                cachedMoveAppsFn = fn as MoveAppsFn;
                return cachedMoveAppsFn;
              }
            }
          }
        } catch (err) {
          console.warn("[Cinder:Drives] Failed evaluating move modal module:", err);
        }
      }
    }
  } catch (err) {
    console.warn("[Cinder:Drives] Failed locating MoveApps modal:", err);
  }
  cachedMoveAppsFn = null;
  return null;
}

function findUninstallModalFn(): UninstallAppsFn | null {
  if (cachedUninstallFn !== undefined) return cachedUninstallFn;
  try {
    const req = getSteamWebpackRequire();
    const modules = req?.m;
    if (!req || !modules) {
      cachedUninstallFn = null;
      return null;
    }
    for (const id of Object.keys(modules)) {
      const modStr = String(modules[id]);
      if (modStr.includes("#UninstallDialog_Title") && modStr.includes("OpenUninstallWizard")) {
        try {
          const exportsObj = req(id);
          if (exportsObj && typeof exportsObj === "object") {
            for (const key of Object.keys(exportsObj)) {
              const fn = exportsObj[key];
              if (
                typeof fn === "function" &&
                String(fn).includes("#UninstallDialog_Title") &&
                String(fn).includes("bNeverPopOut")
              ) {
                cachedUninstallFn = fn as UninstallAppsFn;
                return cachedUninstallFn;
              }
            }
          }
        } catch (err) {
          console.warn("[Cinder:Uninstall] Failed evaluating uninstall modal module:", err);
        }
      }
    }
  } catch (err) {
    console.warn("[Cinder:Uninstall] Failed locating Uninstall modal:", err);
  }
  cachedUninstallFn = null;
  return null;
}

function formatInstallFolderLabel(folder: any): string {
  const userLabel = String(folder?.strUserLabel || "").trim();
  if (userLabel) return userLabel;
  const driveName = String(folder?.strDriveName || "").trim();
  if (driveName === "/home" || Boolean(folder?.bIsDefaultFolder)) {
    return "Internal SSD";
  }
  const raw = driveName || String(folder?.strFolderPath || "");
  const segments = raw
    .split("/")
    .map((s) => s.trim())
    .filter((s) => s && s.toLowerCase() !== "steamlibrary" && s.toLowerCase() !== "steamapps");
  return segments[segments.length - 1] || "External Drive";
}

export async function readInstallDriveInfo(): Promise<InstallDriveSummary> {
  const appDriveMap: Record<number, string> = {};
  let mountedCount = 0;
  try {
    const win = window as any;
    const folders = await win.SteamClient?.InstallFolder?.GetInstallFolders?.();
    if (Array.isArray(folders)) {
      for (const folder of folders) {
        if (!folder?.bIsMounted) continue;
        mountedCount += 1;
        const label = formatInstallFolderLabel(folder);
        const vecApps = Array.isArray(folder.vecApps) ? folder.vecApps : [];
        for (const app of vecApps) {
          const id = Number(app?.nAppID);
          if (id) appDriveMap[id] = label;
        }
      }
    }
  } catch (err) {
    console.warn("[Cinder:Drives] Failed reading install folders:", err);
  }
  return { appDriveMap, mountedCount };
}

export function openAchievementsPage(game: ConsoleGame): void {
  if (game.isNonSteam) {
    openSteamAppPage(game);
    return;
  }
  try {
    const nav = getGamepadWindowInstance()?.Navigator;
    if (typeof nav?.MyAchievements === "function") {
      nav.MyAchievements(game.appid);
      return;
    }
  } catch (err) {
    console.warn("[Cinder:Achievements] Navigator.MyAchievements failed:", err);
  }
  Navigation.Navigate(`/library/app/${game.appid}/achievements/my/individual`);
}

export function openMoveInstallDialog(game: ConsoleGame, ownerDoc?: Document | null): void {
  if (game.isNonSteam) return;
  if (!canOpenNativeDialog()) return;
  const win = window as any;
  try {
    const moveFn = findMoveAppsModalFn();
    if (moveFn) {
      moveFn([game.appid], getGamepadBrowserWindow(ownerDoc));
      return;
    }
  } catch (err) {
    console.warn("[Cinder:Drives] Failed opening MoveApps modal:", err);
  }
  try {
    if (win.SteamClient?.Apps?.OpenAppSettingsDialog) {
      win.SteamClient.Apps.OpenAppSettingsDialog(game.appid, "localfiles");
      return;
    }
  } catch (err) {
    console.warn("[Cinder:Drives] OpenAppSettingsDialog localfiles failed:", err);
  }
  openSteamAppPage(game);
}

export function openUninstallDialog(game: ConsoleGame, ownerDoc?: Document | null): void {
  if (game.isNonSteam) return;
  if (!canOpenNativeDialog()) return;
  const win = window as any;
  try {
    const uninstallFn = findUninstallModalFn();
    if (uninstallFn) {
      uninstallFn([game.appid], getGamepadBrowserWindow(ownerDoc), false, "0");
      return;
    }
  } catch (err) {
    console.warn("[Cinder:Uninstall] Failed opening Uninstall modal:", err);
  }
  try {
    if (win.SteamClient?.Installs?.OpenUninstallWizard) {
      win.SteamClient.Installs.OpenUninstallWizard([game.appid], "0", false);
      return;
    }
  } catch (err) {
    console.warn("[Cinder:Uninstall] OpenUninstallWizard failed:", err);
  }
  openAppProperties(game);
}

export function removeNonSteamShortcut(appid: number): boolean {
  const win = window as any;
  try {
    win.SteamClient?.Apps?.RemoveShortcut?.(appid);
    const cols = Array.isArray(win.collectionStore?.userCollections)
      ? win.collectionStore.userCollections
      : [];
    const overview = win.appStore?.GetAppOverviewByAppID?.(appid);
    if (overview) {
      for (const col of cols) {
        if (col?.bAllowsDragAndDrop && col?.apps?.has?.(appid)) {
          col.AsDragDropCollection?.()?.RemoveApps?.([overview]);
        }
      }
    }
    return true;
  } catch (err) {
    console.warn("[Cinder:Shortcut] Failed removing Non-Steam shortcut:", err);
    return false;
  }
}

export function setAppFavorite(appid: number, favorite: boolean): boolean {
  const win = window as any;
  try {
    if (win.collectionStore?.SetAppsAsFavorite) {
      win.collectionStore.SetAppsAsFavorite([appid], favorite);
      return true;
    }
  } catch (err) {
    console.warn("[Cinder:Favorite] SetAppsAsFavorite failed:", err);
  }
  return false;
}

export async function getAchievementsForApp(game: ConsoleGame): Promise<AchievementStats> {
  if (game.isNonSteam) {
    return { unlocked: 0, total: 0, pct: 0, tracked: false };
  }
  const win = window as any;
  try {
    const cachedMap = win.appAchievementProgressCache?.m_achievementProgress?.mapCache;
    if (cachedMap && typeof cachedMap.get === "function" && cachedMap.has(game.appid)) {
      const entry = cachedMap.get(game.appid);
      const unlocked = Number(entry?.unlocked || 0);
      const total = Number(entry?.total || 0);
      const pct = total > 0 ? Math.round((unlocked / total) * 100) : Math.round(Number(entry?.percentage || 0));
      if (total > 0 || pct > 0) {
        return { unlocked, total, pct, tracked: true };
      }
    }

    if (win.SteamClient?.Apps?.GetMyAchievementsForApp) {
      const res = await win.SteamClient.Apps.GetMyAchievementsForApp(game.gameid);
      const list = res?.data?.rgAchievements || res?.rgAchievements || [];
      if (Array.isArray(list) && list.length > 0) {
        const unlocked = list.filter((a: any) => Boolean(a.bAchieved)).length;
        const total = list.length;
        return {
          unlocked,
          total,
          pct: Math.round((unlocked / total) * 100),
          tracked: true,
        };
      }
    }
  } catch (err) {
    console.warn("[Cinder:Achievements] Failed reading achievements:", err);
  }
  return { unlocked: 0, total: 0, pct: 0, tracked: false };
}

export function readCurrentUserInfo(ownerDoc?: Document | null): {
  name: string;
  initial: string;
  avatarUrl: string;
} {
  const win = window as any;
  const p =
    win.friendStore?.m_FriendsUIFriendStore?.self?.persona ||
    win.friendStore?.self?.persona;
  const persona = String(
    p?.m_strPlayerName ||
      win.App?.m_CurrentUser?.strAccountName ||
      "Player"
  ).trim();
  const display = persona || "Player";
  const docAvatar =
    ownerDoc?.querySelector<HTMLImageElement>("img.avatar")?.src || "";
  const avatarUrl = String(
    p?.avatar_url_medium || p?.avatar_url_full || docAvatar || ""
  );
  return {
    name: display,
    initial: display.charAt(0).toUpperCase() || "P",
    avatarUrl,
  };
}

// Valve EControllerType IDs verified from ControllerStore.GetControllerTypeString()
const PLAYSTATION_CONTROLLER_TYPES = new Set([33, 34, 45, 47, 48]);
const SWITCH_CONTROLLER_TYPES = new Set([35, 38, 39, 40, 41, 44, 51]);
const STEAM_CONTROLLER_TYPES = new Set([2, 3, 4, 10, 49]);

export function getSharedSteamWindow(ownerDoc?: Document | null): any {
  const win = window as any;
  const candidates = [
    win,
    ownerDoc?.defaultView as any,
    (ownerDoc?.defaultView as any)?.opener,
    win?.opener,
  ];
  for (const cand of candidates) {
    if (cand && (cand.ControllerStore || cand.FocusNavController)) {
      return cand;
    }
  }
  return win;
}

function classifyControllerKind(
  eType: number | null,
  consolidated: string,
  vendorId: number | null,
  label: string,
  useUniversalGlyphs = false
): ControllerKind {
  if (useUniversalGlyphs) return "xbox";
  if (
    consolidated === "PlayStation" ||
    (eType !== null && PLAYSTATION_CONTROLLER_TYPES.has(eType)) ||
    vendorId === 0x054c ||
    /\b(ps[345]|dualsense|dualshock|playstation|sony)\b/i.test(label)
  ) {
    return "playstation";
  }
  if (
    consolidated === "NintendoSwitch" ||
    (eType !== null && SWITCH_CONTROLLER_TYPES.has(eType)) ||
    vendorId === 0x057e ||
    /\b(switch|joy-?con|nintendo|wii)\b/i.test(label)
  ) {
    return "switch";
  }
  return "xbox";
}

function classifyControllerIconKind(
  eType: number | null,
  consolidated: string,
  vendorId: number | null,
  label: string
): ControllerIconKind {
  if (
    (eType !== null && STEAM_CONTROLLER_TYPES.has(eType)) ||
    /\b(steam controller|triton|neptune|hori.*steam|gordon)\b/i.test(label)
  ) {
    return "triton";
  }
  if (
    consolidated === "PlayStation" ||
    (eType !== null && PLAYSTATION_CONTROLLER_TYPES.has(eType)) ||
    vendorId === 0x054c ||
    /\b(ps[345]|dualsense|dualshock|playstation|sony)\b/i.test(label)
  ) {
    return "ps5";
  }
  return "xbox";
}

function formatShortControllerName(rawName: string, iconKind: ControllerIconKind): string {
  const clean = rawName.trim();
  if (/dualsense edge/i.test(clean) || /\bedge\b/i.test(clean)) return "DualSense Edge";
  if (iconKind === "ps5" && /dualsense|ps5|sony/i.test(clean)) return "DualSense";
  if (iconKind === "triton") return "Steam Controller";
  if (iconKind === "xbox" && /xbox/i.test(clean)) return "Xbox";
  if (!clean) {
    if (iconKind === "ps5") return "DualSense";
    return "Controller";
  }
  return clean.length > 18 ? `${clean.slice(0, 17)}…` : clean;
}

function parseControllerBattery(ctrl: any, isWireless: boolean): number | null {
  const rawBat =
    ctrl?.ucBatteryLevel ??
    ctrl?.flBatteryLevel ??
    ctrl?.nBatteryLevel ??
    ctrl?.batteryLevel;
  const bat = rawBat !== undefined && rawBat !== null ? Number(rawBat) : NaN;
  if (!Number.isFinite(bat) || bat < 0 || bat > 100) return null;
  if (bat > 1) return Math.round(bat);
  if (bat > 0 && bat < 1) return Math.round(bat * 100);
  if (bat === 0 && isWireless) return 0;
  return null;
}

export function resolveControllerHud(
  telemetry: SystemTelemetry,
  ownerDoc?: Document | null
): ControllerHudState {
  const sharedWin = getSharedSteamWindow(ownerDoc);
  let connected = false;
  let name = "Controller";
  let batteryPct: number | null = telemetry?.batteryPct ?? null;
  let kind: ControllerKind = "xbox";
  const controllers: ControllerHudItem[] = [];

  const sysPool = Array.isArray(telemetry?.controllers) ? [...telemetry.controllers] : [];
  if (sysPool.length === 0 && telemetry?.batteryPct !== null && telemetry?.batteryPct !== undefined) {
    sysPool.push({
      model: telemetry.batteryModel || "Controller",
      pct: telemetry.batteryPct,
      charging: false,
    });
  }

  const takeSysMatch = (targetIcon: ControllerIconKind, allowFallback: boolean) => {
    const idx = sysPool.findIndex(
      (item) =>
        classifyControllerIconKind(null, "", null, `${item.model} ${item.source || ""}`) === targetIcon
    );
    if (idx >= 0) {
      return sysPool.splice(idx, 1)[0];
    }
    if (allowFallback && sysPool.length > 0) {
      return sysPool.shift();
    }
    return undefined;
  };

  let domBatteryPct: number | null = null;
  try {
    const ctrlEl = ownerDoc?.querySelector('[aria-label="Controller Details"]');
    if (ctrlEl) {
      connected = true;
      const pctRect = ctrlEl.querySelector('rect[width*="%"]');
      const widthAttr = pctRect?.getAttribute("width") || "";
      const parsed = parseInt(widthAttr, 10);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
        domBatteryPct = parsed;
        batteryPct = parsed;
      }
    }
  } catch {
    /* ignore */
  }

  let resolvedFromStore = false;
  try {
    const cs = sharedWin?.ControllerStore;
    const fnc = sharedWin?.FocusNavController;
    const glyphTypeRaw = fnc?.NavigationSourceGlyphInfo?.Value?.nControllerType;
    const activeGlyphType =
      typeof glyphTypeRaw === "number" && Number.isFinite(glyphTypeRaw) && glyphTypeRaw > 0
        ? glyphTypeRaw
        : null;
    const navIdxRaw =
      fnc?.m_navigationSource?.Value?.nActiveGamepadIndex ??
      fnc?.m_navigationSource?.Value?.nLastActiveGamepadIndex ??
      cs?.m_nLastValidActiveControllerIndex;
    const activeIdx =
      typeof navIdxRaw === "number" && Number.isFinite(navIdxRaw) && navIdxRaw >= 0
        ? navIdxRaw
        : null;

    const csList = cs?.GetControllersSorted?.(true) || cs?.GetControllers?.() || [];
    if (Array.isArray(csList) && csList.length > 0) {
      connected = true;
      const activeCtrl =
        (activeIdx !== null
          ? csList.find(
              (c: any) => c?.nControllerIndex === activeIdx || c?.nXInputIndex === activeIdx
            )
          : null) ||
        (activeGlyphType !== null
          ? csList.find((c: any) => c?.eControllerType === activeGlyphType)
          : null) ||
        csList[0];

      if (activeCtrl?.strName || activeCtrl?.name) {
        name = String(activeCtrl.strName || activeCtrl.name);
        resolvedFromStore = true;
      }
      const effectiveType =
        activeGlyphType ??
        (typeof activeCtrl?.eControllerType === "number" ? activeCtrl.eControllerType : null);
      const consolidated =
        effectiveType !== null
          ? String(cs?.GetConsolidatedControllerType?.(effectiveType) || "")
          : "";
      const vid =
        typeof activeCtrl?.unVendorID === "number" ? activeCtrl.unVendorID : null;
      kind = classifyControllerKind(
        effectiveType,
        consolidated,
        vid,
        `${name} ${telemetry?.batteryModel || ""}`,
        Boolean(activeCtrl?.bUseUniversalFaceButtonGlyphs)
      );

      csList.slice(0, 4).forEach((c: any, idx: number) => {
        const cName = String(c?.strName || c?.name || "").trim() || "Controller";
        const cType = typeof c?.eControllerType === "number" ? c.eControllerType : null;
        const cConsolidated =
          cType !== null ? String(cs?.GetConsolidatedControllerType?.(cType) || "") : "";
        const cVid = typeof c?.unVendorID === "number" ? c.unVendorID : null;
        const cTypeStr =
          cType !== null ? String(cs?.GetControllerTypeString?.(cType) || "") : "";
        const cLabel = `${cName} ${cTypeStr}`;
        const cIconKind = classifyControllerIconKind(cType, cConsolidated, cVid, cLabel);
        const cKind = classifyControllerKind(
          cType,
          cConsolidated,
          cVid,
          cLabel,
          Boolean(c?.bUseUniversalFaceButtonGlyphs)
        );
        const isWireless = Boolean(c?.bBluetooth || c?.bWireless);
        let cPct = parseControllerBattery(c, isWireless);
        let cCharging = Boolean(c?.bCharging);

        const sysMatch = takeSysMatch(cIconKind, csList.length === 1);
        if (sysMatch) {
          if (cPct === null) cPct = sysMatch.pct;
          cCharging = cCharging || sysMatch.charging;
        }
        if (cPct === null && csList.length === 1 && domBatteryPct !== null) {
          cPct = domBatteryPct;
        }

        const cIsActive =
          activeIdx !== null
            ? c?.nControllerIndex === activeIdx || c?.nXInputIndex === activeIdx
            : idx === 0;

        controllers.push({
          id: String(c?.strSerialNumber || c?.nControllerIndex || idx),
          name: cName,
          shortName: formatShortControllerName(cName, cIconKind),
          iconKind: cIconKind,
          kind: cKind,
          batteryPct: cPct,
          charging: cCharging,
          isActive: cIsActive,
        });
      });

      const activeHudItem = controllers.find((item) => item.isActive) || controllers[0];
      if (batteryPct === null && activeHudItem?.batteryPct !== null && activeHudItem?.batteryPct !== undefined) {
        batteryPct = activeHudItem.batteryPct;
      }
    } else if (activeGlyphType !== null) {
      const consolidated = String(
        cs?.GetConsolidatedControllerType?.(activeGlyphType) || ""
      );
      const typeStr = String(cs?.GetControllerTypeString?.(activeGlyphType) || "");
      kind = classifyControllerKind(
        activeGlyphType,
        consolidated,
        null,
        `${typeStr} ${telemetry?.batteryModel || ""}`
      );
    }
  } catch {
    /* ignore */
  }

  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const connectedPads = Array.from(pads || []).filter((p) => p && p.connected) as Gamepad[];
    // Skip Valve's virtualized Xbox 360 wrapper (28de:11ff) when identifying physical hardware
    const physicalPad = connectedPads.find(
      (p) => !/vendor:\s*28de\s+product:\s*11ff/i.test(p.id)
    );
    const pad = physicalPad || connectedPads[0];
    if (pad) {
      connected = true;
      if (!resolvedFromStore) {
        const cleaned = pad.id.replace(/\s*\(.*?\)\s*/g, "").trim();
        if (cleaned && (physicalPad || name === "Controller")) {
          name = cleaned;
        }
        if (kind === "xbox" && physicalPad) {
          const idLower = pad.id.toLowerCase();
          const vidMatch = /vendor:\s*([0-9a-f]{4})/i.exec(idLower);
          const vid = vidMatch ? parseInt(vidMatch[1], 16) : null;
          kind = classifyControllerKind(null, "", vid, pad.id);
        }
      }
    }
  } catch {
    /* ignore */
  }

  if (kind === "xbox" && telemetry?.batteryModel) {
    kind = classifyControllerKind(null, "", null, telemetry.batteryModel);
  }

  if (batteryPct !== null) {
    connected = true;
  }

  const finalName = resolvedFromStore ? name : telemetry?.batteryModel || name;

  if (controllers.length === 0) {
    if (sysPool.length > 0) {
      connected = true;
      sysPool.slice(0, 4).forEach((item, idx) => {
        const label = `${item.model} ${item.source || ""}`;
        const iconKind = classifyControllerIconKind(null, "", null, label);
        const cKind = classifyControllerKind(null, "", null, label);
        controllers.push({
          id: `sys-${idx}-${item.source || item.model}`,
          name: item.model || "Controller",
          shortName: formatShortControllerName(item.model || "Controller", iconKind),
          iconKind,
          kind: cKind,
          batteryPct: item.pct,
          charging: item.charging,
          isActive: idx === 0,
        });
      });
    } else if (connected) {
      const iconKind = classifyControllerIconKind(null, "", null, finalName);
      controllers.push({
        id: "active-0",
        name: finalName,
        shortName: formatShortControllerName(finalName, iconKind),
        iconKind,
        kind,
        batteryPct,
        charging: false,
        isActive: true,
      });
    }
  }

  return {
    connected,
    name: finalName,
    batteryPct,
    kind,
    controllers: controllers.slice(0, 4),
  };
}

export function resolveNetworkHud(ownerDoc?: Document | null): NetworkHudState {
  const win = window as any;
  const net = win.SystemNetworkStore;
  const connected = Boolean(
    net ? net.hasInternetConnection ?? net.hasNetworkConnection : navigator.onLine
  );
  const isWifi = Boolean(net?.isWifiEnabled ?? true);
  let ssid = "";
  let bars = connected ? 4 : 0;

  try {
    const aps = Array.isArray(net?.accessPoints) ? net.accessPoints : [];
    const activeAp = aps.find((ap: any) => ap?.isConnected || ap?.is_Connected);
    if (activeAp) {
      ssid = String(activeAp.ssid || activeAp.displayName || "");
    }
  } catch {
    /* ignore */
  }

  try {
    const netEl = ownerDoc?.querySelector('[aria-label="Internet Settings"]');
    if (netEl) {
      const litCount = netEl.querySelectorAll('svg path[fill-opacity="1"]').length;
      if (litCount >= 1 && litCount <= 4) {
        bars = litCount;
      }
    }
  } catch {
    /* ignore */
  }

  return { connected, isWifi, bars, ssid };
}

export function isGameRunningNow(): boolean {
  const routerAny = Router as any;
  const win = window as any;
  const runningList = win.SteamUIStore?.RunningApps;
  return Boolean(
    routerAny?.MainRunningApp ||
      Number(win.SteamUIStore?.MainRunningAppID || 0) > 0 ||
      (Array.isArray(runningList) && runningList.length > 0)
  );
}

export function getHomeNavTree(ownerDoc?: Document | null): any {
  try {
    const sharedWin = getSharedSteamWindow(ownerDoc);
    const fnc = sharedWin?.FocusNavController;
    const ctx = fnc?.GetActiveContext?.();
    const trees = Array.isArray(ctx?.m_rgGamepadNavigationTrees)
      ? ctx.m_rgGamepadNavigationTrees
      : [];
    const found = trees.find((t: any) => t?.m_ID === "GamepadUI_Full_Root");
    if (found) return found;
    const active = fnc?.GetActiveNavTree?.();
    if (active?.m_ID === "GamepadUI_Full_Root") return active;
  } catch (err) {
    console.warn("[Cinder:Focus] Failed reading home nav tree:", err);
  }
  return null;
}

export function isSteamOverlayOrMenuOpen(ownerDoc?: Document | null): boolean {
  if (isGameRunningNow()) return true;
  try {
    const sharedWin = getSharedSteamWindow(ownerDoc);
    const ui = sharedWin?.SteamUIStore;
    const inst =
      ui?.WindowStore?.GamepadUIMainWindowInstance ||
      ui?.GetFocusedWindowInstance?.();
    if (Number(inst?.MenuStore?.m_eOpenSideMenu || 0) !== 0) return true;
    if (Boolean(inst?.m_bShowingGlobalModal)) return true;
    const activeTreeId = sharedWin?.FocusNavController?.GetActiveNavTree?.()?.m_ID;
    if (activeTreeId && activeTreeId !== "GamepadUI_Full_Root") return true;
    const doc = ownerDoc || (typeof document !== "undefined" ? document : null);
    if (doc) {
      const modals = doc.querySelectorAll<HTMLElement>(".ModalOverlayBackground, .FullModalOverlay");
      for (const el of Array.from(modals)) {
        if (el.closest(".bh-root")) continue;
        const winView = doc.defaultView || window;
        const st = winView.getComputedStyle(el);
        if (
          st.display === "none" ||
          st.visibility === "hidden" ||
          st.pointerEvents === "none" ||
          parseFloat(st.opacity || "1") <= 0.01
        ) {
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return true;
        }
      }
    }
  } catch (err) {
    console.warn("[Cinder:Focus] Failed checking overlay/menu state:", err);
  }
  return false;
}

const BLADES_ACCENTS = [
  "#5aa3f0",
  "#d98b4f",
  "#7b8cf5",
  "#55b39b",
  "#d66a65",
  "#9b82f3",
  "#57a9c8",
  "#c99d4b",
];

const NEEDS_UPDATE_STATUSES = new Set([18, 19, 28, 29, 32]);
const DOWNLOADING_STATUSES = new Set([3, 4, 5, 24, 25]);

const RETRO_PLATFORMS = new Set([
  "PS1",
  "PS2",
  "Wii / GC",
  "Wii U",
  "3DS",
  "N64",
  "SNES",
  "GBA",
  "DS",
  "PSP",
  "Genesis",
  "Emulators",
]);

function resolvePlatformBucket(platform: string, isNonSteam: boolean): LibPlatformV8 | "other" {
  if (!isNonSteam || platform === "Steam") return "Steam";
  if (platform === "PS3") return "PS3";
  if (platform === "Switch") return "Switch";
  if (RETRO_PLATFORMS.has(platform)) return "retro";
  return "other";
}

export function getCurrentSteamAccountId(): number {
  const win = window as any;
  try {
    const direct = Number(win.App?.m_CurrentUser?.accountid || 0);
    if (Number.isInteger(direct) && direct > 0) return direct;
    const sid = String(win.App?.m_CurrentUser?.strSteamID || "").trim();
    if (/^\d{15,}$/.test(sid)) {
      const base = BigInt("76561197960265728");
      const acct = Number(BigInt(sid) - base);
      if (Number.isInteger(acct) && acct > 0) return acct;
    }
  } catch (err) {
    console.warn("[Cinder:Account] Failed resolving current Steam account ID:", err);
  }
  return 0;
}

const friendNameCache = new Map<number, string>();

export function resolveSteamUserName(accountId: number): string {
  if (!accountId || accountId <= 0) return "Family";
  const cached = friendNameCache.get(accountId);
  if (cached) return cached;
  const win = window as any;
  try {
    const f = win.friendStore;
    const state = f?.GetFriendState?.(accountId);
    const direct = String(state?.display_name || state?.persona?.m_strPlayerName || "").trim();
    if (direct) {
      friendNameCache.set(accountId, direct);
      return direct;
    }
    const list = Array.isArray(f?.allFriends) ? f.allFriends : [];
    const hit = list.find((item: any) => Number(item?.accountid) === accountId);
    const hitName = String(hit?.display_name || hit?.persona?.m_strPlayerName || "").trim();
    if (hitName) {
      friendNameCache.set(accountId, hitName);
      return hitName;
    }
  } catch (err) {
    console.warn("[Cinder:Friends] Failed resolving friend name:", err);
  }
  return "Family";
}

export function readFullBladesCatalog(
  shortcutsMeta: Record<string, ShortcutMeta>,
  localArtMap: Record<string, LocalArtEntry>,
  mediaPort: number,
  mediaToken: string
): BladesGame[] {
  const win = window as any;
  const appStore = win.appStore;
  const collectionStore = win.collectionStore;
  const currentAcctId = getCurrentSteamAccountId();

  const favSet = new Set<number>(
    (collectionStore?.favoriteCollection?.allApps || []).map((a: any) => Number(a?.appid))
  );
  const recentOrder = new Map<number, number>();
  (collectionStore?.recentAppsCollection?.allApps || []).forEach((a: any, idx: number) => {
    recentOrder.set(Number(a?.appid), idx);
  });

  const allApps = getOverviewArray();
  const seenIds = new Set<number>();
  const games: BladesGame[] = [];

  for (const app of allApps) {
    if (!app) continue;
    const rawAppid = Number(app.appid);
    if (!rawAppid) continue;
    const unsignedId = rawAppid >>> 0;
    if (seenIds.has(unsignedId)) continue;

    const appType = Number(app.app_type || 0);
    const isNonSteam = appType === 1073741824 || Boolean(app.BIsModOrShortcut?.());
    const isSteam = appType === 1 || appType === 8;
    if (!isNonSteam && !isSteam) continue;

    const rawTitle = String(app.display_name || "").trim();
    if (!rawTitle) continue;
    const lowerTitle = rawTitle.toLowerCase();
    if (IGNORED_PREFIXES.some((prefix) => lowerTitle.startsWith(prefix))) continue;
    if (isNonSteam && lowerTitle.endsWith(".msi")) continue;

    const keyStr = String(unsignedId);
    const sMeta = shortcutsMeta[keyStr];
    const isUtility = Boolean(sMeta?.isUtility);
    if (isUtility) continue;

    seenIds.add(unsignedId);
    const title = isNonSteam ? cleanShortcutDisplayTitle(rawTitle) : rawTitle;
    const platform = isNonSteam ? (sMeta?.platform || "Linux App") : "Steam";
    const runtime = isNonSteam
      ? (sMeta?.runtime || "Non-Steam Shortcut")
      : (app.os_type === 16 ? "SteamOS Native" : "Proton Compatibility");

    const localArt = localArtMap[keyStr] || localArtMap[String(rawAppid)] || {};
    const customHeroes: string[] = appStore?.GetCustomHeroImageURLs?.(app) || [];
    const customLogos: string[] = appStore?.GetCustomLogoImageURLs?.(app) || [];
    const customLands: string[] = appStore?.GetCustomLandcapeImageURLs?.(app) || [];
    const customVerts: string[] = appStore?.GetCustomVerticalCapsuleURLs?.(app) || [];
    const defaultVert: string = !isNonSteam ? (appStore?.GetVerticalCapsuleURLForApp?.(app) || "") : "";

    const localHero = localArt.hero ? toLocalMediaUrl(localArt.hero, mediaPort, mediaToken, localArt.v) : "";
    const localLogo = localArt.logo ? toLocalMediaUrl(localArt.logo, mediaPort, mediaToken, localArt.v) : "";
    const localHeader = localArt.header ? toLocalMediaUrl(localArt.header, mediaPort, mediaToken, localArt.v) : "";
    const localPoster = localArt.poster ? toLocalMediaUrl(localArt.poster, mediaPort, mediaToken, localArt.v) : "";

    const headerFn = String(app.header_filename || "");
    const capsuleFn = String(app.library_capsule_filename || "");
    const hashedCdnHeader =
      !isNonSteam && headerFn
        ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${unsignedId}/${headerFn}`
        : "";
    const hashedCdnCapsule =
      !isNonSteam && capsuleFn
        ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${unsignedId}/${capsuleFn}`
        : "";

    const steamHero = !isNonSteam
      ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${unsignedId}/library_hero.jpg`
      : "";
    const steamLogo = !isNonSteam
      ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${unsignedId}/logo.png`
      : "";
    const steamHeader = !isNonSteam
      ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${unsignedId}/header.jpg`
      : "";
    const steamCapsule616 = !isNonSteam
      ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${unsignedId}/capsule_616x353.jpg`
      : "";
    const steamPoster2x = !isNonSteam
      ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${unsignedId}/library_600x900_2x.jpg`
      : "";
    const steamPoster1x = !isNonSteam
      ? `https://shared.steamstatic.com/store_item_assets/steam/apps/${unsignedId}/library_600x900.jpg`
      : "";

    // Prioritize real SteamGridDB / local custom grid artwork ahead of fallback CDN assets
    const heroCandidates = Array.from(
      new Set([localHero, ...customHeroes, steamHero, localHeader, ...customLands, hashedCdnHeader].filter(Boolean))
    );
    const logoCandidates = Array.from(
      new Set([localLogo, ...customLogos, steamLogo].filter(Boolean))
    );
    const dedicatedHeaders = [localHeader, ...customLands, hashedCdnHeader, steamHeader, steamCapsule616].filter(Boolean);
    const headerCandidates = Array.from(
      new Set([...dedicatedHeaders, localHero, steamHero].filter(Boolean))
    );
    const posterCandidates = Array.from(
      new Set([
        localPoster,
        ...customVerts,
        hashedCdnCapsule,
        defaultVert,
        steamPoster2x,
        steamPoster1x,
        localHeader,
        ...customLands,
        hashedCdnHeader,
      ].filter(Boolean))
    );

    const installed = isNonSteam ? true : Boolean(app.installed);
    const displayStatus = Number(app.display_status || 0);
    const needsUpdate = !isNonSteam && installed && NEEDS_UPDATE_STATUSES.has(displayStatus);
    const isDownloading = !isNonSteam && DOWNLOADING_STATUSES.has(displayStatus);

    const lastPlayedTs = Math.max(
      Number(app.rt_last_time_played || 0),
      Number(app.rt_last_time_locally_played || 0)
    );
    const playedOrInstalledTs = Number(app.rt_last_time_played_or_installed || 0);
    const purchasedTs = Number(app.rt_purchased_time || 0);
    const addedTs = isNonSteam ? Number(sMeta?.addedTs || 0) : purchasedTs;
    const recentBoost = recentOrder.has(rawAppid) ? (1000000 - (recentOrder.get(rawAppid) || 0)) : 0;
    const activityTs = Math.max(
      lastPlayedTs,
      playedOrInstalledTs,
      lastPlayedTs === 0 ? purchasedTs : 0,
      addedTs
    );

    const ownerAccountId = Number(app.owner_account_id || 0);
    const isFamilyShared =
      !isNonSteam && ownerAccountId > 0 && currentAcctId > 0 && ownerAccountId !== currentAcctId;
    const ownerName = isFamilyShared ? resolveSteamUserName(ownerAccountId) : "";

    games.push({
      appid: unsignedId,
      gameid: String(app.GetGameID?.() || app.gameid || unsignedId),
      title,
      platform,
      platformBucket: resolvePlatformBucket(platform, isNonSteam),
      runtime,
      exeHint: String(sMeta?.exeHint || ""),
      isNonSteam,
      isUtility: false,
      installed,
      displayStatus,
      needsUpdate,
      isDownloading,
      playtimeHours: formatPlaytimeHours(app.minutes_playtime_forever),
      lastPlayedTs,
      purchasedTs,
      addedTs,
      recentActivityTs: activityTs > 0 ? activityTs : recentBoost,
      lastPlayedLabel: formatLastPlayed(lastPlayedTs),
      storageSize: isNonSteam
        ? "Local Shortcut"
        : installed
        ? formatBytes(app.size_on_disk)
        : "Not installed",
      storageBytes: isNonSteam ? 0 : Number(app.size_on_disk || 0),
      cloudStatus: isNonSteam ? "Local Save" : "Steam Cloud",
      favorite: favSet.has(rawAppid) || favSet.has(unsignedId) || Boolean(collectionStore?.BIsFavorite?.(app)),
      isFamilyShared,
      ownerAccountId,
      ownerName,
      monogram: isNonSteam ? platform : "",
      accent: BLADES_ACCENTS[Math.abs(unsignedId) % BLADES_ACCENTS.length],
      fallbackGradient: FALLBACK_GRADIENTS[Math.abs(unsignedId) % FALLBACK_GRADIENTS.length],
      heroCandidates,
      logoCandidates,
      headerCandidates,
      posterCandidates,
      hasWideCover: dedicatedHeaders.length > 0,
    });
  }

  games.sort((a, b) => {
    if (b.recentActivityTs !== a.recentActivityTs) return b.recentActivityTs - a.recentActivityTs;
    if (b.playtimeHours !== a.playtimeHours) return b.playtimeHours - a.playtimeHours;
    return a.title.localeCompare(b.title);
  });

  return games;
}

export function getRunningAppInfo(): RunningAppState | null {
  try {
    const routerAny = Router as any;
    const win = window as any;
    const mru = routerAny?.MainRunningApp;
    const runningList = win.SteamUIStore?.RunningApps;
    const firstRunning = Array.isArray(runningList) && runningList.length > 0 ? runningList[0] : null;
    const rawId = Number(mru?.appid || win.SteamUIStore?.MainRunningAppID || firstRunning?.appid || 0);
    if (!rawId) return null;
    const unsignedId = rawId >>> 0;
    const overview = win.appStore?.GetAppOverviewByAppID?.(rawId) || win.appStore?.GetAppOverviewByAppID?.(unsignedId);
    const title = String(mru?.display_name || firstRunning?.display_name || overview?.display_name || "Running Game");
    const gameid = String(mru?.GetGameID?.() || mru?.gameid || firstRunning?.gameid || overview?.GetGameID?.() || unsignedId);
    return { appid: unsignedId, gameid, title };
  } catch (err) {
    console.warn("[Cinder:Running] Failed reading running app:", err);
    return null;
  }
}

export function resumeRunningApp(appid: number, gameid: string): void {
  const win = window as any;
  const routerAny = Router as any;
  try {
    if (typeof win.SteamClient?.Apps?.RaiseWindowForGame === "function") {
      win.SteamClient.Apps.RaiseWindowForGame(gameid);
    }
    if (typeof routerAny?.NavigateToRunningApp === "function") {
      routerAny.NavigateToRunningApp();
      return;
    }
  } catch (err) {
    console.warn("[Cinder:Running] Resume failed, falling back to RunGame:", err);
  }
  launchSteamGameId(gameid, appid);
}

export function terminateRunningApp(gameid: string): void {
  const win = window as any;
  try {
    if (typeof win.SteamClient?.Apps?.TerminateApp === "function") {
      win.SteamClient.Apps.TerminateApp(gameid, false);
    }
  } catch (err) {
    console.warn("[Cinder:Running] TerminateApp failed:", err);
  }
}

export function formatTransferRate(bps: number): string {
  if (!Number.isFinite(bps) || bps <= 0) return "0 MB/s";
  if (bps >= 1024 * 1024) {
    return `${(bps / (1024 * 1024)).toFixed(1)} MB/s`;
  }
  return `${Math.round(bps / 1024)} KB/s`;
}

export function formatEtaDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "Calculating...";
  if (sec < 60) return "< 1m left";
  if (sec < 3600) return `${Math.round(sec / 60)}m left`;
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return `${h}h ${m}m left`;
}

export function openSteamDownloadsPage(): void {
  clearHomeLaunchedApp();
  try {
    Navigation.Navigate("/downloads");
  } catch (err) {
    console.warn("[Cinder:Downloads] Navigate /downloads failed:", err);
  }
}

export function toggleActiveDownloadPause(appid: number, paused: boolean): boolean {
  const win = window as any;
  try {
    const dl = win.downloadsStore;
    const clientId = String(dl?.CurrentViewingRemoteClientID ?? "0");
    if (typeof win.SteamClient?.Downloads?.EnableAllDownloads === "function") {
      win.SteamClient.Downloads.EnableAllDownloads(Boolean(paused), clientId);
      return true;
    }
    if (paused) {
      if (typeof win.SteamClient?.Downloads?.ResumeAppUpdate === "function") {
        win.SteamClient.Downloads.ResumeAppUpdate(appid, clientId);
        return true;
      }
    } else if (typeof win.SteamClient?.Downloads?.PauseAppUpdate === "function") {
      win.SteamClient.Downloads.PauseAppUpdate(appid, clientId);
      return true;
    }
  } catch (err) {
    console.warn("[Cinder:Downloads] Toggle pause failed:", err);
  }
  return false;
}

export function prioritizeQueuedDownload(appid: number): boolean {
  const win = window as any;
  try {
    const dl = win.downloadsStore;
    const clientId = String(dl?.CurrentViewingRemoteClientID ?? "0");
    if (typeof win.SteamClient?.Downloads?.SetQueueIndex === "function") {
      win.SteamClient.Downloads.SetQueueIndex(appid, 0, clientId);
      if (typeof win.SteamClient?.Downloads?.EnableAllDownloads === "function") {
        win.SteamClient.Downloads.EnableAllDownloads(true, clientId);
      }
      return true;
    }
  } catch (err) {
    console.warn("[Cinder:Downloads] Prioritize queued download failed:", err);
  }
  return false;
}

export function readDownloadHudState(): DownloadHudState {
  const win = window as any;
  const empty: DownloadHudState = {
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
  };
  try {
    const dl = win.downloadsStore;
    const ov = dl?.LocalDownloadOverview || dl?.DownloadOverview || dl?.m_DownloadOverview;
    const queuedList = Array.isArray(dl?.QueuedTransfers) ? dl.QueuedTransfers : [];
    let appid = Number(ov?.update_appid || 0);
    const state = String(ov?.update_state || "None");
    const paused = Boolean(ov?.paused);
    if (appid === 0 && paused) {
      const firstQueued = queuedList.find(
        (t: any) => !t?.completed && Number(t?.appid || 0) > 0
      );
      if (firstQueued) appid = Number(firstQueued.appid || 0);
    }
    if (!appid || (state === "None" && !paused)) {
      return empty;
    }
    const overview = win.appStore?.GetAppOverviewByAppID?.(appid);
    const title = String(overview?.display_name || "Downloading");
    const rawPct = Number(ov?.overall_percent_complete ?? ov?.progress ?? 0);
    const pct = Math.max(0, Math.min(100, Math.round(rawPct > 0 && rawPct < 1 ? rawPct * 100 : rawPct)));
    const isAllocating = !paused && /prealloc|alloc|starting/i.test(state);
    let stateLabel = "";
    if (paused) stateLabel = "Paused";
    else if (/stopping/i.test(state)) stateLabel = "Pausing";
    else if (isAllocating) stateLabel = /starting/i.test(state) ? "Starting" : "Allocating";
    else if (/verify|validat/i.test(state)) stateLabel = "Verifying";
    else if (/patch|stag|unpack|committ/i.test(state)) stateLabel = "Patching";
    else if (/download/i.test(state)) stateLabel = "Downloading";
    else stateLabel = ov?.update_is_install ? "Installing" : "Updating";
    const netBps = Math.max(0, Number(ov?.update_network_bytes_per_second || 0));
    const diskBps = Math.max(0, Number(ov?.update_disc_bytes_per_second || 0));
    const etaSec = Number(ov?.overall_estimated_time_remaining_sec ?? -1);
    const seenQueueIds = new Set<number>();
    const queuedItems: QueuedTransferItem[] = queuedList
      .filter((t: any) => {
        const qid = Number(t?.appid || 0);
        if (qid <= 0 || qid === appid || t?.completed || t?.active) return false;
        if (seenQueueIds.has(qid)) return false;
        seenQueueIds.add(qid);
        return true;
      })
      .sort((a: any, b: any) => Number(a?.queue_index ?? 999) - Number(b?.queue_index ?? 999))
      .map((t: any) => {
        const qid = Number(t?.appid || 0);
        const qOverview = win.appStore?.GetAppOverviewByAppID?.(qid);
        return {
          appid: qid,
          title: String(qOverview?.display_name || `App ${qid}`),
        };
      });
    const queuedCount = queuedItems.length;
    return {
      active: true,
      appid,
      title,
      pct,
      paused,
      state,
      stateLabel,
      isAllocating,
      netBps,
      diskBps,
      etaSec,
      queuedCount,
      queuedItems,
    };
  } catch (err) {
    console.warn("[Cinder:Downloads] Failed reading download overview:", err);
    return empty;
  }
}

export function queueAppUpdate(appid: number, gameid: string): void {
  const win = window as any;
  try {
    if (typeof win.SteamClient?.Downloads?.QueueAppUpdate === "function") {
      win.SteamClient.Downloads.QueueAppUpdate(appid, 0);
      return;
    }
  } catch (err) {
    console.warn("[Cinder:Downloads] QueueAppUpdate failed:", err);
  }
  launchSteamGameId(gameid, appid);
}

export function openSteamStorePage(appid: number): void {
  const win = window as any;
  clearHomeLaunchedApp();
  try {
    if (typeof win.SteamClient?.Apps?.ShowStore === "function") {
      win.SteamClient.Apps.ShowStore(appid);
      return;
    }
  } catch (err) {
    console.warn("[Cinder:Store] ShowStore failed:", err);
  }
  openSteamAppPage({ appid });
}

export function openProtonDbPage(appid: number): void {
  if (!appid || appid <= 0) return;
  const url = `https://www.protondb.com/app/${appid}`;
  clearHomeLaunchedApp();
  try {
    if (typeof Navigation.NavigateToExternalWeb === "function") {
      Navigation.NavigateToExternalWeb(url);
      return;
    }
  } catch (err) {
    console.warn("[Cinder:ProtonDB] NavigateToExternalWeb failed:", err);
  }
  try {
    const win = window as any;
    const sharedWin = getSharedSteamWindow();
    const sysApi = sharedWin?.SteamClient?.System || win.SteamClient?.System;
    sysApi?.OpenInSystemBrowser?.(url);
  } catch (err) {
    console.warn("[Cinder:ProtonDB] OpenInSystemBrowser failed:", err);
  }
}

export interface SystemAudioState {
  deviceId: number;
  deviceName: string;
  volume: number;
}

export async function readSystemAudioState(): Promise<SystemAudioState | null> {
  try {
    const res = await (window as any)?.SteamClient?.System?.Audio?.GetDevices?.();
    const list: any[] = Array.isArray(res?.vecDevices) ? res.vecDevices : [];
    const activeId = Number(res?.activeOutputDeviceId || 0);
    const dev =
      list.find((d) => Number(d?.id) === activeId && d?.bHasOutput) ||
      list.find((d) => Boolean(d?.bIsDefaultOutputDevice) && Boolean(d?.bHasOutput)) ||
      list.find((d) => Boolean(d?.bHasOutput));
    if (!dev) return null;
    const rawVol = Number(dev?.flOutputVolume ?? 0);
    return {
      deviceId: Number(dev.id),
      deviceName: String(dev?.sName || "Audio Output"),
      volume: Number.isFinite(rawVol) ? Math.max(0, Math.min(1, rawVol)) : 0,
    };
  } catch (err) {
    console.warn("[Cinder:Audio] Failed reading system output volume:", err);
    return null;
  }
}

export function setSystemAudioVolume(deviceId: number, volume: number): void {
  try {
    const clamped = Math.max(0, Math.min(1, volume));
    (window as any)?.SteamClient?.System?.Audio?.SetDeviceVolume?.(deviceId, 1, clamped);
  } catch (err) {
    console.warn("[Cinder:Audio] Failed setting system output volume:", err);
  }
}

export function subscribeSystemBrightness(onValue: (pct01: number) => void): () => void {
  try {
    const disp = (window as any)?.SteamClient?.System?.Display;
    if (typeof disp?.RegisterForBrightnessChanges !== "function") return () => {};
    const sub = disp.RegisterForBrightnessChanges((info: any) => {
      const val = Number(info?.flBrightness ?? info?.brightness ?? info);
      if (Number.isFinite(val)) {
        onValue(Math.max(0.05, Math.min(1, val)));
      }
    });
    return () => {
      try {
        sub?.unregister?.();
        sub?.Unregister?.();
      } catch (err) {
        console.warn("[Cinder:Display] Unregister brightness listener skipped:", err);
      }
    };
  } catch (err) {
    console.warn("[Cinder:Display] Failed subscribing to brightness:", err);
    return () => {};
  }
}

export function setSystemBrightness(val: number): void {
  try {
    const clamped = Math.max(0.05, Math.min(1, val));
    (window as any)?.SteamClient?.System?.Display?.SetBrightness?.(clamped);
  } catch (err) {
    console.warn("[Cinder:Display] Failed setting brightness:", err);
  }
}

export function openSteamQuickAccessMenu(): void {
  try {
    const menuStore = getGamepadWindowInstance()?.MenuStore;
    if (typeof menuStore?.OpenQuickAccessMenu === "function") {
      menuStore.OpenQuickAccessMenu();
      return;
    }
    if (typeof menuStore?.OpenSideMenu === "function") {
      menuStore.OpenSideMenu(2);
    }
  } catch (err) {
    console.warn("[Cinder:Menu] Failed opening Steam Quick Access:", err);
  }
}

export function openSteamSettingsRoute(path: string): void {
  clearHomeLaunchedApp();
  try {
    Navigation.Navigate(path);
  } catch (err) {
    console.warn("[Cinder:Settings] Navigate failed:", err);
  }
}

export function triggerSystemPower(action: "sleep" | "restart" | "shutdown"): void {
  try {
    const sys = (window as any)?.SteamClient?.System;
    if (action === "sleep") {
      if (typeof sys?.SuspendPC === "function") {
        sys.SuspendPC();
        return;
      }
    } else if (action === "restart") {
      if (typeof sys?.RestartPC === "function") {
        sys.RestartPC();
        return;
      }
    } else if (action === "shutdown") {
      if (typeof sys?.ShutdownPC === "function") {
        sys.ShutdownPC();
        return;
      }
    }
  } catch (err) {
    console.warn(`[Cinder:Power] Failed executing ${action}:`, err);
  }
}

export interface CinderSenseBridgeState {
  installed: boolean;
  enabled: boolean;
  statusText: string;
  audioHapticsActive: boolean;
  audioHapticsMode: "off" | "subtle" | "normal" | "strong";
  error?: string;
}

export interface CinderSenseBridge {
  version: number;
  getState: () => CinderSenseBridgeState;
  subscribe?: (fn: (state: CinderSenseBridgeState) => void) => (() => void) | void;
  setEnabled: (enabled: boolean) => Promise<void> | void;
  cycleAudioHaptics?: () => Promise<void> | void;
}

export function getCinderSenseBridge(ownerDoc?: Document | null): CinderSenseBridge | null {
  const sharedWin = getSharedSteamWindow(ownerDoc);
  const candidate = sharedWin?.__cinderSenseBridge || (window as any)?.__cinderSenseBridge;
  if (candidate && typeof candidate.getState === "function" && typeof candidate.setEnabled === "function") {
    return candidate as CinderSenseBridge;
  }
  return null;
}
