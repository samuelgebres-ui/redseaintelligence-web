'use strict';
/* Red Sea Intelligence — Intelligence Tools Pro Engine for /map/
 * Harbor Ink Brand Kit (Dark #0B0F14/#111827/#2DD4BF/#AE3929 & Light #FBF9F6/#1C1917/#0F675F/#AE3929)
 *
 * Non-destructively supercharges /map/ intelligence drawers & modals via lightweight MutationObservers:
 *  1. Live Alerts (#panelName === 'Live Alerts'): Harbor Ink toolbar with live search, quick filter chips
 *     (All · Critical · Strikes · Maritime · Displacement), live 20m sync cadence pill & Ask AI jump button.
 *  2. Draw & Measure (#panelName === 'Draw & Measure'): Live Geodesic Range & Transit ETA Strip
 *     (km · nm · mi + Commercial Tanker 14 kt, Fast Naval Craft 35 kt, Shahed-136 OWA-UAV 185 km/h,
 *     Subsonic Cruise Missile 850 km/h, Ballistic Trajectory Mach 6 / 7,350 km/h) + theater presets.
 *  3. Events (#latest dialog & Events drawer): Live search + category quick-filter chips
 *     (All · Verified · Strikes · Maritime · Claims) filtering visible event rows non-destructively.
 *  4. Intel (Atlas+ drawer & #gl-atlas-modal): 100% mobile-responsive layout (max-width calc(100vw - 16px),
 *     max-height 84dvh, touch-scrollable, 16px inputs, 0 clipped tabs) + quick Ask AI Assistant jump bar.
 */
