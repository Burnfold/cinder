import { definePlugin, routerHook } from "@decky/api";
import {
  ButtonItem,
  ErrorBoundary,
  Navigation,
  PanelSection,
  PanelSectionRow,
  ToggleField,
  findClassModule,
  findModule,
  findSP,
  footerClasses,
  gamepadDialogClasses,
  getGamepadNavigationTrees,
  mainMenuAppRunningClasses,
  quickAccessControlsClasses,
  quickAccessMenuClasses,
} from "@decky/ui";
import React from "react";
import { BladesHome } from "./BladesHome";
import type { PadStyleSetting } from "./bladesTypes";
import { cinderAudio } from "./soundEngine";
import {
  getStore,
  initPluginStore,
  subscribeStore,
  updateSettings,
  usePluginStore,
} from "./state";
import {
  clearHomeLaunchedApp,
  getActiveLaunchState,
  getCurrentSteamRoute,
  getHomeLaunchState,
  getLastHomeLaunchedApp,
  getRunningAppInfo,
  getSharedSteamWindow,
  getSteamHistory,
  markHomeLaunchBounced,
  setActiveLaunchState,
  type LaunchOverlayMeta,
} from "./steamData";

const PAD_CYCLE: PadStyleSetting[] = ["auto", "xbox", "ps", "nintendo", "dots"];
const PAD_LABELS: Record<PadStyleSetting, string> = {
  auto: "Auto",
  xbox: "ABXY",
  ps: "PlayStation",
  nintendo: "Switch",
  dots: "Dots",
};

const CINDER_SIDE_MENU_STYLE_ID = "cinder-side-menu-theme";
const CINDER_LAUNCH_VEIL_ID = "cinder-launch-veil";
const CINDER_LAUNCH_CURTAIN_CSS_ID = "cinder-launch-curtain-css";

const INTERACTIVE_MODAL_TASKS = new Set([
  "ShowEula",
  "ShowLaunchOption",
  "SynchronizingCloud",
  "ShowVROculusOnly",
  "RunningInstallScript",
  "ShowCDKey",
  "ShowGameArgs",
  "ShowDurationControl",
]);

const PROGRESS_POLL_TASKS = new Set([
  "ProcessingShaderCache",
  "DownloadingDepots",
  "DownloadingWorkshop",
  "DelayLaunch",
]);

function formatLaunchTaskLabel(
  taskName: string,
  taskDetails: string,
  pct: number | null
): string {
  switch (taskName) {
    case "CheckShaderDepotManifest":
    case "UpdatingAppInfo":
      return "Preparing launch...";
    case "ProcessingInstallScript":
    case "RunningInstallScript":
      return taskDetails
        ? `Running setup: ${taskDetails}`
        : "Running first-time setup...";
    case "SynchronizingCloud":
      return "Syncing Steam Cloud...";
    case "SynchronizingStats":
      return "Syncing achievements...";
    case "SynchronizingControllerConfig":
      return "Loading controller layout...";
    case "ProcessingShaderCache":
      return pct !== null && pct > 0
        ? `Processing Vulkan shaders · ${pct}%`
        : "Processing Vulkan shaders...";
    case "DownloadingDepots":
    case "DownloadingWorkshop":
      return pct !== null && pct > 0
        ? `Updating game files · ${pct}%`
        : "Updating game files...";
    case "VerifyingFiles":
      return "Verifying game files...";
    case "SiteLicenseSeatCheckout":
    case "DelayLaunch":
    case "CreatingProcess":
      return "Starting game...";
    case "WaitingGameWindow":
    case "Completed":
      return "Opening game...";
    default:
      return "Starting...";
  }
}

function ensureLaunchCurtainCss(doc: Document): void {
  if (!doc.head || doc.getElementById(CINDER_LAUNCH_CURTAIN_CSS_ID)) return;
  const style = doc.createElement("style");
  style.id = CINDER_LAUNCH_CURTAIN_CSS_ID;
  style.textContent = `
@keyframes cinder-launch-sweep {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(310%); }
}
`;
  doc.head.appendChild(style);
}

function escCls(raw?: string | null): string {
  const clean = String(raw || "").trim();
  if (!clean) return "";
  if (clean.startsWith("#") || clean.startsWith("[")) return clean;
  const bare = clean.startsWith(".") ? clean.slice(1) : clean;
  if (!bare) return "";
  try {
    if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
      return `.${CSS.escape(bare)}`;
    }
  } catch {
    // fall through to regex escaping
  }
  const escaped = bare.replace(/^(\d)/, "\\3$1 ").replace(/[^a-zA-Z0-9_-]/g, "\\$&");
  return `.${escaped}`;
}

