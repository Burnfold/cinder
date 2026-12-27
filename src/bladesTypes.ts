export type SelectMenuMode = "control" | "customize";
export type DisplayScaleSetting = "auto" | "tv" | "handheld";
export type FocusStyle = "blend" | "contrast" | "backglow";
export type PadStyleSetting = "auto" | "xbox" | "ps" | "nintendo" | "dots";
export type ResolvedPadStyle = "xbox" | "ps" | "nintendo" | "dots";
export type SoundPackId = "off" | "ember" | "nocturne" | "theater" | "hearth" | "horizon";
export type BladeMode = "glide" | "sweep";
export type LavaSpeed = "calm" | "flow" | "lively";
export type TileAspect = "square" | "tall";
export type HomeTileAspect = "wide" | "square" | "tall";
export type HomeWideSize = "compact" | "balanced" | "large";

export interface QueuedTransferItem {
  appid: number;
  title: string;
}
export type LibDensity = "cozy" | "balanced" | "compact";
export type LibSortV8 = "recent" | "alpha" | "hours" | "size";
export type LibScopeV8 = "all" | "installed" | "favorites" | "finish" | "custom" | "emulators" | "dismissed";
export type LibPlatformV8 = string;

export type BladesSectionId = "home" | "family" | "library";

export interface BladesGame {
  appid: number;
  gameid: string;
  title: string;
  platform: string;
  platformBucket: LibPlatformV8 | "other";
  runtime: string;
  exeHint: string;
  isNonSteam: boolean;
  isUtility: boolean;
  installed: boolean;
  displayStatus: number;
  needsUpdate: boolean;
  isDownloading: boolean;
  playtimeHours: number;
  lastPlayedTs: number;
  purchasedTs: number;
  addedTs: number;
  recentActivityTs: number;
  lastPlayedLabel: string;
  storageSize: string;
  storageBytes: number;
  cloudStatus: string;
  favorite: boolean;
  isFamilyShared: boolean;
  ownerAccountId: number;
  ownerName: string;
  monogram: string;
  accent: string;
  fallbackGradient: string;
  heroCandidates: string[];
  logoCandidates: string[];
  headerCandidates: string[];
  posterCandidates: string[];
  hasWideCover?: boolean;
}

export interface StoreScreenshot {
  label: string;
  thumbnail: string;
  full: string;
}

export interface StoreTrailer {
  id?: number;
  name: string;
  thumbnail: string;
  hls?: string;
  mp4: string;
  webm: string;
}

export interface StoreDetailsData {
  ok: boolean;
  offline?: boolean;
  isShortcut?: boolean;
  notFound?: boolean;
  appid?: number;
  name?: string;
  shortDescription?: string;
  releaseYear?: string;
  developers?: string[];
  publishers?: string[];
  genres?: string[];
  players?: string;
  controllerSupport?: string;
  reviewLabel?: string;
  reviewPct?: number | null;
  protonTier?: string;
  screenshots?: StoreScreenshot[];
  trailers?: StoreTrailer[];
  trailer?: StoreTrailer | null;
  fetchedAt?: number;
}

export interface DownloadHudState {
  active: boolean;
  appid: number;
  title: string;
  pct: number;
  paused: boolean;
  state: string;
  stateLabel: string;
  isAllocating: boolean;
  netBps: number;
  diskBps: number;
  etaSec: number;
  queuedCount: number;
  queuedItems: QueuedTransferItem[];
}

export interface RunningAppState {
  appid: number;
  gameid: string;
  title: string;
}

export interface ToastItem {
  id: number;
  message: string;
  subtitle?: string;
  variant?: "default" | "amber";
  actionLabel?: string;
  onAction?: () => void;
}
