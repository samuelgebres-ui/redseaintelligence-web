'use strict';
/* Red Sea Intelligence — Expanded Multi-Theater Strikes Ledger, Propaganda Watch & 138-Source ACLED Directory
 * Reads data/v1/live/global-strikes-90d.json (213 strikes), data/v1/live/global-claims-90d.json (1,369 quarantined claims),
 * and data/v1/sources/acled-adapted-directory.json (138 vetted sources across 10 theaters).
 * Supports instant 24h / 7d / 30d / 90d / All-Time window filtering synced with the bottom time-scrubber.
 */
window.RSIStrikesWatch = (() => {
  const hook = window.RSI_DECK_HOOK;
  if (!hook) return {};
  const $ = id => document.getElementById(id);
  const esc = hook.esc || (s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const ANCHOR_MS = Date.parse('2027-01-01T23:59:59Z');
  const BUCKET_DAYS = { '24h': 1, '7d': 7, '30d': 30, '90d': 90, all: 99999 };

  const state = {
    tab: 'strikes',     // 'strikes' | 'propaganda' | 'sources'
    bucket: '30d',      // '24h' | '7d' | '30d' | '90d' | 'all'
    weapon: 'all',
    grade: 'all',
    theater: 'ALL',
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

  const inBucket = dateStr => {
    if (state.bucket === 'all') return true;
    const ms = Date.parse(String(dateStr || '').slice(0, 10) + 'T12:00:00Z');
    if (!Number.isFinite(ms)) return false;
    const diffDays = (ANCHOR_MS - ms) / 86400000;
    return diffDays >= -1 && diffDays <= BUCKET_DAYS[state.bucket];
  };

  const loadAll = async () => {
    const get = async p => { try { const r = await fetch('/' + p, { credentials: 'omit' }); return r.ok ? await r.json() : null; } catch { return null; } };
    const [st, cl, dir] = await Promise.all([
      get('data/v1/live/global-strikes-90d.json'),
      get('data/v1/live/global-claims-90d.json'),
      get('data/v1/sources/acled-adapted-directory.json'),
    ]);
    state.strikes = Array.isArray(st) ? st : (st?.items || st?.strikes || []);
    state.claims = Array.isArray(cl) ? cl : (cl?.items || cl?.claims || []);
    state.acled = dir;
  };

  const renderDrawer = node => {
    const timeStrikes = state.strikes.filter(s => inBucket(s.date));
    const timeClaims = state.claims.filter(c => inBucket(c.date));
    const weapons = [...new Set(timeStrikes.flatMap(s => s.weapons || [s.type || 'aerial']))].slice(0, 8);
    const filteredStrikes = timeStrikes.filter(s => {
      const wOk = state.weapon === 'all' || (s.weapons || []).includes(state.weapon) || s.type === state.weapon;
      const gOk = state.grade === 'all' || String(s.grade || '').toUpperCase() === state.grade;
      return wOk && gOk;
    });
    const totalMinFat = filteredStrikes.reduce((acc, s) => acc + (Number(s.fatalities_min) || 0), 0);

    const bucketBar = `
      <div class="filter-pills">
        ${[['24h','24H'],['7d','7D'],['30d','30D'],['90d','90D'],['all','ALL-TIME']].map(([k,l]) =>
          `<button type="button" data-bk="${k}" aria-pressed="${state.bucket === k}">${l}</button>`).join('')}
      </div>
    `;

    let bodyHtml = '';
    if (state.tab === 'strikes') {
      bodyHtml = `
        <div class="spec-card">
          <span class="k-lbl">Verified &amp; Attributed Strikes Ledger (Current to 2027-01-01)</span>
          <p class="small">Tracks drone strikes, airstrikes, missiles, and maritime attacks across the 45-country macro. Grade A/B = corroborated; Grade C = single-source claim.</p>
          ${bucketBar}
        </div>
        <div class="kpi-grid">
          <div class="kpi-box"><span class="k-lbl">Strikes (${state.bucket.toUpperCase()})</span><span class="k-val">${filteredStrikes.length}</span></div>
          <div class="kpi-box"><span class="k-lbl">Lower-Bound Fatalities</span><span class="k-val">${totalMinFat}</span></div>
        </div>
        <div class="filter-pills">
          ${['all','A','B','C'].map(g => `<button type="button" data-g="${g}" aria-pressed="${state.grade === g}">${g === 'all' ? 'All Grades' : 'Grade ' + g}</button>`).join('')}
        </div>
        <div class="filter-pills">
          <button type="button" data-w="all" aria-pressed="${state.weapon === 'all'}">All Platforms</button>
          ${weapons.map(w => `<button type="button" data-w="${esc(w)}" aria-pressed="${state.weapon === w}">${esc(String(w).replace(/_/g,' '))}</button>`).join('')}
        </div>
        <div class="list">
          ${filteredStrikes.slice(0, 45).map(s => `
            <div class="spec-card ${s.grade === 'C' ? 'warn' : 'ox'}">
              <div class="row"><strong>${esc(s.date || 'Undated')} · ${esc(s.country_iso || s.theater || 'REG')} · ${esc(String(s.type || 'strike').replace(/_/g,' '))}</strong><span class="k-delta ${s.counts_in_totals ? 'k-pos' : 'k-warn'}">Gr ${esc(s.grade || 'C')}</span></div>
              <p class="small"><b>Platforms:</b> ${esc((s.weapons || []).join(', ') || 'Unspecified')} · <b>Actors:</b> ${esc((s.actors || []).join(', ') || 'Unspecified')}${s.fatalities_min != null ? ` · <b>Min Killed:</b> ${esc(s.fatalities_min)}` : ''}</p>
              ${s.summary ? `<p class="small">${esc(String(s.summary).slice(0, 190))}</p>` : ''}
              ${s.source_url ? `<a class="small" href="${esc(s.source_url)}" target="_blank" rel="noopener">${esc(s.source || 'Source')} ↗</a>` : ''}
            </div>
          `).join('') || '<p class="small">No strike records in this window. Widen to 90D or ALL-TIME.</p>'}
        </div>
      `;
    } else if (state.tab === 'propaganda') {
      bodyHtml = `
        <div class="spec-card warn">
          <strong>Quarantined Claims &amp; Propaganda Watch (Never Alters Map Control)</strong>
          <p class="small">Single-source combatant statements &amp; unverified field reports (<code>counts_in_totals: false</code>). Tagged neutrally per Berkeley Protocol.</p>
          ${bucketBar}
        </div>
        <div class="list">
          ${timeClaims.slice(0, 45).map(c => {
            const text = c.summary || c.headline || c.text || c.title || 'Unverified report';
            const tags = tagRhetoric(text);
            return `
              <div class="spec-card warn">
                <div class="row"><strong>${esc(c.date || 'Undated')} · ${esc(c.country_iso || c.theater || 'REG')}</strong><span class="k-delta k-warn">Claim Only</span></div>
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
        ? keys.flatMap(k => (theaters[k].sources || []).map(s => ({ ...s, _th: k })))
        : (theaters[state.theater]?.sources || []).map(s => ({ ...s, _th: state.theater }));
      bodyHtml = `
        <div class="spec-card">
          <strong>ACLED-Adapted 7-Tier OSINT Source Directory (${list.length} Sources)</strong>
          <p class="small">Vetted open-source outlets, trackers, UN bodies &amp; monitored combatant feeds across ${keys.length} Afro-Eurasian theaters.</p>
          <div class="filter-pills">
            ${['ALL', ...keys].map(k => `<button type="button" data-th="${k}" aria-pressed="${state.theater === k}">${k.replace(/_/g,' ')}</button>`).join('')}
          </div>
        </div>
        <div class="list">
          ${list.map(s => `
            <div class="spec-card ${s.propaganda_watch ? 'warn' : ''}">
              <div class="row"><strong>${esc(s.name)}</strong><span class="l-cnt">${esc(s._th)} · T${esc(s.tier)} · Gr ${esc(s.default_grade)}</span></div>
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
        <button type="button" data-sw="sources" aria-pressed="${state.tab === 'sources'}">OSINT (${Object.values(state.acled?.theaters || {}).reduce((a,t)=>a+(t.sources?.length||0),0)})</button>
      </div>
      ${bodyHtml}
    `;

    node.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { state.tab = b.dataset.sw; renderDrawer(node); });
    node.querySelectorAll('[data-bk]').forEach(b => b.onclick = () => { state.bucket = b.dataset.bk; renderDrawer(node); });
    node.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { state.grade = b.dataset.g; renderDrawer(node); });
    node.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { state.weapon = b.dataset.w; renderDrawer(node); });
    node.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { state.theater = b.dataset.th; renderDrawer(node); });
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
    btn.title = '90-Day Multi-Theater Strikes Ledger, Quarantined Claims & 138 OSINT Sources';
    btn.onclick = openWatchDrawer;
    const anchor = $('gl-atlas-btn') || $('alerts');
    if (anchor) anchor.after(btn); else bar.append(btn);
  };

  const boot = () => {
    mountControls();
    loadAll();
    const syncFromBottomBar = e => {
      const btn = e.target.closest('#windows button');
      if (!btn) return;
      const txt = (btn.textContent || '').trim().toLowerCase();
      if (txt === '24h') state.bucket = '24h';
      else if (txt === '7d') state.bucket = '7d';
      else if (txt === '30d') state.bucket = '30d';
      else if (txt === '90d') state.bucket = '90d';
      else if (txt.includes('all')) state.bucket = 'all';
      const drawer = $('drawer'), body = $('bodyPanel'), title = $('panelName');
      if (drawer && !drawer.hidden && title?.textContent === 'Strikes & Propaganda Watch') renderDrawer(body);
    };
    document.addEventListener('click', syncFromBottomBar);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { state, open: openWatchDrawer };
})();
