'use strict';
/* Red Sea Intelligence — World Missile & Long-Range UAV Geodesic Range Simulator (Zero-CSS-Budget)
 * Features:
 *  - 79+ missile & long-range UAV systems labeled OFFICIAL | MANUFACTURER | ESTIMATED
 *  - True spherical geodesic range rings (accurate on both 3D Globe & 2D Flat projections)
 *  - Side-by-side comparison of multiple placed missiles with distinct color-coded rings
 *  - Launch from any of 175 Military Bases, Strategic Presets, or click-anywhere on the map
 *  - Unit toggle: km | mi | nm (nautical miles)
 *  - Automatic Haversine distance calculator for every Strategic Chokepoint & Country Capital within range
 */
window.RSIMissileRange = (() => {
  const hook = window.RSI_DECK_HOOK;
  if (!hook) return {};
  const $ = id => document.getElementById(id);
  const esc = hook.esc || (s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const EARTH_KM = 6371.0088;
  const RING_COLORS = ['#EF4444', '#38BDF8', '#F59E0B', '#2DD4BF', '#A855F7', '#22C55E', '#FB7185', '#EAB308'];

  const LAUNCH_PRESETS = [
    ['Sanaa, Yemen', 44.207, 15.369],
    ['Hodeidah Coast, Yemen', 42.954, 14.798],
    ['Bandar Abbas, Iran', 56.266, 27.183],
    ['Asmara, Eritrea', 38.925, 15.323],
    ['Massawa, Eritrea', 39.471, 15.612],
    ['Port Sudan, Sudan', 37.216, 19.615],
    ['Riyadh, Saudi Arabia', 46.675, 24.714],
    ['Cairo, Egypt', 31.236, 30.044],
    ['Tel Aviv / Negev, Israel', 34.782, 32.085],
    ['Ankara / Incirlik, Turkey', 35.426, 37.002],
    ['Sevastopol / Crimea', 33.525, 44.616],
    ['Kaliningrad, Russia', 20.452, 54.710],
    ['Kyiv, Ukraine', 30.523, 50.450],
    ['Diego Garcia (Indian Ocean)', 72.411, -7.313],
    ['New Delhi, India', 77.209, 28.614],
    ['Islamabad, Pakistan', 73.048, 33.684],
    ['Beijing, China', 116.407, 39.904],
  ];

  // Representative country capitals for fast client-side "Countries Within Range" Haversine calculation
  const CAPITALS = [
    ['ERI','Eritrea (Asmara)',38.93,15.32],['ETH','Ethiopia (Addis Ababa)',38.76,9.02],['SDN','Sudan (Khartoum/Port Sudan)',32.56,15.50],
    ['EGY','Egypt (Cairo)',31.24,30.04],['DJI','Djibouti',43.15,11.59],['SOM','Somalia (Mogadishu)',45.34,2.04],
    ['YEM','Yemen (Sanaa)',44.21,15.37],['SAU','Saudi Arabia (Riyadh)',46.68,24.71],['SSD','South Sudan (Juba)',31.58,4.85],
    ['KEN','Kenya (Nairobi)',36.82,-1.29],['UGA','Uganda (Kampala)',32.58,0.35],['COD','DR Congo (Kinshasa)',15.31,-4.32],
    ['RWA','Rwanda (Kigali)',30.06,-1.94],['TZA','Tanzania (Dodoma)',35.75,-6.16],['TCD','Chad (N\'Djamena)',15.05,12.13],
    ['CAF','CAR (Bangui)',18.56,4.39],['LBY','Libya (Tripoli)',13.19,32.89],['DZA','Algeria (Algiers)',3.06,36.75],
    ['TUN','Tunisia (Tunis)',10.18,36.81],['MAR','Morocco (Rabat)',-6.85,34.02],['MRT','Mauritania (Nouakchott)',-15.96,18.08],
    ['MLI','Mali (Bamako)',-8.00,12.64],['NER','Niger (Niamey)',2.11,13.51],['BFA','Burkina Faso (Ouagadougou)',-1.52,12.37],
    ['NGA','Nigeria (Abuja)',7.49,9.07],['GHA','Ghana (Accra)',-0.19,5.60],['CIV','Côte d\'Ivoire (Abidjan)',-4.01,5.35],
    ['TGO','Togo (Lomé)',1.22,6.13],['BEN','Benin (Porto-Novo)',2.63,6.50],['SYR','Syria (Damascus)',36.28,33.51],
    ['IRQ','Iraq (Baghdad)',44.37,33.31],['LBN','Lebanon (Beirut)',35.50,33.89],['JOR','Jordan (Amman)',35.93,31.95],
    ['ISR','Israel (Tel Aviv/Jerusalem)',35.21,31.77],['ARE','UAE (Abu Dhabi)',54.37,24.45],['QAT','Qatar (Doha)',51.53,25.29],
    ['BHR','Bahrain (Manama)',50.59,26.23],['KWT','Kuwait City',47.98,29.38],['OMN','Oman (Muscat)',58.41,23.59],
    ['IRN','Iran (Tehran)',51.39,35.69],['TUR','Turkey (Ankara)',32.86,39.93],['AZE','Azerbaijan (Baku)',49.87,40.41],
    ['ARM','Armenia (Yerevan)',44.51,40.18],['AFG','Afghanistan (Kabul)',69.18,34.53],['PAK','Pakistan (Islamabad)',73.05,33.68],
    ['IND','India (New Delhi)',77.21,28.61],['BGD','Bangladesh (Dhaka)',90.41,23.81],['MMR','Myanmar (Naypyidaw)',96.08,19.76],
    ['CHN','China (Beijing)',116.41,39.90],['UZB','Uzbekistan (Tashkent)',69.24,41.30],['TJK','Tajikistan (Dushanbe)',68.78,38.56],
    ['KGZ','Kyrgyzstan (Bishkek)',74.57,42.87],['TKM','Turkmenistan (Ashgabat)',58.38,37.96],['RUS','Russia (Moscow)',37.62,55.76],
    ['UKR','Ukraine (Kyiv)',30.52,50.45],['BLR','Belarus (Minsk)',27.56,53.90],['POL','Poland (Warsaw)',21.01,52.23],
    ['ROU','Romania (Bucharest)',26.10,44.43],['BGR','Bulgaria (Sofia)',23.32,42.70],['SRB','Serbia (Belgrade)',20.45,44.79],
    ['HUN','Hungary (Budapest)',19.04,47.50],['SVK','Slovakia (Bratislava)',17.11,48.15],['HRV','Croatia (Zagreb)',15.98,45.81],
    ['ITA','Italy (Rome)',12.50,41.90],['ESP','Spain (Madrid)',-3.70,40.42],['PRT','Portugal (Lisbon)',-9.14,38.72],
    ['FRA','France (Paris)',2.35,48.86],['LTU','Lithuania (Vilnius)',25.28,54.69],['LVA','Latvia (Riga)',24.11,56.95],
    ['EST','Estonia (Tallinn)',24.75,59.44],
  ];

  const state = {
    systems: [],
    bases: [],
    chokepoints: [],
    placed: [],          // [{ uid, sys, label, lon, lat, color, visible }]
    unit: 'km',          // 'km' | 'mi' | 'nm'
    filterOrigin: 'ALL',
    selectedSysId: 'yem-palestine-2',
    launchPresetIdx: 0,
    pickOnMap: false,
    boundMap: null,
  };

  const toRad = d => (d * Math.PI) / 180;
  const toDeg = r => (r * 180) / Math.PI;

  const haversineKm = (lon1, lat1, lon2, lat2) => {
    const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const geodesicRingCoords = (lon, lat, rangeKm, steps = 72) => {
    const ang = Math.min(rangeKm / EARTH_KM, Math.PI - 0.02);
    const lat1 = toRad(lat), lon1 = toRad(lon);
    const coords = [];
    for (let i = 0; i <= steps; i++) {
      const brng = (2 * Math.PI * i) / steps;
      const lat2 = Math.asin(Math.sin(lat1) * Math.cos(ang) + Math.cos(lat1) * Math.sin(ang) * Math.cos(brng));
      let lon2 = lon1 + Math.atan2(Math.sin(brng) * Math.sin(ang) * Math.cos(lat1), Math.cos(ang) - Math.sin(lat1) * Math.sin(lat2));
      let dLon = ((toDeg(lon2) + 540) % 360) - 180;
      coords.push([Number(dLon.toFixed(3)), Number(toDeg(lat2).toFixed(3))]);
    }
    return coords;
  };

  const fmtDist = km => {
    if (state.unit === 'mi') return `${Math.round(km * 0.621371).toLocaleString()} mi`;
    if (state.unit === 'nm') return `${Math.round(km * 0.539957).toLocaleString()} nm`;
    return `${Math.round(km).toLocaleString()} km`;
  };

  const sphericalAreaKm2 = km => {
    const ang = Math.min(km / EARTH_KM, Math.PI);
    return 2 * Math.PI * EARTH_KM * EARTH_KM * (1 - Math.cos(ang));
  };

  const loadData = async () => {
    const get = async p => { try { const r = await fetch('/' + p, { credentials: 'omit' }); return r.ok ? await r.json() : null; } catch { return null; } };
    const [m, b, c] = await Promise.all([
      get('data/v1/geo/missile-systems.json'),
      get('data/v1/geo/orbat-bases.geojson'),
      get('data/v1/geo/maritime-chokepoints.geojson'),
    ]);
    state.systems = m?.systems || [];
    state.bases = b?.features || [];
    state.chokepoints = c?.features || [];
  };

  const buildGeo = () => {
    const polys = [], pts = [];
    for (const item of state.placed) {
      if (!item.visible) continue;
      const ring = geodesicRingCoords(item.lon, item.lat, item.sys.range_km);
      polys.push({
        type: 'Feature',
        properties: { uid: item.uid, name: item.sys.name, label: `${item.sys.name} · ${fmtDist(item.sys.range_km)}`, color: item.color },
        geometry: { type: 'Polygon', coordinates: [ring] },
      });
      pts.push({
        type: 'Feature',
        properties: { uid: item.uid, name: `${item.sys.name} (${item.label})`, color: item.color },
        geometry: { type: 'Point', coordinates: [item.lon, item.lat] },
      });
    }
    return {
      rings: { type: 'FeatureCollection', features: polys },
      origins: { type: 'FeatureCollection', features: pts },
    };
  };

  const ensureLayers = m => {
    if (!m || !m.isStyleLoaded()) return false;
    const geo = buildGeo();
    if (!m.getSource('rsi-missile-rings')) {
      m.addSource('rsi-missile-rings', { type: 'geojson', data: geo.rings });
      m.addLayer({ id: 'lyr-rsi-missile-fill', type: 'fill', source: 'rsi-missile-rings', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.14 } });
      m.addLayer({ id: 'lyr-rsi-missile-line', type: 'line', source: 'rsi-missile-rings', paint: { 'line-color': ['get', 'color'], 'line-width': 2.2, 'line-opacity': 0.9 } });
    }
    if (!m.getSource('rsi-missile-origins')) {
      m.addSource('rsi-missile-origins', { type: 'geojson', data: geo.origins });
      m.addLayer({ id: 'lyr-rsi-missile-origins', type: 'circle', source: 'rsi-missile-origins', paint: { 'circle-radius': 6.0, 'circle-color': ['get', 'color'], 'circle-stroke-width': 2.0, 'circle-stroke-color': '#F8FAFC' } });
    }
    return true;
  };

  const syncMap = () => {
    const m = hook.getMap?.();
    if (!m) return;
    if (state.boundMap !== m) {
      state.boundMap = m;
      m.on('style.load', () => { ensureLayers(m); syncMap(); });
      m.on('click', e => {
        if (!state.pickOnMap) return;
        state.pickOnMap = false;
        m.getCanvas().style.cursor = '';
        placeSelected(`${e.lngLat.lat.toFixed(2)}°, ${e.lngLat.lng.toFixed(2)}°`, e.lngLat.lng, e.lngLat.lat);
      });
    }
    if (!ensureLayers(m)) return;
    const geo = buildGeo();
    m.getSource('rsi-missile-rings')?.setData(geo.rings);
    m.getSource('rsi-missile-origins')?.setData(geo.origins);
  };

  const placeSelected = (label, lon, lat) => {
    const sys = state.systems.find(s => s.id === state.selectedSysId) || state.systems[0];
    if (!sys) return;
    const color = RING_COLORS[state.placed.length % RING_COLORS.length];
    state.placed.unshift({ uid: 'm-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), sys, label, lon, lat, color, visible: true });
    if (state.placed.length > 8) state.placed.pop();
    syncMap();
    const body = $('bodyPanel');
    if (body && $('panelName')?.textContent === 'World Missile Range Simulator') renderDrawer(body);
  };

  const renderDrawer = node => {
    const origins = ['ALL', ...new Set(state.systems.map(s => s.origin_iso))].sort();
    const filtered = state.systems.filter(s => state.filterOrigin === 'ALL' || s.origin_iso === state.filterOrigin);
    if (filtered.length && !filtered.some(s => s.id === state.selectedSysId)) state.selectedSysId = filtered[0].id;
    const activeSys = filtered.find(s => s.id === state.selectedSysId) || filtered[0];

    node.innerHTML = `
      <div class="spec-card">
        <div class="row"><span class="k-lbl">Units &amp; Quick Actions</span><span class="l-cnt">${state.systems.length} Systems</span></div>
        <div class="seg-toggle">
          ${[['km','km'],['mi','miles'],['nm','nautical mi']].map(([u,l]) => `<button type="button" data-u="${u}" aria-pressed="${state.unit === u}">${l}</button>`).join('')}
        </div>
        <div class="filter-pills">
          <button type="button" id="mr-preset-rs">Red Sea Compare</button>
          <button type="button" id="mr-preset-bs">Black Sea Compare</button>
          <button type="button" id="mr-clear">Clear All (${state.placed.length})</button>
        </div>
      </div>

      <div class="spec-card">
        <span class="k-lbl">1. Select Missile / UAV System</span>
        <select id="mr-origin" aria-label="Filter by origin">
          ${origins.map(o => `<option value="${esc(o)}" ${o === state.filterOrigin ? 'selected' : ''}>${o === 'ALL' ? 'All Countries (' + state.systems.length + ')' : o}</option>`).join('')}
        </select>
        <select id="mr-sys" aria-label="Select missile system">
          ${filtered.map(s => `<option value="${esc(s.id)}" ${s.id === state.selectedSysId ? 'selected' : ''}>${esc(s.name)} — ${fmtDist(s.range_km)} (${esc(s.origin_iso)})</option>`).join('')}
        </select>
        ${activeSys ? `<p class="small"><b>${esc(activeSys.category)}</b> · <b>${esc(activeSys.range_class)}</b> · <span class="k-delta ${activeSys.range_basis === 'OFFICIAL' ? 'k-pos' : 'k-warn'}">${esc(activeSys.range_basis)}</span> · ${esc(activeSys.launch_mode)} (${esc(activeSys.source)})</p>` : ''}
      </div>

      <div class="spec-card">
        <span class="k-lbl">2. Choose Launch Point (Preset, Base, or Click Map)</span>
        <select id="mr-launch" aria-label="Select launch site">
          <optgroup label="Strategic Cities &amp; Frontlines">
            ${LAUNCH_PRESETS.map((p, i) => `<option value="p:${i}" ${i === state.launchPresetIdx ? 'selected' : ''}>${esc(p[0])}</option>`).join('')}
          </optgroup>
          <optgroup label="Verified Military Bases (${state.bases.length})">
            ${state.bases.slice(0, 60).map((b, i) => `<option value="b:${i}">${esc(b.properties.name)} (${esc(b.properties.country_iso)})</option>`).join('')}
          </optgroup>
        </select>
        <div class="actions">
          <button type="button" id="mr-place">Place Range Ring</button>
          <button type="button" id="mr-pick" aria-pressed="${state.pickOnMap}">${state.pickOnMap ? 'Click Map Now…' : 'Pick on Map'}</button>
        </div>
      </div>

      <div class="list">
        ${state.placed.map(item => {
          const inReachCaps = CAPITALS.map(([iso, cname, lon, lat]) => [iso, cname, haversineKm(item.lon, item.lat, lon, lat)]).filter(x => x[2] <= item.sys.range_km).sort((a,b) => a[2] - b[2]);
          const inReachCP = state.chokepoints.map(cp => [cp.properties.name, cp.properties.risk, haversineKm(item.lon, item.lat, cp.geometry.coordinates[0], cp.geometry.coordinates[1])]).filter(x => x[2] <= item.sys.range_km).sort((a,b) => a[2] - b[2]);
          const area = Math.round(sphericalAreaKm2(item.sys.range_km)).toLocaleString();
          return `
            <div class="spec-card" style="border-left-color:${item.color}">
              <div class="row"><strong>${esc(item.sys.name)}</strong><span class="k-delta ${item.sys.range_basis === 'OFFICIAL' ? 'k-pos' : 'k-warn'}">${fmtDist(item.sys.range_km)} · ${esc(item.sys.range_basis)}</span></div>
              <p class="small"><b>Launch:</b> ${esc(item.label)} · <b>Area:</b> ${area} km²<br><b>Held by:</b> ${esc(item.sys.operators.join(', '))}</p>
              <details>
                <summary>Reaches ${inReachCaps.length} states &amp; ${inReachCP.length} chokepoints</summary>
                ${inReachCP.length ? `<p class="small"><b>Chokepoints:</b> ${inReachCP.map(x => `${esc(x[0])} (${fmtDist(x[2])})`).join(' · ')}</p>` : ''}
                <p class="small"><b>States:</b> ${inReachCaps.slice(0, 18).map(x => `${esc(x[1])} (${fmtDist(x[2])})`).join(' · ')}${inReachCaps.length > 18 ? ` + ${inReachCaps.length - 18} more` : ''}</p>
              </details>
              <div class="actions">
                <button type="button" data-tog="${item.uid}">${item.visible ? 'Hide' : 'Show'}</button>
                <button type="button" data-rem="${item.uid}">Remove</button>
              </div>
            </div>
          `;
        }).join('') || '<p class="small">No missiles placed yet. Choose a system and launch site—or click <b>Red Sea Compare</b> for an instant multi-actor range overlay.</p>'}
      </div>
    `;

    node.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { state.unit = b.dataset.u; syncMap(); renderDrawer(node); });
    $('mr-origin').onchange = e => { state.filterOrigin = e.target.value; renderDrawer(node); };
    $('mr-sys').onchange = e => { state.selectedSysId = e.target.value; renderDrawer(node); };
    $('mr-place').onclick = () => {
      const val = $('mr-launch').value;
      if (val.startsWith('p:')) {
        const idx = Number(val.slice(2));
        state.launchPresetIdx = idx;
        const p = LAUNCH_PRESETS[idx];
        placeSelected(p[0], p[1], p[2]);
      } else if (val.startsWith('b:')) {
        const b = state.bases[Number(val.slice(2))];
        if (b) placeSelected(b.properties.name, b.geometry.coordinates[0], b.geometry.coordinates[1]);
      }
    };
    $('mr-pick').onclick = () => {
      state.pickOnMap = !state.pickOnMap;
      const m = hook.getMap?.();
      if (m) m.getCanvas().style.cursor = state.pickOnMap ? 'crosshair' : '';
      renderDrawer(node);
    };
    $('mr-clear').onclick = () => { state.placed = []; syncMap(); renderDrawer(node); };
    $('mr-preset-rs').onclick = () => {
      state.placed = [];
      const add = (id, lbl, lon, lat) => { const s = state.systems.find(x => x.id === id); if (s) state.placed.push({ uid: id + Date.now() + Math.random(), sys: s, label: lbl, lon, lat, color: RING_COLORS[state.placed.length % RING_COLORS.length], visible: true }); };
      add('yem-palestine-2', 'Sanaa, Yemen', 44.207, 15.369);
      add('irn-khorramshahr-4', 'Bandar Abbas, Iran', 56.266, 27.183);
      add('yem-asef', 'Hodeidah Coast, Yemen', 42.954, 14.798);
      syncMap();
      hook.getMap?.()?.flyTo({ center: [44.0, 19.5], zoom: 3.6, duration: 900 });
      renderDrawer(node);
    };
    $('mr-preset-bs').onclick = () => {
      state.placed = [];
      const add = (id, lbl, lon, lat) => { const s = state.systems.find(x => x.id === id); if (s) state.placed.push({ uid: id + Date.now() + Math.random(), sys: s, label: lbl, lon, lat, color: RING_COLORS[state.placed.length % RING_COLORS.length], visible: true }); };
      add('rus-kalibr', 'Sevastopol / Black Sea', 33.525, 44.616);
      add('ukr-long-neptune', 'Odesa / Southern Ukraine', 30.742, 46.494);
      add('usa-jassm-er', 'Mihail Kogălniceanu (NATO)', 28.488, 44.362);
      syncMap();
      hook.getMap?.()?.flyTo({ center: [31.5, 46.5], zoom: 4.0, duration: 900 });
      renderDrawer(node);
    };
    node.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => {
      const it = state.placed.find(x => x.uid === b.dataset.tog);
      if (it) it.visible = !it.visible;
      syncMap(); renderDrawer(node);
    });
    node.querySelectorAll('[data-rem]').forEach(b => b.onclick = () => {
      state.placed = state.placed.filter(x => x.uid !== b.dataset.rem);
      syncMap(); renderDrawer(node);
    });
  };

  const openMissileDrawer = () => {
    const drawer = $('drawer'), body = $('bodyPanel'), title = $('panelName');
    if (!drawer || !body || !title) return;
    if (!drawer.hidden && title.textContent === 'World Missile Range Simulator') { drawer.hidden = true; return; }
    drawer.style.cssText = '';
    title.textContent = 'World Missile Range Simulator';
    drawer.hidden = false;
    drawer.scrollTop = 0;
    renderDrawer(body);
  };

  const mountControls = () => {
    const bar = $('workbar');
    if (!bar || $('mr-sim-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'mr-sim-btn';
    btn.type = 'button';
    btn.textContent = 'Missiles';
    btn.title = 'World Missile & UAV Geodesic Range Ring Simulator (3D Globe & 2D Flat)';
    btn.onclick = openMissileDrawer;
    const anchor = $('sw-watch-btn') || $('gl-atlas-btn') || $('alerts');
    if (anchor) anchor.after(btn); else bar.append(btn);
  };

  const boot = () => {
    mountControls();
    loadData();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { state, open: openMissileDrawer, sync: syncMap };
})();
