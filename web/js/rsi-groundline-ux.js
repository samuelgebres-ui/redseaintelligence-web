'use strict';
/* Red Sea Intelligence — Afro-Eurasia & Europe Maximalist UX Engine (Brand-Kit SVG + Dimension-Isolated + Zoom-Progressive)
 * Strict Dimension Separation:
 *  - Military: Extended military polygons, 175 Military Bases (z>=4), Disputed Territories (z>=4), Military Flights & Naval Ships (z>=4.5), Weapons & Strikes buttons
 *  - Economic & Trade: NO military polygons; 62 Critical Minerals & Renewables (z>=3.5), 14 Strategic Chokepoints (z>=2.5), Commercial Ships & Flights (z>=4.5)
 *  - Political: Ruling Party / Regime map, 28 Disputed Territories (z>=3.5), 76-Country Regime Dossier
 *  - Sociological: 16 Refugee/IDP Hubs (z>=3.5) & 8 Displacement Corridors (z>=2.5)
 * Plus: Custom Harbor Ink SVG brand icons (directional planes/ships rotated by heading_deg),
 * 76-country crisp labels, removal of confusing "Split" button, and layman-friendly OSINT toggle scoped to De Facto only.
 */
window.RSIGroundline = (() => {
  const hook = window.RSI_DECK_HOOK;
  if (!hook) return {};
  const $ = id => document.getElementById(id);
  const esc = hook.esc || (s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const THEATER_PRESETS = [
    ['Red Sea 7', [39.5, 17.5], 4.6],
    ['Horn 11', [41.5, 8.8], 4.5],
    ['Sahel / W. Africa', [2.5, 14.5], 4.2],
    ['Levant & Gulf', [43.5, 29.0], 4.4],
    ['Black Sea / UKR', [33.0, 46.8], 4.8],
    ['Baltics / NATO', [22.0, 54.8], 4.6],
    ['S. & C. Asia', [74.0, 29.5], 3.8],
    ['Afro-Eurasia', [38.0, 26.0], 2.2],
  ];

  // Crisp Harbor Ink labels for extended Afro-Eurasia & Europe states missing from the legacy 43-state label set
  const EXT_LABELS = [
    ['GHANA', -1.2, 7.9], ['CÔTE D\'IVOIRE', -5.5, 7.6], ['TOGO', 1.1, 8.6], ['BENIN', 2.3, 9.6],
    ['NIGERIA', 8.0, 9.6], ['INDIA', 79.0, 22.5], ['CHINA', 104.0, 35.5], ['RUSSIA', 90.0, 61.5],
    ['UKRAINE', 31.4, 49.0], ['BELARUS', 27.9, 53.7], ['POLAND', 19.4, 52.1], ['ROMANIA', 24.9, 45.9],
    ['BULGARIA', 25.4, 42.7], ['SERBIA', 20.8, 44.0], ['HUNGARY', 19.4, 47.2], ['SLOVAKIA', 19.6, 48.7],
    ['CROATIA', 16.0, 45.2], ['BOSNIA & HERZ.', 17.8, 44.1], ['MONTENEGRO', 19.3, 42.7], ['N. MACEDONIA', 21.7, 41.6],
    ['ITALY', 12.6, 42.8], ['FRANCE', 2.4, 46.6], ['SPAIN', -3.7, 40.3], ['PORTUGAL', -8.2, 39.6],
    ['LITHUANIA', 23.9, 55.3], ['LATVIA', 24.6, 56.9], ['ESTONIA', 25.0, 58.6],
    ['UZBEKISTAN', 64.5, 41.4], ['TURKMENISTAN', 59.0, 39.0], ['TAJIKISTAN', 71.2, 38.8], ['KYRGYZSTAN', 74.7, 41.4],
    ['KAZAKHSTAN', 66.9, 48.0], ['MONGOLIA', 103.8, 46.9], ['GERMANY', 10.4, 51.1], ['UNITED KINGDOM', -2.5, 54.0], ['GREECE', 22.9, 39.1], ['GEORGIA', 43.4, 42.1],
    ['BANGLADESH', 90.3, 23.9], ['NEPAL', 84.1, 28.4], ['MYANMAR', 96.2, 21.0],
  ];

  // Harbor Ink Brand-Kit SVG Icon Registry (zero external requests, crisp on Dark & Paper themes)
  const BRAND_SVGS = {
    'rsi-base-dom': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M12 2L4 5.5V11c0 5.1 3.4 9.7 8 11 4.6-1.3 8-5.9 8-11V5.5L12 2z" fill="#38BDF8" stroke="#0B0F14" stroke-width="2"/><circle cx="12" cy="11" r="2.6" fill="#0B0F14"/></svg>',
    'rsi-base-fgn': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><polygon points="12,2 22,12 12,22 2,12" fill="#F59E0B" stroke="#0B0F14" stroke-width="2"/><circle cx="12" cy="12" r="2.8" fill="#0B0F14"/></svg>',
    'rsi-chokepoint': '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><polygon points="13,2 24,13 13,24 2,13" fill="#AE3929" stroke="#F8FAFC" stroke-width="2"/><circle cx="13" cy="13" r="3.2" fill="#F8FAFC"/></svg>',
    'rsi-disputed': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><polygon points="11,2 20,7 20,15 11,20 2,15 2,7" fill="#A855F7" stroke="#F8FAFC" stroke-width="1.8"/><path d="M7 11h8" stroke="#F8FAFC" stroke-width="2"/></svg>',
    'rsi-mineral': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><polygon points="11,2 19,9 15,20 7,20 3,9" fill="#EAB308" stroke="#0B0F14" stroke-width="1.8"/><circle cx="11" cy="11" r="2.4" fill="#0B0F14"/></svg>',
    'rsi-renewable': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="8.5" fill="#10B981" stroke="#0B0F14" stroke-width="1.8"/><path d="M12 5.5L8 12h3.5L10 16.5L14.5 10H11z" fill="#0B0F14"/></svg>',
    'rsi-econ-hub': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><rect x="3" y="3" width="16" height="16" rx="3" fill="#38BDF8" stroke="#0B0F14" stroke-width="1.8"/><path d="M7 15V9h2.5v6M12.5 15V7H15v8" stroke="#0B0F14" stroke-width="1.8"/></svg>',
    'rsi-refugee': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="8.5" fill="#2DD4BF" stroke="#0B0F14" stroke-width="1.8"/><path d="M6.5 14.5L11 7.5l4.5 7z" fill="#0B0F14"/></svg>',
    'rsi-air-mil': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M12 2l2.2 7.2 7.3 2.8v2l-7.3-1.4v5.2l2.5 1.8V21l-4.7-1.2L7.3 21v-1.4l2.5-1.8v-5.2L2.5 14v-2l7.3-2.8z" fill="#EF4444" stroke="#0B0F14" stroke-width="1.2"/></svg>',
    'rsi-air-com': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><path d="M11 2l2 6.8 6.5 2.5v1.8l-6.5-1.2v4.6l2.2 1.6v1.3L11 18.2 6.8 19.4v-1.3l2.2-1.6v-4.6L2.5 13.1v-1.8L9 8.8z" fill="#38BDF8" stroke="#0B0F14" stroke-width="1.1"/></svg>',
    'rsi-sea-nav': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><polygon points="11,2 16,12 14,19 8,19 6,12" fill="#F59E0B" stroke="#0B0F14" stroke-width="1.5"/></svg>',
    'rsi-sea-com': '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><polygon points="10,2 14.5,11 13,17.5 7,17.5 5.5,11" fill="#2DD4BF" stroke="#0B0F14" stroke-width="1.4"/></svg>',
    'rsi-port-deep': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="8.5" fill="#0284C7" stroke="#F8FAFC" stroke-width="1.6"/><path d="M11 6v10M8 9h6M7 13c1 2.2 7 2.2 8 0" fill="none" stroke="#F8FAFC" stroke-width="1.6" stroke-linecap="round"/></svg>',
    'rsi-port-shallow': '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.5" fill="#0D9488" stroke="#0B0F14" stroke-width="1.5"/><circle cx="10" cy="10" r="2.8" fill="#F8FAFC"/></svg>',
    'rsi-airport': '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><rect x="2.5" y="2.5" width="15" height="15" rx="3" fill="#1E293B" stroke="#F8FAFC" stroke-width="1.4"/><path d="M10 4.5l1.4 4.3 4.1 1.6v1.2l-4.1-.8v2.8l1.4 1v.9L10 14.8l-2.8.7v-.9l1.4-1v-2.8l-4.1.8v-1.2l4.1-1.6z" fill="#F8FAFC"/></svg>',
    'rsi-ev-air': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="8.5" fill="#EF4444" stroke="#F8FAFC" stroke-width="1.6"/><path d="M11 5.5v11M5.5 11h11" stroke="#F8FAFC" stroke-width="1.8"/></svg>',
    'rsi-ev-drone': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="9" fill="#0B0F14" stroke="#EF4444" stroke-width="1.8"/><path d="M11 4.5l4.5 9.5-4.5-2-4.5 2z" fill="#EF4444"/></svg>',
    'rsi-ev-missile': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><polygon points="11,1.5 20.5,11 11,20.5 1.5,11" fill="#AE3929" stroke="#F8FAFC" stroke-width="1.5"/><path d="M11 5.5l2.5 5.5h-1.5v5.5h-2V11H8.5z" fill="#F8FAFC"/></svg>',
    'rsi-ev-ad': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="8.5" fill="#0B0F14" stroke="#38BDF8" stroke-width="1.8"/><path d="M6.5 13.5a5 5 0 0 1 9 0M11 7v5" stroke="#38BDF8" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    'rsi-ev-airdrop': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="8.5" fill="#0B0F14" stroke="#2DD4BF" stroke-width="1.8"/><path d="M6.5 10a4.5 4.5 0 0 1 9 0zM8 10l3 4 3-4M9.2 14h3.6v2.6H9.2z" fill="#2DD4BF"/></svg>',
    'rsi-ev-maritime': '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><polygon points="11,2 19,11 11,20 3,11" fill="#0B0F14" stroke="#F59E0B" stroke-width="1.8"/><path d="M7 12c1.3-1.8 2.7-1.8 4 0s2.7 1.8 4 0" stroke="#F59E0B" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    'rsi-ev-clash': '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><polygon points="10,2 18,10 10,18 2,10" fill="#F97316" stroke="#0B0F14" stroke-width="1.6"/><path d="M7 7l6 6M13 7l-6 6" stroke="#0B0F14" stroke-width="1.8"/></svg>',
    'rsi-ev-art': '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#F59E0B" stroke="#0B0F14" stroke-width="1.6"/><circle cx="10" cy="10" r="3" fill="#0B0F14"/></svg>',
    'rsi-capital': '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="5.5" fill="#F8FAFC" stroke="#0B0F14" stroke-width="1.8"/><circle cx="9" cy="9" r="2.2" fill="#AE3929"/></svg>',
  };

  const state = {
    colorBy: 'defacto',       // 'defacto' | 'sovereign' | 'regime' | 'wars'
    showExtended: true,
    showDomBases: true,
    showFgnBases: true,
    showChokepoints: true,
    showDisputed: true,
    showResources: true,
    resourceCat: 'all',
    showPortsAirports: true,
    showCorridors45: true,
    showKinetic90d: true,
    showSocGlobal: true,
    timeBucket: '30d',
    flightClass: 'all',       // 'all' | 'commercial' | 'military' | 'off'
    shipClass: 'all',         // 'all' | 'commercial' | 'naval' | 'off'
    nightVision: false,
    activeWarId: '',
    selectedIso: 'ERI',
    regimes: null,
    extendedGeo: null,
    basesGeo: null,
    chokepointsGeo: null,
    disputedGeo: null,
    resourcesGeo: null,
    portsAirportsGeo: null,
    flagsGeo: null,
    monochromeEconGeo: null,
    capitalsGeo: null,
    defactoVerifiedGeo: null,
    middleEast: null,
    showStrikes: false,
    admin1AfroGeo: null,
    admin1LabelsGeo: null,
    roadsAfroGeo: null,
    pockets45Geo: null,
    attributedPocketsGeo: null,
    corridors45Geo: null,
    kinetic90dGeo: null,
    socGeo: null,
    flightsGeo: null,
    shipsGeo: null,
    actors45: null,
    econActors: null,
    socActors: null,
    actorSearch: '',
    corridorSearch: '',
    selectedCorridorId: '',
    hoveredCorridorId: '',
    _lastDim: '',
    _lastIsSov: null,
    _escBound: false,
    boundMap: null,
    popup: null,
  };

  const DIM_LABELS = {
    military: 'Military',
    economic: 'Economic & Trade',
    political: 'Political',
    sociological: 'Sociological',
  };

  const MIL_CALLSIGN_RX = /^(RCH|CNV|RRR|IAM|CTM|GAF|NAF|EAF|TUAF|FORTE|LAGR|NCHO|NATO|UAEAF|QAF|BAF|RFF|PLF|ROF|HUF|SVK|MMF|SPAR|SAM|EXEC|PAT|DUKE|JAKE|HOMER|SNTRY|EVAC|PACK|GOLD|CLEAN|BLUE|TIGER|VIPER|HAWK|REAPER|DRONE)/i;
  const NAVAL_SHIP_RX = /\b(USS|HMS|FS |ITS |INS |BNS |FGS |SPS |HMCS|ORP |TCG |RFS |USNS|NAVY|WARSHIP|FRIGATE|DESTROYER|CORVETTE|PATROL|COAST GUARD|CG |AUXILIARY|AMPHIBIOUS)\b/i;

  const getDim = () => hook.getState?.()?.dim || 'military';

  const classifyFlight = f => {
    const p = f.properties || {};
    const cs = String(p.callsign || p.name || p.flight || '').trim();
    const isMil = Boolean(
      p.category === 'military' || p.military || p.is_military ||
      /mil|airlift|isr|tanker|awacs|uav|force|state/i.test(String(p.role || p.category || p.source || '')) ||
      MIL_CALLSIGN_RX.test(cs)
    );
    return isMil ? 'military' : 'commercial';
  };

  const classifyShip = f => {
    const p = f.properties || {};
    const name = String(p.name || p.vessel_name || p.shipname || '');
    const st = Number(p.ship_type || p.type_code || 0);
    const kind = String(p.hull || p.vessel_type || p.kind || p.category || '');
    const isNaval = Boolean(
      p.military || p.is_naval || st === 35 || st === 55 ||
      /naval|warship|military|coast guard|patrol|gov/i.test(kind) ||
      NAVAL_SHIP_RX.test(name)
    );
    return isNaval ? 'naval' : 'commercial';
  };

  const loadJson = async path => {
    try { const r = await fetch('/' + path, { credentials: 'omit' }); return r.ok ? await r.json() : null; } catch { return null; }
  };

  const registerBrandIcons = m => {
    for (const [id, svg] of Object.entries(BRAND_SVGS)) {
      if (m.hasImage(id)) continue;
      const img = new Image();
      img.onload = () => { if (!m.hasImage(id)) m.addImage(id, img, { pixelRatio: 2 }); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
  };

  const isLight = () => document.documentElement.dataset.theme === 'light' || (hook.getState?.()?.bm === 'harbor_paper');

  let zoomDetailLoaded = false;
  const loadZoomDetails = async () => {
    if (zoomDetailLoaded) return;
    zoomDetailLoaded = true;
    const [rds, adm1Lbl] = await Promise.all([
      loadJson('data/v1/geo/roads-afro-eurasia.geojson'),
      loadJson('data/v1/geo/admin1-labels-afro-eurasia.geojson'),
    ]);
    state.roadsAfroGeo = rds;
    state.admin1LabelsGeo = adm1Lbl;
    syncLayers();
  };

  const covered = new Set(['SYR', 'IRQ', 'LBN', 'ISR', 'PSE', 'IRN', 'PAK', 'AFG']);
  const outsideCoverage = f => !covered.has(f.properties?.country_iso);
  const excludeLegacy = fc => fc && ({ ...fc, features: fc.features.filter(outsideCoverage) });

  const isSovereignMode = () => {
    const deckMode = window.RSI_V2?.state?.controlMode;
    return deckMode === 'sovereign' || (!deckMode && state.colorBy === 'sovereign');
  };

  const regionalMode = () => {
    const deck = window.RSI_V2?.state;
    if (getDim() !== 'military' || isSovereignMode() || !state.showExtended) return '';
    return 'base' + (deck?.showCaution ? '+claims' : '') + (state.showStrikes ? '+strike' : '');
  };

  // Project only the selected evidence into MapLibre. Claims never replace
  // the underlying control record, including on overlapping Afghan provinces.
  const regionalData = mode => {
    const features = [];
    for (const f of state.middleEast?.features || []) {
      const p = f.properties;
      const { activity, strike_event, ...base } = p;
      if (p.admin_level === 'Oslo') {
        base.color = { 'Oslo-A': '#38BDF8', 'Oslo-B': '#A78BFA', 'Oslo-C': '#CBD5E1' }[p.pcode];
      }
      if (p.kind !== 'claim' || mode.includes('+claims')) {
        features.push({ ...f, properties: base });
      } else {
        features.push({ ...f, properties: { name: p.name, country_iso: p.country_iso,
          kind: 'reference', color: '#94A3B8', actor_label: 'Administrative boundary', source: 'OCHA COD-AB' } });
      }
      if (activity && mode.includes('+claims')) features.push({ ...f, properties: { ...base, ...activity } });
      if (strike_event && mode.includes('+strike')) features.push({ ...f, properties: {
        name: p.name, country_iso: 'IRN', kind: 'strike', color: '#F43F5E',
        actor_label: 'Reported strike · 1–2 Jan 2027 · no territorial change',
        source: 'RSI strike ledger · ' + strike_event, counts_in_totals: false } });
    }
    return { type: 'FeatureCollection', features };
  };

  const initData = async () => {
    // Stage 1 (Critical First-Paint Layers): flags, sovereign polygons, extended polygons, verified pockets, corridors
    const [reg, ext, flg, mono, dfv, c45] = await Promise.all([
      loadJson('data/v1/geo/country-regimes.json'),
      loadJson('data/v1/geo/extended-control-afro-eurasia.geojson'),
      loadJson('data/v1/geo/sovereign-flags-afro-eurasia.geojson'),
      loadJson('data/v1/geo/afro-eurasia-monochrome.geojson'),
      loadJson('data/v1/geo/defacto-verified-pockets.geojson'),
      loadJson('data/v1/geo/corridors-45-expanded.geojson'),
    ]);
    state.regimes = reg; state.extendedGeo = ext; state.flagsGeo = flg;
    state.monochromeEconGeo = mono; state.defactoVerifiedGeo = excludeLegacy(dfv); state.corridors45Geo = c45;
    syncLayers();

    loadJson('data/v1/geo/middle-east-control-defacto.geojson').then(fc => {
      state.middleEast = fc;
      syncLayers();
    });

    // Stage 2 (Deferred Secondary Layers & Actors): loaded right after first paint so 3D globe spins at 60fps
    const [adm1, bases, cp, disp, res, pa, caps, p45, attrP, k90, soc, flt, shp, a45, ea, sa] = await Promise.all([
      loadJson('data/v1/geo/admin1-afro-eurasia.geojson'),
      loadJson('data/v1/geo/orbat-bases.geojson'),
      loadJson('data/v1/geo/maritime-chokepoints.geojson'),
      loadJson('data/v1/geo/disputed-territories.geojson'),
      loadJson('data/v1/geo/natural-resources.geojson'),
      loadJson('data/v1/geo/afro-eurasia-ports-airports.geojson'),
      loadJson('data/v1/geo/afro-eurasia-capitals.geojson'),
      loadJson('data/v1/geo/osint-pockets-45.geojson'),
      loadJson('data/v1/geo/attributed-pockets.geojson'),
      loadJson('data/v1/live/kinetic-events-90d.geojson'),
      loadJson('data/v1/geo/sociological-afro-eurasia.geojson'),
      loadJson('data/v1/live/flights-live.geojson'),
      loadJson('data/v1/live/ships-live.geojson'),
      loadJson('data/v1/geo/actors-45-expanded.json'),
      loadJson('data/v1/geo/econ-actors-afro-eurasia.json'),
      loadJson('data/v1/geo/soc-actors-afro-eurasia.json'),
    ]);
    state.admin1AfroGeo = adm1; state.basesGeo = bases; state.chokepointsGeo = cp; state.disputedGeo = disp;
    state.resourcesGeo = res; state.portsAirportsGeo = pa; state.capitalsGeo = caps;
    state.pockets45Geo = excludeLegacy(p45); state.attributedPocketsGeo = attrP; state.kinetic90dGeo = k90;
    state.socGeo = soc; state.flightsGeo = flt; state.shipsGeo = shp;
    state.actors45 = a45; state.econActors = ea; state.socActors = sa;
    syncLayers();
    const m = hook.getMap?.();
    if (m && m.getZoom() >= 3.0) loadZoomDetails();
  };

  const ANCHOR_MS = Date.parse('2027-01-01T23:59:59Z');
  const BUCKET_DAYS = { '24h': 1, '7d': 7, '30d': 30, '90d': 90, all: 99999 };

  const DIM_CORRIDOR_COLORS = {
    military: { dark: '#C86058', light: '#9E322B' },
    economic: { dark: '#56A9C9', light: '#166789' },
    political: { dark: '#9482C9', light: '#5B469B' },
    sociological: { dark: '#4CB2A6', light: '#1B6F67' },
  };

  const openPopup = (m, lngLat, html, opts = {}) => {
    if (!m || !lngLat) return null;
    const popOpts = {
      maxWidth: 'min(340px, calc(100vw - 24px))',
      closeButton: true,
      closeOnClick: true,
      className: 'rsi-ink-popup',
      ...opts,
    };
    if (window.RSI_POPUP?.show) {
      const pop = window.RSI_POPUP.show(m, lngLat, html, popOpts);
      state.popup = pop || null;
      return state.popup;
    }
    state.popup?.remove?.();
    const pop = new maplibregl.Popup(popOpts).setLngLat(lngLat).setHTML(html).addTo(m);
    state.popup = pop;
    return pop;
  };

  const clearCorridorHighlight = (opts = {}) => {
    const hadSel = Boolean(state.selectedCorridorId || state.hoveredCorridorId);
    state.selectedCorridorId = '';
    state.hoveredCorridorId = '';
    const m = hook.getMap?.();
    if (m) {
      const emptyFilt = ['==', ['get', '_cid'], ''];
      if (m.getLayer('lyr-rsi-corridors-45-active-glow')) m.setFilter('lyr-rsi-corridors-45-active-glow', emptyFilt);
      if (m.getLayer('lyr-rsi-corridors-45-active-core')) m.setFilter('lyr-rsi-corridors-45-active-core', emptyFilt);
      if (m.getLayer('lyr-rsi-corridors-45-glow')) m.setFilter('lyr-rsi-corridors-45-glow', emptyFilt);
    }
    if (!opts.keepPopup && !opts.fromPopupClose) {
      if (window.RSI_POPUP?.close) window.RSI_POPUP.close();
      state.popup?.remove?.();
      state.popup = null;
    }
    const card = $('rsi-expanded-corridors-card');
    if (card && hadSel) {
      card.dataset.sig = '';
      if (typeof polishDeckUI === 'function') polishDeckUI();
    }
  };

  const buildUnverifiedPockets = () => {
    const baseFeats = state.pockets45Geo?.features || [];
    const attrFeats = (state.attributedPocketsGeo?.features || [])
      .filter(f => {
        const t = f?.geometry?.type;
        return t === 'Polygon' || t === 'MultiPolygon';
      })
      .map(f => {
        const p = f.properties || {};
        return {
          ...f,
          properties: {
            ...p,
            actor_label: p.actor_label || p.actor || p.folder || p.name || 'Unverified Field Claim',
            name: p.name || p.actor || 'Unverified Operational Pocket',
            source: p.source || p.source_credit || 'Attributed OSINT Field Claim',
            color: p.color || '#F59E0B',
            corroboration_status: 'single_source_unverified',
            display_badge: 'Unverified Field Claim · OSINT',
            counts_in_totals: false,
          },
        };
      });
    return { type: 'FeatureCollection', features: [...baseFeats, ...attrFeats] };
  };

  const buildCorridors45 = dim => {
    const pal = DIM_CORRIDOR_COLORS[dim] || DIM_CORRIDOR_COLORS.economic;
    const col = isLight() ? pal.light : pal.dark;
    return {
      type: 'FeatureCollection',
      features: (state.corridors45Geo?.features || []).filter(f => {
        const d = String(f.properties?.dim || f.properties?.dimension || '').toLowerCase();
        return !d || d === dim;
      }).map((f, idx) => ({
        ...f,
        properties: {
          ...f.properties,
          _cid: String(f.properties?.corridor_id || f.properties?.name || idx),
          _col: col,
        },
      })),
    };
  };

  const selectCorridor = (cid, feat, lngLat, openDeck = true) => {
    const nextId = String(cid || '');
    if (nextId && nextId === state.selectedCorridorId) {
      clearCorridorHighlight();
      return;
    }
    state.selectedCorridorId = nextId;
    const m = hook.getMap?.();
    if (m) {
      const filt = ['==', ['get', '_cid'], state.selectedCorridorId];
      if (m.getLayer('lyr-rsi-corridors-45-active-glow')) m.setFilter('lyr-rsi-corridors-45-active-glow', filt);
      if (m.getLayer('lyr-rsi-corridors-45-active-core')) m.setFilter('lyr-rsi-corridors-45-active-core', filt);
      if (m.getLayer('lyr-rsi-corridors-45-glow')) m.setFilter('lyr-rsi-corridors-45-glow', filt);
    }
    if (feat && m) {
      const p = feat.properties || {};
      const dim = getDim();
      const pt = lngLat || featureBounds(feat)?.mid;
      if (pt) {
        const pop = openPopup(
          m,
          pt,
          `<strong>${esc(p.name || nextId)}</strong><p class="small"><b>Dimension:</b> ${esc(DIM_LABELS[dim] || dim)} · <b>Region:</b> ${esc(p.region || 'Afro-Eurasia')}${p.status ? ` · <b>Status:</b> ${esc(p.status)}` : ''}</p>${p.detail ? `<p class="small">${esc(p.detail)}</p>` : ''}${p.source ? `<p class="small"><b>Source:</b> ${esc(p.source)}</p>` : ''}`
        );
        if (pop && typeof pop.on === 'function') {
          pop.on('close', () => {
            if (state.selectedCorridorId === nextId) clearCorridorHighlight({ fromPopupClose: true });
          });
        }
      }
    }
    if (openDeck && nextId) {
      const insp = $('inspector');
      if (insp && insp.hidden) {
        const toggleBtn = document.querySelector('#deck-btn, [aria-controls="inspector"]');
        if (toggleBtn) toggleBtn.click(); else insp.hidden = false;
      }
      const corrTab = document.querySelector('#inspector [data-tab="corridors"]');
      if (corrTab && corrTab.getAttribute('aria-pressed') !== 'true') corrTab.click();
      setTimeout(() => {
        const card = $('rsi-expanded-corridors-card');
        if (card) card.dataset.sig = '';
        polishDeckUI();
        setTimeout(() => {
          const activeBtn = document.querySelector(`#rsi-exp-corr-list [data-exp-cid="${CSS.escape(nextId)}"]`);
          if (activeBtn) activeBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }, 60);
      }, 90);
    }
  };

  const buildKinetic90d = () => {
    const showCaution = Boolean(window.RSI_V2?.state?.showCaution);
    const maxDays = BUCKET_DAYS[state.timeBucket] || 30;
    return {
      type: 'FeatureCollection',
      features: (state.kinetic90dGeo?.features || []).filter(f => {
        const p = f.properties || {};
        if (!showCaution && p.counts_in_totals === false) return false;
        if (state.timeBucket !== 'all') {
          const ms = Date.parse(String(p.date || '').slice(0, 10) + 'T12:00:00Z');
          if (!Number.isFinite(ms) || (ANCHOR_MS - ms) / 86400000 > maxDays) return false;
        }
        return true;
      }).map(f => {
        const et = String(f.properties?.event_type || 'ground_clash').toLowerCase();
        const icon = et === 'drone_strike' ? 'rsi-ev-drone'
          : et === 'missile_strike' ? 'rsi-ev-missile'
          : et === 'air_defense' ? 'rsi-ev-ad'
          : et === 'weapon_airdrop' || et === 'airlift' ? 'rsi-ev-airdrop'
          : et === 'maritime_strike' || et === 'naval_mine' ? 'rsi-ev-maritime'
          : et === 'airstrike_uav' ? 'rsi-ev-air'
          : et === 'artillery_missile' ? 'rsi-ev-art'
          : 'rsi-ev-clash';
        return { ...f, properties: { ...f.properties, _icon: icon } };
      }),
    };
  };

  // Single reusable Mercator Canvas Atlas clipping EVERY Afro-Eurasian country's flag inside its exact sovereign borders
  let flagAtlasPromise = null;
  const FLAG_BOUNDS = [[-26, 74], [180, 74], [180, -36], [-26, -36]];

  const buildAfroFlagAtlas = async () => {
    const polys = state.monochromeEconGeo?.features || [];
    const flags = state.flagsGeo?.features || [];
    if (!polys.length || !flags.length) return null;
    const codeByIso = new Map();
    for (const f of flags) {
      const p = f.properties || {};
      const iso3 = String(p.iso3 || p.country_iso || '').toUpperCase();
      const iso2 = String(p.iso2 || '').toLowerCase();
      if (iso3 && iso2) codeByIso.set(iso3, iso2);
    }
    const W = 2048, H = 1280;
    const LON_MIN = -26, LON_MAX = 180, LAT_MAX = 74, LAT_MIN = -36;
    const merc = y => Math.asinh(Math.tan(Math.max(-80, Math.min(80, y)) * Math.PI / 180)) * 180 / Math.PI;
    const mTop = merc(LAT_MAX), mBot = merc(LAT_MIN), mSpan = mTop - mBot;
    const toX = lon => ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * W;
    const toY = lat => ((mTop - merc(lat)) / mSpan) * H;

    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');

    await Promise.all(polys.map(async feat => {
      const iso = String(feat.properties?.country_iso || feat.properties?.iso3 || '').toUpperCase();
      const iso2 = codeByIso.get(iso);
      if (!iso2) return;
      const img = new Image();
      img.src = `/assets/flags/${iso2}.svg`;
      try { await img.decode(); } catch { return; }

      const geom = feat.geometry;
      if (!geom) return;
      const polygons = geom.type === 'Polygon' ? [geom.coordinates] : (geom.type === 'MultiPolygon' ? geom.coordinates : []);
      const path = new Path2D();
      // Compute draw bbox from the largest in-bounds polygon (mainland) so overseas islands / antimeridian tails never stretch the flag
      let bestArea = -1, ml = Infinity, mt = Infinity, mr = -Infinity, mb = -Infinity;
      for (const rings of polygons) {
        if (!rings || !rings.length) continue;
        let rl = Infinity, rt = Infinity, rr = -Infinity, rb = -Infinity, inBounds = false;
        const outer = rings[0] || [];
        for (const [lon, lat] of outer) {
          if (lon < LON_MIN - 2 || lon > LON_MAX + 2 || lat < LAT_MIN - 2 || lat > LAT_MAX + 2) continue;
          inBounds = true;
          const x = toX(lon), y = toY(lat);
          if (x < rl) rl = x; if (x > rr) rr = x;
          if (y < rt) rt = y; if (y > rb) rb = y;
        }
        if (!inBounds) continue;
        const area = (rr - rl) * (rb - rt);
        if (area > bestArea) { bestArea = area; ml = rl; mt = rt; mr = rr; mb = rb; }
        for (const ring of rings) {
          ring.forEach(([lon, lat], i) => {
            const x = toX(Math.max(LON_MIN, Math.min(LON_MAX, lon)));
            const y = toY(Math.max(LAT_MIN, Math.min(LAT_MAX, lat)));
            if (i) path.lineTo(x, y); else path.moveTo(x, y);
          });
          path.closePath();
        }
      }
      if (!(mr > ml && mb > mt)) return;
      g.save();
      g.clip(path, 'evenodd');
      g.drawImage(img, ml, mt, mr - ml, mb - mt);
      g.restore();
    }));
    return canvas;
  };

  // --- High-IQ 4-Tier GPU-Native Strategic Zoom LOD Curves (Desktop & Mobile, zero per-frame JS!) ---
  const isMobileLod = () => Boolean(window.matchMedia?.('(max-width: 960px), (pointer: coarse)')?.matches || window.innerWidth <= 960);
  const FLAG_OPACITY_STD = ['interpolate', ['linear'], ['zoom'], 1, 0.36, 4.5, 0.32, 6.2, 0.14, 7.8, 0.0];
  const FLAG_OPACITY_SOC = ['interpolate', ['linear'], ['zoom'], 1, 0.14, 4.5, 0.12, 6.2, 0.04, 7.8, 0.0];
  const ECON_MONO_OPACITY = ['interpolate', ['linear'], ['zoom'], 1, 0.85, 5.2, 0.72, 7.2, 0.28, 9.0, 0.06];
  const SOV_MONO_OPACITY = light => ['interpolate', ['linear'], ['zoom'], 1, light ? 0.65 : 0.72, 5.2, light ? 0.54 : 0.60, 7.2, 0.20, 9.0, 0.04];
  const meFillOpacityAt = mult => ['match', ['get', 'kind'],
    'control', +(0.32 * mult).toFixed(3),
    'claim', +(0.14 * mult).toFixed(3),
    'strike', +(0.45 * mult).toFixed(3),
    ['case', ['==', ['get', 'admin_level'], 'Oslo'], +(0.17 * mult).toFixed(3), 0]
  ];
  const ME_FILL_OPACITY = ['interpolate', ['linear'], ['zoom'],
    1, meFillOpacityAt(1),
    6.2, meFillOpacityAt(0.85),
    7.5, meFillOpacityAt(0.44),
    9.5, meFillOpacityAt(0.19)
  ];
  const EXT_FILL_OPACITY = ['interpolate', ['linear'], ['zoom'],
    1, ['get', '_op'],
    6.2, ['*', ['get', '_op'], 0.85],
    7.5, ['*', ['get', '_op'], 0.45],
    9.5, ['*', ['get', '_op'], 0.20]
  ];
  const POCKET_FILL_OPACITY = ['interpolate', ['linear'], ['zoom'], 1, 0.34, 6.2, 0.26, 8.0, 0.14, 10.2, 0.06];
  const DEFACTO_V_FILL_OPACITY = ['interpolate', ['linear'], ['zoom'], 1, 0.38, 6.2, 0.30, 8.0, 0.16, 10.2, 0.07];
  const CORRIDOR_CORE_OPACITY = ['interpolate', ['linear'], ['zoom'], 1.0, 0.72, 6.5, 0.68, 8.8, 0.56, 10.6, 0.20, 12.2, 0.04];
  const CORRIDOR_CASING_OPACITY = ['interpolate', ['linear'], ['zoom'], 1.0, 0.36, 6.5, 0.32, 8.8, 0.22, 10.6, 0.07, 12.2, 0.0];
  const CORRIDOR_GLOW_OPACITY = ['interpolate', ['linear'], ['zoom'], 1.0, 0.42, 8.8, 0.36, 11.0, 0.14, 12.2, 0.03];
  const CORRIDOR_ACTIVE_CORE_OPACITY = ['interpolate', ['linear'], ['zoom'], 1.0, 0.94, 8.8, 0.86, 11.0, 0.40, 12.2, 0.10];

  const formatZoomTier = z => {
    const zv = Number.isFinite(z) ? z.toFixed(1) : '4.6';
    if (z < 3.8) return `Strategic Global (z${zv})`;
    if (z < 6.2) return `Operational Theater (z${zv})`;
    if (z < 8.0) return `Tactical Corridor (z${zv})`;
    if (z < 12.5) return `Local Terrain HD (z${zv})`;
    return `Local Street & POI HD (z${zv})`;
  };

  const updateZoomTierStamp = m => {
    const elZ = $('ztier');
    if (elZ && m && typeof m.getZoom === 'function') {
      elZ.textContent = formatZoomTier(m.getZoom());
    }
  };

  const applyStrategicZoomRanges = m => {
    if (!m || typeof m.setLayerZoomRange !== 'function') return;
    const mob = isMobileLod();
    const ranges = [
      ['lyr-rsi-roads-afro', mob ? 5.8 : 5.0, 12.8],
      ['lyr-rsi-admin1-labels', mob ? 5.4 : 4.6, 10.8],
      ['lyr-rsi-admin1-afro', mob ? 4.4 : 3.6, 24],
      ['lyr-rsi-ports-airports', mob ? 4.0 : 3.4, 24],
      ['lyr-rsi-resources', mob ? 4.0 : 3.4, 24],
      ['lyr-admin1-line', mob ? 4.4 : 3.6, 24],
      ['lyr-admin1-labels', mob ? 5.4 : 4.6, 10.8],
      ['core-control-line', mob ? 5.8 : 5.2, 24],
      ['core-control-claim', mob ? 5.8 : 5.2, 24],
      ['priority-fill', mob ? 5.8 : 5.2, 24],
      ['priority-line', mob ? 5.8 : 5.2, 24],
      ['woreda-fill', mob ? 6.8 : 6.2, 24],
      ['woreda-line', mob ? 6.8 : 6.2, 24],
      ['eth-control-outline', mob ? 6.8 : 6.2, 24],
      ['eth-contested', mob ? 6.8 : 6.2, 24],
      ['rsi-omt-admin1-boundary', mob ? 5.2 : 4.5, 24],
      ['rsi-omt-admin2-boundary', mob ? 5.8 : 5.2, 24],
      ['rsi-omt-admin3-boundary', mob ? 6.8 : 6.2, 24],
    ];
    for (const [id, minz, maxz] of ranges) {
      if (m.getLayer(id)) {
        try { m.setLayerZoomRange(id, minz, maxz); } catch (_) {}
      }
    }
  };

  const ensureAfroFlagAtlas = m => {
    if (!m || m.getSource('rsi-afro-flag-atlas') || !state.monochromeEconGeo?.features?.length || !state.flagsGeo?.features?.length) return;
    if (!flagAtlasPromise) flagAtlasPromise = buildAfroFlagAtlas();
    flagAtlasPromise.then(canvas => {
      if (!canvas || m !== hook.getMap?.() || m.getSource('rsi-afro-flag-atlas')) return;
      m.addSource('rsi-afro-flag-atlas', { type: 'canvas', canvas, animate: false, coordinates: FLAG_BOUNDS });
      const beforeId = m.getLayer('lyr-rsi-admin1-afro') ? 'lyr-rsi-admin1-afro' : (m.getLayer('lyr-rsi-ext-labels') ? 'lyr-rsi-ext-labels' : undefined);
      m.addLayer({ id: 'lyr-rsi-afro-flag-atlas', type: 'raster', source: 'rsi-afro-flag-atlas', layout: { visibility: 'none' }, paint: { 'raster-opacity': FLAG_OPACITY_STD, 'raster-fade-duration': 0 } }, beforeId);
      syncLayers();
    });
  };

  const extractActorList = (raw, fallbackDim) => {
    if (!raw) return [];
    const arr = Array.isArray(raw)
      ? raw
      : Array.isArray(raw.actors) ? raw.actors
      : Array.isArray(raw.items) ? raw.items
      : Array.isArray(raw.data) ? raw.data
      : Array.isArray(raw.features) ? raw.features.map(f => f?.properties || {})
      : [];
    return arr.filter(Boolean).map(a => ({
      id: String(a.actor_id || a.id || a.slug || a.name || ''),
      name: String(a.name || a.label || a.title || ''),
      acronym: String(a.acronym || a.short_name || ''),
      dim: String(a.domain || a.dim || a.dimension || fallbackDim || '').toLowerCase(),
      category: String(a.category || a.sector || a.sub_type || a.type || ''),
      region: String(a.region || a.theater || ''),
      hq: String(a.hq_country_iso || a.country_iso || a.iso || ''),
      countries: Array.isArray(a.operating_countries_iso) ? a.operating_countries_iso : (Array.isArray(a.countries_iso) ? a.countries_iso : []),
      summary: String(a.summary || a.description || a.note || a.role || ''),
      source: String(a.source || ''),
    })).filter(a => a.name);
  };

  const getExpandedActorsForDim = dim => {
    const combined = [
      ...extractActorList(state.actors45, '').filter(a => !a.dim || a.dim === dim),
      ...(dim === 'economic' ? extractActorList(state.econActors, 'economic') : []),
      ...(dim === 'sociological' ? extractActorList(state.socActors, 'sociological') : []),
    ];
    const seen = new Set();
    const out = [];
    for (const a of combined) {
      const key = (a.name || a.id).toLowerCase().trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(a);
    }
    out.sort((x, y) => x.name.localeCompare(y.name));
    return out;
  };

  const featureBounds = feat => {
    const coords = [];
    const walk = c => {
      if (!Array.isArray(c)) return;
      if (typeof c[0] === 'number' && typeof c[1] === 'number') coords.push(c);
      else c.forEach(walk);
    };
    walk(feat?.geometry?.coordinates);
    if (!coords.length) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of coords) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    return { bounds: [[minX, minY], [maxX, maxY]], mid: coords[Math.floor(coords.length / 2)] };
  };

  const buildPortsAirports = () => ({
    type: 'FeatureCollection',
    features: (state.portsAirportsGeo?.features || []).map(f => ({
      ...f,
      properties: {
        ...f.properties,
        _icon: f.properties.kind === 'deepwater_port' ? 'rsi-port-deep' : f.properties.kind === 'shallow_port' ? 'rsi-port-shallow' : 'rsi-airport',
      },
    })),
  });

  const buildBasesFiltered = () => ({
    type: 'FeatureCollection',
    features: (state.basesGeo?.features || []).filter(f => {
      const bt = f.properties?.base_type || 'domestic';
      return (bt === 'domestic' && state.showDomBases) || (bt === 'foreign' && state.showFgnBases);
    }).map(f => ({ ...f, properties: { ...f.properties, _icon: f.properties.base_type === 'foreign' ? 'rsi-base-fgn' : 'rsi-base-dom' } })),
  });

  const buildResourcesFiltered = () => ({
    type: 'FeatureCollection',
    features: state.showResources
      ? (state.resourcesGeo?.features || []).filter(f => state.resourceCat === 'all' || f.properties?.category === state.resourceCat)
          .map(f => ({ ...f, properties: { ...f.properties, _icon: f.properties.category === 'renewables' ? 'rsi-renewable' : f.properties.category === 'economic_hub' ? 'rsi-econ-hub' : 'rsi-mineral' } }))
      : [],
  });

  const buildFlightsClassified = dim => ({
    type: 'FeatureCollection',
    features: state.flightClass === 'off' ? [] : (state.flightsGeo?.features || []).map(f => {
      const cls = classifyFlight(f);
      return { ...f, properties: { ...(f.properties || {}), _fclass: cls, _icon: cls === 'military' ? 'rsi-air-mil' : 'rsi-air-com', _hdg: Number(f.properties?.heading_deg) || 0 } };
    }).filter(f => {
      if (state.flightClass !== 'all') return f.properties._fclass === state.flightClass;
      if (dim === 'military') return f.properties._fclass === 'military';
      if (dim === 'economic') return f.properties._fclass === 'commercial';
      return false;
    }),
  });

  const buildShipsClassified = dim => ({
    type: 'FeatureCollection',
    features: state.shipClass === 'off' ? [] : (state.shipsGeo?.features || []).map(f => {
      const cls = classifyShip(f);
      return { ...f, properties: { ...(f.properties || {}), _sclass: cls, _icon: cls === 'naval' ? 'rsi-sea-nav' : 'rsi-sea-com', _hdg: Number(f.properties?.heading_deg) || 0 } };
    }).filter(f => {
      if (state.shipClass !== 'all') return f.properties._sclass === state.shipClass;
      if (dim === 'military') return f.properties._sclass === 'naval';
      if (dim === 'economic') return f.properties._sclass === 'commercial';
      return false;
    }),
  });

  const buildExtendedStyled = dim => {
    if (!state.extendedGeo) return { type: 'FeatureCollection', features: [] };
    const reg = state.regimes;
    const palette = reg?.regime_palette || {};
    const countries = reg?.countries || {};
    const activeWar = state.activeWarId && reg?.active_wars?.find(w => w.id === state.activeWarId);
    const warSet = new Set(activeWar ? activeWar.countries : []);
    const extSet = new Set(activeWar ? activeWar.external_links : []);
    const effectiveMode = dim === 'political' && state.colorBy === 'defacto' ? 'regime' : state.colorBy;

    return {
      type: 'FeatureCollection',
      features: (state.extendedGeo.features || []).filter(f => dim !== 'military' || outsideCoverage(f)).map(f => {
        const p = f.properties || {};
        const iso = p.country_iso || '';
        let fill = (dim === 'economic' ? (p.econ_color || p.color) : p.color) || '#64748B';
        let opacity = dim === 'economic' ? 0.16 : 0.24;
        if (effectiveMode === 'regime' && countries[iso]) {
          fill = palette[countries[iso].regime_type] || '#64748B';
          opacity = 0.30;
        } else if (effectiveMode === 'wars') {
          if (activeWar) {
            if (warSet.has(iso)) { fill = '#EF4444'; opacity = 0.44; }
            else if (extSet.has(iso)) { fill = '#F59E0B'; opacity = 0.28; }
            else { fill = '#334155'; opacity = 0.08; }
          } else {
            const inAnyWar = (countries[iso]?.active_wars || []).length > 0;
            fill = inAnyWar ? '#EF4444' : '#334155';
            opacity = inAnyWar ? 0.32 : 0.08;
          }
        } else if (effectiveMode === 'sovereign' && dim !== 'economic') {
          opacity = 0.14;
        }
        return { ...f, properties: { ...p, _fill: fill, _op: opacity } };
      }),
    };
  };

  const buildLabelGeo = () => {
    if (state.flagsGeo?.features?.length) {
      return {
        type: 'FeatureCollection',
        features: state.flagsGeo.features.map(f => ({
          type: 'Feature',
          properties: { name: String(f.properties?.name || f.properties?.iso3 || '').toUpperCase() },
          geometry: f.geometry,
        })),
      };
    }
    return {
      type: 'FeatureCollection',
      features: EXT_LABELS.map(([name, lon, lat]) => ({
        type: 'Feature',
        properties: { name },
        geometry: { type: 'Point', coordinates: [lon, lat] },
      })),
    };
  };

  const isMapStyleReady = m => Boolean(m && m.getStyle?.()?.layers?.length);

  const ensureLayers = m => {
    if (!isMapStyleReady(m)) return false;
    registerBrandIcons(m);
    const before = m.getLayer('lyr-events-verified') ? 'lyr-events-verified' : undefined;
    const dim = getDim();
    const mob = isMobileLod();

    if (!m.getSource('rsi-ext-control')) {
      m.addSource('rsi-ext-control', { type: 'geojson', data: buildExtendedStyled(dim) });
      m.addLayer({ id: 'lyr-rsi-ext-fill', type: 'fill', source: 'rsi-ext-control', paint: { 'fill-color': ['get', '_fill'], 'fill-opacity': EXT_FILL_OPACITY } }, before);
      m.addLayer({ id: 'lyr-rsi-ext-line', type: 'line', source: 'rsi-ext-control', paint: { 'line-color': ['get', '_fill'], 'line-width': 0.9, 'line-opacity': 0.48 } }, before);
    }
    if (!m.getSource('rsi-ext-labels')) {
      m.addSource('rsi-ext-labels', { type: 'geojson', data: buildLabelGeo() });
      m.addLayer({
        id: 'lyr-rsi-ext-labels', type: 'symbol', source: 'rsi-ext-labels', minzoom: 1.0, maxzoom: 7.8,
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 1.0, 8.5, 2.5, 9.5, 5, 11.5], 'text-letter-spacing': 0.12 },
        paint: { 'text-color': '#CBD5E1', 'text-halo-color': '#0B0F14', 'text-halo-width': 1.6, 'text-opacity': 0.85 },
      });
    }
    if (!m.getSource('rsi-soc-global')) {
      m.addSource('rsi-soc-global', { type: 'geojson', data: state.socGeo || { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'lyr-rsi-soc-corridors', type: 'line', source: 'rsi-soc-global', minzoom: 1.0, filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': '#2DD4BF', 'line-width': 2.2, 'line-opacity': 0.72, 'line-dasharray': [4, 2] } }, before);
      m.addLayer({ id: 'lyr-rsi-soc-hubs', type: 'symbol', source: 'rsi-soc-global', minzoom: 3.4, filter: ['==', ['geometry-type'], 'Point'], layout: { 'icon-image': 'rsi-refugee', 'icon-size': 0.82, 'icon-allow-overlap': true } });
    }
    if (!m.getSource('rsi-resources')) {
      m.addSource('rsi-resources', { type: 'geojson', data: buildResourcesFiltered() });
      m.addLayer({ id: 'lyr-rsi-resources', type: 'symbol', source: 'rsi-resources', minzoom: mob ? 4.0 : 3.4, layout: { 'icon-image': ['get', '_icon'], 'icon-size': 0.82, 'icon-allow-overlap': false } });
    }
    if (!m.getSource('rsi-ports-airports')) {
      m.addSource('rsi-ports-airports', { type: 'geojson', data: buildPortsAirports() });
      m.addLayer({ id: 'lyr-rsi-ports-airports', type: 'symbol', source: 'rsi-ports-airports', minzoom: mob ? 4.0 : 3.4, layout: { 'icon-image': ['get', '_icon'], 'icon-size': 0.78, 'icon-allow-overlap': false } });
    }
    ensureAfroFlagAtlas(m);
    const monoBefore = m.getLayer('lyr-admin1-line') ? 'lyr-admin1-line' : (m.getLayer('lyr-nile') ? 'lyr-nile' : before);
    if (!m.getSource('rsi-monochrome-econ')) {
      m.addSource('rsi-monochrome-econ', { type: 'geojson', data: state.monochromeEconGeo || { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'lyr-rsi-mono-econ-fill', type: 'fill', source: 'rsi-monochrome-econ', paint: { 'fill-color': '#0F172A', 'fill-opacity': ECON_MONO_OPACITY } }, monoBefore);
      m.addLayer({ id: 'lyr-rsi-mono-econ-line', type: 'line', source: 'rsi-monochrome-econ', paint: { 'line-color': '#334155', 'line-width': 0.9, 'line-opacity': 0.65 } }, monoBefore);
    }
    if (!m.getSource('rsi-capitals')) {
      m.addSource('rsi-capitals', { type: 'geojson', data: state.capitalsGeo || { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'lyr-rsi-capitals', type: 'symbol', source: 'rsi-capitals', minzoom: 3.2, layout: { 'icon-image': 'rsi-capital', 'icon-size': 0.72, 'text-field': ['get', 'capital_name'], 'text-font': ['Noto Sans Regular'], 'text-size': 9.5, 'text-offset': [0, 1.0], 'text-anchor': 'top', 'icon-allow-overlap': false }, paint: { 'text-color': '#E2E8F0', 'text-halo-color': '#0B0F14', 'text-halo-width': 1.4 } });
    }
    if (!m.getSource('rsi-pockets-45')) {
      m.addSource('rsi-pockets-45', { type: 'geojson', data: buildUnverifiedPockets() });
      m.addLayer({ id: 'lyr-rsi-pockets-45-fill', type: 'fill', source: 'rsi-pockets-45', layout: { visibility: 'none' }, paint: { 'fill-color': ['coalesce', ['get', 'color'], '#F59E0B'], 'fill-opacity': POCKET_FILL_OPACITY } }, before);
      m.addLayer({ id: 'lyr-rsi-pockets-45-line', type: 'line', source: 'rsi-pockets-45', layout: { visibility: 'none' }, paint: { 'line-color': '#F59E0B', 'line-width': 2.0, 'line-dasharray': [3, 2], 'line-opacity': 0.92 } }, before);
    }
    if (!m.getSource('rsi-me')) {
      srcSigs.delete('rsi-me');
      m.addSource('rsi-me', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      const common = { source: 'rsi-me', layout: { visibility: 'none' } };
      m.addLayer({ ...common, id: 'lyr-rsi-me-fill', type: 'fill', paint: {
        'fill-color': ['get', 'color'],
        'fill-opacity': ME_FILL_OPACITY
      } }, before);
      for (const kind of ['reference', 'control', 'claim', 'strike']) {
        m.addLayer({ ...common, id: 'lyr-rsi-me-' + kind, type: 'line',
          filter: ['==', ['get', 'kind'], kind], minzoom: kind === 'reference' ? 5 : 0,
          paint: { 'line-color': ['get', 'color'], 'line-opacity': kind === 'reference' ? 0.52 : 0.85,
            'line-width': kind === 'strike' ? 2 : 0.9,
            ...(kind === 'claim' ? { 'line-dasharray': [3, 2] } : {}) } }, before);
      }
    }

    if (!m.getSource('rsi-defacto-verified')) {
      m.addSource('rsi-defacto-verified', { type: 'geojson', data: state.defactoVerifiedGeo || { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'lyr-rsi-defacto-v-fill', type: 'fill', source: 'rsi-defacto-verified', layout: { visibility: 'none' }, paint: { 'fill-color': ['coalesce', ['get', 'color'], '#EF4444'], 'fill-opacity': DEFACTO_V_FILL_OPACITY } }, before);
      m.addLayer({ id: 'lyr-rsi-defacto-v-line', type: 'line', source: 'rsi-defacto-verified', layout: { visibility: 'none' }, paint: { 'line-color': ['coalesce', ['get', 'color'], '#F8FAFC'], 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 1.15, 6, 1.65, 10, 2.0], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0.84, 8.5, 0.72, 11, 0.35] } }, before);
    }
    if (!m.getSource('rsi-admin1-afro')) {
      m.addSource('rsi-admin1-afro', { type: 'geojson', data: state.admin1AfroGeo || { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'lyr-rsi-admin1-afro', type: 'line', source: 'rsi-admin1-afro', minzoom: mob ? 4.4 : 3.6, paint: { 'line-color': '#94A3B8', 'line-width': ['interpolate', ['linear'], ['zoom'], 3.6, 0.55, 6.0, 1.1, 10, 1.45], 'line-opacity': 0.58 } }, 'lyr-rsi-ext-labels');
    }
    if (!m.getSource('rsi-roads-afro')) {
      m.addSource('rsi-roads-afro', { type: 'geojson', data: state.roadsAfroGeo || { type: 'FeatureCollection', features: [] } });
      m.addLayer({
        id: 'lyr-rsi-roads-afro', type: 'line', source: 'rsi-roads-afro', minzoom: mob ? 5.8 : 5.0, maxzoom: 12.8,
        paint: {
          'line-color': ['case', ['==', ['get', 't'], 'M'], '#D97706', '#64748B'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 5.0, ['case', ['==', ['get', 't'], 'M'], 0.95, 0.5], 8.0, ['case', ['==', ['get', 't'], 'M'], 1.7, 1.0]],
          'line-opacity': ['interpolate', ['linear'], ['zoom'],
            5.0, ['case', ['==', ['get', 't'], 'M'], 0.62, 0.42],
            10.5, ['case', ['==', ['get', 't'], 'M'], 0.54, 0.34],
            12.5, 0.0
          ],
        },
      }, 'lyr-rsi-ext-labels');
    }
    if (!m.getSource('rsi-admin1-labels')) {
      m.addSource('rsi-admin1-labels', { type: 'geojson', data: state.admin1LabelsGeo || { type: 'FeatureCollection', features: [] } });
      m.addLayer({
        id: 'lyr-rsi-admin1-labels', type: 'symbol', source: 'rsi-admin1-labels', minzoom: mob ? 5.4 : 4.6, maxzoom: 10.8,
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4.6, 8.5, 7.0, 10.5], 'text-max-width': 8 },
        paint: { 'text-color': '#94A3B8', 'text-halo-color': '#0B0F14', 'text-halo-width': 1.3, 'text-opacity': 0.82 },
      }, 'lyr-rsi-ext-labels');
    }
    if (!m.getSource('rsi-corridors-45')) {
      m.addSource('rsi-corridors-45', { type: 'geojson', data: buildCorridors45(dim) });
      m.addLayer({
        id: 'lyr-rsi-corridors-45-casing', type: 'line', source: 'rsi-corridors-45', minzoom: 1.0,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': isLight() ? '#F4EFE6' : '#0B0F14', 'line-width': ['interpolate', ['linear'], ['zoom'], 1.0, 2.1, 5.5, 2.8, 8.5, 3.4], 'line-opacity': CORRIDOR_CASING_OPACITY },
      }, before);
      m.addLayer({
        id: 'lyr-rsi-corridors-45-glow', type: 'line', source: 'rsi-corridors-45', minzoom: 1.0,
        filter: ['==', ['get', '_cid'], state.selectedCorridorId || state.hoveredCorridorId || ''],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['get', '_col'], 'line-width': 6.5, 'line-blur': 3.5, 'line-opacity': CORRIDOR_GLOW_OPACITY },
      }, before);
      m.addLayer({
        id: 'lyr-rsi-corridors-45', type: 'line', source: 'rsi-corridors-45', minzoom: 1.0,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['get', '_col'], 'line-width': ['interpolate', ['linear'], ['zoom'], 1.0, 1.1, 5.5, 1.6, 8.5, 2.0], 'line-opacity': CORRIDOR_CORE_OPACITY },
      }, before);
      m.addLayer({
        id: 'lyr-rsi-corridors-45-active-glow', type: 'line', source: 'rsi-corridors-45',
        filter: ['==', ['get', '_cid'], state.selectedCorridorId || ''],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#E5A93C', 'line-width': 7.0, 'line-blur': 3.5, 'line-opacity': CORRIDOR_GLOW_OPACITY },
      }, before);
      m.addLayer({
        id: 'lyr-rsi-corridors-45-active-core', type: 'line', source: 'rsi-corridors-45',
        filter: ['==', ['get', '_cid'], state.selectedCorridorId || ''],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#FEF3C7', 'line-width': 2.2, 'line-opacity': CORRIDOR_ACTIVE_CORE_OPACITY },
      }, before);
      m.addLayer({
        id: 'lyr-rsi-corridors-45-hit', type: 'line', source: 'rsi-corridors-45', minzoom: 1.0,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#000000', 'line-width': 14, 'line-opacity': 0.01 },
      }, before);
    }
    if (!m.getSource('rsi-kinetic-90d')) {
      m.addSource('rsi-kinetic-90d', { type: 'geojson', data: buildKinetic90d() });
      m.addLayer({ id: 'lyr-rsi-kinetic-90d', type: 'symbol', source: 'rsi-kinetic-90d', minzoom: 4.2, layout: { 'icon-image': ['get', '_icon'], 'icon-size': 0.72, 'icon-allow-overlap': false } });
    }
    if (!m.getSource('rsi-chokepoints')) {
      m.addSource('rsi-chokepoints', { type: 'geojson', data: state.chokepointsGeo || { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'lyr-rsi-chokepoints', type: 'symbol', source: 'rsi-chokepoints', minzoom: 1.0, layout: { 'icon-image': 'rsi-chokepoint', 'icon-size': 0.85, 'icon-allow-overlap': true } });
    }
    if (!m.getSource('rsi-disputed')) {
      m.addSource('rsi-disputed', { type: 'geojson', data: state.disputedGeo || { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'lyr-rsi-disputed', type: 'symbol', source: 'rsi-disputed', minzoom: 3.8, layout: { 'icon-image': 'rsi-disputed', 'icon-size': 0.78, 'icon-allow-overlap': false } });
    }
    if (!m.getSource('rsi-bases-175')) {
      m.addSource('rsi-bases-175', { type: 'geojson', data: buildBasesFiltered() });
      m.addLayer({ id: 'lyr-rsi-bases-175', type: 'symbol', source: 'rsi-bases-175', minzoom: 4.0, layout: { 'icon-image': ['get', '_icon'], 'icon-size': 0.76, 'icon-allow-overlap': false } });
    }
    if (!m.getSource('rsi-flights-cls')) {
      m.addSource('rsi-flights-cls', { type: 'geojson', data: buildFlightsClassified(dim) });
      m.addLayer({ id: 'lyr-rsi-flights-cls', type: 'symbol', source: 'rsi-flights-cls', minzoom: 4.4, layout: { 'icon-image': ['get', '_icon'], 'icon-size': 0.76, 'icon-rotate': ['get', '_hdg'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': false } });
    }
    if (!m.getSource('rsi-ships-cls')) {
      m.addSource('rsi-ships-cls', { type: 'geojson', data: buildShipsClassified(dim) });
      m.addLayer({ id: 'lyr-rsi-ships-cls', type: 'symbol', source: 'rsi-ships-cls', minzoom: 4.6, layout: { 'icon-image': ['get', '_icon'], 'icon-size': 0.72, 'icon-rotate': ['get', '_hdg'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': false } });
    }
    return true;
  };

  const bindMapHandlers = m => {
    if (!m || state.boundMap === m) return;
    state.boundMap = m;
    m.on('style.load', () => { srcSigs.clear(); ensureLayers(m); syncLayers(); });
    m.on('zoomend', () => {
      updateZoomTierStamp(m);
      if (!zoomDetailLoaded && m.getZoom() >= 3.0) loadZoomDetails();
    });
    updateZoomTierStamp(m);

    const showPop = (lngLat, html, opts) => openPopup(m, lngLat, html, opts);

    const interactive = ['lyr-rsi-bases-175', 'lyr-rsi-resources', 'lyr-rsi-ports-airports', 'lyr-rsi-chokepoints', 'lyr-rsi-disputed', 'lyr-rsi-soc-hubs', 'lyr-rsi-flights-cls', 'lyr-rsi-ships-cls', 'lyr-rsi-kinetic-90d', 'lyr-rsi-corridors-45-hit', 'lyr-rsi-corridors-45', 'lyr-rsi-defacto-v-fill', 'lyr-rsi-pockets-45-fill', 'lyr-rsi-me-fill'];
    interactive.forEach(lid => {
      m.on('mouseenter', lid, () => { m.getCanvas().style.cursor = 'pointer'; });
      m.on('mouseleave', lid, () => { m.getCanvas().style.cursor = ''; });
    });
    m.on('mousemove', 'lyr-rsi-corridors-45-hit', e => {
      const cid = String(e.features?.[0]?.properties?._cid || '');
      if (cid !== state.hoveredCorridorId) {
        state.hoveredCorridorId = cid;
        if (m.getLayer('lyr-rsi-corridors-45-glow')) {
          m.setFilter('lyr-rsi-corridors-45-glow', ['==', ['get', '_cid'], state.selectedCorridorId || cid]);
        }
      }
    });
    m.on('mouseleave', 'lyr-rsi-corridors-45-hit', () => {
      state.hoveredCorridorId = '';
      if (m.getLayer('lyr-rsi-corridors-45-glow')) {
        m.setFilter('lyr-rsi-corridors-45-glow', ['==', ['get', '_cid'], state.selectedCorridorId || '']);
      }
    });

    m.on('click', 'lyr-rsi-me-fill', e => {
      const mode = regionalMode();
      if (!mode) return;
      const rows = e.features.map(f => f.properties).filter(p =>
        (p.kind !== 'claim' || mode.includes('+claims')) && (p.kind !== 'strike' || mode.includes('+strike')));
      if (!rows.length) return;
      const badges = { control: 'B · broad administration', claim: 'C · unverified activity / context only',
        strike: 'Strike report', reference: 'Boundary only' };
      showPop(e.lngLat, '<strong>' + esc(rows[0].name + ' · ' + rows[0].country_iso) + '</strong>' +
        rows.map(p => '<p class="small">' + esc(badges[p.kind]) + '<br>' + esc(p.actor_label) +
          '<br>' + esc(p.source) + '</p>').join('') + '<p class="small">2 Jan 2027 · Administrative units, not front lines</p>');
      state.regionalPopup = state.popup;
    });
    m.on('click', 'lyr-rsi-pockets-45-fill', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.actor_label || p.faction || p.name)} (${esc(p.country_iso || '')})</strong><p class="small"><span class="k-delta k-warn">Unverified Field Claim · OSINT</span><br><b>Zone:</b> ${esc(p.name)} · <b>Counts in Verified Totals:</b> No<br><b>Source:</b> ${esc(p.source || 'OSINT Attribution')}</p>`);
    });
    m.on('click', 'lyr-rsi-defacto-v-fill', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.actor_label || p.name)} (${esc(p.country_iso)})</strong><p class="small"><span class="k-delta k-pos">De Facto Operational Pocket</span><br><b>Zone:</b> ${esc(p.name)} · <b>Status:</b> ${esc(p.corroboration_status)}<br><b>Source:</b> ${esc(p.source || 'Frontlines.et / ACLED / Groundline Baseline')}</p>`);
    });
    m.on('click', 'lyr-rsi-kinetic-90d', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.date || '')} · ${esc(String(p.event_type || 'clash').replace(/_/g,' ').toUpperCase())} (${esc(p.country_iso || '')})</strong><p class="small"><b>Grade:</b> ${esc(p.grade || 'C')} · ${p.counts_in_totals ? 'Verified' : 'Unverified Claim'}<br>${esc(String(p.headline || '').slice(0, 180))}<br><b>Source:</b> ${esc(p.source || 'OSINT')}</p>`);
    });

    m.on('click', 'lyr-rsi-ports-airports', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      const lbl = p.kind === 'deepwater_port' ? 'DEEPWATER PORT' : p.kind === 'shallow_port' ? 'SHALLOW / FEEDER PORT' : 'MAJOR AIRPORT';
      showPop(e.lngLat, `<strong>${esc(p.name)} (${esc(p.country_iso)})</strong><p class="small"><b>Type:</b> ${lbl} · <b>Spec:</b> ${esc(p.spec)}</p><p class="small">${esc(p.detail)}</p>`);
    });

    m.on('click', 'lyr-rsi-disputed', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.name)}</strong><p class="small"><b>Administered by:</b> ${esc(p.administered_by)}<br><b>Claimed by:</b> ${esc(p.claimed_by)}<br><b>Status:</b> ${esc(p.legal_status)}<br><b>Source:</b> ${esc(p.source)}</p>`);
    });
    m.on('click', 'lyr-rsi-chokepoints', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.name)}</strong><p class="small"><b>Risk:</b> ${esc(p.risk)} · <b>Volume:</b> ${esc(p.oil_lng_share)}</p><p class="small">${esc(p.transit_note)}<br><b>Threats:</b> ${esc(p.threats)}<br><b>Source:</b> ${esc(p.source)}</p>`);
    });
    m.on('click', 'lyr-rsi-bases-175', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.name)}</strong><p class="small">${p.base_type === 'foreign' ? 'FOREIGN BASE' : 'DOMESTIC BASE'} · ${esc(p.operator_label || p.operator_iso)} in ${esc(p.country_iso)} (${esc(p.branch)})</p><p class="small">${esc(p.detail)}</p>`);
    });
    m.on('click', 'lyr-rsi-resources', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.name)} (${esc(p.country_iso)})</strong><p class="small"><b>Commodity:</b> ${esc(p.commodity)} · <b>Type:</b> ${esc(String(p.renewability || '').replace(/_/g, ' '))}</p><p class="small">${esc(p.detail)}<br><b>Source:</b> ${esc(p.source)}</p>`);
    });
    m.on('click', 'lyr-rsi-soc-hubs', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.name)} (${esc(p.country_iso)})</strong><p class="small"><b>Displaced Est.:</b> ${Number(p.displaced_est || 0).toLocaleString()} · <b>OpSec:</b> Coarse regional hub</p><p class="small">${esc(p.detail)}<br><b>Source:</b> ${esc(p.source)}</p>`);
    });
    m.on('click', 'lyr-rsi-flights-cls', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.name || p.icao24 || 'Aircraft')} (${esc(p.model || 'ADS-B')})</strong><p class="small"><b>Class:</b> ${p._fclass === 'military' ? 'MILITARY / STATE AIRLIFT' : 'COMMERCIAL AVIATION'}<br><b>Role:</b> ${esc(p.role || 'Track')} · <b>Alt:</b> ${esc(p.altitude ?? 'N/A')} ft · <b>Speed:</b> ${esc(p.speed ?? 'N/A')} kt<br><b>Hub:</b> ${esc(p.nearest_hub || p.region || 'Global')} · <b>Source:</b> ${esc(p.source || 'ADS-B')}</p>`);
    });
    m.on('click', 'lyr-rsi-ships-cls', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.name || 'Vessel')}</strong><p class="small"><b>Class:</b> ${p._sclass === 'naval' ? 'NAVAL / GOV / PATROL' : 'COMMERCIAL MARITIME'}<br><b>Corridor:</b> ${esc(p.corridor || 'Open Waters')} · <b>Speed:</b> ${esc(p.speed ?? '0')} kt · <b>MMSI:</b> ${esc(p.mmsi || 'N/A')}<br><b>Source:</b> ${esc(p.source || 'AIS')}</p>`);
    });
    m.on('click', 'lyr-rsi-ext-fill', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      const iso = p.country_iso || '';
      const c = state.regimes?.countries?.[iso];
      if (iso && c) state.selectedIso = iso;
      showPop(e.lngLat, `<strong>${esc(p.name)} (${esc(iso)})</strong><p class="small"><b>Control:</b> ${esc(p.actor_label)}<br><b>Area:</b> ${Number(p.area_km2 || 0).toLocaleString()} km² · <b>Status:</b> ${esc(p.corroboration_status)}<br><b>Source:</b> ${esc(p.source)}</p>${c ? `<p class="small"><b>Ruling Party:</b> ${esc(c.ruling_party)} · <b>Leader:</b> ${esc(c.leader)}</p>` : ''}`);
    });
    const onCorridorClick = e => {
      if (e.originalEvent?._rsiCorrHandled) return;
      const feat = e.features?.[0];
      const p = feat?.properties; if (!p) return;
      if (e.originalEvent) e.originalEvent._rsiCorrHandled = true;
      const cid = String(p._cid || p.corridor_id || p.name || '');
      selectCorridor(cid, feat, e.lngLat, true);
    };
    m.on('click', 'lyr-rsi-corridors-45-hit', onCorridorClick);
    m.on('click', 'lyr-rsi-corridors-45', onCorridorClick);
    m.on('click', 'lyr-rsi-corridors-45-casing', onCorridorClick);

    m.on('click', e => {
      if (e.originalEvent?._rsiCorrHandled) return;
      const corrLayers = ['lyr-rsi-corridors-45-hit', 'lyr-rsi-corridors-45', 'lyr-rsi-corridors-45-casing'].filter(id => m.getLayer(id));
      const corrHits = corrLayers.length ? m.queryRenderedFeatures(e.point, { layers: corrLayers }) : [];
      if (corrHits.length) return;
      const otherLayers = interactive.filter(id => !corrLayers.includes(id) && m.getLayer(id));
      const otherHits = otherLayers.length ? m.queryRenderedFeatures(e.point, { layers: otherLayers }) : [];
      if (state.selectedCorridorId) {
        clearCorridorHighlight({ keepPopup: otherHits.length > 0 });
      } else if (!otherHits.length && state.popup) {
        if (window.RSI_POPUP?.close) window.RSI_POPUP.close();
        state.popup?.remove?.();
        state.popup = null;
      }
    });
  };

  // Enforce strict dimension isolation + clean top bar + remove confusing Split button + plain-English OSINT toggle
  const polishDeckUI = () => {
    const dim = getDim();
    const isMil = dim === 'military';
    if ($('mr-sim-btn')) $('mr-sim-btn').hidden = !isMil;
    if ($('sw-watch-btn')) $('sw-watch-btn').hidden = !isMil;

    const pane = $('pane');
    if (pane) {
      pane.querySelectorAll('button').forEach(b => {
        const txt = (b.textContent || '').trim();
        if (txt === 'Split') b.hidden = true;
        if (txt.includes('Show Unverified / Attributed OSINT')) {
          b.textContent = 'Include Unverified Field Claims (OSINT)';
          b.title = 'Adds unconfirmed local reports and insurgent claims as dashed overlays (excluded from verified totals).';
        }
      });
      const isSov = window.RSI_V2?.state?.controlMode === 'sovereign';
      pane.querySelectorAll('button').forEach(b => {
        if ((b.textContent || '').includes('Include Unverified Field Claims')) b.hidden = isSov;
      });
      const toggle = $('toggleCaution');
      if (toggle && !$('gl-me-strikes')) {
        toggle.insertAdjacentHTML('afterend', '<button type="button" id="gl-me-strikes">Active Strike Corridor · Iran</button>');
        $('gl-me-strikes').onclick = () => { state.showStrikes = !state.showStrikes; syncLayers(); };
      }
      const strike = $('gl-me-strikes');
      if (strike) {
        strike.hidden = !regionalMode() || !state.middleEast;
        if (strike.getAttribute('aria-pressed') !== String(state.showStrikes)) {
          strike.setAttribute('aria-pressed', String(state.showStrikes));
        }
        const named = state.middleEast?.features.filter(f => f.properties.strike_event).length || 0;
        const label = `Active Strike Corridor · Iran · ${named} named of 27 reported · Jan 1–2 · no control change`;
        if (strike.textContent !== label) strike.textContent = label;
      }
      // Add plain-English executive explainer to Sentinel-2 Suez Imagery Comparator if present
      if (pane.textContent.includes('Sentinel-2') && !pane.querySelector('.rsi-suez-exec')) {
        const h = [...pane.querySelectorAll('h2,h3,strong,summary')].find(el => (el.textContent || '').includes('Sentinel-2'));
        if (h) h.insertAdjacentHTML('afterend', '<p class="small rsi-suez-exec"><b>Executive Purpose:</b> Optical satellite before/after comparison verifying real Suez Canal &amp; Red Sea port vessel volume shifts independently of self-reported shipping manifests.</p>');
      }
      // Inject Military-Only Command Deck Tools (Weapons Range Simulator & Strikes/Propaganda Watch) inside Tools tab
      const toolsTabActive = document.querySelector('#inspector [data-tab="tools"]')?.getAttribute('aria-pressed') === 'true';
      if (isMil && toolsTabActive && !pane.querySelector('#rsi-mil-deck-tools')) {
        const wrap = document.createElement('div');
        wrap.id = 'rsi-mil-deck-tools';
        wrap.innerHTML = `
          <div class="spec-card ox">
            <strong>Weapons &amp; Missile Range Simulator (142 Systems)</strong>
            <p class="small">Project spherical strike &amp; air-defense envelopes (from 4 km mortars to 18,000 km ICBMs) from any of 175 bases or click-anywhere on the 3D Globe.</p>
            <div class="actions"><button type="button" id="rsi-open-weapons-tool">Open Weapons Simulator</button></div>
          </div>
          <div class="spec-card warn">
            <strong>Strikes Ledger, Propaganda Watch &amp; 138 OSINT Sources</strong>
            <p class="small">Review 213 verified/attributed strikes, 1,369 quarantined combatant claims (never altering map control), and 138 vetted OSINT outlets across 24H/7D/30D/90D/All-Time.</p>
            <div class="actions"><button type="button" id="rsi-open-strikes-tool">Open Strikes &amp; Claims</button></div>
          </div>
        `;
        pane.prepend(wrap);
        wrap.querySelector('#rsi-open-weapons-tool').onclick = () => window.RSIMissileRange?.open?.();
        wrap.querySelector('#rsi-open-strikes-tool').onclick = () => window.RSIStrikesWatch?.open?.();
      }

      // Inject Expanded Afro-Eurasia Actors searchable card into Command Deck Actors tab
      const actorsTabActive = document.querySelector('#inspector [data-tab="actors"]')?.getAttribute('aria-pressed') === 'true';
      const isActorDetail = Boolean(pane.querySelector('[data-tab="actors"]'));
      const existingActorCard = pane.querySelector('#rsi-expanded-actors-card');
      if (actorsTabActive && !isActorDetail) {
        const actorsList = getExpandedActorsForDim(dim);
        const sig = `${dim}:${actorsList.length}`;
        if (!existingActorCard || existingActorCard.dataset.sig !== sig) {
          existingActorCard?.remove();
          if (actorsList.length) {
            const card = document.createElement('div');
            card.id = 'rsi-expanded-actors-card';
            card.className = 'spec-card';
            card.dataset.sig = sig;
            card.innerHTML = `
              <div class="row"><span class="k-lbl">Afro-Eurasia ${esc(DIM_LABELS[dim] || dim)} Actors</span><span class="l-cnt">${actorsList.length}</span></div>
              <input type="search" id="rsi-exp-actor-q" placeholder="Filter ${actorsList.length} ${esc((DIM_LABELS[dim] || dim).toLowerCase())} actors, ISO, or region…" value="${esc(state.actorSearch)}" aria-label="Filter expanded actors">
              <div class="list" id="rsi-exp-actor-list" style="max-height:240px;overflow-y:auto;margin-top:6px"></div>
            `;
            pane.prepend(card);
            const listEl = card.querySelector('#rsi-exp-actor-list');
            const renderActorRows = q => {
              const needle = String(q || '').trim().toLowerCase();
              const hits = needle
                ? actorsList.filter(a => `${a.name} ${a.acronym} ${a.hq} ${a.region} ${a.category} ${a.countries.join(' ')} ${a.summary}`.toLowerCase().includes(needle))
                : actorsList;
              const shown = hits.slice(0, 40);
              listEl.innerHTML = shown.map(a => `
                <div style="padding:6px 0;border-bottom:1px solid rgba(148,163,184,0.16)">
                  <div class="row"><strong>${esc(a.name)}${a.acronym ? ` <span class="small">(${esc(a.acronym)})</span>` : ''}</strong><span class="l-cnt">${esc(a.hq || a.region || dim.toUpperCase())}</span></div>
                  <p class="small" style="margin:2px 0 0">${esc(a.category.replace(/_/g, ' '))}${a.region ? ` · ${esc(a.region)}` : ''}${a.summary ? `<br>${esc(a.summary.slice(0, 140))}${a.summary.length > 140 ? '…' : ''}` : ''}</p>
                </div>
              `).join('') + (hits.length > shown.length ? `<p class="small" style="margin:6px 0 0">Showing ${shown.length} of ${hits.length} matching actors — refine search to narrow.</p>` : (!hits.length ? '<p class="small">No expanded actors match this filter.</p>' : ''));
            };
            renderActorRows(state.actorSearch);
            card.querySelector('#rsi-exp-actor-q').addEventListener('input', e => {
              state.actorSearch = e.target.value;
              renderActorRows(state.actorSearch);
            });
          }
        }
      } else if (existingActorCard) {
        existingActorCard.remove();
      }

      // Inject Expanded Afro-Eurasia Corridors summary card with clickable fitBounds into Command Deck Corridors tab
      const corridorsTabActive = document.querySelector('#inspector [data-tab="corridors"]')?.getAttribute('aria-pressed') === 'true';
      const existingCorrCard = pane.querySelector('#rsi-expanded-corridors-card');
      if (corridorsTabActive) {
        const corrs = buildCorridors45(dim).features;
        const sig = `${dim}:${corrs.length}:${state.selectedCorridorId}`;
        if (!existingCorrCard || existingCorrCard.dataset.sig !== sig) {
          existingCorrCard?.remove();
          if (corrs.length) {
            const selFeat = state.selectedCorridorId ? corrs.find(f => f.properties?._cid === state.selectedCorridorId) : null;
            const selP = selFeat?.properties;
            const card = document.createElement('div');
            card.id = 'rsi-expanded-corridors-card';
            card.className = 'spec-card';
            card.dataset.sig = sig;
            card.innerHTML = `
              <div class="row"><span class="k-lbl">Afro-Eurasia ${esc(DIM_LABELS[dim] || dim)} Corridors</span><span class="l-cnt">${corrs.length}</span></div>
              ${selP ? `<div style="padding:8px;margin:6px 0;border:1px solid #F59E0B;border-radius:6px;background:rgba(245,158,11,0.10)">
                <div class="row"><strong>Selected: ${esc(selP.name)}</strong><span class="l-cnt">${esc(selP.region || '')}</span></div>
                <p class="small" style="margin:4px 0 0">${esc(selP.detail || '')}${selP.source ? `<br><b>Source:</b> ${esc(selP.source)}` : ''}</p>
              </div>` : ''}
              <input type="search" id="rsi-exp-corr-q" placeholder="Filter ${corrs.length} ${esc((DIM_LABELS[dim] || dim).toLowerCase())} corridors (click to highlight &amp; frame)…" value="${esc(state.corridorSearch)}" aria-label="Filter expanded corridors">
              <div class="list" id="rsi-exp-corr-list" style="max-height:250px;overflow-y:auto;margin-top:6px"></div>
            `;
            pane.prepend(card);
            const listEl = card.querySelector('#rsi-exp-corr-list');
            const renderCorrRows = q => {
              const needle = String(q || '').trim().toLowerCase();
              const hits = needle
                ? corrs.filter(f => {
                    const p = f.properties || {};
                    return `${p.name || ''} ${p.region || ''} ${p.status || ''} ${(p.countries_iso || []).join(' ')} ${p.detail || ''}`.toLowerCase().includes(needle);
                  })
                : corrs;
              const shown = hits.slice(0, 50);
              if (selFeat && !shown.includes(selFeat)) shown.unshift(selFeat);
              listEl.innerHTML = shown.map((f, idx) => {
                const p = f.properties || {};
                const cid = String(p._cid || p.corridor_id || idx);
                const isos = Array.isArray(p.countries_iso) ? p.countries_iso.slice(0, 4).join(', ') : '';
                const isSel = cid === state.selectedCorridorId;
                return `<button type="button" data-exp-cid="${esc(cid)}" style="text-align:left;width:100%;display:block;margin:0 0 4px;padding:6px 8px;${isSel ? 'border:1px solid #F59E0B;background:rgba(245,158,11,0.14)' : ''}">
                  <div class="row"><span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${esc(isSel ? '#F59E0B' : (p._col || '#38BDF8'))};margin-right:6px"></span><strong>${esc(p.name || cid)}</strong></span><span class="l-cnt">${esc(p.region || '')}</span></div>
                  <div class="small" style="margin-top:2px">${esc(isos)}${p.status ? ` · ${esc(p.status)}` : ''}</div>
                </button>`;
              }).join('') + (hits.length > shown.length ? `<p class="small" style="margin:6px 0 0">Showing ${shown.length} of ${hits.length} corridors — refine filter.</p>` : (!hits.length ? '<p class="small">No corridors match this filter.</p>' : ''));
              listEl.querySelectorAll('[data-exp-cid]').forEach(btn => {
                btn.onclick = () => {
                  const cid = btn.dataset.expCid;
                  const feat = corrs.find((f, i) => String(f.properties?._cid || f.properties?.corridor_id || i) === cid);
                  const m = hook.getMap?.();
                  const fb = featureBounds(feat);
                  if (m && fb) m.fitBounds(fb.bounds, { padding: 70, maxZoom: 6.5, duration: 900 });
                  selectCorridor(cid, feat, fb?.mid, false);
                  card.dataset.sig = '';
                  polishDeckUI();
                };
              });
            };
            renderCorrRows(state.corridorSearch);
            card.querySelector('#rsi-exp-corr-q').addEventListener('input', e => {
              state.corridorSearch = e.target.value;
              renderCorrRows(state.corridorSearch);
            });
          }
        }
      } else if (existingCorrCard) {
        existingCorrCard.remove();
      }
    }
  };

  const srcSigs = new Map();
  const setDataIfChanged = (m, id, sig, dataFn) => {
    if (srcSigs.get(id) === sig) return;
    const src = m.getSource(id);
    if (!src) return;
    srcSigs.set(id, sig);
    src.setData(dataFn());
  };

  const syncLayers = () => {
    polishDeckUI();
    const m = hook.getMap?.();
    if (!m) return;
    bindMapHandlers(m);
    if (!ensureLayers(m)) return;
    const dim = getDim();
    const isSov = isSovereignMode();
    if ((state._lastDim && state._lastDim !== dim) || (state._lastIsSov !== null && state._lastIsSov !== isSov)) {
      clearCorridorHighlight();
    }
    state._lastDim = dim;
    state._lastIsSov = isSov;

    // Extended Afro-Eurasia polygons ONLY on Military -> De Facto & Political.
    // On Military -> De Jure (Sovereign), HIDE all operational/extended polygons so zero Balochistan/Punjab/Fano/RSF pockets ever leak!
    const showExtPolys = state.showExtended && ((dim === 'military' && !isSov) || dim === 'political');
    setDataIfChanged(m, 'rsi-ext-control', `${dim}:${state.colorBy}:${state.activeWarId}:${state.extendedGeo?.features?.length || 0}`, () => buildExtendedStyled(dim));
    const extVis = showExtPolys ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-ext-fill')) m.setLayoutProperty('lyr-rsi-ext-fill', 'visibility', extVis);
    if (m.getLayer('lyr-rsi-ext-line')) m.setLayoutProperty('lyr-rsi-ext-line', 'visibility', extVis);

    // Uniform Monochrome Afro-Eurasia polygons on Economic & Trade (adapts cleanly to Harbor Ink Dark AND Paper Light!)
    // AND clean sovereign borders on Military -> De Jure (Sovereign)!
    const light = isLight();
    setDataIfChanged(m, 'rsi-monochrome-econ', String(state.monochromeEconGeo?.features?.length || 0), () => state.monochromeEconGeo || { type: 'FeatureCollection', features: [] });
    const monoVis = (dim === 'economic' || (dim === 'military' && isSov)) ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-mono-econ-fill')) {
      m.setLayoutProperty('lyr-rsi-mono-econ-fill', 'visibility', monoVis);
      m.setPaintProperty('lyr-rsi-mono-econ-fill', 'fill-color', light ? '#EAE4D8' : '#0F172A');
      m.setPaintProperty('lyr-rsi-mono-econ-fill', 'fill-opacity', dim === 'economic' ? ECON_MONO_OPACITY : SOV_MONO_OPACITY(light));
    }
    if (m.getLayer('lyr-rsi-mono-econ-line')) {
      m.setLayoutProperty('lyr-rsi-mono-econ-line', 'visibility', monoVis);
      m.setPaintProperty('lyr-rsi-mono-econ-line', 'line-color', dim === 'economic' ? (light ? '#94A3B8' : '#334155') : (light ? '#0284C7' : '#38BDF8'));
      m.setPaintProperty('lyr-rsi-mono-econ-line', 'line-opacity', dim === 'economic' ? 0.68 : 0.55);
    }
    if (m.getLayer('lyr-rsi-ext-labels')) {
      m.setPaintProperty('lyr-rsi-ext-labels', 'text-color', light ? '#1C2430' : '#CBD5E1');
      m.setPaintProperty('lyr-rsi-ext-labels', 'text-halo-color', light ? '#F4EFE6' : '#0B0F14');
    }
    if (m.getLayer('lyr-rsi-admin1-labels')) {
      m.setPaintProperty('lyr-rsi-admin1-labels', 'text-color', light ? '#475569' : '#94A3B8');
      m.setPaintProperty('lyr-rsi-admin1-labels', 'text-halo-color', light ? '#F4EFE6' : '#0B0F14');
    }
    if (m.getLayer('lyr-rsi-capitals')) {
      m.setPaintProperty('lyr-rsi-capitals', 'text-color', light ? '#1C2430' : '#E2E8F0');
      m.setPaintProperty('lyr-rsi-capitals', 'text-halo-color', light ? '#F4EFE6' : '#0B0F14');
    }
    if (m.getLayer('lyr-rsi-admin1-afro')) {
      m.setPaintProperty('lyr-rsi-admin1-afro', 'line-color', light ? '#64748B' : '#94A3B8');
    }
    setDataIfChanged(m, 'rsi-capitals', String(state.capitalsGeo?.features?.length || 0), () => state.capitalsGeo || { type: 'FeatureCollection', features: [] });
    if (m.getLayer('lyr-rsi-capitals')) m.setLayoutProperty('lyr-rsi-capitals', 'visibility', (dim === 'economic' || dim === 'political') ? 'visible' : 'none');

    // Afro-Eurasia Admin-1 sub-district boundaries, Admin-1 labels, and Major/Secondary Roads across ALL 145+ Afro-Eurasian countries
    setDataIfChanged(m, 'rsi-ext-labels', String(state.flagsGeo?.features?.length || 0), buildLabelGeo);
    setDataIfChanged(m, 'rsi-admin1-afro', String(state.admin1AfroGeo?.features?.length || 0), () => state.admin1AfroGeo || { type: 'FeatureCollection', features: [] });
    if (m.getLayer('lyr-rsi-admin1-afro')) m.setLayoutProperty('lyr-rsi-admin1-afro', 'visibility', 'visible');
    setDataIfChanged(m, 'rsi-admin1-labels', String(state.admin1LabelsGeo?.features?.length || 0), () => state.admin1LabelsGeo || { type: 'FeatureCollection', features: [] });
    if (m.getLayer('lyr-rsi-admin1-labels')) m.setLayoutProperty('lyr-rsi-admin1-labels', 'visibility', 'visible');
    setDataIfChanged(m, 'rsi-roads-afro', String(state.roadsAfroGeo?.features?.length || 0), () => state.roadsAfroGeo || { type: 'FeatureCollection', features: [] });
    if (m.getLayer('lyr-rsi-roads-afro')) m.setLayoutProperty('lyr-rsi-roads-afro', 'visibility', 'visible');

    // Military bases ONLY on Military
    setDataIfChanged(m, 'rsi-bases-175', `${state.showDomBases}:${state.showFgnBases}:${state.basesGeo?.features?.length || 0}`, buildBasesFiltered);
    const baseVis = dim === 'military' && (state.showDomBases || state.showFgnBases) ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-bases-175')) m.setLayoutProperty('lyr-rsi-bases-175', 'visibility', baseVis);

    // Maritime chokepoints on Economic & Military
    setDataIfChanged(m, 'rsi-chokepoints', String(state.chokepointsGeo?.features?.length || 0), () => state.chokepointsGeo || { type: 'FeatureCollection', features: [] });
    const cpVis = state.showChokepoints && (dim === 'economic' || dim === 'military') ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-chokepoints')) m.setLayoutProperty('lyr-rsi-chokepoints', 'visibility', cpVis);

    // Disputed territories ONLY on Political & Military
    setDataIfChanged(m, 'rsi-disputed', String(state.disputedGeo?.features?.length || 0), () => state.disputedGeo || { type: 'FeatureCollection', features: [] });
    const dispVis = state.showDisputed && (dim === 'political' || dim === 'military') ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-disputed')) m.setLayoutProperty('lyr-rsi-disputed', 'visibility', dispVis);

    // Natural resources & critical minerals ONLY on Economic & Trade
    setDataIfChanged(m, 'rsi-resources', `${state.showResources}:${state.resourceCat}:${state.resourcesGeo?.features?.length || 0}`, buildResourcesFiltered);
    const resVis = dim === 'economic' && state.showResources ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-resources')) m.setLayoutProperty('lyr-rsi-resources', 'visibility', resVis);

    // Afro-Eurasia Deepwater/Shallow Ports & Major Airports on Economic & Military
    setDataIfChanged(m, 'rsi-ports-airports', String(state.portsAirportsGeo?.features?.length || 0), buildPortsAirports);
    const paVis = state.showPortsAirports && (dim === 'economic' || dim === 'military') ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-ports-airports')) m.setLayoutProperty('lyr-rsi-ports-airports', 'visibility', paVis);

    // ALL 148 Sovereign Country Flags CLIPPED INSIDE EACH COUNTRY'S POLYGON BORDERS on:
    //   1) Military -> De Jure (Sovereign)
    //   2) Political (ALWAYS ON)
    //   3) Sociological (ALWAYS ON)
    // HIDDEN on Military -> De Facto and Economic & Trade!
    ensureAfroFlagAtlas(m);
    const flagVis = (dim === 'political' || dim === 'sociological' || (dim === 'military' && isSov)) ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-afro-flag-atlas')) {
      m.setLayoutProperty('lyr-rsi-afro-flag-atlas', 'visibility', flagVis);
      const socChoroOn = dim === 'sociological' && m.getLayer('lyr-human-terrain-fill') && m.getLayoutProperty('lyr-human-terrain-fill', 'visibility') !== 'none';
      m.setPaintProperty('lyr-rsi-afro-flag-atlas', 'raster-opacity', socChoroOn ? FLAG_OPACITY_SOC : FLAG_OPACITY_STD);
      if (socChoroOn) {
        const anchor = m.getLayer('lyr-rsi-admin1-afro') ? 'lyr-rsi-admin1-afro' : (m.getLayer('lyr-rsi-ext-labels') ? 'lyr-rsi-ext-labels' : undefined);
        try {
          if (anchor) {
            m.moveLayer('lyr-human-terrain-fill', anchor);
            if (m.getLayer('lyr-human-terrain-line')) m.moveLayer('lyr-human-terrain-line', anchor);
          }
        } catch (_) {}
      }
      // Hide legacy 45-country country-flags layer so Iran/Saudi Arabia/etc. render ONCE uniformly with all 148 states
      if (flagVis === 'visible' && m.getLayer('country-flags')) {
        m.setLayoutProperty('country-flags', 'visibility', 'none');
      }
    }

    const mode = regionalMode();
    const signature = mode + ':' + (state.middleEast?.features?.length || 0);
    if (signature !== srcSigs.get('rsi-me')) {
      state.regionalPopup?.remove();
      setDataIfChanged(m, 'rsi-me', signature, () => mode ? regionalData(mode) : { type: 'FeatureCollection', features: [] });
    }
    const meVis = mode ? 'visible' : 'none';
    for (const part of ['fill', 'line', 'reference', 'control', 'claim', 'strike']) {
      if (m.getLayer('lyr-rsi-me-' + part)) m.setLayoutProperty('lyr-rsi-me-' + part, 'visibility', meVis);
    }

    applyStrategicZoomRanges(m);
    updateZoomTierStamp(m);

    // Verified De Facto Operational Pockets: IMMEDIATELY visible on Military -> De Facto, strictly HIDDEN on De Jure
    setDataIfChanged(m, 'rsi-defacto-verified', String(state.defactoVerifiedGeo?.features?.length || 0), () => state.defactoVerifiedGeo || { type: 'FeatureCollection', features: [] });
    const dfvVis = dim === 'military' && !isSov ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-defacto-v-fill')) m.setLayoutProperty('lyr-rsi-defacto-v-fill', 'visibility', dfvVis);
    if (m.getLayer('lyr-rsi-defacto-v-line')) m.setLayoutProperty('lyr-rsi-defacto-v-line', 'visibility', dfvVis);

    // Attributed OSINT Operational Pockets across 45-country macro + attributed-pockets.geojson: Military + De Facto + Include Unverified Field Claims ON
    setDataIfChanged(
      m,
      'rsi-pockets-45',
      `${state.pockets45Geo?.features?.length || 0}:${state.attributedPocketsGeo?.features?.length || 0}`,
      buildUnverifiedPockets
    );
    const showPockets = dim === 'military' && !isSov && Boolean(window.RSI_V2?.state?.showCaution);
    const pVis = showPockets ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-pockets-45-fill')) m.setLayoutProperty('lyr-rsi-pockets-45-fill', 'visibility', pVis);
    if (m.getLayer('lyr-rsi-pockets-45-line')) m.setLayoutProperty('lyr-rsi-pockets-45-line', 'visibility', pVis);

    // 45-Country Expanded Corridors (Harbor Ink muted tactical tones + slim core + wide hit buffer + city zoom fade)
    setDataIfChanged(m, 'rsi-corridors-45', `${dim}:${light}:${state.corridors45Geo?.features?.length || 0}`, () => buildCorridors45(dim));
    const corrVis = state.showCorridors45 ? 'visible' : 'none';
    for (const lid of ['lyr-rsi-corridors-45-casing', 'lyr-rsi-corridors-45-glow', 'lyr-rsi-corridors-45', 'lyr-rsi-corridors-45-active-glow', 'lyr-rsi-corridors-45-active-core', 'lyr-rsi-corridors-45-hit']) {
      if (m.getLayer(lid)) m.setLayoutProperty(lid, 'visibility', corrVis);
    }
    if (m.getLayer('lyr-rsi-corridors-45-casing')) {
      m.setPaintProperty('lyr-rsi-corridors-45-casing', 'line-color', light ? '#F4EFE6' : '#0B0F14');
    }

    // Time-windowed Kinetic Events (clashes, airstrikes, artillery drops) on Military at z>=4.2
    setDataIfChanged(m, 'rsi-kinetic-90d', `${state.timeBucket}:${Boolean(window.RSI_V2?.state?.showCaution)}:${state.kinetic90dGeo?.features?.length || 0}`, buildKinetic90d);
    const kVis = dim === 'military' && state.showKinetic90d ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-kinetic-90d')) m.setLayoutProperty('lyr-rsi-kinetic-90d', 'visibility', kVis);

    // Sociological hubs & corridors ONLY on Sociological
    setDataIfChanged(m, 'rsi-soc-global', String(state.socGeo?.features?.length || 0), () => state.socGeo || { type: 'FeatureCollection', features: [] });
    const socVis = dim === 'sociological' && state.showSocGlobal ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-soc-corridors')) m.setLayoutProperty('lyr-rsi-soc-corridors', 'visibility', socVis);
    if (m.getLayer('lyr-rsi-soc-hubs')) m.setLayoutProperty('lyr-rsi-soc-hubs', 'visibility', socVis);

    // Live classified flights & ships: Military on Military, Commercial on Economic
    setDataIfChanged(m, 'rsi-flights-cls', `${dim}:${state.flightClass}:${state.flightsGeo?.features?.length || 0}`, () => buildFlightsClassified(dim));
    const fltVis = state.flightClass !== 'off' && (dim === 'military' || dim === 'economic') ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-flights-cls')) m.setLayoutProperty('lyr-rsi-flights-cls', 'visibility', fltVis);

    setDataIfChanged(m, 'rsi-ships-cls', `${dim}:${state.shipClass}:${state.shipsGeo?.features?.length || 0}`, () => buildShipsClassified(dim));
    const shpVis = state.shipClass !== 'off' && (dim === 'military' || dim === 'economic') ? 'visible' : 'none';
    if (m.getLayer('lyr-rsi-ships-cls')) m.setLayoutProperty('lyr-rsi-ships-cls', 'visibility', shpVis);

    const mapEl = $('map');
    if (mapEl) mapEl.style.filter = state.nightVision ? 'sepia(100%) hue-rotate(75deg) saturate(260%) contrast(1.12) brightness(0.9)' : '';
  };

  const renderDrawer = node => {
    const reg = state.regimes;
    const countries = reg?.countries || {};
    const wars = reg?.active_wars || [];
    const cur = countries[state.selectedIso] || countries.ERI;
    const bases = state.basesGeo?.features || [];
    const domCount = bases.filter(f => (f.properties?.base_type || 'domestic') === 'domestic').length;
    const fgnCount = bases.filter(f => f.properties?.base_type === 'foreign').length;
    const flts = state.flightsGeo?.features || [];
    const milFlts = flts.filter(f => classifyFlight(f) === 'military').length;
    const shps = state.shipsGeo?.features || [];
    const navShps = shps.filter(f => classifyShip(f) === 'naval').length;
    const dim = getDim();

    node.innerHTML = `
      <div class="spec-card">
        <div class="row"><span class="k-lbl">Theater Quick-Jump</span><span class="l-cnt">${esc(dim.toUpperCase())}</span></div>
        <div class="filter-pills">
          ${THEATER_PRESETS.map(([lbl], i) => `<button type="button" data-fly="${i}">${esc(lbl)}</button>`).join('')}
        </div>
      </div>

      <div class="spec-card">
        <span class="k-lbl">Color Countries &amp; Control By</span>
        <div class="seg-toggle">
          ${[['defacto','De Facto'],['sovereign','Sovereign'],['regime','Ruling Party'],['wars','Wars & Fronts']].map(([k,l]) =>
            `<button type="button" data-cb="${k}" aria-pressed="${state.colorBy === k}">${l}</button>`).join('')}
        </div>
        <p class="small">Overlays auto-isolate to your active dimension (zoom in past z4 for bases, minerals, and live tracks).</p>
      </div>

      <div class="spec-card">
        <span class="k-lbl">Dimension-Scoped Overlays</span>
        <div class="layer-row"><label><input type="checkbox" id="gl-ext" ${state.showExtended ? 'checked' : ''}><span>Extended Polygons (Mil/Pol)</span></label><span class="l-cnt">${state.extendedGeo?.features?.length || 0}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-cp" ${state.showChokepoints ? 'checked' : ''}><span>Maritime Chokepoints (Econ/Mil)</span></label><span class="l-cnt">${state.chokepointsGeo?.features?.length || 0}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-disp" ${state.showDisputed ? 'checked' : ''}><span>Disputed Territories (Pol/Mil)</span></label><span class="l-cnt">${state.disputedGeo?.features?.length || 0}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-dom" ${state.showDomBases ? 'checked' : ''}><span>Domestic Military Bases (Mil)</span></label><span class="l-cnt">${domCount}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-fgn" ${state.showFgnBases ? 'checked' : ''}><span>Foreign Military Bases (Mil)</span></label><span class="l-cnt">${fgnCount}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-res" ${state.showResources ? 'checked' : ''}><span>Critical Minerals &amp; Renewables (Econ)</span></label><span class="l-cnt">${state.resourcesGeo?.features?.length || 0}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-pa" ${state.showPortsAirports ? 'checked' : ''}><span>Ports (Deep/Shallow) &amp; Airports</span></label><span class="l-cnt">${state.portsAirportsGeo?.features?.length || 0}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-soc" ${state.showSocGlobal ? 'checked' : ''}><span>Sociological Hubs &amp; Corridors (Soc)</span></label><span class="l-cnt">${state.socGeo?.features?.length || 0}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-nvg" ${state.nightVision ? 'checked' : ''}><span>Night Vision (NVG) Tactical Filter</span></label><span class="l-cnt">STYLE</span></div>
      </div>

      ${dim === 'economic' ? `
      <div class="spec-card">
        <span class="k-lbl">Critical Minerals, Energy &amp; Economic Hubs Filter</span>
        <div class="filter-pills">
          ${[['all','All'],['oil_gas','Oil/Gas'],['cobalt_copper','Cobalt/Cu'],['rare_earths','Rare Earths'],['gold_diamonds','Gold/Diam'],['strategic_minerals','Potash/U/Li'],['renewables','Renewables'],['economic_hub','Econ Hubs']].map(([k,l]) =>
            `<button type="button" data-rc="${k}" aria-pressed="${state.resourceCat === k}">${l}</button>`).join('')}
        </div>
      </div>` : ''}

      <div class="spec-card">
        <span class="k-lbl">Live Flights &amp; Maritime Filter (Zoom &ge; 4.4)</span>
        <p class="small">Flights: ${flts.length} live (${milFlts} mil/ISR) · Ships: ${shps.length} live (${navShps} naval/gov)</p>
        <div class="filter-pills">
          ${[['all','Auto by Dim'],['commercial','Comm Air'],['military','Mil/ISR Air'],['off','Hide Air']].map(([k,l]) =>
            `<button type="button" data-fc="${k}" aria-pressed="${state.flightClass === k}">${l}</button>`).join('')}
        </div>
        <div class="filter-pills">
          ${[['all','Auto by Dim'],['commercial','Comm Sea'],['naval','Naval/Gov'],['off','Hide Sea']].map(([k,l]) =>
            `<button type="button" data-sc="${k}" aria-pressed="${state.shipClass === k}">${l}</button>`).join('')}
        </div>
      </div>

      <div class="spec-card warn">
        <span class="k-lbl">Wars &amp; Fronts (${wars.length} Active Theaters)</span>
        <div class="filter-pills">
          <button type="button" data-war="" aria-pressed="${!state.activeWarId}">All Active</button>
          ${wars.map(w => `<button type="button" data-war="${esc(w.id)}" aria-pressed="${state.activeWarId === w.id}">${esc(w.name.split('(')[0].trim())}</button>`).join('')}
        </div>
        ${state.activeWarId ? (() => {
          const w = wars.find(x => x.id === state.activeWarId);
          return w ? `<p class="small"><b>${esc(w.name)}</b><br>${esc(w.summary)}<br><b>Side A:</b> ${esc(w.belligerents_a.join(', '))}<br><b>Side B:</b> ${esc(w.belligerents_b.join(', '))}<br><b>External Links:</b> ${esc(w.external_links.join(', '))}</p>` : '';
        })() : '<p class="small">Select a conflict theater to highlight belligerents (red) and external power links (amber).</p>'}
      </div>

      <div class="spec-card">
        <span class="k-lbl">Country Regime &amp; Alliance Dossier (${Object.keys(countries).length} States)</span>
        <select id="gl-country" aria-label="Select country">
          ${Object.entries(countries).sort((a,b) => a[1].name.localeCompare(b[1].name)).map(([iso, c]) =>
            `<option value="${esc(iso)}" ${iso === state.selectedIso ? 'selected' : ''}>${esc(c.name)} (${esc(iso)})</option>`).join('')}
        </select>
        ${cur ? `
          <div class="kpi-grid">
            <div class="kpi-box"><span class="k-lbl">Ruling Party</span><span class="k-val" style="font-size:13px">${esc(cur.ruling_party)}</span></div>
            <div class="kpi-box"><span class="k-lbl">Leader</span><span class="k-val" style="font-size:13px">${esc(cur.leader)}</span></div>
            <div class="kpi-box"><span class="k-lbl">GDP / Pop</span><span class="k-val" style="font-size:13px">$${esc(cur.gdp_usd_b)}B · ${esc(cur.pop_m)}M</span></div>
            <div class="kpi-box"><span class="k-lbl">Area</span><span class="k-val" style="font-size:13px">${Number(cur.area_km2 || 0).toLocaleString()} km²</span></div>
          </div>
          <p class="small"><b>Regime:</b> ${esc(cur.regime_type.replace(/_/g, ' '))} · <b>Alliances:</b> ${esc((cur.alliances || []).join(', ') || 'None')}${cur.rivals?.length ? `<br><b>Active Rivals:</b> ${esc(cur.rivals.join(', '))}` : ''}</p>
        ` : ''}
      </div>
    `;

    node.querySelectorAll('[data-fly]').forEach(b => b.onclick = () => {
      clearCorridorHighlight();
      const preset = THEATER_PRESETS[Number(b.dataset.fly)];
      const m = hook.getMap?.();
      if (preset && m) m.flyTo({ center: preset[1], zoom: preset[2], duration: 900 });
    });
    node.querySelectorAll('[data-cb]').forEach(b => b.onclick = () => {
      clearCorridorHighlight();
      state.colorBy = b.dataset.cb;
      if (window.RSI_V2?.state) {
        if (state.colorBy === 'sovereign') window.RSI_V2.state.controlMode = 'sovereign';
        else if (state.colorBy === 'defacto') window.RSI_V2.state.controlMode = 'defacto';
      }
      syncLayers(); hook.paint?.(); renderDrawer(node);
    });
    node.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => { state.resourceCat = b.dataset.rc; state.showResources = true; syncLayers(); renderDrawer(node); });
    node.querySelectorAll('[data-fc]').forEach(b => b.onclick = () => { state.flightClass = b.dataset.fc; syncLayers(); renderDrawer(node); });
    node.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { state.shipClass = b.dataset.sc; syncLayers(); renderDrawer(node); });
    $('gl-ext').onchange = e => { state.showExtended = e.target.checked; syncLayers(); };
    $('gl-cp').onchange = e => { state.showChokepoints = e.target.checked; syncLayers(); };
    $('gl-disp').onchange = e => { state.showDisputed = e.target.checked; syncLayers(); };
    $('gl-dom').onchange = e => { state.showDomBases = e.target.checked; syncLayers(); };
    $('gl-fgn').onchange = e => { state.showFgnBases = e.target.checked; syncLayers(); };
    $('gl-res').onchange = e => { state.showResources = e.target.checked; syncLayers(); };
    $('gl-pa').onchange = e => { state.showPortsAirports = e.target.checked; syncLayers(); };
    $('gl-soc').onchange = e => { state.showSocGlobal = e.target.checked; syncLayers(); };
    $('gl-nvg').onchange = e => { state.nightVision = e.target.checked; syncLayers(); };
    node.querySelectorAll('[data-war]').forEach(b => b.onclick = () => { state.activeWarId = b.dataset.war; if (state.activeWarId) state.colorBy = 'wars'; syncLayers(); renderDrawer(node); });
    $('gl-country').onchange = e => { state.selectedIso = e.target.value; renderDrawer(node); };
  };

  const openAtlasDrawer = () => {
    const drawer = $('drawer'), body = $('bodyPanel'), title = $('panelName');
    if (!drawer || !body || !title) return;
    if (!drawer.hidden && title.textContent === 'Afro-Eurasia Intel & Layers') { drawer.hidden = true; return; }
    drawer.style.cssText = '';
    title.textContent = 'Afro-Eurasia Intel & Layers';
    drawer.hidden = false;
    drawer.scrollTop = 0;
    renderDrawer(body);
  };

  const mountControls = () => {
    const bar = $('workbar');
    if (!bar || $('gl-atlas-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'gl-atlas-btn';
    btn.type = 'button';
    btn.textContent = 'Intel';
    btn.title = 'Afro-Eurasia & Europe Regimes, Chokepoints, Minerals, Wars & Bases';
    btn.onclick = openAtlasDrawer;
    const alerts = $('alerts');
    if (alerts) alerts.after(btn); else bar.append(btn);
  };

  const boot = () => {
    mountControls();
    initData();
    if (!state._escBound) {
      state._escBound = true;
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          if (state.selectedCorridorId) {
            clearCorridorHighlight();
          } else if (state.popup || window.RSI_POPUP?.close) {
            window.RSI_POPUP?.close?.();
            state.popup?.remove?.();
            state.popup = null;
          }
        }
      });
    }
    // Re-sync whenever dimension, control mode, or bottom time-scrubber window changes
    document.addEventListener('click', e => {
      const ctrlBtn = e.target.closest('[data-ctrl]');
      if (e.target.closest('[data-dim],[data-ctrl],#toggleCaution')) {
        if (ctrlBtn) {
          const nextCtrl = ctrlBtn.dataset.ctrl || window.RSI_V2?.state?.controlMode || 'defacto';
          state.colorBy = nextCtrl;
          if (window.RSI_V2?.state) window.RSI_V2.state.controlMode = nextCtrl;
        }
        if (e.target.closest('[data-dim],[data-ctrl]')) clearCorridorHighlight();
        syncLayers();
      }
      const wBtn = e.target.closest('#windows button');
      if (wBtn) {
        const txt = (wBtn.textContent || '').trim().toLowerCase();
        if (txt === '24h') state.timeBucket = '24h';
        else if (txt === '7d') state.timeBucket = '7d';
        else if (txt === '30d') state.timeBucket = '30d';
        else if (txt === '90d') state.timeBucket = '90d';
        else if (txt.includes('all')) state.timeBucket = 'all';
        setTimeout(syncLayers, 80);
      }
      if (e.target.closest('[data-dim],[data-tab],#pane,.seg-toggle')) {
        setTimeout(() => {
          const cm = window.RSI_V2?.state?.controlMode;
          if (e.target.closest('#pane') && (cm === 'sovereign' || cm === 'defacto') && (state.colorBy === 'sovereign' || state.colorBy === 'defacto')) {
            state.colorBy = cm;
          }
          syncLayers();
        }, 80);
      }
    });
    const pane = $('pane');
    let rafPolish = 0;
    const schedulePolish = () => {
      if (rafPolish) return;
      rafPolish = requestAnimationFrame(() => { rafPolish = 0; polishDeckUI(); });
    };
    if (pane) new MutationObserver(schedulePolish).observe(pane, { childList: true, subtree: true });

    const dims = document.querySelector('.dims');
    if (dims) new MutationObserver(syncLayers).observe(dims, {
      subtree: true, attributes: true, attributeFilter: ['aria-pressed']
    });

    // Re-mount & re-palette cleanly on Dark <-> Light theme switch or basemap change
    const onThemeSwap = () => {
      srcSigs.clear();
      setTimeout(syncLayers, 150);
      setTimeout(syncLayers, 700);
      setTimeout(syncLayers, 1600);
    };
    let lodResizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(lodResizeTimer);
      lodResizeTimer = setTimeout(() => {
        const m = hook.getMap?.();
        if (m) applyStrategicZoomRanges(m);
      }, 180);
    }, { passive: true });
    window.addEventListener('rsi:themechange', onThemeSwap);
    new MutationObserver(onThemeSwap).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    // Stamp exact Live Alerts sync timestamp when Live Alerts drawer opens
    const bodyPanel = $('bodyPanel');
    if (bodyPanel) {
      new MutationObserver(() => {
        if ($('panelName')?.textContent === 'Live Alerts' && !bodyPanel.querySelector('.rsi-sync-stamp')) {
          const ts = $('freshness')?.textContent || $('signal')?.textContent || '2027-01-01 UTC (20-min cycle)';
          bodyPanel.insertAdjacentHTML('afterbegin', `<p class="small rsi-sync-stamp"><b>Last Live Sync:</b> ${esc(ts)} · Auto-refreshes every 20 min</p>`);
        }
      }).observe(bodyPanel, { childList: true });
    }
    const poll = setInterval(() => {
      const m = hook.getMap?.();
      if (isMapStyleReady(m)) { syncLayers(); clearInterval(poll); }
    }, 300);
    setTimeout(() => clearInterval(poll), 20000);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* ===== SUBTLE COLLAPSIBLE HARBOR INK QUICK GUIDE ON /map/ COMMAND DECK ===== */
  (function mountMapQuickGuide() {
    function inject() {
      if (document.getElementById('rsi-map-quick-guide')) return;
      const insp = document.getElementById('inspector');
      if (!insp) return;
      const tabs = insp.querySelector('.deck-tabs, .tabs, nav');
      const target = tabs ? tabs.nextSibling : insp.firstChild;
      const det = document.createElement('details');
      det.id = 'rsi-map-quick-guide';
      det.style.cssText = 'margin:6px 12px 2px;border:1px solid var(--rule,rgba(148,163,184,.25));border-left:2px solid var(--teal,#0f675f);border-radius:6px;background:var(--surface,var(--panel,transparent));font-family:var(--fu,sans-serif);';
      det.innerHTML =
        '<summary style="cursor:pointer;list-style:none;padding:6px 10px;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;font-weight:600;letter-spacing:.03em;color:var(--ink,#F4EFE6);">' +
          '<span><span style="color:var(--teal,#2DD4BF);margin-right:5px;">◆</span>New here? How to read this map</span>' +
          '<span style="font-family:var(--fm,monospace);font-size:10px;color:var(--mute,#94A3B8);">Guide ▾</span>' +
        '</summary>' +
        '<div style="padding:6px 10px 9px;border-top:1px solid var(--rule,rgba(148,163,184,.18));font-size:11.5px;line-height:1.45;color:var(--mute,#94A3B8);display:flex;flex-direction:column;gap:6px;">' +
          '<div><strong style="color:var(--ink,#F4EFE6);">4 Lenses (Top):</strong> <em>Military</em> = fronts &amp; strikes · <em>Economic &amp; Trade</em> = ports, shipping &amp; live weather · <em>Political</em> = borders &amp; alliances · <em>Sociological</em> = displacement &amp; food risk.</div>' +
          '<div><strong style="color:var(--ink,#F4EFE6);">De Jure vs. De Facto:</strong> <em>De Jure</em> shows official country flags; <em>De Facto</em> shows who actually controls towns &amp; districts on the ground today.</div>' +
          '<div><strong style="color:var(--ink,#F4EFE6);">Zoom In Like Google Maps:</strong> Flags fade cleanly as you zoom in so real terrain, local districts, roads, ports, embassies &amp; businesses appear.</div>' +
          '<div><strong style="color:var(--ink,#F4EFE6);">Live Timeline &amp; AI:</strong> Use the bottom time bar (24H–90D) for recent updates, or tap <em>✦ AI Assistant</em> to ask any question in plain English.</div>' +
        '</div>';
      insp.insertBefore(det, target);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject, { once: true });
    else inject();
    setTimeout(inject, 900);
  })();


  const api = { state, open: openAtlasDrawer, sync: syncLayers, clearCorridorHighlight };
  window.RSI_GROUNDLINE = Object.assign(window.RSI_GROUNDLINE || {}, api);
  return api;
})();
