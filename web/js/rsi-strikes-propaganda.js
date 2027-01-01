'use strict';
/* Red Sea Intelligence — Sprint 5+7 Strikes Ledger, Propaganda Watch, Time-Scrubber Sync & ACLED Directory
 * Respects bottom time-scrubber windows (24h / 7d / 30d / 90d / All) via window.RSIHistory.
 */
window.RSIStrikesWatch = (() => {
  const hook = window.RSI_DECK_HOOK;
  if (!hook) return {};
  const $ = id => document.getElementById(id);
  const esc = hook.esc || (s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const state = {
    tab: 'strikes',     // 'strikes' | 'propaganda' | 'sources'
    weapon: 'all',
    grade: 'all',
    theater: 'ALL',
    syncTimeWindow: true,
    strikes: [],
    claims: [],
    acled: null,
  };

  const RHETORICAL_RULES = [
    ['Victory claim', /\b(liberated|captured|seized|victory|crushed|routed|control of)\b/i],
    ['Enemy losses', /\b(killed|eliminated|neutralized|destroyed|casualties|losses)\b/i],
    ['Atrocity accusation', /\b(massacre|genocide|war crime|civilians killed|shelling civilians|atrocity)\b/i],
    ['Foreign power blame', /\b(foreign|mercenaries|external|interference|sponsored|backed by)\b/i],
    ['Mobilisation', /\b(mobiliz|call to arms|recruit|conscript|reinforcement|alert)\b/i],
    ['Threat / warning', /\b(warn|retaliat|response|target|will strike|ultimatum)\b/i],
  ];

  const tagRhetoric = text => {
    const t = String(text || '');
    const tags = RHETORICAL_RULES.filter(([, rx]) => rx.test(t)).map(([lbl]) => lbl);
    return tags.length ? tags : ['Unverified claim'];
  };

  const inActiveWindow = dateStr => {
    if (!state.syncTimeWindow || !window.RSIHistory?.overlaps) return true;
    return window.RSIHistory.overlaps(dateStr);
  };

  const loadAll = async () => {
    const get = async p => { try { const r = await fetch('/' + p, { credentials: 'omit' }); return r.ok ? await r.json() : null; } catch { return null; } };
    const [st, unv, dir] = await Promise.all([
      get('data/v1/frontlines-et/strikes.json'),
      get('data/v1/frontlines-et/unverified-reports.json'),
      get('data/v1/sources/acled-adapted-directory.json'),
    ]);
    state.strikes = Array.isArray(st) ? st : (st?.strikes || st?.items || []);
    state.claims = Array.isArray(unv) ? unv : (unv?.reports || unv?.items || []);
    state.acled = dir;
  };

  const renderDrawer = node => {
    const bounds = window.RSIHistory?.bounds?.();
    const winLabel = bounds?.since && bounds?.until ? `${bounds.since} → ${bounds.until}` : 'All dates';
    const timeStrikes = state.strikes.filter(s => inActiveWindow(s.date));
    const timeClaims = state.claims.filter(c => inActiveWindow(c.date));
    const weapons = [...new Set(state.strikes.flatMap(s => s.weapons || [s.type || 'aerial']))].slice(0, 8);
    const filteredStrikes = timeStrikes.filter(s => {
      const wOk = state.weapon === 'all' || (s.weapons || []).includes(state.weapon) || s.type === state.weapon;
      const gOk = state.grade === 'all' || String(s.grade || '').toUpperCase() === state.grade;
      return wOk && gOk;
    });
    const totalMinFat = filteredStrikes.reduce((acc, s) => acc + (Number(s.fatalities_min) || 0), 0);

    let bodyHtml = '';
    if (state.tab === 'strikes') {
      bodyHtml = `
        <div class="kpi-grid">
          <div class="kpi-box"><span class="k-lbl">Strikes in Window</span><span class="k-val">${filteredStrikes.length}</span></div>
          <div class="kpi-box"><span class="k-lbl">Lower-Bound Fatalities</span><span class="k-val">${totalMinFat}</span></div>
        </div>
        <div class="layer-row"><label><input type="checkbox" id="sw-tsync" ${state.syncTimeWindow ? 'checked' : ''}><span>Sync with Time Scrubber (${esc(winLabel)})</span></label></div>
        <div class="filter-pills">
          ${['all','A','B','C'].map(g => `<button type="button" data-g="${g}" aria-pressed="${state.grade === g}">${g === 'all' ? 'All Grades' : 'Grade ' + g}</button>`).join('')}
        </div>
        <div class="filter-pills">
          <button type="button" data-w="all" aria-pressed="${state.weapon === 'all'}">All Platforms</button>
          ${weapons.map(w => `<button type="button" data-w="${esc(w)}" aria-pressed="${state.weapon === w}">${esc(w.replace(/_/g,' '))}</button>`).join('')}
        </div>
        <div class="list">
          ${filteredStrikes.slice(0, 35).map(s => `
            <div class="spec-card ${s.grade === 'C' ? 'warn' : 'ox'}">
              <div class="row"><strong>${esc(s.date || 'Undated')} · ${esc((s.type || 'strike').replace(/_/g,' '))}</strong><span class="k-delta ${s.counts_in_totals ? 'k-pos' : 'k-warn'}">Grade ${esc(s.grade || 'C')}</span></div>
              <p class="small"><b>Platforms:</b> ${esc((s.weapons || []).join(', ') || 'Unspecified')} · <b>Actors:</b> ${esc((s.actors || []).join(', ') || 'Unspecified')}${s.fatalities_min != null ? ` · <b>Min Killed:</b> ${esc(s.fatalities_min)}` : ''}</p>
              ${s.summary || s.headline ? `<p class="small">${esc(String(s.summary || s.headline).slice(0, 180))}</p>` : ''}
              ${s.source_url ? `<a class="small" href="${esc(s.source_url)}" target="_blank" rel="noopener">Frontlines.et Source ↗</a>` : ''}
            </div>
          `).join('') || '<p class="small">No strike records in this time window. Toggle off Time Scrubber sync or widen to 90d / All.</p>'}
        </div>
      `;
    } else if (state.tab === 'propaganda') {
      bodyHtml = `
        <div class="spec-card warn">
          <strong>Quarantined Claims — Never Alters Map Control</strong>
          <p class="small">Single-source combatant statements &amp; unverified leads (<code>counts_in_totals: false</code>). Window: ${esc(winLabel)}.</p>
          <div class="layer-row"><label><input type="checkbox" id="sw-tsync" ${state.syncTimeWindow ? 'checked' : ''}><span>Sync with Time Scrubber</span></label></div>
        </div>
        <div class="list">
          ${timeClaims.slice(0, 35).map(c => {
            const text = c.summary || c.headline || c.text || c.title || 'Unverified report';
            const tags = tagRhetoric(text);
            return `
              <div class="spec-card warn">
                <div class="row"><strong>${esc(c.date || 'Undated')} · ${esc(c.region || c.country_iso || 'Horn')}</strong><span class="k-delta k-warn">Claim Only</span></div>
                <p class="small">${esc(String(text).slice(0, 200))}</p>
                <p class="small"><b>Tags:</b> ${tags.map(t => `<span class="l-cnt">${esc(t)}</span>`).join(' ')}</p>
              </div>
            `;
          }).join('') || '<p class="small">No quarantined claims in this time window.</p>'}
        </div>
      `;
    } else {
      const theaters = state.acled?.theaters || {};
      const keys = Object.keys(theaters);
      const list = state.theater === 'ALL'
        ? keys.flatMap(k => (theaters[k].sources || []).map(s => ({ ...s, _iso: k })))
        : (theaters[state.theater]?.sources || []).map(s => ({ ...s, _iso: state.theater }));
      bodyHtml = `
        <div class="spec-card">
          <strong>ACLED-Adapted 7-Tier OSINT Directory</strong>
          <p class="small">${list.length} indexed outlets &amp; trackers across Yemen, Sudan, Ethiopia, and Somalia (ISO: SOM).</p>
          <div class="filter-pills">
            ${['ALL', ...keys].map(k => `<button type="button" data-th="${k}" aria-pressed="${state.theater === k}">${k}</button>`).join('')}
          </div>
        </div>
        <div class="list">
          ${list.map(s => `
            <div class="spec-card ${s.propaganda_watch ? 'warn' : ''}">
              <div class="row"><strong>${esc(s.name)}</strong><span class="l-cnt">${esc(s._iso)} · T${esc(s.tier)} · Gr ${esc(s.default_grade)}</span></div>
              <p class="small">${esc(s.focus)} (${esc((s.languages || []).join('/')).toUpperCase()})</p>
            </div>
          `).join('')}
        </div>
      `;
    }

    node.innerHTML = `
      <div class="seg-toggle">
        <button type="button" data-sw="strikes" aria-pressed="${state.tab === 'strikes'}">Strikes (${timeStrikes.length})</button>
        <button type="button" data-sw="propaganda" aria-pressed="${state.tab === 'propaganda'}">Claims (${timeClaims.length})</button>
        <button type="button" data-sw="sources" aria-pressed="${state.tab === 'sources'}">OSINT Sources</button>
      </div>
      ${bodyHtml}
    `;

    node.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { state.tab = b.dataset.sw; renderDrawer(node); });
    node.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { state.grade = b.dataset.g; renderDrawer(node); });
    node.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { state.weapon = b.dataset.w; renderDrawer(node); });
    node.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { state.theater = b.dataset.th; renderDrawer(node); });
    if ($('sw-tsync')) $('sw-tsync').onchange = e => { state.syncTimeWindow = e.target.checked; renderDrawer(node); };
  };

  const openWatchDrawer = () => {
    const drawer = $('drawer'), body = $('bodyPanel'), title = $('panelName');
    if (!drawer || !body || !title) return;
    if (!drawer.hidden && title.textContent === 'Strikes & Propaganda Watch') { drawer.hidden = true; return; }
    drawer.style.cssText = '';
    title.textContent = 'Strikes & Propaganda Watch';
    drawer.hidden = false;
    drawer.scrollTop = 0;
    renderDrawer(body);
  };

  const mountControls = () => {
    const bar = $('workbar');
    if (!bar || $('sw-watch-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'sw-watch-btn';
    btn.type = 'button';
    btn.textContent = 'Strikes';
    btn.title = 'Drone/Air Strikes Ledger, Propaganda Watch & ACLED OSINT Sources';
    btn.onclick = openWatchDrawer;
    const anchor = $('gl-atlas-btn') || $('alerts');
    if (anchor) anchor.after(btn); else bar.append(btn);
  };

  const boot = () => {
    mountControls();
    loadAll();
    const refreshIfOpen = () => {
      const drawer = $('drawer'), body = $('bodyPanel'), title = $('panelName');
      if (drawer && !drawer.hidden && title?.textContent === 'Strikes & Propaganda Watch') renderDrawer(body);
    };
    window.addEventListener('rsi:telemetry', refreshIfOpen);
    document.addEventListener('click', e => { if (e.target.closest('#dates,#windows')) setTimeout(refreshIfOpen, 60); });
    document.addEventListener('change', e => { if (e.target.closest('#dates')) setTimeout(refreshIfOpen, 60); });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { state, open: openWatchDrawer };
})();
