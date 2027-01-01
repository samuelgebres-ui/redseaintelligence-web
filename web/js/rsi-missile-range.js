'use strict';
/* Red Sea Intelligence — Full-Spectrum Geodesic Weapons Range Simulator (Zero-CSS-Budget)
 * Covers 140+ systems across ALL echelons: Tactical (<50 km), Operational (50-300 km),
 * Short-Range Strategic (300-1,000 km), Medium (1,000-3,000 km), Intermediate (3,000-5,500 km), ICBM (>5,500 km).
 * Features: Weapon-type filter (Ballistic, Cruise/ASCM, UAV/Loitering, Artillery/MLRS, Air Defense SAM, Maritime USV),
 * searchable ALL 175 military bases + 17 strategic presets + click-anywhere launch,
 * antimeridian-safe geodesic rings, km/mi/nm switcher, and instant Red Sea Tactical / Strategic / Black Sea presets.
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
    ['Bab el-Mandab / Mayyun', 43.421, 12.656],
    ['Asmara, Eritrea', 38.925, 15.323],
    ['Massawa, Eritrea', 39.471, 15.612],
    ['Assab, Eritrea', 42.645, 13.072],
    ['Port Sudan, Sudan', 37.216, 19.615],
    ['Addis Ababa / Bishoftu, Ethiopia', 39.009, 8.713],
    ['Djibouti / Chabelley', 43.063, 11.520],
    ['Mogadishu / Baledogle, Somalia', 44.795, 2.667],
    ['Bandar Abbas, Iran', 56.266, 27.183],
    ['Riyadh, Saudi Arabia', 46.675, 24.714],
    ['Cairo, Egypt', 31.236, 30.044],
    ['Tel Aviv / Negev, Israel', 34.782, 32.085],
    ['Sevastopol / Crimea', 33.525, 44.616],
    ['Kaliningrad, Russia', 20.452, 54.710],
    ['Kyiv, Ukraine', 30.523, 50.450],
  ];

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
    placed: [],
    unit: 'km',
    filterOrigin: 'ALL',
    filterGroup: 'all',
    baseQuery: '',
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
      const lon2 = lon1 + Math.atan2(Math.sin(brng) * Math.sin(ang) * Math.cos(lat1), Math.cos(ang) - Math.sin(lat1) * Math.sin(lat2));
      const dLon = ((toDeg(lon2) + 540) % 360) - 180;
      coords.push([Number(dLon.toFixed(4)), Number(toDeg(lat2).toFixed(4))]);
    }
    return coords;
  };

  const splitAntimeridianLines = coords => {
    const segs = [];
    let cur = [coords[0]];
    for (let i = 1; i < coords.length; i++) {
      if (Math.abs(coords[i][0] - coords[i - 1][0]) > 180) {
        if (cur.length > 1) segs.push(cur);
        cur = [coords[i]];
      } else {
        cur.push(coords[i]);
      }
    }
    if (cur.length > 1) segs.push(cur);
    return segs;
  };

  const fmtDist = km => {
    const val = state.unit === 'mi' ? km * 0.621371 : state.unit === 'nm' ? km * 0.539957 : km;
    const u = state.unit === 'mi' ? 'mi' : state.unit === 'nm' ? 'nm' : 'km';
    return `${val < 20 ? val.toFixed(1) : Math.round(val).toLocaleString()} ${u}`;
  };

  const sphericalAreaKm2 = km => 2 * Math.PI * EARTH_KM * EARTH_KM * (1 - Math.cos(Math.min(km / EARTH_KM, Math.PI)));

  const loadData = async () => {
    const get = async p => { try { const r = await fetch('/' + p, { credentials: 'omit' }); return r.ok ? await r.json() : null; } catch { return null; } };
    const [m, b, c] = await Promise.all([
      get('data/v1/geo/missile-systems.json'),
      get('data/v1/geo/orbat-bases.geojson'),
      get('data/v1/geo/maritime-chokepoints.geojson'),
    ]);
    state.systems = m?.systems || [];
    state.bases = (b?.features || []).slice().sort((a, z) =>
      String(a.properties.country_iso).localeCompare(String(z.properties.country_iso)) ||
      String(a.properties.name).localeCompare(String(z.properties.name))
    );
    state.chokepoints = c?.features || [];
  };

  const buildGeo = () => {
    const polys = [], lines = [], pts = [];
    for (const item of state.placed) {
      if (!item.visible) continue;
      const ring = geodesicRingCoords(item.lon, item.lat, item.sys.range_km);
      const crossesDateLine = ring.some((pt, i) => i > 0 && Math.abs(pt[0] - ring[i - 1][0]) > 180);
      if (!crossesDateLine) {
        polys.push({ type: 'Feature', properties: { uid: item.uid, name: item.sys.name, color: item.color }, geometry: { type: 'Polygon', coordinates: [ring] } });
      }
      for (const seg of splitAntimeridianLines(ring)) {
        lines.push({ type: 'Feature', properties: { uid: item.uid, name: item.sys.name, color: item.color }, geometry: { type: 'LineString', coordinates: seg } });
      }
      pts.push({ type: 'Feature', properties: { uid: item.uid, name: `${item.sys.name} (${item.label})`, color: item.color }, geometry: { type: 'Point', coordinates: [item.lon, item.lat] } });
    }
    return {
      fills: { type: 'FeatureCollection', features: polys },
      lines: { type: 'FeatureCollection', features: lines },
      origins: { type: 'FeatureCollection', features: pts },
    };
  };

  const ensureLayers = m => {
    if (!m || !m.isStyleLoaded()) return false;
    const geo = buildGeo();
    if (!m.getSource('rsi-missile-fills')) {
      m.addSource('rsi-missile-fills', { type: 'geojson', data: geo.fills });
      m.addLayer({ id: 'lyr-rsi-missile-fill', type: 'fill', source: 'rsi-missile-fills', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.13 } });
    }
    if (!m.getSource('rsi-missile-lines')) {
      m.addSource('rsi-missile-lines', { type: 'geojson', data: geo.lines });
      m.addLayer({ id: 'lyr-rsi-missile-line', type: 'line', source: 'rsi-missile-lines', paint: { 'line-color': ['get', 'color'], 'line-width': 2.2, 'line-opacity': 0.92 } });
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
    m.getSource('rsi-missile-fills')?.setData(geo.fills);
    m.getSource('rsi-missile-lines')?.setData(geo.lines);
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
    if (body && $('panelName')?.textContent === 'Weapons & Missile Range Simulator') renderDrawer(body);
  };

  const renderDrawer = node => {
    const origins = ['ALL', ...new Set(state.systems.map(s => s.origin_iso))].sort();
    const filtered = state.systems.filter(s =>
      (state.filterOrigin === 'ALL' || s.origin_iso === state.filterOrigin) &&
      (state.filterGroup === 'all' || s.weapon_group === state.filterGroup)
    );
    if (filtered.length && !filtered.some(s => s.id === state.selectedSysId)) state.selectedSysId = filtered[0].id;
    const activeSys = filtered.find(s => s.id === state.selectedSysId) || filtered[0];
    const q = state.baseQuery.trim().toLowerCase();
    const matchingBases = state.bases.filter(b => !q || `${b.properties.name} ${b.properties.country_iso} ${b.properties.operator_label || ''}`.toLowerCase().includes(q));

    node.innerHTML = `
      <div class="spec-card">
        <div class="row"><span class="k-lbl">Executive Range Simulator (How It Works)</span><span class="l-cnt">${state.systems.length} Systems</span></div>
        <p class="small">Select any missile, drone, artillery, or air-defense system and launch point (or click a 1-click theater preset below) to project its true spherical strike/defense envelope and see every country &amp; maritime chokepoint within reach.</p>
        <div class="seg-toggle">
          ${[['km','km'],['mi','miles'],['nm','nautical mi']].map(([u,l]) => `<button type="button" data-u="${u}" aria-pressed="${state.unit === u}">${l}</button>`).join('')}
        </div>
        <div class="filter-pills">
          <button type="button" id="mr-p-rs-tac">Bab el-Mandab Tactical</button>
          <button type="button" id="mr-p-rs-str">Red Sea Strategic</button>
          <button type="button" id="mr-p-horn">Horn 11 Air/Artillery</button>
          <button type="button" id="mr-p-bs">Black Sea</button>
          <button type="button" id="mr-clear">Clear (${state.placed.length})</button>
        </div>
      </div>

      <div class="spec-card">
        <span class="k-lbl">1. Filter Weapon Type &amp; Country</span>
        <div class="filter-pills">
          ${[['all','All'],['ballistic','Ballistic'],['cruise_ascm','Cruise/ASCM'],['uav_loitering','UAV/Drone'],['artillery_mlrs','Artillery/MLRS'],['air_defense','Air Defense'],['maritime_usv','USV']].map(([g,l]) =>
            `<button type="button" data-wg="${g}" aria-pressed="${state.filterGroup === g}">${l}</button>`).join('')}
        </div>
        <select id="mr-origin" aria-label="Filter by country">
          ${origins.map(o => `<option value="${esc(o)}" ${o === state.filterOrigin ? 'selected' : ''}>${o === 'ALL' ? 'All Countries (' + state.systems.length + ')' : o}</option>`).join('')}
        </select>
        <select id="mr-sys" aria-label="Select weapon system">
          ${filtered.map(s => `<option value="${esc(s.id)}" ${s.id === state.selectedSysId ? 'selected' : ''}>${esc(s.name)} — ${fmtDist(s.range_km)} (${esc(s.origin_iso)})</option>`).join('')}
        </select>
        ${activeSys ? `<p class="small"><b>${esc(activeSys.category)}</b> · <b>${esc(activeSys.range_class)}</b> · <span class="k-delta ${activeSys.range_basis === 'OFFICIAL' ? 'k-pos' : 'k-warn'}">${esc(activeSys.range_basis)}</span> · ${esc(activeSys.launch_mode)} (${esc(activeSys.source)})</p>` : ''}
      </div>

      <div class="spec-card">
        <span class="k-lbl">2. Launch Site (17 Presets, All ${state.bases.length} Bases, or Map Click)</span>
        <input type="search" id="mr-base-q" value="${esc(state.baseQuery)}" placeholder="Search all ${state.bases.length} bases (e.g. Assab, Port Sudan, Rota)..." aria-label="Search bases">
        <select id="mr-launch" aria-label="Select launch site">
          ${!q ? `<optgroup label="Strategic Cities &amp; Frontlines">${LAUNCH_PRESETS.map((p, i) => `<option value="p:${i}" ${i === state.launchPresetIdx ? 'selected' : ''}>${esc(p[0])}</option>`).join('')}</optgroup>` : ''}
          <optgroup label="Verified Military Bases (${matchingBases.length})">
            ${matchingBases.map(b => {
              const idx = state.bases.indexOf(b);
              return `<option value="b:${idx}">${esc(b.properties.country_iso)} · ${esc(b.properties.name)}</option>`;
            }).join('')}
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
              <p class="small"><b>Launch:</b> ${esc(item.label)} · <b>Echelon:</b> ${esc(item.sys.range_class)}<br><b>Area:</b> ${area} km² · <b>Held by:</b> ${esc(item.sys.operators.join(', '))}</p>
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
        }).join('') || '<p class="small">No rings placed yet. Try <b>Bab el-Mandab Tactical</b>, <b>Red Sea Strategic</b>, or <b>Horn 11 Air/Artillery</b> for instant comparisons.</p>'}
      </div>
    `;

    node.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { state.unit = b.dataset.u; syncMap(); renderDrawer(node); });
    node.querySelectorAll('[data-wg]').forEach(b => b.onclick = () => { state.filterGroup = b.dataset.wg; renderDrawer(node); });
    $('mr-origin').onchange = e => { state.filterOrigin = e.target.value; renderDrawer(node); };
    $('mr-sys').onchange = e => { state.selectedSysId = e.target.value; renderDrawer(node); };
    $('mr-base-q').oninput = e => { state.baseQuery = e.target.value; renderDrawer(node); $('mr-base-q')?.focus(); };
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

    const runPreset = (list, center, zoom) => {
      state.placed = [];
      for (const [id, lbl, lon, lat] of list) {
        const s = state.systems.find(x => x.id === id);
        if (s) state.placed.push({ uid: id + Date.now() + Math.random(), sys: s, label: lbl, lon, lat, color: RING_COLORS[state.placed.length % RING_COLORS.length], visible: true });
      }
      syncMap();
      hook.getMap?.()?.flyTo({ center, zoom, duration: 900 });
      renderDrawer(node);
    };

    $('mr-p-rs-tac').onclick = () => runPreset([
      ['yem-al-mandab-2', 'Hodeidah Coast, Yemen', 42.954, 14.798],
      ['yem-toofan-usv', 'Al-Hudaydah Littoral', 42.939, 14.841],
      ['dji-sm6-naval', 'Bab el-Mandab Coalition Patrol', 43.330, 12.580],
      ['eri-p15-termit', 'Assab Littoral Station (EDF)', 42.645, 13.072],
    ], [43.0, 13.8], 5.8);

    $('mr-p-rs-str').onclick = () => runPreset([
      ['yem-palestine-2', 'Sanaa, Yemen', 44.207, 15.369],
      ['irn-khorramshahr-4', 'Bandar Abbas, Iran', 56.266, 27.183],
      ['sau-df21', 'Riyadh / Al-Sulayyil, KSA', 46.675, 24.714],
    ], [44.0, 19.5], 3.6);

    $('mr-p-horn').onclick = () => runPreset([
      ['eth-ar2-phl03', 'Bahir Dar / Northern Corridor', 37.322, 11.608],
      ['eth-tmid-0014', 'Harar Meda Air Base', 39.009, 8.713],
      ['eri-s75-dvina', 'Asmara Air Defense (EDF)', 38.911, 15.292],
      ['sdn-ws2-mlrs', 'Port Sudan / Eastern Corridor', 37.224, 19.658],
    ], [39.0, 13.5], 4.8);

    $('mr-p-bs').onclick = () => runPreset([
      ['rus-kalibr', 'Sevastopol / Black Sea', 33.525, 44.616],
      ['ukr-long-neptune', 'Odesa / Southern Ukraine', 30.742, 46.494],
      ['ukr-magura-v5', 'Odesa Naval USV', 30.742, 46.494],
      ['usa-jassm-er', 'Mihail Kogălniceanu (NATO)', 28.488, 44.362],
    ], [31.5, 46.5], 4.2);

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
    if (!drawer.hidden && title.textContent === 'Weapons & Missile Range Simulator') { drawer.hidden = true; return; }
    drawer.style.cssText = '';
    title.textContent = 'Weapons & Missile Range Simulator';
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
    btn.textContent = 'Weapons';
    btn.title = 'Full-Spectrum Weapons, Artillery, SAM, UAV & Missile Range Simulator';
    btn.onclick = openMissileDrawer;
    const anchor = $('sw-watch-btn') || $('gl-atlas-btn') || $('alerts');
    if (anchor) anchor.after(btn); else bar.append(btn);
  };

  const boot = () => { mountControls(); loadData(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { state, open: openMissileDrawer, sync: syncMap };
})();
