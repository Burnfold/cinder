export const BLADES_HOME_CSS = `
/* Console Home V8 Blades OS (01 Unified Cinema) */

/* Hide Valve header visually while keeping live battery/network nodes updating */
.FlexGrowUniversalSearch,
._1E_SL1bTibeQ3PQRBZoS_- {
  opacity: 0 !important;
  pointer-events: none !important;
  height: 0 !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

.bh-root {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  z-index: 100;
  overflow: hidden;
  container-type: inline-size;
  background: #05080f;
  color: #f6f7fa;
  font-family: "Motiva Sans", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  user-select: none;
  --bh-u: max(1px, calc(100cqw / 1280));
  --bh-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --bh-hairline: rgba(255, 255, 255, 0.14);
  --bh-hairline-soft: rgba(255, 255, 255, 0.09);
  --bh-text-primary: #f6f7fa;
  --bh-text-secondary: rgba(232, 238, 248, 0.84);
  --bh-text-muted: rgba(206, 214, 228, 0.64);
  --bh-accent-primary: #5aa3f0;
  --bh-accent-family: #f5b856;
  --bh-accent-finish: #e06a5c;
  --bh-accent-running: #4ade80;
  --bh-radius-tile: calc(13 * var(--bh-u));
  --bh-radius-poster: calc(11 * var(--bh-u));
  --bh-radius-panel: calc(18 * var(--bh-u));
  --bh-radius-pill: 999px;
}

.bh-root *,
.bh-root *::before,
.bh-root *::after {
  box-sizing: border-box;
}

.bh-root [hidden] {
  display: none !important;
}

/* Strip Chromium default amber focus outlines and use clean porcelain rings */
.bh-root .Panel:focus,
.bh-root .Panel:focus-visible,
.bh-root button:focus,
.bh-root button:focus-visible,
.bh-root input:focus,
.bh-root input:focus-visible {
  outline: none !important;
}

.bh-root.Panel {
  display: block !important;
}
.bh-root .bh-topbar.Panel {
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  justify-content: space-between !important;
}
.bh-root .bh-top-left.Panel,
.bh-root .bh-top-right.Panel,
.bh-root .bh-hero-cta-row.Panel,
.bh-root .bh-sb-head-right.Panel,
.bh-root .bh-home-row.Panel,
.bh-root .bh-new-sel-track.Panel,
.bh-root .bh-store-thumbs.Panel,
.bh-root .bh-store-actions.Panel,
.bh-root .bh-pop-track.Panel,
.bh-root .bh-confirm-foot.Panel,
.bh-root .bh-bell-row-btns.Panel {
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
}
.bh-root .bh-lib-grid.Panel {
  display: grid !important;
}
.bh-root .bh-pop-bg-grid.Panel {
  display: grid !important;
}
.bh-root .bh-popover.Panel,
.bh-root .bh-options-card.Panel,
.bh-root .bh-opt-rows.Panel,
.bh-root .bh-side-sheet.Panel,
.bh-root .bh-store-sheet.Panel,
.bh-root .bh-confirm-sheet.Panel,
.bh-root .bh-pop-list.Panel,
.bh-root .bh-dl-peek-queue.Panel,
.bh-root .bh-action-rows.Panel {
  display: flex !important;
  flex-direction: column !important;
}
.bh-root .bh-opt-toggles.Panel {
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
}

/* =========================================================
   Background Layer (WebGL Lava, Blurred Video, Spotlight)
   ========================================================= */
.bh-bg-canvas {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.bh-lava-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(18px) saturate(1.18);
  transform: scale(1.08);
  opacity: 1;
  transition: opacity 420ms var(--bh-ease-out);
  will-change: opacity;
}

.bh-lava-vignette {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(125deg, rgba(255, 255, 255, 0.03) 0%, transparent 45%, rgba(4, 6, 10, 0.34) 100%),
    radial-gradient(ellipse at 50% 44%, transparent 24%, rgba(4, 6, 10, 0.52) 100%);
  transition: opacity 380ms var(--bh-ease-out);
}

.bh-bg-spotlight {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 420ms var(--bh-ease-out);
}
.bh-bg-spot-layer {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center 24%;
  opacity: 0;
  transform: scale(1.03);
  transition: opacity 420ms var(--bh-ease-out), transform 680ms var(--bh-ease-out);
}
.bh-bg-spot-layer.is-active {
  opacity: 1;
  transform: scale(1);
}
.bh-bg-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.78;
  filter: blur(22px) brightness(0.46) saturate(0.92);
  transform: scale(1.08);
  transition: opacity 420ms var(--bh-ease-out);
}
.bh-bg-canvas[data-bg-mode="video-blur"] .bh-lava-canvas {
  opacity: 0.32;
}
.bh-bg-canvas[data-bg-mode="spotlight"] .bh-bg-spotlight {
  opacity: 1;
}
.bh-bg-canvas[data-bg-mode="spotlight"] .bh-lava-canvas,
.bh-bg-canvas[data-bg-mode="spotlight"] .bh-lava-vignette {
  opacity: 0;
}
.bh-bg-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(4, 6, 10, 0.24) 0%, transparent 24%, rgba(4, 6, 10, 0.08) 60%, rgba(4, 6, 10, 0.48) 100%);
}

/* =========================================================
   Minimal Calm Top Bar
   ========================================================= */
.bh-topbar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 30;
  padding: 2.1% 4.6%;
  gap: 14px;
  pointer-events: none;
  transition: padding 260ms var(--bh-ease-out);
}
.bh-topbar > * {
  pointer-events: auto;
}
.bh-root[data-section="home"] .bh-topbar,
.bh-root[data-section="home"] .bh-legend {
  padding-left: 4.4%;
  padding-right: 5.8%;
}
.bh-root[data-section="family"] .bh-topbar,
.bh-root[data-section="family"] .bh-legend {
  padding-left: 5.8%;
  padding-right: 5.8%;
}
.bh-root[data-section="library"] .bh-topbar,
.bh-root[data-section="library"] .bh-legend {
  padding-left: 5.8%;
  padding-right: 4.4%;
}

.bh-top-left,
.bh-top-right {
  gap: 9px;
}

.bh-top-chip {
  height: calc(32 * var(--bh-u));
  padding: 0 calc(8 * var(--bh-u)) 0 calc(12 * var(--bh-u));
  border-radius: var(--bh-radius-pill);
  background: rgba(12, 16, 24, 0.56);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--bh-text-primary);
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: background 150ms var(--bh-ease-out), opacity 220ms var(--bh-ease-out), box-shadow 150ms var(--bh-ease-out);
}
.bh-top-chip.is-text-only {
  padding: 0 13px;
}
.bh-top-chip:hover,
.bh-top-chip.gpfocus,
.bh-top-chip:focus-visible {
  background: rgba(255, 255, 255, 0.18);
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.88);
}
.bh-root[data-section="family"] .bh-family-chip {
  opacity: 0;
  pointer-events: none;
}
.bh-family-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--bh-accent-family);
  flex-shrink: 0;
}
.bh-family-count {
  min-width: calc(22 * var(--bh-u));
  height: calc(20 * var(--bh-u));
  padding: 0 calc(7 * var(--bh-u));
  border-radius: var(--bh-radius-pill);
  background: rgba(255, 255, 255, 0.14);
  color: var(--bh-text-primary);
  font-size: calc(11 * var(--bh-u));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.bh-top-icon-btn {
  position: relative;
  width: calc(34 * var(--bh-u));
  height: calc(34 * var(--bh-u));
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(12, 16, 24, 0.56);
  backdrop-filter: blur(14px);
  color: var(--bh-text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
  transition: background 150ms var(--bh-ease-out), transform 120ms var(--bh-ease-out), box-shadow 150ms var(--bh-ease-out);
}
.bh-top-icon-btn:hover,
.bh-top-icon-btn.gpfocus,
.bh-top-icon-btn:focus-visible {
  background: rgba(255, 255, 255, 0.22);
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.88);
}

.bh-status-pill {
  height: calc(32 * var(--bh-u));
  padding: 0 calc(11 * var(--bh-u));
  border-radius: var(--bh-radius-pill);
  border: 1px solid rgba(255, 255, 255, 0.09);
  background: rgba(12, 16, 24, 0.48);
  backdrop-filter: blur(14px);
  color: var(--bh-text-secondary);
  font-size: calc(11.01 * var(--bh-u));
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.bh-status-pill.is-charging {
  border-color: rgba(96, 165, 250, 0.34);
  color: #eef6ff;
}
.bh-status-pill.is-charging svg {
  color: #60a5fa;
}
.bh-bolt-icon {
  margin-left: -2px;
  flex-shrink: 0;
}

.bh-clock {
  font-size: calc(12.8 * var(--bh-u));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--bh-text-primary);
  padding-left: 4px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.72);
  white-space: nowrap;
}

.bh-download-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}
.bh-download-pill {
  min-height: calc(32 * var(--bh-u));
  padding: 5px 12px;
  border-radius: var(--bh-radius-pill);
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(12, 16, 24, 0.56);
  backdrop-filter: blur(16px);
  color: #f6f7fa;
  font-size: calc(11 * var(--bh-u));
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  flex-shrink: 0;
  max-width: 28cqw;
  cursor: pointer;
  transition: background 150ms var(--bh-ease-out), box-shadow 150ms var(--bh-ease-out), border-color 150ms var(--bh-ease-out);
}
.bh-download-pill:hover,
.bh-download-pill.gpfocus,
.bh-download-pill:focus-visible {
  background: rgba(255, 255, 255, 0.16);
  border-color: rgba(255, 255, 255, 0.3);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.28);
}
.bh-download-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
.bh-download-track {
  width: 4.5cqw;
  height: 4px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.22);
  overflow: hidden;
  flex-shrink: 0;
}
.bh-download-fill {
  height: 100%;
  background: #f6f7fa;
  border-radius: 99px;
  transition: width 220ms linear;
}
.bh-download-fill.is-paused {
  background: rgba(235, 240, 248, 0.48);
}
.bh-download-track.is-indeterminate .bh-download-fill,
.bh-dl-peek-track.is-indeterminate .bh-dl-peek-fill,
.bh-tile-dl-bar.is-indeterminate .bh-tile-dl-fill {
  width: 42% !important;
  animation: bhDlShimmer 1.35s ease-in-out infinite;
}
@keyframes bhDlShimmer {
  0% {
    transform: translateX(-110%);
  }
  100% {
    transform: translateX(260%);
  }
}
@keyframes bhPeekIn {
  from {
    opacity: 0;
    transform: translate3d(0, -6px, 0) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}
.bh-download-pct {
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.bh-download-queue-badge {
  padding: 1px 6px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.14);
  color: rgba(232, 238, 248, 0.9);
  font-size: calc(10.5 * var(--bh-u));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.bh-download-peek {
  position: absolute;
  top: calc(100% + 9px);
  left: auto;
  right: 0;
  width: max(100%, calc(274 * var(--bh-u)));
  padding: 11px 13px;
  border-radius: 14px;
  background: rgba(12, 16, 24, 0.82);
  backdrop-filter: blur(22px) saturate(1.2);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.52);
  pointer-events: auto;
  z-index: 35;
  animation: bhPeekIn 160ms var(--bh-ease-out);
}
.bh-dl-peek-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.bh-dl-peek-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.bh-dl-peek-k {
  font-size: calc(10.5 * var(--bh-u));
  color: rgba(232, 238, 248, 0.56);
}
.bh-dl-peek-v {
  font-size: calc(12 * var(--bh-u));
  font-weight: 600;
  color: #f6f7fa;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-dl-peek-queue {
  margin-top: 9px;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.bh-dl-peek-q-head {
  font-size: calc(10.5 * var(--bh-u));
  color: rgba(232, 238, 248, 0.56);
  margin-bottom: 1px;
}
.bh-dl-peek-q-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 7px;
  margin: 0 -7px;
  border-radius: 9px;
  font-size: calc(11.5 * var(--bh-u));
  color: rgba(246, 247, 250, 0.9);
  cursor: pointer;
  min-width: 0;
  transition: background 140ms var(--bh-ease-out), color 140ms var(--bh-ease-out);
}
.bh-dl-peek-q-btn:hover,
.bh-dl-peek-q-btn.gpfocus,
.bh-dl-peek-q-btn:focus-visible {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
}
.bh-dl-peek-q-badge {
  width: calc(18 * var(--bh-u));
  height: calc(18 * var(--bh-u));
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.09);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(232, 238, 248, 0.78);
  font-size: calc(10 * var(--bh-u));
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 140ms var(--bh-ease-out), border-color 140ms var(--bh-ease-out), color 140ms var(--bh-ease-out);
}
.bh-dl-peek-q-btn:hover .bh-dl-peek-q-badge,
.bh-dl-peek-q-btn.gpfocus .bh-dl-peek-q-badge {
  background: rgba(255, 255, 255, 0.22);
  border-color: rgba(255, 255, 255, 0.28);
  color: #ffffff;
}
.bh-dl-peek-q-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
.bh-dl-peek-q-act {
  margin-left: auto;
  font-size: calc(10.5 * var(--bh-u));
  font-weight: 600;
  color: #93c5fd;
  white-space: nowrap;
  flex-shrink: 0;
}
.bh-dl-peek-q-more {
  font-size: calc(10.5 * var(--bh-u));
  color: rgba(232, 238, 248, 0.56);
}
.bh-dl-peek-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 9px;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.bh-dl-peek-hint {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 500;
  color: rgba(232, 238, 248, 0.8);
  white-space: nowrap;
}

/* =========================================================
   Bottom Controller Legend Bar
   ========================================================= */
.bh-legend {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 16;
  padding: 0 4.6% 1.6%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  pointer-events: none;
  transition: padding 260ms var(--bh-ease-out);
}
.bh-legend-left {
  font-size: calc(11 * var(--bh-u));
  color: rgba(232, 238, 248, 0.74);
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.78);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}
.bh-legend-right {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
  flex-shrink: 0;
}

.bh-legend-btn {
  border: 1px solid rgba(255, 255, 255, 0.11);
  background: rgba(12, 16, 24, 0.56);
  backdrop-filter: blur(12px);
  border-radius: var(--bh-radius-pill);
  padding: 5px 11px 5px 7px;
  color: var(--bh-text-primary);
  font-size: calc(11 * var(--bh-u));
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: background 150ms var(--bh-ease-out), box-shadow 150ms var(--bh-ease-out);
}
.bh-legend-btn:hover,
.bh-legend-btn.gpfocus,
.bh-legend-btn:focus-visible {
  background: rgba(255, 255, 255, 0.2);
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.82);
}

.bh-pad-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  line-height: 0;
}
.bh-pad-glyph.is-light {
  color: #f6f7fa;
}
.bh-pad-glyph.is-dark {
  color: #090d16;
}
.bh-pad-glyph.is-wide svg {
  width: 38px;
  height: 14px;
}
.bh-pad-glyph.is-wide.is-dots svg {
  width: 24px;
  height: 12px;
}
.bh-pad-glyph.is-menu svg {
  width: 19px;
  height: 12px;
}

/* =========================================================
   Bounded 3-Blade Accordion Shell (Glide & Sweep)
   ========================================================= */
.bh-stage {
  position: absolute;
  inset: 0;
  z-index: 4;
}
.bh-shell {
  position: absolute;
  inset: 0;
  height: 100%;
  overflow: hidden;
}

.bh-edge-slot {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2.9cqw;
  min-width: 24px;
  display: flex;
  align-items: stretch;
  z-index: 12;
  overflow: hidden;
  opacity: 1;
  transition: width 320ms var(--bh-ease-out), min-width 320ms var(--bh-ease-out), opacity 220ms var(--bh-ease-out);
}
.bh-edge-left {
  left: 0;
}
.bh-edge-right {
  right: 0;
}
.bh-edge-slot.is-collapsed {
  width: 0;
  min-width: 0;
  opacity: 0;
  pointer-events: none;
}
.bh-edge-btn {
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.11);
  background: linear-gradient(180deg, rgba(10, 14, 22, 0.58) 0%, rgba(7, 10, 16, 0.72) 100%);
  backdrop-filter: blur(22px) saturate(1.1);
  color: rgba(232, 238, 248, 0.78);
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 180ms var(--bh-ease-out), color 180ms var(--bh-ease-out);
}
.bh-edge-btn:hover {
  background: linear-gradient(180deg, rgba(22, 28, 42, 0.72) 0%, rgba(12, 16, 26, 0.82) 100%);
  color: #ffffff;
}
.bh-edge-left .bh-edge-btn {
  border-radius: 0 38px 38px 0 / 0 50% 50% 0;
  margin-left: -6px;
  padding-left: 5px;
}
.bh-edge-right .bh-edge-btn {
  border-radius: 38px 0 0 38px / 50% 0 0 50%;
  margin-right: -6px;
  padding-right: 5px;
}
.bh-edge-label {
  writing-mode: vertical-rl;
  font-size: calc(11 * var(--bh-u));
  font-weight: 600;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.bh-edge-left .bh-edge-label {
  transform: rotate(180deg);
}

.bh-viewport {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: clip;
}
.bh-track {
  position: relative;
  height: 100%;
  width: 100%;
  display: flex;
  transition: transform 440ms var(--bh-ease-out);
  will-change: transform;
}
.bh-track.is-bump-left {
  animation: bhBumpLeft 240ms var(--bh-ease-out);
}
.bh-track.is-bump-right {
  animation: bhBumpRight 240ms var(--bh-ease-out);
}
@keyframes bhBumpLeft {
  0% { transform: translate3d(0, 0, 0); }
  40% { transform: translate3d(14px, 0, 0); }
  100% { transform: translate3d(0, 0, 0); }
}
@keyframes bhBumpRight {
  0% { transform: translate3d(-200%, 0, 0); }
  40% { transform: translate3d(calc(-200% - 14px), 0, 0); }
  100% { transform: translate3d(-200%, 0, 0); }
}

.bh-pane {
  position: relative;
  flex: 0 0 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding: 7.0% 4.5% 7.2% 4.5%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.85cqw;
  overflow: hidden;
  visibility: hidden;
  pointer-events: none;
  transition:
    transform 440ms var(--bh-ease-out),
    opacity 320ms var(--bh-ease-out),
    visibility 0s linear 440ms;
  transform: scale(0.955);
  opacity: 0.36;
}
.bh-pane.is-active {
  transform: scale(1);
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transition:
    transform 440ms var(--bh-ease-out),
    opacity 320ms var(--bh-ease-out),
    visibility 0s linear 0s;
}
.bh-pane[data-sec-id="home"] {
  padding: 6.2% 4.5% 7.4% 4.4%;
}
.bh-pane[data-sec-id="library"] {
  padding: 7.0% 4.4% 7.2% 4.5%;
}
.bh-home-pinned-header {
  position: absolute;
  top: 6.8%;
  left: 4.4%;
  z-index: 6;
  pointer-events: none;
  animation: bhFadeUp 200ms var(--bh-ease-out);
}

/* Sweep blade mode */
.bh-root[data-blade-mode="sweep"] .bh-pane {
  position: absolute;
  inset: 0;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: scale(1);
  transition:
    clip-path 440ms var(--bh-ease-out),
    opacity 360ms var(--bh-ease-out),
    transform 440ms var(--bh-ease-out),
    visibility 0s linear 440ms;
}
.bh-root[data-blade-mode="sweep"] .bh-pane.is-active {
  z-index: 3;
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  clip-path: inset(0 0 0 0);
  transition:
    clip-path 440ms var(--bh-ease-out),
    opacity 360ms var(--bh-ease-out),
    transform 440ms var(--bh-ease-out),
    visibility 0s linear 0s;
}
.bh-root[data-blade-mode="sweep"] .bh-pane.is-before {
  z-index: 1;
  opacity: 0;
  clip-path: inset(0 0 0 0);
  transform: translate3d(-2.2%, 0, 0) scale(0.985);
}
.bh-root[data-blade-mode="sweep"] .bh-pane.is-after {
  z-index: 4;
  opacity: 0;
  clip-path: inset(0 0 0 100%);
  transform: translate3d(1.6%, 0, 0);
}

/* Subtle parallax inside Unified Cinema Glide */
.bh-root[data-blade-mode="glide"] .bh-pane .bh-sb-header-row,
.bh-root[data-blade-mode="glide"] .bh-pane .bh-parallax-body {
  transition: transform 480ms var(--bh-ease-out);
}
.bh-root[data-blade-mode="glide"] .bh-pane.is-before .bh-sb-header-row {
  transform: translate3d(-4%, 0, 0);
}
.bh-root[data-blade-mode="glide"] .bh-pane.is-after .bh-sb-header-row {
  transform: translate3d(4%, 0, 0);
}
.bh-root[data-blade-mode="glide"] .bh-pane.is-before .bh-parallax-body {
  transform: translate3d(-2.5%, 0, 0);
}
.bh-root[data-blade-mode="glide"] .bh-pane.is-after .bh-parallax-body {
  transform: translate3d(2.5%, 0, 0);
}

.bh-sb-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
  min-width: 0;
}
.bh-sb-header-left {
  min-width: 0;
  flex: 1 1 auto;
}
.bh-sb-head-right {
  gap: 8px;
  flex-shrink: 0;
}
.bh-sb-title {
  margin: 0;
  font-size: calc(26.24 * var(--bh-u));
  font-weight: 700;
  letter-spacing: -0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-sb-submeta {
  font-size: calc(11 * var(--bh-u));
  color: var(--bh-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-pane-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.85cqw;
  overflow: visible;
}

/* =========================================================
   Frameless Hero Typography (Home & New)
   ========================================================= */
.bh-hero-band {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  align-items: flex-end;
  padding-bottom: 1.2cqw;
}
.bh-backdrop-art {
  position: absolute;
  top: -14%;
  right: -6%;
  bottom: -20%;
  left: 10%;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
  -webkit-mask-image:
    linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.35) 18%, rgba(0, 0, 0, 0.88) 42%, #000000 58%, #000000 88%, rgba(0, 0, 0, 0.42) 96%, rgba(0, 0, 0, 0.18) 100%),
    linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.85) 18%, #000000 66%, transparent 100%);
  -webkit-mask-composite: source-in;
  mask-image:
    linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.35) 18%, rgba(0, 0, 0, 0.88) 42%, #000000 58%, #000000 88%, rgba(0, 0, 0, 0.42) 96%, rgba(0, 0, 0, 0.18) 100%),
    linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.85) 18%, #000000 66%, transparent 100%);
  mask-composite: intersect;
}
.bh-hero-art-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 24%;
  opacity: 0;
  transform: scale(1.03);
  transition: opacity 380ms var(--bh-ease-out), transform 540ms var(--bh-ease-out);
  pointer-events: none;
}
.bh-hero-art-layer.is-visible {
  opacity: 0.9;
  transform: scale(1);
}

.bh-hero-copy {
  position: relative;
  z-index: 2;
  max-width: 54%;
  display: flex;
  flex-direction: column;
  gap: 0.6cqw;
  min-width: 0;
}
.bh-fam-source-tag {
  font-size: calc(11 * var(--bh-u));
  font-weight: 600;
  color: var(--bh-accent-family);
  text-shadow: 0 1px 10px rgba(0, 0, 0, 0.65);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-hero-logo-slot {
  min-height: calc(87.04 * var(--bh-u));
  display: flex;
  align-items: flex-end;
}
.bh-hero-logo-img {
  max-height: calc(104.96 * var(--bh-u));
  max-width: 94%;
  width: auto;
  height: auto;
  object-fit: contain;
  object-position: left bottom;
  filter: drop-shadow(0 6px 20px rgba(0, 0, 0, 0.72));
}
.bh-hero-title-fallback {
  margin: 0;
  font-size: calc(44.8 * var(--bh-u));
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.06;
  color: #ffffff;
  text-shadow: 0 4px 20px rgba(0, 0, 0, 0.75);
}
.bh-hero-meta-line {
  font-size: calc(11.52 * var(--bh-u));
  font-weight: 500;
  color: var(--bh-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 10px rgba(0, 0, 0, 0.75);
}
.bh-hero-meta-accent {
  color: var(--bh-accent-family);
  font-weight: 600;
}
.bh-hero-meta-running {
  color: var(--bh-accent-running);
  font-weight: 600;
}
.bh-hero-hook {
  margin: 0;
  max-width: 48ch;
  font-size: calc(12.03 * var(--bh-u));
  line-height: 1.48;
  color: rgba(235, 240, 248, 0.84);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-shadow: 0 1px 12px rgba(0, 0, 0, 0.65);
}
.bh-hero-cta-row {
  margin-top: 0.3cqw;
  gap: 0.65cqw;
}

/* Console Porcelain CTA + Frosted Glass Secondary Buttons */
.bh-cta {
  height: calc(35.2 * var(--bh-u));
  padding: 0 calc(17.28 * var(--bh-u)) 0 calc(12.16 * var(--bh-u));
  border-radius: var(--bh-radius-pill);
  border: none;
  background: #f4f6fa;
  color: #090d16;
  font-size: calc(12 * var(--bh-u));
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: background 150ms var(--bh-ease-out), transform 120ms var(--bh-ease-out), box-shadow 150ms var(--bh-ease-out);
}
.bh-cta:hover,
.bh-cta.gpfocus,
.bh-cta:focus-visible {
  background: #ffffff;
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.65), 0 8px 22px rgba(0, 0, 0, 0.48);
}
.bh-cta.is-compact {
  height: calc(29 * var(--bh-u));
  padding: 0 12px 0 8px;
  font-size: calc(11 * var(--bh-u));
}

.bh-glass-btn {
  height: calc(35.2 * var(--bh-u));
  padding: 0 calc(14.72 * var(--bh-u)) 0 calc(9.98 * var(--bh-u));
  border-radius: var(--bh-radius-pill);
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.11);
  backdrop-filter: blur(16px);
  color: #f6f7fa;
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: background 150ms var(--bh-ease-out), border-color 150ms var(--bh-ease-out), box-shadow 150ms var(--bh-ease-out), color 150ms var(--bh-ease-out);
}
.bh-glass-btn:hover,
.bh-glass-btn.gpfocus,
.bh-glass-btn:focus-visible {
  background: rgba(255, 255, 255, 0.22);
  border-color: rgba(255, 255, 255, 0.34);
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.82);
}
.bh-glass-btn.is-danger:hover,
.bh-glass-btn.is-danger.gpfocus {
  background: rgba(224, 83, 60, 0.32);
  border-color: rgba(252, 165, 165, 0.42);
  color: #fee2e2;
}
.bh-glass-btn.is-compact {
  height: calc(29 * var(--bh-u));
  padding: 0 11px 0 8px;
  font-size: calc(11 * var(--bh-u));
}

.bh-circle-icon-btn {
  position: relative;
  width: calc(32 * var(--bh-u));
  height: calc(32 * var(--bh-u));
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.11);
  backdrop-filter: blur(14px);
  color: var(--bh-text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
  transition: background 150ms var(--bh-ease-out), box-shadow 150ms var(--bh-ease-out), color 150ms var(--bh-ease-out);
}
.bh-circle-icon-btn:hover,
.bh-circle-icon-btn.gpfocus,
.bh-circle-icon-btn:focus-visible {
  background: rgba(255, 255, 255, 0.24);
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.88);
}
.bh-circle-icon-btn.is-danger:hover,
.bh-circle-icon-btn.is-danger.gpfocus {
  background: rgba(224, 83, 60, 0.34);
  color: #fecaca;
}
.bh-circle-icon-btn.is-active {
  background: rgba(90, 163, 240, 0.28);
  border-color: rgba(90, 163, 240, 0.55);
  color: #dbeafe;
}
.bh-circle-icon-btn.is-pill {
  width: auto;
  padding: 0 13px;
  gap: 7px;
  border-radius: var(--bh-radius-pill);
  background: rgba(255, 255, 255, 0.13);
  border-color: rgba(255, 255, 255, 0.18);
  color: #f6f7fa;
  font-size: calc(12 * var(--bh-u));
  font-weight: 500;
  white-space: nowrap;
  max-width: 26cqw;
}
.bh-lib-filter-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
.bh-lib-scope-hint {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: rgba(232, 238, 248, 0.8);
  font-size: calc(12 * var(--bh-u));
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
}
.bh-lib-scope-step {
  border: none;
  background: transparent;
  padding: 2px;
  margin: 0;
  color: rgba(232, 238, 248, 0.72);
  opacity: 0.72;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: opacity 140ms var(--bh-ease-out);
}
.bh-lib-scope-step:hover {
  opacity: 1;
}
.bh-lib-scope-name {
  min-width: 0;
  white-space: nowrap;
  letter-spacing: 0.01em;
}
.bh-lib-icon-dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--bh-accent-family);
}

/* =========================================================
   Unclipped Game Tiles & 3-Mode Focus (Blend | Contrast | Backglow)
   ========================================================= */
.bh-home-rail-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.45cqw;
  flex-shrink: 0;
  z-index: 3;
}
.bh-pinned-bar {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 11px;
  border-radius: var(--bh-radius-pill);
  background: rgba(12, 16, 24, 0.58);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 600;
  color: #f6f7fa;
  animation: bhFadeUp 180ms var(--bh-ease-out);
}
.bh-pinned-bar-hint {
  color: var(--bh-text-muted);
  font-weight: 500;
}
.bh-pinned-empty-btn {
  min-height: 52px;
  padding: 0 20px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(12, 16, 24, 0.66);
  backdrop-filter: blur(16px);
  color: var(--bh-text-secondary);
  font-size: calc(13 * var(--bh-u));
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  align-self: flex-start;
  transition: background 150ms var(--bh-ease-out), box-shadow 150ms var(--bh-ease-out);
}
.bh-pinned-empty-btn:hover,
.bh-pinned-empty-btn.gpfocus,
.bh-pinned-empty-btn:focus-visible {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.88);
}
.bh-home-row-scroll {
  position: relative;
  overflow-x: auto;
  overflow-y: visible;
  scrollbar-width: none;
  padding: 2.0cqw 0 2.6cqw 2.4cqw;
  margin: -1.5cqw -5.2% -1.8cqw -2.4cqw;
}
.bh-home-row-scroll::-webkit-scrollbar {
  display: none;
}
.bh-home-row-scroll[data-fade-left="false"][data-fade-right="true"] {
  -webkit-mask-image: linear-gradient(90deg, #000000 0%, #000000 84%, rgba(0, 0, 0, 0.35) 92%, transparent 99%);
  mask-image: linear-gradient(90deg, #000000 0%, #000000 84%, rgba(0, 0, 0, 0.35) 92%, transparent 99%);
}
.bh-home-row-scroll[data-fade-left="true"][data-fade-right="true"] {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000000 6%, #000000 84%, rgba(0, 0, 0, 0.35) 92%, transparent 99%);
  mask-image: linear-gradient(90deg, transparent 0%, #000000 6%, #000000 84%, rgba(0, 0, 0, 0.35) 92%, transparent 99%);
}
.bh-home-row-scroll[data-fade-left="true"][data-fade-right="false"] {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000000 6%, #000000 100%);
  mask-image: linear-gradient(90deg, transparent 0%, #000000 6%, #000000 100%);
}
.bh-home-row {
  align-items: flex-end !important;
  gap: 1.15cqw;
  width: max-content;
  padding-right: 6.4cqw;
  flex-shrink: 0;
  position: relative;
  z-index: 3;
}
.bh-home-row.is-layer-enter {
  animation: bhRailSwap 250ms var(--bh-ease-out);
}
@keyframes bhRailSwap {
  from {
    opacity: 0;
    transform: translate3d(0, 14px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}
.bh-home-row[data-wide-size="compact"] .bh-sq-tile {
  width: 9.0cqw;
}
.bh-home-row[data-wide-size="balanced"] .bh-sq-tile,
.bh-home-row .bh-sq-tile {
  width: 10.6cqw;
}
.bh-home-row[data-wide-size="large"] .bh-sq-tile {
  width: 12.4cqw;
}
.bh-home-row[data-wide-size="compact"] .bh-poster-tile {
  width: 7.4cqw;
}
.bh-home-row[data-wide-size="balanced"] .bh-poster-tile,
.bh-home-row .bh-poster-tile {
  width: 8.5cqw;
}
.bh-home-row[data-wide-size="large"] .bh-poster-tile {
  width: 9.8cqw;
}
.bh-home-row[data-wide-size="compact"] .bh-wide-tile {
  width: 15.4cqw;
}
.bh-home-row[data-wide-size="balanced"] .bh-wide-tile,
.bh-home-row .bh-wide-tile {
  width: 18.4cqw;
}
.bh-home-row[data-wide-size="large"] .bh-wide-tile {
  width: 21.8cqw;
}

.bh-sq-tile,
.bh-poster-tile,
.bh-wide-tile {
  position: relative;
  overflow: visible;
  border: none;
  padding: 0;
  background: transparent;
  color: var(--bh-text-primary);
  text-align: left;
  flex-shrink: 0;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.36);
  transition:
    transform 240ms var(--bh-ease-out),
    box-shadow 240ms var(--bh-ease-out),
    opacity 220ms var(--bh-ease-out),
    filter 220ms var(--bh-ease-out);
}
.bh-sq-tile {
  aspect-ratio: 1 / 1;
  border-radius: var(--bh-radius-tile);
}
.bh-poster-tile {
  aspect-ratio: 2 / 3;
  border-radius: var(--bh-radius-poster);
}
.bh-wide-tile {
  aspect-ratio: 460 / 215;
  border-radius: var(--bh-radius-tile);
}
.bh-wide-tile .bh-sq-center {
  padding: 10% 12%;
  justify-content: center;
}
.bh-wide-tile .bh-sq-logo {
  max-width: 72%;
  max-height: 54%;
}
.bh-wide-tile .bh-sq-scrim {
  background: linear-gradient(180deg, rgba(4, 6, 10, 0.04) 0%, transparent 55%, rgba(4, 6, 10, 0.28) 100%);
}
.bh-tile-media,
.bh-card-clip {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  overflow: hidden;
  background: #121620;
  pointer-events: none;
}
.bh-tile-media::after,
.bh-card-clip::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  z-index: 5;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
  transition: box-shadow 220ms var(--bh-ease-out);
}

/* Focus Dimming + Elevation + Subtle Backglow */
.bh-root[data-focus-style="blend"] .bh-home-row .bh-sq-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="blend"] .bh-home-row .bh-poster-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="blend"] .bh-home-row .bh-wide-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="contrast"] .bh-home-row .bh-sq-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="contrast"] .bh-home-row .bh-poster-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="contrast"] .bh-home-row .bh-wide-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="blend"] .bh-new-sel-track .bh-sel-card:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="contrast"] .bh-new-sel-track .bh-sel-card:not(.is-focused):not(.gpfocus) {
  opacity: 0.6;
  filter: brightness(0.75) saturate(0.78);
}
.bh-root[data-focus-style="backglow"] .bh-home-row .bh-sq-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="backglow"] .bh-home-row .bh-poster-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="backglow"] .bh-home-row .bh-wide-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="backglow"] .bh-new-sel-track .bh-sel-card:not(.is-focused):not(.gpfocus) {
  opacity: 0.78;
  filter: brightness(0.85) saturate(0.92);
}
.bh-root[data-focus-style="blend"] .bh-lib-grid .bh-sq-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="blend"] .bh-lib-grid .bh-poster-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="contrast"] .bh-lib-grid .bh-sq-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="contrast"] .bh-lib-grid .bh-poster-tile:not(.is-focused):not(.gpfocus) {
  opacity: 0.72;
  filter: brightness(0.8) saturate(0.84);
}
.bh-root[data-focus-style="backglow"] .bh-lib-grid .bh-sq-tile:not(.is-focused):not(.gpfocus),
.bh-root[data-focus-style="backglow"] .bh-lib-grid .bh-poster-tile:not(.is-focused):not(.gpfocus) {
  opacity: 0.88;
  filter: brightness(0.92);
}

/* Blend (Default) */
.bh-root[data-focus-style="blend"] .bh-sq-tile.is-focused,
.bh-root[data-focus-style="blend"] .bh-sq-tile.gpfocus,
.bh-root[data-focus-style="blend"] .bh-poster-tile.is-focused,
.bh-root[data-focus-style="blend"] .bh-poster-tile.gpfocus {
  transform: scale(1.055);
  z-index: 6;
  opacity: 1;
  filter: none;
  box-shadow:
    0 14px 26px -2px rgba(0, 0, 0, 0.66),
    0 0 18px -2px color-mix(in srgb, var(--game-accent, #5aa3f0) 26%, transparent),
    0 8px 20px -6px color-mix(in srgb, var(--game-accent, #5aa3f0) 32%, transparent);
}
.bh-root[data-focus-style="blend"] .bh-wide-tile.is-focused,
.bh-root[data-focus-style="blend"] .bh-wide-tile.gpfocus {
  transform: scale(1.042);
  z-index: 6;
  opacity: 1;
  filter: none;
  box-shadow:
    0 14px 26px -2px rgba(0, 0, 0, 0.66),
    0 0 18px -2px color-mix(in srgb, var(--game-accent, #5aa3f0) 26%, transparent),
    0 8px 20px -6px color-mix(in srgb, var(--game-accent, #5aa3f0) 32%, transparent);
}
.bh-root[data-focus-style="blend"] .bh-sel-card.is-focused,
.bh-root[data-focus-style="blend"] .bh-sel-card.gpfocus {
  transform: scale(1.024);
  z-index: 6;
  opacity: 1;
  filter: none;
  box-shadow:
    0 14px 26px -2px rgba(0, 0, 0, 0.66),
    0 0 16px -2px color-mix(in srgb, var(--game-accent, #f5b856) 24%, transparent),
    0 8px 18px -6px color-mix(in srgb, var(--game-accent, #f5b856) 30%, transparent);
}
.bh-root[data-focus-style="blend"] .is-focused > .bh-tile-media::after,
.bh-root[data-focus-style="blend"] .gpfocus > .bh-tile-media::after,
.bh-root[data-focus-style="blend"] .is-focused > .bh-card-clip::after,
.bh-root[data-focus-style="blend"] .gpfocus > .bh-card-clip::after {
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.18);
}

/* Contrast */
.bh-root[data-focus-style="contrast"] .bh-sq-tile.is-focused,
.bh-root[data-focus-style="contrast"] .bh-sq-tile.gpfocus,
.bh-root[data-focus-style="contrast"] .bh-poster-tile.is-focused,
.bh-root[data-focus-style="contrast"] .bh-poster-tile.gpfocus {
  transform: scale(1.055);
  z-index: 6;
  opacity: 1;
  filter: none;
  box-shadow: 0 14px 26px -2px rgba(0, 0, 0, 0.66);
}
.bh-root[data-focus-style="contrast"] .bh-wide-tile.is-focused,
.bh-root[data-focus-style="contrast"] .bh-wide-tile.gpfocus {
  transform: scale(1.042);
  z-index: 6;
  opacity: 1;
  filter: none;
  box-shadow: 0 14px 26px -2px rgba(0, 0, 0, 0.66);
}
.bh-root[data-focus-style="contrast"] .bh-sel-card.is-focused,
.bh-root[data-focus-style="contrast"] .bh-sel-card.gpfocus {
  transform: scale(1.024);
  z-index: 6;
  opacity: 1;
  filter: none;
  box-shadow: 0 14px 26px -2px rgba(0, 0, 0, 0.64);
}
.bh-root[data-focus-style="contrast"] .is-focused > .bh-tile-media::after,
.bh-root[data-focus-style="contrast"] .gpfocus > .bh-tile-media::after,
.bh-root[data-focus-style="contrast"] .is-focused > .bh-card-clip::after,
.bh-root[data-focus-style="contrast"] .gpfocus > .bh-card-clip::after {
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.44), inset 0 0 0 1px rgba(255, 255, 255, 0.18);
}

/* Backglow */
.bh-root[data-focus-style="backglow"] .bh-sq-tile.is-focused,
.bh-root[data-focus-style="backglow"] .bh-sq-tile.gpfocus,
.bh-root[data-focus-style="backglow"] .bh-poster-tile.is-focused,
.bh-root[data-focus-style="backglow"] .bh-poster-tile.gpfocus {
  transform: scale(1.052);
  z-index: 6;
  opacity: 1;
  filter: none;
  box-shadow:
    0 10px 22px -4px color-mix(in srgb, var(--game-accent, #5aa3f0) 56%, transparent),
    0 0 16px -2px color-mix(in srgb, var(--game-accent, #5aa3f0) 32%, transparent),
    0 6px 14px rgba(0, 0, 0, 0.5);
}
.bh-root[data-focus-style="backglow"] .bh-wide-tile.is-focused,
.bh-root[data-focus-style="backglow"] .bh-wide-tile.gpfocus {
  transform: scale(1.04);
  z-index: 6;
  opacity: 1;
  filter: none;
  box-shadow:
    0 10px 22px -4px color-mix(in srgb, var(--game-accent, #5aa3f0) 56%, transparent),
    0 0 16px -2px color-mix(in srgb, var(--game-accent, #5aa3f0) 32%, transparent),
    0 6px 14px rgba(0, 0, 0, 0.5);
}
.bh-root[data-focus-style="backglow"] .bh-sel-card.is-focused,
.bh-root[data-focus-style="backglow"] .bh-sel-card.gpfocus {
  transform: scale(1.024);
  z-index: 6;
  opacity: 1;
  filter: none;
  box-shadow:
    0 12px 24px -4px color-mix(in srgb, var(--game-accent, #f5b856) 54%, transparent),
    0 0 18px -2px color-mix(in srgb, var(--game-accent, #f5b856) 30%, transparent),
    0 6px 16px rgba(0, 0, 0, 0.5);
}
.bh-root[data-focus-style="backglow"] .is-focused > .bh-tile-media::after,
.bh-root[data-focus-style="backglow"] .gpfocus > .bh-tile-media::after,
.bh-root[data-focus-style="backglow"] .is-focused > .bh-card-clip::after,
.bh-root[data-focus-style="backglow"] .gpfocus > .bh-card-clip::after {
  box-shadow: inset 0 0 0 1.25px rgba(255, 255, 255, 0.36);
}

.bh-sq-bg-grad,
.bh-sq-bg,
.bh-sq-scrim {
  position: absolute;
  inset: 0;
}
.bh-sq-bg {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
}
.bh-sq-scrim {
  background: linear-gradient(180deg, rgba(4, 6, 10, 0.14) 0%, rgba(4, 6, 10, 0.18) 42%, rgba(4, 6, 10, 0.78) 100%);
}
.bh-poster-tile .bh-sq-scrim {
  background: linear-gradient(180deg, rgba(4, 6, 10, 0.08) 0%, rgba(4, 6, 10, 0) 56%, rgba(4, 6, 10, 0.72) 100%);
}
.bh-sq-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding: 12%;
  pointer-events: none;
}
.bh-sq-center.is-no-art {
  justify-content: center;
  gap: 6px;
}
.bh-sq-logo {
  max-width: 82%;
  max-height: 46%;
  object-fit: contain;
  filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.88));
}
.bh-sq-wordmark {
  font-size: calc(11.78 * var(--bh-u));
  font-weight: 700;
  line-height: 1.15;
  text-align: center;
  color: #ffffff;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.9);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.bh-sq-monogram {
  font-size: calc(13.44 * var(--bh-u));
  font-weight: 700;
  color: rgba(255, 255, 255, 0.44);
  pointer-events: none;
}
.bh-tile-finish-corner {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 4;
  width: calc(38 * var(--bh-u));
  height: calc(38 * var(--bh-u));
  background: linear-gradient(135deg, rgba(10, 14, 22, 0.9) 0%, rgba(10, 14, 22, 0.9) 50%, transparent 51%);
  clip-path: polygon(0 0, 100% 0, 0 100%);
  color: #f07b6b;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  padding: 6px 0 0 6px;
  pointer-events: none;
}
.bh-tile-finish-corner::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, transparent 47%, rgba(240, 123, 107, 0.72) 49.5%, rgba(240, 123, 107, 0.22) 51.5%, transparent 52%);
  pointer-events: none;
}
.bh-tile-pin-corner {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 4;
  width: calc(38 * var(--bh-u));
  height: calc(38 * var(--bh-u));
  background: linear-gradient(225deg, rgba(10, 14, 22, 0.90) 0%, rgba(10, 14, 22, 0.90) 50%, transparent 51%);
  clip-path: polygon(0 0, 100% 0, 100% 100%);
  color: #f5c66a;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  padding: 6px 6px 0 0;
  pointer-events: none;
}
.bh-tile-pin-corner::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(225deg, transparent 47%, rgba(245, 198, 106, 0.72) 49.5%, rgba(245, 198, 106, 0.22) 51.5%, transparent 52%);
  pointer-events: none;
}
.bh-sq-status-icon {
  position: absolute;
  top: 7%;
  left: 7%;
  z-index: 4;
  width: calc(22 * var(--bh-u));
  height: calc(22 * var(--bh-u));
  border-radius: 50%;
  background: rgba(10, 14, 22, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.14);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.bh-sq-status-icon.is-update {
  color: #93c5fd;
  border-color: rgba(147, 197, 253, 0.36);
}
.bh-sq-status-icon.is-dismissed {
  color: #9ca3af;
  border-color: rgba(156, 163, 175, 0.28);
}
.bh-sq-badge {
  position: absolute;
  top: 7%;
  left: 7%;
  z-index: 3;
  padding: 3px 8px;
  border-radius: var(--bh-radius-pill);
  background: rgba(10, 13, 20, 0.88);
  color: #f6f7fa;
  font-size: calc(11 * var(--bh-u));
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}
.bh-sq-badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--bh-accent-family);
}
.bh-sq-badge.is-running .bh-sq-badge-dot {
  background: var(--bh-accent-running);
}
.bh-sq-badge.is-finish .bh-sq-badge-dot {
  background: var(--bh-accent-finish);
}
.bh-sq-badge.is-update .bh-sq-badge-dot {
  background: var(--bh-accent-primary);
}
.bh-sq-badge.is-dismissed .bh-sq-badge-dot {
  background: #9ca3af;
}
.bh-tile-running-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  z-index: 4;
  background: #4ade80;
  box-shadow: 0 -2px 10px rgba(74, 222, 128, 0.72), 0 0 8px rgba(74, 222, 128, 0.55);
  pointer-events: none;
}
.bh-tile-running-bar::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 100%;
  height: 14px;
  background: linear-gradient(180deg, transparent, rgba(74, 222, 128, 0.16));
  pointer-events: none;
}
.bh-tile-dl-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3.5px;
  z-index: 4;
  background: rgba(6, 10, 18, 0.72);
  overflow: hidden;
  pointer-events: none;
}
.bh-tile-dl-fill {
  height: 100%;
  background: linear-gradient(90deg, #93c5fd, #f6f7fa);
  box-shadow: 0 0 8px rgba(147, 197, 253, 0.7);
  transition: width 280ms var(--bh-ease-out);
}
.bh-tile-dl-bar.is-paused .bh-tile-dl-fill {
  background: rgba(235, 240, 248, 0.5);
  box-shadow: none;
}
.bh-sq-queued-tag {
  position: absolute;
  bottom: 7%;
  right: 7%;
  z-index: 3;
  width: calc(22 * var(--bh-u));
  height: calc(22 * var(--bh-u));
  border-radius: 50%;
  background: rgba(10, 14, 22, 0.88);
  border: 1px solid rgba(147, 197, 253, 0.38);
  color: #93c5fd;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.bh-sq-install-tag {
  position: absolute;
  bottom: 7%;
  right: 7%;
  z-index: 3;
  width: calc(22 * var(--bh-u));
  height: calc(22 * var(--bh-u));
  border-radius: 50%;
  background: rgba(10, 13, 20, 0.82);
  color: #93c5fd;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

/* =========================================================
   New Blade (Spotlight + Scrollable Selector Rail)
   ========================================================= */
.bh-new-layout {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  gap: 1.1cqw;
  padding: 0.5cqw 0 0.2cqw;
  align-items: center;
  overflow: visible;
}
.bh-new-spotlight {
  display: grid;
  grid-template-columns: 1.02fr 0.98fr;
  gap: 2.0cqw;
  align-items: center;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
.bh-new-spotlight .bh-hero-logo-slot {
  min-height: calc(74.24 * var(--bh-u));
}
.bh-new-spotlight .bh-hero-logo-img {
  max-height: calc(89.6 * var(--bh-u));
  max-width: 92%;
}
.bh-new-hero-art {
  position: relative;
  height: 100%;
  max-height: 22.8cqw;
  width: 100%;
  border-radius: 18px;
  overflow: hidden;
  background: #14100e;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.48);
}
.bh-fam-art-monogram {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  pointer-events: none;
  z-index: 2;
}
.bh-fam-art-monogram strong {
  font-size: calc(48.64 * var(--bh-u));
  font-weight: 800;
  letter-spacing: -0.02em;
  color: rgba(255, 255, 255, 0.88);
  text-shadow: 0 6px 24px rgba(0, 0, 0, 0.55);
}
.bh-fam-art-monogram span {
  font-size: calc(11.78 * var(--bh-u));
  font-weight: 600;
  color: rgba(235, 240, 248, 0.72);
}

.bh-new-sel-scroll {
  position: relative;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  padding: 2.1cqw 2.4cqw 2.7cqw;
  margin: -1.7cqw -2.4cqw -2.2cqw;
}
.bh-new-sel-scroll::-webkit-scrollbar {
  display: none;
}
.bh-new-sel-scroll[data-fade-left="false"][data-fade-right="true"] {
  -webkit-mask-image: linear-gradient(90deg, #000000 0%, #000000 90%, transparent 100%);
  mask-image: linear-gradient(90deg, #000000 0%, #000000 90%, transparent 100%);
}
.bh-new-sel-scroll[data-fade-left="true"][data-fade-right="true"] {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000000 8%, #000000 90%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, #000000 8%, #000000 90%, transparent 100%);
}
.bh-new-sel-scroll[data-fade-left="true"][data-fade-right="false"] {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000000 8%, #000000 100%);
  mask-image: linear-gradient(90deg, transparent 0%, #000000 8%, #000000 100%);
}
.bh-new-sel-track {
  gap: 1.15cqw;
  width: max-content;
  padding-right: 4.8cqw;
}
.bh-sel-card {
  position: relative;
  flex: 0 0 26.8cqw;
  aspect-ratio: 16 / 5.4;
  border: none;
  padding: 0;
  border-radius: 13px;
  overflow: visible;
  background: transparent;
  color: #ffffff;
  text-align: left;
  cursor: pointer;
  transition:
    opacity 200ms var(--bh-ease-out),
    transform 220ms var(--bh-ease-out),
    box-shadow 220ms var(--bh-ease-out),
    filter 220ms var(--bh-ease-out);
}
.bh-sel-card img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 26%;
}
.bh-sel-scrim {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(10, 8, 6, 0.04) 0%, rgba(10, 8, 6, 0.24) 44%, rgba(10, 8, 6, 0.88) 100%),
    linear-gradient(90deg, rgba(10, 8, 6, 0.42) 0%, transparent 56%);
}
.bh-sel-copy {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 0.7cqw 0.95cqw 0.8cqw;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 2px;
  min-width: 0;
}
.bh-sel-meta {
  font-size: calc(10.5 * var(--bh-u));
  color: var(--bh-accent-family);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-sel-title {
  font-size: calc(13.31 * var(--bh-u));
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-unseen-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--bh-accent-family);
  margin-right: 6px;
  vertical-align: middle;
}
.bh-new-empty {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  text-align: center;
  color: var(--bh-text-secondary);
  font-size: calc(14 * var(--bh-u));
}

/* =========================================================
   Library Blade (Art-First, Edge-Aware Fades, Zero Captions)
   ========================================================= */
.bh-lib-wrap {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: visible;
}
.bh-lib-scroll {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  will-change: scroll-position;
  padding: 2.3cqw 2.5cqw 3.1cqw;
  margin: -1.6cqw -2.5cqw -1.8cqw;
  -webkit-mask-image: none;
  mask-image: none;
}
.bh-lib-scroll[data-fade-top="false"][data-fade-bottom="true"] {
  -webkit-mask-image: linear-gradient(180deg, #000000 0%, #000000 86%, transparent 100%);
  mask-image: linear-gradient(180deg, #000000 0%, #000000 86%, transparent 100%);
}
.bh-lib-scroll[data-fade-top="true"][data-fade-bottom="true"] {
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000000 7%, #000000 86%, transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0%, #000000 7%, #000000 86%, transparent 100%);
}
.bh-lib-scroll[data-fade-top="true"][data-fade-bottom="false"] {
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000000 7%, #000000 100%);
  mask-image: linear-gradient(180deg, transparent 0%, #000000 7%, #000000 100%);
}
.bh-lib-scroll::-webkit-scrollbar {
  width: 6px;
}
.bh-lib-scroll::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 99px;
}
.bh-lib-grid {
  gap: 1.75cqw 1.35cqw;
  grid-template-columns: repeat(6, minmax(0, 1fr));
}
.bh-lib-grid[data-size="cozy"] {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 2.0cqw 1.65cqw;
}
.bh-lib-grid[data-size="balanced"] {
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 1.75cqw 1.35cqw;
}
.bh-lib-grid[data-size="compact"] {
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 1.55cqw 1.1cqw;
}
.bh-lib-grid[data-aspect="tall"][data-size="cozy"] {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 1.85cqw 1.45cqw;
}
.bh-lib-grid[data-aspect="tall"][data-size="balanced"] {
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 1.65cqw 1.2cqw;
}
.bh-lib-grid[data-aspect="tall"][data-size="compact"] {
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 1.5cqw 1.05cqw;
}
.bh-lib-grid .bh-sq-tile,
.bh-lib-grid .bh-poster-tile {
  width: 100%;
  contain: layout style;
}
.bh-lib-empty {
  grid-column: 1 / -1;
  text-align: center;
  color: var(--bh-text-muted);
  padding: 40px 24px;
  font-size: calc(13.5 * var(--bh-u));
}

/* =========================================================
   Anchored Frosted-Glass Popovers (Highest Layer)
   ========================================================= */
.bh-popover-layer {
  position: fixed;
  inset: 0;
  z-index: 160;
  background: transparent;
}
.bh-popover {
  position: absolute;
  top: 66px;
  right: 36px;
  border-radius: 16px;
  background: rgba(14, 18, 30, 0.78);
  backdrop-filter: blur(36px) saturate(1.45);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.56);
  padding: 14px;
  gap: 11px;
  max-height: calc(100vh - 96px);
  overflow-y: auto;
  overscroll-behavior: contain;
  transform-origin: top right;
  animation: bhPopoverIn 180ms var(--bh-ease-out);
}
.bh-popover.is-search {
  width: 340px;
  top: 64px;
  right: 170px;
}
.bh-popover.is-filter {
  width: calc(356 * var(--bh-u));
  top: 108px;
  right: 56px;
}
.bh-popover.is-customize {
  width: calc(404 * var(--bh-u));
  top: calc(64 * var(--bh-u));
  right: calc(36 * var(--bh-u));
  padding: calc(16 * var(--bh-u)) calc(18 * var(--bh-u));
  gap: calc(14 * var(--bh-u));
}
.bh-pop-subgap {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.bh-search-count {
  font-size: calc(11.5 * var(--bh-u));
  color: var(--bh-text-muted);
  font-variant-numeric: tabular-nums;
}
@keyframes bhPopoverIn {
  from {
    opacity: 0;
    transform: translate3d(0, -6px, 0) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

.bh-pop-group {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.bh-pop-label {
  font-size: calc(11 * var(--bh-u));
  font-weight: 600;
  color: rgba(226, 232, 244, 0.64);
  padding: 0 2px;
}
.bh-pop-track {
  gap: 3px;
  padding: 3px;
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.06);
}
.bh-pop-opt {
  border: none;
  background: transparent;
  color: rgba(236, 240, 248, 0.82);
  font-size: calc(12 * var(--bh-u));
  font-weight: 500;
  padding: 8px 8px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  white-space: nowrap;
  flex: 1 1 0;
  min-width: 0;
  cursor: pointer;
  transition: background 140ms var(--bh-ease-out), color 140ms var(--bh-ease-out), box-shadow 140ms var(--bh-ease-out);
}
.bh-pop-opt .bh-pad-glyph svg {
  width: 15px;
  height: 15px;
}
.bh-pop-opt:hover,
.bh-pop-opt.gpfocus,
.bh-pop-opt:focus-visible {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.86);
}
.bh-pop-opt.is-active {
  background: rgba(255, 255, 255, 0.94);
  color: #090d16;
  font-weight: 600;
}
.bh-pop-opt.is-active.gpfocus,
.bh-pop-opt.is-active:focus-visible {
  background: #ffffff;
  color: #090d16;
  box-shadow: 0 0 0 2px var(--bh-accent-primary);
}

.bh-pop-bg-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}
.bh-pop-bg-btn {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.05);
  color: rgba(236, 240, 248, 0.8);
  font-size: calc(11 * var(--bh-u));
  font-weight: 500;
  padding: 6px 8px;
  border-radius: 8px;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transition: background 140ms var(--bh-ease-out), color 140ms var(--bh-ease-out), box-shadow 140ms var(--bh-ease-out);
}
.bh-pop-bg-btn:hover,
.bh-pop-bg-btn.gpfocus,
.bh-pop-bg-btn:focus-visible {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.86);
}
.bh-pop-bg-btn.is-active {
  background: rgba(255, 255, 255, 0.94);
  border-color: transparent;
  color: #090d16;
  font-weight: 600;
}

.bh-pop-list {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.bh-pop-list-row {
  width: 100%;
  border: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: transparent;
  color: rgba(236, 240, 248, 0.82);
  font-size: calc(12.5 * var(--bh-u));
  font-weight: 500;
  padding: 8px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  transition: background 140ms var(--bh-ease-out), color 140ms var(--bh-ease-out), box-shadow 140ms var(--bh-ease-out);
}
.bh-pop-list-row:hover,
.bh-pop-list-row.gpfocus,
.bh-pop-list-row:focus-visible {
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
  box-shadow: inset 0 0 0 1.5px rgba(246, 247, 250, 0.78);
}
.bh-pop-list-row.is-active {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
  font-weight: 600;
}
.bh-pop-list-right {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}
.bh-pop-list-count {
  font-size: calc(11 * var(--bh-u));
  color: rgba(226, 232, 244, 0.58);
  font-variant-numeric: tabular-nums;
}
.bh-pop-list-check {
  width: 14px;
  height: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
}

.bh-search-field-wrap {
  position: relative;
}
.bh-search-field-wrap input {
  width: 100%;
  height: 36px;
  border-radius: 10px !important;
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  background: rgba(255, 255, 255, 0.08) !important;
  color: #ffffff !important;
  font-size: 13px !important;
  padding: 0 12px !important;
}
.bh-search-field-wrap input:focus {
  border-color: rgba(246, 247, 250, 0.72) !important;
  background: rgba(255, 255, 255, 0.12) !important;
}

.bh-pop-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 2px;
}
.bh-pop-reset-btn {
  border: none;
  background: transparent;
  color: #fde68a;
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
}
.bh-pop-reset-btn:hover,
.bh-pop-reset-btn.gpfocus {
  background: rgba(245, 184, 86, 0.22);
  box-shadow: 0 0 0 1.5px rgba(245, 184, 86, 0.75);
}
.bh-pop-hint {
  font-size: calc(11 * var(--bh-u));
  color: rgba(226, 232, 244, 0.6);
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

/* =========================================================
   Side Sheets (Options & Dismissed Titles)
   ========================================================= */
.bh-overlay {
  position: fixed;
  inset: 0;
  z-index: 150;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.2rem;
  background: rgba(4, 6, 10, 0.64);
  backdrop-filter: blur(12px);
}
.bh-overlay.is-side {
  justify-content: flex-end;
}
.bh-overlay.is-options {
  justify-content: flex-end;
  align-items: center;
  padding: 2.2rem 2.6rem;
}
.bh-options-card {
  width: min(34cqw, 396px);
  max-height: calc(100vh - 4.4rem);
  border-radius: 18px;
  background: rgba(14, 18, 30, 0.86);
  backdrop-filter: blur(36px) saturate(1.4);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 24px 52px rgba(0, 0, 0, 0.6);
  overflow: hidden;
  animation: bhPopoverIn 180ms var(--bh-ease-out);
}
.bh-options-card.is-customize {
  width: min(33cqw, 384px);
  max-height: calc(100vh - 3.6rem);
  display: flex;
  flex-direction: column;
  animation: bhSlideInRight 200ms var(--bh-ease-out);
}
.bh-cust-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 16px 10px;
  flex-shrink: 0;
}
.bh-cust-title {
  font-size: calc(14.5 * var(--bh-u));
  font-weight: 700;
  color: #f6f7fa;
  letter-spacing: -0.01em;
}
.bh-cust-tabs-wrap {
  padding: 0 16px 12px;
  border-bottom: 1px solid var(--bh-hairline-soft);
  flex-shrink: 0;
}
.bh-cust-body {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 13px;
  overflow-y: auto;
  overscroll-behavior: contain;
  flex: 1 1 auto;
  min-height: 0;
}
.bh-cust-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 10px 16px;
  border-top: 1px solid var(--bh-hairline-soft);
  flex-shrink: 0;
}
.bh-overlay.is-side-drawer {
  justify-content: flex-end;
  align-items: stretch;
  padding: 0;
}
.bh-ctrl-drawer {
  width: min(36cqw, 420px);
  height: 100vh;
  max-height: 100vh;
  display: flex !important;
  flex-direction: row !important;
  background: rgba(10, 13, 21, 0.94);
  backdrop-filter: blur(34px) saturate(1.35);
  border-left: 1px solid rgba(255, 255, 255, 0.11);
  box-shadow: -16px 0 48px rgba(0, 0, 0, 0.62);
  overflow: hidden;
  animation: bhSlideInRight 200ms var(--bh-ease-out);
}
.bh-ctrl-rail {
  width: calc(60 * var(--bh-u));
  flex-shrink: 0;
  background: rgba(5, 8, 14, 0.48);
  border-right: 1px solid rgba(255, 255, 255, 0.075);
  padding: calc(16 * var(--bh-u)) calc(6 * var(--bh-u));
  display: flex !important;
  flex-direction: column !important;
  align-items: center;
  justify-content: center;
  gap: calc(8 * var(--bh-u));
}
.bh-ctrl-rail-btn {
  width: calc(46 * var(--bh-u));
  height: calc(60 * var(--bh-u));
  border-radius: calc(11 * var(--bh-u));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: rgba(214, 222, 236, 0.66);
  background: transparent;
  cursor: pointer;
  transition: background 140ms var(--bh-ease-out), color 140ms var(--bh-ease-out), box-shadow 140ms var(--bh-ease-out);
}
.bh-ctrl-rail-btn.is-active {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
}
.bh-ctrl-rail-btn:hover,
.bh-ctrl-rail-btn.gpfocus,
.bh-ctrl-rail-btn:focus-visible {
  background: #f6f7fa;
  color: #090d16;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.38);
}
.bh-ctrl-main {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden;
}
.bh-ctrl-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: calc(18 * var(--bh-u)) calc(18 * var(--bh-u)) calc(13 * var(--bh-u));
  border-bottom: 1px solid var(--bh-hairline-soft);
  flex-shrink: 0;
}
.bh-ctrl-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: calc(14 * var(--bh-u)) calc(16 * var(--bh-u));
  display: flex;
  flex-direction: column;
  gap: calc(13 * var(--bh-u));
  overflow-y: auto;
  overscroll-behavior: contain;
}
.bh-quick-layout {
  flex: 1 1 auto;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: calc(16 * var(--bh-u));
}
.bh-ctrl-row-left {
  display: inline-flex;
  align-items: center;
  gap: calc(9 * var(--bh-u));
  min-width: 0;
  color: rgba(232, 238, 248, 0.88);
}
.bh-ctrl-row-left svg {
  flex-shrink: 0;
  opacity: 0.78;
}
.bh-ctrl-device-note {
  font-size: calc(10.5 * var(--bh-u));
  color: rgba(214, 222, 236, 0.46);
  padding: 0 calc(8 * var(--bh-u)) calc(4 * var(--bh-u));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-ctrl-device-note.is-hint {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding-top: calc(4 * var(--bh-u));
}
.bh-ctrl-section-note {
  font-size: calc(10.8 * var(--bh-u));
  color: rgba(214, 222, 236, 0.48);
  padding: 0 calc(8 * var(--bh-u)) calc(2 * var(--bh-u));
}
/* Bottom-anchored 4-action Console Power Dock */
.bh-power-dock-wrap {
  padding-top: calc(12 * var(--bh-u));
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: calc(9 * var(--bh-u));
  flex-shrink: 0;
}
.bh-power-dock-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 calc(4 * var(--bh-u));
}
.bh-pop-label.is-armed-text {
  color: #ffd8c7;
}
.bh-power-dock {
  display: grid !important;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: calc(6 * var(--bh-u));
}
.bh-power-dock-btn {
  padding: calc(10 * var(--bh-u)) calc(4 * var(--bh-u)) calc(9 * var(--bh-u));
  border-radius: calc(12 * var(--bh-u));
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.06);
  color: rgba(232, 238, 248, 0.86);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(6 * var(--bh-u));
  cursor: pointer;
  transition: background 140ms var(--bh-ease-out), color 140ms var(--bh-ease-out), border-color 140ms var(--bh-ease-out), box-shadow 140ms var(--bh-ease-out);
}
.bh-power-dock-circle {
  width: calc(32 * var(--bh-u));
  height: calc(32 * var(--bh-u));
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.075);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.bh-power-dock-lbl {
  font-size: calc(10.2 * var(--bh-u));
  font-weight: 600;
  white-space: nowrap;
}
.bh-power-dock-btn.is-danger .bh-power-dock-circle {
  color: #fca5a5;
  background: rgba(248, 113, 113, 0.12);
}
.bh-power-dock-btn:hover,
.bh-power-dock-btn.gpfocus,
.bh-power-dock-btn:focus-visible {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.24);
  box-shadow: inset 0 0 0 1.5px rgba(246, 247, 250, 0.82);
}
.bh-power-dock-btn.is-armed {
  background: rgba(224, 90, 43, 0.22);
  border-color: rgba(224, 90, 43, 0.72);
  color: #ffd8c7;
}
.bh-power-dock-btn.is-armed .bh-power-dock-circle {
  background: rgba(224, 90, 43, 0.34);
  color: #ffffff;
}
.bh-power-dock-btn.is-armed.gpfocus,
.bh-power-dock-btn.is-armed:hover {
  background: rgba(224, 90, 43, 0.36);
  color: #ffffff;
  box-shadow: inset 0 0 0 1.5px rgba(255, 216, 199, 0.92);
}

/* Visual Look Studio & Live Mini Preview */
.bh-look-stack {
  display: flex;
  flex-direction: column;
  gap: calc(14 * var(--bh-u));
}
.bh-look-preview {
  position: relative;
  border-radius: calc(13 * var(--bh-u));
  padding: calc(10 * var(--bh-u)) calc(12 * var(--bh-u)) calc(11 * var(--bh-u));
  min-height: calc(106 * var(--bh-u));
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: calc(10 * var(--bh-u));
  border: 1px solid rgba(255, 255, 255, 0.11);
  overflow: hidden;
  background:
    radial-gradient(circle at 78% 24%, rgba(224, 122, 68, 0.42), transparent 56%),
    radial-gradient(circle at 22% 86%, rgba(82, 134, 214, 0.34), transparent 58%),
    #0b101b;
}
.bh-look-preview[data-bg="auto-section-lava"] {
  background:
    radial-gradient(circle at 74% 26%, rgba(92, 148, 232, 0.44), transparent 55%),
    radial-gradient(circle at 26% 88%, rgba(74, 78, 178, 0.4), transparent 58%),
    #070b15;
}
.bh-look-preview[data-bg="pure-black"] {
  background: #000000;
  border-color: rgba(255, 255, 255, 0.14);
}
.bh-lp-topbar {
  display: flex;
  align-items: center;
  gap: calc(6 * var(--bh-u));
  font-size: calc(9.5 * var(--bh-u));
  color: rgba(232, 238, 248, 0.72);
  font-weight: 600;
}
.bh-lp-dot {
  width: calc(5 * var(--bh-u));
  height: calc(5 * var(--bh-u));
  border-radius: 999px;
  background: #e05a2b;
}
.bh-lp-caption {
  flex: 1 1 auto;
}
.bh-lp-bg-tag {
  color: rgba(255, 255, 255, 0.88);
}
.bh-lp-hero {
  display: flex;
  flex-direction: column;
  gap: calc(4 * var(--bh-u));
}
.bh-lp-hero-line {
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.82);
}
.bh-lp-hero-line.is-title {
  width: 38%;
  height: calc(7 * var(--bh-u));
}
.bh-lp-hero-line.is-meta {
  width: 22%;
  height: calc(4 * var(--bh-u));
  background: rgba(255, 255, 255, 0.36);
}
.bh-lp-shelf {
  display: flex;
  align-items: flex-end;
  gap: calc(6 * var(--bh-u));
}
.bh-lp-tile {
  border-radius: calc(4 * var(--bh-u));
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.14);
  transition: width 180ms var(--bh-ease-out), height 180ms var(--bh-ease-out), transform 180ms var(--bh-ease-out);
  width: calc(36 * var(--bh-u));
  height: calc(36 * var(--bh-u));
}
.bh-lp-tile.is-focus {
  background: rgba(255, 255, 255, 0.86);
  border-color: #ffffff;
  transform: translateY(-2px);
}
.bh-look-preview[data-home-mode="wide"] .bh-lp-tile {
  width: calc(56 * var(--bh-u));
  height: calc(31 * var(--bh-u));
}
.bh-look-preview[data-home-mode="wide"][data-home-size="compact"] .bh-lp-tile {
  width: calc(46 * var(--bh-u));
  height: calc(26 * var(--bh-u));
}
.bh-look-preview[data-home-mode="wide"][data-home-size="large"] .bh-lp-tile {
  width: calc(68 * var(--bh-u));
  height: calc(37 * var(--bh-u));
}
.bh-look-preview[data-home-mode="square"][data-home-size="compact"] .bh-lp-tile {
  width: calc(29 * var(--bh-u));
  height: calc(29 * var(--bh-u));
}
.bh-look-preview[data-home-mode="square"][data-home-size="large"] .bh-lp-tile {
  width: calc(44 * var(--bh-u));
  height: calc(44 * var(--bh-u));
}
.bh-look-preview[data-home-mode="tall"] .bh-lp-tile {
  width: calc(28 * var(--bh-u));
  height: calc(40 * var(--bh-u));
}
.bh-look-preview[data-home-mode="tall"][data-home-size="compact"] .bh-lp-tile {
  width: calc(23 * var(--bh-u));
  height: calc(33 * var(--bh-u));
}
.bh-look-preview[data-home-mode="tall"][data-home-size="large"] .bh-lp-tile {
  width: calc(34 * var(--bh-u));
  height: calc(48 * var(--bh-u));
}

.bh-vis-grid {
  display: grid !important;
  gap: calc(7 * var(--bh-u));
}
.bh-vis-grid.is-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.bh-vis-grid.is-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.bh-vis-card {
  border-radius: calc(10 * var(--bh-u));
  padding: calc(9 * var(--bh-u)) calc(8 * var(--bh-u));
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: rgba(232, 238, 248, 0.84);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(6 * var(--bh-u));
  cursor: pointer;
  transition: background 140ms var(--bh-ease-out), color 140ms var(--bh-ease-out), border-color 140ms var(--bh-ease-out), box-shadow 140ms var(--bh-ease-out);
}
.bh-vis-card.is-horiz {
  flex-direction: row;
  gap: calc(8 * var(--bh-u));
  padding: calc(9 * var(--bh-u)) calc(10 * var(--bh-u));
}
.bh-vis-card.is-mode {
  align-items: flex-start;
  padding: calc(10 * var(--bh-u)) calc(11 * var(--bh-u));
  gap: calc(2 * var(--bh-u));
}
.bh-vis-card.is-swatch {
  padding: calc(6 * var(--bh-u)) calc(6 * var(--bh-u)) calc(8 * var(--bh-u));
}
.bh-vis-card.is-active {
  background: rgba(255, 255, 255, 0.16);
  border-color: rgba(255, 255, 255, 0.65);
  color: #ffffff;
}
.bh-vis-card:hover,
.bh-vis-card.gpfocus,
.bh-vis-card:focus-visible {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  box-shadow: inset 0 0 0 1.5px rgba(246, 247, 250, 0.86);
}
.bh-vis-glyph {
  height: calc(24 * var(--bh-u));
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.bh-mini-shape {
  display: inline-block;
  border-radius: calc(3 * var(--bh-u));
  border: 1.5px solid currentColor;
  background: rgba(255, 255, 255, 0.12);
}
.bh-mini-shape.is-wide {
  width: calc(30 * var(--bh-u));
  height: calc(17 * var(--bh-u));
}
.bh-mini-shape.is-square {
  width: calc(20 * var(--bh-u));
  height: calc(20 * var(--bh-u));
}
.bh-mini-shape.is-tall {
  width: calc(15 * var(--bh-u));
  height: calc(22 * var(--bh-u));
}
.bh-mini-shape.is-tall-sm {
  width: calc(12 * var(--bh-u));
  height: calc(17 * var(--bh-u));
}
.bh-mini-shape.is-square-sm {
  width: calc(15 * var(--bh-u));
  height: calc(15 * var(--bh-u));
}
.bh-mini-density {
  display: grid;
  gap: 2.5px;
  height: calc(20 * var(--bh-u));
  align-content: center;
}
.bh-mini-density i {
  display: block;
  border-radius: 2px;
  background: currentColor;
  opacity: 0.72;
}
.bh-mini-density.is-cozy {
  grid-template-columns: repeat(2, calc(9 * var(--bh-u)));
}
.bh-mini-density.is-cozy i {
  height: calc(8 * var(--bh-u));
}
.bh-mini-density.is-balanced {
  grid-template-columns: repeat(3, calc(7 * var(--bh-u)));
}
.bh-mini-density.is-balanced i {
  height: calc(7 * var(--bh-u));
}
.bh-mini-density.is-compact {
  grid-template-columns: repeat(4, calc(5.5 * var(--bh-u)));
}
.bh-mini-density.is-compact i {
  height: calc(6 * var(--bh-u));
}
.bh-bg-swatch {
  width: 100%;
  height: calc(30 * var(--bh-u));
  border-radius: calc(6 * var(--bh-u));
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.bh-bg-swatch.is-adaptive-lava {
  background:
    radial-gradient(circle at 75% 28%, rgba(224, 122, 68, 0.85), transparent 62%),
    radial-gradient(circle at 22% 82%, rgba(82, 134, 214, 0.75), transparent 64%),
    #111827;
}
.bh-bg-swatch.is-auto-section-lava {
  background:
    radial-gradient(circle at 72% 25%, rgba(92, 148, 232, 0.85), transparent 60%),
    radial-gradient(circle at 28% 85%, rgba(74, 78, 178, 0.78), transparent 64%),
    #0b1124;
}
.bh-bg-swatch.is-pure-black {
  background: #000000;
}
.bh-vis-lbl {
  font-size: calc(11 * var(--bh-u));
  font-weight: 600;
  white-space: nowrap;
}
.bh-vis-sub {
  font-size: calc(9.8 * var(--bh-u));
  color: rgba(214, 222, 236, 0.62);
  white-space: nowrap;
}
.bh-opt-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 15px;
  border-bottom: 1px solid var(--bh-hairline-soft);
  flex-shrink: 0;
}
.bh-sheet-mini-tile.is-sm {
  width: calc(38 * var(--bh-u));
  height: calc(38 * var(--bh-u));
}
.bh-sheet-title.is-sm {
  font-size: 14.5px;
}
.bh-opt-toggles {
  padding: 10px 14px;
  gap: 6px;
  border-bottom: 1px solid var(--bh-hairline-soft);
  flex-shrink: 0;
}
.bh-opt-toggle-chip {
  flex: 1 1 0;
  min-width: 0;
  height: 34px;
  padding: 0 8px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(236, 240, 248, 0.86);
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  white-space: nowrap;
  cursor: pointer;
  transition: background 140ms var(--bh-ease-out), color 140ms var(--bh-ease-out), box-shadow 140ms var(--bh-ease-out);
}
.bh-opt-toggle-chip.is-active {
  background: #f4f6fa;
  border-color: transparent;
  color: #090d16;
}
.bh-opt-toggle-chip:hover,
.bh-opt-toggle-chip.gpfocus,
.bh-opt-toggle-chip:focus-visible {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.88);
}
.bh-opt-toggle-chip.is-active:hover,
.bh-opt-toggle-chip.is-active.gpfocus {
  background: #ffffff;
  color: #090d16;
  box-shadow: 0 0 0 2px var(--bh-accent-primary);
}
.bh-opt-rows {
  padding: 4px 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.bh-opt-row {
  width: 100%;
  border: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  background: transparent;
  padding: 10px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--bh-text-primary);
  font-size: calc(13 * var(--bh-u));
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  white-space: nowrap;
  transition: background 140ms var(--bh-ease-out), box-shadow 140ms var(--bh-ease-out);
}
.bh-opt-row:last-child {
  border-bottom: none;
}
.bh-opt-row.is-sep {
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  margin-top: 2px;
}
.bh-opt-row svg {
  flex-shrink: 0;
  color: var(--bh-text-secondary);
}
.bh-opt-row-label {
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-opt-row-meta {
  font-size: calc(11.5 * var(--bh-u));
  color: var(--bh-text-muted);
  flex-shrink: 0;
}
.bh-opt-row.is-danger,
.bh-opt-row.is-danger svg {
  color: #fca5a5;
}
.bh-opt-row.is-undo,
.bh-opt-row.is-undo svg {
  color: #fde68a;
  background: rgba(245, 184, 86, 0.1);
}
.bh-opt-row:hover,
.bh-opt-row.gpfocus,
.bh-opt-row:focus-visible {
  background: rgba(255, 255, 255, 0.13);
  box-shadow: inset 0 0 0 1.5px rgba(246, 247, 250, 0.8);
}
.bh-side-sheet {
  width: min(38cqw, 430px);
  max-height: calc(100vh - 2.4rem);
  height: 100%;
  border-radius: var(--bh-radius-panel);
  background: rgba(12, 16, 24, 0.92);
  backdrop-filter: blur(28px);
  border: 1px solid var(--bh-hairline);
  overflow: hidden;
  animation: bhSlideInRight 220ms var(--bh-ease-out);
}
@keyframes bhSlideInRight {
  from {
    opacity: 0;
    transform: translate3d(24px, 0, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}
.bh-side-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px;
  border-bottom: 1px solid var(--bh-hairline-soft);
  flex-shrink: 0;
}
.bh-sheet-game-head {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.bh-sheet-mini-tile {
  width: 44px;
  height: 44px;
  border-radius: 9px;
  overflow: hidden;
  flex-shrink: 0;
  background: #1c2230;
}
.bh-sheet-mini-tile img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.bh-sheet-head-copy {
  min-width: 0;
}
.bh-sheet-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-sheet-subtitle {
  margin: 2px 0 0;
  font-size: calc(12 * var(--bh-u));
  color: var(--bh-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-action-rows {
  flex: 1 1 auto;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px 0;
}
.bh-action-row {
  width: 100%;
  border: none;
  border-bottom: 1px solid var(--bh-hairline-soft);
  background: transparent;
  padding: 13px 18px;
  display: flex;
  align-items: center;
  gap: 14px;
  text-align: left;
  color: var(--bh-text-primary);
  cursor: pointer;
  transition: background 140ms var(--bh-ease-out), box-shadow 140ms var(--bh-ease-out);
}
.bh-action-row:last-child {
  border-bottom: none;
}
.bh-action-row:hover,
.bh-action-row.gpfocus,
.bh-action-row:focus-visible {
  background: rgba(255, 255, 255, 0.12);
  box-shadow: inset 0 0 0 1.5px rgba(246, 247, 250, 0.8);
}
.bh-action-row svg {
  flex-shrink: 0;
  color: var(--bh-text-secondary);
}
.bh-action-row.is-danger svg,
.bh-action-row.is-danger .bh-action-title {
  color: #fca5a5;
}
.bh-action-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}
.bh-action-title {
  font-size: calc(13.5 * var(--bh-u));
  font-weight: 600;
}
.bh-action-sub {
  font-size: calc(11.5 * var(--bh-u));
  color: var(--bh-text-muted);
}

.bh-bell-row {
  padding: 12px 18px;
  border-bottom: 1px solid var(--bh-hairline-soft);
  display: flex;
  align-items: center;
  gap: 12px;
}
.bh-bell-row:last-child {
  border-bottom: none;
}
.bh-bell-thumb {
  width: 46px;
  height: 46px;
  border-radius: 9px;
  overflow: hidden;
  flex-shrink: 0;
  background: #1c2230;
}
.bh-bell-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.bh-bell-copy {
  flex: 1 1 auto;
  min-width: 0;
}
.bh-bell-title {
  font-size: calc(13 * var(--bh-u));
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-bell-meta {
  font-size: calc(11.5 * var(--bh-u));
  color: var(--bh-text-muted);
  margin-top: 2px;
}
.bh-bell-row-btns {
  gap: 6px;
  flex-shrink: 0;
}
.bh-mini-btn {
  height: 28px;
  padding: 0 11px;
  border-radius: 7px;
  border: none;
  background: rgba(255, 255, 255, 0.12);
  color: var(--bh-text-primary);
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.bh-mini-btn.is-restore {
  background: #f4f6fa;
  color: #090d16;
}
.bh-mini-btn:hover,
.bh-mini-btn.gpfocus {
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.88);
}
.bh-empty-note {
  padding: 28px 18px;
  color: var(--bh-text-muted);
  font-size: calc(13 * var(--bh-u));
  text-align: center;
}

/* =========================================================
   Console-Native Store Preview / Game Info Sheet
   ========================================================= */
.bh-store-sheet {
  position: relative;
  width: min(90cqw, calc(1140 * var(--bh-u)));
  height: min(88vh, calc(690 * var(--bh-u)));
  max-height: calc(100vh - 2.4rem);
  border-radius: 22px;
  overflow: hidden;
  background: rgba(8, 11, 18, 0.92);
  backdrop-filter: blur(28px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  animation: bhFadeUp 220ms var(--bh-ease-out);
}
@keyframes bhFadeUp {
  from {
    opacity: 0;
    transform: translate3d(0, 12px, 0) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}
.bh-sc-hero {
  position: relative;
  flex: 0 0 61%;
  width: 100%;
  overflow: hidden;
  display: flex;
  align-items: flex-end;
  padding: 1.6cqw 2.4cqw;
  background: #0d111a;
}
.bh-sc-hero-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 22%;
  display: block;
}
.bh-sc-hero-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 2;
  background: #000000;
}
.bh-sc-trailer-loading {
  position: absolute;
  top: 1.3cqw;
  left: 1.6cqw;
  z-index: 6;
  padding: 5px 12px;
  border-radius: var(--bh-radius-pill);
  background: rgba(10, 14, 22, 0.78);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 500;
  color: rgba(240, 244, 250, 0.9);
}
.bh-sc-top-back {
  position: absolute;
  top: 1.3cqw;
  right: 1.6cqw;
  z-index: 6;
}
.bh-sc-hero-scrim {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  background:
    linear-gradient(90deg, rgba(8, 11, 18, 0.9) 0%, rgba(8, 11, 18, 0.5) 42%, rgba(8, 11, 18, 0.08) 100%),
    linear-gradient(180deg, rgba(8, 11, 18, 0.18) 0%, rgba(8, 11, 18, 0.16) 48%, rgba(8, 11, 18, 0.96) 100%);
  transition: opacity 280ms var(--bh-ease-out);
}
.bh-sc-hero.is-playing-trailer .bh-sc-hero-scrim {
  background:
    linear-gradient(90deg, rgba(8, 11, 18, 0.6) 0%, rgba(8, 11, 18, 0.12) 38%, transparent 100%),
    linear-gradient(180deg, rgba(8, 11, 18, 0.12) 0%, transparent 45%, rgba(8, 11, 18, 0.9) 100%);
}
.bh-sc-hero-content {
  position: relative;
  z-index: 4;
  display: flex;
  flex-direction: column;
  gap: 0.45cqw;
  max-width: 72%;
}
.bh-sc-logo-img {
  max-height: calc(81.92 * var(--bh-u));
  max-width: 82%;
  object-fit: contain;
  object-position: left bottom;
  filter: drop-shadow(0 6px 20px rgba(0, 0, 0, 0.8));
}
.bh-sc-title-fallback {
  margin: 0;
  font-size: calc(35.84 * var(--bh-u));
  font-weight: 800;
  letter-spacing: -0.025em;
  color: #ffffff;
}
.bh-sc-subtitle {
  font-size: calc(11.5 * var(--bh-u));
  color: var(--bh-text-secondary);
  font-weight: 500;
}
.bh-store-actions {
  margin-top: 0.35cqw;
  gap: 8px;
}
.bh-sc-body {
  position: relative;
  flex: 1 1 39%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.7cqw;
  padding: 0.85cqw 2.4cqw 1.05cqw;
  overflow: hidden;
}
.bh-store-thumbs-wrap {
  flex-shrink: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  padding: 5px 4px 7px;
  margin: -4px -4px;
}
.bh-store-thumbs-wrap::-webkit-scrollbar {
  display: none;
}
.bh-store-thumbs {
  display: flex !important;
  flex-direction: row !important;
  gap: 0.8cqw;
  width: max-content;
}
.bh-thumb-card {
  position: relative;
  flex: 0 0 140px;
  width: calc(140 * var(--bh-u));
  height: calc(79 * var(--bh-u));
  aspect-ratio: 16 / 9;
  border: none;
  padding: 0;
  border-radius: 10px;
  overflow: visible;
  background: transparent;
  color: #ffffff;
  opacity: 0.72;
  cursor: pointer;
  transition: opacity 180ms var(--bh-ease-out), transform 180ms var(--bh-ease-out), box-shadow 180ms var(--bh-ease-out);
}
.bh-thumb-card.is-active,
.bh-thumb-card.gpfocus,
.bh-thumb-card:hover {
  opacity: 1;
  transform: scale(1.04);
  z-index: 4;
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.88), 0 10px 22px rgba(0, 0, 0, 0.56);
}
.bh-thumb-card img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 26%;
}
.bh-thumb-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(8, 11, 18, 0.08) 0%, rgba(8, 11, 18, 0.78) 100%);
}
.bh-thumb-label {
  position: absolute;
  left: 7px;
  right: 7px;
  bottom: 5px;
  z-index: 2;
  font-size: calc(10.5 * var(--bh-u));
  font-weight: 600;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-thumb-play {
  position: absolute;
  top: 40%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 2;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.94);
  color: #090d16;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.bh-sc-info-grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 1.32fr 0.88fr;
  gap: 2.2cqw;
  align-items: center;
  padding-top: 0.75cqw;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.bh-sc-info-grid.is-no-strip {
  border-top: none;
  padding-top: 0;
}
.bh-sc-left-col {
  display: flex;
  flex-direction: column;
  gap: 0.55cqw;
  min-width: 0;
}
.bh-sc-pitch {
  margin: 0;
  font-size: calc(12.5 * var(--bh-u));
  line-height: 1.46;
  color: var(--bh-text-primary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.bh-sc-fact-strip {
  font-size: calc(11 * var(--bh-u));
  color: var(--bh-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-sc-specs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.55cqw 1.15cqw;
  min-width: 0;
}
.bh-sc-spec-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.bh-sc-spec-label {
  font-size: calc(11 * var(--bh-u));
  color: var(--bh-text-muted);
  font-weight: 500;
}
.bh-sc-spec-value {
  font-size: calc(12.5 * var(--bh-u));
  color: var(--bh-text-primary);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* =========================================================
   Fullscreen Media & Trailer Lightbox (Auto-Fading Arrows)
   ========================================================= */
.bh-fs-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: #000000;
  animation: bhFadeUp 180ms var(--bh-ease-out);
}
.bh-fs-stage {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.bh-fs-img,
.bh-fs-video {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  background: #000000;
}
.bh-fs-hud {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  opacity: 1;
  transition: opacity 420ms var(--bh-ease-out);
}
.bh-fs-hud.is-faded {
  opacity: 0;
}
.bh-fs-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: auto;
  height: 48px;
  padding: 0 14px;
  border-radius: var(--bh-radius-pill);
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(10, 14, 22, 0.48);
  backdrop-filter: blur(14px);
  color: rgba(246, 247, 250, 0.84);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background 150ms var(--bh-ease-out), color 150ms var(--bh-ease-out);
}
.bh-fs-arrow:hover {
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.bh-fs-arrow.is-left {
  left: 2.2cqw;
}
.bh-fs-arrow.is-right {
  right: 2.2cqw;
}
.bh-fs-bottom {
  position: absolute;
  left: 50%;
  bottom: 2.2cqw;
  transform: translateX(-50%);
  pointer-events: auto;
  padding: 6px 8px 6px 16px;
  border-radius: var(--bh-radius-pill);
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(10, 14, 22, 0.68);
  backdrop-filter: blur(16px);
  display: inline-flex;
  align-items: center;
  gap: 12px;
  max-width: 82vw;
}
.bh-fs-caption {
  font-size: calc(12 * var(--bh-u));
  font-weight: 500;
  color: rgba(240, 244, 250, 0.88);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* =========================================================
   Confirmation Modal (Single-Sheet)
   ========================================================= */
.bh-confirm-sheet {
  width: min(440px, 88vw);
  border-radius: 18px;
  background: rgba(14, 18, 28, 0.94);
  backdrop-filter: blur(28px);
  border: 1px solid var(--bh-hairline);
  padding: 22px;
  gap: 14px;
  animation: bhFadeUp 180ms var(--bh-ease-out);
}
.bh-confirm-sheet h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}
.bh-confirm-sheet p {
  margin: 0;
  font-size: calc(13.5 * var(--bh-u));
  line-height: 1.48;
  color: var(--bh-text-secondary);
}
.bh-confirm-foot {
  justify-content: flex-end;
  gap: 10px;
  padding-top: 6px;
}

/* =========================================================
   Non-Blocking Toasts
   ========================================================= */
.bh-toast-region {
  position: fixed;
  left: 50%;
  bottom: 64px;
  transform: translateX(-50%);
  z-index: 180;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}
.bh-toast {
  pointer-events: auto;
  padding: 9px 14px;
  border-radius: var(--bh-radius-pill);
  background: rgba(14, 18, 28, 0.94);
  backdrop-filter: blur(18px);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: var(--bh-text-primary);
  font-size: calc(12.5 * var(--bh-u));
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  white-space: nowrap;
  animation: bhFadeUp 200ms var(--bh-ease-out);
}
.bh-toast-action {
  border: none;
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  font-size: calc(12 * var(--bh-u));
  font-weight: 600;
  padding: 3px 10px;
  border-radius: var(--bh-radius-pill);
  cursor: pointer;
}
.bh-toast-action:hover,
.bh-toast-action.gpfocus {
  background: rgba(255, 255, 255, 0.3);
}

/* Pure Black OLED background mode */
.bh-bg-canvas[data-bg-mode="pure-black"] {
  background: #000000;
}
.bh-bg-canvas[data-bg-mode="pure-black"] .bh-lava-canvas,
.bh-bg-canvas[data-bg-mode="pure-black"] .bh-lava-vignette,
.bh-bg-canvas[data-bg-mode="pure-black"] .bh-bg-spotlight,
.bh-bg-canvas[data-bg-mode="pure-black"] .bh-bg-video,
.bh-bg-canvas[data-bg-mode="pure-black"] .bh-bg-scrim {
  opacity: 0;
  display: none;
}

/* 3-tab Customize popover: refined dropdowns, slim sliders, real pill switches */
.bh-pop-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: calc(3 * var(--bh-u));
  padding: calc(3 * var(--bh-u));
  border-radius: calc(11 * var(--bh-u));
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.bh-pop-tab {
  height: calc(28 * var(--bh-u));
  border-radius: calc(8 * var(--bh-u));
  border: none;
  background: transparent;
  color: rgba(226, 232, 244, 0.68);
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  white-space: nowrap;
  transition: background 140ms var(--bh-ease-out), color 140ms var(--bh-ease-out);
}
.bh-pop-tab:hover,
.bh-pop-tab.gpfocus {
  background: rgba(255, 255, 255, 0.13);
  color: #ffffff;
}
.bh-pop-tab.is-active {
  background: rgba(255, 255, 255, 0.94);
  color: #090d16;
}
.bh-pop-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(10 * var(--bh-u));
}
.bh-set-sheet {
  display: flex;
  flex-direction: column;
  gap: calc(4 * var(--bh-u));
}
.bh-set-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.07);
  margin: calc(6 * var(--bh-u)) calc(4 * var(--bh-u));
}
.bh-dd-wrap {
  display: flex;
  flex-direction: column;
  gap: calc(4 * var(--bh-u));
}
.bh-set-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * var(--bh-u));
  min-height: calc(38 * var(--bh-u));
  padding: calc(6 * var(--bh-u)) calc(9 * var(--bh-u));
  border-radius: calc(9 * var(--bh-u));
  border: none;
  background: transparent;
  color: #f4f6fa;
  cursor: pointer;
  text-align: left;
  transition: background 140ms var(--bh-ease-out);
}
.bh-set-row:hover,
.bh-set-row.gpfocus,
.bh-set-row.is-open {
  background: rgba(255, 255, 255, 0.14);
}
.bh-set-row.gpfocus {
  box-shadow: inset 0 0 0 1.5px rgba(246, 247, 250, 0.72);
}
.bh-set-label {
  font-size: calc(12 * var(--bh-u));
  font-weight: 500;
  color: rgba(244, 246, 250, 0.92);
  white-space: nowrap;
}
.bh-set-label.is-muted {
  font-size: calc(11.5 * var(--bh-u));
  color: rgba(214, 222, 236, 0.72);
}
.bh-set-val-wrap {
  display: inline-flex;
  align-items: center;
  gap: calc(6 * var(--bh-u));
  color: rgba(214, 222, 236, 0.76);
  min-width: 0;
}
.bh-set-val-icon,
.bh-dd-item-icon {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}
.bh-set-val {
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 500;
  color: rgba(235, 240, 248, 0.88);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: calc(170 * var(--bh-u));
}
.bh-dd-chev {
  display: inline-flex;
  align-items: center;
  opacity: 0.7;
  transform: rotate(90deg);
  transition: transform 160ms var(--bh-ease-out);
}
.bh-dd-chev.is-open {
  transform: rotate(-90deg);
  opacity: 1;
}
.bh-dd-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: calc(2 * var(--bh-u));
  padding: calc(4 * var(--bh-u));
  margin: 0 calc(2 * var(--bh-u)) calc(4 * var(--bh-u));
  border-radius: calc(10 * var(--bh-u));
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  max-height: calc(216 * var(--bh-u));
  overflow-y: auto;
  overscroll-behavior: contain;
}
.bh-dd-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(8 * var(--bh-u));
  padding: calc(7 * var(--bh-u)) calc(10 * var(--bh-u));
  border-radius: calc(7 * var(--bh-u));
  color: rgba(226, 232, 244, 0.82);
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 500;
  cursor: pointer;
  transition: background 120ms var(--bh-ease-out), color 120ms var(--bh-ease-out);
}
.bh-dd-item:hover,
.bh-dd-item.gpfocus {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
}
.bh-dd-item.gpfocus {
  box-shadow: inset 0 0 0 1.5px rgba(246, 247, 250, 0.78);
}
.bh-dd-item.is-active {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  font-weight: 600;
}
.bh-dd-item-left {
  display: inline-flex;
  align-items: center;
  gap: calc(7 * var(--bh-u));
  min-width: 0;
}
.bh-dd-item-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bh-dd-tag {
  font-size: calc(9.5 * var(--bh-u));
  font-weight: 600;
  color: rgba(214, 222, 236, 0.65);
  padding: calc(1 * var(--bh-u)) calc(5 * var(--bh-u));
  border-radius: var(--bh-radius-pill);
  background: rgba(255, 255, 255, 0.08);
  flex-shrink: 0;
}
.bh-vol-row {
  display: flex;
  flex-direction: column;
  gap: calc(7 * var(--bh-u));
  padding: calc(7 * var(--bh-u)) calc(9 * var(--bh-u)) calc(9 * var(--bh-u));
  border-radius: calc(9 * var(--bh-u));
  transition: background 140ms var(--bh-ease-out);
}
.bh-vol-row:hover,
.bh-vol-row.gpfocus {
  background: rgba(255, 255, 255, 0.14);
}
.bh-vol-row.gpfocus {
  box-shadow: inset 0 0 0 1.5px rgba(246, 247, 250, 0.78);
}
.bh-vol-pct {
  font-size: calc(11.5 * var(--bh-u));
  font-weight: 600;
  color: rgba(244, 246, 250, 0.9);
  font-variant-numeric: tabular-nums;
}
.bh-vol-bar {
  display: flex;
  align-items: center;
  gap: calc(10 * var(--bh-u));
}
.bh-vol-ghost-btn {
  width: calc(22 * var(--bh-u));
  height: calc(22 * var(--bh-u));
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.07);
  color: rgba(244, 246, 250, 0.84);
  font-size: calc(13 * var(--bh-u));
  font-weight: 500;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 120ms var(--bh-ease-out), color 120ms var(--bh-ease-out);
}
.bh-vol-ghost-btn:hover,
.bh-vol-ghost-btn.gpfocus {
  background: rgba(255, 255, 255, 0.24);
  color: #ffffff;
}
.bh-vol-track {
  position: relative;
  flex: 1;
  height: calc(4 * var(--bh-u));
  border-radius: var(--bh-radius-pill);
  background: rgba(255, 255, 255, 0.14);
}
.bh-vol-fill {
  height: 100%;
  border-radius: inherit;
  background: rgba(246, 247, 250, 0.92);
  transition: width 120ms var(--bh-ease-out);
}
.bh-vol-thumb {
  position: absolute;
  top: 50%;
  width: calc(11 * var(--bh-u));
  height: calc(11 * var(--bh-u));
  border-radius: 50%;
  background: #f6f7fa;
  transform: translate(-50%, -50%);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
  transition: left 120ms var(--bh-ease-out);
}
.bh-switch {
  position: relative;
  width: calc(32 * var(--bh-u));
  height: calc(18 * var(--bh-u));
  border-radius: var(--bh-radius-pill);
  background: rgba(255, 255, 255, 0.16);
  flex-shrink: 0;
  transition: background 150ms var(--bh-ease-out);
}
.bh-switch-thumb {
  position: absolute;
  top: calc(2 * var(--bh-u));
  left: calc(2 * var(--bh-u));
  width: calc(14 * var(--bh-u));
  height: calc(14 * var(--bh-u));
  border-radius: 50%;
  background: #f6f7fa;
  transition: transform 150ms var(--bh-ease-out);
}
.bh-switch.is-on {
  background: #e05a2b;
}
.bh-switch.is-on .bh-switch-thumb {
  transform: translateX(calc(14 * var(--bh-u)));
}
.bh-pop-hint.is-left {
  margin-left: 0;
  margin-right: auto;
}
.bh-pop-note {
  font-size: calc(10.5 * var(--bh-u));
  color: rgba(206, 214, 228, 0.52);
  padding: calc(4 * var(--bh-u)) calc(9 * var(--bh-u)) 0;
}

/* ProtonDB clickable two-tone console stamp inside Store Info */
.bh-sc-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(10 * var(--bh-u));
}
.bh-proton-stamp {
  --pdb-fg: #e9edf4;
  --pdb-bg: rgba(200, 210, 225, 0.20);
  --pdb-border: rgba(200, 210, 225, 0.42);
  --pdb-seam: rgba(200, 210, 225, 0.34);
  --pdb-icon: #cdd5e2;
  display: inline-flex;
  align-items: stretch;
  height: calc(23.5 * var(--bh-u));
  border-radius: calc(6 * var(--bh-u));
  overflow: hidden;
  border: 1px solid var(--pdb-border);
  background: rgba(12, 16, 26, 0.82);
  backdrop-filter: blur(12px);
  font-size: calc(11 * var(--bh-u));
  line-height: 1;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  padding: 0;
  transition: background 150ms var(--bh-ease-out), border-color 150ms var(--bh-ease-out), box-shadow 150ms var(--bh-ease-out), transform 140ms var(--bh-ease-out);
}
.bh-proton-stamp[data-tier="platinum"] {
  --pdb-fg: #e0f2fb;
  --pdb-bg: rgba(180, 224, 245, 0.22);
  --pdb-border: rgba(180, 224, 245, 0.44);
  --pdb-seam: rgba(180, 224, 245, 0.36);
  --pdb-icon: #bfe6fa;
}
.bh-proton-stamp[data-tier="gold"] {
  --pdb-fg: #fae6ab;
  --pdb-bg: rgba(232, 184, 72, 0.22);
  --pdb-border: rgba(232, 184, 72, 0.48);
  --pdb-seam: rgba(232, 184, 72, 0.38);
  --pdb-icon: #f5cb5c;
}
.bh-proton-stamp[data-tier="silver"] {
  --pdb-fg: #e9edf4;
  --pdb-bg: rgba(200, 210, 225, 0.20);
  --pdb-border: rgba(200, 210, 225, 0.42);
  --pdb-seam: rgba(200, 210, 225, 0.34);
  --pdb-icon: #cdd5e2;
}
.bh-proton-stamp[data-tier="bronze"] {
  --pdb-fg: #f4cfb0;
  --pdb-bg: rgba(205, 127, 74, 0.22);
  --pdb-border: rgba(205, 127, 74, 0.46);
  --pdb-seam: rgba(205, 127, 74, 0.36);
  --pdb-icon: #d99362;
}
.bh-proton-stamp[data-tier="native"] {
  --pdb-fg: #c2f4d8;
  --pdb-bg: rgba(74, 204, 134, 0.20);
  --pdb-border: rgba(74, 204, 134, 0.42);
  --pdb-seam: rgba(74, 204, 134, 0.34);
  --pdb-icon: #62d998;
}
.bh-proton-stamp[data-tier="borked"] {
  --pdb-fg: #fecaca;
  --pdb-bg: rgba(224, 106, 92, 0.24);
  --pdb-border: rgba(224, 106, 92, 0.48);
  --pdb-seam: rgba(224, 106, 92, 0.38);
  --pdb-icon: #f08a7e;
}
.bh-proton-stamp:hover,
.bh-proton-stamp.gpfocus,
.bh-proton-stamp:focus-visible {
  border-color: rgba(255, 255, 255, 0.38);
  box-shadow: 0 0 0 2px rgba(246, 247, 250, 0.86);
}
.bh-proton-stamp-left {
  display: inline-flex;
  align-items: center;
  padding: 0 calc(8 * var(--bh-u));
  background: rgba(10, 14, 22, 0.78);
  color: rgba(235, 240, 250, 0.84);
  font-weight: 500;
}
.bh-proton-stamp-right {
  display: inline-flex;
  align-items: center;
  gap: calc(5 * var(--bh-u));
  padding: 0 calc(8.5 * var(--bh-u)) 0 calc(7.5 * var(--bh-u));
  border-left: 1px solid var(--pdb-seam);
  background: var(--pdb-bg);
  color: var(--pdb-fg);
  font-weight: 700;
}
.bh-proton-stamp-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--pdb-icon);
  flex-shrink: 0;
}

/* Amber low-battery toast styling */
.bh-toast.is-amber {
  border-color: rgba(245, 158, 11, 0.42);
  background: rgba(14, 17, 24, 0.92);
}
.bh-toast-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #f5b947;
  flex-shrink: 0;
}
.bh-toast-body {
  display: flex;
  flex-direction: column;
  gap: calc(2 * var(--bh-u));
  min-width: 0;
}
.bh-toast-title {
  font-size: calc(13 * var(--bh-u));
  font-weight: 600;
  color: #f6f7fa;
}
.bh-toast-sub {
  font-size: calc(11.5 * var(--bh-u));
  color: rgba(214, 222, 236, 0.72);
}

/* =========================================================
   Steam Deck Handheld 16:10 Tuning (<= 1360px wide)
   TV / Docked (> 1360px) stays 100% unchanged above.
   ========================================================= */
.bh-root[data-viewport="handheld"] .bh-topbar {
  padding: 2.0% 4.2%;
}
.bh-root[data-viewport="handheld"] .bh-legend {
  padding: 0 4.2% 1.8%;
}
.bh-root[data-viewport="handheld"][data-section="home"] .bh-topbar,
.bh-root[data-viewport="handheld"][data-section="home"] .bh-legend {
  padding-left: 4.0%;
  padding-right: 5.4%;
}
.bh-root[data-viewport="handheld"][data-section="family"] .bh-topbar,
.bh-root[data-viewport="handheld"][data-section="family"] .bh-legend {
  padding-left: 5.4%;
  padding-right: 5.4%;
}
.bh-root[data-viewport="handheld"][data-section="library"] .bh-topbar,
.bh-root[data-viewport="handheld"][data-section="library"] .bh-legend {
  padding-left: 5.4%;
  padding-right: 4.0%;
}
.bh-root[data-viewport="handheld"] .bh-edge-slot {
  width: 3.3cqw;
  min-width: 34px;
}
.bh-root[data-viewport="handheld"] .bh-pane {
  padding: 6.2% 4.6% 6.8% 4.6%;
}
.bh-root[data-viewport="handheld"] .bh-pane[data-sec-id="home"] {
  padding: 5.8% 4.8% 7.0% 4.2%;
}
.bh-root[data-viewport="handheld"] .bh-pane[data-sec-id="library"] {
  padding: 6.4% 4.2% 6.8% 4.8%;
}
.bh-root[data-viewport="handheld"] .bh-download-pill {
  max-width: 34cqw;
}
.bh-root[data-viewport="handheld"] .bh-download-peek {
  width: max(100%, 248px);
}
.bh-root[data-viewport="handheld"] .bh-top-chip,
.bh-root[data-viewport="handheld"] .bh-legend-btn {
  font-size: calc(12 * var(--bh-u));
}
.bh-root[data-viewport="handheld"] .bh-legend-btn {
  padding: 5px 10px 5px 7px;
  gap: 6px;
}
.bh-root[data-viewport="handheld"] .bh-legend-left {
  font-size: calc(12 * var(--bh-u));
}
.bh-root[data-viewport="handheld"] .bh-home-row[data-wide-size="compact"] .bh-wide-tile {
  width: 17.5cqw;
}
.bh-root[data-viewport="handheld"] .bh-home-row[data-wide-size="balanced"] .bh-wide-tile,
.bh-root[data-viewport="handheld"] .bh-home-row .bh-wide-tile {
  width: 21.0cqw;
}
.bh-root[data-viewport="handheld"] .bh-home-row[data-wide-size="large"] .bh-wide-tile {
  width: 24.8cqw;
}
.bh-root[data-viewport="handheld"] .bh-home-row[data-wide-size="compact"] .bh-sq-tile {
  width: 10.6cqw;
}
.bh-root[data-viewport="handheld"] .bh-home-row[data-wide-size="balanced"] .bh-sq-tile,
.bh-root[data-viewport="handheld"] .bh-home-row .bh-sq-tile {
  width: 12.4cqw;
}
.bh-root[data-viewport="handheld"] .bh-home-row[data-wide-size="large"] .bh-sq-tile {
  width: 14.4cqw;
}
.bh-root[data-viewport="handheld"] .bh-home-row[data-wide-size="compact"] .bh-poster-tile {
  width: 8.8cqw;
}
.bh-root[data-viewport="handheld"] .bh-home-row[data-wide-size="balanced"] .bh-poster-tile,
.bh-root[data-viewport="handheld"] .bh-home-row .bh-poster-tile {
  width: 10.2cqw;
}
.bh-root[data-viewport="handheld"] .bh-home-row[data-wide-size="large"] .bh-poster-tile {
  width: 11.8cqw;
}
.bh-root[data-viewport="handheld"] .bh-lib-grid,
.bh-root[data-viewport="handheld"] .bh-lib-grid[data-size="balanced"] {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 1.85cqw 1.45cqw;
}
.bh-root[data-viewport="handheld"] .bh-lib-grid[data-size="cozy"] {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 2.1cqw 1.75cqw;
}
.bh-root[data-viewport="handheld"] .bh-lib-grid[data-size="compact"] {
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 1.6cqw 1.2cqw;
}
.bh-root[data-viewport="handheld"] .bh-lib-grid[data-aspect="tall"][data-size="cozy"] {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.95cqw 1.55cqw;
}
.bh-root[data-viewport="handheld"] .bh-lib-grid[data-aspect="tall"][data-size="balanced"] {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 1.75cqw 1.35cqw;
}
.bh-root[data-viewport="handheld"] .bh-lib-grid[data-aspect="tall"][data-size="compact"] {
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 1.55cqw 1.15cqw;
}
.bh-root[data-viewport="handheld"] .bh-new-hero-art {
  max-height: 28cqw;
}
.bh-root[data-viewport="handheld"] .bh-sel-card {
  flex: 0 0 31.5cqw;
}
.bh-root[data-viewport="handheld"] .bh-popover {
  top: 56px;
  right: 28px;
  max-height: calc(100vh - 80px);
}
.bh-root[data-viewport="handheld"] .bh-popover.is-filter {
  top: 96px;
  right: 40px;
  width: calc(392 * var(--bh-u));
}
.bh-root[data-viewport="handheld"] .bh-store-sheet {
  width: min(94cqw, calc(1140 * var(--bh-u)));
  height: min(90vh, calc(700 * var(--bh-u)));
}

/* Proportional icon scaling above 1280px TV baseline */
.bh-top-icon-btn svg,
.bh-circle-icon-btn svg {
  width: calc(15 * var(--bh-u));
  height: calc(15 * var(--bh-u));
}
.bh-status-pill svg:first-child {
  width: calc(16 * var(--bh-u));
  height: calc(16 * var(--bh-u));
}
.bh-status-pill .bh-bolt-icon {
  width: calc(11 * var(--bh-u));
  height: calc(11 * var(--bh-u));
}
.bh-tile-finish-corner svg {
  width: calc(10 * var(--bh-u));
  height: calc(10 * var(--bh-u));
}
.bh-sq-install-tag svg {
  width: calc(11 * var(--bh-u));
  height: calc(11 * var(--bh-u));
}

@media (prefers-reduced-motion: reduce) {
  .bh-track,
  .bh-pane,
  .bh-sq-tile,
  .bh-poster-tile {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`;

