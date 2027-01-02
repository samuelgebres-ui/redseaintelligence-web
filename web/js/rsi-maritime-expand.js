'use strict';
(() => {
  const ROOT = (document.body && document.body.dataset && document.body.dataset.root) || '../';
  const CHOKEPOINT_URLS = [
    '/data/v1/geo/maritime-chokepoints.geojson',
    ROOT + 'data/v1/geo/maritime-chokepoints.geojson',
  ];
  const PORTS_URLS = [
    '/data/v1/geo/afro-eurasia-ports-airports.geojson',
    ROOT + 'data/v1/geo/afro-eurasia-ports-airports.geojson',
  ];
  const MAP_ECON_URL = '/map/?dim=economic';
  const WEATHER_TIMEOUT_MS = 7000;

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));

  async function fetchFirstJson(urls) {
    for (const url of urls) {
      try {
        const res = await fetch(url, { credentials: 'omit' });
        if (res.ok) return await res.json();
      } catch {
        // try next fallback URL
      }
    }
    return null;
  }

  async function fetchWithTimeout(url, ms) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
    try {
      const res = await fetch(url, {
        credentials: 'omit',
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function injectStyles() {
    if (document.getElementById('rsi-maritime-expand-styles')) return;
    const style = document.createElement('style');
    style.id = 'rsi-maritime-expand-styles';
    style.textContent = `
      .rsi-mx-wrap {
        margin-top: 28px;
        color: var(--ink, var(--ink-primary, #302C2A));
      }
      .rsi-mx-section {
        margin-top: 28px;
      }
      .rsi-mx-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px 14px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }
      .rsi-mx-meta {
        font: 12px/1.4 var(--fm, ui-monospace, monospace);
        color: var(--mute, var(--ink-muted, #5D5651));
      }
      .rsi-mx-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px 12px;
        margin: 12px 0 14px;
      }
      .rsi-mx-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .rsi-mx-btn {
        appearance: none;
        background: var(--s, var(--bg-surface, var(--paper, #FFFFFF)));
        color: var(--ink, var(--ink-primary, #302C2A));
        border: 1px solid var(--rule, var(--border-line, #CFC7BD));
        border-radius: 4px;
        padding: 6px 11px;
        min-height: 36px;
        font: 600 12px/1.2 var(--fm, ui-monospace, monospace);
        letter-spacing: .03em;
        cursor: pointer;
        transition: border-color .15s ease, background-color .15s ease, color .15s ease;
      }
      .rsi-mx-btn:hover {
        border-color: var(--accent, var(--ox, var(--brand-accent, #AE3929)));
        background: var(--u, var(--bg-subtle, #F2EDE6));
      }
      .rsi-mx-btn[aria-pressed="true"] {
        background: var(--accent, var(--ox, var(--brand-accent, #AE3929)));
        border-color: var(--accent, var(--ox, var(--brand-accent, #AE3929)));
        color: var(--paper, var(--bg-canvas, #FBF9F6));
      }
      .rsi-mx-search {
        flex: 1 1 220px;
        max-width: 340px;
        min-height: 36px;
        padding: 6px 11px;
        background: var(--s, var(--bg-surface, #FFFFFF));
        color: var(--ink, var(--ink-primary, #302C2A));
        border: 1px solid var(--rule, var(--border-line, #CFC7BD));
        border-radius: 4px;
        font: 13.5px/1.3 var(--fu, sans-serif);
      }
      .rsi-mx-search::placeholder {
        color: var(--mute, var(--ink-muted, #5D5651));
      }
      .rsi-mx-search:focus {
        outline: 2px solid var(--focus, var(--accent, var(--ox, #AE3929)));
        outline-offset: 1px;
      }
      .rsi-mx-strip {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
        gap: 10px;
        margin: 12px 0 14px;
      }
      .rsi-mx-wx {
        background: var(--s, var(--bg-surface, #FFFFFF));
        border: 1px solid var(--rule, var(--border-line, #CFC7BD));
        border-radius: 6px;
        padding: 11px 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }
      .rsi-mx-wx-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 6px;
      }
      .rsi-mx-wx-name {
        font: 600 13px/1.25 var(--fu, sans-serif);
        color: var(--ink, var(--ink-primary, #302C2A));
        overflow-wrap: anywhere;
      }
      .rsi-mx-wx-metrics {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
        font: 12.5px/1.3 var(--fm, ui-monospace, monospace);
        font-variant-numeric: tabular-nums;
        color: var(--ink, var(--ink-primary, #302C2A));
      }
      .rsi-mx-wx-metrics span {
        color: var(--mute, var(--ink-muted, #5D5651));
        font-size: 11px;
        display: block;
      }
      .rsi-mx-wx-metrics b {
        font-weight: 700;
        color: var(--ink, var(--ink-primary, #302C2A));
      }
      .rsi-mx-badge {
        display: inline-block;
        white-space: nowrap;
        font: 700 10.5px/1.3 var(--fm, ui-monospace, monospace);
        text-transform: uppercase;
        letter-spacing: .06em;
        padding: 2px 7px;
        border-radius: 3px;
        border: 1px solid currentColor;
      }
      .rsi-mx-badge--critical {
        color: var(--status-strike, var(--accent, var(--ox, #AE3929)));
      }
      .rsi-mx-badge--elevated {
        color: var(--a, var(--status-caution, #794500));
      }
      .rsi-mx-badge--guarded {
        color: var(--teal, var(--status-verified, #0F675F));
      }
      .rsi-mx-badge--muted {
        color: var(--mute, var(--ink-muted, #5D5651));
      }
      .rsi-mx-badge--deep {
        color: var(--b, var(--status-telemetry, #075B83));
      }
      .rsi-mx-badge--shallow {
        color: var(--teal, var(--status-verified, #0F675F));
      }
      .rsi-mx-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin: 12px 0 14px;
      }
      .rsi-mx-card {
        background: var(--s, var(--bg-surface, #FFFFFF));
        border: 1px solid var(--rule, var(--border-line, #CFC7BD));
        border-radius: 6px;
        padding: 15px 16px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
        overflow-wrap: break-word;
      }
      .rsi-mx-card-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
      }
      .rsi-mx-card-title {
        margin: 0;
        font: 700 17px/1.25 var(--fd, Georgia, serif);
        color: var(--ink, var(--ink-primary, #302C2A));
      }
      .rsi-mx-dl {
        margin: 0;
        display: grid;
        gap: 6px;
        font-size: 13.5px;
        line-height: 1.45;
      }
      .rsi-mx-dl div {
        margin: 0;
      }
      .rsi-mx-dl dt {
        font: 600 10.5px/1.3 var(--fm, ui-monospace, monospace);
        text-transform: uppercase;
        letter-spacing: .05em;
        color: var(--mute, var(--ink-muted, #5D5651));
      }
      .rsi-mx-dl dd {
        margin: 1px 0 0;
        color: var(--ink, var(--ink-primary, #302C2A));
      }
      .rsi-mx-card-foot {
        margin-top: auto;
        padding-top: 8px;
        border-top: 1px solid var(--rule, var(--border-line, #CFC7BD));
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        font-size: 12px;
        color: var(--mute, var(--ink-muted, #5D5651));
      }
      .rsi-mx-maplink {
        font: 600 12px/1.3 var(--fm, ui-monospace, monospace);
        color: var(--accent, var(--ox, var(--brand-accent, #AE3929)));
        text-decoration: none;
        white-space: nowrap;
      }
      .rsi-mx-maplink:hover {
        text-decoration: underline;
      }
      .rsi-mx-table-scroll {
        max-height: 540px;
        overflow: auto;
        -webkit-overflow-scrolling: touch;
        border: 1px solid var(--rule, var(--border-line, #CFC7BD));
        border-radius: 6px;
        background: var(--s, var(--bg-surface, #FFFFFF));
        margin: 0 0 12px;
      }
      .rsi-mx-table-scroll table {
        margin: 0;
        width: 100%;
        border-collapse: collapse;
      }
      .rsi-mx-table-scroll thead th {
        position: sticky;
        top: 0;
        z-index: 1;
        background: var(--u, var(--bg-subtle, #F2EDE6));
      }
      .rsi-mx-port-detail {
        display: block;
        margin-top: 2px;
        font-size: 12px;
        color: var(--mute, var(--ink-muted, #5D5651));
        font-weight: 400;
      }
      .rsi-mx-empty {
        padding: 18px 14px;
        text-align: center;
        color: var(--mute, var(--ink-muted, #5D5651));
        font-size: 13.5px;
      }
      @media screen and (max-width: 760px) {
        .rsi-mx-grid {
          grid-template-columns: 1fr;
        }
        .rsi-mx-search {
          max-width: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function riskBadgeClass(risk) {
    const r = String(risk || '').toUpperCase();
    if (r === 'CRITICAL') return 'rsi-mx-badge rsi-mx-badge--critical';
    if (r === 'ELEVATED') return 'rsi-mx-badge rsi-mx-badge--elevated';
    return 'rsi-mx-badge rsi-mx-badge--guarded';
  }

  function seaStateLabel(waveM, windKt) {
    if (waveM == null && windKt == null) return { text: 'Offline', cls: 'rsi-mx-badge--muted' };
    const w = waveM ?? 0;
    const k = windKt ?? 0;
    if (w >= 4.0 || k >= 34) return { text: 'High', cls: 'rsi-mx-badge--critical' };
    if (w >= 2.5 || k >= 22) return { text: 'Rough', cls: 'rsi-mx-badge--elevated' };
    if (w >= 1.25 || k >= 14) return { text: 'Moderate', cls: 'rsi-mx-badge--elevated' };
    if (w >= 0.5 || k >= 7) return { text: 'Slight', cls: 'rsi-mx-badge--guarded' };
    return { text: 'Calm', cls: 'rsi-mx-badge--guarded' };
  }

  function fmtCoord(coords) {
    if (!Array.isArray(coords) || coords.length < 2) return '—';
    const lon = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '—';
    const ns = lat >= 0 ? 'N' : 'S';
    const ew = lon >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lon).toFixed(2)}°${ew}`;
  }

  function shortChokepointName(name) {
    return String(name || '')
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/\s*&\s*Black Sea Grain Corridor/i, ' / Black Sea')
      .replace(/\s*&\s*Baltic Approaches/i, ' / Baltic')
      .replace(/\s*\/\s*Berbera–Bosaso Approach/i, '')
      .replace(/\s*Maritime Approach/i, '')
      .replace(/\s*\/\s*Kharg Island Terminal/i, ' / Kharg')
      .trim();
  }

  async function fetchLiveSeaState(chokepoints) {
    if (!chokepoints.length) return { ok: false, items: [] };
    const lats = chokepoints.map((f) => Number(f.geometry.coordinates[1]).toFixed(3)).join(',');
    const lons = chokepoints.map((f) => Number(f.geometry.coordinates[0]).toFixed(3)).join(',');

    const marineUrl =
      'https://marine-api.open-meteo.com/v1/marine?latitude=' +
      encodeURIComponent(lats) +
      '&longitude=' +
      encodeURIComponent(lons) +
      '&current=wave_height,wave_period';

    const windUrl =
      'https://api.open-meteo.com/v1/forecast?latitude=' +
      encodeURIComponent(lats) +
      '&longitude=' +
      encodeURIComponent(lons) +
      '&current=wind_speed_10m&wind_speed_unit=kn';

    const [marineRes, windRes] = await Promise.allSettled([
      fetchWithTimeout(marineUrl, WEATHER_TIMEOUT_MS),
      fetchWithTimeout(windUrl, WEATHER_TIMEOUT_MS),
    ]);

    const marineArr =
      marineRes.status === 'fulfilled'
        ? Array.isArray(marineRes.value)
          ? marineRes.value
          : [marineRes.value]
        : null;
    const windArr =
      windRes.status === 'fulfilled'
        ? Array.isArray(windRes.value)
          ? windRes.value
          : [windRes.value]
        : null;

    if (!marineArr && !windArr) {
      return { ok: false, items: [] };
    }

    const items = chokepoints.map((f, idx) => {
      const m = marineArr && marineArr[idx] && marineArr[idx].current ? marineArr[idx].current : null;
      const w = windArr && windArr[idx] && windArr[idx].current ? windArr[idx].current : null;
      return {
        waveHeight: m && typeof m.wave_height === 'number' ? m.wave_height : null,
        wavePeriod: m && typeof m.wave_period === 'number' ? m.wave_period : null,
        windSpeed: w && typeof w.wind_speed_10m === 'number' ? w.wind_speed_10m : null,
      };
    });

    return {
      ok: true,
      updatedUtc: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
      items,
    };
  }

  function appendSectionNavLinks() {
    const nav = document.querySelector('main nav[aria-label="Maritime sections"]');
    if (!nav || nav.querySelector('a[href="#sea-state"]')) return;
    const links = [
      ['#sea-state', 'Sea-State'],
      ['#chokepoints', '14 Chokepoints'],
      ['#global-ports', '208 Ports'],
    ];
    for (const [href, label] of links) {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      nav.appendChild(a);
    }
  }

  function buildContainer(host) {
    const wrapper = document.createElement('div');
    wrapper.id = 'rsi-maritime-expand';
    wrapper.className = 'rsi-mx-wrap';
    wrapper.innerHTML = `
      <section id="sea-state" class="rsi-mx-section" aria-labelledby="rsi-mx-wx-h">
        <div class="bar">
          <span class="eyebrow">06　/　Live Marine Telemetry</span>
          <span class="rsi-mx-meta" id="rsi-mx-wx-status">Querying Open-Meteo Marine API…</span>
        </div>
        <div class="rsi-mx-head">
          <h2 id="rsi-mx-wx-h" style="margin:0;padding:0;border:0;">Live global sea-state &amp; chokepoint weather strip</h2>
          <button type="button" class="rsi-mx-btn" id="rsi-mx-wx-refresh">Refresh telemetry</button>
        </div>
        <p class="small">Real-time significant wave height (m) and 10 m surface wind speed (kt) sampled across all 14 monitored maritime chokepoints via Open-Meteo Marine &amp; Forecast APIs. Sheltered canals display surface wind where marine wave grids do not apply.</p>
        <div class="rsi-mx-strip" id="rsi-mx-wx-strip" role="region" aria-label="Live sea-state across 14 chokepoints"></div>
      </section>

      <section id="chokepoints" class="rsi-mx-section" aria-labelledby="rsi-mx-cp-h">
        <div class="bar">
          <span class="eyebrow">07　/　Strategic Bottlenecks</span>
          <span class="rsi-mx-meta" id="rsi-mx-cp-meta">14 global chokepoints</span>
        </div>
        <h2 id="rsi-mx-cp-h" style="margin-top:0;">14 global maritime chokepoints</h2>
        <p>Verified Afro-Eurasian and bypass maritime corridors with risk tier, energy transit share, operational threats, and source attribution.</p>
        <div class="rsi-mx-controls">
          <div class="rsi-mx-pills" id="rsi-mx-cp-filters" role="group" aria-label="Filter chokepoints by risk tier"></div>
          <a class="rsi-mx-maplink" href="${MAP_ECON_URL}">Open full economic layer on 3D Map ↗</a>
        </div>
        <div class="rsi-mx-grid" id="rsi-mx-cp-grid"></div>
      </section>

      <section id="global-ports" class="rsi-mx-section" aria-labelledby="rsi-mx-ports-h">
        <div class="bar">
          <span class="eyebrow">08　/　Afro-Eurasia Port Register</span>
          <span class="rsi-mx-meta" id="rsi-mx-ports-meta">Loading port register…</span>
        </div>
        <h2 id="rsi-mx-ports-h" style="margin-top:0;">208 Afro-Eurasia deepwater &amp; shallow ports</h2>
        <p>Filterable directory of deepwater commercial terminals and shallow regional feeder ports across the Afro-Eurasian maritime theater.</p>
        <div class="rsi-mx-controls">
          <div class="rsi-mx-pills" id="rsi-mx-port-filters" role="group" aria-label="Filter ports by depth class">
            <button type="button" class="rsi-mx-btn" data-port-filter="all" aria-pressed="true">All</button>
            <button type="button" class="rsi-mx-btn" data-port-filter="deepwater_port" aria-pressed="false">Deepwater</button>
            <button type="button" class="rsi-mx-btn" data-port-filter="shallow_port" aria-pressed="false">Shallow</button>
          </div>
          <input type="search" class="rsi-mx-search" id="rsi-mx-port-search" placeholder="Search port name or ISO (e.g. ERI, DJI, Suez)…" aria-label="Search ports by name or ISO code">
        </div>
        <div class="rsi-mx-table-scroll" tabindex="0" role="region" aria-label="Afro-Eurasia deepwater and shallow ports">
          <table>
            <thead>
              <tr>
                <th scope="col">Port</th>
                <th scope="col">ISO</th>
                <th scope="col">Class</th>
                <th scope="col">Spec / Draft</th>
                <th scope="col">Coordinates</th>
                <th scope="col">3D Map</th>
              </tr>
            </thead>
            <tbody id="rsi-mx-ports-tbody">
              <tr><td colspan="6" class="rsi-mx-empty">Loading ports…</td></tr>
            </tbody>
          </table>
        </div>
        <p class="small" id="rsi-mx-ports-foot">Source: Red Sea Intelligence geospatial register (<code>/data/v1/geo/afro-eurasia-ports-airports.geojson</code>).</p>
      </section>
    `;
    host.appendChild(wrapper);
    return wrapper;
  }

  function renderSeaState(stripEl, statusEl, chokepoints, wxResult) {
    if (!chokepoints.length) {
      stripEl.innerHTML = '<div class="rsi-mx-empty">Chokepoint coordinates unavailable.</div>';
      statusEl.textContent = 'Offline fallback';
      return;
    }

    if (!wxResult || !wxResult.ok) {
      statusEl.textContent = 'Offline fallback · Open-Meteo unreachable';
      stripEl.innerHTML = chokepoints
        .map((f) => {
          const p = f.properties || {};
          return `
            <div class="rsi-mx-wx">
              <div class="rsi-mx-wx-top">
                <span class="rsi-mx-wx-name">${esc(shortChokepointName(p.name))}</span>
                <span class="rsi-mx-badge rsi-mx-badge--muted">Offline</span>
              </div>
              <div class="rsi-mx-wx-metrics">
                <div><span>Wave</span><b>—</b></div>
                <div><span>Wind</span><b>—</b></div>
              </div>
              <span class="rsi-mx-meta">${esc(fmtCoord(f.geometry && f.geometry.coordinates))}</span>
            </div>
          `;
        })
        .join('');
      return;
    }

    statusEl.textContent = 'Open-Meteo Marine · ' + wxResult.updatedUtc;
    stripEl.innerHTML = chokepoints
      .map((f, idx) => {
        const p = f.properties || {};
        const d = wxResult.items[idx] || {};
        const state = seaStateLabel(d.waveHeight, d.windSpeed);
        const waveTxt =
          d.waveHeight != null
            ? d.waveHeight.toFixed(1) + ' m' + (d.wavePeriod != null ? ' · ' + Math.round(d.wavePeriod) + 's' : '')
            : 'Sheltered';
        const windTxt = d.windSpeed != null ? Math.round(d.windSpeed) + ' kt' : '—';
        return `
          <div class="rsi-mx-wx">
            <div class="rsi-mx-wx-top">
              <span class="rsi-mx-wx-name" title="${esc(p.name)}">${esc(shortChokepointName(p.name))}</span>
              <span class="rsi-mx-badge ${state.cls}">${esc(state.text)}</span>
            </div>
            <div class="rsi-mx-wx-metrics">
              <div><span>Wave</span><b>${esc(waveTxt)}</b></div>
              <div><span>Wind</span><b>${esc(windTxt)}</b></div>
            </div>
            <span class="rsi-mx-meta">${esc(fmtCoord(f.geometry && f.geometry.coordinates))}</span>
          </div>
        `;
      })
      .join('');
  }

  function renderChokepoints(gridEl, filtersEl, metaEl, chokepoints) {
    const counts = { ALL: chokepoints.length, CRITICAL: 0, ELEVATED: 0, GUARDED: 0 };
    for (const f of chokepoints) {
      const r = String((f.properties && f.properties.risk) || 'GUARDED').toUpperCase();
      if (counts[r] !== undefined) counts[r] += 1;
    }
    metaEl.textContent = `${counts.ALL} chokepoints · ${counts.CRITICAL} critical · ${counts.ELEVATED} elevated · ${counts.GUARDED} guarded`;

    let activeRisk = 'ALL';
    const tiers = [
      ['ALL', `All (${counts.ALL})`],
      ['CRITICAL', `Critical (${counts.CRITICAL})`],
      ['ELEVATED', `Elevated (${counts.ELEVATED})`],
      ['GUARDED', `Guarded (${counts.GUARDED})`],
    ];

    const paintFilters = () => {
      filtersEl.innerHTML = tiers
        .map(
          ([key, label]) =>
            `<button type="button" class="rsi-mx-btn" data-cp-risk="${key}" aria-pressed="${key === activeRisk}">${esc(label)}</button>`
        )
        .join('');
    };

    const paintCards = () => {
      const list =
        activeRisk === 'ALL'
          ? chokepoints
          : chokepoints.filter((f) => String((f.properties && f.properties.risk) || '').toUpperCase() === activeRisk);

      if (!list.length) {
        gridEl.innerHTML = '<div class="rsi-mx-empty">No chokepoints match the selected risk filter.</div>';
        return;
      }

      gridEl.innerHTML = list
        .map((f) => {
          const p = f.properties || {};
          const risk = String(p.risk || 'GUARDED').toUpperCase();
          return `
            <article class="rsi-mx-card">
              <div class="rsi-mx-card-head">
                <h3 class="rsi-mx-card-title">${esc(p.name)}</h3>
                <span class="${riskBadgeClass(risk)}">${esc(risk)}</span>
              </div>
              <dl class="rsi-mx-dl">
                <div>
                  <dt>Oil &amp; LNG Share</dt>
                  <dd>${esc(p.oil_lng_share || '—')}</dd>
                </div>
                <div>
                  <dt>Transit Note</dt>
                  <dd>${esc(p.transit_note || '—')}</dd>
                </div>
                <div>
                  <dt>Active Threats</dt>
                  <dd>${esc(p.threats || '—')}</dd>
                </div>
              </dl>
              <div class="rsi-mx-card-foot">
                <span>Source: ${esc(p.source || 'Multi-source OSINT')} · ${esc(fmtCoord(f.geometry && f.geometry.coordinates))}</span>
                <a class="rsi-mx-maplink" href="${MAP_ECON_URL}">Open on 3D Map ↗</a>
              </div>
            </article>
          `;
        })
        .join('');
    };

    filtersEl.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-cp-risk]');
      if (!btn) return;
      activeRisk = btn.dataset.cpRisk || 'ALL';
      paintFilters();
      paintCards();
    });

    paintFilters();
    paintCards();
  }

  function renderPorts(tbodyEl, filtersEl, searchEl, metaEl, ports) {
    const deepCount = ports.filter((f) => f.properties && f.properties.kind === 'deepwater_port').length;
    const shallowCount = ports.filter((f) => f.properties && f.properties.kind === 'shallow_port').length;

    const btnAll = filtersEl.querySelector('[data-port-filter="all"]');
    const btnDeep = filtersEl.querySelector('[data-port-filter="deepwater_port"]');
    const btnShallow = filtersEl.querySelector('[data-port-filter="shallow_port"]');
    if (btnAll) btnAll.textContent = `All (${ports.length})`;
    if (btnDeep) btnDeep.textContent = `Deepwater (${deepCount})`;
    if (btnShallow) btnShallow.textContent = `Shallow (${shallowCount})`;

    let activeKind = 'all';
    let query = '';

    const paintRows = () => {
      const q = query.trim().toLowerCase();
      const filtered = ports.filter((f) => {
        const p = f.properties || {};
        if (activeKind !== 'all' && p.kind !== activeKind) return false;
        if (!q) return true;
        const hay = `${p.name || ''} ${p.country_iso || ''} ${p.spec || ''} ${p.detail || ''}`.toLowerCase();
        return hay.includes(q);
      });

      metaEl.textContent = `Showing ${filtered.length} of ${ports.length} ports (${deepCount} deepwater · ${shallowCount} shallow)`;

      if (!filtered.length) {
        tbodyEl.innerHTML = '<tr><td colspan="6" class="rsi-mx-empty">No ports match your filter or search query.</td></tr>';
        return;
      }

      tbodyEl.innerHTML = filtered
        .map((f) => {
          const p = f.properties || {};
          const isDeep = p.kind === 'deepwater_port';
          const badgeCls = isDeep ? 'rsi-mx-badge rsi-mx-badge--deep' : 'rsi-mx-badge rsi-mx-badge--shallow';
          const badgeLabel = isDeep ? 'Deepwater' : 'Shallow';
          return `
            <tr>
              <th scope="row">
                ${esc(p.name)}
                ${p.detail ? `<span class="rsi-mx-port-detail">${esc(p.detail)}</span>` : ''}
              </th>
              <td class="mono">${esc(p.country_iso || '—')}</td>
              <td><span class="${badgeCls}">${badgeLabel}</span></td>
              <td class="mono">${esc(p.spec || '—')}</td>
              <td class="mono">${esc(fmtCoord(f.geometry && f.geometry.coordinates))}</td>
              <td><a class="rsi-mx-maplink" href="${MAP_ECON_URL}">Map ↗</a></td>
            </tr>
          `;
        })
        .join('');
    };

    filtersEl.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-port-filter]');
      if (!btn) return;
      activeKind = btn.dataset.portFilter || 'all';
      filtersEl.querySelectorAll('button[data-port-filter]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      paintRows();
    });

    searchEl.addEventListener('input', () => {
      query = searchEl.value || '';
      paintRows();
    });

    paintRows();
  }


  /* ===== LIVE IMF PORTWATCH + AIS + WIRE HYDRATION (ZERO CSS ADDED) ===== */
  const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const MONTHS_LONG = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  function fmtShort(iso) {
    const p = String(iso || '').split('-');
    if (p.length !== 3) return iso || '';
    return `${parseInt(p[2], 10)} ${MONTHS_SHORT[parseInt(p[1], 10) - 1] || p[1]}`;
  }
  function fmtFull(iso) {
    const p = String(iso || '').split('-');
    if (p.length !== 3) return iso || '';
    return `${parseInt(p[2], 10)} ${MONTHS_LONG[parseInt(p[1], 10) - 1] || p[1]} ${p[0]}`;
  }
  function fmtStamp(iso) {
    const p = String(iso || '').split('-');
    if (p.length !== 3) return iso || '';
    return `${parseInt(p[2], 10)} ${MONTHS_SHORT[parseInt(p[1], 10) - 1] || p[1]} ${p[0]}`;
  }
  function buildSparkSvg(daily, maxY, title, calls, prior) {
    const n = Math.max(1, daily.length);
    const scaleY = Math.max(1, maxY);
    const pts = daily.map((v, i) => {
      const x = Math.round(3 + (i / Math.max(1, n - 1)) * 174);
      const y = Math.round(39 - (v / scaleY) * 35);
      return [x, y];
    });
    const ptStr = pts.map(([x, y]) => `${x},${y}`).join(' ');
    const area = `M3 39 L${ptStr} L${pts[pts.length - 1][0]} 39Z`;
    const last = pts[pts.length - 1];
    const hi = Math.max(...daily, 0);
    const lbl = `${title} had ${calls} port calls, compared with ${prior} in the previous 30 days. Daily range 0 to ${hi}.`;
    return `<svg role="img" aria-label="${esc(lbl)}" width="100%" viewBox="0 0 180 44"><title>${esc(lbl)}</title><path stroke="#d8d1c9" d="M0 39h180 M0 4h180" stroke-width=".75"/><path fill="#0f675f" opacity=".10" d="${area}"/><polyline fill="none" stroke="#0f675f" stroke-width="2.3" stroke-linejoin="round" points="${ptStr}"/><circle cx="${last[0]}" cy="${last[1]}" r="2.7" fill="#0f675f"/></svg>`;
  }
  function buildPassagePlot(suez, bam) {
    const n = Math.min(suez.length, bam.length);
    if (n < 2) return null;
    const allV = suez.slice(0, n).map(r => r.n_total).concat(bam.slice(0, n).map(r => r.n_total));
    const maxV = Math.max(40, Math.ceil(Math.max(...allV) / 20) * 20);
    const yTick = (val) => Math.round(144 - (val / maxV) * 120);
    const toPts = (arr) => arr.slice(0, n).map((r, i) => {
      const x = Math.round(28 + (i / Math.max(1, n - 1)) * 290);
      const y = yTick(r.n_total);
      return `${x},${y}`;
    }).join(' ');
    const ticks = [0, Math.round(maxV * 0.33), Math.round(maxV * 0.66), maxV];
    const grid = ticks.map(v => {
      const y = yTick(v);
      return `<path stroke="#d8d1c9" d="M28 ${y}H318"/><text x="3" y="${y + 4}">${v}</text>`;
    }).join('');
    const d0 = fmtShort(suez[0].date);
    const dm = fmtShort(suez[Math.floor(n / 2)].date);
    const d1 = fmtShort(suez[n - 1].date);
    return `<text x="28" y="11" fill="#ae3929">Suez Canal</text><text x="170" y="11" fill="#0f675f">Bab el-Mandeb</text>${grid}<polyline fill="none" stroke="#ae3929" stroke-width="2.2" stroke-linejoin="round" points="${toPts(suez)}"/><polyline fill="none" stroke="#0f675f" stroke-width="2.2" stroke-dasharray="4 3" stroke-linejoin="round" points="${toPts(bam)}"/><text x="28" y="162">${esc(d0)}</text><text x="154" y="162">${esc(dm)}</text><text x="287" y="162">${esc(d1)}</text>`;
  }

  async function hydrateLiveMaritimeTelemetry() {
    const [portsLive, tonnage, shipsLive, rapidWire] = await Promise.all([
      fetchFirstJson(['/data/v1/maritime/portwatch-ports-live.json', ROOT + 'data/v1/maritime/portwatch-ports-live.json']),
      fetchFirstJson(['/data/v1/maritime/portwatch-tonnage.json', ROOT + 'data/v1/maritime/portwatch-tonnage.json']),
      fetchFirstJson(['/data/v1/live/ships-live.geojson', ROOT + 'data/v1/live/ships-live.geojson']),
      fetchFirstJson(['/data/v1/live/rapid-wire.json', ROOT + 'data/v1/live/rapid-wire.json']),
    ]);

    // 1. Hero stamp, lead copy, and 4 KPI numbers + Section 01 Nine-Port Matrix
    if (portsLive && Array.isArray(portsLive.ports) && portsLive.ports.length) {
      const latestIso = (tonnage && tonnage.latest_complete_utc) || portsLive.latest_complete_utc;
      const heroStamp = document.querySelector('#main > .bar .stamp');
      if (heroStamp && latestIso) heroStamp.textContent = `${fmtStamp(latestIso)} · LIVE`;

      const obsPorts = portsLive.ports.filter(p => p.observed);
      const rose = obsPorts.filter(p => (p.delta_30d || 0) > 0);
      const fell = obsPorts.filter(p => (p.delta_30d || 0) < 0);
      const biggestDrop = fell.slice().sort((a, b) => a.delta_30d - b.delta_30d)[0];
      const biggestRise = rose.slice().sort((a, b) => b.delta_30d - a.delta_30d)[0];
      const leadEl = document.querySelector('#main > .cover p.lead');
      if (leadEl && obsPorts.length) {
        const dirWord = 'rose';
        const dSign = portsLive.total_delta_30d >= 0 ? `+${portsLive.total_delta_30d}` : `${portsLive.total_delta_30d}`;
        let tail = '';
        if (biggestDrop) tail = ` ${biggestDrop.short} posted the largest decline (${biggestDrop.prior_30d} to ${biggestDrop.calls_30d} calls).`;
        else if (biggestRise) tail = ` ${biggestRise.short} led gains (${biggestRise.prior_30d} to ${biggestRise.calls_30d} calls).`;
        leadEl.textContent = `Live IMF PortWatch 30-day totals (${fmtShort(portsLive.window_start)} – ${fmtShort(portsLive.window_end)}): ${portsLive.total_calls_30d.toLocaleString()} calls (${dSign} vs. prior 30d); ${rose.length} of ${obsPorts.length} observed ports ${dirWord}.${tail}`;
      }

      const nums = document.querySelectorAll('#main > .numbers > span');
      if (nums.length >= 4) {
        const sign = portsLive.total_delta_30d >= 0 ? `+${portsLive.total_delta_30d}` : `${portsLive.total_delta_30d}`;
        nums[0].innerHTML = `<b>${portsLive.total_calls_30d.toLocaleString()}</b>Port calls`;
        nums[1].innerHTML = `<b>${esc(sign)}</b>Change`;
        nums[2].innerHTML = `<b>${portsLive.observed_ports}/${portsLive.total_ports}</b>Coverage`;
        nums[3].innerHTML = `<b>${portsLive.days}</b>Days`;
      }

      const portSec = document.getElementById('ports');
      if (portSec) {
        const eyes = portSec.querySelectorAll('.bar .eyebrow');
        if (eyes[0]) eyes[0].textContent = `01\u3000/\u3000${fmtShort(portsLive.window_start)} – ${fmtStamp(portsLive.window_end)}`;
        if (eyes[1]) eyes[1].textContent = `IMF PortWatch · Latest complete UTC day: ${portsLive.latest_complete_utc}`;
        const leadP = portSec.querySelector(':scope > p');
        if (leadP) leadP.textContent = `Each line shows daily calls on the same live scale, from zero to ${portsLive.max_daily}. The change below each total compares the preceding 30 days. Select a port to open its map.`;

        const rows = portSec.querySelectorAll(':scope > .wrap tbody tr');
        const byShort = new Map(portsLive.ports.map(p => [p.short.toLowerCase(), p]));
        rows.forEach((tr, idx) => {
          const thText = (tr.querySelector('th a')?.textContent || '').trim().toLowerCase();
          const pData = portsLive.ports[idx] || byShort.get(thText);
          if (!pData || !pData.observed) return;
          const tds = tr.querySelectorAll('td');
          if (tds[0]) tds[0].innerHTML = buildSparkSvg(pData.daily_30d, portsLive.max_daily, pData.short, pData.calls_30d, pData.prior_30d);
          if (tds[1]) {
            const dStr = pData.delta_30d >= 0 ? `+${pData.delta_30d}` : `${pData.delta_30d}`;
            tds[1].innerHTML = `<b>${pData.calls_30d}</b><br><span class="mono">${esc(dStr)}</span>`;
          }
        });

        // Update expandable daily matrix table + audit trail
        const det = portSec.querySelector('details');
        if (det && Array.isArray(portsLive.dates_30d)) {
          const dtbody = det.querySelector('tbody');
          if (dtbody) {
            dtbody.innerHTML = portsLive.dates_30d.map((d, di) => {
              const cells = obsPorts.map(p => `<td>${p.daily_30d[di] ?? 0}</td>`).join('');
              return `<tr><th scope="row">${esc(fmtShort(d))}</th>${cells}</tr>`;
            }).join('');
          }
          const trail = det.querySelector('.trail');
          if (trail) {
            trail.innerHTML = `Retrieved <bdi>${esc(portsLive.generated_at)}</bdi><br>SHA-256 of the response<br>${esc(portsLive.source_sha256 || '')}`;
          }
        }
      }
    }

    // 2. Section 02 Canal and Strait Transits (live from portwatch-tonnage.json)
    if (tonnage && Array.isArray(tonnage.suez) && tonnage.suez.length && Array.isArray(tonnage.bab_el_mandeb)) {
      const passSec = document.getElementById('passages');
      if (passSec) {
        const sSum = tonnage.suez.reduce((a, r) => a + (Number(r.n_total) || 0), 0);
        const bSum = tonnage.bab_el_mandeb.reduce((a, r) => a + (Number(r.n_total) || 0), 0);
        const pEl = passSec.querySelector(':scope > p');
        if (pEl) {
          pEl.innerHTML = `From ${esc(fmtFull(tonnage.suez[0].date))} to ${esc(fmtFull(tonnage.suez[tonnage.suez.length - 1].date))}, Suez recorded <b>${sSum.toLocaleString()}</b> transits and Bab el-Mandeb recorded <b>${bSum.toLocaleString()}</b>. The same vessel can cross both passages.`;
        }
        const plotSvg = passSec.querySelector('svg.plot');
        const svgInner = buildPassagePlot(tonnage.suez, tonnage.bab_el_mandeb);
        if (plotSvg && svgInner) plotSvg.innerHTML = svgInner;
      }
    }

    // 3. Section 03 Shipping Advisories live AIS + Wire sync notice
    const advSec = document.getElementById('advisories');
    if (advSec && (shipsLive || rapidWire)) {
      const shipCount = Array.isArray(shipsLive?.features) ? shipsLive.features.length : 0;
      const syncIso = (rapidWire && rapidWire.generated_at) || (shipsLive && shipsLive.generated_at) || '';
      const pEl = advSec.querySelector(':scope > p');
      if (pEl && syncIso) {
        const cleanUtc = syncIso.replace('T', ' ').replace('Z', ' UTC').slice(0, 20);
        pEl.textContent = `Live telemetry synced ${cleanUtc}${shipCount ? ` · ${shipCount.toLocaleString()} active AIS tracks in monitored corridors` : ''}. Check issuing authorities for real-time navigation revisions.`;
      }
    }
  }


  function mountMaritimeQuickGuide() {
    if (document.getElementById('rsi-maritime-quick-guide')) return;
    const anchor = document.querySelector('#main > .numbers');
    if (!anchor || !anchor.parentNode) return;
    const det = document.createElement('details');
    det.id = 'rsi-maritime-quick-guide';
    det.style.cssText = 'margin:10px 0 14px;border:1px solid var(--rule);border-left:3px solid var(--ox);border-radius:6px;background:var(--surface,var(--panel,transparent));font-family:var(--fu,sans-serif);';
    det.innerHTML =
      '<summary style="cursor:pointer;list-style:none;padding:9px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--ink);">' +
        '<span><span style="color:var(--ox);margin-right:6px;">◆</span>Quick Guide · New here? What you are looking at</span>' +
        '<span style="font-family:var(--fm,monospace);font-size:11px;color:var(--mute);font-weight:500;">Tap to read ▾</span>' +
      '</summary>' +
      '<div style="padding:2px 14px 14px;border-top:1px solid var(--rule);display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;font-size:12.5px;line-height:1.48;color:var(--mute);">' +
        '<div style="padding-top:8px;"><strong style="display:block;color:var(--ink);margin-bottom:3px;">1 · Why the Red Sea Matters</strong>Roughly a tenth of world trade squeezes past Eritrea, Djibouti, and Yemen through the Bab el-Mandeb strait. When ships get attacked, cargo detours around Africa—raising shipping costs globally.</div>' +
        '<div style="padding-top:8px;"><strong style="display:block;color:var(--ink);margin-bottom:3px;">2 · Diversion Mirror (Below)</strong>Compares live ships still taking the short Suez route versus ships detouring around the Cape of Good Hope, updated automatically from IMF satellite port data.</div>' +
        '<div style="padding-top:8px;"><strong style="display:block;color:var(--ink);margin-bottom:3px;">3 · 3D Corridor Wheel</strong>Each glowing arc links two countries by a real military base, port lease, or trade corridor. Tap <em>Red Sea Theater 7</em> or <em>Eritrean Region 11</em> to focus on the Horn &amp; Red Sea.</div>' +
        '<div style="padding-top:8px;"><strong style="display:block;color:var(--ink);margin-bottom:3px;">4 · Live Port Watch &amp; Sea State</strong>Tracks daily vessel arrivals at 9 Red Sea ports (including Massawa, Assab, Djibouti, Port Sudan &amp; Jeddah) alongside live wind and wave conditions at 14 chokepoints.</div>' +
      '</div>';
    anchor.parentNode.insertBefore(det, anchor.nextSibling);
  }

  async function init() {
    mountMaritimeQuickGuide();
    hydrateLiveMaritimeTelemetry().catch(() => {});
    const host = document.querySelector('main article') || document.querySelector('main');
    if (!host || document.getElementById('rsi-maritime-expand')) return;

    injectStyles();
    appendSectionNavLinks();
    const wrapper = buildContainer(host);

    const wxStrip = wrapper.querySelector('#rsi-mx-wx-strip');
    const wxStatus = wrapper.querySelector('#rsi-mx-wx-status');
    const wxRefresh = wrapper.querySelector('#rsi-mx-wx-refresh');
    const cpGrid = wrapper.querySelector('#rsi-mx-cp-grid');
    const cpFilters = wrapper.querySelector('#rsi-mx-cp-filters');
    const cpMeta = wrapper.querySelector('#rsi-mx-cp-meta');
    const portsTbody = wrapper.querySelector('#rsi-mx-ports-tbody');
    const portFilters = wrapper.querySelector('#rsi-mx-port-filters');
    const portSearch = wrapper.querySelector('#rsi-mx-port-search');
    const portsMeta = wrapper.querySelector('#rsi-mx-ports-meta');

    const [cpGeo, portsGeo] = await Promise.all([
      fetchFirstJson(CHOKEPOINT_URLS),
      fetchFirstJson(PORTS_URLS),
    ]);

    const chokepoints = Array.isArray(cpGeo && cpGeo.features) ? cpGeo.features : [];
    const allInfra = Array.isArray(portsGeo && portsGeo.features) ? portsGeo.features : [];
    const ports = allInfra
      .filter((f) => {
        const k = f && f.properties && f.properties.kind;
        return k === 'deepwater_port' || k === 'shallow_port';
      })
      .sort((a, b) => String(a.properties.name || '').localeCompare(String(b.properties.name || '')));

    renderChokepoints(cpGrid, cpFilters, cpMeta, chokepoints);
    renderPorts(portsTbody, portFilters, portSearch, portsMeta, ports);

    const loadWeather = async () => {
      if (wxRefresh) wxRefresh.disabled = true;
      if (wxStatus) wxStatus.textContent = 'Querying Open-Meteo Marine API…';
      try {
        const res = await fetchLiveSeaState(chokepoints);
        renderSeaState(wxStrip, wxStatus, chokepoints, res);
      } catch {
        renderSeaState(wxStrip, wxStatus, chokepoints, { ok: false, items: [] });
      } finally {
        if (wxRefresh) wxRefresh.disabled = false;
      }
    };

    if (wxRefresh) {
      wxRefresh.addEventListener('click', loadWeather);
    }
    loadWeather();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
