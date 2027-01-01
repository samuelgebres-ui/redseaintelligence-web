'use strict';
/* Red Sea Intelligence — Sprint 4+6+7 Afro-Eurasia & Europe Maximalist UX Module (Zero-CSS-Budget Standalone)
 * Adds: Color By (De Facto / Sovereign / Ruling Party / Wars & Fronts), 76-country Regime & War Dossier,
 * 414-polygon Afro-Eurasia & Europe Control Overlay, 175 Domestic/Foreign Military Bases,
 * 62 Natural Resources & Critical Minerals sites (Oil/Gas, Cobalt/Copper, REE, Gold/Diamonds, Potash/Uranium/Lithium, Renewables),
 * Sociological Afro-Eurasia Refugee Hubs & Displacement Corridors, Commercial vs. Military Flight & Ship Classifier,
 * and Night Vision (NVG) tactical filter.
 */
window.RSIGroundline = (() => {
  const hook = window.RSI_DECK_HOOK;
  if (!hook) return {};
  const $ = id => document.getElementById(id);
  const esc = hook.esc || (s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const state = {
    colorBy: 'defacto',       // 'defacto' | 'sovereign' | 'regime' | 'wars'
    showExtended: true,       // 414-polygon Afro-Eurasia & Europe control overlay
    showDomBases: true,       // 123 domestic military bases
    showFgnBases: true,       // 52 foreign military bases
    showResources: true,      // 62 natural resources & critical minerals
    resourceCat: 'all',       // 'all' | 'oil_gas' | 'cobalt_copper' | 'rare_earths' | 'gold_diamonds' | 'strategic_minerals' | 'renewables'
    showSocGlobal: true,      // 16 hubs + 8 sociological corridors
    flightClass: 'all',       // 'all' | 'commercial' | 'military' | 'off'
    shipClass: 'all',         // 'all' | 'commercial' | 'naval' | 'off'
    nightVision: false,       // tactical NVG canvas filter
    activeWarId: '',
    selectedIso: 'ERI',
    regimes: null,
    extendedGeo: null,
    basesGeo: null,
    resourcesGeo: null,
    socGeo: null,
    flightsGeo: null,
    shipsGeo: null,
    installedMap: null,
    popup: null,
  };

  const MIL_CALLSIGN_RX = /^(RCH|CNV|RRR|IAM|CTM|GAF|NAF|EAF|TUAF|FORTE|LAGR|NCHO|NATO|UAEAF|QAF|BAF|RFF|PLF|ROF|HUF|SVK|BAF|MMF|SPAR|SAM|EXEC|PAT|DUKE|JAKE|HOMER|BART|CFC|ASY|KIWI|FNY|FAF|ASY|SHF|SNOOP|EVAC|PACK|GOLD|CLEAN|BLUE|TIGER|VIPER|HAWK|REAPER|DRONE)/i;
  const NAVAL_SHIP_RX = /\b(USS|HMS|FS |ITS |INS |BNS |FGS |SPS |HMCS|ORP |TCG |RFS |USNS|NAVY|WARSHIP|FRIGATE|DESTROYER|CORVETTE|PATROL|COAST GUARD|CG |AUXILIARY|AMPHIBIOUS)\b/i;

  const classifyFlight = f => {
    const p = f.properties || {};
    const cs = String(p.callsign || p.name || p.flight || '').trim();
    const isMil = Boolean(p.military || p.is_military || /mil|airlift|isr|tanker|awacs|uav|force/i.test(String(p.category || p.kind || p.operator || '')) || MIL_CALLSIGN_RX.test(cs));
    return isMil ? 'military' : 'commercial';
  };

  const classifyShip = f => {
    const p = f.properties || {};
    const name = String(p.name || p.vessel_name || p.shipname || '');
    const st = Number(p.ship_type || p.type_code || 0);
    const kind = String(p.vessel_type || p.kind || p.category || '');
    const isNaval = Boolean(p.military || p.is_naval || st === 35 || st === 55 || /naval|warship|military|coast guard|patrol|gov/i.test(kind) || NAVAL_SHIP_RX.test(name));
    return isNaval ? 'naval' : 'commercial';
  };

  const loadJson = async path => {
    try {
      const r = await fetch('/' + path, { credentials: 'omit' });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  };

  const initData = async () => {
    const [reg, ext, bases, res, soc, flt, shp] = await Promise.all([
      loadJson('data/v1/geo/country-regimes.json'),
      loadJson('data/v1/geo/extended-control-afro-eurasia.geojson'),
      loadJson('data/v1/geo/orbat-bases.geojson'),
      loadJson('data/v1/geo/natural-resources.geojson'),
      loadJson('data/v1/geo/sociological-afro-eurasia.geojson'),
      loadJson('data/v1/live/flights-live.geojson'),
      loadJson('data/v1/live/ships-live.geojson'),
    ]);
    state.regimes = reg;
    state.extendedGeo = ext;
    state.basesGeo = bases;
    state.resourcesGeo = res;
    state.socGeo = soc;
    state.flightsGeo = flt;
    state.shipsGeo = shp;
    syncLayers();
  };

  const buildBasesFiltered = () => ({
    type: 'FeatureCollection',
    features: (state.basesGeo?.features || []).filter(f => {
      const bt = f.properties?.base_type || 'domestic';
      return (bt === 'domestic' && state.showDomBases) || (bt === 'foreign' && state.showFgnBases);
    }),
  });

  const buildResourcesFiltered = () => ({
    type: 'FeatureCollection',
    features: state.showResources
      ? (state.resourcesGeo?.features || []).filter(f => state.resourceCat === 'all' || f.properties?.category === state.resourceCat)
      : [],
  });

  const buildFlightsClassified = () => ({
    type: 'FeatureCollection',
    features: state.flightClass === 'off' ? [] : (state.flightsGeo?.features || []).map(f => {
      const cls = classifyFlight(f);
      return { ...f, properties: { ...(f.properties || {}), _fclass: cls } };
    }).filter(f => state.flightClass === 'all' || f.properties._fclass === state.flightClass),
  });

  const buildShipsClassified = () => ({
    type: 'FeatureCollection',
    features: state.shipClass === 'off' ? [] : (state.shipsGeo?.features || []).map(f => {
      const cls = classifyShip(f);
      return { ...f, properties: { ...(f.properties || {}), _sclass: cls } };
    }).filter(f => state.shipClass === 'all' || f.properties._sclass === state.shipClass),
  });

  const buildExtendedStyled = () => {
    if (!state.extendedGeo) return { type: 'FeatureCollection', features: [] };
    const reg = state.regimes;
    const palette = reg?.regime_palette || {};
    const countries = reg?.countries || {};
    const activeWar = state.activeWarId && reg?.active_wars?.find(w => w.id === state.activeWarId);
    const warSet = new Set(activeWar ? activeWar.countries : []);
    const extSet = new Set(activeWar ? activeWar.external_links : []);

    return {
      type: 'FeatureCollection',
      features: (state.extendedGeo.features || []).map(f => {
        const p = f.properties || {};
        const iso = p.country_iso || '';
        let fill = p.color || '#64748B';
        let opacity = 0.26;
        if (state.colorBy === 'regime' && countries[iso]) {
          fill = palette[countries[iso].regime_type] || '#64748B';
          opacity = 0.36;
        } else if (state.colorBy === 'wars') {
          if (activeWar) {
            if (warSet.has(iso)) { fill = '#EF4444'; opacity = 0.45; }
            else if (extSet.has(iso)) { fill = '#F59E0B'; opacity = 0.28; }
            else { fill = '#334155'; opacity = 0.08; }
          } else {
            const inAnyWar = (countries[iso]?.active_wars || []).length > 0;
            fill = inAnyWar ? '#EF4444' : '#334155';
            opacity = inAnyWar ? 0.34 : 0.08;
          }
        } else if (state.colorBy === 'sovereign') {
          opacity = 0.0;
        }
        return { ...f, properties: { ...p, _fill: fill, _op: opacity } };
      }),
    };
  };

  const installOnMap = m => {
    if (!m || state.installedMap === m) return;
    if (!m.isStyleLoaded()) { m.once('idle', () => installOnMap(m)); return; }
    state.installedMap = m;
    const before = m.getLayer('lyr-events-verified') ? 'lyr-events-verified' : undefined;

    if (!m.getSource('rsi-ext-control')) {
      m.addSource('rsi-ext-control', { type: 'geojson', data: buildExtendedStyled() });
      m.addLayer({ id: 'lyr-rsi-ext-fill', type: 'fill', source: 'rsi-ext-control', paint: { 'fill-color': ['get', '_fill'], 'fill-opacity': ['get', '_op'] } }, before);
      m.addLayer({ id: 'lyr-rsi-ext-line', type: 'line', source: 'rsi-ext-control', paint: { 'line-color': ['get', '_fill'], 'line-width': 1.0, 'line-opacity': 0.5 } }, before);
    }

    if (!m.getSource('rsi-soc-global')) {
      m.addSource('rsi-soc-global', { type: 'geojson', data: state.socGeo || { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'lyr-rsi-soc-corridors', type: 'line', source: 'rsi-soc-global', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': '#2DD4BF', 'line-width': 2.2, 'line-opacity': 0.65, 'line-dasharray': [4, 2] } }, before);
      m.addLayer({ id: 'lyr-rsi-soc-hubs', type: 'circle', source: 'rsi-soc-global', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 5.5, 'circle-color': '#2DD4BF', 'circle-stroke-width': 1.4, 'circle-stroke-color': '#0B0F14', 'circle-opacity': 0.85 } });
    }

    if (!m.getSource('rsi-resources')) {
      m.addSource('rsi-resources', { type: 'geojson', data: buildResourcesFiltered() });
      m.addLayer({ id: 'lyr-rsi-resources', type: 'circle', source: 'rsi-resources', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 3.6, 7, 6.8], 'circle-color': ['get', 'color'], 'circle-stroke-width': 1.3, 'circle-stroke-color': '#F8FAFC', 'circle-opacity': 0.9 } });
    }

    if (!m.getSource('rsi-bases-175')) {
      m.addSource('rsi-bases-175', { type: 'geojson', data: buildBasesFiltered() });
      m.addLayer({ id: 'lyr-rsi-bases-175', type: 'circle', source: 'rsi-bases-175', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 3.0, 7, 6.0], 'circle-color': ['match', ['get', 'base_type'], 'foreign', '#F59E0B', '#38BDF8'], 'circle-stroke-width': 1.2, 'circle-stroke-color': '#0B0F14', 'circle-opacity': 0.9 } });
    }

    if (!m.getSource('rsi-flights-cls')) {
      m.addSource('rsi-flights-cls', { type: 'geojson', data: buildFlightsClassified() });
      m.addLayer({ id: 'lyr-rsi-flights-cls', type: 'circle', source: 'rsi-flights-cls', paint: { 'circle-radius': 4.2, 'circle-color': ['match', ['get', '_fclass'], 'military', '#EF4444', '#38BDF8'], 'circle-stroke-width': 1, 'circle-stroke-color': '#0B0F14', 'circle-opacity': 0.85 } });
    }

    if (!m.getSource('rsi-ships-cls')) {
      m.addSource('rsi-ships-cls', { type: 'geojson', data: buildShipsClassified() });
      m.addLayer({ id: 'lyr-rsi-ships-cls', type: 'circle', source: 'rsi-ships-cls', paint: { 'circle-radius': 3.6, 'circle-color': ['match', ['get', '_sclass'], 'naval', '#F59E0B', '#2DD4BF'], 'circle-stroke-width': 1, 'circle-stroke-color': '#0B0F14', 'circle-opacity': 0.82 } });
    }

    const showPop = (lngLat, html) => {
      state.popup?.remove();
      state.popup = new maplibregl.Popup({ maxWidth: '320px' }).setLngLat(lngLat).setHTML(html).addTo(m);
    };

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
      showPop(e.lngLat, `<strong>${esc(p.callsign || p.name || 'Aircraft')}</strong><p class="small"><b>Class:</b> ${p._fclass === 'military' ? 'MILITARY / AIRLIFT / ISR' : 'COMMERCIAL AVIATION'} · <b>Origin:</b> ${esc(p.origin_country || p.country_iso || 'N/A')}</p>`);
    });
    m.on('click', 'lyr-rsi-ships-cls', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      showPop(e.lngLat, `<strong>${esc(p.name || p.vessel_name || 'Vessel')}</strong><p class="small"><b>Class:</b> ${p._sclass === 'naval' ? 'NAVAL / GOV / PATROL' : 'COMMERCIAL MARITIME'} · <b>Flag/Type:</b> ${esc(p.vessel_type || p.kind || 'AIS Track')}</p>`);
    });
    m.on('click', 'lyr-rsi-ext-fill', e => {
      const p = e.features?.[0]?.properties; if (!p) return;
      const iso = p.country_iso || '';
      const c = state.regimes?.countries?.[iso];
      if (iso && c) state.selectedIso = iso;
      showPop(e.lngLat, `<strong>${esc(p.name)} (${esc(iso)})</strong><p class="small"><b>Control:</b> ${esc(p.actor_label)}<br><b>Area:</b> ${Number(p.area_km2 || 0).toLocaleString()} km² · <b>Status:</b> ${esc(p.corroboration_status)}<br><b>Source:</b> ${esc(p.source)}</p>${c ? `<p class="small"><b>Ruling Party:</b> ${esc(c.ruling_party)} · <b>Leader:</b> ${esc(c.leader)}</p>` : ''}`);
    });
  };

  const syncLayers = () => {
    const m = hook.getMap?.();
    if (!m) return;
    if (state.installedMap !== m) installOnMap(m);
    if (m.getSource('rsi-ext-control')) {
      m.getSource('rsi-ext-control').setData(buildExtendedStyled());
      const vis = state.showExtended && state.colorBy !== 'sovereign' ? 'visible' : 'none';
      if (m.getLayer('lyr-rsi-ext-fill')) m.setLayoutProperty('lyr-rsi-ext-fill', 'visibility', vis);
      if (m.getLayer('lyr-rsi-ext-line')) m.setLayoutProperty('lyr-rsi-ext-line', 'visibility', vis);
    }
    if (m.getSource('rsi-bases-175')) {
      m.getSource('rsi-bases-175').setData(buildBasesFiltered());
      if (m.getLayer('lyr-rsi-bases-175')) m.setLayoutProperty('lyr-rsi-bases-175', 'visibility', (state.showDomBases || state.showFgnBases) ? 'visible' : 'none');
    }
    if (m.getSource('rsi-resources')) {
      m.getSource('rsi-resources').setData(buildResourcesFiltered());
      if (m.getLayer('lyr-rsi-resources')) m.setLayoutProperty('lyr-rsi-resources', 'visibility', state.showResources ? 'visible' : 'none');
    }
    if (m.getSource('rsi-soc-global')) {
      const sVis = state.showSocGlobal ? 'visible' : 'none';
      if (m.getLayer('lyr-rsi-soc-corridors')) m.setLayoutProperty('lyr-rsi-soc-corridors', 'visibility', sVis);
      if (m.getLayer('lyr-rsi-soc-hubs')) m.setLayoutProperty('lyr-rsi-soc-hubs', 'visibility', sVis);
    }
    if (m.getSource('rsi-flights-cls')) {
      m.getSource('rsi-flights-cls').setData(buildFlightsClassified());
      if (m.getLayer('lyr-rsi-flights-cls')) m.setLayoutProperty('lyr-rsi-flights-cls', 'visibility', state.flightClass === 'off' ? 'none' : 'visible');
    }
    if (m.getSource('rsi-ships-cls')) {
      m.getSource('rsi-ships-cls').setData(buildShipsClassified());
      if (m.getLayer('lyr-rsi-ships-cls')) m.setLayoutProperty('lyr-rsi-ships-cls', 'visibility', state.shipClass === 'off' ? 'none' : 'visible');
    }
    const mapEl = $('map');
    if (mapEl) mapEl.style.filter = state.nightVision ? 'sepia(100%) hue-rotate(75deg) saturate(260%) contrast(1.12) brightness(0.9)' : '';
    if (window.RSI_V2?.state) {
      if (state.colorBy === 'sovereign') window.RSI_V2.state.controlMode = 'sovereign';
      else if (state.colorBy === 'defacto') window.RSI_V2.state.controlMode = 'defacto';
    }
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

    node.innerHTML = `
      <div class="spec-card">
        <span class="k-lbl">Color Countries &amp; Control By</span>
        <div class="seg-toggle">
          ${[['defacto','De Facto'],['sovereign','Sovereign'],['regime','Ruling Party'],['wars','Wars & Fronts']].map(([k,l]) =>
            `<button type="button" data-cb="${k}" aria-pressed="${state.colorBy === k}">${l}</button>`).join('')}
        </div>
      </div>

      <div class="spec-card">
        <span class="k-lbl">Afro-Eurasia &amp; Europe Tactical Layers</span>
        <div class="layer-row"><label><input type="checkbox" id="gl-ext" ${state.showExtended ? 'checked' : ''}><span>Extended Polygons (46 States)</span></label><span class="l-cnt">${state.extendedGeo?.features?.length || 0}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-dom" ${state.showDomBases ? 'checked' : ''}><span>Domestic Military Bases</span></label><span class="l-cnt">${domCount}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-fgn" ${state.showFgnBases ? 'checked' : ''}><span>Foreign Military Bases</span></label><span class="l-cnt">${fgnCount}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-res" ${state.showResources ? 'checked' : ''}><span>Natural Resources &amp; Critical Minerals</span></label><span class="l-cnt">${state.resourcesGeo?.features?.length || 0}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-soc" ${state.showSocGlobal ? 'checked' : ''}><span>Sociological Hubs &amp; Corridors</span></label><span class="l-cnt">${state.socGeo?.features?.length || 0}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-nvg" ${state.nightVision ? 'checked' : ''}><span>Night Vision (NVG) Tactical Filter</span></label><span class="l-cnt">STYLE</span></div>
      </div>

      <div class="spec-card">
        <span class="k-lbl">Natural Resources &amp; Critical Minerals Filter</span>
        <div class="filter-pills">
          ${[['all','All'],['oil_gas','Oil/Gas'],['cobalt_copper','Cobalt/Cu'],['rare_earths','Rare Earths'],['gold_diamonds','Gold/Diam'],['strategic_minerals','Potash/U/Li'],['renewables','Renewables']].map(([k,l]) =>
            `<button type="button" data-rc="${k}" aria-pressed="${state.resourceCat === k}">${l}</button>`).join('')}
        </div>
      </div>

      <div class="spec-card">
        <span class="k-lbl">Live Flights &amp; Maritime Split (Commercial vs. Military)</span>
        <p class="small">Flights: ${flts.length} live (${milFlts} military/ISR) · Ships: ${shps.length} live (${navShps} naval/gov)</p>
        <div class="filter-pills">
          ${[['all','All Air'],['commercial','Comm Air'],['military','Mil/ISR Air'],['off','Hide Air']].map(([k,l]) =>
            `<button type="button" data-fc="${k}" aria-pressed="${state.flightClass === k}">${l}</button>`).join('')}
        </div>
        <div class="filter-pills">
          ${[['all','All Sea'],['commercial','Comm Sea'],['naval','Naval/Gov'],['off','Hide Sea']].map(([k,l]) =>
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
        })() : '<p class="small">Select a theater to highlight primary belligerent zones (red) and external power links (amber).</p>'}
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

    node.querySelectorAll('[data-cb]').forEach(b => b.onclick = () => { state.colorBy = b.dataset.cb; syncLayers(); hook.paint?.(); renderDrawer(node); });
    node.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => { state.resourceCat = b.dataset.rc; state.showResources = true; syncLayers(); renderDrawer(node); });
    node.querySelectorAll('[data-fc]').forEach(b => b.onclick = () => { state.flightClass = b.dataset.fc; syncLayers(); renderDrawer(node); });
    node.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { state.shipClass = b.dataset.sc; syncLayers(); renderDrawer(node); });
    $('gl-ext').onchange = e => { state.showExtended = e.target.checked; syncLayers(); };
    $('gl-dom').onchange = e => { state.showDomBases = e.target.checked; syncLayers(); };
    $('gl-fgn').onchange = e => { state.showFgnBases = e.target.checked; syncLayers(); };
    $('gl-res').onchange = e => { state.showResources = e.target.checked; syncLayers(); };
    $('gl-soc').onchange = e => { state.showSocGlobal = e.target.checked; syncLayers(); };
    $('gl-nvg').onchange = e => { state.nightVision = e.target.checked; syncLayers(); };
    node.querySelectorAll('[data-war]').forEach(b => b.onclick = () => { state.activeWarId = b.dataset.war; if (state.activeWarId) state.colorBy = 'wars'; syncLayers(); renderDrawer(node); });
    $('gl-country').onchange = e => { state.selectedIso = e.target.value; renderDrawer(node); };
  };

  const openAtlasDrawer = () => {
    const drawer = $('drawer'), body = $('bodyPanel'), title = $('panelName');
    if (!drawer || !body || !title) return;
    if (!drawer.hidden && title.textContent === 'Afro-Eurasia Atlas & Regimes') { drawer.hidden = true; return; }
    title.textContent = 'Afro-Eurasia Atlas & Regimes';
    drawer.hidden = false;
    renderDrawer(body);
  };

  const mountControls = () => {
    const bar = $('workbar');
    if (!bar || $('gl-atlas-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'gl-atlas-btn';
    btn.type = 'button';
    btn.textContent = 'Atlas+';
    btn.title = 'Afro-Eurasia & Europe Color By, Regimes, Critical Minerals, Wars & Military Bases';
    btn.onclick = openAtlasDrawer;
    const alerts = $('alerts');
    if (alerts) alerts.after(btn); else bar.append(btn);
  };

  const boot = () => {
    mountControls();
    initData();
    const poll = setInterval(() => {
      const m = hook.getMap?.();
      if (m && m.isStyleLoaded?.()) { installOnMap(m); syncLayers(); clearInterval(poll); }
    }, 800);
    setTimeout(() => clearInterval(poll), 20000);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { state, open: openAtlasDrawer, sync: syncLayers };
})();
