/* RSI Mobile & De-Congestion Layer for Content Pages (Harbor Ink Light & Dark)
 * Covers: /, /maritime/, /actors/, /events/, /reports/, /charter/,
 *         /methodology/, /press/, /districts/, /exhibits/, /verify/, /publications/
 */
'use strict';
(() => {
  if (window.__RSI_MOBILE_PAGES_INIT__) return;

  const pathname = (window.location && window.location.pathname) || '';
  if (
    pathname.startsWith('/map/') ||
    pathname === '/map' ||
    pathname.startsWith('/embed') ||
    (document.body && (document.body.classList.contains('deck') || document.body.classList.contains('embed')))
  ) {
    return;
  }

  window.__RSI_MOBILE_PAGES_INIT__ = true;

  const STYLE_ID = 'rsi-mobile-pages-css';
  let isApplying = false;
  let observer = null;
  let mutationTimer = null;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
/* ==========================================================================
   RSI Mobile Pages — Harbor Ink Light (#FBF9F6) & Dark (#0B0F14)
   ========================================================================== */

/* --- 1. Site-wide media, overflow containment & table scroll wrappers --- */
.rsi-tbl-scroll {
  display: block;
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  margin: 0 0 16px;
  border: 1px solid var(--rule, #CFC7BD);
  border-radius: 6px;
  background: var(--s, #FFFFFF);
}
.rsi-tbl-scroll > table {
  margin: 0;
  width: 100%;
  border-collapse: collapse;
}
.wrap,
.rsi-mx-table-scroll,
.chord-matrix {
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
main,
main article,
main section,
.decklist > *,
.cover > *,
.numbers > *,
.m-kpis > *,
.m-mirror-grid > *,
.rsi-mx-grid > *,
.vf .split > * {
  min-width: 0;
}
main img,
main svg,
main canvas,
main video,
main iframe,
main pre,
main code {
  max-width: 100%;
}
main svg:not([height]),
main img {
  height: auto;
}
main pre,
main code,
.trail,
.vf dd {
  overflow-wrap: anywhere;
  word-break: break-word;
}

/* --- 2. Actors Constellation enhanced bar: Desktop (> 860px) fidelity --- */
.c3-top.rsi-c3-enhanced {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 10px;
}
.c3-top.rsi-c3-enhanced .rsi-c3-head,
.c3-top.rsi-c3-enhanced .rsi-c3-adv-drawer,
.c3-top.rsi-c3-enhanced .rsi-c3-classes-wrap {
  display: contents;
}
.c3-top.rsi-c3-enhanced .rsi-c3-filter-toggle,
.c3-top.rsi-c3-enhanced .rsi-c3-drawer-lbl {
  display: none;
}
.c3-top.rsi-c3-enhanced .rsi-c3-lenses { order: 1; }
.c3-top.rsi-c3-enhanced .c3-search-wrap { order: 2; }
.c3-top.rsi-c3-enhanced .rsi-c3-actions { order: 3; }
.c3-top.rsi-c3-enhanced .rsi-c3-classes { order: 4; }
.c3-top.rsi-c3-enhanced .rsi-c3-meta { order: 5; margin-left: auto; }
.c3-top.rsi-c3-enhanced #c3-rel-drawer { order: 6; flex: 1 0 100%; }

/* Filter toggle & active filter badge styling */
.rsi-c3-filter-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  white-space: nowrap;
  font: 600 12.5px/1 var(--fm, ui-monospace, monospace);
  border: 1px solid var(--rule, #CFC7BD);
  background: var(--s, #FFFFFF);
  color: var(--ink, #302C2A);
  border-radius: 8px;
  padding: 0 12px;
  min-height: 44px;
  cursor: pointer;
  transition: border-color .15s ease, background-color .15s ease, color .15s ease;
}
.rsi-c3-filter-toggle[aria-expanded="true"],
.rsi-c3-filter-toggle.has-active {
  border-color: var(--ox, #AE3929);
}
.rsi-c3-filter-toggle[aria-expanded="true"] {
  background: var(--u, #F2EDE6);
}
.rsi-c3-ft-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 19px;
  height: 19px;
  padding: 0 5px;
  border-radius: 999px;
  font: 700 10.5px/1 var(--fm, ui-monospace, monospace);
  background: var(--ox, #AE3929);
  color: #FFFFFF;
}
[data-theme="dark"] .rsi-c3-ft-badge {
  background: var(--ox, #F38F77);
  color: #0B0F14;
}
.rsi-c3-ft-chev {
  display: inline-block;
  font-size: 11px;
  transition: transform .18s ease;
}
.rsi-c3-filter-toggle[aria-expanded="true"] .rsi-c3-ft-chev {
  transform: rotate(180deg);
}

/* --- 3. Homepage (/) balanced desktop & mobile polish --- */
body.rsi-page-home .launch a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 46px;
  border-radius: 6px;
  transition: border-color .15s ease, background-color .15s ease, box-shadow .15s ease;
}
body.rsi-page-home .launch a:nth-child(2) {
  background: var(--s, #FFFFFF);
  color: var(--ink, #302C2A);
}
body.rsi-page-home .portals > a {
  border-radius: 8px;
  transition: border-color .15s ease, background-color .15s ease;
}
body.rsi-page-home .portals > a:hover {
  background: var(--u, #F2EDE6);
}
body.rsi-page-home .about > div {
  min-width: 0;
}
body.rsi-page-home .about p {
  font-size: 15px;
}

/* ==========================================================================
   MOBILE & TABLET BREAKPOINT (<= 860px)
   ========================================================================== */
@media screen and (max-width: 860px) {
  /* --- General page rhythm & breathing room --- */
  body.paper.rsi-mp-ready main {
    padding: 18px 16px 48px;
  }
  body.paper.rsi-mp-ready h1 {
    font-size: clamp(26px, 7.2vw, 36px);
    line-height: 1.14;
    margin: 10px 0 12px;
  }
  body.paper.rsi-mp-ready h2 {
    font-size: clamp(20px, 5.4vw, 24px);
    line-height: 1.24;
    margin: 24px 0 10px;
    padding-top: 14px;
  }
  body.paper.rsi-mp-ready h3 {
    font-size: 17px;
    line-height: 1.3;
    margin: 16px 0 6px;
  }
  body.paper.rsi-mp-ready .lead {
    font-size: 16.5px;
    line-height: 1.55;
  }
  body.paper.rsi-mp-ready .plate {
    max-height: 112px;
    margin-bottom: 14px;
    border-radius: 6px;
  }
  body.paper.rsi-mp-ready .cover {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  body.paper.rsi-mp-ready .decklist {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  body.paper.rsi-mp-ready .card {
    padding: 16px;
    min-height: 52px;
    border-radius: 8px;
  }
  body.paper.rsi-mp-ready .card strong {
    font-size: 18px;
    line-height: 1.3;
    margin: 4px 0 6px;
  }
  body.paper.rsi-mp-ready .card small,
  body.paper.rsi-mp-ready .small {
    font-size: 13.5px;
    line-height: 1.48;
  }
  body.paper.rsi-mp-ready .inset,
  body.paper.rsi-mp-ready blockquote,
  body.paper.rsi-mp-ready .trail {
    padding: 14px 15px;
    margin: 16px 0;
  }

  /* KPI grids (.numbers) -> crisp 2x2 grid; odd 5th item spans cleanly */
  body.paper.rsi-mp-ready .numbers {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin: 16px 0;
    border-radius: 8px;
  }
  body.paper.rsi-mp-ready .numbers span {
    padding: 14px 10px;
    font-size: 12.5px;
  }
  body.paper.rsi-mp-ready .numbers span:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
  body.paper.rsi-mp-ready .numbers b {
    font-size: clamp(24px, 6.2vw, 30px);
  }

  /* Minimum 44px touch targets & iOS 16px input font-size (prevents auto-zoom) */
  body.rsi-mp-ready main input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),
  body.rsi-mp-ready main select,
  body.rsi-mp-ready main textarea,
  #rsi-search-dialog input[type="search"] {
    font-size: 16px !important;
    min-height: 44px;
    max-width: 100%;
  }
  body.rsi-mp-ready main button:not(.c3-pill):not(.chord-pill),
  body.rsi-mp-ready main summary,
  body.rsi-mp-ready .card nav a,
  body.rsi-mp-ready .m-btn,
  body.rsi-mp-ready .rsi-mx-btn,
  body.rsi-mp-ready .rsi-ae-clear,
  body.rsi-mp-ready .rsi-ae-more,
  body.rsi-mp-ready .recordTools > *,
  body.rsi-mp-ready .vf button,
  body.rsi-mp-ready .vf .pivot {
    min-height: 44px;
  }

  /* Card format links (Read online / Download PDF) on /reports/ & /publications/ */
  body.rsi-mp-ready .card nav {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 12px 0 0;
  }
  body.rsi-mp-ready .card nav a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 8px 13px;
    border: 1px solid var(--rule, #CFC7BD);
    border-radius: 6px;
    background: var(--leaf, #FBF9F6);
    color: var(--ink, #302C2A);
    font: 600 13px/1.2 var(--fu, sans-serif);
    text-decoration: none;
  }
  body.rsi-mp-ready .card nav a:first-child {
    border-color: var(--ox, #AE3929);
    color: var(--ox, #AE3929);
  }
  [data-theme="dark"] body.rsi-mp-ready .card nav a {
    background: var(--u, #0F151E);
  }
  body.rsi-mp-ready .card nav span {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 8px;
    font-size: 12.5px;
    color: var(--mute, #5D5651);
  }

  /* Reports country dossier header with locator SVG */
  body.rsi-page-reports #dossiers .card .bar {
    flex-wrap: nowrap;
    align-items: flex-start;
    gap: 12px;
  }
  body.rsi-page-reports #dossiers .card .bar svg {
    flex: none;
    width: 92px;
    height: auto;
    border-radius: 4px;
  }

  /* --- Harbor Ink Horizontal Scrollable Pill Rails --- */
  body.rsi-mp-ready main nav.rsi-pill-rail,
  body.rsi-mp-ready main nav[aria-label="Maritime sections"],
  body.rsi-mp-ready main nav[aria-labelledby="country-jump"] {
    display: flex !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    overflow-y: hidden;
    align-items: center;
    gap: 8px !important;
    padding: 6px 2px 10px;
    margin: 12px 0 18px;
    max-width: 100%;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    scroll-snap-type: x proximity;
  }
  body.rsi-mp-ready main nav.rsi-pill-rail::-webkit-scrollbar,
  body.rsi-mp-ready main nav[aria-label="Maritime sections"]::-webkit-scrollbar,
  body.rsi-mp-ready main nav[aria-labelledby="country-jump"]::-webkit-scrollbar {
    display: none;
  }
  body.rsi-mp-ready main nav.rsi-pill-rail a,
  body.rsi-mp-ready main nav[aria-label="Maritime sections"] a,
  body.rsi-mp-ready main nav[aria-labelledby="country-jump"] a,
  body.rsi-mp-ready main nav[aria-labelledby="country-jump"] a.stamp {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 38px;
    padding: 6px 14px;
    border-radius: 999px;
    border: 1px solid var(--rule, #CFC7BD);
    background: var(--s, #FFFFFF);
    color: var(--ink, #302C2A);
    font: 600 12.5px/1.2 var(--fm, ui-monospace, monospace);
    letter-spacing: .01em;
    text-transform: none;
    white-space: nowrap;
    text-decoration: none;
    scroll-snap-align: start;
    box-shadow: 0 1px 2px rgba(48, 44, 42, .05);
    transition: border-color .15s ease, background-color .15s ease, color .15s ease;
  }
  [data-theme="dark"] body.rsi-mp-ready main nav.rsi-pill-rail a,
  [data-theme="dark"] body.rsi-mp-ready main nav[aria-label="Maritime sections"] a,
  [data-theme="dark"] body.rsi-mp-ready main nav[aria-labelledby="country-jump"] a,
  [data-theme="dark"] body.rsi-mp-ready main nav[aria-labelledby="country-jump"] a.stamp {
    background: var(--s, #121821);
    border-color: var(--rule, #233041);
    color: var(--ink, #F1F5F9);
    box-shadow: 0 1px 3px rgba(0, 0, 0, .28);
  }
  body.rsi-mp-ready main nav.rsi-pill-rail a:active,
  body.rsi-mp-ready main nav.rsi-pill-rail a.is-active,
  body.rsi-mp-ready main nav[aria-label="Maritime sections"] a:active,
  body.rsi-mp-ready main nav[aria-label="Maritime sections"] a.is-active,
  body.rsi-mp-ready main nav[aria-labelledby="country-jump"] a:active,
  body.rsi-mp-ready main nav[aria-labelledby="country-jump"] a.is-active {
    background: var(--ox, #AE3929) !important;
    border-color: var(--ox, #AE3929) !important;
    color: #FFFFFF !important;
    text-decoration: none;
  }
  [data-theme="dark"] body.rsi-mp-ready main nav.rsi-pill-rail a:active,
  [data-theme="dark"] body.rsi-mp-ready main nav.rsi-pill-rail a.is-active,
  [data-theme="dark"] body.rsi-mp-ready main nav[aria-label="Maritime sections"] a:active,
  [data-theme="dark"] body.rsi-mp-ready main nav[aria-label="Maritime sections"] a.is-active,
  [data-theme="dark"] body.rsi-mp-ready main nav[aria-labelledby="country-jump"] a:active,
  [data-theme="dark"] body.rsi-mp-ready main nav[aria-labelledby="country-jump"] a.is-active {
    background: var(--ox, #F38F77) !important;
    border-color: var(--ox, #F38F77) !important;
    color: #0B0F14 !important;
  }

  /* ========================================================================
     1. /actors/ — Compact ~112px Filter Bar + Collapsible Filters Drawer
     ======================================================================== */
  body.rsi-page-actors .plate {
    max-height: 92px;
    margin-bottom: 10px;
  }
  body.rsi-mp-ready #constellation {
    margin: 10px 0 16px;
    border-radius: 10px;
  }
  .c3-top.rsi-c3-enhanced {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 8px !important;
    padding: 10px 12px !important;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-head {
    display: flex !important;
    align-items: center;
    gap: 8px;
    width: 100%;
    order: 1;
  }
  .c3-top.rsi-c3-enhanced .c3-search-wrap {
    flex: 1 1 auto !important;
    max-width: none !important;
    min-width: 0;
    order: 1;
  }
  .c3-top.rsi-c3-enhanced .c3-search {
    min-height: 44px;
    padding: 8px 12px;
    border-radius: 8px;
    font-size: 16px !important;
  }
  .c3-top.rsi-c3-enhanced .c3-ac {
    z-index: 45;
  }
  .c3-top.rsi-c3-enhanced .c3-ac button {
    min-height: 44px;
    padding: 10px 12px;
    font-size: 13px;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-filter-toggle {
    display: inline-flex !important;
    flex: 0 0 auto;
    order: 2;
  }

  /* Single-row horizontally scrollable Lens pills */
  .c3-top.rsi-c3-enhanced .rsi-c3-lenses {
    display: flex !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    overflow-y: hidden;
    gap: 6px !important;
    padding: 2px 0;
    max-width: 100%;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    order: 2;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-lenses::-webkit-scrollbar {
    display: none;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-lenses .c3-pill {
    flex: 0 0 auto;
    white-space: nowrap;
    min-height: 36px;
    padding: 6px 12px;
    font-size: 12px;
    border-radius: 999px;
  }

  /* Collapsible secondary drawer (collapsed by default on <= 860px) */
  .c3-top.rsi-c3-enhanced .rsi-c3-adv-drawer {
    display: none !important;
    order: 3;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-adv-drawer.open {
    display: flex !important;
    flex-direction: column;
    gap: 12px;
    padding-top: 10px;
    margin-top: 2px;
    border-top: 1px solid var(--rule, #CFC7BD);
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-drawer-lbl {
    display: block !important;
    font: 700 10.5px/1.2 var(--fm, ui-monospace, monospace);
    text-transform: uppercase;
    letter-spacing: .08em;
    color: var(--mute, #5D5651);
    margin-bottom: 6px;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-actions {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    width: 100%;
    order: 1;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-actions .c3-btn {
    width: 100%;
    min-height: 44px;
    padding: 8px 10px;
    font-size: 12px;
    border-radius: 6px;
    text-align: center;
  }
  .c3-top.rsi-c3-enhanced #c3-rel-drawer {
    order: 2;
    flex: none;
    padding: 10px;
    gap: 6px;
  }
  .c3-top.rsi-c3-enhanced #c3-rel-drawer .c3-pill {
    min-height: 36px;
    padding: 6px 10px;
    font-size: 11.5px;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-classes-wrap {
    order: 3;
    display: flex !important;
    flex-direction: column;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-classes {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-classes .c3-pill {
    min-height: 36px;
    padding: 6px 10px;
    font-size: 11.5px;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-meta {
    order: 4;
    margin-left: 0 !important;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    width: 100%;
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-meta label {
    display: flex;
    flex-direction: column;
    gap: 5px;
    width: 100%;
    font: 600 11px/1.2 var(--fm, ui-monospace, monospace);
    text-transform: uppercase;
    letter-spacing: .06em;
    color: var(--mute, #5D5651);
  }
  .c3-top.rsi-c3-enhanced .rsi-c3-meta .c3-select {
    width: 100%;
    min-height: 44px;
    padding: 8px 10px;
    border-radius: 6px;
    font-size: 16px !important;
    text-transform: none;
    letter-spacing: 0;
  }
  .c3-top.rsi-c3-enhanced #eraNote {
    text-transform: none;
    letter-spacing: 0;
    font-weight: 400;
    font-size: 11.5px;
    color: var(--mute, #5D5651);
  }

  /* Constrain 3D constellation height on mobile & never trap vertical scroll */
  .c3-shell:not(.expanded) .c3-stage {
    grid-template-columns: 1fr !important;
    height: auto !important;
  }
  .c3-shell:not(.expanded) .c3-canvas-wrap {
    height: 340px !important;
    min-height: 280px !important;
    max-height: 360px !important;
  }
  .c3-shell:not(.expanded) .c3-canvas-wrap canvas {
    touch-action: pan-y !important;
  }
  .c3-shell.expanded .c3-canvas-wrap canvas {
    touch-action: none !important;
  }
  .c3-shell:not(.expanded) .c3-inspector {
    border-left: 0 !important;
    border-top: 1px solid var(--rule, #CFC7BD);
    max-height: 360px !important;
    padding: 14px 12px;
  }
  body.rsi-mp-ready .c3-hud-badge {
    left: 8px;
    top: 8px;
    right: 8px;
    gap: 4px;
  }
  body.rsi-mp-ready .c3-hud-chip {
    font-size: 10px;
    padding: 3px 6px;
  }
  body.rsi-mp-ready .c3-hint {
    left: 8px;
    right: 8px;
    bottom: 8px;
    font-size: 10px;
    padding: 4px 8px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  body.rsi-mp-ready .c3-legend {
    padding: 8px 12px;
    gap: 6px 10px;
    font-size: 10.5px;
  }
  body.rsi-mp-ready .c3-legend span:last-child {
    margin-left: 0 !important;
    flex-basis: 100%;
  }

  /* Afro-Eurasia Extended Directory (#afro-eurasia-directory) on mobile */
  body.rsi-mp-ready #afro-eurasia-directory {
    margin-top: 32px;
    padding-top: 20px;
  }
  body.rsi-mp-ready #afro-eurasia-directory .rsi-ae-controls {
    padding: 12px;
    gap: 10px;
  }
  body.rsi-mp-ready #afro-eurasia-directory .filter-pills {
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    padding-bottom: 2px;
  }
  body.rsi-mp-ready #afro-eurasia-directory .filter-pills::-webkit-scrollbar {
    display: none;
  }
  body.rsi-mp-ready #afro-eurasia-directory .filter-pills button {
    flex: 0 0 auto;
    white-space: nowrap;
    min-height: 38px;
  }
  body.rsi-mp-ready #afro-eurasia-directory .rsi-ae-searchrow {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  body.rsi-mp-ready #afro-eurasia-directory .rsi-ae-search {
    flex: none;
    width: 100%;
  }
  body.rsi-mp-ready #afro-eurasia-directory .card.rsi-ae-card {
    padding: 16px;
    min-height: 52px;
  }
  body.rsi-mp-ready #afro-eurasia-directory .rsi-ae-card .rsi-ae-summary {
    -webkit-line-clamp: 3;
  }
  body.rsi-mp-ready #afro-eurasia-directory .rsi-ae-maplink {
    min-height: 40px;
    padding: 6px 12px;
  }

  /* ========================================================================
     2. /maritime/ — Diversion Mirror, Corridor Chord, Sea-State, 14 Chokepoints & 208 Ports
     ======================================================================== */
  body.rsi-mp-ready .m-card {
    padding: 14px 12px !important;
    max-width: 100%;
    overflow: hidden;
  }
  body.rsi-mp-ready .m-head {
    gap: 10px;
  }
  body.rsi-mp-ready .m-seg {
    width: 100%;
    display: grid !important;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  body.rsi-mp-ready .m-seg button {
    min-height: 40px;
    padding: 8px 6px;
    font-size: 11.5px;
    text-align: center;
  }
  body.rsi-mp-ready .m-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px;
  }
  body.rsi-mp-ready .m-kpi {
    padding: 10px;
  }
  body.rsi-mp-ready .m-kpi .k-v {
    font-size: clamp(15px, 4.3vw, 19px) !important;
    overflow-wrap: anywhere;
  }
  body.rsi-mp-ready .m-mirror-grid {
    grid-template-columns: 1fr !important;
    gap: 12px;
  }
  body.rsi-mp-ready .m-actions {
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
  }
  body.rsi-mp-ready .m-actions .m-btn {
    justify-content: center;
    width: 100%;
  }

  /* Corridor Chord HUD on mobile */
  body.rsi-mp-ready .chord-bar {
    padding: 10px 12px !important;
    flex-direction: column;
    align-items: stretch !important;
    gap: 8px;
  }
  body.rsi-mp-ready .chord-bar .chord-pills:first-child {
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    padding-bottom: 2px;
    max-width: 100%;
  }
  body.rsi-mp-ready .chord-bar .chord-pills:first-child::-webkit-scrollbar {
    display: none;
  }
  body.rsi-mp-ready .chord-bar .chord-pills:first-child .chord-pill {
    flex: 0 0 auto;
    white-space: nowrap;
    min-height: 36px;
  }
  body.rsi-mp-ready .chord-bar .chord-pills:last-child {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
    width: 100%;
  }
  body.rsi-mp-ready .chord-bar .chord-pills:last-child .m-btn {
    justify-content: center;
    min-height: 40px;
    font-size: 11.5px;
    padding: 6px 8px;
  }
  .chord-shell:not(.expanded) .chord-stage {
    grid-template-columns: 1fr !important;
    min-height: 0 !important;
  }
  .chord-shell:not(.expanded) .chord-canvas-wrap {
    height: 380px !important;
    min-height: 380px !important;
    max-height: 380px !important;
  }
  .chord-shell:not(.expanded) .chord-canvas-wrap canvas {
    touch-action: pan-y !important;
  }
  .chord-shell.expanded .chord-canvas-wrap canvas {
    touch-action: none !important;
  }
  body.rsi-mp-ready .chord-hint {
    left: 8px;
    right: 8px;
    bottom: 8px;
    font-size: 10px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .chord-shell:not(.expanded) .chord-inspector {
    border-left: 0 !important;
    border-top: 1px solid var(--rule, #CFC7BD);
    max-height: 380px;
    padding: 14px 12px;
  }

  /* Sea-State strip: horizontal thumb-swipe strip instead of 14-card vertical wall */
  body.rsi-mp-ready .rsi-mx-strip {
    display: flex !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    overflow-y: hidden;
    gap: 10px !important;
    padding: 2px 2px 8px;
    max-width: 100%;
    -webkit-overflow-scrolling: touch;
    scroll-snap-type: x proximity;
    scrollbar-width: thin;
  }
  body.rsi-mp-ready .rsi-mx-wx {
    flex: 0 0 206px !important;
    scroll-snap-align: start;
    padding: 12px;
  }

  /* 14 Chokepoints & 208 Ports controls and tables */
  body.rsi-mp-ready .rsi-mx-controls {
    flex-direction: column;
    align-items: stretch !important;
    gap: 10px;
  }
  body.rsi-mp-ready .rsi-mx-pills {
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    padding-bottom: 2px;
    max-width: 100%;
  }
  body.rsi-mp-ready .rsi-mx-pills::-webkit-scrollbar {
    display: none;
  }
  body.rsi-mp-ready .rsi-mx-pills .rsi-mx-btn {
    flex: 0 0 auto;
    white-space: nowrap;
    min-height: 40px;
    border-radius: 999px;
    padding: 6px 13px;
  }
  body.rsi-mp-ready .rsi-mx-search {
    max-width: none !important;
    width: 100%;
  }
  body.rsi-mp-ready .rsi-mx-grid {
    grid-template-columns: 1fr !important;
    gap: 12px;
  }
  body.rsi-mp-ready .rsi-mx-card {
    padding: 16px;
  }
  body.rsi-mp-ready .rsi-mx-table-scroll table {
    min-width: 580px;
  }
  body.rsi-mp-ready #ports .wrap table {
    min-width: 480px;
  }
  body.rsi-mp-ready #ports .wrap table td svg {
    min-width: 96px;
  }

  /* ========================================================================
     3. /events/, /districts/, /verify/ & Site-Wide Tables
     ======================================================================== */
  body.rsi-page-events .recordTools[role="tablist"] {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  body.rsi-page-events .recordTools[role="tablist"] button {
    width: 100%;
    text-align: center;
    padding: 10px 8px;
    font-size: 13px;
  }

  body.rsi-page-districts #directory .recordTools {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  body.rsi-page-districts #directory #districtSearch,
  body.rsi-page-districts #directory #districtRegion {
    grid-column: 1 / -1;
    width: 100%;
  }
  body.rsi-page-districts #directory #districtCSV,
  body.rsi-page-districts #directory #districtGeo {
    width: 100%;
  }

  /* /verify/ workbench mobile ergonomics */
  body.rsi-mp-ready main.vf {
    padding: 16px 14px 44px !important;
  }
  body.rsi-mp-ready main.vf .panel {
    padding: 16px 14px !important;
    border-radius: 8px;
  }
  body.rsi-mp-ready main.vf header a {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
    border-radius: 6px;
  }
  body.rsi-mp-ready main.vf #modes {
    flex-wrap: nowrap;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    padding-bottom: 4px;
  }
  body.rsi-mp-ready main.vf #modes::-webkit-scrollbar {
    display: none;
  }
  body.rsi-mp-ready main.vf #modes button {
    flex: 0 0 auto;
    white-space: nowrap;
    min-height: 40px;
    padding: 8px 12px;
  }
  body.rsi-mp-ready main.vf #ai .row input#key {
    flex: 1 1 160px;
    width: auto;
  }
  body.rsi-mp-ready main.vf dl {
    grid-template-columns: minmax(96px, 34%) minmax(0, 1fr);
    gap: 0 8px;
  }

  /* Table readability inside scroll wrappers */
  .rsi-tbl-scroll > table.rsi-tbl-wide,
  .wrap > table.rsi-tbl-wide {
    min-width: 520px;
  }
  .rsi-tbl-scroll table th,
  .rsi-tbl-scroll table td,
  .wrap table th,
  .wrap table td {
    padding: 9px 8px;
    font-size: 13px;
  }

  /* ========================================================================
     4. Homepage (/) — Ultra-Clean Mobile Hero, 2x2 Pulse, About, Portals & Shelf
     ======================================================================== */
  body.rsi-page-home main,
  body.rsi-page-home .rsi-footer-inner {
    padding-inline: 16px !important;
  }
  body.rsi-page-home .intro {
    display: block !important;
    position: relative;
    padding: 30px 0 28px !important;
  }
  body.rsi-page-home .intro img {
    position: absolute;
    width: 84px !important;
    height: auto;
    top: 18px !important;
    right: 0 !important;
    opacity: .92;
    pointer-events: none;
  }
  body.rsi-page-home .intro small {
    display: block;
    padding-right: 94px;
    font-size: 11px !important;
  }
  body.rsi-page-home .intro h1 {
    font-size: clamp(29px, 8.2vw, 40px) !important;
    line-height: 1.12;
    margin: 14px 0 14px;
    padding-right: 0;
  }
  body.rsi-page-home .intro p {
    font-size: 16px !important;
    line-height: 1.6;
  }
  body.rsi-page-home .launch {
    display: grid !important;
    grid-template-columns: 1fr;
    gap: 10px;
    margin-top: 22px !important;
  }
  body.rsi-page-home .launch a {
    width: 100%;
    min-height: 48px;
    padding: 12px 16px;
    font-size: 15px;
  }

  /* Clean 2x2 Harbor Ink pulse grid */
  body.rsi-page-home .pulse {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 1px !important;
    padding: 0 !important;
    background: var(--rule, #CFC7BD);
    border: 1px solid var(--rule, #CFC7BD) !important;
    border-radius: 8px;
    overflow: hidden;
    margin: 6px 0 12px;
  }
  body.rsi-page-home .pulse a {
    background: var(--s, #FFFFFF);
    border: 0 !important;
    padding: 16px 14px !important;
    min-height: 94px;
    font-size: 13px !important;
    line-height: 1.38;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  body.rsi-page-home .pulse strong {
    font-size: 28px !important;
    line-height: 1.1;
    margin-bottom: 5px;
  }

  /* Balanced sections, framed About cards, Explore portals & Flagship shelf */
  body.rsi-page-home section {
    margin: 34px 0 !important;
  }
  body.rsi-page-home section h2 {
    font-size: 25px !important;
    margin-bottom: 16px !important;
  }
  body.rsi-page-home .about {
    grid-template-columns: 1fr !important;
    gap: 12px !important;
  }
  body.rsi-page-home .about > div {
    padding: 16px;
    background: var(--s, #FFFFFF);
    border: 1px solid var(--rule, #CFC7BD);
    border-radius: 8px;
  }
  body.rsi-page-home .about h3 {
    margin: 0 0 8px;
    font-size: 17px;
  }
  body.rsi-page-home .portals {
    grid-template-columns: 1fr !important;
    gap: 10px !important;
  }
  body.rsi-page-home .portals > a {
    padding: 16px !important;
    font-size: 19px !important;
    line-height: 1.3;
    min-height: 76px;
    border-radius: 8px;
  }
  body.rsi-page-home .portals small {
    margin-bottom: 10px !important;
  }
  body.rsi-page-home .shelf {
    grid-template-columns: 1fr !important;
    gap: 10px !important;
  }
  body.rsi-page-home .shelf > a {
    padding: 16px !important;
    background: var(--s, #FFFFFF) !important;
    border: 1px solid var(--rule, #CFC7BD) !important;
    border-radius: 8px;
    font-size: 17.5px !important;
    line-height: 1.35;
    min-height: 64px;
  }
  body.rsi-page-home .shelf small {
    margin-bottom: 6px !important;
  }
}

/* Extra-small screens (<= 480px): hide verbose desktop-only canvas hint */
@media screen and (max-width: 480px) {
  body.rsi-mp-ready .c3-hint,
  body.rsi-mp-ready .chord-hint {
    display: none;
  }
}
`;
    document.head.appendChild(style);
  }

  function tagPageClasses() {
    const b = document.body;
    if (!b) return;
    b.classList.add('rsi-mp-ready');
    const p = pathname.toLowerCase();
    if (
      p === '/' ||
      p === '/index.html' ||
      (document.querySelector('main > .intro') && document.querySelector('main > .pulse'))
    ) {
      b.classList.add('rsi-page-home');
    }
    if (p.startsWith('/maritime') || document.querySelector('nav[aria-label="Maritime sections"]')) {
      b.classList.add('rsi-page-maritime');
    }
    if (p.startsWith('/actors') || document.getElementById('constellation')) {
      b.classList.add('rsi-page-actors');
    }
    if (p.startsWith('/events') || document.getElementById('verifiedPanel')) {
      b.classList.add('rsi-page-events');
    }
    if (p.startsWith('/reports') || document.querySelector('section[data-shelf]')) {
      b.classList.add('rsi-page-reports');
    }
    if (p.startsWith('/districts') || document.getElementById('districtList')) {
      b.classList.add('rsi-page-districts');
    }
    if (p.startsWith('/verify') || document.querySelector('main.vf')) {
      b.classList.add('rsi-page-verify');
    }
  }

  /* ------------------------------------------------------------------------
   * 1. Wrap any bare <table> in .rsi-tbl-scroll (zero horizontal overflow)
   * ------------------------------------------------------------------------ */
  function countTableColumns(table) {
    const headerRow = table.querySelector('thead tr') || table.querySelector('tr');
    return headerRow ? headerRow.children.length : 0;
  }

  function wrapBareTables() {
    const tables = document.querySelectorAll('main table');
    for (const table of tables) {
      const cols = countTableColumns(table);
      const existingWrap = table.closest('.rsi-tbl-scroll, .wrap, .rsi-mx-table-scroll, .chord-matrix');
      if (existingWrap) {
        if (cols >= 5 && !table.closest('.rsi-mx-table-scroll')) {
          table.classList.add('rsi-tbl-wide');
        }
        continue;
      }

      const parent = table.parentNode;
      if (!parent) continue;

      if (cols >= 4) {
        table.classList.add('rsi-tbl-wide');
      }

      const wrap = document.createElement('div');
      wrap.className = 'rsi-tbl-scroll';
      wrap.setAttribute('tabindex', '0');
      wrap.setAttribute('role', 'region');

      let label = table.getAttribute('aria-label') || '';
      if (!label) {
        const cap = table.querySelector('caption');
        if (cap && cap.textContent) label = cap.textContent.trim();
      }
      if (!label) {
        let prev = table.previousElementSibling;
        while (prev && !/^H[1-6]$/.test(prev.tagName)) prev = prev.previousElementSibling;
        if (prev && prev.textContent) label = prev.textContent.trim();
      }
      wrap.setAttribute('aria-label', label || 'Scrollable data table');

      parent.insertBefore(wrap, table);
      wrap.appendChild(table);
    }
  }

  /* ------------------------------------------------------------------------
   * 2. Horizontal Harbor Ink Pill Rails (Maritime jump links + section navs)
   * ------------------------------------------------------------------------ */
  function centerPillInRail(rail, link) {
    if (!rail || !link || rail.scrollWidth <= rail.clientWidth) return;
    const railRect = rail.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    const target = rail.scrollLeft + (linkRect.left - railRect.left) - (railRect.width - linkRect.width) * 0.5;
    try {
      rail.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
    } catch {
      rail.scrollLeft = Math.max(0, target);
    }
  }

  function setActiveRailLink(rail, activeLink, shouldCenter) {
    if (!rail) return;
    const links = rail.querySelectorAll('a');
    for (const a of links) {
      const match = a === activeLink;
      a.classList.toggle('is-active', match);
      if (match) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
    if (shouldCenter && activeLink) {
      centerPillInRail(rail, activeLink);
    }
  }

  function syncRailWithHash(rail) {
    if (!rail) return;
    const hash = window.location.hash;
    if (!hash) return;
    const target = Array.from(rail.querySelectorAll('a[href^="#"]')).find(
      (a) => a.getAttribute('href') === hash
    );
    if (target) setActiveRailLink(rail, target, true);
  }

  function setupMaritimeScrollSpy(rail) {
    if (!rail || rail.dataset.rsiSpyInit === '1' || typeof IntersectionObserver === 'undefined') return;
    rail.dataset.rsiSpyInit = '1';

    let spyObserver = null;
    const observedIds = new Set();

    const refreshTargets = () => {
      const links = Array.from(rail.querySelectorAll('a[href^="#"]'));
      const sections = [];
      for (const a of links) {
        const id = (a.getAttribute('href') || '').slice(1);
        if (!id) continue;
        const sec = document.getElementById(id);
        if (sec) sections.push({ id, sec, link: a });
      }
      if (!sections.length) return;

      if (!spyObserver) {
        spyObserver = new IntersectionObserver(
          (entries) => {
            if (window.innerWidth > 860) return;
            let topEntry = null;
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              if (!topEntry || entry.boundingClientRect.top < topEntry.boundingClientRect.top) {
                topEntry = entry;
              }
            }
            if (!topEntry) return;
            const match = Array.from(rail.querySelectorAll('a[href^="#"]')).find(
              (a) => a.getAttribute('href') === '#' + topEntry.target.id
            );
            if (match && !match.classList.contains('is-active')) {
              setActiveRailLink(rail, match, false);
            }
          },
          { rootMargin: '-18% 0px -65% 0px', threshold: 0.01 }
        );
      }

      for (const { id, sec } of sections) {
        if (!observedIds.has(id)) {
          observedIds.add(id);
          spyObserver.observe(sec);
        }
      }
    };

    rail._rsiRefreshSpy = refreshTargets;
    refreshTargets();
  }

  function enhancePageNavRails() {
    const navs = document.querySelectorAll('main nav');
    for (const nav of navs) {
      if (nav.closest('.card') || nav.id === 'rsi-home-pills') continue;
      const links = nav.querySelectorAll('a');
      if (links.length < 2) continue;

      nav.classList.add('rsi-pill-rail');

      if (nav.dataset.rsiRailInit !== '1') {
        nav.dataset.rsiRailInit = '1';
        nav.addEventListener('click', (ev) => {
          const a = ev.target && ev.target.closest ? ev.target.closest('a') : null;
          if (!a || !nav.contains(a)) return;
          setActiveRailLink(nav, a, true);
        });

        const hashMatch = window.location.hash
          ? Array.from(links).find((a) => a.getAttribute('href') === window.location.hash)
          : null;
        if (hashMatch) {
          setActiveRailLink(nav, hashMatch, false);
        } else if (nav.getAttribute('aria-label') === 'Maritime sections' && links[0]) {
          setActiveRailLink(nav, links[0], false);
        }
      }

      if (nav.getAttribute('aria-label') === 'Maritime sections') {
        setupMaritimeScrollSpy(nav);
        if (typeof nav._rsiRefreshSpy === 'function') {
          nav._rsiRefreshSpy();
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
   * 3. /actors/ 3D Strategic Constellation Mobile Filter Drawer & Canvas Guard
   * ------------------------------------------------------------------------ */
  function countActiveConstellationFilters(c3Top) {
    let count = 0;

    const verBtn = c3Top.querySelector('#c3-ver');
    if (verBtn && verBtn.getAttribute('aria-pressed') === 'true') count += 1;

    const classPills = c3Top.querySelectorAll('[data-cls]');
    if (classPills.length) {
      const anyClassOff = Array.from(classPills).some((b) => b.getAttribute('aria-pressed') === 'false');
      if (anyClassOff) count += 1;
    }

    const relPills = c3Top.querySelectorAll('[data-rt]');
    if (relPills.length) {
      const anyRelOff = Array.from(relPills).some((b) => b.getAttribute('aria-pressed') === 'false');
      if (anyRelOff) count += 1;
    }

    const eraSel = c3Top.querySelector('#era');
    if (eraSel && eraSel.value && eraSel.value !== 'current') count += 1;

    const blocSel = c3Top.querySelector('#c3-bloc');
    if (blocSel && blocSel.value && blocSel.value !== 'all') count += 1;

    return count;
  }

  function enhanceActorsConstellation() {
    if (window.innerWidth > 860) return;
    const shell = document.getElementById('c3-shell');
    if (!shell) return;
    const c3Top = shell.querySelector('.c3-top');
    if (!c3Top || c3Top.dataset.rsiMpEnhanced === '1') return;

    const lensGroup = c3Top.querySelector('[aria-label="Analytical lenses"]');
    const searchWrap = c3Top.querySelector('.c3-search-wrap');
    const relToggle = c3Top.querySelector('#c3-rel-toggle');
    const actionsGroup = relToggle ? relToggle.closest('.c3-group') : null;
    const classGroup = c3Top.querySelector('[aria-label="Entity classes"]');
    const eraSelect = c3Top.querySelector('#era');
    const metaGroup = eraSelect ? eraSelect.closest('.c3-group') : null;
    const relDrawer = c3Top.querySelector('#c3-rel-drawer');

    if (!lensGroup || !searchWrap) return;

    c3Top.dataset.rsiMpEnhanced = '1';
    c3Top.classList.add('rsi-c3-enhanced');

    // Primary bar: Search input + Filters toggle button
    const headRow = document.createElement('div');
    headRow.className = 'rsi-c3-head';

    const filterBtn = document.createElement('button');
    filterBtn.type = 'button';
    filterBtn.id = 'rsi-c3-filter-toggle';
    filterBtn.className = 'c3-btn rsi-c3-filter-toggle';
    filterBtn.setAttribute('aria-expanded', 'false');
    filterBtn.setAttribute('aria-controls', 'rsi-c3-adv-drawer');
    filterBtn.innerHTML =
      '<span class="rsi-c3-ft-label">Filters</span>' +
      '<span class="rsi-c3-ft-badge" id="rsi-c3-ft-badge" hidden>0</span>' +
      '<span class="rsi-c3-ft-chev" aria-hidden="true">▾</span>';

    headRow.appendChild(searchWrap);
    headRow.appendChild(filterBtn);

    // Single-row horizontally scrollable Lens pills
    lensGroup.classList.add('rsi-c3-lenses');

    // Collapsible secondary drawer (collapsed by default on <= 860px; display:contents on desktop)
    const advDrawer = document.createElement('div');
    advDrawer.className = 'rsi-c3-adv-drawer';
    advDrawer.id = 'rsi-c3-adv-drawer';

    if (actionsGroup) {
      actionsGroup.classList.add('rsi-c3-actions');
      advDrawer.appendChild(actionsGroup);
    }
    if (relDrawer) {
      advDrawer.appendChild(relDrawer);
    }
    if (classGroup) {
      classGroup.classList.add('rsi-c3-classes');
      const clsWrap = document.createElement('div');
      clsWrap.className = 'rsi-c3-classes-wrap';
      const lbl = document.createElement('span');
      lbl.className = 'rsi-c3-drawer-lbl';
      lbl.textContent = 'Entity classes';
      clsWrap.appendChild(lbl);
      clsWrap.appendChild(classGroup);
      advDrawer.appendChild(clsWrap);
    }
    if (metaGroup) {
      metaGroup.classList.add('rsi-c3-meta');
      advDrawer.appendChild(metaGroup);
    }

    const oldRows = Array.from(c3Top.querySelectorAll(':scope > .c3-row'));

    c3Top.prepend(advDrawer);
    c3Top.prepend(lensGroup);
    c3Top.prepend(headRow);

    // Remove now-empty legacy .c3-row shells without touching preserved nodes
    for (const row of oldRows) {
      if (!row.children.length) row.remove();
    }

    // Toggle secondary drawer
    const badgeEl = filterBtn.querySelector('#rsi-c3-ft-badge');
    const syncFilterBadge = () => {
      const n = countActiveConstellationFilters(c3Top);
      if (badgeEl) {
        badgeEl.textContent = String(n);
        badgeEl.hidden = n === 0;
      }
      filterBtn.classList.toggle('has-active', n > 0);
    };

    filterBtn.addEventListener('click', () => {
      const open = advDrawer.classList.toggle('open');
      filterBtn.setAttribute('aria-expanded', String(open));
    });

    // Keep badge synced after existing onclick/onchange handlers run
    c3Top.addEventListener('click', () => setTimeout(syncFilterBadge, 0));
    c3Top.addEventListener('change', () => setTimeout(syncFilterBadge, 0));

    // When Expand is toggled on mobile, auto-close filter drawer so canvas fills viewport
    const expandBtn = c3Top.querySelector('#c3-expand');
    if (expandBtn) {
      expandBtn.addEventListener('click', () => {
        if (window.innerWidth <= 860 && advDrawer.classList.contains('open')) {
          advDrawer.classList.remove('open');
          filterBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    syncFilterBadge();

    // Notify constellation canvas resize listener so constrained mobile canvas height fits immediately
    setTimeout(() => {
      try {
        window.dispatchEvent(new Event('resize'));
      } catch {}
    }, 30);
  }

  /* ------------------------------------------------------------------------
   * 4. Corridor Chord HUD mobile resize sync
   * ------------------------------------------------------------------------ */
  function enhanceChordHUD() {
    const shell = document.getElementById('chord-shell');
    if (!shell || shell.dataset.rsiMpEnhanced === '1') return;
    shell.dataset.rsiMpEnhanced = '1';
    setTimeout(() => {
      try {
        window.dispatchEvent(new Event('resize'));
      } catch {}
    }, 30);
  }

  /* ------------------------------------------------------------------------
   * Master idempotent pass + debounced MutationObserver
   * ------------------------------------------------------------------------ */
  function enhanceAll() {
    if (isApplying) return;
    isApplying = true;
    try {
      tagPageClasses();
      enhanceActorsConstellation();
      enhanceChordHUD();
      enhancePageNavRails();
      wrapBareTables();
    } finally {
      isApplying = false;
    }
  }

  function scheduleEnhance() {
    if (mutationTimer) clearTimeout(mutationTimer);
    mutationTimer = setTimeout(() => {
      mutationTimer = null;
      enhanceAll();
    }, 40);
  }

  function startObserver() {
    if (observer || typeof MutationObserver === 'undefined') return;
    const root = document.querySelector('main') || document.body;
    if (!root) return;
    observer = new MutationObserver((records) => {
      if (isApplying) return;
      for (const rec of records) {
        if (rec.addedNodes && rec.addedNodes.length > 0) {
          scheduleEnhance();
          return;
        }
      }
    });
    observer.observe(root, { childList: true, subtree: true });
  }

  function init() {
    injectStyles();
    enhanceAll();
    startObserver();

    window.addEventListener('hashchange', () => {
      document.querySelectorAll('main nav.rsi-pill-rail').forEach(syncRailWithHash);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