(() => {
  if (window.__rsiIntelToolsProInit) return;
  const isMapDeck = () =>
    Boolean(document.body?.classList.contains('deck') && !document.body.classList.contains('embed')) ||
    /^\/map(?:\/|$)/.test(location.pathname);
  if (!isMapDeck()) return;
  window.__rsiIntelToolsProInit = true;

  const $ = id => document.getElementById(id);

  // --- Geodesic Unit Conversion & Tactical Transit ETA Physics ---
  const KM_PER_NM = 1.852;
  const KM_PER_MI = 1.609344;

  const TRANSIT_PROFILES = [
    {
      id: 'tanker',
      name: 'Commercial Tanker',
      speedLabel: '14 kt',
      kmh: 14 * KM_PER_NM, // 25.928 km/h
      tier: 'maritime',
    },
    {
      id: 'naval',
      name: 'Fast Naval Craft',
      speedLabel: '35 kt',
      kmh: 35 * KM_PER_NM, // 64.82 km/h
      tier: 'maritime',
    },
    {
      id: 'shahed',
      name: 'Shahed-136 OWA-UAV',
      speedLabel: '185 km/h',
      kmh: 185,
      tier: 'air',
    },
    {
      id: 'cruise',
      name: 'Subsonic Cruise Missile',
      speedLabel: '850 km/h',
      kmh: 850,
      tier: 'missile',
    },
    {
      id: 'ballistic',
      name: 'Ballistic Trajectory',
      speedLabel: 'Mach 6 · 7,350 km/h',
      kmh: 7350,
      tier: 'ballistic',
    },
  ];

  const RANGE_PRESETS = [
    { label: 'Bab el-Mandeb', km: 30 },
    { label: 'Port Sudan–Jeddah', km: 295 },
    { label: 'Hudaydah–Eilat', km: 1680 },
    { label: 'Suez–Aden', km: 2420 },
  ];

  function formatDuration(hours) {
    if (!Number.isFinite(hours) || hours <= 0) return '—';
    const totalSec = Math.max(1, Math.round(hours * 3600));
    if (totalSec < 60) return `${totalSec}s`;
    if (totalSec < 3600) {
      const m = Math.floor(totalSec / 60);
      const s = totalSec % 60;
      return s > 0 ? `${m}m ${s}s` : `${m}m`;
    }
    if (totalSec < 86400) {
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    return h > 0 ? `${d}d ${h}h` : `${d}d`;
  }

  function computeTransitETAs(km) {
    const valid = Number.isFinite(km) && km > 0;
    return {
      km: valid ? km : 0,
      nm: valid ? km / KM_PER_NM : 0,
      mi: valid ? km / KM_PER_MI : 0,
      profiles: TRANSIT_PROFILES.map(p => ({
        ...p,
        hours: valid ? km / p.kmh : 0,
        eta: valid ? formatDuration(km / p.kmh) : '—',
      })),
    };
  }

  function fmtNum(n, digits = 1) {
    if (!Number.isFinite(n) || n <= 0) return '0.0';
    return n >= 1000
      ? n.toLocaleString('en-US', { maximumFractionDigits: 1 })
      : n.toFixed(n < 10 ? 2 : digits);
  }

  // --- Shared Category Classifiers (Alerts & Events) ---
  const RX_CRITICAL = /\b(severe|critical|urgent|warning|advisory|killed|fatal|missile|ballistic|airstrike|strike|explosion|attack|hostile|seized|hijack|sunk|ukmto|marad|alert|emergency|clash|intercept)\b/i;
  const RX_STRIKES = /\b(strike|airstrike|missile|ballistic|drone|uav|owa|loitering|shelling|artillery|rocket|bomb|explosion|blast|kinetic|intercept|radar|air defense|raid|attack|sortie|fire)\b/i;
  const RX_MARITIME = /\b(maritime|vessel|ship|tanker|bulk carrier|container|cargo|port|strait|red sea|gulf of aden|aden|bab el-mandeb|mandeb|suez|ukmto|marad|ais|navy|naval|warship|frigate|destroyer|chokepoint|hudaydah|berbera|djibouti|massawa|assab|jeddah|port sudan|sea)\b/i;
  const RX_DISPLACEMENT = /\b(displace|displacement|refugee|idp|idps|humanitarian|famine|food insecurity|camp|evacuat|migration|migrant|civilian|unhcr|ocha|wfp|shelter|asylum|border crossing|aid convoy|relief)\b/i;
  const RX_VERIFIED = /\b(verified_multi_source|verified)\b/i;
  const RX_CLAIMS = /\b(single_source|unverified|quarantined|claim|ghost|attributed|propaganda|alleged|unconfirmed|treat with caution)\b/i;

  function matchesAlertChip(text, chip) {
    if (chip === 'all') return true;
    if (chip === 'critical') return RX_CRITICAL.test(text);
    if (chip === 'strikes') return RX_STRIKES.test(text);
    if (chip === 'maritime') return RX_MARITIME.test(text);
    if (chip === 'displacement') return RX_DISPLACEMENT.test(text);
    return true;
  }

  function matchesEventChip(text, chip, isWire) {
    if (chip === 'all') return true;
    if (chip === 'verified') return !isWire && RX_VERIFIED.test(text) && !RX_CLAIMS.test(text);
    if (chip === 'strikes') return RX_STRIKES.test(text);
    if (chip === 'maritime') return RX_MARITIME.test(text);
    if (chip === 'claims') return isWire || RX_CLAIMS.test(text);
    return true;
  }

  // --- Shared Bridge to RSI Command Assistant ---
  function openAssistantWithPrompt(promptText) {
    const dlg = $('dialog');
    if (dlg && dlg.open) {
      try { dlg.close(); } catch {}
    }
    try {
      if (window.Terminal?.panel) {
        window.Terminal.panel('RSI Command Assistant', true);
      } else {
        $('assistant')?.click();
      }
    } catch {
      $('assistant')?.click();
    }
    setTimeout(() => {
      const inp = $('ask');
      if (inp) {
        if (promptText) {
          inp.value = promptText;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        }
        inp.focus();
      }
    }, 60);
  }

  function getLiveSyncStamp() {
    try {
      const newest = window.RSILive?.newest?.();
      if (newest) {
        const d = new Date(newest);
        if (!Number.isNaN(d.getTime())) {
          return d.toISOString().slice(11, 16) + 'Z';
        }
      }
    } catch {}
    return new Date().toISOString().slice(11, 16) + 'Z';
  }

  // --- Persistent UI State ---
  const uiState = {
    alertsQuery: '',
    alertsChip: 'all',
    eventsQuery: '',
    eventsChip: 'all',
    manualKm: 0,
    lastLiveKm: 0,
    lastBearing: '',
    mutating: false,
    noticesObserver: null,
    outputObserver: null,
  };

  // --- Scoped Harbor Ink Pro Styles (Dark & Light Parity + Mobile Modal Safety) ---
  function injectStyles() {
    if ($('rsi-intel-tools-pro-css')) return;
    const style = document.createElement('style');
    style.id = 'rsi-intel-tools-pro-css';
    style.textContent = `
/* === RSI Intelligence Tools Pro — Harbor Ink Dark & Light === */
:root, :root[data-theme="dark"] {
  --rtp-bg: #0B0F14;
  --rtp-surface: #111827;
  --rtp-elevated: #172030;
  --rtp-ink: #F1F5F9;
  --rtp-mute: #94A3B8;
  --rtp-border: #233041;
  --rtp-border-strong: rgba(45, 212, 191, 0.38);
  --rtp-teal: #2DD4BF;
  --rtp-teal-ink: #0B0F14;
  --rtp-teal-soft: rgba(45, 212, 191, 0.14);
  --rtp-oxide: #AE3929;
  --rtp-oxide-soft: rgba(174, 57, 41, 0.22);
  --rtp-amber: #F59E0B;
}
:root[data-theme="light"] {
  --rtp-bg: #FBF9F6;
  --rtp-surface: #FFFFFF;
  --rtp-elevated: #F2EDE6;
  --rtp-ink: #1C1917;
  --rtp-mute: #5D5651;
  --rtp-border: #CFC7BD;
  --rtp-border-strong: rgba(15, 103, 95, 0.42);
  --rtp-teal: #0F675F;
  --rtp-teal-ink: #FBF9F6;
  --rtp-teal-soft: rgba(15, 103, 95, 0.12);
  --rtp-oxide: #AE3929;
  --rtp-oxide-soft: rgba(174, 57, 41, 0.14);
  --rtp-amber: #B45309;
}

.rtp-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  margin-bottom: 10px;
  border-radius: 10px;
  border: 1px solid var(--rtp-border);
  background: var(--rtp-elevated);
  color: var(--rtp-ink);
}
.rtp-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.rtp-cadence {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 999px;
  background: var(--rtp-teal-soft);
  border: 1px solid var(--rtp-border-strong);
  color: var(--rtp-teal);
  font: 700 10px/1 var(--fm, monospace);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.rtp-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--rtp-teal);
  box-shadow: 0 0 0 3px rgba(45, 212, 191, 0.25);
  flex: none;
}
.rtp-ai-btn {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 32px !important;
  height: 32px !important;
  padding: 0 10px !important;
  border-radius: 7px !important;
  border: 1px solid var(--rtp-border-strong) !important;
  background: var(--rtp-teal-soft) !important;
  color: var(--rtp-teal) !important;
  font: 700 11px/1 var(--fu, sans-serif) !important;
  text-transform: none !important;
  letter-spacing: 0.01em;
  white-space: nowrap;
  cursor: pointer;
}
.rtp-ai-btn:hover {
  background: var(--rtp-teal) !important;
  color: var(--rtp-teal-ink) !important;
  border-color: var(--rtp-teal) !important;
}
.rtp-search-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
}
.rtp-search {
  flex: 1 1 auto;
  min-width: 0 !important;
  width: 100%;
  margin: 0 !important;
  min-height: 36px !important;
  height: 36px !important;
  padding: 6px 10px !important;
  border-radius: 8px !important;
  border: 1px solid var(--rtp-border) !important;
  background: var(--rtp-surface) !important;
  color: var(--rtp-ink) !important;
  font: 500 13px/1.2 var(--fu, sans-serif) !important;
}
.rtp-search:focus {
  outline: none;
  border-color: var(--rtp-teal) !important;
}
.rtp-count {
  flex: none;
  font: 600 10px/1 var(--fm, monospace);
  color: var(--rtp-mute);
  white-space: nowrap;
}
.rtp-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.rtp-chip {
  display: inline-flex !important;
  align-items: center;
  gap: 4px;
  min-height: 30px !important;
  height: 30px !important;
  min-width: 0 !important;
  padding: 0 8px !important;
  border-radius: 999px !important;
  border: 1px solid var(--rtp-border) !important;
  background: var(--rtp-surface) !important;
  color: var(--rtp-mute) !important;
  font: 600 11px/1 var(--fu, sans-serif) !important;
  text-transform: none !important;
  white-space: nowrap;
  cursor: pointer;
}
.rtp-chip span {
  font: 600 9.5px/1 var(--fm, monospace);
  opacity: 0.78;
}
.rtp-chip[aria-pressed="true"] {
  background: var(--rtp-teal) !important;
  color: var(--rtp-teal-ink) !important;
  border-color: var(--rtp-teal) !important;
  font-weight: 700 !important;
}
.rtp-chip[aria-pressed="true"] span {
  opacity: 0.92;
}
.rtp-empty {
  padding: 12px;
  border-radius: 8px;
  border: 1px dashed var(--rtp-border);
  background: var(--rtp-surface);
  color: var(--rtp-mute);
  font: 500 12px/1.4 var(--fu, sans-serif);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 6px;
}
.rtp-empty[hidden] {
  display: none !important;
}
.rtp-reset-btn {
  min-height: 30px !important;
  height: 30px !important;
  padding: 0 9px !important;
  border-radius: 6px !important;
  border: 1px solid var(--rtp-border-strong) !important;
  background: var(--rtp-teal-soft) !important;
  color: var(--rtp-teal) !important;
  font: 700 11px/1 var(--fu, sans-serif) !important;
  text-transform: none !important;
  white-space: nowrap;
}

/* Suppress duplicate plain sync stamp when Live Alerts Pro bar is mounted */
#bodyPanel:has(#rsi-pro-alerts-bar) .rsi-sync-stamp {
  display: none !important;
}

/* --- Measure Geodesic Range & Transit ETA Strip --- */
#rsi-pro-measure-eta {
  margin: 10px 0;
}
.rtp-sec-title {
  font: 700 10.5px/1.1 var(--fm, monospace);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--rtp-teal);
}
.rtp-live-badge {
  padding: 2px 6px;
  border-radius: 999px;
  font: 700 9.5px/1.1 var(--fm, monospace);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: var(--rtp-surface);
  border: 1px solid var(--rtp-border);
  color: var(--rtp-mute);
}
.rtp-live-badge[data-live="true"] {
  background: var(--rtp-teal-soft);
  border-color: var(--rtp-border-strong);
  color: var(--rtp-teal);
}
.rtp-units-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}
.rtp-unit-box {
  padding: 7px 8px;
  border-radius: 8px;
  border: 1px solid var(--rtp-border);
  background: var(--rtp-surface);
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.rtp-unit-lbl {
  font: 600 9.5px/1 var(--fm, monospace);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--rtp-mute);
}
.rtp-unit-val {
  font: 700 13.5px/1.15 var(--fm, monospace);
  color: var(--rtp-ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rtp-eta-table {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.rtp-eta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 7px;
  border: 1px solid var(--rtp-border);
  background: var(--rtp-surface);
}
.rtp-eta-meta {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.rtp-eta-name {
  font: 600 11.5px/1.2 var(--fu, sans-serif);
  color: var(--rtp-ink);
}
.rtp-eta-spd {
  font: 500 10px/1.1 var(--fm, monospace);
  color: var(--rtp-mute);
}
.rtp-eta-val {
  font: 700 12.5px/1 var(--fm, monospace);
  font-variant-numeric: tabular-nums;
  color: var(--rtp-teal);
  white-space: nowrap;
}
.rtp-eta-row[data-tier="ballistic"] .rtp-eta-val {
  color: var(--rtp-oxide);
}
.rtp-eta-row[data-tier="missile"] .rtp-eta-val {
  color: var(--rtp-amber);
}
.rtp-manual-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.rtp-manual-row label {
  font: 600 10.5px/1 var(--fm, monospace);
  color: var(--rtp-mute);
  white-space: nowrap;
}
.rtp-manual-input {
  width: 96px !important;
  min-width: 0 !important;
  margin: 0 !important;
  height: 32px !important;
  min-height: 32px !important;
  padding: 4px 8px !important;
  border-radius: 7px !important;
  border: 1px solid var(--rtp-border) !important;
  background: var(--rtp-surface) !important;
  color: var(--rtp-ink) !important;
  font: 600 12px/1 var(--fm, monospace) !important;
}
.rtp-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.rtp-preset-btn {
  min-height: 28px !important;
  height: 28px !important;
  min-width: 0 !important;
  padding: 0 7px !important;
  border-radius: 6px !important;
  border: 1px solid var(--rtp-border) !important;
  background: var(--rtp-surface) !important;
  color: var(--rtp-mute) !important;
  font: 600 10px/1 var(--fm, monospace) !important;
  text-transform: none !important;
  cursor: pointer;
}
.rtp-preset-btn:hover {
  border-color: var(--rtp-teal) !important;
  color: var(--rtp-teal) !important;
}

/* --- Intel Quick Bar --- */
.rtp-intel-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.rtp-intel-jump {
  min-height: 30px !important;
  height: 30px !important;
  min-width: 0 !important;
  padding: 0 8px !important;
  border-radius: 7px !important;
  border: 1px solid var(--rtp-border) !important;
  background: var(--rtp-surface) !important;
  color: var(--rtp-ink) !important;
  font: 600 11px/1 var(--fu, sans-serif) !important;
  text-transform: none !important;
  cursor: pointer;
}
.rtp-intel-jump:hover {
  border-color: var(--rtp-teal) !important;
  color: var(--rtp-teal) !important;
}

/* --- 100% Mobile-Responsive Modals & Intel Drawers (<= 860px) --- */
@media (max-width: 860px) {
  body.deck:not(.embed) #gl-atlas-modal,
  body.deck:not(.embed) dialog#dialog {
    width: calc(100vw - 16px) !important;
    max-width: calc(100vw - 16px) !important;
    max-height: 84vh !important;
    max-height: 84dvh !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    -webkit-overflow-scrolling: touch !important;
    overscroll-behavior: contain !important;
    border-radius: 14px !important;
    padding: 12px 14px !important;
    margin: auto !important;
    box-sizing: border-box !important;
    background: var(--rtp-surface) !important;
    color: var(--rtp-ink) !important;
    border: 1px solid var(--rtp-border) !important;
  }
  body.deck:not(.embed) #gl-atlas-modal *,
  body.deck:not(.embed) dialog#dialog *,
  body.deck:not(.embed) #drawer * {
    max-width: 100%;
    box-sizing: border-box;
  }
  body.deck:not(.embed) #gl-atlas-modal input,
  body.deck:not(.embed) #gl-atlas-modal select,
  body.deck:not(.embed) #gl-atlas-modal textarea,
  body.deck:not(.embed) dialog#dialog input,
  body.deck:not(.embed) dialog#dialog select,
  body.deck:not(.embed) #drawer input[type="search"],
  body.deck:not(.embed) #drawer input[type="text"],
  body.deck:not(.embed) #drawer input[type="number"],
  body.deck:not(.embed) #drawer select {
    font-size: 16px !important;
  }
  body.deck:not(.embed) #drawer .seg-toggle,
  body.deck:not(.embed) #gl-atlas-modal .seg-toggle {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 5px !important;
  }
  body.deck:not(.embed) #drawer .seg-toggle button,
  body.deck:not(.embed) #gl-atlas-modal .seg-toggle button {
    min-height: 36px !important;
    min-width: 0 !important;
    padding: 6px 6px !important;
    font-size: 11.5px !important;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  body.deck:not(.embed) #drawer .filter-pills,
  body.deck:not(.embed) #gl-atlas-modal .filter-pills,
  body.deck:not(.embed) dialog#dialog .filter-pills {
    display: flex !important;
    flex-wrap: wrap !important;
    gap: 5px !important;
  }
  body.deck:not(.embed) #drawer .kpi-grid,
  body.deck:not(.embed) #gl-atlas-modal .kpi-grid {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 6px !important;
  }
  body.deck:not(.embed) #drawer .kpi-box,
  body.deck:not(.embed) #gl-atlas-modal .kpi-box {
    min-width: 0 !important;
    overflow-wrap: anywhere !important;
  }
  body.deck:not(.embed) dialog#dialog > .row {
    position: sticky;
    top: -12px;
    background: var(--rtp-surface);
    padding: 8px 0;
    margin: -4px 0 8px;
    border-bottom: 1px solid var(--rtp-border);
    z-index: 2;
  }
  body.deck:not(.embed) dialog#dialog #dismiss {
    width: 38px !important;
    height: 38px !important;
    min-width: 38px !important;
    min-height: 38px !important;
    padding: 0 !important;
    border-radius: 9px !important;
  }
}
`;
    (document.head || document.documentElement).appendChild(style);
  }

  // --- 1. Live Alerts Pro Enhancement ---
  function applyAlertsFilter(bodyPanel) {
    const notices = bodyPanel.querySelector('#notices');
    const bar = bodyPanel.querySelector('#rsi-pro-alerts-bar');
    if (!notices || !bar) return;

    const cards = [...notices.querySelectorAll('.notice')];
    const q = uiState.alertsQuery.trim().toLowerCase();
    const chip = uiState.alertsChip;

    // Update live chip counts based on current search term across all rendered cards
    const counts = { all: 0, critical: 0, strikes: 0, maritime: 0, displacement: 0 };
    let shown = 0;

    for (const card of cards) {
      const txt = (card.textContent || '').replace(/\s+/g, ' ');
      const qMatch = !q || txt.toLowerCase().includes(q);
      if (qMatch) {
        counts.all += 1;
        if (matchesAlertChip(txt, 'critical')) counts.critical += 1;
        if (matchesAlertChip(txt, 'strikes')) counts.strikes += 1;
        if (matchesAlertChip(txt, 'maritime')) counts.maritime += 1;
        if (matchesAlertChip(txt, 'displacement')) counts.displacement += 1;
      }
      const visible = qMatch && matchesAlertChip(txt, chip);
      card.hidden = !visible;
      if (visible) shown += 1;
    }

    for (const btn of bar.querySelectorAll('[data-rtp-achip]')) {
      const k = btn.dataset.rtpAchip;
      btn.setAttribute('aria-pressed', String(k === chip));
      const badge = btn.querySelector('span');
      if (badge) badge.textContent = String(counts[k] ?? 0);
    }

    const cntEl = bar.querySelector('#rsi-pro-alerts-count');
    if (cntEl) {
      cntEl.textContent = cards.length ? `${shown} / ${cards.length}` : '0';
    }

    let empty = bodyPanel.querySelector('#rsi-pro-alerts-empty');
    if (!empty) {
      empty = document.createElement('div');
      empty.id = 'rsi-pro-alerts-empty';
      empty.className = 'rtp-empty';
      empty.hidden = true;
      empty.innerHTML =
        '<span>No alerts match this filter.</span><button type="button" class="rtp-reset-btn">Reset Filters</button>';
      empty.querySelector('button').onclick = () => {
        uiState.alertsQuery = '';
        uiState.alertsChip = 'all';
        const inp = bar.querySelector('#rsi-pro-alerts-q');
        if (inp) inp.value = '';
        applyAlertsFilter(bodyPanel);
      };
      notices.after(empty);
    }
    empty.hidden = !(cards.length > 0 && shown === 0);
  }

  function enhanceAlerts(bodyPanel) {
    if (!bodyPanel || bodyPanel.querySelector('#rsi-pro-alerts-bar')) {
      if (bodyPanel?.querySelector('#rsi-pro-alerts-bar')) applyAlertsFilter(bodyPanel);
      return;
    }
    uiState.mutating = true;
    try {
      const bar = document.createElement('div');
      bar.id = 'rsi-pro-alerts-bar';
      bar.className = 'rtp-card';
      const stamp = getLiveSyncStamp();
      bar.innerHTML = `
        <div class="rtp-row">
          <span class="rtp-cadence"><span class="rtp-dot" aria-hidden="true"></span>20m Sync · ${stamp}</span>
          <button type="button" class="rtp-ai-btn" id="rsi-pro-alerts-ai">✦ Ask AI about Alerts →</button>
        </div>
        <div class="rtp-search-wrap">
          <input type="search" id="rsi-pro-alerts-q" class="rtp-search" placeholder="Filter live alerts, actors, ports…" aria-label="Filter live alerts">
          <span class="rtp-count" id="rsi-pro-alerts-count"></span>
        </div>
        <div class="rtp-chips" role="group" aria-label="Quick alert category filters">
          <button type="button" class="rtp-chip" data-rtp-achip="all" aria-pressed="true">All <span>0</span></button>
          <button type="button" class="rtp-chip" data-rtp-achip="critical" aria-pressed="false">Critical <span>0</span></button>
          <button type="button" class="rtp-chip" data-rtp-achip="strikes" aria-pressed="false">Strikes <span>0</span></button>
          <button type="button" class="rtp-chip" data-rtp-achip="maritime" aria-pressed="false">Maritime <span>0</span></button>
          <button type="button" class="rtp-chip" data-rtp-achip="displacement" aria-pressed="false">Displacement <span>0</span></button>
        </div>
      `;

      const qInput = bar.querySelector('#rsi-pro-alerts-q');
      qInput.value = uiState.alertsQuery;
      qInput.addEventListener('input', () => {
        uiState.alertsQuery = qInput.value;
        applyAlertsFilter(bodyPanel);
      });

      bar.querySelector('.rtp-chips').addEventListener('click', e => {
        const b = e.target.closest('[data-rtp-achip]');
        if (!b) return;
        e.stopPropagation();
        uiState.alertsChip = b.dataset.rtpAchip;
        applyAlertsFilter(bodyPanel);
      });

      bar.querySelector('#rsi-pro-alerts-ai').addEventListener('click', e => {
        e.stopPropagation();
        const scopeChip = uiState.alertsChip !== 'all' ? ` focusing on ${uiState.alertsChip} alerts` : '';
        openAssistantWithPrompt(`Summarize active MARAD, UKMTO, and live OSINT alerts in the current view${scopeChip}.`);
      });

      bodyPanel.prepend(bar);

      // Re-apply filters whenever rsi-terminal.js re-renders #notices (tab clicks, source select, etc.)
      if (uiState.noticesObserver) {
        uiState.noticesObserver.disconnect();
        uiState.noticesObserver = null;
      }
      const notices = bodyPanel.querySelector('#notices');
      if (notices) {
        uiState.noticesObserver = new MutationObserver(() => {
          if (uiState.mutating) return;
          applyAlertsFilter(bodyPanel);
        });
        uiState.noticesObserver.observe(notices, { childList: true });
      }

      applyAlertsFilter(bodyPanel);
    } finally {
      uiState.mutating = false;
    }
  }

  // --- 2. Draw & Measure Pro Enhancement (Geodesic Range & Transit ETA Strip) ---
  function parseDistanceFromOutput(outputEl) {
    const txt = (outputEl?.textContent || '').trim();
    // Match linear km (exclude km² area measurements)
    const kmMatch = txt.match(/([\d,.]+)\s*km(?!\s*²|\^2)/i);
    const bearingMatch = txt.match(/([\d.]+)\s*°/);
    const km = kmMatch ? Number(kmMatch[1].replace(/,/g, '')) : 0;
    return {
      km: Number.isFinite(km) && km > 0 ? km : 0,
      bearing: bearingMatch ? `${bearingMatch[1]}°` : '',
    };
  }

  function renderMeasureStrip(strip, km, isLive, bearing) {
    const data = computeTransitETAs(km);
    const badge = strip.querySelector('#rsi-pro-measure-badge');
    if (badge) {
      badge.dataset.live = String(Boolean(isLive && km > 0));
      badge.textContent = isLive && km > 0
        ? (bearing ? `LIVE MAP · ${bearing}` : 'LIVE MAP')
        : (km > 0 ? 'PRESET / CALC' : 'DRAW OR ENTER KM');
    }
    const kmEl = strip.querySelector('#rsi-pro-u-km');
    const nmEl = strip.querySelector('#rsi-pro-u-nm');
    const miEl = strip.querySelector('#rsi-pro-u-mi');
    if (kmEl) kmEl.textContent = data.km > 0 ? `${fmtNum(data.km)} km` : '—';
    if (nmEl) nmEl.textContent = data.nm > 0 ? `${fmtNum(data.nm)} nm` : '—';
    if (miEl) miEl.textContent = data.mi > 0 ? `${fmtNum(data.mi)} mi` : '—';

    const table = strip.querySelector('#rsi-pro-eta-table');
    if (table) {
      table.innerHTML = data.profiles
        .map(
          p => `
          <div class="rtp-eta-row" data-tier="${p.tier}">
            <div class="rtp-eta-meta">
              <span class="rtp-eta-name">${p.name}</span>
              <span class="rtp-eta-spd">${p.speedLabel}</span>
            </div>
            <span class="rtp-eta-val">${p.eta}</span>
          </div>`
        )
        .join('');
    }
  }

  function enhanceMeasure(bodyPanel) {
    if (!bodyPanel) return;
    const outputEl = bodyPanel.querySelector('output');
    let strip = bodyPanel.querySelector('#rsi-pro-measure-eta');

    const syncFromOutput = () => {
      const parsed = parseDistanceFromOutput(outputEl);
      if (parsed.km > 0) {
        uiState.lastLiveKm = parsed.km;
        uiState.lastBearing = parsed.bearing;
        const inp = strip?.querySelector('#rsi-pro-km-input');
        if (inp && document.activeElement !== inp) {
          inp.value = parsed.km >= 10 ? parsed.km.toFixed(1) : parsed.km.toFixed(2);
        }
        if (strip) renderMeasureStrip(strip, parsed.km, true, parsed.bearing);
      } else {
        uiState.lastLiveKm = 0;
        uiState.lastBearing = '';
        if (strip) renderMeasureStrip(strip, uiState.manualKm, false, '');
      }
    };

    if (strip) {
      syncFromOutput();
      return;
    }

    uiState.mutating = true;
    try {
      strip = document.createElement('div');
      strip.id = 'rsi-pro-measure-eta';
      strip.className = 'rtp-card';
      strip.innerHTML = `
        <div class="rtp-row">
          <span class="rtp-sec-title">Geodesic Range &amp; Transit ETA</span>
          <span class="rtp-live-badge" id="rsi-pro-measure-badge" data-live="false">DRAW OR ENTER KM</span>
        </div>
        <div class="rtp-units-grid">
          <div class="rtp-unit-box"><span class="rtp-unit-lbl">Kilometers</span><span class="rtp-unit-val" id="rsi-pro-u-km">—</span></div>
          <div class="rtp-unit-box"><span class="rtp-unit-lbl">Nautical Mi</span><span class="rtp-unit-val" id="rsi-pro-u-nm">—</span></div>
          <div class="rtp-unit-box"><span class="rtp-unit-lbl">Statute Mi</span><span class="rtp-unit-val" id="rsi-pro-u-mi">—</span></div>
        </div>
        <div class="rtp-eta-table" id="rsi-pro-eta-table"></div>
        <div class="rtp-manual-row">
          <label for="rsi-pro-km-input">Range (km)</label>
          <input type="number" id="rsi-pro-km-input" class="rtp-manual-input" min="0" max="40000" step="any" placeholder="e.g. 295" aria-label="Custom range in kilometers">
          <button type="button" class="rtp-ai-btn" id="rsi-pro-measure-ai" style="margin-left:auto">✦ Ask AI →</button>
        </div>
        <div class="rtp-presets" role="group" aria-label="Red Sea theater distance presets">
          ${RANGE_PRESETS.map(p => `<button type="button" class="rtp-preset-btn" data-rtp-km="${p.km}">${p.label} (${p.km} km)</button>`).join('')}
        </div>
      `;

      const kmInput = strip.querySelector('#rsi-pro-km-input');
      if (uiState.manualKm > 0) kmInput.value = String(uiState.manualKm);

      kmInput.addEventListener('input', () => {
        const v = Number(kmInput.value);
        uiState.manualKm = Number.isFinite(v) && v > 0 ? v : 0;
        renderMeasureStrip(strip, uiState.manualKm, false, '');
      });

      strip.querySelector('.rtp-presets').addEventListener('click', e => {
        const b = e.target.closest('[data-rtp-km]');
        if (!b) return;
        e.stopPropagation();
        const km = Number(b.dataset.rtpKm);
        uiState.manualKm = km;
        kmInput.value = String(km);
        renderMeasureStrip(strip, km, false, '');
      });

      strip.querySelector('#rsi-pro-measure-ai').addEventListener('click', e => {
        e.stopPropagation();
        const activeKm = uiState.lastLiveKm || uiState.manualKm;
        const q = activeKm > 0
          ? `Analyze strategic transit and strike implications for a ${fmtNum(activeKm)} km (${fmtNum(activeKm / KM_PER_NM)} nm) corridor in the current Red Sea theater view.`
          : 'Explain maritime chokepoint distances and strike ranges across the Red Sea theater.';
        openAssistantWithPrompt(q);
      });

      if (outputEl) outputEl.after(strip);
      else bodyPanel.appendChild(strip);

      if (uiState.outputObserver) {
        uiState.outputObserver.disconnect();
        uiState.outputObserver = null;
      }
      if (outputEl) {
        uiState.outputObserver = new MutationObserver(() => {
          syncFromOutput();
        });
        uiState.outputObserver.observe(outputEl, { characterData: true, childList: true, subtree: true });
      }

      syncFromOutput();
    } finally {
      uiState.mutating = false;
    }
  }

  // --- 3. Events Pro Enhancement (#latest modal & Events drawer) ---
  function applyEventsFilter(container) {
    const bar = container.querySelector('#rsi-pro-events-bar');
    if (!bar) return;

    const listBtns = [...container.querySelectorAll('.list > button, .notice[data-row]')];
    // Trailing wire links rendered inside #latest modal (<p><a ...></a></p> or plain <p> after .list)
    const wireItems = [...container.children].filter(
      el =>
        el.tagName === 'P' &&
        !el.classList.contains('small') &&
        !el.id.startsWith('rsi-pro-')
    );

    const allItems = [
      ...listBtns.map(el => ({ el, isWire: false })),
      ...wireItems.map(el => ({ el, isWire: true })),
    ];

    const q = uiState.eventsQuery.trim().toLowerCase();
    const chip = uiState.eventsChip;
    const counts = { all: 0, verified: 0, strikes: 0, maritime: 0, claims: 0 };
    let shown = 0;

    for (const item of allItems) {
      const txt = (item.el.textContent || '').replace(/\s+/g, ' ');
      const qMatch = !q || txt.toLowerCase().includes(q);
      if (qMatch) {
        counts.all += 1;
        if (matchesEventChip(txt, 'verified', item.isWire)) counts.verified += 1;
        if (matchesEventChip(txt, 'strikes', item.isWire)) counts.strikes += 1;
        if (matchesEventChip(txt, 'maritime', item.isWire)) counts.maritime += 1;
        if (matchesEventChip(txt, 'claims', item.isWire)) counts.claims += 1;
      }
      const visible = qMatch && matchesEventChip(txt, chip, item.isWire);
      item.el.hidden = !visible;
      if (visible) shown += 1;
    }

    for (const btn of bar.querySelectorAll('[data-rtp-echip]')) {
      const k = btn.dataset.rtpEchip;
      btn.setAttribute('aria-pressed', String(k === chip));
      const badge = btn.querySelector('span');
      if (badge) badge.textContent = String(counts[k] ?? 0);
    }

    const cntEl = bar.querySelector('#rsi-pro-events-count');
    if (cntEl) {
      cntEl.textContent = allItems.length ? `${shown} / ${allItems.length}` : '0';
    }

    let empty = container.querySelector('#rsi-pro-events-empty');
    if (!empty) {
      empty = document.createElement('div');
      empty.id = 'rsi-pro-events-empty';
      empty.className = 'rtp-empty';
      empty.hidden = true;
      empty.innerHTML =
        '<span>No events match this filter.</span><button type="button" class="rtp-reset-btn">Reset Filters</button>';
      empty.querySelector('button').onclick = () => {
        uiState.eventsQuery = '';
        uiState.eventsChip = 'all';
        const inp = bar.querySelector('#rsi-pro-events-q');
        if (inp) inp.value = '';
        applyEventsFilter(container);
      };
      bar.after(empty);
    }
    empty.hidden = !(allItems.length > 0 && shown === 0);
  }

  function enhanceEvents(container) {
    if (!container) return;
    if (container.querySelector('#rsi-pro-events-bar')) {
      applyEventsFilter(container);
      return;
    }
    uiState.mutating = true;
    try {
      const bar = document.createElement('div');
      bar.id = 'rsi-pro-events-bar';
      bar.className = 'rtp-card';
      bar.innerHTML = `
        <div class="rtp-row">
          <span class="rtp-sec-title">Verified Ledger &amp; Quick Filters</span>
          <button type="button" class="rtp-ai-btn" id="rsi-pro-events-ai">✦ Ask AI →</button>
        </div>
        <div class="rtp-search-wrap">
          <input type="search" id="rsi-pro-events-q" class="rtp-search" placeholder="Search events, countries, wire…" aria-label="Search events">
          <span class="rtp-count" id="rsi-pro-events-count"></span>
        </div>
        <div class="rtp-chips" role="group" aria-label="Event category filters">
          <button type="button" class="rtp-chip" data-rtp-echip="all" aria-pressed="true">All <span>0</span></button>
          <button type="button" class="rtp-chip" data-rtp-echip="verified" aria-pressed="false">Verified <span>0</span></button>
          <button type="button" class="rtp-chip" data-rtp-echip="strikes" aria-pressed="false">Strikes <span>0</span></button>
          <button type="button" class="rtp-chip" data-rtp-echip="maritime" aria-pressed="false">Maritime <span>0</span></button>
          <button type="button" class="rtp-chip" data-rtp-echip="claims" aria-pressed="false">Claims <span>0</span></button>
        </div>
      `;

      const qInput = bar.querySelector('#rsi-pro-events-q');
      qInput.value = uiState.eventsQuery;
      qInput.addEventListener('input', () => {
        uiState.eventsQuery = qInput.value;
        applyEventsFilter(container);
      });

      bar.querySelector('.rtp-chips').addEventListener('click', e => {
        const b = e.target.closest('[data-rtp-echip]');
        if (!b) return;
        e.stopPropagation();
        uiState.eventsChip = b.dataset.rtpEchip;
        applyEventsFilter(container);
      });

      bar.querySelector('#rsi-pro-events-ai').addEventListener('click', e => {
        e.stopPropagation();
        const scope = uiState.eventsChip !== 'all' ? ` (${uiState.eventsChip} category)` : '';
        openAssistantWithPrompt(`Summarize the latest verified events and quarantined claims in view${scope}.`);
      });

      container.prepend(bar);
      applyEventsFilter(container);
    } finally {
      uiState.mutating = false;
    }
  }

  // --- 4. Intel (Atlas+ Drawer & #gl-atlas-modal) Pro Enhancement ---
  function enhanceIntel(container, titleText = '') {
    if (!container || container.querySelector('#rsi-pro-intel-bar')) return;
    uiState.mutating = true;
    try {
      const isStrikes = /Strikes\s*&|Propaganda/i.test(titleText);
      const bar = document.createElement('div');
      bar.id = 'rsi-pro-intel-bar';
      bar.className = 'rtp-card';
      bar.innerHTML = `
        <div class="rtp-row">
          <span class="rtp-sec-title">${isStrikes ? 'Atlas+ Strikes &amp; Claims' : 'Atlas+ Intelligence Hub'}</span>
          <button type="button" class="rtp-ai-btn" id="rsi-pro-intel-ai">✦ Ask AI Assistant</button>
        </div>
        <div class="rtp-intel-actions" role="group" aria-label="Intelligence quick actions">
          ${!isStrikes ? '<button type="button" class="rtp-intel-jump" data-rtp-intel="strikes">Strikes &amp; Claims</button>' : '<button type="button" class="rtp-intel-jump" data-rtp-intel="atlas">Atlas+ Layers &amp; Regimes</button>'}
          <button type="button" class="rtp-intel-jump" data-rtp-intel="weapons">Weapons Sim</button>
          <button type="button" class="rtp-intel-jump" data-rtp-intel="alerts">Live Alerts</button>
          ${!isStrikes ? '<button type="button" class="rtp-intel-jump" data-rtp-intel="regimes">Regime Dossier ↓</button>' : ''}
        </div>
      `;

      bar.querySelector('#rsi-pro-intel-ai').addEventListener('click', e => {
        e.stopPropagation();
        const countrySel = container.querySelector('#gl-country');
        const countryName = countrySel?.selectedOptions?.[0]?.textContent?.trim();
        const prompt = countryName
          ? `Brief the current geopolitical posture, active corridors, and verified incidents involving ${countryName}.`
          : 'Explain my current view across active layers, chokepoints, and verified intelligence.';
        openAssistantWithPrompt(prompt);
      });

      bar.querySelector('.rtp-intel-actions').addEventListener('click', e => {
        const b = e.target.closest('[data-rtp-intel]');
        if (!b) return;
        e.stopPropagation();
        const action = b.dataset.rtpIntel;
        if (action === 'strikes') {
          window.RSIStrikesWatch?.open?.();
        } else if (action === 'atlas') {
          window.RSIGroundline?.open?.();
        } else if (action === 'weapons') {
          window.RSIMissileRange?.open?.();
        } else if (action === 'alerts') {
          if (window.Terminal?.panel) window.Terminal.panel('Live Alerts', true);
          else $('alerts')?.click();
        } else if (action === 'regimes') {
          const target = container.querySelector('#gl-country')?.closest('.spec-card') || container.querySelector('#gl-country');
          target?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
        }
      });

      container.prepend(bar);
    } finally {
      uiState.mutating = false;
    }
  }

  // --- Central Panel & Modal Dispatcher ---
  function syncActivePanels() {
    if (uiState.mutating) return;

    // 1. Inspect #drawer / #bodyPanel
    const drawer = $('drawer');
    const bodyPanel = $('bodyPanel');
    const panelName = ($('panelName')?.textContent || '').trim();

    if (drawer && !drawer.hidden && bodyPanel && panelName) {
      if (panelName === 'Live Alerts') {
        enhanceAlerts(bodyPanel);
      } else if (panelName === 'Draw & Measure') {
        enhanceMeasure(bodyPanel);
      } else if (/Events?/i.test(panelName) && !/Assistant/i.test(panelName)) {
        enhanceEvents(bodyPanel);
      } else if (
        panelName === 'Afro-Eurasia Intel & Layers' ||
        panelName === 'Strikes & Propaganda Watch' ||
        /Atlas\+|Intel/i.test(panelName)
      ) {
        enhanceIntel(bodyPanel, panelName);
      }
    }

    // 2. Inspect #dialog (#latest Events modal)
    const dlg = $('dialog');
    const modal = $('modal');
    const dt = ($('dt')?.textContent || '').trim();
    if (dlg && dlg.open && modal && /Event/i.test(dt)) {
      enhanceEvents(modal);
    }

    // 3. Inspect #gl-atlas-modal if dynamically mounted anywhere
    const atlasModal = $('gl-atlas-modal');
    if (atlasModal && !atlasModal.hidden) {
      enhanceIntel(atlasModal, 'Atlas+ Intel');
    }
  }

  // --- Lightweight Guarded Observers & Boot ---
  function bindObservers() {
    let raf = 0;
    const schedule = () => {
      if (uiState.mutating || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        syncActivePanels();
      });
    };

    const drawer = $('drawer');
    if (drawer && !drawer.dataset.rtpObs) {
      drawer.dataset.rtpObs = '1';
      new MutationObserver(schedule).observe(drawer, { attributes: true, attributeFilter: ['hidden'] });
    }

    const panelNameEl = $('panelName');
    if (panelNameEl && !panelNameEl.dataset.rtpObs) {
      panelNameEl.dataset.rtpObs = '1';
      new MutationObserver(schedule).observe(panelNameEl, { childList: true, characterData: true, subtree: true });
    }

    const bodyPanel = $('bodyPanel');
    if (bodyPanel && !bodyPanel.dataset.rtpObs) {
      bodyPanel.dataset.rtpObs = '1';
      new MutationObserver(schedule).observe(bodyPanel, { childList: true });
    }

    const dlg = $('dialog');
    if (dlg && !dlg.dataset.rtpObs) {
      dlg.dataset.rtpObs = '1';
      new MutationObserver(schedule).observe(dlg, { attributes: true, attributeFilter: ['open'] });
    }

    const modal = $('modal');
    if (modal && !modal.dataset.rtpObs) {
      modal.dataset.rtpObs = '1';
      new MutationObserver(schedule).observe(modal, { childList: true });
    }

    if (document.body && !document.body.dataset.rtpAtlasObs) {
      document.body.dataset.rtpAtlasObs = '1';
      new MutationObserver(mutations => {
        for (const m of mutations) {
          for (const n of m.addedNodes) {
            if (n.nodeType === 1 && (n.id === 'gl-atlas-modal' || n.id === 'drawer' || n.querySelector?.('#gl-atlas-modal'))) {
              bindObservers();
              schedule();
              return;
            }
          }
        }
      }).observe(document.body, { childList: true });
    }
  }

  function boot() {
    injectStyles();
    bindObservers();
    syncActivePanels();

    // Poll briefly in case #drawer is mounted asynchronously by rsi-terminal.js
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      bindObservers();
      syncActivePanels();
      if (($('drawer') && $('bodyPanel') && $('dialog')) || tries >= 40) {
        clearInterval(timer);
      }
    }, 150);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  window.RSIIntelToolsPro = {
    version: '1.0',
    sync: syncActivePanels,
    computeTransitETAs,
    formatDuration,
    openAssistantWithPrompt,
    TRANSIT_PROFILES,
  };
})();