function clsList(entries: Array<string | undefined | null>): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of entries) {
    const clean = String(raw || "").trim();
    if (!clean) continue;
    if (!seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out.join(",\n");
}

function findMainMenuClassModule(): any {
  const pred = (m: any) =>
    Boolean(
      m &&
        typeof m === "object" &&
        typeof m.Menu === "string" &&
        typeof m.Item === "string" &&
        typeof m.ItemIcon === "string" &&
        typeof m.ItemLabel === "string"
    );
  try {
    const mod = findModule(pred);
    if (mod) return mod;
  } catch (err) {
    console.warn("[Cinder:SideMenu] findModule mainmenu skipped:", err);
  }
  try {
    const mod = findClassModule(pred);
    if (mod) return mod;
  } catch (err) {
    console.warn("[Cinder:SideMenu] findClassModule mainmenu skipped:", err);
  }
  return null;
}

function buildQamSideMenuCss(): string {
  const qam = quickAccessMenuClasses as any;
  const qac = quickAccessControlsClasses as any;
  const gpd = gamepadDialogClasses as any;
  const ftr = footerClasses as any;

  const qamOuterShell = clsList([
    "#QuickAccess-Menu",
    escCls(qam?.Container),
    escCls(qam?.Menu),
    escCls(qam?.QuickAccessMenu),
  ]);

  const qamTabs = escCls(qam?.Tabs);
  const qamTab = escCls(qam?.Tab);
  const qamSelected = escCls(qam?.Selected);
  const qamTitle = escCls(qam?.Title);
  const qamTabGroupPanel = escCls(qam?.TabGroupPanel);
  const qamFooterShadow = escCls(qam?.FooterBoxShadow);

  const transparentInners = clsList([
    escCls(qam?.PanelOuterNav),
    escCls(qam?.TabContentColumn),
    escCls(qam?.AllTabContents),
    escCls(qam?.HeaderContainer),
    qamTabGroupPanel,
    qamTabGroupPanel ? `${qamTabGroupPanel} > div` : "",
    escCls(qac?.PanelSection),
    escCls(gpd?.GamepadDialogContent),
  ]);

  const qamFooter = clsList([
    "#Footer",
    escCls(ftr?.QuickAccessFooter),
    escCls(ftr?.BasicFooter),
  ]);

  const qamNotifications = qac?.QuickAccessNotifications
    ? `${escCls(qac.QuickAccessNotifications)} > div`
    : "";

  const gpdBtnCls = escCls(gpd?.Button);
  const qamDialogBtns = clsList([
    gpdBtnCls ? `button${gpdBtnCls}.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive)` : "",
    gpdBtnCls ? `button${gpdBtnCls}.DialogButton:enabled:not(.Primary):not(.GreenPlay):not(.Destructive)` : "",
    "button.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive)",
  ]);
  const qamDialogBtnsFocus = clsList([
    gpdBtnCls ? `button${gpdBtnCls}.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive).gpfocus` : "",
    gpdBtnCls ? `button${gpdBtnCls}.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive):hover` : "",
    gpdBtnCls ? `button${gpdBtnCls}.DialogButton:enabled:not(.Primary):not(.GreenPlay):not(.Destructive).gpfocus` : "",
    gpdBtnCls ? `button${gpdBtnCls}.DialogButton:enabled:not(.Primary):not(.GreenPlay):not(.Destructive):hover` : "",
    gpdBtnCls ? `button${gpdBtnCls}.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive):active` : "",
    "button.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive).gpfocus",
    "button.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive):hover",
    "button.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive):active",
  ]);
  const qamDialogBtnsFocusChildren = clsList([
    "button.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive).gpfocus *",
    "button.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive):hover *",
    "button.DialogButton:not(.Primary):not(.GreenPlay):not(.Destructive):active *",
  ]);

  const qamFieldFocus = clsList([
    gpd?.Field ? `${escCls(gpd.Field)}.gpfocus` : "",
    qac?.PanelSectionRow ? `${escCls(qac.PanelSectionRow)}.gpfocus` : "",
  ]);
  const qamFieldFocusChildren = clsList([
    gpd?.Field ? `${escCls(gpd.Field)}.gpfocus *` : "",
    qac?.PanelSectionRow ? `${escCls(qac.PanelSectionRow)}.gpfocus *` : "",
  ]);

  const qamToggleOn = clsList([
    gpd?.ToggleRail && gpd?.On ? `${escCls(gpd.ToggleRail)}${escCls(gpd.On)}` : "",
    gpd?.Toggle && gpd?.On ? `${escCls(gpd.Toggle)}${escCls(gpd.On)}` : "",
    gpd?.Toggle && gpd?.On ? `${escCls(gpd.Toggle)}${escCls(gpd.On)} ${escCls(gpd.ToggleRail)}` : "",
  ]);

  return `
/* Cinder floating smoked-glass Quick Access Menu */
${qamOuterShell} {
  background: rgba(10, 13, 21, 0.92) !important;
  backdrop-filter: blur(26px) saturate(1.25) !important;
  border-radius: 16px 0 0 16px !important;
  border-top: 1px solid rgba(255, 255, 255, 0.12) !important;
  border-left: 1px solid rgba(255, 255, 255, 0.12) !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
  overflow: hidden !important;
  box-shadow: -12px 0 36px rgba(0, 0, 0, 0.5) !important;
}
${transparentInners ? `${transparentInners} {
  background: transparent !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}` : ""}
${qamTabs ? `${qamTabs} {
  background: rgba(5, 8, 14, 0.36) !important;
  border-right: 1px solid rgba(255, 255, 255, 0.07) !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}
${qamTabs}::after {
  display: none !important;
}` : ""}
${qamTab ? `${qamTab} {
  background: transparent !important;
  border-radius: 10px !important;
  margin: 3px 5px !important;
  color: rgba(214, 222, 236, 0.68) !important;
  transition: background 140ms ease-out, color 140ms ease-out !important;
}
${qamTab} svg {
  color: inherit !important;
}
${qamSelected ? `${qamTab}${qamSelected} {
  background: rgba(255, 255, 255, 0.13) !important;
  color: #ffffff !important;
}` : ""}
${qamTab}.gpfocus,
${qamTab}:focus {
  background: #f6f7fa !important;
  color: #090d16 !important;
}` : ""}
${qamTitle ? `${qamTitle} {
  background: transparent !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
  box-shadow: none !important;
  color: #f6f7fa !important;
}` : ""}
${qamFooter ? `${qamFooter} {
  background: rgba(8, 11, 18, 0.72) !important;
  border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
  box-shadow: none !important;
}` : ""}
${qamFooterShadow ? `${qamFooterShadow} {
  display: none !important;
}` : ""}
${qamNotifications ? `${qamNotifications} {
  background: rgba(255, 255, 255, 0.045) !important;
  border: 1px solid rgba(255, 255, 255, 0.07) !important;
  border-radius: 10px !important;
}` : ""}
${qamDialogBtns} {
  background: rgba(255, 255, 255, 0.055) !important;
  border: 1px solid rgba(255, 255, 255, 0.075) !important;
  border-radius: 10px !important;
  color: rgba(242, 245, 252, 0.90) !important;
  box-shadow: none !important;
  transition: background 140ms ease-out, color 140ms ease-out, box-shadow 140ms ease-out !important;
}
${qamDialogBtnsFocus} {
  background: rgba(255, 255, 255, 0.18) !important;
  border-color: rgba(255, 255, 255, 0.28) !important;
  color: #ffffff !important;
  box-shadow: inset 0 0 0 1.5px rgba(246, 247, 250, 0.86) !important;
}
${qamDialogBtnsFocusChildren} {
  color: #ffffff !important;
}
${qamFieldFocus ? `${qamFieldFocus} {
  background: rgba(255, 255, 255, 0.14) !important;
  border-radius: 10px !important;
  color: #ffffff !important;
  box-shadow: inset 0 0 0 1.5px rgba(246, 247, 250, 0.78) !important;
}` : ""}
${qamFieldFocusChildren ? `${qamFieldFocusChildren} {
  color: #ffffff !important;
}` : ""}
${qamToggleOn ? `${qamToggleOn} {
  background: #e05a2b !important;
}` : ""}
`;
}

function buildMainMenuSideCss(): string {
  const mainMod = findMainMenuClassModule();
  const mmr = mainMenuAppRunningClasses as any;
  const ftr = footerClasses as any;

  const mainOuterShell = clsList([
    escCls(mainMod?.Container),
    escCls(mainMod?.Menu),
    escCls(mainMod?.Open),
    escCls(mmr?.Container),
    "body > div > div > .Panel.Focusable:not(.ModalOverlayBackground)",
  ]);

  const mainInnerClear = clsList([
    escCls(mmr?.NavigationColumn),
    escCls(mmr?.AppColumn),
  ]);

  const mainItems = clsList([
    escCls(mainMod?.Item),
    escCls(mmr?.NavigationMenuItem),
    ".Panel.Focusable .Panel.Focusable",
  ]);

  const mainFocusItems = clsList([
    mainMod?.Item ? `${escCls(mainMod.Item)}.gpfocus` : "",
    mmr?.NavigationMenuItem ? `${escCls(mmr.NavigationMenuItem)}.gpfocus` : "",
    ".Panel.Focusable .Panel.Focusable.gpfocus",
  ]);

  const mainFocusChildren = clsList([
    mainMod?.Item ? `${escCls(mainMod.Item)}.gpfocus *` : "",
    mmr?.NavigationMenuItem ? `${escCls(mmr.NavigationMenuItem)}.gpfocus *` : "",
    ".Panel.Focusable .Panel.Focusable.gpfocus *",
  ]);

  const activeDots = clsList([
    escCls(mainMod?.ActiveDot),
    escCls(mmr?.ActiveDot),
  ]);

  const mainFooter = clsList([
    "#Footer",
    escCls(ftr?.BasicFooter),
  ]);

  const mainFooterShadow = escCls(mainMod?.FooterBoxShadow);

  return `
/* Cinder floating smoked-glass Steam Main Menu */
${mainOuterShell} {
  background: rgba(10, 13, 21, 0.92) !important;
  backdrop-filter: blur(26px) saturate(1.25) !important;
  border-radius: 0 16px 16px 0 !important;
  border-top: 1px solid rgba(255, 255, 255, 0.12) !important;
  border-right: 1px solid rgba(255, 255, 255, 0.12) !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
  overflow: hidden !important;
  box-shadow: 12px 0 36px rgba(0, 0, 0, 0.5) !important;
}
${mainInnerClear ? `${mainInnerClear} {
  background: transparent !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}` : ""}
${mainItems} {
  color: rgba(232, 238, 248, 0.86) !important;
  transition: color 140ms ease-out !important;
}
${mainFocusItems} {
  color: #ffffff !important;
  box-shadow: none !important;
}
${mainFocusChildren} {
  color: #ffffff !important;
}
${activeDots ? `${activeDots} {
  background: #e05a2b !important;
}` : ""}
${mainFooterShadow ? `${mainFooterShadow} {
  display: none !important;
}` : ""}
${mainFooter ? `${mainFooter} {
  background: rgba(8, 11, 18, 0.72) !important;
  border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
  box-shadow: none !important;
}` : ""}
`;
}

function collectSideMenuDocs(): { qamDocs: Document[]; mainMenuDocs: Document[]; allDocs: Document[] } {
  const all = new Set<Document>();
  try {
    if (typeof document !== "undefined") all.add(document);
    try {
      const spDoc = findSP()?.document;
      if (spDoc) all.add(spDoc);
    } catch (err) {
      console.warn("[Cinder:SideMenu] findSP skipped:", err);
    }
    const sharedWin = getSharedSteamWindow() as any;
    if (sharedWin?.document) all.add(sharedWin.document);
    try {
      const fnc = sharedWin?.FocusNavController || (window as any)?.FocusNavController;
      const contexts = [fnc?.m_ActiveContext, fnc?.m_LastActiveContext];
      for (const ctx of contexts) {
        const trees = ctx?.m_rgGamepadNavigationTrees;
        if (Array.isArray(trees)) {
          for (const tr of trees) {
            const d = tr?.Root?.Element?.ownerDocument;
            if (d) all.add(d);
          }
        }
      }
      const helperTrees = getGamepadNavigationTrees();
      if (Array.isArray(helperTrees)) {
        for (const tr of helperTrees) {
          const d = tr?.Root?.Element?.ownerDocument;
          if (d) all.add(d);
        }
      }
    } catch (err) {
      console.warn("[Cinder:SideMenu] Nav tree scan skipped:", err);
    }
    const pm = sharedWin?.g_PopupManager || (window as any)?.g_PopupManager;
    const popups = pm?.GetPopups?.() || pm?.m_mapPopups?.values?.();
    if (popups) {
      for (const p of popups) {
        const d = p?.m_popup?.document || p?.window?.document;
        if (d) all.add(d);
      }
    }
    const uiWins = sharedWin?.SteamUIStore?.WindowStore?.SteamUIWindows;
    if (Array.isArray(uiWins)) {
      for (const w of uiWins) {
        const d = w?.BrowserWindow?.document || w?.m_popup?.document;
        if (d) all.add(d);
      }
    }
  } catch (err) {
    console.warn("[Cinder:SideMenu] Popup document scan skipped:", err);
  }

  const qamDocs: Document[] = [];
  const mainMenuDocs: Document[] = [];
  for (const doc of all) {
    try {
      const title = String(doc.title || "");
      const isQam = title.startsWith("QuickAccess") || Boolean(doc.getElementById("QuickAccess-Menu"));
      const isMain = title.startsWith("MainMenu");
      if (isQam) qamDocs.push(doc);
      else if (isMain) mainMenuDocs.push(doc);
    } catch (err) {
      console.warn("[Cinder:SideMenu] Doc classify skipped:", err);
    }
  }
  return { qamDocs, mainMenuDocs, allDocs: Array.from(all) };
}

function applyStyleToDoc(doc: Document, cssText: string): void {
  try {
    const existing = doc.getElementById(CINDER_SIDE_MENU_STYLE_ID);
    if (existing) {
      if (existing.textContent !== cssText) existing.textContent = cssText;
    } else if (doc.head) {
      const styleEl = doc.createElement("style");
      styleEl.id = CINDER_SIDE_MENU_STYLE_ID;
      styleEl.textContent = cssText;
      doc.head.appendChild(styleEl);
    }
  } catch (err) {
    console.warn("[Cinder:SideMenu] Failed injecting style tag:", err);
  }
}

function syncCinderSideMenuTheme(enabled: boolean): void {
  const { qamDocs, mainMenuDocs, allDocs } = collectSideMenuDocs();
  if (!enabled) {
    for (const doc of allDocs) {
      try {
        doc.getElementById(CINDER_SIDE_MENU_STYLE_ID)?.remove();
      } catch (err) {
        console.warn("[Cinder:SideMenu] Failed removing style tag:", err);
      }
    }
    return;
  }
  if (qamDocs.length > 0) {
    const qamCss = buildQamSideMenuCss();
    for (const doc of qamDocs) applyStyleToDoc(doc, qamCss);
  }
  if (mainMenuDocs.length > 0) {
    const mainCss = buildMainMenuSideCss();
    for (const doc of mainMenuDocs) applyStyleToDoc(doc, mainCss);
  }
}

const HomeRouteGate: React.FC<{ fallback: React.ReactNode }> = ({ fallback }) => {
  const { settings } = usePluginStore();
  if (!settings.enabled) {
    return <>{fallback}</>;
  }
  return <BladesHome />;
};

const CinderHomeRoute: React.FC<{ fallback: React.ReactNode }> = ({ fallback }) => (
  <ErrorBoundary>
    <HomeRouteGate fallback={fallback} />
  </ErrorBoundary>
);

const QuickAccessPanel: React.FC = () => {
  const { loaded, settings } = usePluginStore();

  const curPad = settings.bladesPadStyle || "auto";
  const nextPad = PAD_CYCLE[(PAD_CYCLE.indexOf(curPad) + 1) % PAD_CYCLE.length];
  const bgCycle = ["adaptive-lava", "auto-section-lava", "pure-black"];
  const bgLabels: Record<string, string> = {
    "adaptive-lava": "Adaptive",
    "auto-section-lava": "Section",
    "pure-black": "Pure Black",
  };
  const curBg = bgCycle.includes(settings.bladesBgId) ? settings.bladesBgId : "adaptive-lava";
  const nextBg = bgCycle[(bgCycle.indexOf(curBg) + 1) % bgCycle.length];

  return (
    <PanelSection title="Cinder">
      <PanelSectionRow>
        <ToggleField
          label="Enable Cinder"
          description="Replace stock Steam Home with Cinder"
          checked={settings.enabled}
          disabled={!loaded}
          onChange={(checked) => updateSettings({ enabled: checked })}
        />
      </PanelSectionRow>

      <PanelSectionRow>
        <ButtonItem
          layout="below"
          onClick={() => {
            if (!settings.enabled) {
              updateSettings({ enabled: true });
            }
            Navigation.Navigate("/library/home");
            Navigation.CloseSideMenus();
          }}
        >
          Open Cinder Home
        </ButtonItem>
      </PanelSectionRow>

      <PanelSectionRow>
        <ButtonItem
          layout="below"
          disabled={!loaded}
          onClick={() => updateSettings({ bladesBgId: nextBg })}
        >
          Background: {bgLabels[curBg] || "Adaptive"}
        </ButtonItem>
      </PanelSectionRow>

      <PanelSectionRow>
        <ButtonItem
          layout="below"
          disabled={!loaded}
          onClick={() => updateSettings({ bladesPadStyle: nextPad })}
        >
          Button Icons: {PAD_LABELS[curPad] || "Auto"}
        </ButtonItem>
      </PanelSectionRow>

      <PanelSectionRow>
        <ToggleField
          label="Theme Side Menus"
          description="Apply Cinder smoked glass to Steam and Quick Access menus"
          checked={settings.bladesThemeSideMenus !== false}
          disabled={!loaded}
          onChange={(checked) => updateSettings({ bladesThemeSideMenus: checked })}
        />
      </PanelSectionRow>

      <PanelSectionRow>
        <ToggleField
          label="Hide Steam Footer"
          description="Keep Steam's bottom legend hidden while Cinder is visible"
          checked={settings.hideSteamFooter !== false}
          disabled={!loaded}
          onChange={(checked) => updateSettings({ hideSteamFooter: checked })}
        />
      </PanelSectionRow>
    </PanelSection>
  );
};

const CinderIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path
      fill="currentColor"
      d="M12 2.4c3.4 3.55 6.3 6.8 6.3 11.15a6.3 6.3 0 0 1-12.6 0c0-2.62 1.28-4.78 2.95-6.64-.12 1.62.45 2.92 1.56 3.56C10.02 7.5 10.65 4.85 12 2.4Z"
    />
  </svg>
);

