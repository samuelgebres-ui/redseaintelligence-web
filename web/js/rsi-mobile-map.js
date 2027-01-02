'use strict';
/* Red Sea Intelligence — Mobile & De-Congestion UX Engine for /map/
 * Harbor Ink Brand Kit (Dark #0B0F14/#111827/#2DD4BF/#AE3929 & Light #FBF9F6/#1C1917/#0F675F/#AE3929)
 *
 * Delivers:
 *  1. TikTok in-app WebView & iOS Safari 100dvh + env(safe-area-inset-bottom) viewport safety
 *  2. Zero-cutoff 5-slot single-row 46px mobile top map bar (<=860px): Deck | Dimension | Theater | Tools ▾ | View
 *  3. Dedicated Harbor Ink Intelligence Tools ▾ popover (AI Assistant hero + Alerts/Intel/Measure/Events/Share)
 *     and separate Map View popover delegating cleanly to original listeners
 *  4. Native iOS/Android-style Command Deck Bottom Sheet (Half 62dvh <-> Expanded 84dvh <-> Closed),
 *     starting CLOSED on mobile initial load with floating bottom pill ("▲ Command Deck · Layers & Intel")
 *  5. Compact single-row 40px mobile bottom time bar (LIVE · 24H · 7D · 30D · 90D · ALL)
 *  6. Globe de-congestion (mobile & desktop): compact Key chip for #factions, smart initial Red Sea framing
 *     ([41.5, 18.5], z2.9) on mobile, 1-tap Clean View / Full Telemetry declutter toggle, and calm desktop workbar.
 */
