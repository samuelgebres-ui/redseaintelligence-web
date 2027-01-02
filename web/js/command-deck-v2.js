'use strict';
(() => {
  const root = document.body.dataset.root || '';
  const FONT = ['Noto Sans Regular'];

  const state = {
    unit: 'both',           // 'both' | 'ships' | 'tons'
    darkZonesOn: true,
    controlMode: 'defacto',   // 'sovereign' | 'split' | 'defacto'
    activeBlocs: new Set(), // combinable 15 geopolitical blocs
    milFilter: 'all',       // 'all' | 'airstrike_uav' | 'ground_clash' | 'artillery_missile' | 'territorial_shift' | 'maritime_kinetic'
    showCaution: false,      // Treat With Caution quarantine switch
    showGhostArcs: false,
    socMetric: 'idps',      // 'idps' | 'poverty' | 'hdi' | 'ipc'
    selectedCountryIso: 'SDN',
    compareA: 'ERI',
    compareB: 'ETH',
    compareNextSlot: 'A',
    activeLayers: new Map(), // dim -> Set(layerId)
    soloLayer: '',
    manifest: null,
    cache: {},              // path -> parsed JSON
    counts: {},             // layerId -> feature count
    installedMap: null,
  };

  const COUNTRY_PROFILES = {
    ERI: { name: 'Eritrea', tier: 'Tier 1 (Red Sea 7)', ports: 'Massawa, Assab', blocs: 'Red Sea Council · coastal cooperation', note: '1,150+ km sovereign Red Sea coastline; 6 zobas under 100% EDF control.' },
    ETH: { name: 'Ethiopia', tier: 'Tier 2 (Eritrean Region 11)', ports: 'Landlocked (Djibouti / Berbera)', blocs: 'IGAD, COMESA, Nile Basin', note: '88%+ maritime trade transits Addis–Djibouti SGR & A1 corridor.' },
    SDN: { name: 'Sudan', tier: 'Tier 1 (Red Sea 7)', ports: 'Port Sudan (PORT-PZU)', blocs: 'Arab League, Red Sea Council, AU Suspended', note: 'Port Sudan calls 55 → 32; active SAF vs. RSF hostilities.' },
    EGY: { name: 'Egypt', tier: 'Tier 1 (Red Sea 7)', ports: 'Suez / Port Said, Sokhna', blocs: 'Arab League, Red Sea Council', note: 'Suez ~45.5 ships/d (-38.5% vs 2023); SUMED twin crude bypass.' },
    DJI: { name: 'Djibouti', tier: 'Tier 1 (Red Sea 7)', ports: 'Djibouti / Doraleh (PORT-JIB)', blocs: 'IGAD, Arab League, Red Sea Council', note: '107 port calls (30d); hosts 5 bilateral foreign military bases.' },
    SOM: { name: 'Somalia (ISO: SOM)', tier: 'Tier 1 (Red Sea 7)', ports: 'Berbera, Mogadishu', blocs: 'IGAD, EAC, Arab League, OIC', note: 'Unified sovereign borders enforced (ISO: SOM); ~3.30M IDPs.' },
    YEM: { name: 'Yemen', tier: 'Tier 1 (Red Sea 7)', ports: 'Aden, Al Hudaydah', blocs: 'Arab League, Red Sea Council, OIC', note: 'De facto Ansar Allah north / PLC & STC south; MARAD 2026-013 active.' },
    SAU: { name: 'Saudi Arabia', tier: 'Tier 1 (Red Sea 7)', ports: 'Jeddah Islamic Port, Yanbu', blocs: 'GCC, Arab League, IMEC, Red Sea Council, Makkah (signed)', note: '52 Jeddah calls (+20); 5.0M b/d Petroline & Red Sea RO desalination.' },
    SSD: { name: 'South Sudan', tier: 'Tier 2 (Eritrean Region 11)', ports: 'Landlocked (Mombasa / Port Sudan)', blocs: 'IGAD, EAC, Nile Basin', note: 'Crude exports tied to Bashayer pipeline; imports via Nimule.' },
    KEN: { name: 'Kenya', tier: 'Tier 2 (Eritrean Region 11)', ports: 'Mombasa, Lamu', blocs: 'IGAD, EAC, COMESA', note: 'Northern Corridor SGR & highway anchor for Great Lakes hinterland.' },
    UGA: { name: 'Uganda', tier: 'Tier 2 (Eritrean Region 11)', ports: 'Landlocked (Mombasa / Dar)', blocs: 'IGAD, EAC, COMESA, OIC', note: 'Hosts ~1.7M refugees; linked via Malaba & EACOP corridor.' },
    COD: { name: 'DR Congo', tier: 'Tier 3 (Extended Corridor)', ports: 'Matadi (Atlantic) / Dar & Mombasa (East)', blocs: 'EAC, COMESA, Nile Basin', note: '6.10M+ IDPs; active M23/AFC & ADF hostilities in North/South Kivu.' },
    RWA: { name: 'Rwanda', tier: 'Tier 3 (Extended Corridor)', ports: 'Landlocked (Dar / Mombasa)', blocs: 'EAC, COMESA, Nile Basin', note: 'Central & Northern Corridor intermodal freight links.' },
    BDI: { name: 'Burundi', tier: 'Tier 3 (Extended Corridor)', ports: 'Landlocked (Dar es Salaam)', blocs: 'EAC, COMESA, Nile Basin', note: 'Lake Tanganyika & Central Corridor transit.' },
    TZA: { name: 'Tanzania', tier: 'Tier 3 (Extended Corridor)', ports: 'Dar es Salaam, Tanga', blocs: 'EAC, Nile Basin', note: 'Central Corridor SGR & EACOP marine export terminus.' },
    TCD: { name: 'Chad', tier: 'Tier 3 (Extended Corridor)', ports: 'Landlocked (Douala / Port Sudan)', blocs: 'CEN-SAD, OIC', note: 'Hosts >1.08M Sudanese refugees across Ouaddaï / Adré frontier.' },
    CAF: { name: 'Central African Rep.', tier: 'Tier 3 (Extended Corridor)', ports: 'Landlocked (Douala)', blocs: 'CEN-SAD', note: 'FACA garrison consolidation with peripheral border friction.' },
    LBY: { name: 'Libya', tier: 'Tier 3 (Extended Corridor)', ports: 'Tripoli, Misrata, Benghazi', blocs: 'Arab League, COMESA, CEN-SAD, OIC', note: 'Tripoli GNU west vs. eastern administration & Kufra corridor.' },
    DZA: { name: 'Algeria', tier: 'Tier 3 (Extended Corridor)', ports: 'Algiers, Oran, Skikda', blocs: 'Arab League, OIC', note: 'Trans-Med & Medgaz gas pipelines to southern Europe.' },
    TUN: { name: 'Tunisia', tier: 'Tier 3 (Extended Corridor)', ports: 'Rades, Sfax, Bizerte', blocs: 'Arab League, COMESA, CEN-SAD, OIC', note: 'Central Mediterranean maritime & coastal highway junction.' },
    MAR: { name: 'Morocco', tier: 'Tier 3 (Extended Corridor)', ports: 'Tangier Med, Casablanca', blocs: 'Arab League, Abraham Accords, CEN-SAD', note: 'Tangier Med transshipment hub & Atlantic-Sahel trade initiative.' },
    MRT: { name: 'Mauritania', tier: 'Tier 3 (Extended Corridor)', ports: 'Nouakchott, Nouadhibou', blocs: 'Arab League, CEN-SAD, OIC', note: 'Hosts Mbera refugee settlement along Malian frontier.' },
    MLI: { name: 'Mali', tier: 'Tier 3 (Extended Corridor)', ports: 'Landlocked (Dakar / Conakry)', blocs: 'AES (Sahel), AU Suspended, OIC', note: 'AES Confederation member; northern Saharan regions contested.' },
    NER: { name: 'Niger', tier: 'Tier 3 (Extended Corridor)', ports: 'Landlocked (Lomé / Cotonou)', blocs: 'AES (Sahel), AU Suspended, OIC', note: 'AES member; tri-border & Lake Chad security operations.' },
    BFA: { name: 'Burkina Faso', tier: 'Tier 3 (Extended Corridor)', ports: 'Landlocked (Tema / Lomé)', blocs: 'AES (Sahel), AU Suspended, OIC', note: 'AES member; ~2.0M internally displaced persons.' },
    LBN: { name: 'Lebanon', tier: 'Tier 3 (Extended Corridor)', ports: 'Beirut, Tripoli', blocs: 'Arab League, OIC', note: 'Eastern Med littoral; LAF & UNIFIL southern monitoring.' },
    SYR: { name: 'Syria', tier: 'Tier 3 (Extended Corridor)', ports: 'Latakia, Tartus', blocs: 'Arab League, OIC', note: 'Post-transition governance & northeastern SDF security zone.' },
    JOR: { name: 'Jordan', tier: 'Tier 3 (Gulf of Aqaba)', ports: 'Port of Aqaba', blocs: 'Arab League, IMEC, Red Sea Council', note: 'Aqaba outlet impacted by southern Red Sea diversions (outside 7-state core).' },
    ISR: { name: 'Israel', tier: 'Tier 3 (Eastern Med / Aqaba)', ports: 'Haifa, Ashdod, Eilat', blocs: 'IMEC, Abraham Accords', note: 'Mediterranean terminals handle primary trade (excluded from 7-state core).' },
    PSE: { name: 'Palestine', tier: 'Tier 3 (Levant)', ports: 'Gaza Coast (Restricted)', blocs: 'Arab League, OIC', note: 'West Bank & Gaza monitored via UN OCHA verified sitreps.' },
  };

  const pending=new Map();
  // Cache only public reference geometry. Claims, live tracks and the reviewed ledger
  // have separate freshness and withdrawal rules. A refresh replaces the next read.
  async function snapshot(url){
    const cache=await window.caches?.open('rsi-atlas-683-v2').catch(()=>null);
    const saved=await cache?.match(url);
    const update=async()=>{
      const r=await fetch(url,{credentials:'omit',cache:'no-cache'});
      if(r.ok&&cache)cache.put(url,r.clone()).catch(()=>{});
      return r;
    };
    if(saved){update().catch(()=>{});return saved}
    return update();
  }
  async function readJson(path){
    const urls=path.startsWith('config/')?[root+path]:[root+'snapshots/'+path,root+'data/v1/'+path];
    for(const url of urls){
      try{
        const res=path.startsWith('geo/')&&!/control|firms|political-pins|refugees|human-terrain/.test(path)
          ?await snapshot(url):await fetch(url,{credentials:'omit'});
        if(!res.ok)continue;
        const value=await res.json();
        if(path==='events.geojson')acceptLedger(value);
        else state.cache[path]=value;
        return state.cache[path];
      }catch{}
    }
    return null;
  }
  function fetchJson(path){
    if(state.cache[path])return Promise.resolve(state.cache[path]);
    if(!pending.has(path))pending.set(path,readJson(path).finally(()=>pending.delete(path)));
    return pending.get(path);
  }

  // A successful request can still be an uninitialized R2 collection.
  // A dated empty edition can withdraw records. An undated stub cannot.
  function acceptLedger(collection) {
    if(collection?.type!=='FeatureCollection'||!Array.isArray(collection.features))return false;
    const stamp=fc=>Date.parse(fc?.as_of_utc||fc?.generated_at||fc?.as_of)||0;
    const current=state.cache['events.geojson'];
    if(!stamp(collection)&&!collection.features.length)return false;
    if(stamp(collection)<stamp(current))return false;
    const features=collection.features.filter(f=>{
      const p=f?.properties, xy=f?.geometry?.coordinates;
      return p?.record_id && (p.public_display===1||p.public_display===true) && !p.is_training_example &&
        f.geometry?.type==='Point' && Array.isArray(xy) && xy.length>=2 && xy.every(Number.isFinite);
    }).map(f=>({...f,properties:{...f.properties,sub_type:RSILive.subtype(f.properties),sprite:RSILive.tactical(f.properties)}}));
    RSILive.separate(features);
    const ledger={...collection,features};
    state.cache['events.geojson']=ledger;
    const rings=buildPrecisionRingsGeoJSON(ledger);
    state.counts['events-kinetic']=features.filter(f=>f.properties.corroboration_status==='verified_multi_source'&&f.properties.counts_in_totals!==false).length;
    state.counts['precision-rings']=rings.features.length;
    const m=window.RSI_DECK_HOOK?.getMap();
    m?.getSource('src-events')?.setData({...ledger,features:features.filter(f=>window.RSIHistory?.include(f.properties)??true).map(f=>({...f,properties:RSILive.ranked(f.properties)}))});
    m?.getSource('src-precision-rings')?.setData(rings);
    return true;
  }

  function geodesicRingCoords(lon, lat, radiusKm, steps = 48) {
    const pts = [];
    const latR = lat * Math.PI / 180;
    for (let i = 0; i <= steps; i++) {
      const a = (2 * Math.PI * i) / steps;
      const dLat = (radiusKm / 110.574) * Math.sin(a);
      const dLon = (radiusKm / (111.320 * Math.max(0.15, Math.cos(latR)))) * Math.cos(a);
      pts.push([+(lon + dLon).toFixed(4), +(lat + dLat).toFixed(4)]);
    }
    return pts;
  }

  function interpLane(pts, t) {
    if (!pts || pts.length < 2) return [38.5, 18.0];
    const seg = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
    const loc = (t * (pts.length - 1)) - seg;
    return [
      +(pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * loc).toFixed(4),
      +(pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * loc).toFixed(4),
    ];
  }

  const manifestReady=fetchJson('config/map-layers-manifest.json').then(man=>{
    if(!man)return;
    state.manifest=man;
    const hook=window.RSI_DECK_HOOK;
    const s=hook.getState();
    if(s.l)syncUrlLayers(s.dim,s.l);
    RSILive.syncTracks();
    hook.render();
  });

  function getActiveSet(dim) {
    if (!state.activeLayers.has(dim)) {
      if (!state.manifest) return new Set();
      const defaults = state.manifest.layers.filter(l => l.dim === dim && l.default_on).map(l => l.id);
      state.activeLayers.set(dim, new Set(defaults));
    }
    return state.activeLayers.get(dim);
  }

  function isLayerVisible(dim, layerId, currentDim) {
    if (dim !== currentDim) return false;
    if(state.soloLayer)return state.soloLayer===layerId;
    if (layerId === 'dark-zones' && !state.darkZonesOn) return false;
    if (layerId === 'control-defacto' && state.controlMode === 'sovereign') return false;
    return getActiveSet(dim).has(layerId);
  }

  function serializeActiveLayers(dim) {
    if (state.soloLayer) return state.soloLayer;
    return [...getActiveSet(dim)].join(',');
  }

  function syncUrlLayers(dim, csv) {
    if (!csv || !state.manifest) return;
    const valid = new Set(state.manifest.layers.filter(l => l.dim === dim).map(l => l.id));
    const picked = csv.split(',').filter(x => valid.has(x));
    if (picked.length) state.activeLayers.set(dim, new Set(picked));
  }

  function getLatestObservedUtc() {
    const S = window.RSI_DECK_HOOK?.getState?.();
    const ton = state.cache['maritime/portwatch-tonnage.json'];
    const evs = state.cache['events.geojson'];
    const dates = [];
    if (ton?.suez?.length) dates.push(...ton.suez.map(r => r.date));
    if (S?.dim === 'military' && evs?.features?.length) {
      dates.push(...evs.features.map(f => String(f.properties.event_date_utc || '').slice(0, 10)).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)));
    }
    dates.sort();
    return dates.length ? dates[dates.length - 1] : (ton?.latest_complete_utc || '2026-12-06');
  }

  function getLayerSummary(dim) {
    const total = state.manifest ? state.manifest.layers.filter(l => l.dim === dim).length : 0;
    const on = state.soloLayer ? 1 : getActiveSet(dim).size;
    return `${on}/${total} ${dim} layers${state.activeBlocs.size ? ` · ${state.activeBlocs.size} bloc(s)` : ''}`;
  }

  function getAllEvents(archive=false) {
    const evFc = state.cache['events.geojson'];
    if (!evFc?.features) return (window.RSI?.events || []).filter(e=>window.RSIHistory?.include(e)??true);
    return evFc.features.filter(f=>(state.showCaution||f.properties.corroboration_status==='verified_multi_source')&&(archive||(window.RSIHistory?.include(f.properties)??true))).map(f => ({
      ...f.properties,
      lon: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
    }));
  }

  function findEvent(id) {
    return getAllEvents().find(e => e.record_id === id);
  }

  // Generate diagonal hatch pattern & sovereign flag badges into MapLibre WebGL atlas
  function ensureCanvasPatterns(m) {
    const patterns = [
      ['hatch-amber', '#F59E0B', 'rgba(245,158,11,0.14)'],
      ['hatch-crimson', '#EF4444', 'rgba(239,68,68,0.14)'],
      ['hatch-violet', '#8B5CF6', 'rgba(139,92,246,0.14)'],
      ['hatch-oxide', '#AE3929', 'rgba(245,158,11,0.18)'],
      ['hatch-slate', '#94A3B8', 'rgba(148,163,184,0.12)'],
    ];
    for (const [id, stroke, bg] of patterns) {
      if (m.hasImage(id)) continue;
      const c = document.createElement('canvas');
      c.width = c.height = 16;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 16, 16);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, 16); ctx.lineTo(16, -4);
      ctx.moveTo(0, 20); ctx.lineTo(20, 0);
      ctx.stroke();
      m.addImage(id, ctx.getImageData(0, 0, 16, 16));
    }
    // Crisp vessel triangle icons
    for (const [id, fill] of [['vessel-container', '#38BDF8'], ['vessel-tanker', '#F59E0B'], ['vessel-bulk', '#2DD4BF']]) {
      if (m.hasImage(id)) continue;
      const c = document.createElement('canvas');
      c.width = c.height = 20;
      const ctx = c.getContext('2d');
      ctx.translate(10, 10);
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#0B0F14';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -7); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6); ctx.closePath();
      ctx.fill(); ctx.stroke();
      m.addImage(id, ctx.getImageData(0, 0, 20, 20), { pixelRatio: 1.25 });
    }
  }

  function loadFlagIcon(m, flagCode, contested = false) {
    const id = contested ? `flag-contested-${flagCode}` : `flag-${flagCode}`;
    if (m.hasImage(id)) return;
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => {
      if (m.hasImage(id)) return;
      const w = contested ? 38 : 30, h = contested ? 30 : 22;
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d');
      if (contested) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 2]);
        ctx.strokeRect(2, 2, w - 4, h - 4);
        ctx.setLineDash([]);
        ctx.drawImage(im, 6, 6, w - 12, h - 12);
      } else {
        ctx.fillStyle = '#0B0F14';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(im, 2, 2, w - 4, h - 4);
        ctx.strokeStyle = '#CFC7BD';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(1, 1, w - 2, h - 2);
      }
      try { m.addImage(id, ctx.getImageData(0, 0, w, h), { pixelRatio: 1.3 }); m.triggerRepaint(); } catch {}
    };
    im.src = `${root}assets/flags/${flagCode}.svg`;
  }

  function provideMissingImage(m, id) {
    if (id.startsWith('flag-contested-')) {
      loadFlagIcon(m, id.replace('flag-contested-', ''), true);
      return true;
    }
    if (id.startsWith('flag-')) {
      loadFlagIcon(m, id.replace('flag-', ''), false);
      return true;
    }
    return false;
  }

  function buildVesselsGeoJSON(vesData) {
    if (!vesData?.vessels) return { type: 'FeatureCollection', features: [] };
    const laneMap = new Map((vesData.lanes || []).map(l => [l.id, l.points]));
    return {
      type: 'FeatureCollection',
      features: vesData.vessels.map(v => ({
        type: 'Feature',
        properties: {
          id: v.id,
          name: v.label,
          vessel_type: v.type,
          icon: `vessel-${v.type}`,
          detail: `${v.label} · Hourly consolidated position (${vesData.as_of_utc}) · Source: ${vesData.source}.`,
        },
        geometry: { type: 'Point', coordinates: interpLane(laneMap.get(v.lane), v.phase) },
      })),
    };
  }

  function buildPrecisionRingsGeoJSON(eventsFc) {
    if (!eventsFc?.features) return { type: 'FeatureCollection', features: [] };
    return {
      type: 'FeatureCollection',
      features: eventsFc.features
        .filter(f => Number(f.properties.uncertainty_radius_km) > 0)
        .map(f => ({
          type: 'Feature',
          properties: {
            record_id: f.properties.record_id,
            sub_type: RSILive.subtype(f.properties),
            corroboration_status: f.properties.corroboration_status,
            radius_km: f.properties.uncertainty_radius_km,
            name: `${f.properties.record_id} (±${f.properties.uncertainty_radius_km} km geodesic uncertainty)`,
          },
          geometry: { type: 'Polygon', coordinates: [geodesicRingCoords(f.geometry.coordinates[0], f.geometry.coordinates[1], f.properties.uncertainty_radius_km)] },
        })),
    };
  }

  // The shell normalizes the address before this module loads. Read the initial navigation.
  const verify = new URL(performance.getEntriesByType('navigation')[0]?.name || location.href).searchParams;
  const [lat,lon,radius] = ['lat','lon','verify_r'].map(k=>Number(verify.get(k)?.trim() || NaN));
  let hypothesis = location.pathname==='/map/' && Math.abs(lat)<=80 && Math.abs(lon)<=180 && radius>0 && radius<=20000;
  if (hypothesis && window.RSI_DECK_HOOK.getState().bm!=='esri_satellite') {
    const base=document.getElementById('bm');
    base.value='esri_satellite'; base.onchange();
  }
  // Unified Non-Sticky Harbor Ink Popup Manager
  const RSI_POPUP = (() => {
    let activePopup = null;
    function ensureStyle() {
      if (document.getElementById('rsi-popup-style')) return;
      const st = document.createElement('style');
      st.id = 'rsi-popup-style';
      st.textContent =
        '.rsi-harbor-popup .maplibregl-popup-content{padding:10px 30px 10px 12px;border-radius:10px;max-width:min(340px,calc(100vw - 28px));box-sizing:border-box;font:500 12.5px/1.45 system-ui,-apple-system,sans-serif;overflow-wrap:anywhere;box-shadow:0 10px 28px rgba(0,0,0,.38);background:#0f172a;color:#f1f5f9;border:1px solid rgba(148,163,184,.28)}' +
        '.rsi-harbor-popup .maplibregl-popup-tip{border-top-color:#0f172a;border-bottom-color:#0f172a;border-left-color:#0f172a;border-right-color:#0f172a}' +
        '.rsi-harbor-popup .maplibregl-popup-close-button{top:4px;right:6px;width:24px;height:24px;line-height:22px;font-size:18px;font-weight:600;color:#cbd5e1;background:transparent;border:0;border-radius:6px;cursor:pointer;padding:0}' +
        '.rsi-harbor-popup .maplibregl-popup-close-button:hover{color:#ffffff;background:rgba(148,163,184,.18)}' +
        '[data-theme="light"] .rsi-harbor-popup .maplibregl-popup-content{background:#fbf9f6;color:#1e293b;border:1px solid rgba(30,41,59,.2);box-shadow:0 10px 24px rgba(15,23,42,.16)}' +
        '[data-theme="light"] .rsi-harbor-popup .maplibregl-popup-tip{border-top-color:#fbf9f6;border-bottom-color:#fbf9f6;border-left-color:#fbf9f6;border-right-color:#fbf9f6}' +
        '[data-theme="light"] .rsi-harbor-popup .maplibregl-popup-close-button{color:#475569}' +
        '[data-theme="light"] .rsi-harbor-popup .maplibregl-popup-close-button:hover{color:#0f172a;background:rgba(15,23,42,.08)}';
      document.head.appendChild(st);
    }
    function closeAll() {
      if (!activePopup) return;
      const p = activePopup;
      activePopup = null;
      try { p.remove(); } catch (_) {}
    }
    function show(m, lngLat, content, opts = {}) {
      if (!m || !window.maplibregl) return null;
      ensureStyle();
      closeAll();
      const popup = new maplibregl.Popup({
        closeButton: opts.closeButton !== undefined ? opts.closeButton : true,
        closeOnClick: opts.closeOnClick !== undefined ? opts.closeOnClick : true,
        maxWidth: opts.maxWidth || '340px',
        className: 'rsi-harbor-popup' + (opts.className ? ' ' + opts.className : ''),
        offset: opts.offset !== undefined ? opts.offset : 10,
      }).setLngLat(lngLat);
      if (content instanceof Node) popup.setDOMContent(content);
      else popup.setHTML(String(content ?? ''));
      let closed = false;
      popup.on('close', () => {
        if (closed) return;
        closed = true;
        if (activePopup === popup) activePopup = null;
        if (opts && typeof opts.onClose === 'function') opts.onClose();
        window.RSI_GROUNDLINE?.clearCorridorHighlight?.();
      });
      activePopup = popup;
      popup.addTo(m);
      return popup;
    }
    return { show, closeAll };
  })();
  window.RSI_POPUP = RSI_POPUP;

  function plotHypothesis(m) {
    const id='verify-ring', rad=Math.PI/180, phi=lat*rad, d=radius/6371.0088;
    const coordinates=Array.from({length:97},(_,i)=>{
      const bearing=i*Math.PI/48;
      const y=Math.asin(Math.sin(phi)*Math.cos(d)+Math.cos(phi)*Math.sin(d)*Math.cos(bearing));
      return [lon+Math.atan2(Math.sin(bearing)*Math.sin(d)*Math.cos(phi),Math.cos(d)-Math.sin(phi)*Math.sin(y))/rad,y/rad];
    });
    m.addSource(id,{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates}}});
    m.addLayer({id,type:'line',source:id,paint:{'line-color':'#F59E0B','line-width':3,'line-dasharray':[3,2]}});
    const box=document.createElement('div'), clear=document.createElement('button');
    box.style.cssText='color:#794500;background:#FBF9F6;padding:8px;font:bold 12px/1.5 monospace;overflow-wrap:anywhere';
    box.textContent='UNVERIFIED GEOLOCATION HYPOTHESIS (RADIUS: '+radius+' km) '+(verify.get('verify_label')||'').slice(0,80);
    clear.id='verify-clear'; clear.textContent='Clear Hypothesis Pin'; clear.style.display='block'; box.append(clear);
    const cleanupHypothesis=()=>{
      if(!hypothesis)return;
      hypothesis=false;
      try{if(m.getLayer(id))m.removeLayer(id);}catch(_){}
      try{if(m.getSource(id))m.removeSource(id);}catch(_){}
      const url=new URL(location.href);
      for(const k of ['verify_r','verify_label','z'])url.searchParams.delete(k);
      history.replaceState(history.state,'',url);
    };
    RSI_POPUP.show(m,[lon,lat],box,{closeButton:true,closeOnClick:true,onClose:cleanupHypothesis});
    clear.onclick=()=>{ cleanupHypothesis(); RSI_POPUP.closeAll(); };
    window.RSI_DECK_HOOK.flyTo(lon,lat,11,55);
  }

  async function installDeckLayers(m, S, ctx) {
    ensureCanvasPatterns(m);
    const light = document.documentElement.dataset.theme === 'light' && S.bm !== 'obsidian_dark' && S.bm !== 'esri_satellite';
    const textInk = light ? '#1E293B' : '#F1F5F9';
    const haloInk = light ? '#FBF9F6' : '#0B0F14';

    // Sources exist before slower reference snapshots finish. Keep requests shared across style switches.
    const paths = [
      'corridors/lanes.geojson', 'geo/straits.geojson', 'geo/maritime-dark-zones.geojson',
      'maritime/vessels-hourly.json', 'geo/subsea-cables.geojson', 'geo/cable-landings.geojson',
      'geo/oil.geojson', 'geo/gas.geojson', 'geo/regional-rail.geojson', 'geo/arteries.geojson',
      'geo/connectors.geojson', 'geo/hinterland-links.geojson', 'geo/econ-nodes.geojson', 'geo/nile.geojson',
      'geo/military-control.geojson', 'events.geojson', 'geo/orbat-bases.geojson', 'corridors/arcs.geojson',
      'geo/gnss-jamming.geojson', 'geo/firms.geojson', 'geo/admin1-substate-horn.geojson',
      'geo/admin1-labels.geojson', 'geo/treaty-arcs.geojson',
      'geo/political-pins.geojson', 'geo/human-terrain.geojson', 'geo/sociological-refugees.geojson',
      'geo/cities.geojson','geo/economic-corridors.geojson','geo/military-corridors.geojson','geo/sociological-corridors.geojson',
    ];
    await Promise.all([manifestReady,window.Factions?.ready,fetchJson('geo/political-pins.geojson')]);
    if (m !== window.RSI_DECK_HOOK?.getMap?.()) return;

    const addGeo = (srcId, fc) => {
      const safe = fc && fc.type === 'FeatureCollection' ? fc : { type: 'FeatureCollection', features: [] };
      if(window.Factions&&['src-military-control','src-events'].includes(srcId))safe.features=safe.features.map(Factions.feature);
      if(srcId==='src-military-control')safe.features.forEach((f,i)=>{f.properties.controlIndex=i});
      Corridors.index(srcId,safe);
      const existing=m.getSource(srcId);
      if(existing)existing.setData(safe);
      else m.addSource(srcId,{type:'geojson',data:safe,tolerance:.35});
      return safe.features.length;
    };

    // Record live feature counts for Dynamic Layer Dock
    state.counts['lanes'] = addGeo('src-lanes', state.cache['corridors/lanes.geojson']);
    state.counts['straits'] = addGeo('src-straits', state.cache['geo/straits.geojson']);
    state.counts['dark-zones'] = addGeo('src-dark-zones', state.cache['geo/maritime-dark-zones.geojson']);
    const portsFc = {
      type: 'FeatureCollection',
      features: (ctx.ports || []).map(p => ({
        type: 'Feature',
        properties: { id: p.id, name: p.name, short: p.name.replace('Port of ', '').split(' /')[0], country_iso: p.country_iso, detail: `${p.name} (${p.country_iso}) · 9-Port Benchmark Matrix` },
        geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
      })),
    };
    state.counts['ports-9'] = addGeo('src-ports-9', portsFc);

    state.counts['subsea-cables'] = addGeo('src-subsea-cables', state.cache['geo/subsea-cables.geojson']);
    state.counts['cable-landings'] = addGeo('src-cable-landings', state.cache['geo/cable-landings.geojson']);
    state.counts['oil'] = addGeo('src-oil', state.cache['geo/oil.geojson']);
    state.counts['gas'] = addGeo('src-gas', state.cache['geo/gas.geojson']);
    state.counts['regional-rail'] = addGeo('src-regional-rail', state.cache['geo/regional-rail.geojson']);
    state.counts['arteries'] = addGeo('src-arteries', state.cache['geo/arteries.geojson']);
    state.counts['connectors'] = addGeo('src-connectors', state.cache['geo/connectors.geojson']);
    state.counts['hinterland-links'] = addGeo('src-hinterland-links', state.cache['geo/hinterland-links.geojson']);
    state.counts['econ-nodes'] = addGeo('src-econ-nodes', state.cache['geo/econ-nodes.geojson']);
    state.counts['nile'] = addGeo('src-nile', state.cache['geo/nile.geojson']);

    state.counts['military-control'] = addGeo('src-military-control', state.cache['geo/military-control.geojson']);
    addGeo('src-events',state.cache['events.geojson']);
    const ringsFc = buildPrecisionRingsGeoJSON(state.cache['events.geojson']);
    state.counts['precision-rings'] = addGeo('src-precision-rings', ringsFc);
    state.counts['orbat-bases'] = addGeo('src-orbat-bases', state.cache['geo/orbat-bases.geojson']);
    state.counts['adsb-arcs'] = addGeo('src-adsb-arcs', state.cache['corridors/arcs.geojson']);
    state.counts['gnss-jamming'] = addGeo('src-gnss-jamming', state.cache['geo/gnss-jamming.geojson']);
    state.counts['firms'] = addGeo('src-firms', state.cache['geo/firms.geojson']);

    state.counts['admin1'] = addGeo('src-admin1', state.cache['geo/admin1-substate-horn.geojson']);
    state.counts['admin1-soc'] = state.counts['admin1'];
    addGeo('src-admin1-labels', state.cache['geo/admin1-labels.geojson']);
    state.counts['control-defacto']=state.counts['military-control'];
    state.counts['treaty-arcs'] = addGeo('src-treaty-arcs', state.cache['geo/treaty-arcs.geojson']);
    state.counts['political-pins'] = addGeo('src-political-pins', state.cache['geo/political-pins.geojson']);

    state.counts['human-terrain'] = addGeo('src-human-terrain', state.cache['geo/human-terrain.geojson']);
    state.counts['sociological-refugees'] = addGeo('src-sociological-refugees', state.cache['geo/sociological-refugees.geojson']);
    for(const key of ['military-corridors','economic-corridors','sociological-corridors']){
      state.counts[key]=addGeo('src-'+key,state.cache['geo/'+key+'.geojson']);
    }
    state.counts['cities'] = addGeo('src-cities', state.cache['geo/cities.geojson']);

    // Preload all flag SVGs for capitals & contested zones
    const pins = state.cache['geo/political-pins.geojson']?.features || [];
    for (const f of pins) {
      if (f.properties.flag) {
        loadFlagIcon(m, f.properties.flag, f.properties.kind === 'contested');
      }
    }

    const isMobLod = Boolean(window.matchMedia?.('(max-width: 960px), (pointer: coarse)')?.matches || window.innerWidth <= 960);
    const beforeEdge = m.getLayer('sovereign-edge') ? 'sovereign-edge' : undefined;
    const addL = (def, before) => { if (!m.getLayer(def.id)) m.addLayer(def, before); };

    // --- POLYGON UNDERLAYS (Below sovereign borders; GPU-native Strategic Zoom LOD fade) ---
    // Sociological Human-Terrain Choropleth (fades cleanly at local terrain zoom while keeping borders razor-sharp)
    addL({
      id: 'lyr-human-terrain-fill',
      type: 'fill',
      source: 'src-human-terrain',
      meta: { dim: 'sociological', key: 'human-terrain' },
      paint: {
        'fill-color': ['interpolate', ['linear'], ['to-number', ['get', 'idps'], 0], 0, '#1E3A5F', 250000, '#0F766E', 1500000, '#14B8A6', 4000000, '#F59E0B', 8500000, '#DC2626'],
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 1, light ? 0.66 : 0.76, 5.5, light ? 0.50 : 0.60, 7.5, 0.22, 9.2, 0.06],
      },
    }, 'relief');
    addL({
      id: 'lyr-human-terrain-line',
      type: 'line',
      source: 'src-human-terrain',
      meta: { dim: 'sociological', key: 'human-terrain' },
      paint: {
        'line-color': light ? '#1E293B' : '#E2E8F0',
        'line-width': 0.9,
        'line-opacity': light ? 0.42 : 0.32,
      },
    }, 'relief');

    // Admin-1 reference geometry cannot establish operational control.
    for(const [id,source] of [['lyr-military-control-solid','src-military-control'],['lyr-control-defacto-fill','src-military-control']]){
      addL({id,source,type:'fill',filter:['all',
        ['==',['get','corroboration_status'],'verified_multi_source'],
        ['any',['==',['get','country_iso'],'ERI'],['all',
          ['!',['in',['get','country_iso'],['literal',['ETH','SDN']]]],
          ['==',['get','fill_style'],'solid']],['==',['get','feature_kind'],'pocket']]],
        paint:{'fill-color':source==='src-military-control'&&window.Factions?Factions.ink:['get','color'],'fill-opacity':['interpolate',['linear'],['zoom'],1,.22,6.2,.20,7.5,.14,9.5,.06]}},'relief');
    }

    // Geopolitical Bloc Highlight Ring (works across Political, Military & Economic when any bloc chip is active)
    addL({
      id: 'lyr-bloc-highlight',
      type: 'line',
      source: 'sovereign',
      filter: ['in', ['get', 'iso'], ['literal', ['__NONE__']]],
      paint: { 'line-color': '#38BDF8', 'line-width': 2.8, 'line-opacity': 0.92 },
    });

    // Admin-1 Sub-National Boundaries & Collision-Free Labels (Political & Sociological; zoom-gated desktop/mobile)
    addL({
      id: 'lyr-admin1-line',
      type: 'line',
      source: 'src-admin1',
      minzoom: isMobLod ? 4.4 : 3.6,
      paint: {
        'line-color': ['case', ['==', ['get', 'country_iso'], 'ERI'], (light ? '#AE3929' : '#2DD4BF'), (light ? '#64748B' : '#64829E')],
        'line-width': ['interpolate', ['linear'], ['zoom'], 3.6, 0.55, 6, 1.15, 9, 1.7],
        'line-opacity': 0.82,
      },
    });
    addL({
      id: 'lyr-admin1-labels',
      type: 'symbol',
      source: 'src-admin1-labels',
      minzoom: isMobLod ? 5.4 : 4.6,
      maxzoom: 10.8,
      filter: ['<=', ['get', 'priority'], 3],
      layout: {
        'text-field': ['get', 'name'],
        'text-font': FONT,
        'text-size': ['interpolate', ['linear'], ['zoom'], 4.5, 10, 7, 12.5],
        'symbol-sort-key': ['get', 'priority'],
        'text-allow-overlap': false,
        'text-padding': 4,
      },
      paint: {
        'text-color': ['case', ['==', ['get', 'country_iso'], 'ERI'], (light ? '#8B2518' : '#5EEAD4'), textInk],
        'text-halo-color': haloInk,
        'text-halo-width': 1.8,
      },
    });

    // --- ECONOMIC INFRASTRUCTURE & MARITIME LAYERS ---
    addL({ id: 'lyr-nile', type: 'line', source: 'src-nile', minzoom: 2.5, paint: { 'line-color': '#379BCC', 'line-width': 1.7, 'line-opacity': 0.82 } });
    const isDark = S.bm !== 'harbor_paper';
    addL({
      id: 'cable-glow',
      type: 'line',
      source: 'src-subsea-cables',
      minzoom: 0,
      paint: {
        'line-color': isDark ? '#0e7490' : '#0369a1',
        'line-width': ['interpolate', ['linear'], ['zoom'], 2, 2.2, 6, 3.2],
        'line-blur': 3,
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0.14, 5.5, 0.10, 7.2, 0.0],
      },
    });
    addL({
      id: 'lyr-subsea-cables',
      type: 'line',
      source: 'src-subsea-cables',
      minzoom: 0,
      paint: {
        'line-color': isDark ? '#38BDF8' : '#0369A1',
        'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.85, 6, 1.35, 9, 1.1],
        'line-dasharray': [4, 2],
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0.48, 6.5, 0.42, 8.8, 0.16, 11.2, 0.0],
      },
    });
    addL({
      id: 'lyr-lanes',
      type: 'line',
      source: 'src-lanes',
      minzoom: 2.0,
      paint: {
        'line-color': '#38BDF8',
        'line-width': ['interpolate', ['linear'], ['zoom'], 2, 1.8, 6, 3.0, 9.5, 2.0],
        'line-dasharray': [3, 2],
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0.85, 7.5, 0.72, 9.0, 0.42, 12.2, 0.08],
      },
    });
    addL({ id: 'lyr-dark-zones-fill', type: 'fill', source: 'src-dark-zones', minzoom: 2.5, paint: { 'fill-pattern': 'hatch-amber', 'fill-opacity': 0.16 } });
    addL({ id: 'lyr-dark-zones-line', type: 'line', source: 'src-dark-zones', minzoom: 2.5, paint: { 'line-color': '#F59E0B', 'line-width': 2.6, 'line-dasharray': [4, 2] } });
    addL({
      id: 'lyr-dark-zones-label', type: 'symbol', source: 'src-dark-zones', minzoom: 4.3,
      layout: { 'text-field': ['get', 'name'], 'text-font': FONT, 'text-size': 10.5, 'text-allow-overlap': false, 'text-padding': 4 },
      paint: { 'text-color': '#F59E0B', 'text-halo-color': haloInk, 'text-halo-width': 1.7 },
    });

    addL({ id: 'lyr-connectors', type: 'line', source: 'src-connectors', minzoom: 5.5, paint: { 'line-color': light ? '#7E8E9C' : '#5B7898', 'line-width': 1.0, 'line-opacity': 0.68 } });
    addL({ id: 'lyr-arteries', type: 'line', source: 'src-arteries', minzoom: 3.5, paint: { 'line-color': light ? '#986A33' : '#D4AF7D', 'line-width': ['interpolate', ['linear'], ['zoom'], 3.5, 0.55, 7, 1.65, 10, 3.1], 'line-opacity': 0.88 } });
    addL({ id: 'lyr-regional-rail', type: 'line', source: 'src-regional-rail', minzoom: 3, paint: { 'line-opacity':['match',['get','status'],'shelved',.36,'construction',.64,.94], 'line-color': light ? '#273244' : '#AFBDCF', 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 1.5, 8, 2.5], 'line-dasharray': [3, 1, 1, 1] } });
    addL({ id: 'lyr-oil', type: 'line', source: 'src-oil', minzoom: 2.5, paint: { 'line-opacity':['match',['get','status'],'shelved',.36,'construction',.64,.94], 'line-color': '#F59E0B', 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 1.2, 8, 2.6] } });
    addL({ id: 'lyr-gas', type: 'line', source: 'src-gas', minzoom: 2.5, paint: { 'line-opacity':['match',['get','status'],'shelved',.36,'construction',.64,.94], 'line-color': light?'#5B21B6':'#B69BFF', 'line-width': 1.8, 'line-dasharray': [5, 2] } });
    addL({
      id: 'lyr-hinterland-links', type: 'line', source: 'src-hinterland-links', minzoom: 3.2,
      paint: { 'line-color': '#A78BFA', 'line-width': 2.0, 'line-dasharray': [4, 3], 'line-opacity': 0.78 },
    });

    addL({ id: 'lyr-straits-glow', type: 'circle', source: 'src-straits', minzoom: 2.0, paint: { 'circle-radius': 11, 'circle-color': '#38BDF8', 'circle-opacity': 0.2, 'circle-stroke-color': '#38BDF8', 'circle-stroke-width': 1.2 } });
    addL({
      id: 'lyr-cable-landings', type: 'circle', source: 'src-cable-landings', minzoom: 2.0,
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 2.5, 2.6, 8, 5.0], 'circle-color': isDark ? '#67E8F9' : '#0369A1', 'circle-stroke-color': isDark ? '#0B0F14' : '#FBF9F6', 'circle-stroke-width': 1.1 },
    });
    addL({
      id:'lyr-econ-nodes',type:'symbol',source:'src-econ-nodes',minzoom:2.5,
      layout:{'icon-image':['match',['get','kind'],...['dry_port','border_crossing','refinery','desalination','secondary_port'].flatMap(k=>[k,'rsi-node-'+k]),'rsi-node-border_crossing'],
        'icon-allow-overlap':true,'icon-size':['interpolate',['linear'],['zoom'],2.5,.32,8,.76]}
    });
    addL({
      id: 'lyr-econ-nodes-label', type: 'symbol', source: 'src-econ-nodes', minzoom: 6.5,
      layout: { 'text-field': ['get', 'name'], 'text-font': FONT, 'text-size': 10.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-allow-overlap': false, 'text-padding': 4 },
      paint: { 'text-color': textInk, 'text-halo-color': haloInk, 'text-halo-width': 1.6 },
    });


    addL({
      id: 'lyr-ports-9', type: 'symbol', source: 'src-ports-9', minzoom: 3.0,
      layout: {
        'icon-image': m.hasImage('marker-port') ? 'marker-port' : 'vessel-container',
        'icon-size': ['interpolate', ['linear'], ['zoom'], 3, 0.78, 7, 1.0],
        'text-field': ['step', ['zoom'], ['get', 'short'], 6.5, ['get', 'name']],
        'text-font': FONT,
        'text-size': ['interpolate', ['linear'], ['zoom'], 3, 10.5, 7, 12],
        'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
        'text-radial-offset': 0.85,
        'icon-allow-overlap': false,
        'text-allow-overlap': false,
        'text-padding': 4,
      },
      paint: { 'text-color': textInk, 'text-halo-color': haloInk, 'text-halo-width': 1.8 },
    });

    // --- MILITARY TACTICAL OVERLAYS ---
    addL({ id: 'lyr-gnss-fill', type: 'fill', source: 'src-gnss-jamming', minzoom: 3.2, paint: { 'fill-pattern': 'hatch-amber', 'fill-opacity': 0.16 } });
    addL({ id: 'lyr-gnss-line', type: 'line', source: 'src-gnss-jamming', minzoom: 3.2, paint: { 'line-color': '#F59E0B', 'line-width': 1.6, 'line-dasharray': [5, 3] } });
    for(const verified of [false,true]){
      addL({id:verified?'airlift-track':'airlift-claim-track',type:'line',source:'src-adsb-arcs',minzoom:2,
        filter:[verified?'==':'!=',['get','corroboration_status'],'verified_multi_source'],
        paint:{'line-color':'#0B0F14','line-width':5,'line-opacity':verified?.85:.45}});
      addL({id:verified?'airlift-confirmed':'lyr-adsb-arcs',type:'line',source:'src-adsb-arcs',minzoom:2,
        filter:[verified?'==':'!=',['get','corroboration_status'],'verified_multi_source'],
        paint:{'line-color':verified?'#2DD4BF':'#F59E0B','line-width':2,'line-opacity':verified?.9:.45,
          ...(verified?{}:{'line-dasharray':[4,3]})}});
    }
    addL({
      id: 'lyr-orbat-bases', type: 'symbol', source: 'src-orbat-bases', minzoom: 4.5,
      layout: {
        'icon-image': ['match',['get','branch'],'air','rsi-airfield','naval','rsi-naval','air_naval','rsi-joint','rsi-facility'],
        'icon-allow-overlap': true,
        'text-optional': true,
        'icon-size': 0.85,
        'text-field': ['step', ['zoom'], '', 6.5, ['get', 'name']],
        'text-font': FONT,
        'text-size': 10.5,
        'text-offset': [0, 1.1],
        'text-anchor': 'top',
        'icon-allow-overlap': false,
        'text-allow-overlap': false,
        'text-padding': 4,
      },
      paint: { 'text-color': '#38BDF8', 'text-halo-color': haloInk, 'text-halo-width': 1.6 },
    });
    addL({
      id:'lyr-firms',type:'symbol',source:'src-firms',minzoom:5.5,
      layout:{'icon-image':'rsi-firms-thermal','symbol-sort-key':RSILive.order,'icon-size':RSILive.size(.72),'icon-allow-overlap':true},paint:{'icon-opacity':RSILive.ghost}
    });
    addL({
      id: 'lyr-precision-rings', type: 'line', source: 'src-precision-rings', minzoom: 4.8,
      paint: {
        'line-color': ['case', ['==', ['get', 'corroboration_status'], 'verified_multi_source'], '#EF4444', '#F59E0B'],
        'line-width': 1.5,
        'line-dasharray': [3, 2],
        'line-opacity': ['case', ['==', ['get', 'corroboration_status'], 'verified_multi_source'], 0.88, 0.5],
      },
    });
    for(const kind of ['verified','ghost']){
      addL({id:'lyr-events-'+kind,source:'src-events',type:'symbol',minzoom:2,
        layout:{...RSILive.tacticalLayout,'icon-ignore-placement':kind==='ghost'},paint:RSILive.tacticalPaint});
    }

    // --- POLITICAL DIPLOMACY, TREATY ARCS & ZOOM-ADAPTIVE FLAGS ---
    addL({
      id: 'lyr-treaty-arcs', type: 'line', source: 'src-treaty-arcs', minzoom: 1,
      paint: {
        'line-color': ['match', ['get', 'category'], 'defense', '#2DD4BF', 'port_lease', '#F59E0B', 'dispute', '#EF4444', '#38BDF8'],
        'line-width': 1.9,
        'line-dasharray': [4, 2],
        'line-opacity': 0.82,
      },
    });
    addL({id:'flashpoints',source:'src-political-pins',type:'circle',maxzoom:6.5,filter:['==',['get','kind'],'contested'],
      paint:{'circle-color':'#F59E0B','circle-radius':6,'circle-stroke-color':'#233041','circle-stroke-width':2}});
    // Capital dots at Operational zoom (z3.5-6.5), upgrading to Sovereign Flags at Tactical zoom (z6.5+)
    addL({
      id: 'lyr-political-capitals-dot', type: 'circle', source: 'src-political-pins', minzoom: 1, maxzoom: 6.5,
      filter: ['==', ['get', 'kind'], 'capital'],
      paint: { 'circle-radius': 4.5, 'circle-color': '#F38F77', 'circle-stroke-color': '#0B0F14', 'circle-stroke-width': 1.3 },
    });
    addL({
      id: 'lyr-political-flags', type: 'symbol', source: 'src-political-pins', minzoom: 6.5,
      filter: ['in', ['get', 'kind'], ['literal', ['capital', 'contested']]],
      layout: {
        'icon-image': ['case', ['==', ['get', 'kind'], 'contested'], ['concat', 'flag-contested-', ['get', 'flag']], ['concat', 'flag-', ['get', 'flag']]],
        'icon-size': 1.0,
        'text-field': ['get', 'name'],
        'text-font': FONT,
        'text-size': 11,
        'text-offset': [0, 1.25],
        'text-anchor': 'top',
        'icon-allow-overlap': false,
        'text-allow-overlap': false,
        'text-padding': 4,
      },
      paint: {
        'text-color': ['case', ['==', ['get', 'kind'], 'contested'], '#F59E0B', textInk],
        'text-halo-color': haloInk,
        'text-halo-width': 1.8,
      },
    });
    addL({
      id: 'lyr-political-gov', type: 'symbol', source: 'src-political-pins', minzoom: 1,
      filter: ['in', ['get', 'kind'], ['literal', ['sanctions', 'election_gov']]],
      layout: {
        'icon-image': m.hasImage('marker-diplomatic-sanctions') ? 'marker-diplomatic-sanctions' : 'vessel-tanker',
        'icon-size': 0.85,
        'text-field': ['step', ['zoom'], '', 6.8, ['get', 'name']],
        'text-font': FONT,
        'text-size': 10,
        'text-offset': [0, 1.1],
        'text-anchor': 'top',
        'icon-allow-overlap': false,
        'text-allow-overlap': false,
        'text-padding': 4,
      },
      paint: { 'text-color': '#F59E0B', 'text-halo-color': haloInk, 'text-halo-width': 1.6 },
    });

    // --- SOCIOLOGICAL FLOWS, PROPORTIONAL CAMP CLUSTERS & URBAN CONTEXT ---
    addL({
      id: 'lyr-cities', type: 'circle', source: 'src-cities', minzoom: 4.8,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['get', 'pop'], 50000, 1.8, 500000, 3.4, 5000000, 7.5],
        'circle-color': '#E6C7A7',
        'circle-opacity': 0.65,
      },
    });
    for(const [id,ink,arrow] of [['economic-corridors','#2DD4BF','verified'],['military-corridors','#F59E0B','ghost'],['sociological-corridors',light?'#075B83':'#38BDF8','verified']]){
      const source='src-'+id;
      addL({id:id+'-casing',type:'line',source,minzoom:1,paint:{'line-color':'#0B0F14','line-width':['interpolate',['linear'],['zoom'],1,4.2,7,7],'line-opacity':['interpolate',['linear'],['zoom'],1,0.72,7.5,0.58,9.0,0.28,12.2,0.0]}});
      addL({id,type:'line',source,minzoom:1,paint:{'line-color':ink,'line-width':['interpolate',['linear'],['zoom'],1,2.0,7,4],'line-dasharray':[5,2],'line-opacity':['interpolate',['linear'],['zoom'],1,0.92,7.5,0.78,9.0,0.45,12.2,0.08]}});
      addL({id:id+'-direction',type:'symbol',source,minzoom:1,layout:{'symbol-placement':'line','symbol-spacing':88,
        'icon-image':'rsi-arrow-'+arrow,'icon-size':.63,'icon-rotation-alignment':'map','icon-keep-upright':false,'icon-allow-overlap':true},
        paint:{'icon-opacity':['interpolate',['linear'],['zoom'],1,0.92,8.5,0.65,10.5,0.12,12.2,0.0]}});
    }
    for(const kind of ['verified','ghost']){
      const ghost=kind==='ghost', color=ghost?'#F59E0B':'#2DD4BF';
      const base={source:'src-sociological-refugees',minzoom:2,
        filter:['all',['==',['geometry-type'],'LineString'],['==',['in',['get','corroboration_status'],['literal',['verified_multi_source','external_dataset']]],!ghost]]};
      addL({...base,id:'flow-glow-'+kind,type:'line',paint:{'line-width':8,'line-blur':5,'line-color':color,'line-opacity':['interpolate',['linear'],['zoom'],2,0.30,7.5,0.22,9.0,0.10,12.2,0.0]}});
      addL({...base,id:'lyr-refugee-flows-'+kind,type:'line',paint:{
        'line-color':color,'line-width':['interpolate',['linear'],['get','volume'],30000,2.5,1200000,4.5],
        'line-opacity':['interpolate',['linear'],['zoom'],2,0.90,8.5,0.70,10.0,0.35,12.2,0.08],
        ...(ghost?{'line-dasharray':[4,3]}:{})}});
      addL({...base,id:'flow-arrow-'+kind,type:'symbol',layout:{
        'symbol-placement':'line','symbol-spacing':65,'icon-image':'rsi-arrow-'+kind,
        'icon-size':.5,'icon-rotation-alignment':'map','icon-keep-upright':false,'icon-allow-overlap':true},
        paint:{'icon-opacity':['interpolate',['linear'],['zoom'],2,0.90,8.5,0.60,10.5,0.10,12.2,0.0]}});
    }
    addL({id:'lyr-refugee-camps',type:'symbol',source:'src-sociological-refugees',minzoom:2,
      filter:['==',['geometry-type'],'Point'],layout:{'icon-image':'rsi-camp-shelter',
        'icon-size':['interpolate',['linear'],['zoom'],2,.55,7,.92],'icon-allow-overlap':true}});
    addL({
      id: 'lyr-refugee-camps-label', type: 'symbol', source: 'src-sociological-refugees', minzoom: 4.5,
      filter: ['==', ['get', 'kind'], 'camp_cluster'],
      layout: {
        'text-field': ['step', ['zoom'], ['get', 'tier'], 6.5, ['concat', ['get', 'name'], ' (', ['get', 'tier'], ')']],
        'text-font': FONT,
        'text-size': 10.5,
        'text-offset': [0, 1.15],
        'text-anchor': 'top',
        'text-allow-overlap': false,
        'text-padding': 4,
      },
      paint: { 'text-color': textInk, 'text-halo-color': haloInk, 'text-halo-width': 1.7 },
    });

    if (hypothesis && !m.getSource('verify-ring')) plotHypothesis(m);
    state.installedMap=m;
    Corridors.local(m);
    const hook=window.RSI_DECK_HOOK;
    let task;
    function update(){
      if(task)return;
      task=setTimeout(()=>{
        task=null;
        if(hook.getMap()===m)hook.render();
      },140);
    }
    const aliases={'maritime-dark-zones':'dark-zones','admin1-substate-horn':'admin1','arcs':'adsb-arcs'};
    async function load(path){
      if(state.cache[path])return;
      const fc=await fetchJson(path);
      if(!fc||m!==hook.getMap())return;
      if(path==='geo/arteries.geojson')Corridors.local(m);
      const name=path.split('/').pop().split('.')[0],key=aliases[name]||name;
      if(fc.type==='FeatureCollection'&&key!=='events'&&m.getSource('src-'+key)){
        state.counts[key]=addGeo('src-'+key,fc);
        if(key==='admin1')state.counts['admin1-soc']=state.counts[key];
        if(key==='military-control')state.counts['control-defacto']=state.counts[key];
      }
      state.revision=(state.revision||0)+1;
      hook.paint();update();
    }
    const slow=/arteries|connectors|admin1-substate|gnss|gas\.|oil\.|cities|rail|firms|vessels-hourly/;
    const lazy=paths.filter(path=>slow.test(path));
    const main=paths.filter(path=>!slow.test(path));
    main.push('maritime/portwatch-tonnage.json');
    main.forEach(load);
    async function background(){
      for(const path of lazy){
        if(hook.getMap()!==m)return;
        await load(path);
      }
    }
    if(window.requestIdleCallback)requestIdleCallback(background,{timeout:1800});
    else setTimeout(background,350);
  }

  const LAYER_BINDINGS = [
    ['political','priority-subunits',['priority-fill','priority-line','woreda-fill','woreda-line']],
    ...['military','economic','sociological'].map(d=>[d,d+'-corridors',[d+'-corridors-casing',d+'-corridors',d+'-corridors-direction']]),
    ...['military','economic'].map(d=>[d,'vessels',['ships']]),
    ...['military','economic','sociological'].map(d=>[d,'flights',['flights','trails']]),
    ['political','admin1',['lyr-admin1-line','lyr-admin1-labels']],
    ['sociological','admin1-soc',['lyr-admin1-line','lyr-admin1-labels']],
    ['economic', 'lanes', ['lyr-lanes']],
    ['economic', 'straits', ['lyr-straits-glow']],
    ['economic', 'dark-zones', ['lyr-dark-zones-fill', 'lyr-dark-zones-line', 'lyr-dark-zones-label']],
    ['economic', 'ports-9', ['lyr-ports-9']],

    ['economic', 'subsea-cables', ['lyr-subsea-cables','cable-glow']],
    ['economic', 'cable-landings', ['lyr-cable-landings']],
    ['economic', 'oil', ['lyr-oil']],
    ['economic', 'gas', ['lyr-gas']],
    ['economic', 'regional-rail', ['lyr-regional-rail']],
    ['economic', 'arteries', ['lyr-arteries']],
    ['economic', 'connectors', ['lyr-connectors']],
    ['economic', 'hinterland-links', ['lyr-hinterland-links']],
    ['economic', 'econ-nodes', ['lyr-econ-nodes', 'lyr-econ-nodes-label']],
    ['economic', 'nile', ['lyr-nile']],

    ['military', 'military-control', ['lyr-military-control-solid', 'lyr-admin1-line','lyr-admin1-labels']],
    ['military', 'events-kinetic', ['lyr-events-verified','lyr-events-ghost','live-signals','signal-claims','ucdp-backbone','ged-history','strike-claim','strike-verified']],
    ['military', 'precision-rings', ['lyr-precision-rings']],
    ['military', 'orbat-bases', ['lyr-orbat-bases','units','uncertainty']],
    ['military', 'adsb-arcs', ['lyr-adsb-arcs','airlift-confirmed','airlift-track','airlift-claim-track']],
    ['military', 'gnss-jamming', ['lyr-gnss-fill', 'lyr-gnss-line']],
    ['military', 'firms', ['lyr-firms']],

    ['political', 'control-defacto', ['lyr-control-defacto-fill']],
    ['political', 'treaty-arcs', ['lyr-treaty-arcs']],
    ['political', 'political-pins', ['flashpoints','lyr-political-capitals-dot', 'lyr-political-flags', 'lyr-political-gov']],

    ['sociological', 'human-terrain', ['lyr-human-terrain-fill', 'lyr-human-terrain-line']],
    ['sociological', 'sociological-refugees', ['lyr-refugee-flows-verified', 'lyr-refugee-flows-ghost', 'lyr-refugee-camps', 'lyr-refugee-camps-label','flow-arrow-verified','flow-glow-verified','flow-arrow-ghost','flow-glow-ghost']],
    ['sociological', 'cities', ['lyr-cities']],
  ];

  const boundIds=new Set(LAYER_BINDINGS.flatMap(row=>row[2]));

  function syncWebGLLayers(m, S, highlightedHinterlandIso = '') {
    if (!m || state.installedMap !== m) return;
    RSILive.sync(m,S,isLayerVisible,geodesicRingCoords);
    const visible=new Set();
    for(const [dim,key,ids] of LAYER_BINDINGS){
      if(!isLayerVisible(dim,key,S.dim))continue;
      for(const id of ids){
        if(state.controlMode==='sovereign'&&id.includes('control-'))continue;
        if(!state.showCaution&&['lyr-events-ghost','strike-claim','signal-claims','lyr-adsb-arcs','airlift-claim-track'].includes(id))continue;
        if(!state.showGhostArcs&&id.includes('flow')&&id.endsWith('-ghost'))continue;
        visible.add(id);
      }
    }
    if(S.dim==='military'&&!state.soloLayer){
      visible.add('woreda-fill');visible.add('woreda-line');
    }
    if(m.getLayer('wx-radar'))m.setLayoutProperty('wx-radar','visibility',state.soloLayer?'none':'visible');
    for(const id of boundIds){
      const value=visible.has(id)?'visible':'none';
      if(m.getLayer(id)&&m.getLayoutProperty(id,'visibility')!==value)m.setLayoutProperty(id,'visibility',value);
    }
    if(state.controlMode==='sovereign'){
      for(const id of ['core-control-fill','core-control-line','core-control-claim','eth-control-fill','eth-control-outline','eth-contested','lyr-control-defacto-fill','lyr-military-control-solid']){
        if(m.getLayer(id)&&m.getLayoutProperty(id,'visibility')!=='none')m.setLayoutProperty(id,'visibility','none');
      }
    }

    // Kinetic Event-Type Quick-Filter
    if (m.getLayer('lyr-events-verified')) {
      const baseVer = ['==', ['get', 'corroboration_status'], 'verified_multi_source'];
      const baseGhost = ['!=', ['get', 'corroboration_status'], 'verified_multi_source'];
      const filters = state.milFilter === 'all' ? [] : [['==',['get','sub_type'],state.milFilter]];
      const ids = window.RSIHistory?.focused()?[]:window.Terminal?.allowed();
      if(ids) filters.push(['in',['get','record_id'],['literal',ids]]);
      const kCond = filters.length ? ['all',...filters] : null;
      m.setFilter('lyr-events-verified', kCond ? ['all', baseVer, kCond] : baseVer);
      if (m.getLayer('lyr-events-ghost')) m.setFilter('lyr-events-ghost', kCond ? ['all', baseGhost, kCond] : baseGhost);
      if (m.getLayer('lyr-precision-rings')) {
        const pConds = [];
        if (!state.showCaution) pConds.push(baseVer);
        if (kCond) pConds.push(kCond);
        m.setFilter('lyr-precision-rings', pConds.length ? ['all', ...pConds] : null);
      }
    }

    // Hinterland filter highlight
    if (m.getLayer('lyr-hinterland-links')) {
      m.setPaintProperty('lyr-hinterland-links', 'line-width',
        highlightedHinterlandIso ? ['case', ['==', ['get', 'capital_iso'], highlightedHinterlandIso], 3.8, 1.3] : 2.0);
      m.setPaintProperty('lyr-hinterland-links', 'line-color',
        highlightedHinterlandIso ? ['case', ['==', ['get', 'capital_iso'], highlightedHinterlandIso], '#FFD487', '#A78BFA'] : '#A78BFA');
    }

    // Combinable Geopolitical Blocs highlight across Political, Military & Economic
    if (m.getLayer('lyr-bloc-highlight')) {
      if (!state.soloLayer && state.activeBlocs.size && state.manifest) {
        const members = new Set();
        let col = '#38BDF8';
        for (const bid of state.activeBlocs) {
          const b = state.manifest.blocs.find(x => x.id === bid);
          if (b) { col = b.color; b.members.forEach(iso => members.add(iso)); }
        }
        m.setFilter('lyr-bloc-highlight', ['in', ['get', 'iso'], ['literal', [...members]]]);
        m.setPaintProperty('lyr-bloc-highlight', 'line-color', col);
        m.setPaintProperty('lyr-bloc-highlight', 'line-opacity', S.dim === 'political' ? 0.95 : 0.45);
        m.setLayoutProperty('lyr-bloc-highlight', 'visibility', 'visible');
      } else {
        m.setLayoutProperty('lyr-bloc-highlight', 'visibility', 'none');
      }
    }

    // Sociological Choropleth Metric Switcher
    if (m.getLayer('lyr-human-terrain-fill')) {
      const field = state.socMetric === 'poverty' ? 'wb_poverty_pct'
        : state.socMetric === 'hdi' ? 'undp_hdi'
        : state.socMetric === 'ipc' ? 'ipc_phase3_pct' : 'idps';
      const numVal = ['to-number', ['get', field], 0];
      const expr = state.socMetric === 'poverty'
        ? ['interpolate', ['linear'], numVal, 0, '#1E6078', 15, '#0F766E', 35, '#D97706', 60, '#DC2626']
        : state.socMetric === 'hdi'
        ? ['interpolate', ['linear'], numVal, 0.35, '#DC2626', 0.50, '#F59E0B', 0.70, '#14B8A6', 0.90, '#38BDF8']
        : state.socMetric === 'ipc'
        ? ['interpolate', ['linear'], numVal, 0, '#1E6078', 15, '#0D9488', 35, '#F59E0B', 55, '#DC2626']
        : ['interpolate', ['linear'], numVal, 0, '#1E3A5F', 250000, '#0F766E', 1500000, '#14B8A6', 4000000, '#F59E0B', 8500000, '#DC2626'];
      const isLightNow = document.documentElement.dataset.theme === 'light';
      m.setPaintProperty('lyr-human-terrain-fill', 'fill-color', ['case', ['==', ['typeof', ['get', field]], 'number'], expr, '#334155']);
      m.setPaintProperty('lyr-human-terrain-fill', 'fill-opacity', ['interpolate', ['linear'], ['zoom'], 1, isLightNow ? 0.66 : 0.76, 5.5, isLightNow ? 0.50 : 0.60, 7.5, 0.22, 9.2, 0.06]);
      const socVis = S.dim === 'sociological' && m.getLayoutProperty('lyr-human-terrain-fill', 'visibility') !== 'none';
      if (m.getLayer('lyr-rsi-afro-flag-atlas')) {
        m.setPaintProperty('lyr-rsi-afro-flag-atlas', 'raster-opacity', socVis
          ? ['interpolate', ['linear'], ['zoom'], 1, 0.14, 4.5, 0.12, 6.2, 0.04, 7.8, 0.0]
          : ['interpolate', ['linear'], ['zoom'], 1, 0.36, 4.5, 0.32, 6.2, 0.14, 7.8, 0.0]);
        if (socVis) {
          const anchor = m.getLayer('lyr-rsi-admin1-afro') ? 'lyr-rsi-admin1-afro' : (m.getLayer('lyr-rsi-ext-labels') ? 'lyr-rsi-ext-labels' : undefined);
          try { if (anchor) { m.moveLayer('lyr-human-terrain-fill', anchor); if (m.getLayer('lyr-human-terrain-line')) m.moveLayer('lyr-human-terrain-line', anchor); } } catch (_) {}
        }
      }
    }
  }

  // District references use existing OCHA geometry. Keep reported influence separate from control.
  const coreCountries=['SDN','SSD','SOM','YEM'];
  const coreMaps=new WeakMap();
  async function installCore(m){
    m.addSource('core-admin2',{type:'geojson',data:{type:'FeatureCollection',features:[]},
      tolerance:0,attribution:'OCHA COD-AB · CC BY-IGO · RSI dated assessments'});
    const layer={source:'core-admin2',layout:{visibility:'none'}};
    const adm2Min=(window.matchMedia?.('(max-width: 960px), (pointer: coarse)')?.matches||window.innerWidth<=960)?5.8:5.2;
    m.addLayer({...layer,id:'core-control-fill',type:'fill',paint:{
      'fill-color':['coalesce',['get','color'],['get','baselineColor'],'#38BDF8'],
      'fill-opacity':['interpolate',['linear'],['zoom'],
        1,['case',['==',['get','corroboration_status'],'attributed_osint'],.14,.22],
        6.2,['case',['==',['get','corroboration_status'],'attributed_osint'],.12,.20],
        7.5,['case',['==',['get','corroboration_status'],'attributed_osint'],.08,.14],
        9.5,['case',['==',['get','corroboration_status'],'attributed_osint'],.04,.06]],
      'fill-antialias':false}},'relief');
    m.addLayer({...layer,id:'core-control-line',type:'line',minzoom:adm2Min,paint:{
      'line-color':['coalesce',['get','color'],'#94A3B8'],
      'line-opacity':['case',['==',['get','corroboration_status'],'verified_multi_source'],.9,.32],
      'line-width':['interpolate',['linear'],['zoom'],5.2,.55,8,1.35]}},'relief');
    m.addLayer({...layer,id:'core-control-claim',type:'line',minzoom:adm2Min,
      filter:['==',['get','corroboration_status'],'attributed_osint'],
      paint:{'line-color':'#F59E0B','line-dasharray':[4,3],'line-opacity':.45,'line-width':1.6}},'relief');
    try{
      const r=await fetch('/data/v1/geo/core-control-admin2.geojson',{credentials:'omit'});
      if(!r.ok)throw Error();
      const geo=await r.json();
      const expected={SDN:188,SSD:78,SOM:91,YEM:335};
      if(new Set(geo.features.map(f=>f.properties.pcode)).size!==692||
        coreCountries.some(iso=>geo.features.filter(f=>f.properties.country_iso===iso).length!==expected[iso])||
        geo.features.length!==692)throw Error();
      if(m!==RSI_DECK_HOOK.getMap())return;
      coreMaps.set(m,{geo});
      state.revision=(state.revision||0)+1;
      RSI_DECK_HOOK.paint();
    }catch{
      if(m===RSI_DECK_HOOK.getMap())RSI_DECK_HOOK.msg('Admin-2 assessments unavailable');
    }
  }

  function syncCore(m,show,until){
    const effectiveShow=Boolean(show)&&state.controlMode!=='sovereign';
    const data=coreMaps.get(m);
    if(!data){
      if(!effectiveShow){
        for(const id of ['core-control-fill','core-control-line','core-control-claim'])
          if(m.getLayer(id))m.setLayoutProperty(id,'visibility','none');
      }
      return;
    }
    const key=until+'|'+state.showCaution;
    if(effectiveShow&&data.key!==key){
      const baseline=new Map(coreCountries.map(iso=>[iso,Factions.incumbent(iso)?.color]));
      const features=data.geo.features.map(f=>{
        const p=f.properties;
        if(p.as_of_utc&&p.as_of_utc.slice(0,10)<=until&&
          (p.corroboration_status==='verified_multi_source'||
          (state.showCaution&&p.corroboration_status==='attributed_osint')))return f;
        const {pcode,name,parent,country_iso,area_km2,administration_note}=p;
        return {...f,properties:{pcode,name,parent,country_iso,area_km2,administration_note,
          baselineColor:baseline.get(country_iso)}};
      });
      m.getSource('core-admin2').setData({type:'FeatureCollection',features});
      data.key=key;
    }
    for(const id of ['core-control-fill','core-control-line']){
      if(m.getLayer(id))m.setLayoutProperty(id,'visibility',effectiveShow?'visible':'none');
    }
    if(m.getLayer('core-control-claim')){
      m.setLayoutProperty('core-control-claim','visibility',(effectiveShow&&state.showCaution)?'visible':'none');
    }
  }

  function coreCard(p){
    const esc=RSI_DECK_HOOK.esc;
    const header='<strong>'+esc(p.name)+'</strong> · '+esc(p.parent)+' · '+esc(p.country_iso)+
      '<br>'+Number(p.area_km2).toLocaleString('en-US')+' km² · '+esc(p.pcode);
    const note=p.administration_note?'<br><small>'+esc(p.administration_note)+'</small>':'';
    const boundary='<br><small>OCHA COD-AB · District area, not the extent of control.</small>';
    if(!p.actor_code)return header+'<br>No assessment in this view · Incumbent reference only'+note+boundary;
    const verified=p.corroboration_status==='verified_multi_source';
    const badge=verified?'Multi-source · Named locality':'Attributed OSINT — Treat With Caution';
    const urls=typeof p.source_urls==='string'?JSON.parse(p.source_urls):p.source_urls;
    const links=urls.filter(url=>url.startsWith('https://')).map((url,i)=>
      '<a target="_blank" rel="noopener" href="'+esc(url)+'">Source '+(i+1)+' ↗</a>').join(' · ');
    return header+'<br><strong style="color:'+(verified?'#2DD4BF':'#F59E0B')+'">'+badge+'</strong>'+
      '<br>'+esc(p.actor_label)+' · '+esc(p.as_of_utc.slice(0,10))+'<br>'+esc(p.assessment_note)+note+
      '<br><small>'+esc(p.source_type)+' · '+esc(p.assessment_scope)+' · '+esc(p.source)+'</small><br>'+links+boundary;
  }

  const districts=new WeakMap();
  const districtGrade=p=>p&&((p.grade==='A'&&p.corroboration_status==='verified_multi_source')||
    (p.grade==='B'&&p.corroboration_status==='verified_single_source'))&&
    ['controlled','contested'].includes(p.status)&&p.actor_code&&p.color;
  async function installDistricts(m){
    installCore(m);
    const hidden={visibility:'none'};
    const adm3Min=(window.matchMedia?.('(max-width: 960px), (pointer: coarse)')?.matches||window.innerWidth<=960)?6.8:6.2;
    m.addLayer({id:'eth-control-fill',type:'fill',source:'woredas',layout:hidden,
      paint:{'fill-color':['coalesce',['get','color'],Factions.incumbent('ETH')?.color||'#FF805D'],
        'fill-opacity':['interpolate',['linear'],['zoom'],
          1,['case',['==',['get','inferred'],true],.14,.22],
          6.2,['case',['==',['get','inferred'],true],.12,.20],
          7.5,['case',['==',['get','inferred'],true],.08,.14],
          9.5,['case',['==',['get','inferred'],true],.04,.06]],
        'fill-antialias':false}},'relief');
    m.addLayer({id:'eth-control-outline',type:'line',source:'woredas',layout:hidden,
      minzoom:adm3Min,paint:{'line-color':['coalesce',['get','color'],'#94A3B8'],
      'line-opacity':['case',['has','grade'],.84,.25],
      'line-width':['interpolate',['linear'],['zoom'],6.2,.5,8.5,1.15]}},'relief');
    m.addLayer({id:'eth-contested',type:'line',source:'woredas',layout:hidden,minzoom:adm3Min,
      filter:['==',['get','status'],'contested'],
      paint:{'line-color':'#FFD487','line-width':2,'line-dasharray':[2,2]}},'relief');
    async function read(path){
      const r=await fetch('/data/v1/'+path,{credentials:'omit'});
      if(!r.ok)throw Error('District data unavailable');
      return r.json();
    }
    try{
      const [geo,history]=await Promise.all([read('geo/eth-control-admin3.geojson'),
        read('frontlines-et/control.json').catch(()=>null)]);
      if(geo.features.length!==1148||geo.features.some(f=>f.properties.country_iso!=='ETH'))
        throw Error('Incomplete district edition');
      if(m!==RSI_DECK_HOOK.getMap())return;
      districts.set(m,{geo,history});
      state.revision=(state.revision||0)+1;
      RSI_DECK_HOOK.paint();
    }catch{
      if(m===RSI_DECK_HOOK.getMap())m.getSource('woredas')?.setData('/data/v1/geo/eth-woredas-admin3.geojson');
    }
  }

  function syncDistricts(m,show,until){
    const effectiveShow=Boolean(show)&&state.controlMode!=='sovereign';
    syncCore(m,effectiveShow,until);
    const data=districts.get(m);
    // Avoid blending the national tint into district actors. Leave the national
    // fallback in place for any country whose boundary source failed to load.
    const covered=coreMaps.has(m)?coreCountries.slice():[];
    if(data)covered.push('ETH');
    m.setFilter('incumbent-base',effectiveShow&&covered.length?
      ['!',['in',['get','country_iso'],['literal',covered]]]:null);
    if(!data){
      if(!effectiveShow){
        for(const id of ['eth-control-fill','eth-control-outline','eth-contested'])
          if(m.getLayer(id))m.setLayoutProperty(id,'visibility','none');
      }
      return;
    }
    const {geo,history}=data;
    const day=until<geo.as_of?until:geo.as_of;
    if(effectiveShow&&data.day!==day){
      const features=geo.features.map(({geometry,properties:p})=>{
        const props={ADM3_PCODE:p.adm3_pcode,ADM3_SRCID:p.adm3_srcid,ADM3_NAME:p.adm3_name,
          ADM2_NAME:p.adm2_name,ADM1_NAME:p.adm1_name,country_iso:'ETH',area_km2:p.area_km2,edition:day};
        const assessment=day===geo.as_of?p:history?.[p.adm3_pcode]?.find(r=>
          r.start<=day&&(!r.end||day<r.end));
        if(districtGrade(assessment))Object.assign(props,assessment);
        return {type:'Feature',geometry,properties:props};
      });
      m.getSource('woredas').setData({type:'FeatureCollection',features});
      data.day=day;
    }
    for(const id of ['eth-control-fill','eth-control-outline','eth-contested'])
      if(m.getLayer(id))m.setLayoutProperty(id,'visibility',effectiveShow?'visible':'none');
  }

  function districtCard(p){
    const esc=RSI_DECK_HOOK.esc;
    const header='<strong>'+esc(p.ADM3_NAME)+'</strong> · '+esc(p.ADM2_NAME)+' · '+esc(p.ADM1_NAME)+
      '<br>'+Number(p.area_km2).toLocaleString('en-US')+' km²';
    const assessment=districtGrade(p)?esc(p.actor_label)+' · Grade '+esc(p.grade)+
      (p.inferred?' · Inferred':'')+' · '+esc(p.as_of_utc.slice(0,10)):
      'No Grade A/B assessment · '+esc(p.edition)+' · Background is a reference only';
    return header+'<br>'+assessment+'<br><a href="https://frontlines.et/data/control.json" target="_blank" rel="noopener">Frontlines.et ↗</a> · OCHA COD-AB';
  }

  const INTERACTIVE_LAYERS = [
    'lyr-events-verified', 'lyr-events-ghost', 'lyr-ports-9','lyr-lanes',
    'military-corridors','economic-corridors','sociological-corridors','lyr-econ-nodes', 'lyr-cable-landings', 'lyr-orbat-bases', 'lyr-firms',
    'flashpoints','lyr-political-flags', 'lyr-political-capitals-dot', 'lyr-political-gov',
    'lyr-refugee-camps', 'lyr-dark-zones-fill', 'lyr-gnss-fill',
    'lyr-hinterland-links', 'lyr-subsea-cables', 'lyr-oil', 'lyr-gas',
    'lyr-regional-rail', 'lyr-arteries', 'lyr-treaty-arcs', 'lyr-adsb-arcs',
    'lyr-refugee-flows-verified', 'lyr-refugee-flows-ghost',
    'lyr-human-terrain-fill',
  ];

  function pickFeature(m, pt) {
    const avail = INTERACTIVE_LAYERS.filter(id => m.getLayer(id) && m.getLayoutProperty(id, 'visibility') !== 'none');
    if (!avail.length) return window.Matrix?.pick(m,pt)||null;
    const pad = 5;
    const feats = m.queryRenderedFeatures([[pt.x - pad, pt.y - pad], [pt.x + pad, pt.y + pad]], { layers: avail });
    // Test polygons at the cursor itself, never across a padded border.
    if (!feats.length) return window.Matrix?.pick(m,pt)||null;
    const f = feats.find(f=>f.layer.id==='lyr-refugee-camps')||feats.find(f=>f.layer.id.endsWith('-corridors'))||feats[0];
    const p = f.properties || {};
    let badge = '';
    if(f.layer.id==='lyr-firms'){
      const esc=window.RSI_DECK_HOOK.esc;
      badge='<strong>'+esc(p.name)+'</strong> · '+esc(p.observed||p.date)+'<br>'+esc(p.detail);
    } else if(f.layer.id==='lyr-refugee-camps'){
      const esc=window.RSI_DECK_HOOK.esc;
      badge='<strong>'+esc(p.name)+'</strong> · '+esc(p.country_iso)+'<br>UNHCR 2025 stock · '+(p.population>0?Number(p.population).toLocaleString('en-US'):'unavailable')+'<br>SHELTER-72H · Approximate reception area<br>'+esc(p.detail||'');
    } else if (f.layer.id.startsWith('lyr-dark-zones')) {
      badge = `<div style="color:#F59E0B;font-weight:700">AIS Signal-Loss Trigger</div><div>${p.name}</div><small>AIS Transponder Deactivation / Signal-Loss Zone — Corroboration Trigger Only (Not Standalone Proof of Illicit Activity).</small>`;
    } else if (f.layer.id.startsWith('lyr-events')) {
      const ver = p.corroboration_status === 'verified_multi_source';
      badge = `<div style="color:${ver ? '#2DD4BF' : '#F59E0B'};font-weight:700">${ver ? 'VERIFIED MULTI-SOURCE' : 'UNCORROBORATED CLAIM (GHOST)'}</div><div>${p.summary}</div><small>${p.record_id} · ${p.event_date_utc} UTC · ±${p.uncertainty_radius_km} km</small>`;
    } else if (p.kind === 'capital') {
      badge = `<div style="color:#F38F77;font-weight:700">${p.name} (${p.country_iso}) · Capital Live Wire</div><small>Click for Claim vs. Verified Facts separation</small>`;
    } else if (p.kind === 'contested') {
      badge = `<div style="color:#F59E0B;font-weight:700">${p.name}</div><small>Click for forensic legal-status card</small>`;
    } else {
      badge = `<div><strong>${p.name || p.region_name || p.country_iso || 'Feature'}</strong></div>${p.detail ? `<small>${String(p.detail).slice(0, 120)}</small>` : ''}`;
    }
    return { feature: f, tooltipHtml: badge };
  }

  function handleMapClick(m, e, S, cb) {
    const hit = pickFeature(m, e.point);
    // Shift+Click Country Comparison on Political (or any polygon with country_iso)
    if (e.originalEvent?.shiftKey) {
      const iso = hit?.feature?.properties?.country_iso ||
                  m.queryRenderedFeatures(e.point, { layers: m.getLayer('lyr-admin1-line') ? ['lyr-human-terrain-fill', 'lyr-military-control-solid'] : [] })[0]?.properties?.country_iso;
      if (iso && COUNTRY_PROFILES[iso]) {
        if (state.compareNextSlot === 'A') { state.compareA = iso; state.compareNextSlot = 'B'; }
        else { state.compareB = iso; state.compareNextSlot = 'A'; }
        cb.msg(`Compared ${COUNTRY_PROFILES[state.compareA].name} vs. ${COUNTRY_PROFILES[state.compareB].name}`);
        cb.render();
        return true;
      }
    }
    if (!hit) return false;
    const f = hit.feature, p = f.properties || {}, lid = f.layer.id;

    if(p.kind==='sanctions'){
      const esc=RSI_DECK_HOOK.esc;
      cb.setCard('<h3>'+esc(p.name)+'</h3><p>'+esc(p.detail)+'</p><a target="_blank" rel="noopener" href="https://www.opensanctions.org/search/?q='+encodeURIComponent(p.country_iso)+'">Check OpenSanctions ↗</a><p>Registry lookup only. A name match does not confirm a designation.</p>');
      return true;
    }
    if(lid.endsWith('-corridors')||['lyr-lanes','lyr-oil','lyr-gas','lyr-regional-rail','lyr-subsea-cables','lyr-arteries','lyr-hinterland-links','lyr-connectors'].includes(lid)){
      const esc=RSI_DECK_HOOK.esc;
      if(p.capital_iso)cb.setHinterland(p.capital_iso);
      cb.setCard('<div class="spec-card"><small>'+esc(lid.replace('lyr-',''))+'</small><h2>'+esc(p.name||p.label||'Regional corridor')+'</h2><p>'+esc(p.detail||p.scope||'Schematic route. No current movement inferred.')+'</p><small>'+esc(p.source||'RSI corridor atlas')+'</small></div>','corridors');
      return true;
    }
    if (lid==='lyr-ports-9' && S.dim==='economic' && window.RSI59) {
      const {esc}=window.RSI_DECK_HOOK;
      cb.setCard('<div class="eyebrow">9-Port Benchmark · '+esc(p.country_iso)+'</div><h3>'+esc(p.name)+'</h3><p>'+esc(p.detail)+'</p>'+RSI59.badge(p.name));
      return true;
    }
    if(lid.endsWith('-corridors')){
      const {esc}=window.RSI_DECK_HOOK;
      cb.setCard(`<div class="eyebrow">${lid==='military-corridors'?'Terrain &amp; Constraint Inspector':'Displacement corridor'}</div><h3>${esc(p.name)}</h3><p>${esc(p.detail)}</p><p>Regional schematic only · No current movement, site or passage inferred.</p><small>${esc(p.source)}</small>`);
      return true;
    }
    if(lid==='lyr-refugee-camps'||lid==='lyr-firms'){
      RSI_POPUP.show(m,e.lngLat,hit.tooltipHtml,{closeButton:true,closeOnClick:true});
      return true;
    }
    if(lid==='lyr-econ-nodes'||lid==='lyr-lanes'){
      const {esc}=window.RSI_DECK_HOOK;
      cb.setCard(`<div class="eyebrow">${esc((p.kind||'Shipping lane').replace(/_/g,' '))} · ${esc(p.country_iso||'Regional')}</div><h3>${esc(p.name)}</h3><p>${esc(p.detail)}</p>`);
      return true;
    }
    if (lid.startsWith('lyr-dark-zones')) {
      cb.setCard(`<div class="eyebrow">Berkeley Protocol Maritime Advisory · ${p.country_iso}</div><h3>${p.name}</h3><p style="color:var(--a);font-weight:600">AIS Transponder Deactivation / Signal-Loss Zone — Corroboration Trigger Only (Not Standalone Proof of Illicit Activity).</p><p>${p.detail || ''}</p>`);
      return true;
    }
    if (lid.startsWith('lyr-events')) {
      cb.setCard(`<div class="eyebrow">${p.record_id} · ${p.event_date_utc} UTC · ${p.country_iso}</div><h3>${p.summary}</h3><p><strong>Status:</strong> <code>${p.corroboration_status}</code> · <strong>Source Type:</strong> <code>${p.source_type}</code> · <strong>Precision:</strong> ±${p.uncertainty_radius_km} km</p><p><strong>Reported Claim:</strong> ${p.claim_text}</p><p><strong>Verified Facts:</strong> ${p.verified_facts}</p>`);
      return true;
    }
    if (p.kind === 'capital') {
      if (S.dim === 'economic') cb.setHinterland(p.country_iso);
      cb.setCard(`<div class="eyebrow">Capital Live Wire · ${p.country_iso}</div><h3>${p.name}</h3><p><strong>Attributed Claim:</strong> ${p.claim_text}</p><p><strong>Verified Record:</strong> ${p.verified_facts}</p>`);
      return true;
    }
    if (p.kind === 'contested') {
      cb.setCard(`<div class="eyebrow">Forensic Legal &amp; Boundary Status · ${p.country_iso}</div><h3>${p.name}</h3><p>${p.legal_status || p.detail}</p>`);
      return true;
    }
    if (['lyr-oil', 'lyr-gas', 'lyr-regional-rail', 'lyr-subsea-cables', 'lyr-arteries', 'lyr-hinterland-links'].includes(lid)) {
      const mode = lid.replace('lyr-', '').toUpperCase();
      if (p.capital_iso) cb.setHinterland(p.capital_iso);
      cb.setCard(`<div class="eyebrow">Multi-Modal Corridor Spec Card · ${mode}</div><h3>${p.name || 'Regional Infrastructure Trunk'}</h3><p>${p.detail || 'Mapped regional trade, energy, or telecommunications artery. Physical presence does not establish real-time throughput without operator telemetry.'}</p>`);
      return true;
    }
    if (lid === 'lyr-human-terrain-fill') {
      state.selectedCountryIso = p.country_iso || 'SDN';
      cb.render();
      return true;
    }
    cb.setCard(`<div class="eyebrow">${p.country_iso || p.category || 'Geospatial Record'}</div><h3>${p.name || p.region_name || 'Mapped Feature'}</h3><p>${p.detail || ''}</p>`);
    return true;
  }

  // Offline / file:// SVG fallback renderer
  function renderSvgFallback({ S, xy, W, H, ports, esc }) {
    let svg = '';
    if (S.dim === 'economic') {
      for (const p of ports) {
        const [x, y] = xy([p.lon, p.lat]);
        if (x >= 0 && x <= W && y >= 0 && y <= H) {
          svg += `<g data-go="p:${esc(p.id)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="6" fill="#0B0F14" stroke="#38BDF8" stroke-width="1.6"/><text x="9" y="4">${esc(p.name.replace('Port of ', '').split(' /')[0])}</text></g>`;
        }
      }
    }
    if (S.dim === 'military') {
      for (const e of getAllEvents()) {
        if (!Number.isFinite(e.lon)) continue;
        const ver = e.corroboration_status === 'verified_multi_source';
        if (!ver && !state.showCaution) continue;
        const [x, y] = xy([e.lon, e.lat]);
        if (x < 0 || x > W || y < 0 || y > H) continue;
        svg += ver
          ? `<g data-go="e:${esc(e.record_id)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><polygon points="0,-7 6,5 -6,5" fill="#EF4444" stroke="#FBF9F6" stroke-width="1.2"/></g>`
          : `<g data-go="e:${esc(e.record_id)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" opacity="0.45"><circle r="9" fill="none" stroke="#F59E0B" stroke-dasharray="3 2"/><polygon points="0,-6 5,4 -5,4" fill="none" stroke="#F59E0B" stroke-width="1.4"/></g>`;
      }
    }
    return svg;
  }

  // Export Weekly Maritime Chart Card (1200x675 X or 1080x1350 TikTok)
  function exportMaritimeCard(W, H) {
    const ton = state.cache['maritime/portwatch-tonnage.json'];
    const suezArr = ton?.suez || [];
    const capeArr = ton?.cape_of_good_hope || [];
    const l7s = suezArr.slice(-7), l7c = capeArr.slice(-7);
    const sShips = l7s.length ? l7s.reduce((a, r) => a + r.n_total, 0) / l7s.length : 45.5;
    const sTons = l7s.length ? l7s.reduce((a, r) => a + r.capacity, 0) / l7s.length : 2800000;
    const cShips = l7c.length ? l7c.reduce((a, r) => a + r.n_total, 0) / l7c.length : 71.4;
    const cTons = l7c.length ? l7c.reduce((a, r) => a + r.capacity, 0) / l7c.length : 6230000;
    const sDelta = ((sShips / 74 - 1) * 100).toFixed(1);
    const cDelta = ((cShips / 48 - 1) * 100).toFixed(1);
    const maxD = ton?.latest_complete_utc || '2026-12-06';
    const vert = H > W;

    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0B0F14'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#AE3929'; ctx.fillRect(0, 0, W, 10);
    const pad = 48;
    ctx.fillStyle = '#2DD4BF'; ctx.font = 'bold 18px monospace';
    ctx.fillText('RED SEA INTELLIGENCE  ·  WEEKLY MARITIME TELEMETRY', pad, 56);
    ctx.fillStyle = '#F1F5F9'; ctx.font = `bold ${vert ? 36 : 32}px Georgia, serif`;
    ctx.fillText('Suez Canal vs. 2023 Baseline & Cape Diversion', pad, 102);
    ctx.fillStyle = '#94A3B8'; ctx.font = '15px monospace';
    ctx.fillText(`Latest complete UTC day: ${maxD}  |  Source: IMF PortWatch  |  ISO: SOM`, pad, 134);

    const drawPanel = (x, y, w, h, lbl, main, sub, col) => {
      ctx.fillStyle = '#121821'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#94A3B8'; ctx.font = 'bold 14px monospace'; ctx.fillText(lbl, x + 20, y + 32);
      ctx.fillStyle = '#F1F5F9'; ctx.font = 'bold 32px sans-serif'; ctx.fillText(main, x + 20, y + 78);
      ctx.fillStyle = col; ctx.font = 'bold 15px monospace'; ctx.fillText(sub, x + 20, y + 112);
    };

    if (vert) {
      drawPanel(pad, 175, W - 2 * pad, 145, 'SUEZ CANAL (7D AVG VS ~74/D 2023 BASELINE)', `${sShips.toFixed(1)} ships/d · ${(sTons / 1e6).toFixed(2)}M MT/d`, `${sDelta}% vs 2023 baseline (74 ships/day)`, '#EF4444');
      drawPanel(pad, 345, W - 2 * pad, 145, 'CAPE OF GOOD HOPE DIVERSION MIRROR', `${cShips.toFixed(1)} ships/d · ${(cTons / 1e6).toFixed(2)}M MT/d`, `+${cDelta}% vs 2023 baseline (48 ships/day)`, '#2DD4BF');
      drawPanel(pad, 515, W - 2 * pad, 145, 'AIS SIGNAL-LOSS WATCH (CORROBORATION TRIGGER ONLY)', 'Al Hudaydah (YEM) & Assab Flank (ERI)', 'Not standalone proof of illicit activity · Berkeley Protocol', '#F59E0B');
    } else {
      const bw = (W - 3 * pad) / 2;
      drawPanel(pad, 170, bw, 140, 'SUEZ CANAL (7D AVG)', `${sShips.toFixed(1)} ships/d · ${(sTons / 1e6).toFixed(2)}M MT`, `${sDelta}% vs 2023 baseline (74/d)`, '#EF4444');
      drawPanel(pad * 2 + bw, 170, bw, 140, 'CAPE OF GOOD HOPE MIRROR', `${cShips.toFixed(1)} ships/d · ${(cTons / 1e6).toFixed(2)}M MT`, `+${cDelta}% vs 2023 baseline (48/d)`, '#2DD4BF');
      drawPanel(pad, 335, W - 2 * pad, 120, 'AIS DARK-SHIP CORRIDORS (CORROBORATION TRIGGER ONLY)', 'Al Hudaydah Offshore (YEM) & Assab Flank (ERI)', 'Signal-loss zones require multi-source optical/radar corroboration', '#F59E0B');
    }

    // Mini sparkline of 30d Suez vs 2023 dashed baseline
    const cy = vert ? 700 : 480, ch = vert ? 480 : 110, cw = W - 2 * pad;
    ctx.fillStyle = '#121821'; ctx.fillRect(pad, cy, cw, ch);
    ctx.strokeStyle = '#233041'; ctx.strokeRect(pad, cy, cw, ch);
    const baseY = cy + ch - (74 / 100) * (ch - 24) - 12;
    ctx.strokeStyle = '#94A3B8'; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(pad + 12, baseY); ctx.lineTo(pad + cw - 12, baseY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#94A3B8'; ctx.font = '12px monospace'; ctx.fillText('2023 Baseline (74/d)', pad + 18, baseY - 6);
    if (suezArr.length > 1) {
      ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 2.5; ctx.beginPath();
      suezArr.forEach((r, idx) => {
        const px = pad + 14 + ((cw - 28) * idx) / (suezArr.length - 1);
        const py = cy + ch - (Math.min(95, r.n_total) / 100) * (ch - 24) - 12;
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    ctx.fillStyle = '#16202C'; ctx.fillRect(0, H - 64, W, 64);
    ctx.fillStyle = '#F1F5F9'; ctx.font = 'bold 17px monospace';
    ctx.fillText('@redseaintel  ·  redseaintelligence.org  ·  Washington, D.C.', pad, H - 26);

    const a = document.createElement('a');
    a.download = `RSI-Maritime-Card-${vert ? 'TikTok-1080x1350' : 'X-1200x675'}-${maxD}.png`;
    a.href = cv.toDataURL('image/png');
    a.click();
    window.RSI_DECK_HOOK?.msg?.(`Exported ${W}×${H} Maritime Telemetry PNG`);
  }

  function renderBaselineChartSvg(suezArr, capeArr, unit) {
    if (suezArr.length < 2) return '';
    const isTons = unit === 'tons';
    const maxV = isTons ? 9.0 : 95;
    const valS = r => isTons ? r.capacity / 1e6 : r.n_total;
    const valC = r => isTons ? r.capacity / 1e6 : r.n_total;
    const baseS = isTons ? 5.18 : 74;
    const yOf = v => (86 - (Math.min(maxV, v) / maxV) * 74).toFixed(1);
    const ptsS = suezArr.map((r, i) => `${(6 + (288 * i) / (suezArr.length - 1)).toFixed(1)},${yOf(valS(r))}`).join(' ');
    const ptsC = capeArr.map((r, i) => `${(6 + (288 * i) / Math.max(1, capeArr.length - 1)).toFixed(1)},${yOf(valC(r))}`).join(' ');
    const by = yOf(baseS);
    return `<svg viewBox="0 0 300 98" role="img" aria-label="30-day Suez vs 2023 baseline and Cape diversion">
      <line x1="6" y1="${by}" x2="294" y2="${by}" stroke="var(--m)" stroke-width="1" stroke-dasharray="4 3"/>
      <text x="8" y="${Math.max(10, Number(by) - 3)}" font-size="8.5" fill="var(--m)">2023 Suez Baseline (${isTons ? '5.18M MT/d' : '74 ships/d'})</text>
      <polyline fill="none" stroke="var(--t)" stroke-width="1.8" points="${ptsC}"/>
      <polyline fill="none" stroke="var(--ox)" stroke-width="2.1" points="${ptsS}"/>
    </svg>
    <div class="row mono"><span><i style="display:inline-block;width:8px;height:8px;background:var(--ox);border-radius:50%;margin-right:4px"></i>Suez</span><span><i style="display:inline-block;width:8px;height:8px;background:var(--t);border-radius:50%;margin-right:4px"></i>Cape Mirror</span><span>${suezArr[suezArr.length - 1].date} UTC</span></div>`;
  }

  function controlSwitch(){
    return `<div class="seg-toggle" role="group" aria-label="Control boundaries">
      <button data-ctrl="sovereign" aria-pressed="${state.controlMode==='sovereign'}">De Jure (Sovereign)</button>
      <button data-ctrl="defacto" aria-pressed="${state.controlMode==='defacto'}">De Facto (Operational Pockets)</button>
      <button data-ctrl="split" aria-pressed="${state.controlMode==='split'}" title="Sovereign flags and operational districts">Split</button>
      </div>
      ${window.Matrix?.controls()||''}
      <button id="toggleCaution" aria-pressed="${state.showCaution}">Show Unverified / Attributed OSINT (Ghost)</button>
      <p class="small">${state.controlMode==='sovereign'?(state.showCaution?'Low-signal claims are non-actionable. They cannot alter sovereign recognition.':'International borders and Admin-1 outlines.'):'Admin-2 · Enable Ghost to see attributed estimates. District boundaries do not trace front lines.<br>Ethiopia · Frontlines.et grades A (multiple sources) and B (one independent source). Lighter fills indicate inference. Dashed gold marks contested districts.'}</p>
      ${state.showCaution?'<p class="small">Attributed OSINT — Treat With Caution · Excluded from verified totals</p>':''}`;
  }

  function renderDimensionOverview({ S, ports, root, esc, row, highlightedHinterlandIso, maxObsDate }) {
    ports=ports.filter(p=>Scope.has(p.country_iso));
    // --- A. ECONOMIC & TRADE DIMENSION ---
    if (S.dim === 'economic') {
      const ton = state.cache['maritime/portwatch-tonnage.json'];
      const suezArr = ton?.suez || [];
      const capeArr = ton?.cape_of_good_hope || [];
      const l7s = suezArr.slice(-7), l7c = capeArr.slice(-7);
      const sShips = l7s.length ? l7s.reduce((a, r) => a + r.n_total, 0) / l7s.length : 45.5;
      const sTons = l7s.length ? l7s.reduce((a, r) => a + r.capacity, 0) / l7s.length : 2800000;
      const sCont = l7s.length ? Math.round(100 * l7s.reduce((a, r) => a + r.capacity_container, 0) / Math.max(1, l7s.reduce((a, r) => a + r.capacity, 0))) : 30;
      const sTank = l7s.length ? Math.round(100 * l7s.reduce((a, r) => a + r.capacity_tanker, 0) / Math.max(1, l7s.reduce((a, r) => a + r.capacity, 0))) : 38;
      const cShips = l7c.length ? l7c.reduce((a, r) => a + r.n_total, 0) / l7c.length : 71.4;
      const cTons = l7c.length ? l7c.reduce((a, r) => a + r.capacity, 0) / l7c.length : 6230000;
      const sDelta = Math.round((sShips / 74 - 1) * 100);
      const cDelta = Math.round((cShips / 48 - 1) * 100);
      const sTonDelta = Math.round((sTons / 5180000 - 1) * 100);
      const cTonDelta = Math.round((cTons / 3420000 - 1) * 100);

      const landlocked = [
        ['ETH', 'Addis Ababa → Djibouti/Berbera'], ['SSD', 'Juba → Mombasa/Port Sudan'],
        ['UGA', 'Kampala → Mombasa/Dar'], ['RWA', 'Kigali → Dar/Mombasa'],
        ['TCD', "N'Djamena → Port Sudan/Douala"], ['MLI', 'Bamako → Dakar/Conakry'],
      ];

      return `
        <div class="chart">
          <div class="row"><h3>Chokepoint transits</h3><a href="https://portwatch.imf.org/" target="_blank" rel="noopener">IMF PortWatch</a></div>
          ${Scope.points().map(name=>{
            const obs=window.RSILive?.data['ships-live.geojson']?.portwatch?.find(x=>x.portname===name);
            return '<div class="row"><span>'+name+'</span><small>'+(obs?esc(String(obs.date))+' · '+esc(String(obs.n_total??'—')):'Unavailable')+'</small></div>';
          }).join('')}
          <p class="small">Open Waters AIS samples rotate globally. Coastal receivers, licensing and commercial plans limit coverage. ADS-B gaps can reflect receiver range or withheld transmissions.</p>
          ${Scope.points().includes('Cape of Good Hope')&&l7c.length&&l7s.length?`<div class="seg-toggle" role="group" aria-label="Telemetry unit">
            <button type="button" data-unit="both" aria-pressed="${state.unit === 'both'}">Dual</button>
            <button type="button" data-unit="ships" aria-pressed="${state.unit === 'ships'}">Ships</button>
            <button type="button" data-unit="tons" aria-pressed="${state.unit === 'tons'}">Metric Tons</button>
          </div>
          <div class="mirror-grid">
            <div class="mirror-col">
              <span class="k-lbl">Suez Canal (Base ~74/d)</span>
              <strong class="tabnum">${state.unit === 'tons' ? (sTons / 1e6).toFixed(2) + 'M MT/d' : sShips.toFixed(1) + ' ships/d'}</strong>
              <small class="tabnum">${state.unit === 'both' ? (sTons / 1e6).toFixed(2) + 'M MT/d · ' : ''}Mean ${Math.round(sTons / Math.max(1, sShips) / 1000)}k MT/hull</small>
              <span class="k-delta k-neg">${state.unit === 'tons' ? sTonDelta + '% MT' : sDelta + '% ships'} vs 2023</span>
            </div>
            <div class="mirror-col">
              <span class="k-lbl">Cape of Good Hope</span>
              <strong class="tabnum">${state.unit === 'tons' ? (cTons / 1e6).toFixed(2) + 'M MT/d' : cShips.toFixed(1) + ' ships/d'}</strong>
              <small class="tabnum">${state.unit === 'both' ? (cTons / 1e6).toFixed(2) + 'M MT/d · ' : ''}Mean ${Math.round(cTons / Math.max(1, cShips) / 1000)}k MT/hull</small>
              <span class="k-delta k-pos">+${state.unit === 'tons' ? cTonDelta + '% MT' : cDelta + '% ships'} vs 2023</span>
            </div>
          </div>
          <div class="kpi-grid">
            <div class="kpi-box"><span class="k-lbl">Container MT Share</span><span class="k-val">${sCont}%</span><span class="k-delta k-warn">ULCVs diverted</span></div>
            <div class="kpi-box"><span class="k-lbl">Tanker MT Share</span><span class="k-val">${sTank}%</span><span class="k-delta k-pos">Petroline/SUMED</span></div>
          </div>
          ${renderBaselineChartSvg(suezArr, capeArr, state.unit)}
          <div class="actions" style="margin-top:8px">
            <button type="button" id="toggleDarkZones" aria-pressed="${state.darkZonesOn}">AIS Dark Zones: ${state.darkZonesOn ? 'ON' : 'OFF'}</button>
            <button type="button" id="exportCardX">Export X Card (1200×675)</button>
            <button type="button" id="exportCardTT">Export TikTok (1080×1350)</button>
          </div>
          ` : ''}
          <p class="small" style="margin-top:6px">Latest complete UTC day: <code>${esc(maxObsDate)}</code> · Open Waters AIS / Global Fishing Watch / IMF PortWatch.</p>
        </div>
        <div class="chart">
          <h3>Hinterland-to-Chokepoint Dependency Links</h3>
          <p class="small">Select a landlocked capital to highlight its maritime trade &amp; pipeline lifelines:</p>
          <div class="filter-pills">
            ${landlocked.filter(([iso])=>Scope.has(iso)).map(([iso, lbl]) => `<button type="button" data-hinter="${iso}" aria-pressed="${highlightedHinterlandIso === iso}">${esc(lbl)}</button>`).join('')}
          </div>
        </div>
        ${Scope.has('KEN')?'<div class="actions"><button data-go="fly:39.65,-4.05,9">Mombasa</button><button data-go="fly:40.9,-2.25,9">Lamu</button></div>':''}
        <h3>Monitored ports · ${ports.length}</h3>
        <div class="list">${ports.map(p => row('p:' + p.id, p.name, `${p.country_iso} · Fly to berth precision (z8.7)`)).join('')}</div>
      `;
    }

    // --- B. MILITARY DIMENSION ---
    if (S.dim === 'military') {
      const signals=(RSILive.data['live-signals.geojson']?.features||[]).filter(f=>f.properties.dim==='military'&&window.RSIHistory?.overlaps(f.properties.date)&&window.Terminal?.accept(f))
        .map(({properties:p,geometry:g})=>({...p,summary:p.headline||p.name,event_date_utc:p.date,fly:'fly:'+g.coordinates.slice(0,2).join(',')+',7'}));
      const evs = [...signals,...getAllEvents().filter(e=>Scope.has(e.country_iso))].filter(e=>e.corroboration_status==='verified_multi_source'&&e.counts_in_totals!==false).sort((a,b)=>RSILive.ranked(b).recency_rank-RSILive.ranked(a).recency_rank).filter(e => (state.showCaution || e.corroboration_status === 'verified_multi_source') && (state.milFilter === 'all' || RSILive.subtype(e) === state.milFilter));
      const filters = [
        ['all', 'All Events'], ['airstrike_uav', 'Airstrike / UAV'], ['ground_clash', 'Ground Clash'],
        ['artillery_missile', 'Artillery / Missile'], ['territorial_shift', 'Territorial / Border'], ['maritime_kinetic', 'Maritime Kinetic'], ['aviation_airlift','Airlift'],
      ];
      const pageSize=5;
      const scopeKey=[Scope.id(),state.milFilter,window.RSIHistory?.key()].join('|');
      if(state.ledgerScope!==scopeKey){state.ledgerScope=scopeKey;state.ledgerPage=0}
      const pages=Math.max(1,Math.ceil(evs.length/pageSize));
      const page=state.ledgerPage=Math.min(pages-1,Math.max(0,state.ledgerPage));
      const start=page*pageSize;
      const total=state.counts['events-kinetic']??'Loading…';
      const quickZones = [
        ['Eritrea (6 Zobas · 100% EDF)', '39.6,15.2,6.2'], ['Amhara · Tigray · Gedaref', '37.4,13.1,7'], ['Sudan (SAF vs RSF)', '30.5,15.6,5.0'],
        ['Southern Red Sea & Yemen', '44.2,14.4,5.7'], ['Somalia (ISO: SOM)', '45.5,5.4,5.1'],
        ['Eastern DRC (North Kivu)', '29.1,-1.6,6.8'], ['Sahel & Libya-Chad', '14.5,17.5,4.2'],
      ];
      return `
        <div class="chart">
          <div class="row"><h3>Berkeley Protocol Kinetic Ledger</h3><span class="mono">${Scope.countries().length} states · ISO labels open rosters</span></div>
          ${controlSwitch()}
          <span class="k-lbl">Kinetic Event-Type Quick-Filter</span>
          <div class="filter-pills">
            ${filters.map(([id, lbl]) => `<button type="button" data-milf="${id}" aria-pressed="${state.milFilter === id}">${RSILive.types[id]?`<img width="22" height="22" alt="" src="${RSILive.legend['rsi-'+RSILive.types[id]]||''}"> `:''}${lbl}</button>`).join('')}
          </div>
          <p class="small">Diamond · UCDP history. Burst · unspecified violence or rapid cluster. A thermal anomaly alone cannot confirm a strike.</p>
        </div>
        <div class="chart">
          <h3>Regional Theater Focus</h3>
          <div class="actions"><button type="button" id="focusEthiopia">Ethiopia</button>${quickZones.filter((_,i)=>['ERI','ETH','SDN','YEM','SOM','COD','TCD'].map(Scope.has)[i]).map(([lbl, coords]) => `<button type="button" data-go="fly:${coords}">${esc(lbl)}</button>`).join('')}</div>
        </div>
        <h3>Verified events · ${evs.length} in view</h3>
        <small>Full verified ledger · ${total} records across all dates and theaters</small>
        <div class="actions">
          <button type="button" data-page-step="-1" ${page?'':'disabled'}>Previous</button>
          <span>Page ${page+1} of ${pages}</span>
          <button type="button" data-page-step="1" ${page+1<pages?'':'disabled'}>Next</button>
        </div>
        <div class="list" id="recentEvents">${evs.slice(start,start+pageSize).map(e => row(e.fly||'e:' + e.record_id, Scope.clean(e.summary), `${e.observed||e.timestamp_utc||e.event_date_utc} · ${e.country_iso} · ${e.corroboration_status === 'verified_multi_source' ? 'VERIFIED' : 'GHOST CLAIM'}`)).join('')}</div>
        ${RSILive.coverageNote()}
      `;
    }

    // --- C. POLITICAL DIMENSION ---
    if (S.dim === 'political') {
      const blocs=(state.manifest?.blocs||[]).filter(b=>b.members.some(Scope.has));
      const isos=Scope.countries();
      for(const iso of isos){
        if(!COUNTRY_PROFILES[iso])COUNTRY_PROFILES[iso]={name:Scope.name(iso),tier:'Extended corridor',ports:'—',note:'Country reference'};
        COUNTRY_PROFILES[iso].blocs=blocs.filter(b=>b.members.includes(iso)).map(b=>b.label).concat(iso==='ERI'?['Arab League observer']:iso==='SAU'?['BRICS invited · status ambiguous']:['NGA','UGA'].includes(iso)?['BRICS partner']:[]).join(' · ')||'—';
      }
      if(!Scope.has(state.compareA))state.compareA=isos[0];
      if(!Scope.has(state.compareB)||state.compareB===state.compareA)state.compareB=isos.find(k=>k!==state.compareA);
      const a = COUNTRY_PROFILES[state.compareA] || COUNTRY_PROFILES.ERI;
      const b = COUNTRY_PROFILES[state.compareB] || COUNTRY_PROFILES.ETH;
      return `
        <div class="chart">
          ${controlSwitch()}
          <p class="small">Zoom to <code>z4.5+</code> for verified Admin-1 names (including all 6 Eritrea zobas) and <code>z6.5+</code> for sovereign capital &amp; contested-zone flags.</p>
          <div class="actions" style="margin-top:6px">
            <button type="button" data-go="fly:39.5,15.35,6.4">Inspect Eritrea 6 Zobas</button>
            <button type="button" data-go="fly:42.74,13.01,7.4">Inspect Assab Status</button>
          </div>
        </div>
        <div class="chart">
          <div class="row"><h3>${blocs.length} regional groupings</h3><button type="button" id="clearBlocsBtn" class="solo-btn">Clear</button></div>
          <details><summary>Bloc status and sources</summary><p>Signature and entry into force are separate. The Red Sea Council is a coastal forum. Saudi participation in BRICS meetings does not settle membership. Hexagon is a proposal. Eritrea is an Arab League observer and withdrew from IGAD. Nigeria and Uganda are BRICS partners.</p>${blocs.filter(b=>b.source).map(b=>`<p><a href="${esc(b.source)}" target="_blank" rel="noopener">${esc(b.label)} ↗</a></p>`).join('')}<a href="https://spa.gov.sa/en/N2586193" target="_blank" rel="noopener">Saudi participation ↗</a></details>
          <div class="bloc-chips">
            ${blocs.map(bl => `<button type="button" data-bloc="${bl.id}" aria-pressed="${state.activeBlocs.has(bl.id)}"><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${bl.color};margin-right:4px"></i>${esc(bl.label)}<small> · ${esc(bl.members.join(" "))}</small></button>`).join('')}
          </div>
        </div>
        <div class="chart">
          <h3>Side-by-Side Country Comparison <span class="mono">(or Shift-Click 2 States)</span></h3>
          <div class="row" style="gap:6px;margin:6px 0">
            <select id="cmpA" aria-label="Country A">${Object.entries(COUNTRY_PROFILES).filter(([k])=>Scope.has(k)).map(([k, v]) => `<option value="${k}" ${k === state.compareA ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
            <select id="cmpB" aria-label="Country B">${Object.entries(COUNTRY_PROFILES).filter(([k])=>Scope.has(k)).map(([k, v]) => `<option value="${k}" ${k === state.compareB ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
          </div>
          <div class="mirror-grid">
            <div class="mirror-col"><strong>${esc(a.name)}</strong><small>${esc(a.tier)}</small><small><strong>Ports:</strong> ${esc(a.ports)}</small><small><strong>Blocs:</strong> ${esc(a.blocs)}</small><small>${esc(a.note)}</small></div>
            <div class="mirror-col"><strong>${esc(b.name)}</strong><small>${esc(b.tier)}</small><small><strong>Ports:</strong> ${esc(b.ports)}</small><small><strong>Blocs:</strong> ${esc(b.blocs)}</small><small>${esc(b.note)}</small></div>
          </div>
        </div>
      `;
    }

    // --- D. SOCIOLOGICAL DIMENSION (ZERO STRAY MARITIME / SUEZ WIDGETS!) ---
    const htFc={features:Scope.cache('human-terrain').filter(f=>Scope.has(f.properties.country_iso))};
    const selFeat = htFc?.features?.find(f => f.properties.country_iso === state.selectedCountryIso) || htFc.features[0];
    if(!selFeat)return '<p>Loading the selected human terrain snapshot…</p>';
    const hp=selFeat.properties;
    const camps = (state.cache['geo/sociological-refugees.geojson']?.features || []).filter(f => f.properties.kind === 'camp_cluster'&&Scope.has(f.properties.country_iso));

    return `
      <div class="chart">
        <div class="row"><h3>Human-Terrain Choropleth &amp; UNHCR Flows</h3><span class="mono">SHELTER-72H</span></div>
        <div class="seg-toggle" role="group" aria-label="Choropleth indicator">
          <button type="button" data-socm="idps" aria-pressed="${state.socMetric === 'idps'}">UNHCR IDPs</button>
          <button type="button" data-socm="poverty" aria-pressed="${state.socMetric === 'poverty'}">WB Poverty</button>
          <button type="button" data-socm="hdi" aria-pressed="${state.socMetric === 'hdi'}">UNDP HDI</button>
          <button type="button" data-socm="ipc" aria-pressed="${state.socMetric === 'ipc'}">IPC Food 3+</button>
        </div>
        ${(() => {
          const meta = state.socMetric === 'poverty'
            ? { lbl: 'WB Poverty ($3.00 PPP)', f: 'wb_poverty_pct', grad: 'linear-gradient(90deg,#1E6078,#0F766E,#D97706,#DC2626)', stops: ['0%','15%','35%','60%+'] }
            : state.socMetric === 'hdi'
            ? { lbl: 'UNDP Human Dev. Index', f: 'undp_hdi', grad: 'linear-gradient(90deg,#DC2626,#F59E0B,#14B8A6,#38BDF8)', stops: ['0.35','0.50','0.70','0.90+'] }
            : state.socMetric === 'ipc'
            ? { lbl: 'IPC Phase 3+ Acute Food', f: 'ipc_phase3_pct', grad: 'linear-gradient(90deg,#1E6078,#0D9488,#F59E0B,#DC2626)', stops: ['0%','15%','35%','55%+'] }
            : { lbl: 'UNHCR Internal IDPs', f: 'idps', grad: 'linear-gradient(90deg,#1E3A5F,#0F766E,#14B8A6,#F59E0B,#DC2626)', stops: ['0','250k','1.5M','4M','8.5M+'] };
          const avail = (htFc.features || []).filter(ft => typeof ft.properties?.[meta.f] === 'number').length;
          return `<div style="margin-top:8px;padding:6px 8px;border:1px solid rgba(148,163,184,.2);border-radius:6px;background:rgba(15,23,42,.35)"><div style="display:flex;justify-content:space-between;font-size:10px;opacity:.85;margin-bottom:4px"><span>${meta.lbl}</span><span class="mono">${avail}/${htFc.features.length} states · 2025–2026</span></div><div style="height:7px;border-radius:4px;background:${meta.grad}"></div><div style="display:flex;justify-content:space-between;font-size:9px;opacity:.75;margin-top:3px" class="mono">${meta.stops.map(s => `<span>${s}</span>`).join('')}</div></div>`;
        })()}
        <div class="actions" style="margin-top:6px">
          <button type="button" id="toggleGhostArcs" aria-pressed="${state.showGhostArcs}">Uncorroborated Flow Arcs: ${state.showGhostArcs ? 'VISIBLE' : 'HIDDEN'}</button>
        </div>
        <p class="small" style="margin-top:6px">Teal arcs show reported displacement links. Slate indicates unavailable metrics. Dashed amber = uncorroborated flow estimates. Click any state to inspect.</p>
      </div>
      <div class="chart">
        <div class="row"><h3>Human Terrain ${hp.year?esc(String(hp.year)):""}</h3><span class="mono">${esc(hp.country_iso)}</span></div>
        <label class="small">Inspect Country
          <select id="socCountryPick">${(htFc?.features || []).slice().sort((x, y) => x.properties.name.localeCompare(y.properties.name)).map(f => `<option value="${f.properties.country_iso}" ${f.properties.country_iso === hp.country_iso ? 'selected' : ''}>${esc(f.properties.name)}</option>`).join('')}</select>
        </label>
        <div class="kpi-grid">
          <div class="kpi-box"><span class="k-lbl">Internal IDPs (UNHCR)</span><span class="k-val">${Number(hp.idps || 0).toLocaleString('en-US')}</span><span class="k-delta k-neg">SHELTER-72H</span></div>
          <div class="kpi-box"><span class="k-lbl">Refugees Originating</span><span class="k-val">${Number(hp.refugees_out || 0).toLocaleString('en-US')}</span><span class="k-delta k-warn">Cross-border</span></div>
          <div class="kpi-box"><span class="k-lbl">WB Poverty / UNDP HDI</span><span class="k-val">${hp.wb_poverty_pct==null?'—':hp.wb_poverty_pct+'%'} / ${hp.undp_hdi??'—'}</span><span class="k-delta k-warn">$3.00 PPP · HDI</span></div>
          <div class="kpi-box"><span class="k-lbl">IPC Phase 3+ Acute Food</span><span class="k-val">${hp.ipc_phase3_pct==null?'—':hp.ipc_phase3_pct+'%'}</span><span class="k-delta k-neg">Population share</span></div>
        </div>
        <p class="small" style="margin-top:8px"><strong>ETH Zurich GeoEPR Ethno-Linguistic Baseline:</strong> ${esc(hp.geoepr_groups||'—')}<br><strong>Religious Profile:</strong> ${esc(hp.religious_profile||'—')}</p>
      </div>
      <h3>Major Hosting Clusters (${camps.length})</h3>
      <div class="list">${camps.map(c => row(`fly:${c.geometry.coordinates[0]},${c.geometry.coordinates[1]},7.2`, c.properties.name, `${c.properties.country_iso} · ${c.properties.population?'~'+Number(c.properties.population).toLocaleString('en-US'):'SHELTER-72H'}`)).join('')}</div>
    `;
  }

  function renderLayerDock(S, esc) {
    if (!state.manifest) return '<p>Loading dynamic layer manifest…</p>';
    state.counts['priority-subunits']=2411;
    const dimLayers = state.manifest.layers.filter(l => l.dim === S.dim);
    const groups = new Map();
    for (const l of dimLayers) {
      if (!groups.has(l.group)) groups.set(l.group, []);
      groups.get(l.group).push(l);
    }
    let html = `
      <div class="chart">
        <div class="row"><h3>Layers · ${esc(Scope.label())}</h3><button type="button" id="resetLayersBtn" class="solo-btn">Reset</button></div>
        <div id="imports"></div>
        ${RSILive.dock()}
        ${['military','economic'].includes(S.dim)?'<small>Open Waters AIS · Not for navigation</small>'+RSILive.coverageNote():''}
        <p class="small">Global collision control active (<code>text-allow-overlap: false</code>). Click <strong>SOLO</strong> to isolate any single layer.</p>
      </div>
    `;
    for (const [gName, items] of groups.entries()) {
      html += `<details open class="layer-acc"><summary><span>${esc(gName)}</span><span class="l-cnt">${items.length}</span></summary>`;
      for (const l of items) {
        const checked = isLayerVisible(S.dim,l.id,S.dim);
        const cnt = RSILive.count(l.id,S.dim) ?? state.counts[l.id] ?? '—';
        const isSolo = state.soloLayer === l.id;
        html += `<div class="layer-row">
          <label><input type="checkbox" data-lkey="${esc(l.id)}" ${checked ? 'checked' : ''}><span class="l-sw" style="--c:${l.color}"></span><span>${esc(l.label)}${l.id==='flights'&&S.dim==='sociological'&&RSILive.civilFallback()?' · Regional civil flights, relief unconfirmed':''} <small class="mono">z${l.minzoom}+</small></span></label>
          <span class="l-cnt">${cnt}</span>
          <button type="button" class="solo-btn" data-solo="${esc(l.id)}" aria-pressed="${isSolo}" title="Solo this layer">${isSolo ? 'ALL' : 'SOLO'}</button>
        </div>`;
      }
      html += `</details>`;
    }
    return html;
  }

  function bindInspectorEvents({ S, pane, render, paint, setHinterland }) {
    pane.querySelector('#focusEthiopia')?.addEventListener('click',()=>{
      if(!Scope.has('ETH')){
        const theater=document.getElementById('theater');
        theater.value='horn_substate_conflict';
        theater.onchange();
      }
      window.RSI_DECK_HOOK.flyTo(39,9,5.4,0);
    });
    pane.querySelectorAll('[data-page-step]').forEach(b=>b.onclick=()=>{
      state.ledgerPage+=Number(b.dataset.pageStep);
      render();
      pane.querySelector('[data-page-step]')?.scrollIntoView({block:'nearest'});
    });
    pane.querySelectorAll('[data-unit]').forEach(b => { b.onclick = () => { state.unit = b.dataset.unit; render(); }; });
    const dz = pane.querySelector('#toggleDarkZones');
    if (dz) dz.onclick = () => { state.darkZonesOn = !state.darkZonesOn; render(); paint(); };
    const exX = pane.querySelector('#exportCardX');
    if (exX) exX.onclick = () => exportMaritimeCard(1200, 675);
    const exT = pane.querySelector('#exportCardTT');
    if (exT) exT.onclick = () => exportMaritimeCard(1080, 1350);
    pane.querySelectorAll('[data-hinter]').forEach(b => {
      b.onclick = () => {
        const iso = b.dataset.hinter;
        window.RSI_DECK_HOOK?.getState && (pane.dataset.hinter = iso);
        if (typeof setHinterland === 'function') setHinterland(iso);
      };
    });

    const tc = pane.querySelector('#toggleCaution');
    if (tc) tc.onclick = () => { state.showCaution = !state.showCaution; render(); paint(); };
    pane.querySelectorAll('[data-milf]').forEach(b => { b.onclick = () => { state.milFilter = b.dataset.milf; render(); paint(); }; });

    pane.querySelectorAll('[data-ctrl]').forEach(b => { b.onclick = () => { state.controlMode = b.dataset.ctrl; window.RSI_POPUP?.closeAll?.(); window.RSI_GROUNDLINE?.clearCorridorHighlight?.(); render(); paint(); }; });
    pane.querySelectorAll('[data-bloc]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.bloc;
        if (state.activeBlocs.has(id)) state.activeBlocs.delete(id);
        else state.activeBlocs.add(id);
        render(); paint();
      };
    });
    const cbBtn = pane.querySelector('#clearBlocsBtn');
    if (cbBtn) cbBtn.onclick = () => { state.activeBlocs.clear(); render(); paint(); };
    const cA = pane.querySelector('#cmpA'), cB = pane.querySelector('#cmpB');
    if (cA) cA.onchange = e => { state.compareA = e.target.value; render(); };
    if (cB) cB.onchange = e => { state.compareB = e.target.value; render(); };

    pane.querySelectorAll('[data-socm]').forEach(b => { b.onclick = () => { state.socMetric = b.dataset.socm; state.soloLayer = ''; getActiveSet('sociological').add('human-terrain'); render(); paint(); }; });
    const tg = pane.querySelector('#toggleGhostArcs');
    if (tg) tg.onclick = () => { state.showGhostArcs = !state.showGhostArcs; render(); paint(); };
    const sp = pane.querySelector('#socCountryPick');
    if (sp) sp.onchange = e => { state.selectedCountryIso = e.target.value; render(); };

    // Dynamic Layer Dock bindings
    pane.querySelectorAll('[data-lkey]').forEach(chk => {
      chk.onchange = () => {
        state.soloLayer = '';
        const set = getActiveSet(S.dim);
        if(chk.checked&&chk.dataset.lkey==='dark-zones')state.darkZonesOn=true;
        if(chk.checked&&chk.dataset.lkey==='control-defacto')state.controlMode='defacto';
        if (chk.checked) set.add(chk.dataset.lkey);
        else set.delete(chk.dataset.lkey);
        render(); paint();
      };
    });
    function restoreDefaults(){
      state.activeLayers.delete(S.dim);
      if(S.dim==='economic')state.darkZonesOn=true;
      if(S.dim==='political')state.controlMode='defacto';
      state.soloLayer='';
      render();
    }
    pane.querySelectorAll('[data-solo]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.solo;
        if(state.soloLayer===id)return restoreDefaults();
        state.soloLayer=id;
        render();
      };
    });
    const rst=pane.querySelector('#resetLayersBtn');
    if(rst)rst.onclick=restoreDefaults;
  }

  function updateLegend(node, S, ok) {
    if (!node) return;
    const legends = {
      economic: '<i style="--c:#38BDF8"></i>Ports &amp; Lanes　<i style="--c:#06B6D4"></i>Cables　<i style="--c:#F59E0B"></i>Pipelines &amp; AIS Dark Zones　<i style="--c:#A78BFA"></i>Hinterland',
      military: '<i style="--c:#0EA5A4"></i>Verified boundaries (ERI=100% EDF)　<i style="--c:#EF4444"></i>Verified Kinetic　<i style="--c:#F59E0B"></i>Ghost Claim / GNSS',
      political: '<i style="--c:#2DD4BF"></i>Verified Admin-1 &amp; Zobas　<i style="--c:#F59E0B"></i>Operational pockets　<i style="--c:#38BDF8"></i>Treaty Arcs　<i style="--c:#F38F77"></i>Flags (z6.5+)',
      sociological: '<i style="--c:#2DD4BF"></i>Flows　<i style="--c:#F59E0B"></i>Claims　<i style="--c:#0F766E"></i>Camps · SHELTER-72H　<i style="--c:#38BDF8"></i>Eastern / Central Med / Atlantic / Southern',
    };
    node.innerHTML = legends[S.dim] || (ok ? 'Live WebGL Atlas' : 'Reference Atlas');
  }

  window.RSI_V2 = {
    LAYER_BINDINGS, state, acceptLedger, getActiveSet, isLayerVisible,
    installDeckLayers, installDistricts, syncDistricts, districtCard,
    buildPrecisionRingsGeoJSON, geodesicRingCoords, syncWebGLLayers,
    coreCard, coreCountries, pickFeature,
    handleMapClick,
    provideMissingImage,
    renderSvgFallback,
    renderDimensionOverview,
    renderLayerDock,
    bindInspectorEvents,
    updateLegend,
    getLatestObservedUtc,
    getLayerSummary,
    serializeActiveLayers,
    syncUrlLayers,
    getAllEvents,
    findEvent,
  };
})();
