'use strict';
/* Red Sea Intelligence — Sprint 4 Groundline-Parity UX Module (Zero-CSS-Budget Standalone)
 * Adds: Color By (De Facto / Sovereign / Ruling Party-Regime / Alliances / Wars & Fronts),
 * 53-country Afro-Eurasia Regime & War Drawer, Domestic vs. Foreign Military Bases (130),
 * Extended Afro-Eurasia 307-polygon irregular control overlay, and Night Vision tactical mode.
 */
window.RSIGroundline = (() => {
  const hook = window.RSI_DECK_HOOK;
  if (!hook) return {};
  const $ = id => document.getElementById(id);
  const esc = hook.esc || (s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const state = {
    colorBy: 'defacto',       // 'defacto' | 'sovereign' | 'regime' | 'wars'
    showExtended: true,       // 307-polygon Afro-Eurasia control overlay
    showDomBases: true,       // 96 domestic military bases
    showFgnBases: true,       // 34 foreign military bases
    nightVision: false,       // tactical NVG map canvas filter
    activeWarId: '',          // highlighted war id
    selectedIso: 'ETH',
    regimes: null,
    extendedGeo: null,
    basesGeo: null,
    installedMap: null,
    popup: null,
  };

  const loadJson = async path => {
    try {
      const r = await fetch('/' + path, { credentials: 'omit' });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  };

  const initData = async () => {
    const [reg, ext, bases] = await Promise.all([
      loadJson('data/v1/geo/country-regimes.json'),
      loadJson('data/v1/geo/extended-control-afro-eurasia.geojson'),
      loadJson('data/v1/geo/orbat-bases.geojson'),
    ]);
    state.regimes = reg;
    state.extendedGeo = ext;
    state.basesGeo = bases;
    syncLayers();
  };

  const buildBasesFiltered = () => {
    if (!state.basesGeo) return { type: 'FeatureCollection', features: [] };
    return {
      type: 'FeatureCollection',
      features: (state.basesGeo.features || []).filter(f => {
        const bt = f.properties?.base_type || 'domestic';
        return (bt === 'domestic' && state.showDomBases) || (bt === 'foreign' && state.showFgnBases);
      }),
    };
  };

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
        let opacity = 0.28;
        if (state.colorBy === 'regime' && countries[iso]) {
          fill = palette[countries[iso].regime_type] || '#64748B';
          opacity = 0.36;
        } else if (state.colorBy === 'wars') {
          if (activeWar) {
            if (warSet.has(iso)) { fill = '#EF4444'; opacity = 0.45; }
            else if (extSet.has(iso)) { fill = '#F59E0B'; opacity = 0.30; }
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
    if (!m.isStyleLoaded()) {
      m.once('idle', () => installOnMap(m));
      return;
    }
    state.installedMap = m;

    if (!m.getSource('rsi-ext-control')) {
      m.addSource('rsi-ext-control', { type: 'geojson', data: buildExtendedStyled() });
      const before = m.getLayer('lyr-events-verified') ? 'lyr-events-verified' : undefined;
      m.addLayer({
        id: 'lyr-rsi-ext-fill',
        type: 'fill',
        source: 'rsi-ext-control',
        paint: { 'fill-color': ['get', '_fill'], 'fill-opacity': ['get', '_op'] },
      }, before);
      m.addLayer({
        id: 'lyr-rsi-ext-line',
        type: 'line',
        source: 'rsi-ext-control',
        paint: { 'line-color': ['get', '_fill'], 'line-width': 1.1, 'line-opacity': 0.55 },
      }, before);
    }

    if (!m.getSource('rsi-bases-130')) {
      m.addSource('rsi-bases-130', { type: 'geojson', data: buildBasesFiltered() });
      m.addLayer({
        id: 'lyr-rsi-bases-130',
        type: 'circle',
        source: 'rsi-bases-130',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 3.2, 7, 6.2],
          'circle-color': ['match', ['get', 'base_type'], 'foreign', '#F59E0B', '#38BDF8'],
          'circle-stroke-width': 1.2,
          'circle-stroke-color': '#0B0F14',
          'circle-opacity': 0.9,
        },
      });
    }

    m.on('click', 'lyr-rsi-bases-130', e => {
      const f = e.features?.[0];
      if (!f) return;
      const p = f.properties || {};
      const badge = p.base_type === 'foreign' ? 'FOREIGN BASE' : 'DOMESTIC BASE';
      const html = `<strong>${esc(p.name)}</strong><p class="small">${badge} · ${esc(p.operator_label || p.operator_iso)} in ${esc(p.country_iso)} (${esc(p.branch)})</p><p class="small">${esc(p.detail)}</p>`;
      state.popup?.remove();
      state.popup = new maplibregl.Popup({ maxWidth: '300px' }).setLngLat(e.lngLat).setHTML(html).addTo(m);
    });

    m.on('click', 'lyr-rsi-ext-fill', e => {
      const f = e.features?.[0];
      if (!f) return;
      const p = f.properties || {};
      const iso = p.country_iso || '';
      const c = state.regimes?.countries?.[iso];
      if (iso && c) state.selectedIso = iso;
      const html = `<strong>${esc(p.name)} (${esc(iso)})</strong>
        <p class="small"><b>Control:</b> ${esc(p.actor_label)}<br><b>Area:</b> ${Number(p.area_km2 || 0).toLocaleString()} km² · <b>Status:</b> ${esc(p.corroboration_status)}<br><b>Source:</b> ${esc(p.source)} (${esc(String(p.as_of_utc || '').slice(0, 10))})</p>
        ${c ? `<p class="small"><b>Ruling Party:</b> ${esc(c.ruling_party)} · <b>Leader:</b> ${esc(c.leader)}</p>` : ''}`;
      state.popup?.remove();
      state.popup = new maplibregl.Popup({ maxWidth: '320px' }).setLngLat(e.lngLat).setHTML(html).addTo(m);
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
    if (m.getSource('rsi-bases-130')) {
      m.getSource('rsi-bases-130').setData(buildBasesFiltered());
      const bVis = (state.showDomBases || state.showFgnBases) ? 'visible' : 'none';
      if (m.getLayer('lyr-rsi-bases-130')) m.setLayoutProperty('lyr-rsi-bases-130', 'visibility', bVis);
    }
    const mapEl = $('map');
    if (mapEl) {
      mapEl.style.filter = state.nightVision ? 'sepia(100%) hue-rotate(75deg) saturate(260%) contrast(1.12) brightness(0.9)' : '';
    }
    if (window.RSI_V2?.state) {
      if (state.colorBy === 'sovereign') window.RSI_V2.state.controlMode = 'sovereign';
      else if (state.colorBy === 'defacto') window.RSI_V2.state.controlMode = 'defacto';
    }
  };

  const renderDrawer = node => {
    const reg = state.regimes;
    const countries = reg?.countries || {};
    const wars = reg?.active_wars || [];
    const cur = countries[state.selectedIso] || countries.ETH;
    const bases = state.basesGeo?.features || [];
    const domCount = bases.filter(f => (f.properties?.base_type || 'domestic') === 'domestic').length;
    const fgnCount = bases.filter(f => f.properties?.base_type === 'foreign').length;

    node.innerHTML = `
      <div class="spec-card">
        <span class="k-lbl">Color Countries &amp; Control By</span>
        <div class="seg-toggle" id="gl-colorby">
          ${[['defacto','De Facto'],['sovereign','Sovereign'],['regime','Ruling Party'],['wars','Wars & Fronts']].map(([k,l]) =>
            `<button type="button" data-cb="${k}" aria-pressed="${state.colorBy === k}">${l}</button>`).join('')}
        </div>
      </div>

      <div class="spec-card">
        <span class="k-lbl">Tactical Map Overlays (Afro-Eurasia)</span>
        <div class="layer-row"><label><input type="checkbox" id="gl-ext" ${state.showExtended ? 'checked' : ''}><span>Extended Afro-Eurasia Polygons</span></label><span class="l-cnt">${state.extendedGeo?.features?.length || 0}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-dom" ${state.showDomBases ? 'checked' : ''}><span>Domestic Military Bases</span></label><span class="l-cnt">${domCount}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-fgn" ${state.showFgnBases ? 'checked' : ''}><span>Foreign Military Bases</span></label><span class="l-cnt">${fgnCount}</span></div>
        <div class="layer-row"><label><input type="checkbox" id="gl-nvg" ${state.nightVision ? 'checked' : ''}><span>Night Vision (NVG) Tactical Filter</span></label><span class="l-cnt">STYLE</span></div>
      </div>

      <div class="spec-card warn">
        <span class="k-lbl">Wars &amp; Fronts (${wars.length} Active Theaters)</span>
        <div class="filter-pills" id="gl-wars">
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

    node.querySelectorAll('[data-cb]').forEach(b => b.onclick = () => {
      state.colorBy = b.dataset.cb;
      syncLayers();
      hook.paint?.();
      renderDrawer(node);
    });
    $('gl-ext').onchange = e => { state.showExtended = e.target.checked; syncLayers(); };
    $('gl-dom').onchange = e => { state.showDomBases = e.target.checked; syncLayers(); };
    $('gl-fgn').onchange = e => { state.showFgnBases = e.target.checked; syncLayers(); };
    $('gl-nvg').onchange = e => { state.nightVision = e.target.checked; syncLayers(); };
    node.querySelectorAll('[data-war]').forEach(b => b.onclick = () => {
      state.activeWarId = b.dataset.war;
      if (state.activeWarId) state.colorBy = 'wars';
      syncLayers();
      renderDrawer(node);
    });
    $('gl-country').onchange = e => {
      state.selectedIso = e.target.value;
      renderDrawer(node);
    };
  };

  const openAtlasDrawer = () => {
    const drawer = $('drawer');
    const body = $('bodyPanel');
    const title = $('panelName');
    if (!drawer || !body || !title) return;
    const isOpen = !drawer.hidden && title.textContent === 'Afro-Eurasia Atlas & Regimes';
    if (isOpen) { drawer.hidden = true; return; }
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
    btn.title = 'Afro-Eurasia Color By, Regimes, Wars & Military Bases';
    btn.onclick = openAtlasDrawer;
    const alerts = $('alerts');
    if (alerts) alerts.after(btn);
    else bar.append(btn);
  };

  const boot = () => {
    mountControls();
    initData();
    const poll = setInterval(() => {
      const m = hook.getMap?.();
      if (m && m.isStyleLoaded?.()) {
        installOnMap(m);
        syncLayers();
        clearInterval(poll);
      }
    }, 800);
    setTimeout(() => clearInterval(poll), 20000);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { state, open: openAtlasDrawer, sync: syncLayers };
})();