export default definePlugin(() => {
  initPluginStore();

  let returnTimer: number | null = null;
  let launchBounceTimers: number[] = [];
  let sideMenuTimer: number | null = null;
  let launchVeilFadeTimer: number | null = null;
  let launchSafetyTimer: number | null = null;
  let launchProgressTimer: number | null = null;
  let launchModalWatchTimer: number | null = null;
  let launchVeilVisCleanup: (() => void) | null = null;

  let activeLaunchActionId = 0;
  let activeLaunchAppId = 0;
  let activeLaunchGameId = "";
  let activeLaunchLastTask = "";
  let activeLaunchCanSkip = false;
  let launchStatusEl: HTMLDivElement | null = null;
  let launchFillEl: HTMLDivElement | null = null;
  let launchHintEl: HTMLDivElement | null = null;

  const getSpDoc = (): Document => {
    try {
      const d = findSP()?.document || getSharedSteamWindow()?.document;
      if (d) return d;
    } catch (err) {
      console.warn("[Cinder:Veil] findSP doc fallback:", err);
    }
    return document;
  };

  const sharedWin = getSharedSteamWindow();

  const matchesActiveLaunch = (actionId?: number, gameid?: any): boolean => {
    if (activeLaunchAppId <= 0 && activeLaunchActionId <= 0) return false;
    const aid = Number(actionId || 0);
    if (activeLaunchActionId > 0 && aid > 0 && aid === activeLaunchActionId) return true;
    const gidStr = String(gameid || "").trim();
    if (!gidStr) return false;
    if (activeLaunchGameId && gidStr === activeLaunchGameId) return true;
    if (activeLaunchAppId > 0 && gidStr === String(activeLaunchAppId)) return true;
    const parsedUnsigned = parseInt(gidStr, 10) >>> 0;
    return activeLaunchAppId > 0 && parsedUnsigned === activeLaunchAppId && gidStr === String(parsedUnsigned);
  };

  const stopLaunchProgressPoll = () => {
    if (launchProgressTimer !== null) {
      window.clearInterval(launchProgressTimer);
      launchProgressTimer = null;
    }
  };

  const clearLaunchVeilTimers = () => {
    if (launchVeilFadeTimer !== null) {
      window.clearTimeout(launchVeilFadeTimer);
      launchVeilFadeTimer = null;
    }
    if (launchSafetyTimer !== null) {
      window.clearTimeout(launchSafetyTimer);
      launchSafetyTimer = null;
    }
    stopLaunchProgressPoll();
    if (launchModalWatchTimer !== null) {
      window.clearInterval(launchModalWatchTimer);
      launchModalWatchTimer = null;
    }
    if (launchVeilVisCleanup) {
      launchVeilVisCleanup();
      launchVeilVisCleanup = null;
    }
  };

  const renderLaunchHints = (
    doc: Document,
    hintEl: HTMLDivElement | null,
    showCancel: boolean,
    canSkipShaders: boolean
  ) => {
    if (!hintEl) return;
    hintEl.innerHTML = "";
    if (!showCancel && !canSkipShaders) {
      hintEl.style.opacity = "0";
      return;
    }
    hintEl.style.opacity = "1";
    const addPill = (keyText: string, labelText: string) => {
      const wrap = doc.createElement("div");
      wrap.setAttribute(
        "style",
        "display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 999px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12);"
      );
      const badge = doc.createElement("span");
      badge.textContent = keyText;
      badge.setAttribute(
        "style",
        "display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: rgba(246,247,250,0.92); color: #090d16; font-size: 11px; font-weight: 700;"
      );
      const lbl = doc.createElement("span");
      lbl.textContent = labelText;
      wrap.appendChild(badge);
      wrap.appendChild(lbl);
      hintEl.appendChild(wrap);
    };
    if (canSkipShaders) addPill("X", "Skip shaders");
    if (showCancel) addPill("B", "Cancel");
  };

  const updateLaunchVeil = (
    statusText: string,
    pct: number | null,
    showCancel: boolean,
    canSkipShaders: boolean
  ) => {
    if (launchStatusEl) {
      launchStatusEl.textContent = statusText;
    }
    if (launchFillEl) {
      if (pct !== null && pct > 0 && pct <= 100) {
        launchFillEl.style.animation = "none";
        launchFillEl.style.background = "#f6f7fa";
        launchFillEl.style.transition = "width 260ms ease-out";
        launchFillEl.style.width = `${pct}%`;
      } else {
        launchFillEl.style.transition = "none";
        launchFillEl.style.width = "38%";
        launchFillEl.style.background =
          "linear-gradient(90deg, transparent, rgba(246, 247, 250, 0.92), transparent)";
        launchFillEl.style.animation = "cinder-launch-sweep 1.35s ease-in-out infinite";
      }
    }
    const doc = launchHintEl?.ownerDocument || getSpDoc();
    renderLaunchHints(doc, launchHintEl, showCancel, canSkipShaders);
  };

  const startLaunchProgressPoll = (taskName: string, taskDetails: string) => {
    stopLaunchProgressPoll();
    if (activeLaunchActionId <= 0) return;
    const poll = () => {
      const aid = activeLaunchActionId;
      if (aid <= 0) return;
      const appsApi = sharedWin?.SteamClient?.Apps || (window as any)?.SteamClient?.Apps;
      if (typeof appsApi?.GetGameActionDetails !== "function") return;
      try {
        appsApi.GetGameActionDetails(aid, (details: any) => {
          if (aid !== activeLaunchActionId || !details) return;
          const numDone = Number(details?.numDone ?? parseInt(String(details?.strNumDone ?? "0"), 10));
          const numTotal = Number(details?.numTotal ?? parseInt(String(details?.strNumTotal ?? "0"), 10));
          const pct =
            Number.isFinite(numTotal) && numTotal > 0 && Number.isFinite(numDone)
              ? Math.max(0, Math.min(100, Math.floor((numDone * 100) / numTotal)))
              : null;
          const label = formatLaunchTaskLabel(
            String(details?.strTaskName || taskName),
            String(details?.strTaskDetails || taskDetails),
            pct
          );
          const isShader = String(details?.strTaskName || taskName) === "ProcessingShaderCache";
          updateLaunchVeil(label, pct, true, isShader);
        });
      } catch (err) {
        console.warn("[Cinder:Veil] GetGameActionDetails failed:", err);
      }
    };
    poll();
    launchProgressTimer = window.setInterval(poll, 400);
  };

  const hideLaunchVeil = (immediate = false, clearState = true) => {
    clearLaunchVeilTimers();
    if (clearState) {
      activeLaunchActionId = 0;
      activeLaunchAppId = 0;
      activeLaunchGameId = "";
      activeLaunchLastTask = "";
      activeLaunchCanSkip = false;
      if (getActiveLaunchState() !== null) {
        setActiveLaunchState(null);
      }
    }
    launchStatusEl = null;
    launchFillEl = null;
    launchHintEl = null;
    const doc = getSpDoc();
    const el = doc.getElementById(CINDER_LAUNCH_VEIL_ID) || document.getElementById(CINDER_LAUNCH_VEIL_ID);
    if (!el) return;
    if (immediate) {
      el.remove();
      return;
    }
    el.style.opacity = "0";
    launchVeilFadeTimer = window.setTimeout(() => {
      launchVeilFadeTimer = null;
      el.remove();
    }, 230);
  };

  const showLaunchVeil = (meta: LaunchOverlayMeta) => {
    clearLaunchVeilTimers();
    try {
      const doc = getSpDoc();
      if (!doc.body) return;
      ensureLaunchCurtainCss(doc);
      doc.getElementById(CINDER_LAUNCH_VEIL_ID)?.remove();

      activeLaunchAppId = Number(meta.appid || 0) >>> 0;
      activeLaunchGameId = String(meta.gameid || activeLaunchAppId);
      activeLaunchActionId = 0;
      activeLaunchLastTask = "Starting";
      activeLaunchCanSkip = false;

      const accent = String(meta.accent || "#e05a2b").trim() || "#e05a2b";
      const cleanTitle = String(meta.title || "").trim();

      const veil = doc.createElement("div");
      veil.id = CINDER_LAUNCH_VEIL_ID;
      veil.setAttribute(
        "style",
        [
          "position: fixed",
          "inset: 0",
          "z-index: 9999",
          "background: #070a10",
          "pointer-events: none",
          "overflow: hidden",
          "display: flex",
          "flex-direction: column",
          "align-items: center",
          "justify-content: center",
          "color: #f6f7fa",
          "font-family: system-ui, -apple-system, sans-serif",
          "opacity: 0",
          "transition: opacity 220ms ease-out",
        ].join(";")
      );

      if (meta.heroUrl) {
        const heroImg = doc.createElement("img");
        heroImg.src = meta.heroUrl;
        heroImg.alt = "";
        heroImg.decoding = "async";
        heroImg.setAttribute(
          "style",
          [
            "position: absolute",
            "inset: -24px",
            "width: calc(100% + 48px)",
            "height: calc(100% + 48px)",
            "object-fit: cover",
            "filter: blur(28px) brightness(0.36) saturate(1.18)",
            "opacity: 0",
            "transition: opacity 320ms ease-out",
          ].join(";")
        );
        heroImg.onload = () => {
          heroImg.style.opacity = "0.92";
        };
        heroImg.onerror = () => {
          heroImg.remove();
        };
        veil.appendChild(heroImg);
      }

      const vignette = doc.createElement("div");
      vignette.setAttribute(
        "style",
        [
          "position: absolute",
          "inset: 0",
          `background: radial-gradient(circle at 50% 34%, color-mix(in srgb, ${accent} 24%, transparent), transparent 62%), radial-gradient(circle at 50% 50%, rgba(7, 10, 16, 0.34), rgba(5, 7, 12, 0.92) 86%)`,
        ].join(";")
      );
      veil.appendChild(vignette);

      const center = doc.createElement("div");
      center.setAttribute(
        "style",
        "position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; max-width: 560px; padding: 0 36px; text-align: center;"
      );

      const makeTitleEl = () => {
        const heading = doc.createElement("div");
        heading.textContent = cleanTitle || "Game";
        heading.setAttribute(
          "style",
          "font-size: 34px; font-weight: 700; letter-spacing: -0.025em; line-height: 1.12; color: #f6f7fa; text-shadow: 0 10px 28px rgba(0, 0, 0, 0.6);"
        );
        return heading;
      };

      if (meta.logoUrl) {
        const logoImg = doc.createElement("img");
        logoImg.src = meta.logoUrl;
        logoImg.alt = cleanTitle;
        logoImg.decoding = "async";
        logoImg.setAttribute(
          "style",
          "max-width: 440px; max-height: 152px; object-fit: contain; filter: drop-shadow(0 14px 36px rgba(0, 0, 0, 0.72));"
        );
        logoImg.onerror = () => {
          logoImg.replaceWith(makeTitleEl());
        };
        center.appendChild(logoImg);
      } else {
        center.appendChild(makeTitleEl());
      }

      const rail = doc.createElement("div");
      rail.setAttribute(
        "style",
        "width: 240px; height: 3px; border-radius: 999px; background: rgba(255, 255, 255, 0.14); overflow: hidden; position: relative;"
      );
      const fill = doc.createElement("div");
      fill.setAttribute(
        "style",
        "width: 38%; height: 100%; border-radius: 999px; background: linear-gradient(90deg, transparent, rgba(246, 247, 250, 0.92), transparent); animation: cinder-launch-sweep 1.35s ease-in-out infinite;"
      );
      rail.appendChild(fill);
      center.appendChild(rail);

      const status = doc.createElement("div");
      status.textContent = "Starting...";
      status.setAttribute(
        "style",
        "font-size: 14px; font-weight: 500; color: rgba(232, 238, 248, 0.82); letter-spacing: 0.01em; min-height: 20px;"
      );
      center.appendChild(status);
      veil.appendChild(center);

      const hints = doc.createElement("div");
      hints.setAttribute(
        "style",
        "position: absolute; bottom: 42px; left: 0; right: 0; z-index: 2; display: flex; align-items: center; justify-content: center; gap: 18px; font-size: 13px; font-weight: 500; color: rgba(226, 232, 244, 0.62); transition: opacity 180ms ease-out;"
      );
      renderLaunchHints(doc, hints, true, false);
      veil.appendChild(hints);

      doc.body.appendChild(veil);
      launchStatusEl = status;
      launchFillEl = fill;
      launchHintEl = hints;

      const winView = doc.defaultView || window;
      winView.requestAnimationFrame(() => {
        veil.style.opacity = "1";
      });

      const onVis = () => {
        if (doc.hidden) hideLaunchVeil(true, true);
      };
      doc.addEventListener("visibilitychange", onVis);
      launchVeilVisCleanup = () => doc.removeEventListener("visibilitychange", onVis);

      launchModalWatchTimer = window.setInterval(() => {
        try {
          const gp =
            sharedWin?.SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance ||
            (window as any)?.SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance;
          if (gp?.m_bShowingGlobalModal) {
            hideLaunchVeil(true, true);
          }
        } catch (err) {
          console.warn("[Cinder:Veil] Modal check failed:", err);
        }
      }, 300);

      launchSafetyTimer = window.setTimeout(() => {
        hideLaunchVeil(false, true);
      }, 90000);
    } catch (err) {
      console.warn("[Cinder:Veil] Failed showing launch veil:", err);
    }
  };

  const replaceBackToHome = () => {
    try {
      const hist = getSteamHistory();
      if (hist && typeof hist.replace === "function") {
        hist.replace("/library/home");
        return;
      }
    } catch (err) {
      console.warn("[Cinder:Launch] history.replace failed, using Navigate:", err);
    }
    Navigation.Navigate("/library/home");
  };

  const syncSideMenuState = (enabled: boolean) => {
    syncCinderSideMenuTheme(enabled);
    if (enabled && sideMenuTimer === null) {
      sideMenuTimer = window.setInterval(() => {
        const s = getStore().settings;
        syncCinderSideMenuTheme(Boolean(s.enabled && s.bladesThemeSideMenus !== false));
      }, 3000);
    } else if (!enabled && sideMenuTimer !== null) {
      window.clearInterval(sideMenuTimer);
      sideMenuTimer = null;
    }
  };

  const syncGlobalFromStore = () => {
    const s = getStore().settings;
    const enabled = Boolean(s.enabled);
    syncSideMenuState(Boolean(enabled && s.bladesThemeSideMenus !== false));
    cinderAudio.configureGlobalSfx(
      enabled ? s.bladesSoundPack || "ember" : "off",
      typeof s.bladesSfxVolume === "number" ? s.bladesSfxVolume : 0.55
    );
  };

  syncGlobalFromStore();
  const storeUnsub = subscribeStore(syncGlobalFromStore);

  const popupSub = (sharedWin?.g_PopupManager || (window as any)?.g_PopupManager)?.AddPopupCreatedCallback?.(() => {
    const s = getStore().settings;
    if (s.enabled && s.bladesThemeSideMenus !== false) {
      window.setTimeout(() => syncCinderSideMenuTheme(true), 120);
    }
  });

  const clearLaunchBounceTimers = () => {
    for (const id of launchBounceTimers) window.clearTimeout(id);
    launchBounceTimers = [];
  };

  const scheduleBounceHomeOnLaunch = (startedAppId?: number) => {
    if (!getStore().settings.enabled) return;
    const st = getHomeLaunchState();
    if (!st.appid || st.bounced || Date.now() - st.ts > 8000) return;
    if (startedAppId && startedAppId > 0 && (startedAppId >>> 0) !== st.appid) return;
    clearLaunchBounceTimers();
    [40, 140, 320, 750, 1400].forEach((delay) => {
      const tid = window.setTimeout(() => {
        if (!getStore().settings.enabled) return;
        const cur = getHomeLaunchState();
        if (!cur.appid || cur.appid !== st.appid || cur.bounced) return;
        const route = getCurrentSteamRoute();
        if (route !== `/library/app/${cur.appid}` && route !== `/library/app/${cur.appid}/`) {
          return;
        }
        markHomeLaunchBounced();
        clearLaunchBounceTimers();
        replaceBackToHome();
      }, delay);
      launchBounceTimers.push(tid);
    });
  };

  const hist = getSteamHistory();
  const histUnsub =
    hist && typeof hist.listen === "function"
      ? hist.listen((loc: any) => {
          const pathname = String(loc?.pathname || "");
          if (pathname === "/apprunning" || pathname.startsWith("/apprunning")) {
            hideLaunchVeil(false, true);
            return;
          }
          if (!getStore().settings.enabled) return;
          const st = getHomeLaunchState();
          if (!st.appid || st.bounced || Date.now() - st.ts > 8000) return;
          if (pathname === `/library/app/${st.appid}` || pathname === `/library/app/${st.appid}/`) {
            markHomeLaunchBounced();
            clearLaunchBounceTimers();
            replaceBackToHome();
          }
        })
      : null;

  const scheduleReturnHomeIfFromLaunch = (endedAppId?: number) => {
    hideLaunchVeil(true, true);
    if (!getStore().settings.enabled) return;
    const launchedId = getLastHomeLaunchedApp();
    if (!launchedId) return;
    if (endedAppId && endedAppId > 0 && (endedAppId >>> 0) !== launchedId) return;
    clearLaunchBounceTimers();
    if (returnTimer !== null) window.clearTimeout(returnTimer);
    returnTimer = window.setTimeout(() => {
      returnTimer = null;
      if (!getStore().settings.enabled) return;
      if (getRunningAppInfo()) return;
      const route = getCurrentSteamRoute();
      if (route && route !== "/" && !route.startsWith("/library/app/")) {
        return;
      }
      clearHomeLaunchedApp();
      Navigation.Navigate("/library/home");
    }, 220);
  };

  const onHomeLaunch = (e: Event) => {
    const detail = (e as CustomEvent)?.detail || {};
    const appid = Number(detail.appid || 0) >>> 0;
    const meta: LaunchOverlayMeta = {
      appid,
      gameid: String(detail.gameid || appid),
      title: String(detail.title || ""),
      heroUrl: String(detail.heroUrl || ""),
      logoUrl: String(detail.logoUrl || ""),
      accent: String(detail.accent || ""),
    };
    showLaunchVeil(meta);
    scheduleBounceHomeOnLaunch(appid);
  };
  const onLaunchCancelled = () => {
    hideLaunchVeil(false, true);
  };
  window.addEventListener("cinder:home-launch", onHomeLaunch);
  window.addEventListener("cinder:launch-cancelled", onLaunchCancelled);

  const lifetimeSub = sharedWin?.SteamClient?.GameSessions?.RegisterForAppLifetimeNotifications?.(
    (info: any) => {
      if (info && info.bRunning === true) {
        const runId = Number(info.unAppID || 0) >>> 0;
        const dismissed = getStore().settings.bladesDismissedIds || [];
        if (runId > 0 && dismissed.includes(runId)) {
          updateSettings({ bladesDismissedIds: dismissed.filter((id) => id !== runId) });
        }
        scheduleBounceHomeOnLaunch(runId);
      } else if (info && info.bRunning === false) {
        scheduleReturnHomeIfFromLaunch(Number(info.unAppID || 0));
      }
    }
  );
  const actionStartSub = sharedWin?.SteamClient?.Apps?.RegisterForGameActionStart?.(
    (actionId: any, gameid: any) => {
      if (matchesActiveLaunch(actionId, gameid)) {
        activeLaunchActionId = Number(actionId || 0);
        setActiveLaunchState({
          appid: activeLaunchAppId,
          gameid: activeLaunchGameId,
          actionId: activeLaunchActionId,
          taskName: activeLaunchLastTask || "Starting",
          canSkipShaders: activeLaunchCanSkip,
          active: true,
        });
        scheduleBounceHomeOnLaunch(activeLaunchAppId);
        return;
      }
      scheduleBounceHomeOnLaunch(Number(gameid || 0));
    }
  );
  const taskChangeSub = sharedWin?.SteamClient?.Apps?.RegisterForGameActionTaskChange?.(
    (actionId: any, gameid: any, taskName: any, taskDetails: any) => {
      if (!matchesActiveLaunch(actionId, gameid)) return;
      if (Number(actionId || 0) > 0) {
        activeLaunchActionId = Number(actionId);
      }
      const nextTask = String(taskName || "");
      const detailsStr = String(taskDetails || "");
      activeLaunchLastTask = nextTask;
      activeLaunchCanSkip = nextTask === "ProcessingShaderCache";
      setActiveLaunchState({
        appid: activeLaunchAppId,
        gameid: activeLaunchGameId,
        actionId: activeLaunchActionId,
        taskName: nextTask,
        canSkipShaders: activeLaunchCanSkip,
        active: true,
      });
      const label = formatLaunchTaskLabel(nextTask, detailsStr, null);
      const showCancel = nextTask !== "Completed" && nextTask !== "WaitingGameWindow";
      updateLaunchVeil(label, null, showCancel, activeLaunchCanSkip);
      if (PROGRESS_POLL_TASKS.has(nextTask)) {
        startLaunchProgressPoll(nextTask, detailsStr);
      } else {
        stopLaunchProgressPoll();
      }
    }
  );
  const userReqSub = sharedWin?.SteamClient?.Apps?.RegisterForGameActionUserRequest?.(
    (actionId: any, gameid: any, taskName: any) => {
      if (!matchesActiveLaunch(actionId, gameid)) return;
      if (INTERACTIVE_MODAL_TASKS.has(String(taskName || ""))) {
        hideLaunchVeil(true, true);
      }
    }
  );
  const showErrSub = sharedWin?.SteamClient?.Apps?.RegisterForGameActionShowError?.(
    () => {
      hideLaunchVeil(true, true);
    }
  );
  const actionEndSub = sharedWin?.SteamClient?.Apps?.RegisterForGameActionEnd?.(
    (actionId: any, gameid: any) => {
      stopLaunchProgressPoll();
      if (matchesActiveLaunch(actionId, gameid)) {
        if (activeLaunchLastTask === "Completed") {
          try {
            (sharedWin?.SteamUIStore || (window as any)?.SteamUIStore)?.SetRunningApp?.(
              activeLaunchAppId
            );
          } catch (err) {
            console.warn("[Cinder:Launch] SetRunningApp on Completed failed:", err);
          }
          activeLaunchCanSkip = false;
          setActiveLaunchState({
            appid: activeLaunchAppId,
            gameid: activeLaunchGameId,
            actionId: activeLaunchActionId,
            taskName: "Completed",
            canSkipShaders: false,
            active: true,
          });
          updateLaunchVeil("Opening game...", null, false, false);
          if (launchSafetyTimer !== null) {
            window.clearTimeout(launchSafetyTimer);
          }
          launchSafetyTimer = window.setTimeout(() => {
            launchSafetyTimer = null;
            hideLaunchVeil(false, true);
          }, 10000);
        } else {
          hideLaunchVeil(false, true);
          clearHomeLaunchedApp();
        }
        return;
      }
      scheduleReturnHomeIfFromLaunch(Number(gameid || 0));
    }
  );
  const resumeSub = sharedWin?.SteamClient?.System?.RegisterForOnResumeFromSuspend?.(() => {
    cinderAudio.handleSystemResume();
  });

  const homePatch = routerHook.addPatch("/library/home", (routeProps: any) => {
    const originalChildren = routeProps?.children;
    return {
      ...routeProps,
      children: <CinderHomeRoute fallback={originalChildren} />,
    };
  });

  return {
    name: "Cinder",
    titleView: <div>Cinder</div>,
    content: <QuickAccessPanel />,
    icon: <CinderIcon />,
    onDismount() {
      hideLaunchVeil(true, true);
      getSpDoc().getElementById(CINDER_LAUNCH_CURTAIN_CSS_ID)?.remove();
      document.getElementById(CINDER_LAUNCH_CURTAIN_CSS_ID)?.remove();
      storeUnsub();
      if (typeof histUnsub === "function") {
        try {
          histUnsub();
        } catch (err) {
          console.warn("[Cinder:Launch] history unlisten failed:", err);
        }
      }
      if (sideMenuTimer !== null) {
        window.clearInterval(sideMenuTimer);
        sideMenuTimer = null;
      }
      syncCinderSideMenuTheme(false);
      cinderAudio.dispose();
      clearLaunchBounceTimers();
      window.removeEventListener("cinder:home-launch", onHomeLaunch);
      window.removeEventListener("cinder:launch-cancelled", onLaunchCancelled);
      if (returnTimer !== null) {
        window.clearTimeout(returnTimer);
        returnTimer = null;
      }
      [
        popupSub,
        lifetimeSub,
        actionStartSub,
        taskChangeSub,
        userReqSub,
        showErrSub,
        actionEndSub,
        resumeSub,
      ].forEach((sub) => {
        try {
          sub?.unregister?.();
          sub?.Unregister?.();
          sub?.Unsubscribe?.();
        } catch (err) {
          console.warn("[Cinder:ReturnHome] Unregister failed:", err);
        }
      });
      routerHook.removePatch("/library/home", homePatch);
    },
  };
});
