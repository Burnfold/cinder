import { callable } from "@decky/api";
import { useEffect, useState } from "react";
import type {
  BladeMode,
  DisplayScaleSetting,
  FocusStyle,
  HomeTileAspect,
  HomeWideSize,
  LavaSpeed,
  LibDensity,
  LibScopeV8,
  LibSortV8,
  PadStyleSetting,
  SelectMenuMode,
  SoundPackId,
  StoreDetailsData,
  TileAspect,
} from "./bladesTypes";

export interface PluginSettings {
  schemaVersion?: number;
  enabled: boolean;
  hideSteamFooter: boolean;
  customVideoPath: string;
  finishAppIds: number[];
  bladesFocusStyle: FocusStyle;
  bladesPadStyle: PadStyleSetting;
  bladesDisplayScale: DisplayScaleSetting;
  bladesSoundPack: SoundPackId;
  bladesSfxVolume: number;
  bladesAmbienceId: string;
  bladesAmbienceVolume: number;
  bladesThemeSideMenus: boolean;
  bladesLowBatteryToast: boolean;
  bladesTransition: BladeMode;
  bladesBgId: string;
  bladesLavaSpeed: LavaSpeed;
  bladesHomeTileMode: HomeTileAspect;
  bladesHomeWideSize: HomeWideSize;
  bladesLibTileMode: TileAspect;
  bladesLibSize: LibDensity;
  bladesLibScope: LibScopeV8;
  bladesLibSort: LibSortV8;
  bladesSelectMode: SelectMenuMode;
  bladesPinnedIds: number[];
  bladesDismissedIds: number[];
  bladesSeenArrivalIds: number[];
  bladesBaselineInitialized: boolean;
  bladesBaselineNonSteamIds: number[];
}

export interface ShortcutMeta {
  platform: string;
  runtime: string;
  isEmulator?: boolean;
  isUtility: boolean;
  addedTs?: number;
  exeHint?: string;
}

export interface TelemetryController {
  model: string;
  pct: number;
  charging: boolean;
  source?: string;
}

export interface SystemTelemetry {
  batteryPct: number | null;
  batteryModel: string;
  controllers?: TelemetryController[];
  ssd2FreeGb: number | null;
  internalFreeGb: number | null;
}

export interface VideoBgOption {
  id: string;
  label: string;
  videoPath: string;
  posterPath: string;
}

export interface AmbienceTrackOption {
  id: string;
  label: string;
  path: string;
  isCustom?: boolean;
}

export interface LocalArtEntry {
  hero?: string;
  logo?: string;
  poster?: string;
  header?: string;
  v?: number;
}

export interface PluginStoreState {
  loaded: boolean;
  pluginDir: string;
  mediaPort: number;
  mediaToken: string;
  hasBacklight: boolean;
  settings: PluginSettings;
  shortcutsMeta: Record<string, ShortcutMeta>;
  localArtMap: Record<string, LocalArtEntry>;
  telemetry: SystemTelemetry;
  ambienceTracks: AmbienceTrackOption[];
  videoBackgrounds: VideoBgOption[];
}

export const DEFAULT_SETTINGS: PluginSettings = {
  schemaVersion: 2,
  enabled: true,
  hideSteamFooter: true,
  customVideoPath: "",
  finishAppIds: [],
  bladesFocusStyle: "blend",
  bladesPadStyle: "auto",
  bladesDisplayScale: "auto",
  bladesSoundPack: "ember",
  bladesSfxVolume: 0.55,
  bladesAmbienceId: "weightless_drift",
  bladesAmbienceVolume: 0.1,
  bladesThemeSideMenus: true,
  bladesLowBatteryToast: true,
  bladesTransition: "glide",
  bladesBgId: "adaptive-lava",
  bladesLavaSpeed: "flow",
  bladesHomeTileMode: "square",
  bladesHomeWideSize: "balanced",
  bladesLibTileMode: "tall",
  bladesLibSize: "balanced",
  bladesLibScope: "installed",
  bladesLibSort: "recent",
  bladesSelectMode: "control",
  bladesPinnedIds: [],
  bladesDismissedIds: [],
  bladesSeenArrivalIds: [],
  bladesBaselineInitialized: false,
  bladesBaselineNonSteamIds: [],
};

