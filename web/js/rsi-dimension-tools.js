'use strict';
/* Red Sea Intelligence — Executive Dimension Tools (Economic, Political, Sociological)
 * Injects dimension-scoped executive intelligence tools inside the Command Deck Tools tab
 * (leaving Military tools to rsi-groundline-ux.js) and renders interactive drawers reusing
 * existing orbital.css classes with zero added CSS.
 */
window.RSIDimensionTools = (() => {
  const $ = id => document.getElementById(id);
  const getHook = () => window.RSI_DECK_HOOK || {};
  const esc = s => {
    const fn = window.RSI_DECK_HOOK?.esc;
    if (typeof fn === 'function') return fn(s);
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  };

  const DATA_FILES = {
    resources: ['data/v1/geo/natural-resources.geojson', 'resourcesGeo'],
    chokepoints: ['data/v1/geo/maritime-chokepoints.geojson', 'chokepointsGeo'],
    ports: ['data/v1/geo/afro-eurasia-ports-airports.geojson', 'portsAirportsGeo'],
    regimes: ['data/v1/geo/country-regimes.json', 'regimes'],
    disputed: ['data/v1/geo/disputed-territories.geojson', 'disputedGeo'],
    corridors: ['data/v1/geo/corridors-45-expanded.geojson', 'corridors45Geo'],
    actors: ['data/v1/geo/actors-45-expanded.json', null],
    soc: ['data/v1/geo/sociological-afro-eurasia.geojson', 'socGeo'],
    flags: ['data/v1/geo/sovereign-flags-afro-eurasia.geojson', 'flagsGeo'],
  };

  const RESOURCE_CATS = [
    ['all', 'All (7)'],
    ['oil_gas', 'Oil & Gas'],
    ['cobalt_copper', 'Cobalt / Cu'],
    ['rare_earths', 'Rare Earths'],
    ['gold_diamonds', 'Gold / Diam'],
    ['strategic_minerals', 'Potash / U / Li'],
    ['renewables', 'Renewables'],
    ['economic_hub', 'Econ Hubs'],
  ];
  const RESOURCE_LABELS = Object.fromEntries(RESOURCE_CATS);

  const PORT_KINDS = [
    ['all', 'All Facilities'],
    ['deepwater_port', 'Deepwater Ports'],
    ['shallow_port', 'Shallow / Feeder'],
    ['major_airport', 'Major Airports'],
  ];

  const ALLIANCE_BLOCS = [
    'ALL', 'IGAD', 'Arab League', 'GCC', 'AES (Sahel)', 'NATO', 'EU',
    'BRICS+', 'SCO', 'OIC', 'EAC', 'COMESA', 'ECOWAS', 'Mecca/RSC', 'IMEC',
  ];

  const DISPUTE_FILTERS = [
    ['all', 'All'],
    ['un_icj', 'UN / ICJ'],
    ['defacto', 'De Facto Admin'],
    ['occupied', 'Occupied / Annexed'],
    ['border', 'Border / Maritime'],
  ];

  const SOC_HUB_KINDS = [
    ['all', 'All Hubs'],
    ['refugee_hub', 'Refugee'],
    ['idp_hub', 'IDP'],
    ['migration_hub', 'Migration'],
    ['food_insecurity_hub', 'Food-Insecurity'],
  ];
  const SOC_HUB_LABELS = {
    refugee_hub: 'Refugee Hub',
    idp_hub: 'IDP Hub',
    migration_hub: 'Migration Hub',
    food_insecurity_hub: 'Food-Insecurity Hub',
  };

  const RISK_ORDER = { CRITICAL: 0, ELEVATED: 1, GUARDED: 2 };

  const cache = {};
  const pending = {};
  let activePopup = null;

  const state = {
    activeTool: '',
    minerals: { q: '', cat: 'all', limit: 60 },
    chokepoints: { risk: 'ALL' },
    ports: { q: '', kind: 'all', limit: 60 },
    regimes: { q: '', bloc: 'ALL', sort: 'gdp', cmpA: 'ERI', cmpB: 'ETH', nextSlot: 'A', limit: 60 },
    disputed: { q: '', status: 'all' },
    polCorridors: { tab: 'corridors', q: '', region: 'ALL', actorCat: 'all' },
    displacement: { q: '', kind: 'all' },
    socCorridors: { tab: 'corridors', q: '', region: 'ALL', actorCat: 'all' },
  };

  const getDim = () => getHook().getState?.()?.dim || document.querySelector('.dims [aria-pressed="true"]')?.dataset?.dim || 'military';

  const fmtSlug = s => String(s || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  const fmtCompact = n => {
    const v = Number(n || 0);
    if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return String(v);
  };

  const fmtUsdB = b => {
    const v = Number(b || 0);
    if (v >= 1000) return '$' + (v / 1000).toFixed(2) + 'T';
    return '$' + (v >= 100 ? v.toFixed(0) : v.toFixed(1)) + 'B';
  };

  const loadData = async key => {
    if (cache[key]) return cache[key];
    const [path, glProp] = DATA_FILES[key] || [];
    if (!path) return null;
    const fromGl = glProp && window.RSIGroundline?.state?.[glProp];
    if (fromGl) {
      cache[key] = fromGl;
      return fromGl;
    }
    if (!pending[key]) {
      pending[key] = fetch('/' + path, { credentials: 'omit' })
        .then(r => (r.ok ? r.json() : null))
        .then(d => { if (d) cache[key] = d; return d; })
        .catch(() => null)
        .finally(() => { delete pending[key]; });
    }
    return pending[key];
  };

  const ensureGroundlineOverlay = flagName => {
    const gl = window.RSIGroundline;
    if (gl?.state && flagName && gl.state[flagName] === false) {
      gl.state[flagName] = true;
      gl.sync?.();
    }
  };

  const closeMapPopup = () => {
    if (window.RSI_POPUP?.close) window.RSI_POPUP.close();
    activePopup?.remove?.();
    activePopup = null;
  };

  const showMapPopup = (lon, lat, html, opts = {}) => {
    const m = getHook().getMap?.();
    if (!m || !window.maplibregl) return null;
    const popOpts = {
      maxWidth: 'min(340px, calc(100vw - 24px))',
      closeButton: true,
      closeOnClick: true,
      className: 'rsi-ink-popup',
      ...opts,
    };
    if (window.RSI_POPUP?.show) {
      activePopup = window.RSI_POPUP.show(m, [lon, lat], html, popOpts) || null;
      return activePopup;
    }
    activePopup?.remove?.();
    activePopup = new window.maplibregl.Popup(popOpts)
      .setLngLat([lon, lat])
      .setHTML(html)
      .addTo(m);
    return activePopup;
  };

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && activePopup) closeMapPopup();
  });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-dim],[data-ctrl]') && activePopup) closeMapPopup();
  });

  const flyToPoint = (lon, lat, zoom = 6.2, popupHtml = '', toastLabel = '') => {
    const x = Number(lon), y = Number(lat);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const hook = getHook();
    const m = hook.getMap?.();
    if (m && typeof m.flyTo === 'function') {
      m.flyTo({ center: [x, y], zoom, duration: 850 });
    } else {
      hook.flyTo?.(x, y, zoom);
    }
    if (popupHtml) showMapPopup(x, y, popupHtml);
    if (toastLabel) hook.msg?.('Focused: ' + toastLabel);
  };

  const flyToLine = (coords, popupHtml = '', toastLabel = '') => {
    if (!Array.isArray(coords) || !coords.length) return;
    const flat = Array.isArray(coords[0]?.[0]) ? coords.flat() : coords;
    const pts = flat.filter(c => Array.isArray(c) && c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1]));
    if (!pts.length) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    const mid = pts[Math.floor(pts.length / 2)];
    const hook = getHook();
    const m = hook.getMap?.();
    if (m && typeof m.fitBounds === 'function' && (maxX - minX > 0.2 || maxY - minY > 0.2)) {
      m.fitBounds([[minX, minY], [maxX, maxY]], { padding: 72, maxZoom: 6.2, duration: 850 });
    } else {
      flyToPoint(mid[0], mid[1], 5.2);
    }
    if (popupHtml) showMapPopup(mid[0], mid[1], popupHtml);
    if (toastLabel) hook.msg?.('Framed corridor: ' + toastLabel);
  };

  const openDrawerShell = (toolId, heading, renderFn) => {
    const drawer = $('drawer'), body = $('bodyPanel'), title = $('panelName');
    if (!drawer || !body || !title) return;
    if (!drawer.hidden && state.activeTool === toolId && title.textContent === heading) {
      drawer.hidden = true;
      state.activeTool = '';
      return;
    }
    state.activeTool = toolId;
    drawer.style.cssText = '';
    body.onclick = null;
    title.textContent = heading;
    drawer.hidden = false;
    drawer.scrollTop = 0;
    renderFn(body);
  };

  /* --------------------------------------------------------------------------
   * ECONOMIC 1: Critical Minerals & Economic Hubs Explorer
   * -------------------------------------------------------------------------- */
  const renderMineralsDrawer = async body => {
    body.innerHTML = '<div class="spec-card"><span class="k-lbl">Loading Dataset</span><p class="small">Fetching verified critical minerals, energy reserves, renewables &amp; economic hubs…</p></div>';
    const fc = await loadData('resources');
    if (state.activeTool !== 'minerals') return;
    const all = fc?.features || [];
    const st = state.minerals;

    body.innerHTML = `
      <div class="spec-card">
        <span class="k-lbl">Afro-Eurasia Critical Minerals, Energy &amp; Economic Hubs</span>
        <p class="small">Search and filter ${all.length} verified extraction basins, renewable corridors, and sovereign trade hubs across 7 strategic categories. Select any site to fly on the globe.</p>
        <input type="search" id="dt-min-q" value="${esc(st.q)}" placeholder="Search site, commodity, ISO (e.g. Cobalt, LNG, ERI)…" aria-label="Search minerals and economic hubs">
        <div class="filter-pills" id="dt-min-cats">
          ${RESOURCE_CATS.map(([k, l]) => `<button type="button" data-cat="${esc(k)}" aria-pressed="${st.cat === k}">${esc(l)}</button>`).join('')}
        </div>
      </div>
      <div id="dt-min-out"></div>
    `;

    const paint = () => {
      const q = st.q.trim().toLowerCase();
      const rows = all.filter(f => {
        const p = f.properties || {};
        if (st.cat !== 'all' && p.category !== st.cat) return false;
        if (!q) return true;
        return `${p.name || ''} ${p.country_iso || ''} ${p.commodity || ''} ${p.category || ''} ${p.detail || ''} ${p.source || ''}`.toLowerCase().includes(q);
      });
      const countries = new Set(rows.map(f => f.properties?.country_iso).filter(Boolean));
      const renewCnt = rows.filter(f => f.properties?.category === 'renewables' || f.properties?.category === 'economic_hub').length;
      const shown = rows.slice(0, st.limit);

      const out = $('dt-min-out');
      if (!out) return;
      out.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-box"><span class="k-lbl">Matching Sites</span><span class="k-val">${rows.length} / ${all.length}</span></div>
          <div class="kpi-box"><span class="k-lbl">Countries</span><span class="k-val">${countries.size}</span></div>
          <div class="kpi-box"><span class="k-lbl">Extractive / Energy</span><span class="k-val">${rows.length - renewCnt}</span></div>
          <div class="kpi-box"><span class="k-lbl">Renewables &amp; Hubs</span><span class="k-val">${renewCnt}</span></div>
        </div>
        <div class="list" style="margin-top:8px">
          ${shown.map((f, i) => {
            const p = f.properties || {};
            const cardCls = p.category === 'oil_gas' ? 'warn' : p.category === 'rare_earths' || p.category === 'cobalt_copper' ? 'ox' : '';
            return `
              <div class="spec-card ${cardCls}">
                <div class="row"><strong>${esc(p.name)}</strong><span class="l-cnt">${esc(p.country_iso || 'REG')}</span></div>
                <p class="small"><b>${esc(p.commodity || 'Resource')}</b> · ${esc(RESOURCE_LABELS[p.category] || fmtSlug(p.category))} · ${esc(fmtSlug(p.renewability))}</p>
                <p class="small">${esc(p.detail || '')}${p.source ? ` <span class="l-cnt">${esc(p.source)}</span>` : ''}</p>
                <div class="actions"><button type="button" style="width:auto;justify-content:center" data-fly="${i}">Locate on Map</button></div>
              </div>
            `;
          }).join('') || '<p class="small">No mineral or economic hub sites match your filter.</p>'}
        </div>
        ${rows.length > shown.length ? `<div class="actions" style="margin-top:8px"><button type="button" id="dt-min-more">Show More (${rows.length - shown.length} remaining)</button></div>` : ''}
      `;

      out.querySelectorAll('[data-fly]').forEach(btn => {
        btn.onclick = () => {
          const f = shown[Number(btn.dataset.fly)];
          const c = f?.geometry?.coordinates;
          const p = f?.properties || {};
          if (!c) return;
          ensureGroundlineOverlay('showResources');
          if (window.RSIGroundline?.state) {
            window.RSIGroundline.state.resourceCat = st.cat;
            window.RSIGroundline.sync?.();
          }
          flyToPoint(c[0], c[1], 6.4,
            `<strong>${esc(p.name)} (${esc(p.country_iso)})</strong><p class="small"><b>Commodity:</b> ${esc(p.commodity)} · <b>Category:</b> ${esc(RESOURCE_LABELS[p.category] || fmtSlug(p.category))}</p><p class="small">${esc(p.detail)}<br><b>Source:</b> ${esc(p.source)}</p>`,
            p.name
          );
        };
      });
      const more = $('dt-min-more');
      if (more) more.onclick = () => { st.limit += 60; paint(); };
    };

    $('dt-min-q').oninput = e => { st.q = e.target.value; st.limit = 60; paint(); };
    $('dt-min-cats').querySelectorAll('[data-cat]').forEach(b => {
      b.onclick = () => {
        st.cat = b.dataset.cat;
        st.limit = 60;
        $('dt-min-cats').querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.cat === st.cat)));
        paint();
      };
    });
    paint();
  };

  /* --------------------------------------------------------------------------
   * ECONOMIC 2: 14 Strategic Maritime Chokepoints Risk Scorecard
   * -------------------------------------------------------------------------- */
  const renderChokepointsDrawer = async body => {
    body.innerHTML = '<div class="spec-card"><span class="k-lbl">Loading Scorecard</span><p class="small">Fetching 14 strategic maritime chokepoints…</p></div>';
    const fc = await loadData('chokepoints');
    if (state.activeTool !== 'chokepoints') return;
    const all = [...(fc?.features || [])].sort((a, b) =>
      (RISK_ORDER[a.properties?.risk] ?? 9) - (RISK_ORDER[b.properties?.risk] ?? 9)
    );
    const st = state.chokepoints;
    const critN = all.filter(f => f.properties?.risk === 'CRITICAL').length;
    const elevN = all.filter(f => f.properties?.risk === 'ELEVATED').length;
    const grdN = all.filter(f => f.properties?.risk === 'GUARDED').length;

    body.innerHTML = `
      <div class="spec-card ox">
        <span class="k-lbl">Executive Maritime Chokepoints Risk Scorecard</span>
        <p class="small">Live risk posture, petroleum &amp; LNG mb/d throughput share, and diversion pressure across ${all.length} strategic Afro-Eurasian maritime bottlenecks.</p>
        <div class="kpi-grid">
          <div class="kpi-box"><span class="k-lbl">Critical</span><span class="k-val">${critN}</span><span class="k-delta k-neg">HIGH DISRUPTION</span></div>
          <div class="kpi-box"><span class="k-lbl">Elevated</span><span class="k-val">${elevN}</span><span class="k-delta k-warn">ACTIVE PRESSURE</span></div>
          <div class="kpi-box"><span class="k-lbl">Guarded</span><span class="k-val">${grdN}</span><span class="k-delta k-pos">MONITORED</span></div>
          <div class="kpi-box"><span class="k-lbl">Total Chokepoints</span><span class="k-val">${all.length}</span><span class="k-delta k-pos">VERIFIED</span></div>
        </div>
        <div class="filter-pills" id="dt-cp-risks">
          ${[['ALL', `All (${all.length})`], ['CRITICAL', `Critical (${critN})`], ['ELEVATED', `Elevated (${elevN})`], ['GUARDED', `Guarded (${grdN})`]].map(([k, l]) =>
            `<button type="button" data-risk="${k}" aria-pressed="${st.risk === k}">${esc(l)}</button>`
          ).join('')}
        </div>
      </div>
      <div id="dt-cp-out"></div>
    `;

    const paint = () => {
      const rows = st.risk === 'ALL' ? all : all.filter(f => f.properties?.risk === st.risk);
      const out = $('dt-cp-out');
      if (!out) return;
      out.innerHTML = `
        <div class="list" style="margin-top:8px">
          ${rows.map((f, i) => {
            const p = f.properties || {};
            const risk = String(p.risk || 'GUARDED').toUpperCase();
            const cardCls = risk === 'CRITICAL' ? 'ox' : risk === 'ELEVATED' ? 'warn' : '';
            const badgeCls = risk === 'CRITICAL' ? 'k-neg' : risk === 'ELEVATED' ? 'k-warn' : 'k-pos';
            return `
              <div class="spec-card ${cardCls}">
                <div class="row"><strong>${esc(p.name)}</strong><span class="k-delta ${badgeCls}">${esc(risk)}</span></div>
                <p class="small"><b>Oil / LNG Share:</b> ${esc(p.oil_lng_share || 'Strategic corridor')}</p>
                <p class="small"><b>Transit Profile:</b> ${esc(p.transit_note || '')}</p>
                <p class="small"><b>Threat Vectors:</b> ${esc(p.threats || 'Standard monitoring')}<br><b>Source:</b> ${esc(p.source || 'EIA / UKMTO / MARAD')}</p>
                <div class="actions"><button type="button" style="width:auto;justify-content:center" data-fly="${i}">Fly to Chokepoint</button></div>
              </div>
            `;
          }).join('') || '<p class="small">No chokepoints in this risk tier.</p>'}
        </div>
      `;

      out.querySelectorAll('[data-fly]').forEach(btn => {
        btn.onclick = () => {
          const f = rows[Number(btn.dataset.fly)];
          const c = f?.geometry?.coordinates;
          const p = f?.properties || {};
          if (!c) return;
          ensureGroundlineOverlay('showChokepoints');
          flyToPoint(c[0], c[1], 6.0,
            `<strong>${esc(p.name)}</strong><p class="small"><b>Risk:</b> ${esc(p.risk)} · <b>Volume:</b> ${esc(p.oil_lng_share)}</p><p class="small">${esc(p.transit_note)}<br><b>Threats:</b> ${esc(p.threats)}<br><b>Source:</b> ${esc(p.source)}</p>`,
            p.name
          );
        };
      });
    };

    $('dt-cp-risks').querySelectorAll('[data-risk]').forEach(b => {
      b.onclick = () => {
        st.risk = b.dataset.risk;
        $('dt-cp-risks').querySelectorAll('[data-risk]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.risk === st.risk)));
        paint();
      };
    });
    paint();
  };

  /* --------------------------------------------------------------------------
   * ECONOMIC 3: Global Deepwater/Shallow Ports & Airports Directory
   * -------------------------------------------------------------------------- */
  const renderPortsDrawer = async body => {
    body.innerHTML = '<div class="spec-card"><span class="k-lbl">Loading Directory</span><p class="small">Fetching Afro-Eurasia ports &amp; airports directory…</p></div>';
    const fc = await loadData('ports');
    if (state.activeTool !== 'ports') return;
    const all = fc?.features || [];
    const st = state.ports;

    body.innerHTML = `
      <div class="spec-card">
        <span class="k-lbl">Global Deepwater/Shallow Ports &amp; Airports Directory</span>
        <p class="small">Search ${all.length} verified maritime terminals, feeder ports, and strategic aviation hubs across Afro-Eurasia by name, country ISO, or draft/runway spec.</p>
        <input type="search" id="dt-pa-q" value="${esc(st.q)}" placeholder="Search port, airport, ISO (e.g. Massawa, Jebel Ali, ERI)…" aria-label="Search ports and airports">
        <div class="filter-pills" id="dt-pa-kinds">
          ${PORT_KINDS.map(([k, l]) => `<button type="button" data-kind="${esc(k)}" aria-pressed="${st.kind === k}">${esc(l)}</button>`).join('')}
        </div>
      </div>
      <div id="dt-pa-out"></div>
    `;

    const paint = () => {
      const q = st.q.trim().toLowerCase();
      const rows = all.filter(f => {
        const p = f.properties || {};
        if (st.kind !== 'all' && p.kind !== st.kind) return false;
        if (!q) return true;
        return `${p.name || ''} ${p.country_iso || ''} ${p.kind || ''} ${p.spec || ''} ${p.detail || ''}`.toLowerCase().includes(q);
      });
      const deepN = rows.filter(f => f.properties?.kind === 'deepwater_port').length;
      const shallowN = rows.filter(f => f.properties?.kind === 'shallow_port').length;
      const airN = rows.filter(f => f.properties?.kind === 'major_airport').length;
      const shown = rows.slice(0, st.limit);

      const out = $('dt-pa-out');
      if (!out) return;
      out.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-box"><span class="k-lbl">Matched</span><span class="k-val">${rows.length} / ${all.length}</span></div>
          <div class="kpi-box"><span class="k-lbl">Deepwater Ports</span><span class="k-val">${deepN}</span></div>
          <div class="kpi-box"><span class="k-lbl">Shallow / Feeder</span><span class="k-val">${shallowN}</span></div>
          <div class="kpi-box"><span class="k-lbl">Major Airports</span><span class="k-val">${airN}</span></div>
        </div>
        <div class="list" style="margin-top:8px">
          ${shown.map((f, i) => {
            const p = f.properties || {};
            const tag = p.kind === 'deepwater_port' ? 'DEEPWATER' : p.kind === 'shallow_port' ? 'SHALLOW' : 'AIRPORT';
            const cardCls = p.kind === 'major_airport' ? 'warn' : '';
            return `
              <div class="spec-card ${cardCls}">
                <div class="row"><strong>${esc(p.name)}</strong><span class="l-cnt">${esc(p.country_iso || '')} · ${esc(tag)}</span></div>
                <p class="small"><b>Spec:</b> ${esc(p.spec || 'Standard')} · ${esc(p.detail || '')}</p>
                <div class="actions"><button type="button" style="width:auto;justify-content:center" data-fly="${i}">Fly to Facility</button></div>
              </div>
            `;
          }).join('') || '<p class="small">No ports or airports match your query.</p>'}
        </div>
        ${rows.length > shown.length ? `<div class="actions" style="margin-top:8px"><button type="button" id="dt-pa-more">Show More (${rows.length - shown.length} remaining)</button></div>` : ''}
      `;

      out.querySelectorAll('[data-fly]').forEach(btn => {
        btn.onclick = () => {
          const f = shown[Number(btn.dataset.fly)];
          const c = f?.geometry?.coordinates;
          const p = f?.properties || {};
          if (!c) return;
          ensureGroundlineOverlay('showPortsAirports');
          const lbl = p.kind === 'deepwater_port' ? 'DEEPWATER PORT' : p.kind === 'shallow_port' ? 'SHALLOW / FEEDER PORT' : 'MAJOR AIRPORT';
          flyToPoint(c[0], c[1], 7.5,
            `<strong>${esc(p.name)} (${esc(p.country_iso)})</strong><p class="small"><b>Type:</b> ${esc(lbl)} · <b>Spec:</b> ${esc(p.spec)}</p><p class="small">${esc(p.detail)}</p>`,
            p.name
          );
        };
      });
      const more = $('dt-pa-more');
      if (more) more.onclick = () => { st.limit += 60; paint(); };
    };

    $('dt-pa-q').oninput = e => { st.q = e.target.value; st.limit = 60; paint(); };
    $('dt-pa-kinds').querySelectorAll('[data-kind]').forEach(b => {
      b.onclick = () => {
        st.kind = b.dataset.kind;
        st.limit = 60;
        $('dt-pa-kinds').querySelectorAll('[data-kind]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.kind === st.kind)));
        paint();
      };
    });
    paint();
  };

  /* --------------------------------------------------------------------------
   * POLITICAL 1: 76-State Regime, Leader & Alliance Matrix
   * -------------------------------------------------------------------------- */
  const renderRegimesDrawer = async body => {
    body.innerHTML = '<div class="spec-card"><span class="k-lbl">Loading Regime Matrix</span><p class="small">Fetching 76-state political regime, leader &amp; alliance ledger…</p></div>';
    const [reg, flagsFc] = await Promise.all([loadData('regimes'), loadData('flags')]);
    if (state.activeTool !== 'regimes') return;
    const countries = reg?.countries || {};
    const entries = Object.entries(countries);
    const sortedByName = [...entries].sort((a, b) => a[1].name.localeCompare(b[1].name));
    const coordsByIso = {};
    for (const f of (flagsFc?.features || [])) {
      const iso = f.properties?.iso3;
      if (iso && Array.isArray(f.geometry?.coordinates)) coordsByIso[iso] = f.geometry.coordinates;
    }

    const st = state.regimes;
    if (!countries[st.cmpA] && sortedByName[0]) st.cmpA = sortedByName[0][0];
    if (!countries[st.cmpB] && sortedByName[1]) st.cmpB = sortedByName[1][0];

    const optHtml = sel => sortedByName.map(([iso, c]) =>
      `<option value="${esc(iso)}" ${iso === sel ? 'selected' : ''}>${esc(c.name)} (${esc(iso)})</option>`
    ).join('');

    body.innerHTML = `
      <div class="spec-card">
        <span class="k-lbl">76-State Regime, Leader &amp; Alliance Matrix</span>
        <p class="small">Filter Afro-Eurasian sovereign states by alliance bloc, search leaders or ruling parties, and compare GDP, population, and regime systems side by side.</p>
        <input type="search" id="dt-reg-q" value="${esc(st.q)}" placeholder="Search country, leader, party, ISO, regime…" aria-label="Search 76-state regime matrix">
        <div class="filter-pills" id="dt-reg-blocs">
          ${ALLIANCE_BLOCS.map(b => `<button type="button" data-bloc="${esc(b)}" aria-pressed="${st.bloc === b}">${esc(b)}</button>`).join('')}
        </div>
        <div class="seg-toggle" id="dt-reg-sort">
          ${[['gdp', 'GDP ↓'], ['pop', 'Pop ↓'], ['name', 'A–Z'], ['regime', 'Regime']].map(([k, l]) =>
            `<button type="button" data-sort="${k}" aria-pressed="${st.sort === k}">${esc(l)}</button>`
          ).join('')}
        </div>
      </div>

      <div class="spec-card" style="margin-top:8px">
        <span class="k-lbl">Executive State-to-State Comparator</span>
        <div class="row">
          <select id="dt-cmp-a" aria-label="Compare State A">${optHtml(st.cmpA)}</select>
          <select id="dt-cmp-b" aria-label="Compare State B">${optHtml(st.cmpB)}</select>
        </div>
        <div id="dt-cmp-out"></div>
      </div>

      <div id="dt-reg-out"></div>
    `;

    const paintCompare = () => {
      const a = countries[st.cmpA], b = countries[st.cmpB];
      const box = $('dt-cmp-out');
      if (!box || !a || !b) return;
      const shared = (a.alliances || []).filter(x => (b.alliances || []).includes(x));
      const col = (iso, c) => {
        const gdpPc = c.pop_m ? Math.round((Number(c.gdp_usd_b || 0) * 1000) / Number(c.pop_m)) : 0;
        return `
          <div class="mirror-col">
            <strong>${esc(c.name)} (${esc(iso)})</strong>
            <small>${esc(fmtSlug(c.regime_type))}</small>
            <p class="small"><b>Leader:</b> ${esc(c.leader)}<br><b>Party:</b> ${esc(c.ruling_party)}<br><b>GDP:</b> ${esc(fmtUsdB(c.gdp_usd_b))}<br><b>Pop:</b> ${esc(c.pop_m)}M<br><b>GDP/cap:</b> $${gdpPc.toLocaleString()}<br><b>Blocs:</b> ${esc((c.alliances || []).join(', ') || 'None')}</p>
          </div>
        `;
      };
      box.innerHTML = `
        <div class="mirror-grid">${col(st.cmpA, a)}${col(st.cmpB, b)}</div>
        <p class="small"><b>Shared Blocs (${shared.length}):</b> ${esc(shared.join(', ') || 'None')}</p>
      `;
    };

    const paintList = () => {
      const q = st.q.trim().toLowerCase();
      let rows = entries.filter(([iso, c]) => {
        if (st.bloc !== 'ALL' && !(c.alliances || []).includes(st.bloc)) return false;
        if (!q) return true;
        return `${iso} ${c.name || ''} ${c.leader || ''} ${c.ruling_party || ''} ${c.regime_type || ''} ${(c.alliances || []).join(' ')}`.toLowerCase().includes(q);
      });
      rows.sort((a, b) => {
        if (st.sort === 'gdp') return (Number(b[1].gdp_usd_b) || 0) - (Number(a[1].gdp_usd_b) || 0);
        if (st.sort === 'pop') return (Number(b[1].pop_m) || 0) - (Number(a[1].pop_m) || 0);
        if (st.sort === 'regime') return String(a[1].regime_type || '').localeCompare(String(b[1].regime_type || '')) || a[1].name.localeCompare(b[1].name);
        return a[1].name.localeCompare(b[1].name);
      });

      const totGdp = rows.reduce((s, [, c]) => s + (Number(c.gdp_usd_b) || 0), 0);
      const totPop = rows.reduce((s, [, c]) => s + (Number(c.pop_m) || 0), 0);
      const warsCnt = rows.filter(([, c]) => (c.active_wars || []).length > 0).length;
      const shown = rows.slice(0, st.limit);

      const out = $('dt-reg-out');
      if (!out) return;
      out.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-box"><span class="k-lbl">States Matched</span><span class="k-val">${rows.length} / ${entries.length}</span></div>
          <div class="kpi-box"><span class="k-lbl">Combined GDP</span><span class="k-val">${esc(fmtUsdB(totGdp))}</span></div>
          <div class="kpi-box"><span class="k-lbl">Combined Pop.</span><span class="k-val">${totPop >= 1000 ? (totPop / 1000).toFixed(2) + 'B' : totPop.toFixed(1) + 'M'}</span></div>
          <div class="kpi-box"><span class="k-lbl">Active War States</span><span class="k-val">${warsCnt}</span></div>
        </div>
        <div class="list" style="margin-top:8px">
          ${shown.map(([iso, c]) => {
            const hasWar = (c.active_wars || []).length > 0;
            return `
              <div class="spec-card ${hasWar ? 'ox' : ''}">
                <div class="row"><strong>${esc(c.name)} (${esc(iso)})</strong><span class="l-cnt">${esc(fmtSlug(c.regime_type))}</span></div>
                <p class="small"><b>Leader:</b> ${esc(c.leader)} · <b>Party:</b> ${esc(c.ruling_party)}</p>
                <p class="small"><b>GDP:</b> ${esc(fmtUsdB(c.gdp_usd_b))} · <b>Pop:</b> ${esc(c.pop_m)}M · <b>Area:</b> ${Number(c.area_km2 || 0).toLocaleString()} km²</p>
                <p class="small"><b>Alliances:</b> ${esc((c.alliances || []).join(', ') || 'Non-aligned')}${hasWar ? ' <span class="k-delta k-neg">ACTIVE CONFLICT</span>' : ''}</p>
                <div class="actions">
                  <button type="button" style="width:auto;justify-content:center" data-cmp="${esc(iso)}">Pin to Compare</button>
                  ${coordsByIso[iso] ? `<button type="button" style="width:auto;justify-content:center" data-fly-iso="${esc(iso)}">Fly to State</button>` : ''}
                </div>
              </div>
            `;
          }).join('') || '<p class="small">No states match this alliance bloc and query.</p>'}
        </div>
        ${rows.length > shown.length ? `<div class="actions" style="margin-top:8px"><button type="button" id="dt-reg-more">Show More (${rows.length - shown.length} remaining)</button></div>` : ''}
      `;

      out.querySelectorAll('[data-cmp]').forEach(btn => {
        btn.onclick = () => {
          const iso = btn.dataset.cmp;
          if (st.nextSlot === 'A') { st.cmpA = iso; st.nextSlot = 'B'; }
          else { st.cmpB = iso; st.nextSlot = 'A'; }
          if ($('dt-cmp-a')) $('dt-cmp-a').value = st.cmpA;
          if ($('dt-cmp-b')) $('dt-cmp-b').value = st.cmpB;
          paintCompare();
          $('drawer').scrollTop = 0;
        };
      });
      out.querySelectorAll('[data-fly-iso]').forEach(btn => {
        btn.onclick = () => {
          const iso = btn.dataset.flyIso;
          const xy = coordsByIso[iso];
          const c = countries[iso];
          if (!xy || !c) return;
          if (window.RSIGroundline?.state) window.RSIGroundline.state.selectedIso = iso;
          flyToPoint(xy[0], xy[1], 5.2,
            `<strong>${esc(c.name)} (${esc(iso)})</strong><p class="small"><b>Leader:</b> ${esc(c.leader)} · <b>Party:</b> ${esc(c.ruling_party)}<br><b>Regime:</b> ${esc(fmtSlug(c.regime_type))} · <b>GDP:</b> ${esc(fmtUsdB(c.gdp_usd_b))} · <b>Pop:</b> ${esc(c.pop_m)}M</p>`,
            c.name
          );
        };
      });
      const more = $('dt-reg-more');
      if (more) more.onclick = () => { st.limit += 60; paintList(); };
    };

    $('dt-reg-q').oninput = e => { st.q = e.target.value; st.limit = 60; paintList(); };
    $('dt-reg-blocs').querySelectorAll('[data-bloc]').forEach(b => {
      b.onclick = () => {
        st.bloc = b.dataset.bloc;
        st.limit = 60;
        $('dt-reg-blocs').querySelectorAll('[data-bloc]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.bloc === st.bloc)));
        paintList();
      };
    });
    $('dt-reg-sort').querySelectorAll('[data-sort]').forEach(b => {
      b.onclick = () => {
        st.sort = b.dataset.sort;
        $('dt-reg-sort').querySelectorAll('[data-sort]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.sort === st.sort)));
        paintList();
      };
    });
    $('dt-cmp-a').onchange = e => { st.cmpA = e.target.value; paintCompare(); };
    $('dt-cmp-b').onchange = e => { st.cmpB = e.target.value; paintCompare(); };

    paintCompare();
    paintList();
  };

  /* --------------------------------------------------------------------------
   * POLITICAL 2: 28 Disputed Territories Legal Ledger
   * -------------------------------------------------------------------------- */
  const matchDisputeStatus = (p, filter) => {
    if (filter === 'all') return true;
    const txt = `${p.legal_status || ''} ${p.source || ''}`.toLowerCase();
    if (filter === 'un_icj') return /\b(un|unsc|unga|icj|minurso|undof|unifil|unisfa|ocha)\b/.test(txt);
    if (filter === 'defacto') return /de facto|separat|autonomous|special administrative|interim/.test(txt);
    if (filter === 'occupied') return /occup|annex|non-self-governing/.test(txt);
    if (filter === 'border') return /border|maritime|enclave|buffer|demilitarized|line of control|lac|island|strait/.test(txt);
    return true;
  };

  const renderDisputedDrawer = async body => {
    body.innerHTML = '<div class="spec-card"><span class="k-lbl">Loading Legal Ledger</span><p class="small">Fetching 28 disputed territories legal ledger…</p></div>';
    const fc = await loadData('disputed');
    if (state.activeTool !== 'disputed') return;
    const all = fc?.features || [];
    const st = state.disputed;

    body.innerHTML = `
      <div class="spec-card warn">
        <span class="k-lbl">28 Disputed Territories International-Law Ledger</span>
        <p class="small">Neutral legal matrix distinguishing de facto administering authority, competing sovereignty claims, and UN/ICJ/treaty framework status.</p>
        <input type="search" id="dt-disp-q" value="${esc(st.q)}" placeholder="Search territory, administrator, claimant, UN/ICJ…" aria-label="Search disputed territories">
        <div class="filter-pills" id="dt-disp-st">
          ${DISPUTE_FILTERS.map(([k, l]) => `<button type="button" data-st="${k}" aria-pressed="${st.status === k}">${esc(l)}</button>`).join('')}
        </div>
      </div>
      <div id="dt-disp-out"></div>
    `;

    const paint = () => {
      const q = st.q.trim().toLowerCase();
      const rows = all.filter(f => {
        const p = f.properties || {};
        if (!matchDisputeStatus(p, st.status)) return false;
        if (!q) return true;
        return `${p.name || ''} ${p.administered_by || ''} ${p.claimed_by || ''} ${p.legal_status || ''} ${p.source || ''}`.toLowerCase().includes(q);
      });
      const unCount = rows.filter(f => matchDisputeStatus(f.properties || {}, 'un_icj')).length;

      const out = $('dt-disp-out');
      if (!out) return;
      out.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-box"><span class="k-lbl">Disputed Zones</span><span class="k-val">${rows.length} / ${all.length}</span></div>
          <div class="kpi-box"><span class="k-lbl">UN / ICJ Mandate</span><span class="k-val">${unCount}</span></div>
        </div>
        <div class="list" style="margin-top:8px">
          ${rows.map((f, i) => {
            const p = f.properties || {};
            return `
              <div class="spec-card warn">
                <div class="row"><strong>${esc(p.name)}</strong><span class="l-cnt">${esc(p.source || 'Boundary Study')}</span></div>
                <p class="small"><b>Administered by:</b> ${esc(p.administered_by)}<br><b>Claimed by:</b> ${esc(p.claimed_by)}<br><b>UN / ICJ &amp; Legal Status:</b> ${esc(p.legal_status)}</p>
                <div class="actions"><button type="button" style="width:auto;justify-content:center" data-fly="${i}">Fly to Territory</button></div>
              </div>
            `;
          }).join('') || '<p class="small">No disputed territories match your query.</p>'}
        </div>
      `;

      out.querySelectorAll('[data-fly]').forEach(btn => {
        btn.onclick = () => {
          const f = rows[Number(btn.dataset.fly)];
          const c = f?.geometry?.coordinates;
          const p = f?.properties || {};
          if (!c) return;
          ensureGroundlineOverlay('showDisputed');
          flyToPoint(c[0], c[1], 6.4,
            `<strong>${esc(p.name)}</strong><p class="small"><b>Administered by:</b> ${esc(p.administered_by)}<br><b>Claimed by:</b> ${esc(p.claimed_by)}<br><b>Status:</b> ${esc(p.legal_status)}<br><b>Source:</b> ${esc(p.source)}</p>`,
            p.name
          );
        };
      });
    };

    $('dt-disp-q').oninput = e => { st.q = e.target.value; paint(); };
    $('dt-disp-st').querySelectorAll('[data-st]').forEach(b => {
      b.onclick = () => {
        st.status = b.dataset.st;
        $('dt-disp-st').querySelectorAll('[data-st]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.st === st.status)));
        paint();
      };
    });
    paint();
  };

  /* --------------------------------------------------------------------------
   * SHARED CORRIDORS + ACTORS DIRECTORY (Political & Sociological)
   * -------------------------------------------------------------------------- */
  const renderCorridorsActorsDrawer = async (body, cfg) => {
    body.innerHTML = `<div class="spec-card"><span class="k-lbl">Loading Directory</span><p class="small">${esc(cfg.loadingMsg)}</p></div>`;
    const [corFc, actDoc, flagsFc] = await Promise.all([loadData('corridors'), loadData('actors'), loadData('flags')]);
    if (state.activeTool !== cfg.toolId) return;

    const corridors = (corFc?.features || []).filter(f =>
      String(f.properties?.dim || f.properties?.dimension || '').toLowerCase() === cfg.dim
    );
    const actors = (actDoc?.actors || []).filter(a =>
      String(a.domain || a.dim || '').toLowerCase() === cfg.dim
    );
    const regions = ['ALL', ...new Set(corridors.map(f => f.properties?.region).filter(Boolean))].slice(0, 10);
    const coordsByIso = {};
    for (const f of (flagsFc?.features || [])) {
      const iso = f.properties?.iso3;
      if (iso && Array.isArray(f.geometry?.coordinates)) coordsByIso[iso] = f.geometry.coordinates;
    }

    const st = state[cfg.stateKey];

    body.innerHTML = `
      <div class="spec-card">
        <span class="k-lbl">${esc(cfg.kicker)}</span>
        <p class="small">${esc(cfg.intro)}</p>
        <div class="seg-toggle" id="dt-ca-tab">
          <button type="button" data-tab="corridors" aria-pressed="${st.tab === 'corridors'}">Corridors (${corridors.length})</button>
          <button type="button" data-tab="actors" aria-pressed="${st.tab === 'actors'}">${esc(cfg.actorsTabLabel)} (${actors.length})</button>
        </div>
        <input type="search" id="dt-ca-q" value="${esc(st.q)}" placeholder="${esc(cfg.placeholder)}" aria-label="${esc(cfg.kicker)} search">
        <div class="filter-pills" id="dt-ca-pills"></div>
      </div>
      <div id="dt-ca-out"></div>
    `;

    const paintPills = () => {
      const pills = $('dt-ca-pills');
      if (!pills) return;
      if (st.tab === 'corridors') {
        pills.innerHTML = regions.map(r =>
          `<button type="button" data-reg="${esc(r)}" aria-pressed="${st.region === r}">${esc(r)}</button>`
        ).join('');
        pills.querySelectorAll('[data-reg]').forEach(b => {
          b.onclick = () => { st.region = b.dataset.reg; paintPills(); paintBody(); };
        });
      } else {
        pills.innerHTML = cfg.actorCats.map(([k, l]) =>
          `<button type="button" data-acat="${esc(k)}" aria-pressed="${st.actorCat === k}">${esc(l)}</button>`
        ).join('');
        pills.querySelectorAll('[data-acat]').forEach(b => {
          b.onclick = () => { st.actorCat = b.dataset.acat; paintPills(); paintBody(); };
        });
      }
    };

    const paintBody = () => {
      const out = $('dt-ca-out');
      if (!out) return;
      const q = st.q.trim().toLowerCase();

      if (st.tab === 'corridors') {
        const rows = corridors.filter(f => {
          const p = f.properties || {};
          if (st.region !== 'ALL' && p.region !== st.region) return false;
          if (!q) return true;
          return `${p.name || ''} ${p.region || ''} ${p.sub_type || ''} ${p.status || ''} ${(p.key_nodes || []).join(' ')} ${(p.countries_iso || []).join(' ')} ${(p.actors || []).join(' ')} ${p.detail || ''}`.toLowerCase().includes(q);
        });
        const stateSet = new Set(rows.flatMap(f => f.properties?.countries_iso || []));
        out.innerHTML = `
          <div class="kpi-grid">
            <div class="kpi-box"><span class="k-lbl">Corridors Shown</span><span class="k-val">${rows.length} / ${corridors.length}</span></div>
            <div class="kpi-box"><span class="k-lbl">States Linked</span><span class="k-val">${stateSet.size}</span></div>
          </div>
          <div class="list" style="margin-top:8px">
            ${rows.map((f, i) => {
              const p = f.properties || {};
              return `
                <div class="spec-card">
                  <div class="row"><strong>${esc(p.name)}</strong><span class="l-cnt">${esc(p.region || fmtSlug(p.theater))}</span></div>
                  <p class="small"><b>Status:</b> ${esc(fmtSlug(p.status))} · <b>Type:</b> ${esc(fmtSlug(p.sub_type))}<br><b>Key Nodes:</b> ${esc((p.key_nodes || []).join(' → ') || 'Regional')}<br><b>States:</b> ${esc((p.countries_iso || []).join(', ') || 'Multi-state')}</p>
                  <p class="small">${esc(p.detail || '')}${p.actors?.length ? `<br><b>Key Actors:</b> ${esc(p.actors.slice(0, 5).join(', '))}` : ''}</p>
                  <div class="actions"><button type="button" style="width:auto;justify-content:center" data-fly-cor="${i}">Frame Corridor on Map</button></div>
                </div>
              `;
            }).join('') || '<p class="small">No corridors match your current filter.</p>'}
          </div>
        `;
        out.querySelectorAll('[data-fly-cor]').forEach(btn => {
          btn.onclick = () => {
            const f = rows[Number(btn.dataset.flyCor)];
            const p = f?.properties || {};
            ensureGroundlineOverlay('showCorridors45');
            flyToLine(f?.geometry?.coordinates,
              `<strong>${esc(p.name)}</strong><p class="small"><b>Region:</b> ${esc(p.region)} · <b>Status:</b> ${esc(fmtSlug(p.status))}<br><b>Nodes:</b> ${esc((p.key_nodes || []).join(' → '))}</p><p class="small">${esc(p.detail)}<br><b>Source:</b> ${esc(p.source)}</p>`,
              p.name
            );
          };
        });
      } else {
        const rows = actors.filter(a => {
          if (st.actorCat !== 'all' && a.category !== st.actorCat) return false;
          if (!q) return true;
          return `${a.name || ''} ${a.acronym || ''} ${a.hq_country_iso || ''} ${a.region || ''} ${a.sub_type || ''} ${(a.operating_countries_iso || []).join(' ')} ${(a.key_assets || []).join(' ')} ${a.summary || ''}`.toLowerCase().includes(q);
        });
        out.innerHTML = `
          <div class="kpi-grid">
            <div class="kpi-box"><span class="k-lbl">${esc(cfg.actorsTabLabel)}</span><span class="k-val">${rows.length} / ${actors.length}</span></div>
            <div class="kpi-box"><span class="k-lbl">Linked Corridors</span><span class="k-val">${corridors.length}</span></div>
          </div>
          <div class="list" style="margin-top:8px">
            ${rows.map(a => {
              const ops = a.operating_countries_iso || [];
              const hqXy = coordsByIso[a.hq_country_iso];
              return `
                <div class="spec-card">
                  <div class="row"><strong>${esc(a.name)}</strong><span class="l-cnt">${esc(a.acronym || a.hq_country_iso || '')}</span></div>
                  <p class="small"><b>Role:</b> ${esc(fmtSlug(a.sub_type))} · <b>HQ:</b> ${esc(a.hq_country_iso || 'INTL')} · <b>Corridors:</b> ${(a.corridor_ids || []).length}<br><b>Footprint:</b> ${esc(ops.slice(0, 12).join(', '))}${ops.length > 12 ? '…' : ''}</p>
                  <p class="small">${esc(a.summary || '')}${a.key_assets?.length ? `<br><b>Assets:</b> ${esc(a.key_assets.join(' · '))}` : ''}${a.source ? ` <span class="l-cnt">${esc(a.source)}</span>` : ''}</p>
                  ${hqXy ? `<div class="actions"><button type="button" style="width:auto;justify-content:center" data-fly-hq="${esc(a.hq_country_iso)}" data-aname="${esc(a.name)}">Fly to HQ (${esc(a.hq_country_iso)})</button></div>` : ''}
                </div>
              `;
            }).join('') || '<p class="small">No actors match your search.</p>'}
          </div>
        `;
        out.querySelectorAll('[data-fly-hq]').forEach(btn => {
          btn.onclick = () => {
            const iso = btn.dataset.flyHq;
            const xy = coordsByIso[iso];
            if (!xy) return;
            flyToPoint(xy[0], xy[1], 5.5,
              `<strong>${esc(btn.dataset.aname)}</strong><p class="small"><b>HQ State:</b> ${esc(iso)}</p>`,
              btn.dataset.aname
            );
          };
        });
      }
    };

    $('dt-ca-tab').querySelectorAll('[data-tab]').forEach(b => {
      b.onclick = () => {
        st.tab = b.dataset.tab;
        $('dt-ca-tab').querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.tab === st.tab)));
        paintPills();
        paintBody();
      };
    });
    $('dt-ca-q').oninput = e => { st.q = e.target.value; paintBody(); };

    paintPills();
    paintBody();
  };

  /* --------------------------------------------------------------------------
   * SOCIOLOGICAL 1: Afro-Eurasia Displacement & Refugee Hub Ledger
   * -------------------------------------------------------------------------- */
  const renderDisplacementDrawer = async body => {
    body.innerHTML = '<div class="spec-card"><span class="k-lbl">Loading Humanitarian Ledger</span><p class="small">Fetching Afro-Eurasia displacement &amp; refugee hub telemetry…</p></div>';
    const fc = await loadData('soc');
    if (state.activeTool !== 'displacement') return;
    const hubs = (fc?.features || [])
      .filter(f => f.geometry?.type === 'Point')
      .sort((a, b) => (Number(b.properties?.displaced_est) || 0) - (Number(a.properties?.displaced_est) || 0));
    const st = state.displacement;

    body.innerHTML = `
      <div class="spec-card">
        <span class="k-lbl">Afro-Eurasia Displacement &amp; Refugee Hub Ledger</span>
        <p class="small">Coarse-regional humanitarian ledger across ${hubs.length} UNHCR/IOM/OCHA-monitored Refugee, IDP, Migration, and Food-Insecurity hubs. Shelter OpSec: regional centroids only.</p>
        <input type="search" id="dt-soc-q" value="${esc(st.q)}" placeholder="Search hub, region, country ISO (e.g. Darfur, SDN, ERI)…" aria-label="Search displacement hubs">
        <div class="filter-pills" id="dt-soc-kinds">
          ${SOC_HUB_KINDS.map(([k, l]) => `<button type="button" data-kind="${esc(k)}" aria-pressed="${st.kind === k}">${esc(l)}</button>`).join('')}
        </div>
      </div>
      <div id="dt-soc-out"></div>
    `;

    const paint = () => {
      const q = st.q.trim().toLowerCase();
      const rows = hubs.filter(f => {
        const p = f.properties || {};
        if (st.kind !== 'all' && p.kind !== st.kind) return false;
        if (!q) return true;
        return `${p.name || ''} ${p.country_iso || ''} ${p.kind || ''} ${p.detail || ''} ${p.source || ''}`.toLowerCase().includes(q);
      });
      const totalDisp = rows.reduce((acc, f) => acc + (Number(f.properties?.displaced_est) || 0), 0);
      const refIdpN = rows.filter(f => f.properties?.kind === 'refugee_hub' || f.properties?.kind === 'idp_hub').length;
      const migFoodN = rows.length - refIdpN;

      const out = $('dt-soc-out');
      if (!out) return;
      out.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-box"><span class="k-lbl">Total Displaced (Est.)</span><span class="k-val">${esc(fmtCompact(totalDisp))}</span><span class="k-delta k-warn">${totalDisp.toLocaleString()}</span></div>
          <div class="kpi-box"><span class="k-lbl">Matching Hubs</span><span class="k-val">${rows.length} / ${hubs.length}</span></div>
          <div class="kpi-box"><span class="k-lbl">Refugee / IDP Hubs</span><span class="k-val">${refIdpN}</span></div>
          <div class="kpi-box"><span class="k-lbl">Migration / Food</span><span class="k-val">${migFoodN}</span></div>
        </div>
        <div class="list" style="margin-top:8px">
          ${rows.map((f, i) => {
            const p = f.properties || {};
            const est = Number(p.displaced_est || 0);
            const cardCls = est >= 2000000 ? 'ox' : est >= 500000 ? 'warn' : '';
            const badgeCls = est >= 2000000 ? 'k-neg' : est >= 500000 ? 'k-warn' : 'k-pos';
            return `
              <div class="spec-card ${cardCls}">
                <div class="row"><strong>${esc(p.name)} (${esc(p.country_iso || 'REG')})</strong><span class="k-delta ${badgeCls}">${esc(fmtCompact(est))}</span></div>
                <p class="small"><b>Type:</b> ${esc(SOC_HUB_LABELS[p.kind] || fmtSlug(p.kind))} · <b>Displaced Est.:</b> ${est.toLocaleString()}</p>
                <p class="small">${esc(p.detail || '')}<br><b>Source:</b> ${esc(p.source || 'UNHCR / IOM / OCHA')}</p>
                <div class="actions"><button type="button" style="width:auto;justify-content:center" data-fly="${i}">Fly to Regional Hub</button></div>
              </div>
            `;
          }).join('') || '<p class="small">No displacement hubs match your filter.</p>'}
        </div>
      `;

      out.querySelectorAll('[data-fly]').forEach(btn => {
        btn.onclick = () => {
          const f = rows[Number(btn.dataset.fly)];
          const c = f?.geometry?.coordinates;
          const p = f?.properties || {};
          if (!c) return;
          ensureGroundlineOverlay('showSocGlobal');
          flyToPoint(c[0], c[1], 6.0,
            `<strong>${esc(p.name)} (${esc(p.country_iso)})</strong><p class="small"><b>Displaced Est.:</b> ${Number(p.displaced_est || 0).toLocaleString()} · <b>OpSec:</b> Coarse regional hub</p><p class="small">${esc(p.detail)}<br><b>Source:</b> ${esc(p.source)}</p>`,
            p.name
          );
        };
      });
    };

    $('dt-soc-q').oninput = e => { st.q = e.target.value; paint(); };
    $('dt-soc-kinds').querySelectorAll('[data-kind]').forEach(b => {
      b.onclick = () => {
        st.kind = b.dataset.kind;
        $('dt-soc-kinds').querySelectorAll('[data-kind]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.kind === st.kind)));
        paint();
      };
    });
    paint();
  };

  /* --------------------------------------------------------------------------
   * TOOL REGISTRY & LAUNCHER
   * -------------------------------------------------------------------------- */
  const contagion = (h, b) => {
    // Fractions of normal transits lost. Exposures are route-specific, not additive barrels.
    const freight = 100 * (10 / 30) * (1 - (1 - h) * (1 - b));
    const brent = 25 * h + 5 * b;
    return [freight, brent, 0.15 * freight, 0.1 * freight + 0.9 * brent];
  };

  const renderContagion = body => {
    body.innerHTML = `
      <div class="spec-card">
        <strong>Transit decline from normal</strong>
        <div class="filter-pills">
          <button type="button" data-shock="0,0">Reset</button>
          <button type="button" data-shock="0,50">Bab −50%</button>
          <button type="button" data-shock="50,50">Both −50%</button>
        </div>
        ${['Strait of Hormuz', 'Bab el-Mandeb'].map((name, i) => `
          <p><label>${name} <output></output><br>
          <input type="range" min="0" max="100" step="1" value="${i ? 50 : 20}" aria-label="${name} transit decline"></label></p>`).join('')}
        <div class="kpi-grid" aria-live="polite">
          ${['Freight surcharge', 'Brent sensitivity', 'Horn food imports', 'Horn fuel imports'].map(label =>
            `<div class="kpi-box"><span class="k-lbl">${label}</span><span class="k-val"></span></div>`).join('')}
        </div>
        <p class="small">Illustrative landed costs on exposed Horn routes. Scenario only. No live prices or national forecasts.</p>
      </div>
      <div class="spec-card">
        <strong>Oil flow exposed · million barrels/day</strong>
        <p data-flow></p>
        <p class="small"><a href="https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints" target="_blank" rel="noopener">EIA, 2024</a> · Hormuz 20.7 and Bab 4.1. Assumes unchanged cargo mix. Shipments may cross both, so flows are shown separately.</p>
        <p class="small"><a href="https://www.imf.org/en/Blogs/Articles/2024/03/07/red-sea-attacks-disrupt-global-trade" target="_blank" rel="noopener">IMF PortWatch, March 2024</a> · Suez trade fell 50% year over year in Jan–Feb. Cape diversions added 10 days or more on average.</p>
        <details><summary>Scenario assumptions</summary>
          <p class="small">Freight assumes independent disruptions on a 30-day voyage, with one 10-day delay if either passage fails. Delay probability equals one minus the product of the two remaining transit shares.</p>
          <p class="small">Assume full disruption adds 25% to Brent at Hormuz and 5% at Bab, scaled linearly and added. Food imports have a 15% freight share. Fuel has 10% freight and 90% crude exposure. These are illustrative assumptions, not IMF or EIA estimates.</p>
        </details>
      </div>`;
    const sliders = [...body.querySelectorAll('input')];
    const update = () => {
      const [h, b] = sliders.map(input => Number(input.value) / 100);
      body.querySelectorAll('output').forEach((out, i) => { out.value = sliders[i].value + '%'; });
      const values = contagion(h, b);
      body.querySelectorAll('.k-val').forEach((el, i) => { el.textContent = '+' + values[i].toFixed(1) + '%'; });
      body.querySelector('[data-flow]').textContent = `Hormuz ${(20.7 * h).toFixed(2)} · Bab ${(4.1 * b).toFixed(2)}`;
    };
    sliders.forEach(el => { el.oninput = update; });
    body.querySelectorAll('[data-shock]').forEach(btn => {
      btn.onclick = () => {
        btn.dataset.shock.split(',').forEach((v, i) => { sliders[i].value = v; });
        update();
      };
    });
    update();
  };

  const spillNodes = {
    saf: ['SDN · SAF', 37.22, 19.62], rsf: ['SDN · RSF', 24.89, 12.05],
    endf: ['ETH · ENDF', 38.75, 9.03], regional: ['ETH · Regional', 39.47, 13.5],
    eri: ['ERI · Eritrea', 38.93, 15.33], ber: ['SOM · Berbera', 45.01, 10.44],
    bos: ['SOM · Bosaso', 49.18, 11.28], mgq: ['SOM · Mogadishu', 45.32, 2.04],
    houthi: ['YEM · Houthis', 44.21, 15.35], plc: ['YEM · PLC', 45.03, 12.8],
  };

  // Analytical channels to monitor, not assertions of funding, affiliation or command.
  const spillRows = {
    IRN: ['Maritime escalation', ['houthi', 'saf'], ['eri', 'bos']],
    ISR: ['Red Sea shipping security', ['houthi'], ['eri', 'ber', 'plc']],
    USA: ['Diplomacy and security assistance', ['mgq', 'saf', 'rsf'], ['endf', 'regional', 'plc']],
    SAU: ['Ceasefire diplomacy', ['plc', 'houthi', 'saf', 'rsf'], ['eri', 'mgq']],
    ARE: ['Ports and logistics', ['ber', 'bos', 'plc'], ['rsf', 'saf', 'endf']],
    QAT: ['Mediation and development finance', ['mgq', 'saf'], ['rsf', 'regional']],
    TUR: ['Defence cooperation and access', ['mgq', 'endf'], ['ber', 'regional', 'eri']],
  };

  const renderSpillover = body => {
    body.innerHTML = `<div class="spec-card">
      <strong>Cross-theater exposure paths</strong>
      <p class="small">Select a city or port to focus the map. Secondary nodes are the first places to monitor. Tertiary nodes may see indirect effects. These scenarios imply no sponsorship or territorial control.</p>
      <div class="filter-pills">${['All', ...Object.keys(spillRows)].map(key =>
        `<button type="button" data-primary="${key}" aria-pressed="${key === 'All'}">${key}</button>`).join('')}</div>
      </div>` + Object.entries(spillRows).map(([actor, [channel, ...tiers]]) => `
      <div class="spec-card" data-row="${actor}">
        <strong>${actor} · ${channel}</strong>
        <div class="kpi-grid">${tiers.map((nodes, i) => `
          <div class="kpi-box"><span class="k-lbl">${i ? 'Tertiary' : 'Secondary'}</span>
            <div class="filter-pills">${nodes.map(id =>
              `<button type="button" data-node="${id}">${spillNodes[id][0]}</button>`).join('')}</div>
          </div>`).join('')}</div>
      </div>`).join('');
    body.querySelectorAll('[data-primary]').forEach(btn => {
      btn.onclick = () => {
        const selected = btn.dataset.primary;
        body.querySelectorAll('[data-primary]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        body.querySelectorAll('[data-row]').forEach(row => { row.hidden = selected !== 'All' && row.dataset.row !== selected; });
      };
    });
    body.querySelectorAll('[data-node]').forEach(btn => {
      btn.onclick = () => {
        const [label, lon, lat] = spillNodes[btn.dataset.node];
        const actor = btn.closest('[data-row]').dataset.row;
        const focus = actor + ' → ' + label;
        $('drawer').hidden = true;
        flyToPoint(lon, lat, 6.5, `<strong>${esc(focus)}</strong><p class="small">${esc(spillRows[actor][0])} · scenario focus only</p>`, focus);
      };
    });
  };

  const open = toolId => {
    if (toolId === 'spillover' && getDim() === 'political') return openDrawerShell(toolId, 'Cross-Theater Spillover Matrix', renderSpillover);
    if (toolId === 'contagion' && getDim() === 'economic') return openDrawerShell(toolId, 'Dual-Chokepoint Contagion Calculator', renderContagion);
    if (toolId === 'minerals') {
      openDrawerShell('minerals', 'Critical Minerals & Economic Hubs', renderMineralsDrawer);
    } else if (toolId === 'chokepoints') {
      openDrawerShell('chokepoints', 'Maritime Chokepoints Scorecard', renderChokepointsDrawer);
    } else if (toolId === 'ports') {
      openDrawerShell('ports', 'Ports & Airports Directory', renderPortsDrawer);
    } else if (toolId === 'regimes') {
      openDrawerShell('regimes', '76-State Regime & Alliance Matrix', renderRegimesDrawer);
    } else if (toolId === 'disputed') {
      openDrawerShell('disputed', 'Disputed Territories Legal Ledger', renderDisputedDrawer);
    } else if (toolId === 'pol-corridors') {
      openDrawerShell('pol-corridors', 'Political Corridors & Actors', body => renderCorridorsActorsDrawer(body, {
        toolId: 'pol-corridors',
        dim: 'political',
        stateKey: 'polCorridors',
        kicker: 'Political & Diplomatic Corridors Directory',
        intro: 'Browse 28 strategic diplomatic, mediation, and alignment corridors alongside 36 Afro-Eurasian regional blocs and mediation institutions.',
        loadingMsg: 'Fetching political corridors & diplomatic actors…',
        actorsTabLabel: 'Political Actors',
        placeholder: 'Search corridor, bloc, mediation track, ISO…',
        actorCats: [
          ['all', 'All Actors'],
          ['political_diplomatic_bloc', 'Diplomatic Blocs'],
          ['political_mediation_institution', 'Mediation & Institutions'],
        ],
      }));
    } else if (toolId === 'displacement') {
      openDrawerShell('displacement', 'Displacement & Refugee Hub Ledger', renderDisplacementDrawer);
    } else if (toolId === 'soc-corridors') {
      openDrawerShell('soc-corridors', 'Migration & Humanitarian Corridors', body => renderCorridorsActorsDrawer(body, {
        toolId: 'soc-corridors',
        dim: 'sociological',
        stateKey: 'socCorridors',
        kicker: 'Afro-Eurasia Migration & Humanitarian Corridors',
        intro: 'Browse 32 migration, remittance, and relief-access corridors alongside 34 UN humanitarian agencies and international relief actors.',
        loadingMsg: 'Fetching migration corridors & relief actors…',
        actorsTabLabel: 'Relief Actors',
        placeholder: 'Search corridor, UN agency, NGO, ISO…',
        actorCats: [
          ['all', 'All Agencies'],
          ['sociological_un_humanitarian', 'UN Humanitarian'],
          ['sociological_ngo_relief', 'NGO & Relief'],
        ],
      }));
    }
  };

  /* --------------------------------------------------------------------------
   * COMMAND DECK TOOLS TAB INJECTION (Economic, Political, Sociological ONLY)
   * -------------------------------------------------------------------------- */
  const DECK_CARDS = {
    economic: [
      {
        id: 'contagion', cls: '', title: 'Dual-Chokepoint Contagion Calculator',
        desc: 'Stress-test Hormuz and Bab el-Mandeb transit declines against freight, Brent and Horn import costs.',
        cta: 'Open Dual-Chokepoint Contagion Calculator',
      },
      {
        id: 'minerals',
        cls: '',
        title: 'Critical Minerals & Economic Hubs Explorer',
        desc: 'Search & filter 192 Afro-Eurasian oil/gas basins, cobalt/copper belts, rare earths, strategic minerals, renewables & economic hubs across all 7 categories.',
        cta: 'Open Minerals & Hubs Explorer',
      },
      {
        id: 'chokepoints',
        cls: 'ox',
        title: '14 Strategic Maritime Chokepoints Risk Scorecard',
        desc: 'Executive risk tiering (CRITICAL / ELEVATED / GUARDED), petroleum & LNG mb/d share, transit disruption telemetry, and one-click globe focus.',
        cta: 'Open Chokepoints Scorecard',
      },
      {
        id: 'ports',
        cls: '',
        title: 'Global Deepwater/Shallow Ports & Airports Directory',
        desc: 'Search 287 Afro-Eurasian deepwater terminals, feeder ports, and major strategic airports by name, country ISO, or draft/runway spec.',
        cta: 'Open Ports & Airports Directory',
      },
    ],
    political: [
      {
        id: 'spillover', cls: '', title: 'Cross-Theater Spillover Matrix',
        desc: 'Trace seven regional actors to secondary and tertiary exposure in the Horn and Yemen.',
        cta: 'Open Cross-Theater Spillover Matrix',
      },
      {
        id: 'regimes',
        cls: '',
        title: '76-State Regime, Leader & Alliance Matrix',
        desc: 'Filter 76 sovereign states by alliance bloc (IGAD, Arab League, GCC, AES, NATO, EU, BRICS+, SCO), search leaders/parties, and compare GDP, population & regimes.',
        cta: 'Open 76-State Regime Matrix',
      },
      {
        id: 'disputed',
        cls: 'warn',
        title: '28 Disputed Territories Legal Ledger',
        desc: 'Structured international-law ledger comparing de facto administrator, claimant states, and UN/ICJ/treaty framework status with direct globe fly-to.',
        cta: 'Open Disputed Territories Ledger',
      },
      {
        id: 'pol-corridors',
        cls: '',
        title: 'Political & Diplomatic Corridors Directory',
        desc: 'Inspect 28 active diplomatic & alignment corridors plus 36 regional blocs and mediation institutions across the Afro-Eurasian theater.',
        cta: 'Open Diplomatic Corridors & Actors',
      },
    ],
    sociological: [
      {
        id: 'displacement',
        cls: 'warn',
        title: 'Afro-Eurasia Displacement & Refugee Hub Ledger',
        desc: 'Live displaced-population KPI (~64M est.) across 70 coarse-centroid Refugee, IDP, Migration, and Food-Insecurity hubs with one-click regional fly-to.',
        cta: 'Open Displacement Hub Ledger',
      },
      {
        id: 'soc-corridors',
        cls: '',
        title: 'Afro-Eurasia Migration & Humanitarian Corridors Directory',
        desc: 'Explore 32 migration, remittance, and humanitarian-access corridors alongside 34 UN agencies and international relief actors.',
        cta: 'Open Migration Corridors & Actors',
      },
    ],
  };

  const syncToolsPane = () => {
    const pane = $('pane');
    if (!pane) return;
    const dim = getDim();
    if ((state.activeTool === 'contagion' && dim !== 'economic') ||
        (state.activeTool === 'spillover' && dim !== 'political')) {
      if ($('bodyPanel')?.querySelector('[data-flow],[data-primary]')) $('drawer').hidden = true;
      state.activeTool = '';
    }
    const toolsTabActive = document.querySelector('#inspector [data-tab="tools"]')?.getAttribute('aria-pressed') === 'true';
    const isSubTool = Boolean(pane.querySelector('button[data-tab="tools"]'));
    const cards = DECK_CARDS[dim];
    const existing = $('rsi-dim-deck-tools');

    if (!toolsTabActive || isSubTool || !cards) {
      if (existing) existing.remove();
      return;
    }
    if (existing && existing.dataset.dim === dim) return;
    if (existing) existing.remove();

    const wrap = document.createElement('div');
    wrap.id = 'rsi-dim-deck-tools';
    wrap.dataset.dim = dim;
    wrap.style.display = 'grid';
    wrap.style.gap = '10px';
    wrap.innerHTML = cards.map(c => `
      <div class="spec-card ${esc(c.cls)}">
        <strong>${esc(c.title)}</strong>
        <p class="small">${esc(c.desc)}</p>
        <div class="actions"><button type="button" data-dim-tool="${esc(c.id)}">${esc(c.cta)}</button></div>
      </div>
    `).join('');

    pane.prepend(wrap);
    wrap.querySelectorAll('[data-dim-tool]').forEach(btn => {
      btn.onclick = () => open(btn.dataset.dimTool);
    });
  };

  const boot = () => {
    syncToolsPane();
    const pane = $('pane');
    if (pane) {
      new MutationObserver(syncToolsPane).observe(pane, { childList: true });
    }
    const inspector = $('inspector');
    if (inspector) {
      new MutationObserver(syncToolsPane).observe(inspector, {
        attributes: true,
        subtree: true,
        attributeFilter: ['aria-pressed'],
      });
    }
    document.addEventListener('click', e => {
      if (e.target.closest('[data-dim],[data-tab]')) {
        setTimeout(syncToolsPane, 60);
      }
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { state, open, sync: syncToolsPane };
})();