(() => {
  if (window.__rsiMobileMapInit) return;
  const isMapDeck = () =>
    Boolean(document.body?.classList.contains('deck') && !document.body.classList.contains('embed')) ||
    /^\/map(?:\/|$)/.test(location.pathname);
  if (!isMapDeck()) return;
  window.__rsiMobileMapInit = true;

  const MOBILE_BP = 860;
  const mqMobile = window.matchMedia(`(max-width: ${MOBILE_BP}px)`);
  const isMobile = () => mqMobile.matches;
  const $ = id => document.getElementById(id);

  // Capture TRUE initial landing URL before command-deck.js replaces location.hash with default at=...
  const initialNavUrl = (() => {
    try {
      const nav = performance.getEntriesByType?.('navigation')?.[0]?.name;
      return new URL(nav || location.href);
    } catch {
      return new URL(location.href);
    }
  })();

  const hasInitialDeepLink = (() => {
    try {
      const sp = initialNavUrl.searchParams;
      const hp = new URLSearchParams((initialNavUrl.hash || '').replace(/^#/, ''));
      const keys = ['at', 'lon', 'lat', 'r', 'id', 'actor', 'verify_r', 'focus'];
      return keys.some(k => Boolean(sp.get(k) || hp.get(k)));
    } catch {
      return false;
    }
  })();

  const hasInitialInspectorTarget = (() => {
    try {
      const sp = initialNavUrl.searchParams;
      const hp = new URLSearchParams((initialNavUrl.hash || '').replace(/^#/, ''));
      return Boolean(sp.get('actor') || sp.get('id') || hp.get('actor') || hp.get('id'));
    } catch {
      return false;
    }
  })();

  // Dense overlapping telemetry / minor-pin layers suppressed in Clean View while keeping
  // sovereign borders, control polygons, corridors, chokepoints, 9 primary ports & major verified events sharp.
  const CLUTTER_LAYER_IDS = [
    'flights', 'ships', 'trails',
    'lyr-rsi-flights-cls', 'lyr-rsi-ships-cls',
    'units', 'uncertainty', 'lyr-orbat-bases', 'lyr-rsi-bases-175',
    'lyr-firms', 'lyr-precision-rings',
    'lyr-gnss-fill', 'lyr-gnss-line',
    'lyr-dark-zones-fill', 'lyr-dark-zones-line', 'lyr-dark-zones-label',
    'ucdp-backbone', 'ged-history', 'live-signals', 'signal-claims',
    'lyr-rsi-kinetic-90d', 'lyr-events-ghost', 'strike-claim',
    'lead-pins', 'lead-rings', 'wire-events',
    'pocket-fill', 'pocket-edge', 'pocket-contested',
    'lyr-rsi-pockets-45-fill', 'lyr-rsi-pockets-45-line',
    'lyr-adsb-arcs', 'airlift-claim-track',
    'actor-units', 'actor-lyr-events-verified', 'actor-lyr-events-ghost',
    'actor-live-signals', 'actor-strike-verified', 'actor-strike-claim',
    'actor-labels', 'force-directory',
    'lyr-rsi-roads-afro', 'lyr-connectors', 'lyr-arteries',
    'lyr-rsi-admin1-labels', 'lyr-admin1-labels',
    'lyr-rsi-ports-airports', 'lyr-econ-nodes', 'lyr-econ-nodes-label',
    'lyr-cable-landings', 'lyr-cities', 'lyr-rsi-resources',
    'lyr-rsi-disputed', 'lyr-rsi-capitals', 'lyr-rsi-soc-hubs',
    'lyr-refugee-camps', 'lyr-refugee-camps-label',
    'flashpoints', 'lyr-political-gov',
    'flow-arrow-verified', 'flow-arrow-ghost',
    'flow-glow-verified', 'flow-glow-ghost', 'lyr-refugee-flows-ghost',
    'economic-corridors-direction', 'military-corridors-direction', 'sociological-corridors-direction',
  ];

  const MODE_FULL_LABELS = {
    military: 'Military',
    economic: 'Economic & Trade',
    political: 'Political',
    sociological: 'Sociological',
  };

  const state = {
    cleanView: false,
    savedVis: new Map(),
    sheetSnap: 'half', // 'half' | 'expanded'
    sheetClosing: false,
    controlsOpen: false,
    toolsOpen: false,
    initialMobileClosed: false,
    framedMobileOnce: false,
    userInteracted: false,
    boundMap: null,
    desktopTheaterLabels: new Map(),
    wrappedGroundline: false,
    lastLayoutSync: 0,
  };

  // Ensure viewport-fit=cover so env(safe-area-inset-bottom) works on iOS Safari & TikTok WebView
  function ensureViewportFitCover() {
    try {
      const meta = document.querySelector('meta[name="viewport"]');
      if (!meta) return;
      const content = meta.getAttribute('content') || '';
      if (!/viewport-fit\s*=\s*cover/i.test(content)) {
        meta.setAttribute('content', (content ? content + ',' : '') + 'viewport-fit=cover');
      }
    } catch {}
  }

  // Inject Harbor Ink scoped CSS (Dark & Light modes, mobile <=860px & desktop >860px)
  function injectStyles() {
    if ($('rsi-mobile-map-css')) return;
    const style = document.createElement('style');
    style.id = 'rsi-mobile-map-css';
    style.textContent = `
/* === RSI Harbor Ink Mobile & De-Congestion Map Layer === */
:root, :root[data-theme="dark"] {
  --rmm-bg: #0B0F14;
  --rmm-surface: rgba(17, 24, 39, 0.94);
  --rmm-surface-solid: #111827;
  --rmm-glass: rgba(11, 15, 20, 0.88);
  --rmm-elevated: #172030;
  --rmm-ink: #F1F5F9;
  --rmm-mute: #94A3B8;
  --rmm-border: #233041;
  --rmm-border-strong: rgba(45, 212, 191, 0.36);
  --rmm-teal: #2DD4BF;
  --rmm-teal-ink: #0B0F14;
  --rmm-teal-soft: rgba(45, 212, 191, 0.14);
  --rmm-oxide: #AE3929;
  --rmm-oxide-soft: rgba(174, 57, 41, 0.24);
  --rmm-shadow: 0 12px 32px rgba(0, 0, 0, 0.52);
  --rmm-scrim: rgba(6, 10, 15, 0.34);
  --rmm-chevron: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394A3B8' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  --rsi-hdr-h: 62px;
  --rsi-bar-h: 46px;
  --rsi-top-chrome: 108px;
}

:root[data-theme="light"] {
  --rmm-bg: #FBF9F6;
  --rmm-surface: rgba(251, 249, 246, 0.96);
  --rmm-surface-solid: #FBF9F6;
  --rmm-glass: rgba(255, 255, 255, 0.92);
  --rmm-elevated: #F2EDE6;
  --rmm-ink: #1C1917;
  --rmm-mute: #5D5651;
  --rmm-border: #CFC7BD;
  --rmm-border-strong: rgba(15, 103, 95, 0.42);
  --rmm-teal: #0F675F;
  --rmm-teal-ink: #FBF9F6;
  --rmm-teal-soft: rgba(15, 103, 95, 0.12);
  --rmm-oxide: #AE3929;
  --rmm-oxide-soft: rgba(174, 57, 41, 0.14);
  --rmm-shadow: 0 10px 28px rgba(28, 25, 23, 0.16);
  --rmm-scrim: rgba(28, 25, 23, 0.22);
  --rmm-chevron: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%235D5651' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
}

/* Safe 100dvh viewport across TikTok WebView & iOS Safari */
html, body.deck:not(.embed) {
  height: 100vh;
  height: 100dvh;
  height: var(--rsi-vh, var(--rsi-dvh, 100vh));
  max-height: 100vh;
  max-height: 100dvh;
  max-height: var(--rsi-vh, var(--rsi-dvh, 100vh));
  overflow: hidden;
}
body.deck:not(.embed) main {
  height: 100vh;
  height: 100dvh;
  height: var(--rsi-vh, var(--rsi-dvh, 100vh));
}
body.deck:not(.embed) .rsi-drawer:not(.rsi-drawer-enhanced).open {
  position: fixed;
  top: var(--rsi-hdr-h, 60px);
  left: 0;
  right: 0;
  z-index: 44;
  box-shadow: var(--rmm-shadow);
  max-height: calc(100vh - var(--rsi-hdr-h, 60px));
  max-height: calc(100dvh - var(--rsi-hdr-h, 60px));
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

/* Theme parity for Harbor Ink Dark & Light modes across all map chrome */
body.deck:not(.embed) #workbar,
body.deck:not(.embed) #dates,
body.deck:not(.embed) #drawer,
body.deck:not(.embed) aside#inspector,
body.deck:not(.embed) .maplibregl-popup,
body.deck:not(.embed) #factions {
  background: var(--rmm-glass);
  border-color: var(--rmm-border);
  color: var(--rmm-ink);
  -webkit-backdrop-filter: blur(14px);
  backdrop-filter: blur(14px);
}
body.deck:not(.embed) .maplibregl-popup {
  border-color: var(--rmm-teal);
  box-shadow: var(--rmm-shadow);
  border-radius: 10px;
}
body.deck:not(.embed) .maplibregl-popup-close-button {
  min-width: 32px;
  min-height: 32px;
  color: var(--rmm-mute);
  background: transparent;
  border: 0;
  font-size: 18px;
}
body.deck:not(.embed) #workbar {
  z-index: 35;
}
body.deck:not(.embed) #dates {
  z-index: 28;
}
body.deck:not(.embed) #toast {
  z-index: 60;
}
@media (max-width: 860px) {
  body.deck:not(.embed) #toast {
    bottom: calc(64px + env(safe-area-inset-bottom, 0px));
  }
  body.deck:not(.embed).rsi-drawer-active main {
    z-index: 36 !important;
  }
  body.deck:not(.embed) #pane input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),
  body.deck:not(.embed) #pane select,
  body.deck:not(.embed) #pane textarea,
  body.deck:not(.embed) #drawer input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),
  body.deck:not(.embed) #drawer select,
  body.deck:not(.embed) #drawer textarea {
    font-size: 16px !important;
  }
}
body.deck:not(.embed) #factions small {
  color: var(--rmm-mute);
}
body.deck:not(.embed) .zooms button {
  background: var(--rmm-glass);
  color: var(--rmm-ink);
  border-color: var(--rmm-border);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}
body.deck:not(.embed) .zooms button:hover {
  border-color: var(--rmm-teal);
  color: var(--rmm-teal);
}

/* Mobile-only elements hidden on desktop */
#rsi-m-deck-btn,
#rsi-m-tools-btn,
#rsi-m-controls-btn,
#rsi-m-deck-pill,
#rsi-sheet-handle,
#rsi-sheet-expand-btn,
#rsi-sheet-scrim {
  display: none;
}

/* === DESKTOP (> 860px): Zero-overflow institutional map bar (0px overflow at 1440px) === */
@media (min-width: 861px) {
  #rsi-m-tools-pop,
  #rsi-m-controls-pop {
    display: none !important;
  }
  body.deck:not(.embed) #workbar {
    height: 44px;
    padding: 4px 8px;
    gap: 3px;
    align-items: center;
    border-top: 0;
    border-left: 0;
    border-right: 0;
    border-bottom: 1px solid var(--rmm-border);
    scrollbar-width: none;
    overflow-x: auto;
    overflow-y: hidden;
  }
  body.deck:not(.embed) #workbar::-webkit-scrollbar {
    display: none;
  }
  body.deck:not(.embed) #workbar #open {
    font: 600 10.5px/1 var(--fu, sans-serif);
    text-transform: none;
    letter-spacing: 0.01em;
    height: 28px;
    min-height: 28px;
    min-width: 0;
    padding: 0 7px;
    border-radius: 6px;
    border: 1px solid var(--rmm-border-strong);
    background: var(--rmm-teal-soft);
    color: var(--rmm-teal);
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  body.deck:not(.embed) #workbar #open::before {
    content: none;
  }
  body.deck:not(.embed) #workbar .dims {
    display: inline-flex;
    align-items: center;
    gap: 1px;
    padding: 2px;
    border-radius: 7px;
    background: var(--rmm-elevated);
    border: 1px solid var(--rmm-border);
    position: static;
  }
  body.deck:not(.embed) #workbar .dims button {
    min-height: 26px;
    height: 26px;
    min-width: 0;
    padding: 0 5px;
    font: 600 10.5px/1 var(--fu, sans-serif);
    text-transform: none;
    border-radius: 5px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--rmm-mute);
    gap: 3px;
    white-space: nowrap;
  }
  body.deck:not(.embed) #workbar .dims button svg {
    width: 11px;
    height: 11px;
    flex: none;
  }
  body.deck:not(.embed) #workbar .dims button:hover {
    color: var(--rmm-ink);
    background: var(--rmm-glass);
  }
  body.deck:not(.embed) #workbar .dims button[aria-pressed="true"] {
    background: var(--rmm-teal);
    color: var(--rmm-teal-ink);
    border-color: var(--rmm-teal);
    font-weight: 700;
  }
  body.deck:not(.embed) #workbar > div:not(.dims) {
    display: inline-flex;
    align-items: center;
    gap: 0;
    padding-left: 4px;
    margin-left: 0;
    border-left: 1px solid var(--rmm-border);
  }
  body.deck:not(.embed) #workbar > div:not(.dims) button {
    height: 28px;
    min-height: 28px;
    min-width: 0;
    padding: 0 5px;
    font-size: 10px;
    letter-spacing: 0.01em;
    border-radius: 0;
    border: 1px solid var(--rmm-border);
    margin-left: -1px;
    background: var(--rmm-elevated);
    color: var(--rmm-ink);
    white-space: nowrap;
  }
  body.deck:not(.embed) #workbar > div:not(.dims) button:first-child {
    margin-left: 0;
    border-radius: 6px 0 0 6px;
  }
  body.deck:not(.embed) #workbar > div:not(.dims) button:last-child {
    border-radius: 0 6px 6px 0;
  }
  body.deck:not(.embed) #workbar > div:not(.dims) button:only-child {
    border-radius: 6px;
  }
  body.deck:not(.embed) #workbar > div:not(.dims) button:hover {
    border-color: var(--rmm-teal);
    z-index: 2;
  }
  body.deck:not(.embed) #workbar > div:not(.dims) button[aria-pressed="true"] {
    background: var(--rmm-teal);
    color: var(--rmm-teal-ink);
    border-color: var(--rmm-teal);
    font-weight: 700;
    z-index: 3;
  }
  /* Prominent Harbor Ink teal/cyan accent on desktop AI Assistant */
  body.deck:not(.embed) #workbar #assistant {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 0 7px;
    background: var(--rmm-teal-soft);
    border-color: var(--rmm-border-strong);
    color: var(--rmm-teal);
    font: 700 10px/1 var(--fu, sans-serif);
    text-transform: none;
    letter-spacing: 0.01em;
    position: relative;
    z-index: 1;
  }
  body.deck:not(.embed) #workbar #assistant .rmm-ai-spark {
    color: var(--rmm-teal);
    font-size: 11px;
    line-height: 1;
  }
  body.deck:not(.embed) #workbar #assistant:hover {
    border-color: var(--rmm-teal);
    background: rgba(45, 212, 191, 0.22);
    z-index: 2;
  }
  :root[data-theme="light"] body.deck:not(.embed) #workbar #assistant:hover {
    background: rgba(15, 103, 95, 0.18);
  }
  body.deck:not(.embed) #workbar #assistant[aria-pressed="true"] {
    background: var(--rmm-teal);
    color: var(--rmm-teal-ink);
    border-color: var(--rmm-teal);
    z-index: 3;
  }
  body.deck:not(.embed) #workbar #assistant[aria-pressed="true"] .rmm-ai-spark {
    color: var(--rmm-teal-ink);
  }
  body.deck:not(.embed) #workbar #rsi-clean-view-btn {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    height: 28px;
    min-height: 28px;
    min-width: 0;
    padding: 0 6px;
    margin-left: 1px;
    border-radius: 6px;
    border: 1px solid var(--rmm-border);
    background: var(--rmm-elevated);
    color: var(--rmm-ink);
    font: 600 10px/1 var(--fm, monospace);
    text-transform: uppercase;
    letter-spacing: 0.02em;
    white-space: nowrap;
    transition: background 0.16s, border-color 0.16s, color 0.16s;
  }
  body.deck:not(.embed) #workbar #rsi-clean-view-btn:hover {
    border-color: var(--rmm-teal);
    color: var(--rmm-teal);
  }
  body.deck:not(.embed) #workbar #rsi-clean-view-btn[aria-pressed="true"] {
    background: var(--rmm-teal);
    color: var(--rmm-teal-ink);
    border-color: var(--rmm-teal);
  }
  body.deck:not(.embed) #workbar #theater {
    height: 28px;
    min-height: 28px;
    width: 118px;
    max-width: 122px;
    min-width: 0;
    padding: 0 18px 0 6px;
    font: 500 10.5px/1 var(--fu, sans-serif);
    border-radius: 6px;
    border: 1px solid var(--rmm-border);
    background: var(--rmm-elevated) var(--rmm-chevron) no-repeat right 5px center;
    color: var(--rmm-ink);
    -webkit-appearance: none;
    appearance: none;
    margin-left: auto;
    text-overflow: ellipsis;
  }
  body.deck:not(.embed) #workbar #share {
    height: 28px;
    min-height: 28px;
    min-width: 0;
    padding: 0 7px;
    border-radius: 6px;
    border: 1px solid var(--rmm-border);
    background: var(--rmm-elevated);
    color: var(--rmm-ink);
    font: 600 10px/1 var(--fm, monospace);
    text-transform: uppercase;
  }
  body.deck:not(.embed) #workbar #share:hover {
    border-color: var(--rmm-teal);
    color: var(--rmm-teal);
  }
  /* Clean desktop positioning below measured top chrome (incl. 861-1023px band) */
  body.deck:not(.embed) aside#inspector {
    position: absolute;
    top: calc(var(--rsi-top-chrome, 110px) + 8px);
    bottom: 84px;
    left: 10px;
    right: auto;
    width: 372px;
    height: auto;
    max-height: none;
    border-radius: 10px;
    border: 1px solid var(--rmm-border);
    box-shadow: var(--rmm-shadow);
  }
  body.deck:not(.embed) #factions {
    top: calc(var(--rsi-top-chrome, 110px) + 8px);
    left: 12px;
  }
  body.deck:not(.embed) #drawer {
    top: calc(var(--rsi-top-chrome, 110px) + 8px);
    max-height: calc(100vh - var(--rsi-top-chrome, 110px) - 102px);
    max-height: calc(100dvh - var(--rsi-top-chrome, 110px) - 102px);
  }
  body.deck:not(.embed) .zooms {
    top: calc(var(--rsi-top-chrome, 110px) + 12px);
    right: 14px;
  }
  body.deck:not(.embed) #latest {
    top: calc(var(--rsi-top-chrome, 110px) + 166px);
    right: 14px;
  }
  body.deck:not(.embed) #workspace {
    top: var(--rsi-top-chrome, 110px);
    bottom: 78px;
  }
  /* Sleek Harbor Ink Desktop Bottom Time Bar (#dates) */
  body.deck:not(.embed) #dates {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 8px;
    padding: 5px 10px;
    margin: auto 10px 30px;
    border-radius: 10px;
    border: 1px solid var(--rmm-border);
    box-shadow: var(--rmm-shadow);
    min-height: 40px;
    overflow: hidden;
  }
  body.deck:not(.embed) #dates #modes,
  body.deck:not(.embed) #dates #timePills {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: 7px;
    background: var(--rmm-elevated);
    border: 1px solid var(--rmm-border);
    flex: 0 0 auto;
  }
  body.deck:not(.embed) #dates #modes[hidden] {
    display: none;
  }
  body.deck:not(.embed) #dates #windows {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    margin: 0;
    flex-wrap: nowrap;
  }
  body.deck:not(.embed) #dates #modes button,
  body.deck:not(.embed) #dates #latestDay,
  body.deck:not(.embed) #dates #windows button {
    height: 26px;
    min-height: 26px;
    min-width: 0;
    padding: 0 8px;
    border-radius: 5px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--rmm-mute);
    font: 600 10.5px/1 var(--fm, monospace);
    letter-spacing: 0.03em;
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  body.deck:not(.embed) #dates #latestDay::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--rmm-teal);
    flex: none;
  }
  body.deck:not(.embed) #dates #modes button:hover,
  body.deck:not(.embed) #dates #latestDay:hover,
  body.deck:not(.embed) #dates #windows button:hover {
    color: var(--rmm-ink);
    background: var(--rmm-glass);
  }
  body.deck:not(.embed) #dates #modes button[aria-pressed="true"],
  body.deck:not(.embed) #dates #latestDay[aria-pressed="true"],
  body.deck:not(.embed) #dates #windows button[aria-pressed="true"] {
    background: var(--rmm-teal);
    color: var(--rmm-teal-ink);
    border-color: var(--rmm-teal);
    font-weight: 700;
  }
  body.deck:not(.embed) #dates #latestDay[aria-pressed="true"]::before {
    background: var(--rmm-teal-ink);
  }
  body.deck:not(.embed) #dates #timeScrubWrap {
    flex: 1 1 180px;
    min-width: 140px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  body.deck:not(.embed) #dates #timeRangeStamp {
    flex: 0 0 auto;
    padding: 4px 9px;
    border-radius: 6px;
    background: var(--rmm-elevated);
    border: 1px solid var(--rmm-border);
    color: var(--rmm-ink);
    font: 600 10.5px/1.1 var(--fm, monospace);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  body.deck:not(.embed) #dates #snapshot {
    flex: 1 1 80px;
    min-width: 60px;
    height: 22px;
    accent-color: var(--rmm-teal);
    cursor: pointer;
  }
  body.deck:not(.embed) #dates #dateInputs {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: 0 0 auto;
  }
  body.deck:not(.embed) #dates #dateInputs label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font: 600 9.5px/1 var(--fm, monospace);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--rmm-mute);
    white-space: nowrap;
  }
  body.deck:not(.embed) #dates #dateInputs input[type="date"] {
    width: 112px;
    height: 28px;
    min-height: 28px;
    padding: 0 6px;
    border-radius: 6px;
    border: 1px solid var(--rmm-border);
    background: var(--rmm-elevated);
    color: var(--rmm-ink);
    font: 500 11px/1 var(--fm, monospace);
    font-variant-numeric: tabular-nums;
  }
  body.deck:not(.embed) #dates #gedInfo {
    flex: 0 0 auto;
    height: 28px;
    min-height: 28px;
    min-width: 0;
    padding: 0 9px;
    border-radius: 6px;
    border: 1px solid var(--rmm-border);
    background: var(--rmm-elevated);
    color: var(--rmm-mute);
    font: 600 10.5px/1 var(--fm, monospace);
    white-space: nowrap;
  }
  body.deck:not(.embed) #dates #gedInfo:hover {
    border-color: var(--rmm-teal);
    color: var(--rmm-teal);
  }
}

@media (min-width: 861px) and (max-width: 1220px) {
  body.deck:not(.embed) #dates #dateInputs {
    display: none;
  }
}

@media (min-width: 861px) and (max-width: 1460px) {
  body.deck:not(.embed) #workbar .dims button svg {
    display: none;
  }
}

@media (min-width: 861px) and (max-width: 1180px) {
  body.deck:not(.embed) #workbar .dims {
    display: none;
  }
  body.deck:not(.embed) #workbar #mode {
    display: block;
    height: 28px;
    min-height: 28px;
    width: 106px;
    min-width: 0;
    padding: 0 18px 0 7px;
    border-radius: 6px;
    border: 1px solid var(--rmm-border);
    background: var(--rmm-elevated) var(--rmm-chevron) no-repeat right 5px center;
    color: var(--rmm-ink);
    font: 600 10.5px/1 var(--fu, sans-serif);
    text-transform: none;
    -webkit-appearance: none;
    appearance: none;
  }
  body.deck:not(.embed) aside#inspector {
    width: 336px;
  }
}

@media (min-width: 1640px) {
  body.deck:not(.embed) #workbar {
    padding: 5px 14px;
    gap: 7px;
  }
  body.deck:not(.embed) #workbar .dims button {
    padding: 0 9px;
    font-size: 11.5px;
  }
  body.deck:not(.embed) #workbar > div:not(.dims) {
    padding-left: 7px;
  }
  body.deck:not(.embed) #workbar > div:not(.dims) button {
    padding: 0 8px;
    font-size: 10.5px;
  }
  body.deck:not(.embed) #workbar #theater {
    width: 148px;
    max-width: 152px;
  }
}

/* === MOBILE (<= 860px): Apple Maps / Flightradar24 / Bloomberg Grade === */
@media (max-width: 860px) {
  /* 2. Zero-cutoff 5-slot single-row 46px mobile top map bar: Deck | Dimension | Theater | Tools ▾ | View */
  body.deck:not(.embed) #workbar {
    display: grid !important;
    grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr) auto auto !important;
    align-items: center !important;
    gap: 4px !important;
    height: 46px !important;
    min-height: 46px !important;
    padding: 3px 5px !important;
    overflow: hidden !important;
    border-top: 0 !important;
    border-left: 0 !important;
    border-right: 0 !important;
    border-bottom: 1px solid var(--rmm-border) !important;
    background: var(--rmm-glass) !important;
    position: relative !important;
    z-index: 35 !important;
  }
  body.deck:not(.embed) #workbar > *:not(#rsi-m-deck-btn):not(#mode):not(#theater):not(#rsi-m-tools-btn):not(#rsi-m-controls-btn) {
    display: none !important;
  }

  body.deck:not(.embed) #rsi-m-deck-btn {
    display: inline-flex !important;
    order: 1;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 38px;
    min-height: 38px;
    min-width: 0;
    padding: 0 7px;
    border-radius: 8px;
    border: 1px solid var(--rmm-border);
    background: var(--rmm-elevated);
    color: var(--rmm-ink);
    font: 700 11.5px/1 var(--fu, sans-serif);
    text-transform: none;
    letter-spacing: 0.01em;
    white-space: nowrap;
    -webkit-tap-highlight-color: transparent;
  }
  body.deck:not(.embed) #rsi-m-deck-btn svg {
    width: 13px;
    height: 13px;
    color: var(--rmm-teal);
    flex: none;
  }
  body.deck:not(.embed) #rsi-m-deck-btn[aria-pressed="true"] {
    background: var(--rmm-teal);
    color: var(--rmm-teal-ink);
    border-color: var(--rmm-teal);
  }
  body.deck:not(.embed) #rsi-m-deck-btn[aria-pressed="true"] svg {
    color: var(--rmm-teal-ink);
  }

  body.deck:not(.embed) #workbar #mode {
    display: block !important;
    order: 2;
    width: 100% !important;
    min-width: 0 !important;
    height: 38px !important;
    min-height: 38px !important;
    padding: 0 17px 0 6px !important;
    border-radius: 8px !important;
    border: 1px solid var(--rmm-border) !important;
    background: var(--rmm-elevated) var(--rmm-chevron) no-repeat right 4px center !important;
    color: var(--rmm-ink) !important;
    font: 600 11.5px/1 var(--fu, sans-serif) !important;
    text-transform: none !important;
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
    -webkit-appearance: none;
    appearance: none;
  }

  body.deck:not(.embed) #workbar #theater {
    display: block !important;
    order: 3;
    width: 100% !important;
    min-width: 0 !important;
    height: 38px !important;
    min-height: 38px !important;
    padding: 0 17px 0 6px !important;
    border-radius: 8px !important;
    border: 1px solid var(--rmm-border) !important;
    background: var(--rmm-elevated) var(--rmm-chevron) no-repeat right 4px center !important;
    color: var(--rmm-ink) !important;
    font: 600 11.5px/1 var(--fu, sans-serif) !important;
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
    -webkit-appearance: none;
    appearance: none;
  }

  body.deck:not(.embed) #rsi-m-tools-btn {
    display: inline-flex !important;
    order: 4;
    position: relative;
    align-items: center;
    justify-content: center;
    gap: 3px;
    height: 38px;
    min-height: 38px;
    min-width: 0;
    padding: 0 7px;
    border-radius: 8px;
    border: 1px solid var(--rmm-border-strong);
    background: var(--rmm-teal-soft);
    color: var(--rmm-teal);
    font: 700 11.5px/1 var(--fu, sans-serif);
    text-transform: none;
    white-space: nowrap;
    -webkit-tap-highlight-color: transparent;
  }
  body.deck:not(.embed) #rsi-m-tools-btn svg {
    width: 12px;
    height: 12px;
    color: var(--rmm-teal);
    flex: none;
  }
  body.deck:not(.embed) #rsi-m-tools-btn .rmm-caret {
    font-size: 9px;
    opacity: 0.85;
    margin-left: 1px;
  }
  body.deck:not(.embed) #rsi-m-tools-btn[aria-expanded="true"] {
    background: var(--rmm-teal);
    color: var(--rmm-teal-ink);
    border-color: var(--rmm-teal);
  }
  body.deck:not(.embed) #rsi-m-tools-btn[aria-expanded="true"] svg {
    color: var(--rmm-teal-ink);
  }
  body.deck:not(.embed) #rsi-m-tools-btn[data-active-tool="true"]::after {
    content: "";
    position: absolute;
    top: 4px;
    right: 4px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--rmm-teal);
    box-shadow: 0 0 0 2px var(--rmm-bg);
  }
  body.deck:not(.embed) #rsi-m-tools-btn[aria-expanded="true"]::after {
    display: none;
  }

  body.deck:not(.embed) #rsi-m-controls-btn {
    display: inline-flex !important;
    order: 5;
    position: relative;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 38px;
    min-height: 38px;
    min-width: 0;
    padding: 0 7px;
    border-radius: 8px;
    border: 1px solid var(--rmm-border);
    background: var(--rmm-elevated);
    color: var(--rmm-ink);
    font: 600 11.5px/1 var(--fu, sans-serif);
    text-transform: none;
    white-space: nowrap;
    -webkit-tap-highlight-color: transparent;
  }
  body.deck:not(.embed) #rsi-m-controls-btn svg {
    width: 13px;
    height: 13px;
    color: var(--rmm-mute);
    flex: none;
  }
  body.deck:not(.embed) #rsi-m-controls-btn[aria-expanded="true"] {
    background: var(--rmm-teal);
    color: var(--rmm-teal-ink);
    border-color: var(--rmm-teal);
  }
  body.deck:not(.embed) #rsi-m-controls-btn[aria-expanded="true"] svg {
    color: var(--rmm-teal-ink);
  }
  body.deck:not(.embed) #rsi-m-controls-btn[data-clean="true"]::after {
    content: "";
    position: absolute;
    top: 4px;
    right: 4px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--rmm-teal);
    box-shadow: 0 0 0 2px var(--rmm-elevated);
  }
  body.deck:not(.embed) #rsi-m-controls-btn[aria-expanded="true"]::after {
    display: none;
  }

  /* 3. Native iOS/Android-style Command Deck Bottom Sheet (flush bottom: 0, iOS WebKit stacking-safe!) */
  body.deck:not(.embed).rsi-sheet-open main {
    z-index: 34 !important;
  }
  body.deck:not(.embed) #rsi-sheet-scrim {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 30;
    background: var(--rmm-scrim);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.24s ease;
  }
  body.deck:not(.embed) #rsi-sheet-scrim.active {
    opacity: 1;
    pointer-events: auto;
  }

  body.deck:not(.embed) aside#inspector {
    position: fixed !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    top: auto !important;
    width: 100% !important;
    height: 62vh !important;
    height: 62dvh !important;
    max-height: min(82vh, calc(100vh - var(--rsi-top-chrome, 108px) - 8px)) !important;
    max-height: min(82dvh, calc(100dvh - var(--rsi-top-chrome, 108px) - 8px)) !important;
    border-radius: 18px 18px 0 0 !important;
    border: 1px solid var(--rmm-border) !important;
    border-bottom: 0 !important;
    background: var(--rmm-surface) !important;
    box-shadow: 0 -14px 40px rgba(0, 0, 0, 0.45) !important;
    z-index: 34 !important;
    pointer-events: auto !important;
    padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px)) !important;
    transform: translateY(0);
    transition: height 0.26s cubic-bezier(0.22, 1, 0.36, 1), transform 0.26s cubic-bezier(0.22, 1, 0.36, 1) !important;
    overflow: hidden !important;
    will-change: transform, height;
  }
  body.deck:not(.embed) aside#inspector[data-sheet-snap="expanded"] {
    height: 82vh !important;
    height: 82dvh !important;
    max-height: min(86vh, calc(100vh - var(--rsi-top-chrome, 108px) - 8px)) !important;
    max-height: min(86dvh, calc(100dvh - var(--rsi-top-chrome, 108px) - 8px)) !important;
  }
  body.deck:not(.embed) aside#inspector.rsi-sheet-offscreen {
    transform: translateY(102%) !important;
  }
  body.deck:not(.embed) aside#inspector.rsi-sheet-dragging {
    transition: none !important;
  }
  body.deck:not(.embed) aside#inspector .sheet-grab {
    display: none !important;
  }

  body.deck:not(.embed) #rsi-sheet-handle {
    display: flex !important;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 28px;
    min-height: 28px;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 18px 18px 0 0;
    background: transparent;
    cursor: grab;
    flex: none;
    touch-action: none;
    -webkit-tap-highlight-color: transparent;
  }
  body.deck:not(.embed) #rsi-sheet-handle span {
    display: block;
    width: 44px;
    height: 4.5px;
    border-radius: 999px;
    background: var(--rmm-mute);
    opacity: 0.78;
    transition: opacity 0.15s, width 0.15s;
  }
  body.deck:not(.embed) #rsi-sheet-handle:active span {
    opacity: 0.95;
    width: 54px;
  }

  body.deck:not(.embed) aside#inspector > .row {
    padding: 2px 12px 8px 14px !important;
    gap: 8px;
    flex: none;
    touch-action: none;
  }
  body.deck:not(.embed) aside#inspector > .row > div {
    min-width: 0;
    flex: 1;
  }
  body.deck:not(.embed) aside#inspector .eyebrow {
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--rmm-teal);
  }
  body.deck:not(.embed) aside#inspector h1#head {
    font-size: 17px !important;
    line-height: 1.2;
    color: var(--rmm-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  body.deck:not(.embed) aside#inspector #updatedBadge {
    display: block;
    font: 10px/1.3 var(--fm, monospace);
    color: var(--rmm-mute);
    margin-top: 2px;
  }
  body.deck:not(.embed) #rsi-sheet-expand-btn {
    display: inline-flex !important;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    min-width: 40px;
    min-height: 40px;
    padding: 0;
    border-radius: 10px;
    border: 1px solid var(--rmm-border);
    background: var(--rmm-elevated);
    color: var(--rmm-ink);
    flex: none;
  }
  body.deck:not(.embed) aside#inspector #close {
    width: 40px !important;
    height: 40px !important;
    min-width: 40px !important;
    min-height: 40px !important;
    padding: 0 !important;
    border-radius: 10px !important;
    border: 1px solid var(--rmm-border) !important;
    background: var(--rmm-elevated) !important;
    color: var(--rmm-ink) !important;
    font-size: 20px;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
  }

  /* Generous 44px tap targets for Overview | Layers | Actors | Corridors | Tools */
  body.deck:not(.embed) aside#inspector .tabs {
    display: grid !important;
    grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
    gap: 0 !important;
    border-top: 1px solid var(--rmm-border);
    border-bottom: 1px solid var(--rmm-border);
    background: var(--rmm-elevated);
    flex: none;
  }
  body.deck:not(.embed) aside#inspector .tabs button {
    min-height: 44px !important;
    height: 44px !important;
    min-width: 0 !important;
    padding: 0 3px !important;
    font: 600 11.5px/1 var(--fu, sans-serif) !important;
    color: var(--rmm-mute);
    background: transparent;
    border: 0;
    border-radius: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  body.deck:not(.embed) aside#inspector .tabs button[aria-pressed="true"] {
    color: var(--rmm-teal);
    background: var(--rmm-teal-soft);
    box-shadow: inset 0 -2.5px 0 var(--rmm-teal);
  }

  body.deck:not(.embed) aside#inspector #pane {
    padding: 12px 14px 20px !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    -webkit-overflow-scrolling: touch !important;
    overscroll-behavior: contain !important;
    flex: 1 1 auto !important;
    min-height: 0 !important;
  }
  body.deck:not(.embed) aside#inspector #pane input[type="search"],
  body.deck:not(.embed) aside#inspector #pane input[type="text"],
  body.deck:not(.embed) aside#inspector #pane textarea,
  body.deck:not(.embed) #drawer input[type="search"],
  body.deck:not(.embed) #drawer input[type="text"] {
    font-size: 16px;
  }
  body.deck:not(.embed) aside#inspector #pane * {
    max-width: 100%;
  }
  body.deck:not(.embed) aside#inspector #status {
    flex: none;
    border-top: 1px solid var(--rmm-border);
    padding: 2px 14px 6px;
    max-height: 28vh;
    max-height: 28dvh;
    overflow-y: auto;
    background: var(--rmm-elevated);
  }
  body.deck:not(.embed) aside#inspector #status summary {
    min-height: 36px;
    font: 600 11.5px/1 var(--fm, monospace);
    color: var(--rmm-mute);
  }

  /* Floating bottom-center pill when sheet is closed */
  body.deck:not(.embed) #rsi-m-deck-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    position: fixed;
    left: 50%;
    bottom: calc(50px + env(safe-area-inset-bottom, 0px));
    transform: translateX(-50%);
    height: 42px;
    min-height: 42px;
    max-width: calc(100vw - 24px);
    padding: 0 16px;
    border-radius: 999px;
    border: 1px solid var(--rmm-border-strong);
    background: var(--rmm-surface);
    color: var(--rmm-ink);
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
    box-shadow: var(--rmm-shadow);
    font: 600 12.5px/1 var(--fu, sans-serif);
    white-space: nowrap;
    z-index: 22;
    cursor: pointer;
    transition: transform 0.2s ease, opacity 0.2s ease, border-color 0.15s;
    -webkit-tap-highlight-color: transparent;
  }
  body.deck:not(.embed) #rsi-m-deck-pill .rmm-pill-arrow {
    color: var(--rmm-teal);
    font-size: 11px;
    line-height: 1;
  }
  body.deck:not(.embed) #rsi-m-deck-pill:active {
    transform: translateX(-50%) scale(0.97);
  }
  body.deck:not(.embed) #rsi-m-deck-pill.is-hidden {
    opacity: 0;
    pointer-events: none;
    transform: translate(-50%, 16px);
  }

  /* Ensure map's dedicated 40px time bar governs bottom chrome cleanly */
  body.deck:not(.embed) #rsi-mobile-tabbar {
    display: none !important;
  }

  /* 4. Razor-thin single-row 40px mobile bottom time bar */
  body.deck:not(.embed) #dates {
    position: fixed !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    margin: 0 !important;
    height: auto !important;
    min-height: calc(40px + env(safe-area-inset-bottom, 0px)) !important;
    padding: 4px 8px calc(4px + env(safe-area-inset-bottom, 0px)) !important;
    border-radius: 0 !important;
    border: 0 !important;
    border-top: 1px solid var(--rmm-border) !important;
    background: var(--rmm-glass) !important;
    display: flex !important;
    flex-wrap: nowrap !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 5px !important;
    overflow: hidden !important;
    z-index: 20 !important;
  }
  body.deck:not(.embed) #dates #snapshot,
  body.deck:not(.embed) #dates #timeScrubWrap,
  body.deck:not(.embed) #dates #dateInputs,
  body.deck:not(.embed) #dates label,
  body.deck:not(.embed) #dates #gedInfo,
  body.deck:not(.embed) #dates #modes,
  body.deck:not(.embed) #credit {
    display: none !important;
  }
  body.deck:not(.embed) #dates #timePills {
    display: flex !important;
    align-items: center !important;
    gap: 5px !important;
    flex: 1 1 auto !important;
    min-width: 0 !important;
    width: 100% !important;
  }
  body.deck:not(.embed) #dates #latestDay {
    display: inline-flex !important;
    align-items: center;
    justify-content: center;
    gap: 5px;
    flex: 0 0 auto;
    height: 32px !important;
    min-height: 32px !important;
    min-width: 52px !important;
    padding: 0 9px !important;
    border-radius: 7px !important;
    border: 1px solid var(--rmm-border) !important;
    background: var(--rmm-elevated) !important;
    color: var(--rmm-ink) !important;
    font: 700 10.5px/1 var(--fm, monospace) !important;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  body.deck:not(.embed) #dates #latestDay::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--rmm-teal);
    flex: none;
  }
  body.deck:not(.embed) #dates #latestDay[aria-pressed="true"] {
    background: var(--rmm-teal) !important;
    color: var(--rmm-teal-ink) !important;
    border-color: var(--rmm-teal) !important;
  }
  body.deck:not(.embed) #dates #latestDay[aria-pressed="true"]::before {
    background: var(--rmm-teal-ink);
  }
  body.deck:not(.embed) #dates #windows {
    flex: 1 1 auto !important;
    display: grid !important;
    grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
    gap: 3px !important;
    min-width: 0 !important;
    margin: 0 !important;
  }
  body.deck:not(.embed) #dates #windows button {
    height: 32px !important;
    min-height: 32px !important;
    min-width: 0 !important;
    padding: 0 2px !important;
    border-radius: 7px !important;
    border: 1px solid var(--rmm-border) !important;
    background: var(--rmm-elevated) !important;
    color: var(--rmm-mute) !important;
    font: 600 10.5px/1 var(--fm, monospace) !important;
    text-align: center;
    white-space: nowrap;
  }
  body.deck:not(.embed) #dates #windows button[aria-pressed="true"] {
    background: var(--rmm-teal) !important;
    color: var(--rmm-teal-ink) !important;
    border-color: var(--rmm-teal) !important;
    font-weight: 700 !important;
  }

  /* 5. Mobile globe de-congestion: compact Key chip for #factions, sleek zooms, clean stage */
  body.deck:not(.embed) #factions {
    top: calc(var(--rsi-top-chrome, 108px) + 8px) !important;
    left: 8px !important;
    padding: 0 !important;
    border-radius: 999px !important;
    max-width: min(268px, calc(100vw - 68px)) !important;
    max-height: 38vh !important;
    max-height: 38dvh !important;
    box-shadow: var(--rmm-shadow);
    z-index: 6 !important;
  }
  body.deck:not(.embed) #factions[open] {
    border-radius: 12px !important;
    padding: 8px 10px !important;
    width: min(252px, calc(100vw - 68px)) !important;
  }
  body.deck:not(.embed) #factions summary {
    list-style: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 32px;
    height: 32px;
    padding: 0 11px;
    font: 600 11px/1 var(--fm, monospace);
    color: var(--rmm-ink);
    white-space: nowrap;
  }
  body.deck:not(.embed) #factions[open] summary {
    padding: 0 2px 6px;
    height: auto;
    min-height: 28px;
    width: 100%;
    border-bottom: 1px solid var(--rmm-border);
    margin-bottom: 6px;
    justify-content: space-between;
  }
  body.deck:not(.embed) #factions summary::-webkit-details-marker {
    display: none;
  }
  body.deck:not(.embed) #factions .rmm-key-dots {
    display: inline-flex;
    gap: 2px;
    align-items: center;
  }
  body.deck:not(.embed) #factions .rmm-key-dots i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    display: block;
  }

  body.deck:not(.embed) .zooms {
    top: calc(var(--rsi-top-chrome, 108px) + 8px) !important;
    right: 8px !important;
    gap: 5px !important;
    z-index: 4 !important;
  }
  body.deck:not(.embed) .zooms button {
    width: 38px !important;
    height: 38px !important;
    min-width: 38px !important;
    min-height: 38px !important;
    border-radius: 10px !important;
    font-size: 17px !important;
    padding: 0 !important;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  }
  /* Events button accessible inside Controls ⋯ on mobile so right edge stays breathable */
  body.deck:not(.embed) #latest {
    display: none !important;
  }

  /* Safe-area drawer & workspace on mobile (Alerts, Intel, Measure, Assistant, Share, Graph, Table) */
  body.deck:not(.embed) #drawer {
    position: fixed !important;
    top: calc(var(--rsi-top-chrome, 108px) + 8px) !important;
    left: 8px !important;
    right: 8px !important;
    bottom: calc(48px + env(safe-area-inset-bottom, 0px)) !important;
    width: auto !important;
    max-height: none !important;
    border-radius: 14px !important;
    padding: 12px 14px !important;
    z-index: 33 !important;
    box-shadow: var(--rmm-shadow) !important;
    -webkit-overflow-scrolling: touch;
  }
  body.deck:not(.embed) #drawer > .row {
    top: -12px !important;
    background: var(--rmm-surface-solid) !important;
    padding: 8px 0 !important;
    border-bottom: 1px solid var(--rmm-border);
    margin-bottom: 8px;
  }
  body.deck:not(.embed) #drawer #shut {
    width: 40px !important;
    height: 40px !important;
    min-width: 40px !important;
    min-height: 40px !important;
    padding: 0 !important;
    border-radius: 10px !important;
    font-size: 20px !important;
  }
  body.deck:not(.embed) #workspace {
    position: fixed !important;
    top: var(--rsi-top-chrome, 108px) !important;
    left: 0 !important;
    right: 0 !important;
    bottom: calc(40px + env(safe-area-inset-bottom, 0px)) !important;
    z-index: 25 !important;
    padding: 12px !important;
    -webkit-overflow-scrolling: touch;
  }
  body.deck:not(.embed) .maplibregl-popup {
    max-width: min(310px, calc(100vw - 20px)) !important;
  }
  body.deck:not(.embed) .maplibregl-popup-content {
    max-height: 40vh !important;
    max-height: 40dvh !important;
  }
}

@media (max-width: 374px) {
  body.deck:not(.embed) #workbar {
    gap: 3px !important;
    padding: 3px 4px !important;
  }
  body.deck:not(.embed) #rsi-m-deck-btn,
  body.deck:not(.embed) #rsi-m-tools-btn,
  body.deck:not(.embed) #rsi-m-controls-btn {
    padding: 0 5px;
    font-size: 11px;
    gap: 2px;
  }
  body.deck:not(.embed) #workbar #mode,
  body.deck:not(.embed) #workbar #theater {
    padding: 0 15px 0 5px !important;
    font-size: 11px !important;
  }
}

/* === Harbor Ink Dropdown Popovers (Tools ▾ & View) === */
#rsi-m-controls-pop,
#rsi-m-tools-pop {
  position: fixed;
  top: calc(var(--rsi-top-chrome, 108px) + 6px);
  right: 8px;
  width: min(352px, calc(100vw - 16px));
  max-height: calc(100vh - var(--rsi-top-chrome, 108px) - 56px - env(safe-area-inset-bottom, 0px));
  max-height: calc(100dvh - var(--rsi-top-chrome, 108px) - 56px - env(safe-area-inset-bottom, 0px));
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
  z-index: 38;
  border-radius: 14px;
  border: 1px solid var(--rmm-border);
  background: var(--rmm-surface);
  color: var(--rmm-ink);
  -webkit-backdrop-filter: blur(18px);
  backdrop-filter: blur(18px);
  box-shadow: var(--rmm-shadow);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
#rsi-m-tools-pop {
  z-index: 39;
}
#rsi-m-controls-pop[hidden],
#rsi-m-tools-pop[hidden] {
  display: none !important;
}
.rmm-ai-hero {
  width: 100%;
  min-height: 62px !important;
  padding: 11px 12px !important;
  border-radius: 11px !important;
  border: 1px solid var(--rmm-border-strong) !important;
  background: linear-gradient(135deg, rgba(45, 212, 191, 0.19) 0%, rgba(17, 24, 39, 0.92) 100%) !important;
  color: var(--rmm-ink) !important;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s, transform 0.12s, background 0.15s;
}
:root[data-theme="light"] .rmm-ai-hero {
  background: linear-gradient(135deg, rgba(15, 103, 95, 0.14) 0%, rgba(242, 237, 230, 0.96) 100%) !important;
}
.rmm-ai-hero[aria-pressed="true"] {
  border-color: var(--rmm-teal) !important;
  box-shadow: 0 0 0 1px var(--rmm-teal);
}
.rmm-ai-hero-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}
.rmm-ai-hero-top {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.rmm-ai-hero-title {
  font: 700 13.5px/1.15 var(--fu, sans-serif);
  color: var(--rmm-ink);
}
.rmm-ai-hero-title .rmm-spark {
  color: var(--rmm-teal);
  margin-right: 3px;
}
.rmm-ai-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--rmm-teal);
  color: var(--rmm-teal-ink);
  font: 700 9.5px/1.1 var(--fm, monospace);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.rmm-ai-hero-sub {
  font: 500 11.5px/1.25 var(--fu, sans-serif);
  color: var(--rmm-mute);
}
.rmm-ai-hero-arrow {
  color: var(--rmm-teal);
  font: 700 16px/1 var(--fu, sans-serif);
  flex: none;
}
.rmm-tools-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.rmm-tool-row {
  width: 100%;
  min-height: 46px !important;
  min-width: 0 !important;
  padding: 8px 10px !important;
  border-radius: 10px !important;
  border: 1px solid var(--rmm-border) !important;
  background: var(--rmm-elevated) !important;
  color: var(--rmm-ink) !important;
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  cursor: pointer;
}
.rmm-tool-row[aria-pressed="true"] {
  border-color: var(--rmm-teal) !important;
  background: var(--rmm-teal-soft) !important;
}
.rmm-tool-row-ic {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--rmm-teal-soft);
  color: var(--rmm-teal);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex: none;
}
.rmm-tool-row[aria-pressed="true"] .rmm-tool-row-ic {
  background: var(--rmm-teal);
  color: var(--rmm-teal-ink);
}
.rmm-tool-row-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}
.rmm-tool-row-title {
  font: 700 12.5px/1.15 var(--fu, sans-serif);
  color: var(--rmm-ink);
}
.rmm-tool-row-sub {
  font: 500 11px/1.25 var(--fu, sans-serif);
  color: var(--rmm-mute);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rmm-tool-row-chev {
  color: var(--rmm-mute);
  font-size: 13px;
  flex: none;
}
.rmm-pop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--rmm-border);
}
.rmm-pop-title {
  font: 700 11px/1 var(--fm, monospace);
  text-transform: uppercase;
  letter-spacing: 0.09em;
  color: var(--rmm-teal);
}
.rmm-pop-close {
  width: 34px !important;
  height: 34px !important;
  min-width: 34px !important;
  min-height: 34px !important;
  padding: 0 !important;
  border-radius: 8px !important;
  border: 1px solid var(--rmm-border) !important;
  background: var(--rmm-elevated) !important;
  color: var(--rmm-ink) !important;
  font-size: 18px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.rmm-sec {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.rmm-sec-lbl {
  font: 600 10px/1 var(--fm, monospace);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--rmm-mute);
}
.rmm-sec-hint {
  font: 400 11px/1.35 var(--fu, sans-serif);
  color: var(--rmm-mute);
  margin: 0;
}
.rmm-seg {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: 4px;
  padding: 3px;
  border-radius: 9px;
  background: var(--rmm-elevated);
  border: 1px solid var(--rmm-border);
}
.rmm-seg button {
  min-height: 38px !important;
  height: 38px !important;
  min-width: 0 !important;
  padding: 0 6px !important;
  border-radius: 7px !important;
  border: 1px solid transparent !important;
  background: transparent !important;
  color: var(--rmm-mute) !important;
  font: 600 12px/1 var(--fu, sans-serif) !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rmm-seg button[aria-pressed="true"] {
  background: var(--rmm-teal) !important;
  color: var(--rmm-teal-ink) !important;
  border-color: var(--rmm-teal) !important;
  font-weight: 700 !important;
}
.rmm-tool-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.rmm-tool-grid button {
  min-height: 42px !important;
  height: 42px !important;
  min-width: 0 !important;
  padding: 0 10px !important;
  border-radius: 9px !important;
  border: 1px solid var(--rmm-border) !important;
  background: var(--rmm-elevated) !important;
  color: var(--rmm-ink) !important;
  font: 600 12px/1 var(--fu, sans-serif) !important;
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: 7px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rmm-tool-grid button[aria-pressed="true"] {
  border-color: var(--rmm-teal) !important;
  background: var(--rmm-teal-soft) !important;
  color: var(--rmm-teal) !important;
}
.rmm-tool-grid button .rmm-ic {
  color: var(--rmm-teal);
  font-size: 13px;
  flex: none;
}
.rmm-dates-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.rmm-date-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font: 600 10px/1 var(--fm, monospace);
  color: var(--rmm-mute);
}
.rmm-date-field input[type="date"] {
  min-height: 36px !important;
  height: 36px !important;
  min-width: 0 !important;
  width: 100%;
  padding: 4px 6px !important;
  border-radius: 7px !important;
  border: 1px solid var(--rmm-border) !important;
  background: var(--rmm-elevated) !important;
  color: var(--rmm-ink) !important;
  font: 500 11.5px/1 var(--fm, monospace) !important;
}
.rmm-pop-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--rmm-border);
  font: 500 11px/1.2 var(--fm, monospace);
  color: var(--rmm-mute);
}
.rmm-pop-foot button {
  min-height: 34px !important;
  height: 34px !important;
  padding: 0 10px !important;
  border-radius: 7px !important;
  border: 1px solid var(--rmm-border) !important;
  background: var(--rmm-elevated) !important;
  color: var(--rmm-ink) !important;
  font: 600 11px/1 var(--fm, monospace) !important;
}
.rmm-pop-foot a {
  color: var(--rmm-teal);
  text-decoration: none;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  min-height: 34px;
}
`;
    (document.head || document.documentElement).appendChild(style);
  }

  // Measure live header & workbar heights so fixed layers never overlap chrome
  function syncChromeMetrics() {
    try {
      const rootStyle = document.documentElement.style;
      const hdr = document.querySelector('.rsi-header');
      const bar = $('workbar');
      const hdrH = hdr && !hdr.hidden ? Math.round(hdr.getBoundingClientRect().height) : 0;
      const barH = bar && !bar.hidden ? Math.round(bar.getBoundingClientRect().height) : 46;
      if (hdrH > 0) rootStyle.setProperty('--rsi-hdr-h', hdrH + 'px');
      if (barH > 0) rootStyle.setProperty('--rsi-bar-h', barH + 'px');
      rootStyle.setProperty('--rsi-top-chrome', (hdrH + barH) + 'px');
    } catch {}
  }

  // --- Clean View / Full Telemetry De-Congestion Engine ---
  function getMap() {
    try {
      return window.RSI_DECK_HOOK?.getMap?.() || null;
    } catch {
      return null;
    }
  }

  function applyCleanViewToMap(m) {
    if (!m || !state.cleanView) return;
    try {
      if (!m.getStyle?.()?.layers?.length) return;
      for (const id of CLUTTER_LAYER_IDS) {
        if (!m.getLayer(id)) continue;
        const cur = m.getLayoutProperty(id, 'visibility');
        if (!state.savedVis.has(id)) state.savedVis.set(id, cur || 'visible');
        if (cur !== 'none') {
          m.setLayoutProperty(id, 'visibility', 'none');
        }
      }
    } catch {}
  }

  function restoreFullTelemetryOnMap(m) {
    if (!m) return;
    try {
      if (m.getStyle?.()?.layers?.length) {
        for (const [id, prevVis] of state.savedVis.entries()) {
          if (m.getLayer(id) && m.getLayoutProperty(id, 'visibility') === 'none') {
            m.setLayoutProperty(id, 'visibility', prevVis || 'visible');
          }
        }
        // Live tracks are controlled by RSILive/RSIGroundline
        for (const id of ['ships', 'flights', 'trails']) {
          if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', 'visible');
        }
      }
      state.savedVis.clear();
      window.RSI_DECK_HOOK?.paint?.();
      window.RSIGroundline?.sync?.();
      window.RSILive?.syncTracks?.();
      m.triggerRepaint?.();
    } catch {}
  }

  function updateCleanViewUI() {
    const deskBtn = $('rsi-clean-view-btn');
    if (deskBtn) {
      deskBtn.setAttribute('aria-pressed', String(state.cleanView));
      deskBtn.innerHTML = '<span aria-hidden="true">✦</span> Clean';
      deskBtn.title = state.cleanView
        ? 'Clean View active — click for Full Telemetry'
        : 'Hide dense overlapping flights & minor pins (Clean View)';
    }
    const ctrlBtn = $('rsi-m-controls-btn');
    if (ctrlBtn) {
      ctrlBtn.dataset.clean = state.cleanView ? 'true' : 'false';
    }
    const pop = $('rsi-m-controls-pop');
    if (pop) {
      const bClean = pop.querySelector('[data-rmm-clean="1"]');
      const bFull = pop.querySelector('[data-rmm-clean="0"]');
      if (bClean) bClean.setAttribute('aria-pressed', String(state.cleanView));
      if (bFull) bFull.setAttribute('aria-pressed', String(!state.cleanView));
    }
  }

  function setCleanView(on, silent = false) {
    const next = Boolean(on);
    if (state.cleanView === next && silent) return;
    state.cleanView = next;
    const m = getMap();
    if (next) {
      applyCleanViewToMap(m);
    } else {
      restoreFullTelemetryOnMap(m);
    }
    updateCleanViewUI();
    if (!silent) {
      try {
        window.RSI_DECK_HOOK?.msg?.(
          next
            ? 'Clean View: borders, corridors & major events'
            : 'Full Telemetry restored'
        );
      } catch {}
    }
  }

  function wrapGroundlineSync() {
    if (state.wrappedGroundline) return;
    try {
      const gl = window.RSIGroundline;
      if (gl && typeof gl.sync === 'function') {
        const orig = gl.sync;
        gl.sync = function (...args) {
          const res = orig.apply(this, args);
          if (state.cleanView) {
            const m = getMap();
            if (m) applyCleanViewToMap(m);
          }
          return res;
        };
        state.wrappedGroundline = true;
      }
    } catch {}
  }

  // --- Map Binding & Smart Mobile Red Sea Framing ---
  function maybeFrameMobileRedSea(m) {
    if (state.framedMobileOnce || state.userInteracted || hasInitialDeepLink || !isMobile() || !m) return;
    try {
      const z = m.getZoom?.();
      const c = m.getCenter?.();
      if (!Number.isFinite(z) || !c) return;
      // Only re-frame if sitting at the default global marble zoom (z < 2.5 near [39, 16])
      if (z < 2.5 && Math.hypot(c.lng - 39, c.lat - 16) < 8) {
        state.framedMobileOnce = true;
        if (typeof window.RSI_DECK_HOOK?.flyTo === 'function') {
          window.RSI_DECK_HOOK.flyTo(41.5, 18.5, 2.9, 0);
        } else {
          m.easeTo({ center: [41.5, 18.5], zoom: 2.9, pitch: 0, bearing: 0, duration: 850 });
        }
      } else {
        state.framedMobileOnce = true;
      }
    } catch {}
  }

  function bindMapInstance() {
    const m = getMap();
    if (!m || state.boundMap === m) return;
    state.boundMap = m;
    try {
      const markUser = () => { state.userInteracted = true; };
      m.on('dragstart', markUser);
      m.on('wheel', markUser);
      m.on('touchstart', markUser);
      m.on('idle', () => {
        if (state.cleanView) applyCleanViewToMap(m);
      });
      m.on('styledata', () => {
        if (state.cleanView) applyCleanViewToMap(m);
      });
      m.on('style.load', () => {
        state.savedVis.clear();
        if (state.cleanView) setTimeout(() => applyCleanViewToMap(m), 120);
      });
      const scheduleFrame = () => {
        setTimeout(() => {
          if (m === getMap()) maybeFrameMobileRedSea(m);
        }, 280);
      };
      if (m.loaded?.() || $('map')?.classList.contains('ready')) {
        scheduleFrame();
      } else {
        m.once('load', scheduleFrame);
      }
      if (state.cleanView) applyCleanViewToMap(m);
    } catch {}
  }

  // --- Native Command Deck Bottom Sheet Controller (<= 860px) ---
  function setSheetSnap(snap) {
    const aside = $('inspector');
    if (!aside) return;
    state.sheetSnap = snap === 'expanded' ? 'expanded' : 'half';
    aside.dataset.sheetSnap = state.sheetSnap;
    // Clear legacy rsi-shell.js classes so our dvh sizing governs cleanly
    aside.classList.remove('sheet-collapsed', 'sheet-expanded');
    const expBtn = $('rsi-sheet-expand-btn');
    if (expBtn) {
      const isExp = state.sheetSnap === 'expanded';
      expBtn.setAttribute('aria-pressed', String(isExp));
      expBtn.setAttribute('aria-label', isExp ? 'Collapse to half height' : 'Expand Command Deck');
      expBtn.title = isExp ? 'Half height' : 'Expand';
      expBtn.innerHTML = isExp
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m7 14 5-5 5 5"/></svg>';
    }
  }

  function openSheet(snap = 'half') {
    const aside = $('inspector');
    if (!aside) return;
    closeControlsPopover();
    closeToolsPopover();
    state.sheetClosing = false;
    setSheetSnap(snap);
    if (isMobile()) {
      aside.classList.add('rsi-sheet-offscreen');
    }
    try {
      if (isMobile()) {
        // Mobile sheet is position:fixed overlay — avoid triggering expensive map.resize() on toggle
        aside.hidden = false;
        const openBtn = $('open');
        if (openBtn) openBtn.hidden = true;
      } else if (typeof window.RSI_DECK_HOOK?.toggle === 'function') {
        window.RSI_DECK_HOOK.toggle(true);
      } else {
        aside.hidden = false;
      }
    } catch {
      aside.hidden = false;
    }
    if (isMobile()) {
      // Trigger smooth slide-up transition
      void aside.offsetHeight;
      requestAnimationFrame(() => {
        aside.classList.remove('rsi-sheet-offscreen');
      });
    }
    syncSheetChrome();
  }

  function closeSheet(immediate = false) {
    const aside = $('inspector');
    if (!aside) return;
    if (aside.hidden) {
      syncSheetChrome();
      return;
    }
    const finish = () => {
      state.sheetClosing = false;
      aside.classList.remove('rsi-sheet-offscreen', 'rsi-sheet-dragging');
      aside.style.transform = '';
      aside.style.height = '';
      try {
        if (isMobile()) {
          aside.hidden = true;
          const openBtn = $('open');
          if (openBtn) openBtn.hidden = false;
        } else if (typeof window.RSI_DECK_HOOK?.toggle === 'function') {
          window.RSI_DECK_HOOK.toggle(false);
        } else {
          aside.hidden = true;
        }
      } catch {
        aside.hidden = true;
      }
      syncSheetChrome();
    };
    if (immediate || !isMobile()) {
      finish();
      return;
    }
    if (state.sheetClosing) return;
    state.sheetClosing = true;
    aside.classList.remove('rsi-sheet-dragging');
    aside.style.transform = '';
    aside.classList.add('rsi-sheet-offscreen');
    syncSheetChrome(true);
    setTimeout(finish, 240);
  }

  function syncSheetChrome(forceClosed = false) {
    const aside = $('inspector');
    const drawer = $('drawer');
    const workspace = $('workspace');
    const open = Boolean(aside && !aside.hidden && !forceClosed);
    const deckBtn = $('rsi-m-deck-btn');
    if (deckBtn) {
      deckBtn.setAttribute('aria-pressed', String(open));
      deckBtn.setAttribute('aria-expanded', String(open));
    }
    document.body?.classList.toggle('rsi-sheet-open', open && isMobile());
    const scrim = $('rsi-sheet-scrim');
    if (scrim) {
      scrim.classList.toggle('active', open && isMobile());
    }
    const pill = $('rsi-m-deck-pill');
    if (pill) {
      const drawerOpen = Boolean(drawer && !drawer.hidden);
      const workOpen = Boolean(workspace && !workspace.hidden);
      pill.classList.toggle('is-hidden', open || drawerOpen || workOpen || state.controlsOpen || state.toolsOpen);
    }
  }

  function mountBottomSheetChrome() {
    const aside = $('inspector');
    if (!aside) return;

    // 1. Scrim behind mobile bottom sheet — mounted inside <main> BEFORE aside#inspector
    //    so iOS Safari / TikTok WebView NEVER stacks scrim on top of aside#inspector!
    if (!$('rsi-sheet-scrim')) {
      const scrim = document.createElement('div');
      scrim.id = 'rsi-sheet-scrim';
      scrim.setAttribute('aria-hidden', 'true');
      scrim.addEventListener('click', () => closeSheet(false));
      if (aside.parentNode) {
        aside.parentNode.insertBefore(scrim, aside);
      } else {
        document.body.appendChild(scrim);
      }
    }

    // 2. Floating bottom pill when sheet is closed
    if (!$('rsi-m-deck-pill')) {
      const pill = document.createElement('button');
      pill.id = 'rsi-m-deck-pill';
      pill.type = 'button';
      pill.setAttribute('aria-controls', 'inspector');
      pill.setAttribute('aria-label', 'Open Command Deck, Layers and Intel');
      pill.innerHTML = '<span class="rmm-pill-arrow" aria-hidden="true">▲</span><span>Command Deck · Layers &amp; Intel</span>';
      pill.addEventListener('click', () => openSheet('half'));
      document.body.appendChild(pill);
    }

    // 3. Tactile drag/tap handle at top of #inspector
    if (!$('rsi-sheet-handle')) {
      const handle = document.createElement('button');
      handle.id = 'rsi-sheet-handle';
      handle.type = 'button';
      handle.setAttribute('aria-label', 'Drag or tap to resize Command Deck sheet');
      handle.innerHTML = '<span aria-hidden="true"></span>';
      aside.prepend(handle);

      // Tap handle: toggle Half (62dvh) <-> Expanded (84dvh)
      let justDragged = false;
      handle.addEventListener('click', () => {
        if (justDragged || !isMobile()) return;
        setSheetSnap(state.sheetSnap === 'half' ? 'expanded' : 'half');
      });

      // Attach smooth touch drag physics to handle + sheet header row
      const attachDrag = el => {
        if (!el || el.dataset.rmmDragBound) return;
        el.dataset.rmmDragBound = '1';
        let startY = 0;
        let lastY = 0;
        let dragging = false;
        let startTime = 0;

        el.addEventListener('touchstart', e => {
          if (!isMobile() || e.touches.length !== 1) return;
          if (e.target.closest('#close, #rsi-sheet-expand-btn')) return;
          startY = lastY = e.touches[0].clientY;
          startTime = Date.now();
          dragging = true;
          justDragged = false;
          aside.classList.add('rsi-sheet-dragging');
        }, { passive: true });

        el.addEventListener('touchmove', e => {
          if (!dragging || !isMobile()) return;
          lastY = e.touches[0].clientY;
          const dy = lastY - startY;
          if (Math.abs(dy) > 8) justDragged = true;
          if (dy > 0) {
            // Pulling down: follow finger smoothly
            aside.style.transform = `translateY(${Math.min(dy, window.innerHeight)}px)`;
          } else {
            // Pulling up: subtle rubber-band or expand cue
            aside.style.transform = `translateY(${Math.max(dy * 0.18, -24)}px)`;
          }
        }, { passive: true });

        const finishDrag = e => {
          if (!dragging) return;
          dragging = false;
          // Stop rsi-shell.js's touchend handler from fighting our snap state
          if (justDragged && e?.stopPropagation) e.stopPropagation();
          const dy = lastY - startY;
          const dt = Math.max(1, Date.now() - startTime);
          const velocity = dy / dt; // px per ms
          aside.classList.remove('rsi-sheet-dragging');
          aside.style.transform = '';

          if (!justDragged) return;

          if (dy > 140 || (dy > 60 && velocity > 0.45 && state.sheetSnap === 'half')) {
            closeSheet(false);
          } else if (dy > 65) {
            if (state.sheetSnap === 'expanded') setSheetSnap('half');
            else closeSheet(false);
          } else if (dy < -50 || (dy < -28 && velocity < -0.35)) {
            setSheetSnap('expanded');
          }
          setTimeout(() => { justDragged = false; }, 120);
        };

        el.addEventListener('touchend', finishDrag, { passive: true });
        el.addEventListener('touchcancel', finishDrag, { passive: true });
      };

      attachDrag(handle);
      attachDrag(aside.querySelector(':scope > .row'));
    }

    // 4. Compact expand/collapse toggle button next to #close
    const closeBtn = $('close');
    if (closeBtn && !$('rsi-sheet-expand-btn')) {
      const expBtn = document.createElement('button');
      expBtn.id = 'rsi-sheet-expand-btn';
      expBtn.type = 'button';
      expBtn.addEventListener('click', () => {
        setSheetSnap(state.sheetSnap === 'half' ? 'expanded' : 'half');
      });
      closeBtn.before(expBtn);

      // Animate sheet closing smoothly on mobile when #close is tapped
      if (!closeBtn.dataset.rmmCloseBound) {
        closeBtn.dataset.rmmCloseBound = '1';
        closeBtn.addEventListener('click', e => {
          if (!isMobile() || state.sheetClosing) return;
          e.preventDefault();
          e.stopImmediatePropagation();
          try { window.RSI_DECK_HOOK?.clearInspection?.(); } catch {}
          closeSheet(false);
        }, true);
      }
    }

    setSheetSnap(state.sheetSnap);

    // Observe #inspector hidden attribute so external toggles (feature clicks, shortcuts, etc.) stay synced
    if (!aside.dataset.rmmObs) {
      aside.dataset.rmmObs = '1';
      let obsLock = false;
      new MutationObserver(() => {
        if (obsLock) return;
        obsLock = true;
        try {
          if (aside.classList.contains('sheet-collapsed') || aside.classList.contains('sheet-expanded')) {
            aside.classList.remove('sheet-collapsed', 'sheet-expanded');
          }
          if (!aside.hidden && !state.sheetClosing && aside.classList.contains('rsi-sheet-offscreen')) {
            aside.classList.remove('rsi-sheet-offscreen');
          }
          syncSheetChrome();
        } finally {
          obsLock = false;
        }
      }).observe(aside, { attributes: true, attributeFilter: ['hidden', 'class'] });
    }

    // Start CLOSED on mobile initial load (unless deep-linked to an actor or event ID)
    if (!state.initialMobileClosed) {
      state.initialMobileClosed = true;
      if (isMobile() && !hasInitialInspectorTarget && !aside.hidden) {
        closeSheet(true);
      }
    }
    syncSheetChrome();
  }

  // --- Controls ⋯ Popover (Mobile Secondary Controls) ---
  function clickOriginal(selector) {
    try {
      const el = document.querySelector(selector);
      if (el) {
        el.click();
        return true;
      }
    } catch {}
    return false;
  }

  // --- Dedicated Intelligence Tools ▾ Popover (#rsi-m-tools-pop) ---
  function syncToolsPopoverState() {
    const pop = $('rsi-m-tools-pop');
    const drawerOpen = Boolean($('drawer') && !$('drawer').hidden);
    const panelTitle = $('panelName')?.textContent || '';
    const dlgOpen = Boolean($('dialog')?.open && ($('dt')?.textContent || '').includes('Event'));

    const states = {
      assistant: drawerOpen && panelTitle === 'RSI Command Assistant',
      alerts: drawerOpen && panelTitle === 'Live Alerts',
      intel: drawerOpen && (panelTitle === 'Afro-Eurasia Intel & Layers' || panelTitle === 'Strikes & Propaganda Watch'),
      draw: drawerOpen && panelTitle === 'Draw & Measure',
      latest: dlgOpen || (drawerOpen && panelTitle.includes('Event')),
      share: drawerOpen && panelTitle === 'Share map',
    };

    const toolsBtn = $('rsi-m-tools-btn');
    if (toolsBtn) {
      const anyActive = Object.values(states).some(Boolean);
      toolsBtn.dataset.activeTool = anyActive ? 'true' : 'false';
    }
    if (!pop) return;
    for (const [key, isOn] of Object.entries(states)) {
      const el = pop.querySelector(`[data-rmm-tool="${key}"]`);
      if (el) el.setAttribute('aria-pressed', String(isOn));
    }
  }

  function closeToolsPopover() {
    const pop = $('rsi-m-tools-pop');
    const btn = $('rsi-m-tools-btn');
    state.toolsOpen = false;
    if (pop) pop.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
    syncSheetChrome();
  }

  function openToolsPopover() {
    const pop = ensureToolsPopover();
    const btn = $('rsi-m-tools-btn');
    if (!pop) return;
    closeControlsPopover();
    syncChromeMetrics();
    syncToolsPopoverState();
    state.toolsOpen = true;
    pop.hidden = false;
    if (btn) btn.setAttribute('aria-expanded', 'true');
    syncSheetChrome();
  }

  function toggleToolsPopover() {
    if (state.toolsOpen) closeToolsPopover();
    else openToolsPopover();
  }

  function ensureToolsPopover() {
    let pop = $('rsi-m-tools-pop');
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'rsi-m-tools-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Intelligence tools');
    pop.hidden = true;
    pop.innerHTML = `
      <div class="rmm-pop-head">
        <span class="rmm-pop-title">Intelligence Tools</span>
        <button type="button" class="rmm-pop-close" id="rsi-tools-pop-close" aria-label="Close intelligence tools">×</button>
      </div>

      <button type="button" class="rmm-ai-hero" data-rmm-tool="assistant" aria-pressed="false">
        <span class="rmm-ai-hero-main">
          <span class="rmm-ai-hero-top">
            <span class="rmm-ai-hero-title"><span class="rmm-spark" aria-hidden="true">✦</span> RSI Command Assistant</span>
            <span class="rmm-ai-badge" aria-label="AI live">✦ AI</span>
          </span>
          <span class="rmm-ai-hero-sub">Ask AI · Briefings · Live Globe Control</span>
        </span>
        <span class="rmm-ai-hero-arrow" aria-hidden="true">→</span>
      </button>

      <div class="rmm-tools-list" role="group" aria-label="Map intelligence modules">
        <button type="button" class="rmm-tool-row" data-rmm-tool="alerts" aria-pressed="false">
          <span class="rmm-tool-row-ic" aria-hidden="true">◉</span>
          <span class="rmm-tool-row-body">
            <span class="rmm-tool-row-title">Alerts</span>
            <span class="rmm-tool-row-sub">Live OSINT Alerts &amp; 20m sync</span>
          </span>
          <span class="rmm-tool-row-chev" aria-hidden="true">›</span>
        </button>

        <button type="button" class="rmm-tool-row" data-rmm-tool="intel" aria-pressed="false">
          <span class="rmm-tool-row-ic" aria-hidden="true">◈</span>
          <span class="rmm-tool-row-body">
            <span class="rmm-tool-row-title">Intel</span>
            <span class="rmm-tool-row-sub">Atlas+ Strikes, Claims &amp; 222 Sources</span>
          </span>
          <span class="rmm-tool-row-chev" aria-hidden="true">›</span>
        </button>

        <button type="button" class="rmm-tool-row" data-rmm-tool="draw" aria-pressed="false">
          <span class="rmm-tool-row-ic" aria-hidden="true">⌖</span>
          <span class="rmm-tool-row-body">
            <span class="rmm-tool-row-title">Measure</span>
            <span class="rmm-tool-row-sub">Geodesic Distance &amp; Transit ETA</span>
          </span>
          <span class="rmm-tool-row-chev" aria-hidden="true">›</span>
        </button>

        <button type="button" class="rmm-tool-row" data-rmm-tool="latest" aria-pressed="false">
          <span class="rmm-tool-row-ic" aria-hidden="true">▤</span>
          <span class="rmm-tool-row-body">
            <span class="rmm-tool-row-title">Events</span>
            <span class="rmm-tool-row-sub">Verified Ledger &amp; Quick Filters</span>
          </span>
          <span class="rmm-tool-row-chev" aria-hidden="true">›</span>
        </button>

        <button type="button" class="rmm-tool-row" data-rmm-tool="share" aria-pressed="false">
          <span class="rmm-tool-row-ic" aria-hidden="true">↗</span>
          <span class="rmm-tool-row-body">
            <span class="rmm-tool-row-title">Share</span>
            <span class="rmm-tool-row-sub">Copy Deep Link &amp; View</span>
          </span>
          <span class="rmm-tool-row-chev" aria-hidden="true">›</span>
        </button>
      </div>
    `;

    pop.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.id === 'rsi-tools-pop-close') {
        closeToolsPopover();
        return;
      }
      const tool = btn.dataset.rmmTool;
      if (tool) {
        closeToolsPopover();
        if (tool === 'assistant') {
          if (window.Terminal?.panel) window.Terminal.panel('RSI Command Assistant', true);
          else clickOriginal('#assistant');
        } else if (tool === 'alerts') {
          clickOriginal('#alerts');
        } else if (tool === 'intel') {
          if (!clickOriginal('#gl-atlas-btn')) window.RSIGroundline?.open?.();
        } else if (tool === 'draw') {
          clickOriginal('#draw');
        } else if (tool === 'latest') {
          clickOriginal('#latest');
        } else if (tool === 'share') {
          clickOriginal('#share');
        }
        setTimeout(() => {
          syncToolsPopoverState();
          syncSheetChrome();
        }, 50);
      }
    });

    document.body.appendChild(pop);
    return pop;
  }

  // --- Map View & Display Popover (#rsi-m-controls-pop — View Controls Only) ---
  function syncControlsPopoverState() {
    const pop = $('rsi-m-controls-pop');
    if (!pop) return;
    const mirrorPressed = (popSel, origSel) => {
      const p = pop.querySelector(popSel);
      const o = document.querySelector(origSel);
      if (p && o) {
        p.setAttribute('aria-pressed', o.getAttribute('aria-pressed') === 'true' ? 'true' : 'false');
      }
    };
    mirrorPressed('[data-rmm-proj="0"]', '#workbar [data-projection="0"]');
    mirrorPressed('[data-rmm-proj="1"]', '#workbar [data-projection="1"]');
    mirrorPressed('[data-rmm-base="0"]', '#workbar [data-base="0"]');
    mirrorPressed('[data-rmm-base="1"]', '#workbar [data-base="1"]');
    mirrorPressed('[data-rmm-view="0"]', '#workbar [data-view="0"]');
    mirrorPressed('[data-rmm-view="1"]', '#workbar [data-view="1"]');
    mirrorPressed('[data-rmm-view="2"]', '#workbar [data-view="2"]');

    updateCleanViewUI();

    // Sync custom date pickers from hidden #fromDay / #toDay
    const origFrom = $('fromDay');
    const origTo = $('toDay');
    const popFrom = $('rsi-pop-from');
    const popTo = $('rsi-pop-to');
    if (origFrom && popFrom) {
      popFrom.min = origFrom.min || '2019-01-01';
      popFrom.max = origFrom.max || '';
      popFrom.value = origFrom.value || '';
    }
    if (origTo && popTo) {
      popTo.min = origTo.min || '2019-01-01';
      popTo.max = origTo.max || '';
      popTo.value = origTo.value || '';
    }
  }

  function closeControlsPopover() {
    const pop = $('rsi-m-controls-pop');
    const btn = $('rsi-m-controls-btn');
    state.controlsOpen = false;
    if (pop) pop.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
    syncSheetChrome();
  }

  function openControlsPopover() {
    const pop = ensureControlsPopover();
    const btn = $('rsi-m-controls-btn');
    if (!pop) return;
    closeToolsPopover();
    syncChromeMetrics();
    syncControlsPopoverState();
    state.controlsOpen = true;
    pop.hidden = false;
    if (btn) btn.setAttribute('aria-expanded', 'true');
    syncSheetChrome();
  }

  function toggleControlsPopover() {
    if (state.controlsOpen) closeControlsPopover();
    else openControlsPopover();
  }

  function ensureControlsPopover() {
    let pop = $('rsi-m-controls-pop');
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'rsi-m-controls-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Map view controls');
    pop.hidden = true;
    pop.innerHTML = `
      <div class="rmm-pop-head">
        <span class="rmm-pop-title">Map View &amp; Display</span>
        <button type="button" class="rmm-pop-close" id="rsi-pop-close" aria-label="Close view controls">×</button>
      </div>

      <div class="rmm-sec">
        <span class="rmm-sec-lbl">Map Density</span>
        <div class="rmm-seg" role="group" aria-label="Map density">
          <button type="button" data-rmm-clean="1" aria-pressed="false">Clean Map</button>
          <button type="button" data-rmm-clean="0" aria-pressed="true">Full Telemetry</button>
        </div>
        <p class="rmm-sec-hint">Clean Map hides overlapping flights &amp; minor pins while keeping borders, corridors &amp; major events sharp.</p>
      </div>

      <div class="rmm-sec">
        <span class="rmm-sec-lbl">Projection &amp; Basemap</span>
        <div class="rmm-seg" role="group" aria-label="Projection">
          <button type="button" data-rmm-proj="0" aria-pressed="true">3D Globe</button>
          <button type="button" data-rmm-proj="1" aria-pressed="false">2D Flat</button>
        </div>
        <div class="rmm-seg" role="group" aria-label="Basemap">
          <button type="button" data-rmm-base="0" aria-pressed="true">Vector</button>
          <button type="button" data-rmm-base="1" aria-pressed="false">Satellite</button>
        </div>
      </div>

      <div class="rmm-sec">
        <span class="rmm-sec-lbl">Workspace</span>
        <div class="rmm-seg" role="group" aria-label="Workspace view">
          <button type="button" data-rmm-view="0" aria-pressed="true">Atlas</button>
          <button type="button" data-rmm-view="1" aria-pressed="false">Graph</button>
          <button type="button" data-rmm-view="2" aria-pressed="false">Table</button>
        </div>
      </div>

      <div class="rmm-sec">
        <span class="rmm-sec-lbl">Custom UTC Date Range</span>
        <div class="rmm-dates-grid">
          <label class="rmm-date-field">From<input type="date" id="rsi-pop-from" aria-label="From UTC date"></label>
          <label class="rmm-date-field">To (UTC)<input type="date" id="rsi-pop-to" aria-label="To UTC date"></label>
        </div>
      </div>

      <div class="rmm-pop-foot">
        <button type="button" data-rmm-tool="ucdp">UCDP Archive</button>
        <a href="/methodology/#atlas">Sources &amp; Method ↗</a>
      </div>
    `;

    pop.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.id === 'rsi-pop-close') {
        closeControlsPopover();
        return;
      }
      if (btn.dataset.rmmClean != null) {
        setCleanView(btn.dataset.rmmClean === '1');
        syncControlsPopoverState();
        return;
      }
      if (btn.dataset.rmmProj != null) {
        clickOriginal(`#workbar [data-projection="${btn.dataset.rmmProj}"]`);
        setTimeout(syncControlsPopoverState, 40);
        return;
      }
      if (btn.dataset.rmmBase != null) {
        clickOriginal(`#workbar [data-base="${btn.dataset.rmmBase}"]`);
        setTimeout(syncControlsPopoverState, 40);
        return;
      }
      if (btn.dataset.rmmView != null) {
        dismissTransientChrome({ closeInspector: btn.dataset.rmmView !== '0' });
        clickOriginal(`#workbar [data-view="${btn.dataset.rmmView}"]`);
        setTimeout(syncControlsPopoverState, 40);
        return;
      }
      const tool = btn.dataset.rmmTool;
      if (tool === 'ucdp') {
        closeControlsPopover();
        clickOriginal('#gedInfo');
        setTimeout(syncSheetChrome, 50);
      }
    });

    const popFrom = pop.querySelector('#rsi-pop-from');
    const popTo = pop.querySelector('#rsi-pop-to');
    if (popFrom) {
      popFrom.addEventListener('change', () => {
        const orig = $('fromDay');
        if (orig) {
          orig.value = popFrom.value;
          orig.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }
    if (popTo) {
      popTo.addEventListener('change', () => {
        const orig = $('toDay');
        if (orig) {
          orig.value = popTo.value;
          orig.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }

    document.body.appendChild(pop);
    return pop;
  }

  // --- Top Map Bar Enhancement (Mobile 4-slot bar + Desktop Clean View & breathing room) ---
  function polishSelectLabels() {
    // Preserve exact full original names across mobile & desktop (zero abbreviations / zero information loss)
    const mode = $('mode');
    if (mode) {
      for (const opt of mode.options) {
        if (MODE_FULL_LABELS[opt.value]) opt.textContent = MODE_FULL_LABELS[opt.value];
      }
    }
    const THEATER_PRIORITY_ORDER = [
      ['maritime_red_sea', 'Red Sea Theater 7'],
      ['horn_substate_conflict', 'Eritrean Region 11'],
      ['nile_valley_corridor', 'Nile River Valley Corridor'],
      ['greater_arabian_peninsula', 'Greater Arabian Peninsula'],
      ['north_africa_sahara', 'North Africa & Saharan Corridor'],
      ['levant_eastern_med', 'Levant & Eastern Mediterranean'],
      ['macro39', '45-Country Macro'],
    ];
    const theater = $('theater');
    if (theater) {
      const currentVal = theater.value;
      const byVal = new Map();
      const extras = [];
      const orderVals = new Set(THEATER_PRIORITY_ORDER.map(([v]) => v));
      for (const opt of Array.from(theater.options)) {
        if (orderVals.has(opt.value)) byVal.set(opt.value, opt);
        else extras.push(opt);
      }
      const desired = [];
      for (const [val, label] of THEATER_PRIORITY_ORDER) {
        const opt = byVal.get(val);
        if (opt) {
          state.desktopTheaterLabels.set(val, label);
          if (opt.textContent !== label) opt.textContent = label;
          opt.setAttribute('aria-label', label);
          opt.title = label;
          desired.push(opt);
        }
      }
      for (const opt of extras) {
        if (!state.desktopTheaterLabels.has(opt.value)) {
          state.desktopTheaterLabels.set(opt.value, opt.getAttribute('aria-label') || opt.title || opt.textContent);
        } else {
          const orig = state.desktopTheaterLabels.get(opt.value);
          if (orig) opt.textContent = orig;
        }
        desired.push(opt);
      }
      const curOpts = Array.from(theater.options);
      const needsReorder = curOpts.length !== desired.length || desired.some((o, i) => curOpts[i] !== o);
      if (needsReorder) {
        const frag = document.createDocumentFragment();
        for (const opt of desired) frag.appendChild(opt);
        theater.appendChild(frag);
        if (currentVal) theater.value = currentVal;
      }
    }
    const allBtn = document.querySelector('#windows button[data-win="all"]');
    if (allBtn) {
      allBtn.textContent = 'All-Time';
    }
  }

  function enhanceWorkbar() {
    const bar = $('workbar');
    if (!bar) return;

    // 1. Mobile labeled "Deck" toggle button
    if (!$('rsi-m-deck-btn')) {
      const deckBtn = document.createElement('button');
      deckBtn.id = 'rsi-m-deck-btn';
      deckBtn.type = 'button';
      deckBtn.setAttribute('aria-controls', 'inspector');
      deckBtn.setAttribute('aria-label', 'Toggle Command Deck');
      deckBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 18 9 5 9-5"/></svg><span>Deck</span>';
      deckBtn.addEventListener('click', () => {
        const aside = $('inspector');
        if (!aside || aside.hidden) openSheet('half');
        else closeSheet(false);
      });
      bar.prepend(deckBtn);
    }

    // 2a. Mobile dedicated "Tools ▾" Intelligence Tools button
    if (!$('rsi-m-tools-btn')) {
      const toolsBtn = document.createElement('button');
      toolsBtn.id = 'rsi-m-tools-btn';
      toolsBtn.type = 'button';
      toolsBtn.setAttribute('aria-haspopup', 'dialog');
      toolsBtn.setAttribute('aria-expanded', 'false');
      toolsBtn.setAttribute('aria-controls', 'rsi-m-tools-pop');
      toolsBtn.setAttribute('aria-label', 'Open intelligence tools');
      toolsBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.35 7.15L21.5 12l-7.15 2.35L12 21.5l-2.35-7.15L2.5 12l7.15-2.85L12 2z"/></svg><span>Tools</span><span class="rmm-caret" aria-hidden="true">▾</span>';
      toolsBtn.addEventListener('click', e => {
        e.stopPropagation();
        toggleToolsPopover();
      });
      bar.appendChild(toolsBtn);
    }

    // 2b. Mobile "View" Map Controls trigger button (sliders icon)
    if (!$('rsi-m-controls-btn')) {
      const ctrlBtn = document.createElement('button');
      ctrlBtn.id = 'rsi-m-controls-btn';
      ctrlBtn.type = 'button';
      ctrlBtn.setAttribute('aria-haspopup', 'dialog');
      ctrlBtn.setAttribute('aria-expanded', 'false');
      ctrlBtn.setAttribute('aria-controls', 'rsi-m-controls-pop');
      ctrlBtn.setAttribute('aria-label', 'Open map view and display settings');
      ctrlBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="10" cy="18" r="2"/></svg><span>View</span>';
      ctrlBtn.addEventListener('click', e => {
        e.stopPropagation();
        toggleControlsPopover();
      });
      bar.appendChild(ctrlBtn);
    }

    // 2c. Highlight desktop #assistant with crisp Harbor Ink teal/cyan accent
    const assistantBtn = $('assistant');
    if (assistantBtn && !assistantBtn.dataset.rmmAiStyled) {
      assistantBtn.dataset.rmmAiStyled = '1';
      assistantBtn.innerHTML = '<span class="rmm-ai-spark" aria-hidden="true">✦</span> <span>AI Assistant</span>';
      assistantBtn.title = 'RSI Command Assistant — Ask AI, Briefings & Live Globe Control (Shift+A)';
    }

    // 3. Desktop 1-tap compact "✦ Clean" declutter toggle button
    if (!$('rsi-clean-view-btn')) {
      const cleanBtn = document.createElement('button');
      cleanBtn.id = 'rsi-clean-view-btn';
      cleanBtn.type = 'button';
      cleanBtn.setAttribute('aria-pressed', String(state.cleanView));
      cleanBtn.innerHTML = '<span aria-hidden="true">✦</span> Clean';
      cleanBtn.addEventListener('click', () => setCleanView(!state.cleanView));
      const theater = $('theater');
      if (theater && theater.parentNode === bar) bar.insertBefore(cleanBtn, theater);
      else bar.appendChild(cleanBtn);
      updateCleanViewUI();
    }

    // 4. Keep globe uninterrupted on mobile when switching Dimension via #mode while sheet is closed
    const mode = $('mode');
    if (mode && !mode.dataset.rmmModeBound) {
      mode.dataset.rmmModeBound = '1';
      mode.addEventListener('change', () => {
        const aside = $('inspector');
        const wasClosed = Boolean(aside && aside.hidden);
        if (isMobile() && wasClosed) {
          // orbital.js opens #inspector when switching to military/political; keep globe unobstructed if user was closed
          queueMicrotask(() => {
            if (isMobile() && wasClosed) closeSheet(true);
          });
          setTimeout(() => {
            if (isMobile() && wasClosed && aside && !aside.hidden) closeSheet(true);
          }, 30);
        }
        if (state.cleanView) {
          setTimeout(() => applyCleanViewToMap(getMap()), 100);
        }
      }, true);
    }

    // 5. Mark user interaction when user explicitly changes theater
    const theater = $('theater');
    if (theater && !theater.dataset.rmmTheaterBound) {
      theater.dataset.rmmTheaterBound = '1';
      theater.addEventListener('change', () => {
        state.userInteracted = true;
        if (state.cleanView) {
          setTimeout(() => applyCleanViewToMap(getMap()), 140);
        }
      });
    }

    ensureToolsPopover();
    ensureControlsPopover();
    syncToolsPopoverState();
    polishSelectLabels();
  }

  // --- Floating Actor Colors (#factions) -> Tiny Toggleable "Key" Chip on Mobile ---
  function enhanceFactionsKey() {
    const key = $('factions');
    if (!key) return;
    const summary = key.querySelector('summary');
    if (!summary) return;

    const renderSummary = () => {
      if (isMobile()) {
        summary.setAttribute('aria-label', key.open ? 'Close actor color key' : 'Open actor color key');
        summary.innerHTML = key.open
          ? '<span>Actor colors</span><span aria-hidden="true" style="opacity:.75">×</span>'
          : '<span class="rmm-key-dots" aria-hidden="true"><i style="background:#2DD4BF"></i><i style="background:#F59E0B"></i><i style="background:#EF4444"></i></span><span>Key</span>';
      } else {
        summary.removeAttribute('aria-label');
        summary.textContent = 'Actor colors';
      }
    };

    if (!key.dataset.rmmBound) {
      key.dataset.rmmBound = '1';
      // Auto-collapse on mobile (<= 860px) so the globe stays unobstructed
      if (isMobile()) {
        key.open = false;
      }
      key.addEventListener('toggle', renderSummary);
    }
    renderSummary();
  }

  // --- Observe #drawer, #workspace & #dialog so floating pill & Tools badge stay synced ---
  function observeSecondaryPanels() {
    for (const id of ['drawer', 'workspace']) {
      const node = $(id);
      if (!node || node.dataset.rmmObs) continue;
      node.dataset.rmmObs = '1';
      new MutationObserver(() => {
        syncSheetChrome();
        syncToolsPopoverState();
        if (state.controlsOpen) syncControlsPopoverState();
      }).observe(node, { attributes: true, attributeFilter: ['hidden'] });
    }
    const dlg = $('dialog');
    if (dlg && !dlg.dataset.rmmObs) {
      dlg.dataset.rmmObs = '1';
      new MutationObserver(() => {
        syncToolsPopoverState();
      }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
    }
  }

  // --- Cohesive Transient Chrome Cleanup (Zero Stuck Overlapping Panels) ---
  function dismissTransientChrome(opts = {}) {
    try { window.RSI_POPUP?.closeAll?.(); } catch {}
    try { window.RSI_GROUNDLINE?.clearCorridorHighlight?.(); } catch {}
    try {
      document.querySelectorAll('.maplibregl-popup').forEach(p => {
        const closeBtn = p.querySelector('.maplibregl-popup-close-button');
        if (closeBtn) closeBtn.click();
        else p.remove();
      });
    } catch {}
    if (state.toolsOpen) closeToolsPopover();
    if (state.controlsOpen) closeControlsPopover();
    const key = $('factions');
    if (isMobile() && key && key.open) key.open = false;
    if (opts.closeDrawer) {
      try { window.Terminal?.panel?.(''); } catch {}
    }
    if (opts.closeInspector && isMobile()) {
      const aside = $('inspector');
      if (aside && !aside.hidden) closeSheet(false);
    }
  }

  // --- Global Listeners (outside-click dismiss, Escape, resize, theme, telemetry) ---
  function bindGlobalListeners() {
    // Dismiss Tools/View popovers or open mobile Key chip on outside tap
    document.addEventListener('pointerdown', e => {
      if (state.toolsOpen) {
        if (!e.target.closest('#rsi-m-tools-pop, #rsi-m-tools-btn')) {
          closeToolsPopover();
        }
      }
      if (state.controlsOpen) {
        if (!e.target.closest('#rsi-m-controls-pop, #rsi-m-controls-btn')) {
          closeControlsPopover();
        }
      }
      const key = $('factions');
      if (isMobile() && key && key.open && !e.target.closest('#factions')) {
        key.open = false;
      }
      if (e.target.closest('#rsi-menu-btn')) {
        closeToolsPopover();
        closeControlsPopover();
      }
    });

    // Escape closes Tools/View popovers first, or mobile bottom sheet
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('dialog[open]')) return;
      if (state.toolsOpen) {
        closeToolsPopover();
        return;
      }
      if (state.controlsOpen) {
        closeControlsPopover();
        return;
      }
      const aside = $('inspector');
      if (isMobile() && aside && !aside.hidden) {
        closeSheet(false);
      }
    });

    // Re-apply Clean View & dismiss overlapping chrome on view/dimension/theater/time transitions
    document.addEventListener('click', e => {
      if (e.target.closest('#plus, #minus, #reset')) {
        state.userInteracted = true;
      }
      if (e.target.closest('#workbar [data-view]')) {
        const viewBtn = e.target.closest('#workbar [data-view]');
        dismissTransientChrome({ closeDrawer: true, closeInspector: viewBtn?.dataset?.view !== '0' });
      }
      if (e.target.closest('[data-dim]')) {
        dismissTransientChrome({ closeDrawer: true, closeInspector: isMobile() });
      }
      if (e.target.closest('#windows button, #latestDay')) {
        if (isMobile()) dismissTransientChrome({ closeDrawer: false, closeInspector: false });
      }
      if (state.cleanView && e.target.closest('[data-dim], [data-ctrl], #toggleCaution, #windows button, #latestDay, .layer-row input')) {
        setTimeout(() => applyCleanViewToMap(getMap()), 110);
      }
      if (state.controlsOpen && e.target.closest('#workbar')) {
        setTimeout(syncControlsPopoverState, 50);
      }
      if (state.toolsOpen && e.target.closest('#workbar')) {
        setTimeout(syncToolsPopoverState, 50);
      }
    });

    document.addEventListener('change', e => {
      if (e.target && (e.target.id === 'theater' || e.target.id === 'mode')) {
        dismissTransientChrome({ closeDrawer: true, closeInspector: isMobile() });
      }
    });

    // Responsive transitions & TikTok WebView dynamic viewport resize
    let resizeTimer = 0;
    const onViewportChange = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        syncChromeMetrics();
        polishSelectLabels();
        enhanceFactionsKey();
        if (!isMobile()) {
          closeToolsPopover();
          closeControlsPopover();
          const aside = $('inspector');
          if (aside) {
            aside.classList.remove('rsi-sheet-offscreen', 'rsi-sheet-dragging');
            aside.style.transform = '';
          }
        }
        syncSheetChrome();
        try { getMap()?.resize?.(); } catch {}
      }, 80);
    };

    window.addEventListener('resize', onViewportChange);
    window.addEventListener('orientationchange', onViewportChange);
    window.visualViewport?.addEventListener('resize', onViewportChange);
    mqMobile.addEventListener?.('change', () => {
      const key = $('factions');
      if (isMobile() && key) key.open = false;
      onViewportChange();
    });

    // Re-enforce Clean View on telemetry or theme swaps
    const reSyncMap = () => {
      if (state.cleanView) {
        setTimeout(() => applyCleanViewToMap(getMap()), 180);
        setTimeout(() => applyCleanViewToMap(getMap()), 800);
      }
      syncChromeMetrics();
    };
    window.addEventListener('rsi:telemetry', reSyncMap);
    window.addEventListener('rsi:themechange', reSyncMap);

    // Observe header & workbar size changes directly
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => syncChromeMetrics());
      const hdr = document.querySelector('.rsi-header');
      const bar = $('workbar');
      if (hdr) ro.observe(hdr);
      if (bar) ro.observe(bar);
    }
  }

  // --- Idempotent Boot & Readiness Loop ---
  function enhanceAll() {
    ensureViewportFitCover();
    injectStyles();
    enhanceWorkbar();
    mountBottomSheetChrome();
    enhanceFactionsKey();
    observeSecondaryPanels();
    wrapGroundlineSync();
    bindMapInstance();
    syncChromeMetrics();
  }

  function ensureIntelToolsProLoaded() {
    if (window.__rsiIntelToolsProInit) return;
    const base = document.body?.dataset?.web || '/web/';
    const src = (base.endsWith('/') ? base : base + '/') + 'js/rsi-intel-tools-pro.js';
    if (document.querySelector(`script[src="${src}"],script[data-rsi-module="intel-tools-pro"]`)) return;
    const s = document.createElement('script');
    s.src = src;
    s.defer = true;
    s.async = true;
    s.dataset.rsiModule = 'intel-tools-pro';
    (document.head || document.documentElement).appendChild(s);
  }

  function boot() {
    ensureIntelToolsProLoaded();
    enhanceAll();
    bindGlobalListeners();

    // Observe body/stage briefly for async script injections (#workbar, #factions, #gl-atlas-btn)
    const obs = new MutationObserver(() => {
      const now = Date.now();
      if (now - state.lastLayoutSync < 80) return;
      state.lastLayoutSync = now;
      enhanceAll();
    });
    if (document.body) obs.observe(document.body, { childList: true });
    const stage = $('stage');
    if (stage) obs.observe(stage, { childList: true });

    let ticks = 0;
    const poll = setInterval(() => {
      ticks += 1;
      enhanceAll();
      const ready = Boolean(
        $('rsi-m-deck-btn') &&
        $('rsi-m-tools-btn') &&
        $('rsi-m-controls-btn') &&
        $('rsi-m-deck-pill') &&
        $('factions')?.dataset.rmmBound &&
        state.boundMap &&
        (state.framedMobileOnce || !isMobile())
      );
      if (ready || ticks >= 75) {
        clearInterval(poll);
        setTimeout(() => obs.disconnect(), 2500);
      }
    }, 160);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  window.RSIMobileMap = {
    isMobile,
    isCleanView: () => state.cleanView,
    setCleanView,
    openSheet,
    closeSheet,
    setSheetSnap,
    toggleTools: toggleToolsPopover,
    toggleControls: toggleControlsPopover,
    sync: enhanceAll,
  };
})();