export function normalizeIdList(raw: unknown, maxLen = 500): number[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const val of raw) {
    const id = Number(val);
    if (Number.isInteger(id) && id > 0 && !seen.has(id)) {
      seen.add(id);
      out.push(id);
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

const getPluginEnv = callable<
  [],
  {
    settings: Partial<PluginSettings>;
    pluginDir: string;
    mediaPort?: number;
    mediaToken?: string;
    hasBacklight?: boolean;
  }
>("get_plugin_env");
const switchToDesktopRpc = callable<[], { ok: boolean; error?: string }>("switch_to_desktop");
const savePluginSettings = callable<[Partial<PluginSettings>], PluginSettings>("save_plugin_settings");
const getShortcutsMetadataRpc = callable<[], Record<string, ShortcutMeta>>("get_shortcuts_metadata");
const getSystemTelemetryRpc = callable<[], SystemTelemetry>("get_system_telemetry");
const listAmbienceTracksRpc = callable<[], AmbienceTrackOption[]>("list_ambience_tracks");
const listVideoBackgroundsRpc = callable<[], VideoBgOption[]>("list_video_backgrounds");
const getLocalLibraryArtRpc = callable<[number[]], Record<string, LocalArtEntry>>("get_local_library_art");
const getStoreDetailsRpc = callable<[number], StoreDetailsData>("get_store_details");

const storeDetailsMemCache = new Map<number, StoreDetailsData>();
const storeDetailsInFlight = new Map<number, Promise<StoreDetailsData | null>>();

export async function getStoreDetails(appid: number): Promise<StoreDetailsData | null> {
  if (!Number.isInteger(appid) || appid <= 0 || appid >= 0x80000000) {
    return null;
  }
  const hit = storeDetailsMemCache.get(appid);
  if (hit) return hit;
  const pending = storeDetailsInFlight.get(appid);
  if (pending) return pending;

  const task = getStoreDetailsRpc(appid)
    .then((res) => {
      if (res && typeof res === "object" && res.ok) {
        storeDetailsMemCache.set(appid, res);
        return res;
      }
      return res || null;
    })
    .catch((err) => {
      console.warn("[Cinder:Store] Store details RPC failed:", err);
      return null;
    })
    .finally(() => {
      storeDetailsInFlight.delete(appid);
    });

  storeDetailsInFlight.set(appid, task);
  return task;
}

let storeState: PluginStoreState = {
  loaded: false,
  pluginDir: "",
  mediaPort: 0,
  mediaToken: "",
  hasBacklight: false,
  settings: { ...DEFAULT_SETTINGS },
  shortcutsMeta: {},
  localArtMap: {},
  telemetry: {
    batteryPct: null,
    batteryModel: "",
    controllers: [],
    ssd2FreeGb: null,
    internalFreeGb: null,
  },
  ambienceTracks: [],
  videoBackgrounds: [],
};

const listeners = new Set<(s: PluginStoreState) => void>();

function emit() {
  for (const fn of listeners) {
    try {
      fn(storeState);
    } catch (err) {
      console.warn("[Cinder:Store] Listener failed:", err);
    }
  }
}

export function subscribeStore(fn: (s: PluginStoreState) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getStore(): PluginStoreState {
  return storeState;
}

export async function initPluginStore(): Promise<void> {
  try {
    const [env, shortcutsMeta, telemetry, ambienceTracks, videoBackgrounds] = await Promise.all([
      getPluginEnv(),
      getShortcutsMetadataRpc().catch((err) => {
        console.warn("[Cinder:Store] shortcuts RPC failed:", err);
        return {};
      }),
      getSystemTelemetryRpc().catch((err) => {
        console.warn("[Cinder:Store] telemetry RPC failed:", err);
        return storeState.telemetry;
      }),
      listAmbienceTracksRpc().catch((err) => {
        console.warn("[Cinder:Store] ambience tracks RPC failed:", err);
        return [];
      }),
      listVideoBackgroundsRpc().catch((err) => {
        console.warn("[Cinder:Store] video backgrounds RPC failed:", err);
        return [];
      }),
    ]);

    const rawSettings = env?.settings || {};
    const rawScale = String(rawSettings.bladesDisplayScale || "auto").toLowerCase();
    const bladesDisplayScale: DisplayScaleSetting =
      rawScale === "tv" || rawScale === "handheld" ? rawScale : "auto";
    const mergedSettings: PluginSettings = {
      ...DEFAULT_SETTINGS,
      ...rawSettings,
      bladesDisplayScale,
      hideSteamFooter: rawSettings.hideSteamFooter !== false,
      finishAppIds: normalizeIdList(rawSettings.finishAppIds),
      bladesPinnedIds: normalizeIdList(rawSettings.bladesPinnedIds),
      bladesDismissedIds: normalizeIdList(rawSettings.bladesDismissedIds),
      bladesSeenArrivalIds: normalizeIdList(rawSettings.bladesSeenArrivalIds),
      bladesBaselineNonSteamIds: normalizeIdList(rawSettings.bladesBaselineNonSteamIds, 2000),
    };

    const migrationPatch: Partial<PluginSettings> = {};
    if (mergedSettings.bladesLibScope === "dismissed") {
      mergedSettings.bladesLibScope = "installed";
      migrationPatch.bladesLibScope = "installed";
    }
    if ((mergedSettings.schemaVersion || 0) < 2) {
      mergedSettings.schemaVersion = 2;
      migrationPatch.schemaVersion = 2;
    }
    if (Object.keys(migrationPatch).length > 0) {
      savePluginSettings(migrationPatch).catch((err) => {
        console.warn("[Cinder:Store] Failed persisting settings migration:", err);
      });
    }

    storeState = {
      ...storeState,
      loaded: true,
      pluginDir: env?.pluginDir || "",
      mediaPort: Number(env?.mediaPort || 0),
      mediaToken: String(env?.mediaToken || ""),
      hasBacklight: Boolean(env?.hasBacklight),
      settings: mergedSettings,
      shortcutsMeta: shortcutsMeta || {},
      telemetry: telemetry || storeState.telemetry,
      ambienceTracks: Array.isArray(ambienceTracks) ? ambienceTracks : [],
      videoBackgrounds: Array.isArray(videoBackgrounds) ? videoBackgrounds : [],
    };
    emit();
  } catch (err) {
    console.warn("[Cinder:Store] Failed initializing backend env:", err);
    storeState = { ...storeState, loaded: true };
    emit();
  }
}

const pendingArtQueue: number[] = [];
let artInFlight = false;
const queriedArtIds = new Set<number>();

async function drainArtQueue(): Promise<void> {
  if (artInFlight || !pendingArtQueue.length) return;
  artInFlight = true;
  const mergedBatch: Record<string, LocalArtEntry> = {};
  let hasAny = false;
  try {
    while (pendingArtQueue.length > 0) {
      const batch = pendingArtQueue.splice(0, 250);
      const fetched = await getLocalLibraryArtRpc(batch);
      if (fetched && typeof fetched === "object" && Object.keys(fetched).length > 0) {
        Object.assign(mergedBatch, fetched);
        hasAny = true;
      }
    }
    if (hasAny) {
      storeState = {
        ...storeState,
        localArtMap: {
          ...storeState.localArtMap,
          ...mergedBatch,
        },
      };
      emit();
    }
  } catch (err) {
    console.warn("[Cinder:Store] Local art lookup failed:", err);
  } finally {
    artInFlight = false;
    if (pendingArtQueue.length > 0) {
      void drainArtQueue();
    }
  }
}

export async function loadLocalArtForApps(appids: number[]): Promise<void> {
  for (const id of appids) {
    const normalized = Number(id) >>> 0;
    if (normalized > 0 && !queriedArtIds.has(normalized)) {
      queriedArtIds.add(normalized);
      pendingArtQueue.push(normalized);
    }
  }
  await drainArtQueue();
}

export async function refreshLocalArtForApps(appids: number[]): Promise<void> {
  const uniqueIds = Array.from(
    new Set(
      appids
        .map((id) => Number(id) >>> 0)
        .filter((id) => id > 0)
    )
  );
  if (uniqueIds.length === 0) return;
  for (const id of uniqueIds) {
    queriedArtIds.add(id);
  }
  try {
    const fetched = await getLocalLibraryArtRpc(uniqueIds);
    const nextMap: Record<string, LocalArtEntry> = { ...storeState.localArtMap };
    for (const id of uniqueIds) {
      const key = String(id);
      const entry = fetched && typeof fetched === "object" ? fetched[key] : undefined;
      if (entry && typeof entry === "object") {
        nextMap[key] = entry;
      } else {
        delete nextMap[key];
      }
    }
    storeState = {
      ...storeState,
      localArtMap: nextMap,
    };
    emit();
  } catch (err) {
    console.warn("[Cinder:Store] Local art refresh failed:", err);
  }
}

export async function refreshSystemTelemetry(): Promise<SystemTelemetry> {
  try {
    const telemetry = await getSystemTelemetryRpc();
    const next = telemetry || storeState.telemetry;
    if (JSON.stringify(next) !== JSON.stringify(storeState.telemetry)) {
      storeState = {
        ...storeState,
        telemetry: next,
      };
      emit();
    }
    return storeState.telemetry;
  } catch (err) {
    console.warn("[Cinder:Store] Telemetry refresh failed:", err);
    return storeState.telemetry;
  }
}

export async function triggerSwitchToDesktop(): Promise<boolean> {
  try {
    const res = await switchToDesktopRpc();
    return Boolean(res?.ok);
  } catch (err) {
    console.warn("[Cinder:Power] Switch to desktop RPC failed:", err);
    return false;
  }
}

export async function refreshAmbienceTracks(): Promise<AmbienceTrackOption[]> {
  try {
    const ambienceTracks = await listAmbienceTracksRpc();
    if (Array.isArray(ambienceTracks)) {
      storeState = {
        ...storeState,
        ambienceTracks,
      };
      emit();
    }
    return storeState.ambienceTracks;
  } catch (err) {
    console.warn("[Cinder:Store] Ambience tracks refresh failed:", err);
    return storeState.ambienceTracks;
  }
}

export async function refreshVideoBackgrounds(): Promise<VideoBgOption[]> {
  try {
    const videoBackgrounds = await listVideoBackgroundsRpc();
    if (Array.isArray(videoBackgrounds)) {
      storeState = {
        ...storeState,
        videoBackgrounds,
      };
      emit();
    }
    return storeState.videoBackgrounds;
  } catch (err) {
    console.warn("[Cinder:Store] Video backgrounds refresh failed:", err);
    return storeState.videoBackgrounds;
  }
}

export async function updateSettings(patch: Partial<PluginSettings>): Promise<void> {
  const normalizedPatch: Partial<PluginSettings> = {
    ...patch,
    ...(patch.finishAppIds !== undefined
      ? { finishAppIds: normalizeIdList(patch.finishAppIds) }
      : {}),
    ...(patch.bladesPinnedIds !== undefined
      ? { bladesPinnedIds: normalizeIdList(patch.bladesPinnedIds) }
      : {}),
    ...(patch.bladesDismissedIds !== undefined
      ? { bladesDismissedIds: normalizeIdList(patch.bladesDismissedIds) }
      : {}),
    ...(patch.bladesSeenArrivalIds !== undefined
      ? { bladesSeenArrivalIds: normalizeIdList(patch.bladesSeenArrivalIds) }
      : {}),
    ...(patch.bladesBaselineNonSteamIds !== undefined
      ? { bladesBaselineNonSteamIds: normalizeIdList(patch.bladesBaselineNonSteamIds, 2000) }
      : {}),
  };
  storeState = {
    ...storeState,
    settings: {
      ...storeState.settings,
      ...normalizedPatch,
    },
  };
  emit();

  try {
    const persisted = await savePluginSettings(normalizedPatch);
    if (persisted && typeof persisted === "object") {
      storeState = {
        ...storeState,
        settings: {
          ...storeState.settings,
          ...persisted,
          finishAppIds: normalizeIdList(persisted.finishAppIds),
          bladesPinnedIds: normalizeIdList(persisted.bladesPinnedIds),
          bladesDismissedIds: normalizeIdList(persisted.bladesDismissedIds),
          bladesSeenArrivalIds: normalizeIdList(persisted.bladesSeenArrivalIds),
          bladesBaselineNonSteamIds: normalizeIdList(persisted.bladesBaselineNonSteamIds, 2000),
        },
      };
      emit();
    }
  } catch (err) {
    console.warn("[Cinder:Store] Failed saving settings:", err);
  }
}

export function usePluginStore(): PluginStoreState {
  const [snap, setSnap] = useState<PluginStoreState>(storeState);
  useEffect(() => {
    listeners.add(setSnap);
    setSnap(storeState);
    return () => {
      listeners.delete(setSnap);
    };
  }, []);
  return snap;
}
