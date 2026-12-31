'use strict';
(() => {
  const root = document.body.dataset.root || '../';
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDark = () => document.documentElement.dataset.theme === 'dark';

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const CLASS_META = {
    state_military:   { label: 'State Military',   short: 'Military',     shape: 'sphere',  dark: '#38BDF8', light: '#075B83' },
    regional_force:   { label: 'Regional Force',   short: 'Regional',     shape: 'ring',    dark: '#2DD4BF', light: '#0F675F' },
    paramilitary_nsa: { label: 'Paramilitary/NSA', short: 'Paramil/NSA',  shape: 'diamond', dark: '#F38F77', light: '#AE3929' },
    pmc_mercenary:    { label: 'PMC / Mercenary',  short: 'PMC',          shape: 'tri',     dark: '#F59E0B', light: '#794500' },
    igo_coalition:    { label: 'IGO / Coalition',  short: 'IGO',          shape: 'hex',     dark: '#A78BFA', light: '#5B21B6' },
    ngo_agency:       { label: 'NGO / Agency',     short: 'NGO',          shape: 'cross',   dark: '#34D399', light: '#047857' },
    port_corp:        { label: 'Port / Operator',  short: 'Ports',    shape: 'pent',    dark: '#FBBF24', light: '#92400E' },
  };

  const LENS_META = {
    all:          { label: 'All Lenses',        color: '#2DD4BF' },
    military:     { label: 'Military',          color: '#EF4444' },
    economic:     { label: 'Economic',          color: '#F59E0B' },
    political:    { label: 'Political',         color: '#38BDF8' },
    sociological: { label: 'Sociological',      color: '#A78BFA' },
    legal:        { label: 'Legal & Sanctions', color: '#F38F77' },
  };

  const REL_META = {
    arms_drone_supply:              { label: 'Arms & UAV Supply',        lens: 'military',     dark: '#38BDF8', light: '#0284C7' },
    troop_mercenary_deployment:     { label: 'Troop / PMC Deployment',   lens: 'military',     dark: '#F38F77', light: '#C2410C' },
    defense_pact_coalition:         { label: 'Defense Pact / Coalition', lens: 'military',     dark: '#2DD4BF', light: '#0F675F' },
    kinetic_hostility:              { label: 'Kinetic Hostility',        lens: 'military',     dark: '#EF4444', light: '#B91C1C' },
    direct_financial_funding:       { label: 'Financial Backing',        lens: 'economic',     dark: '#F59E0B', light: '#B45309' },
    port_corridor_trade:            { label: 'Port / Corridor Trade',    lens: 'economic',     dark: '#FBBF24', light: '#794500' },
    diplomatic_bloc_alignment:      { label: 'Diplomatic / Bloc',        lens: 'political',    dark: '#38BDF8', light: '#075B83' },
    kinship_displacement_link:      { label: 'Kinship / UNHCR Flow',     lens: 'sociological', dark: '#A78BFA', light: '#6D28D9' },
    sanctions_legal_accountability: { label: 'Sanctions / ICC / PoE',    lens: 'legal',        dark: '#FB7185', light: '#8C3242' },
  };

  const palette = () => isDark()
    ? {
        bg: '#0B0F14', surf: '#121821', subtle: '#182230', rule: '#233041',
        ink: '#F1F5F9', mute: '#94A3B8', accent: '#F38F77', teal: '#2DD4BF', amber: '#F59E0B',
        haloRing: 'rgba(56, 189, 248, 0.22)', innerWire: 'rgba(148, 163, 184, 0.11)',
        pillBg: 'rgba(11, 15, 20, 0.88)', reticleRing: 'rgba(45, 212, 191, 0.28)',
      }
    : {
        bg: '#FBF9F6', surf: '#FFFFFF', subtle: '#F2EDE6', rule: '#CFC7BD',
        ink: '#302C2A', mute: '#5D5651', accent: '#AE3929', teal: '#0F675F', amber: '#794500',
        haloRing: 'rgba(7, 91, 131, 0.24)', innerWire: 'rgba(93, 86, 81, 0.13)',
        pillBg: 'rgba(255, 255, 255, 0.92)', reticleRing: 'rgba(15, 103, 95, 0.28)',
      };

  async function fetchFirst(urls) {
    for (const u of urls) {
      try {
        const r = await fetch(u, { credentials: 'omit' });
        if (r.ok) return await r.json();
      } catch {}
    }
    return null;
  }

  function injectStyles() {
    if (document.getElementById('rsi-const3-styles')) return;
    const st = document.createElement('style');
    st.id = 'rsi-const3-styles';
    st.textContent = `
      .c3-shell{background:var(--s);color:var(--ink);display:flex;flex-direction:column}
      .c3-shell.expanded{position:fixed;inset:12px;z-index:120;border:1px solid var(--rule);border-radius:10px;box-shadow:0 24px 64px rgba(0,0,0,.6);overflow:hidden}
      .c3-top{padding:10px 14px;background:var(--u);border-bottom:1px solid var(--rule);display:flex;flex-direction:column;gap:8px}
      .c3-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between}
      .c3-group{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
      .c3-search-wrap{position:relative;flex:1 1 210px;max-width:300px}
      .c3-search{width:100%;min-height:34px;padding:6px 10px;border:1px solid var(--rule);border-radius:6px;background:var(--s);color:var(--ink);font:500 12.5px/1.2 var(--fs)}
      .c3-ac{position:absolute;left:0;right:0;top:100%;z-index:30;background:var(--s);border:1px solid var(--rule);border-radius:6px;max-height:240px;overflow-y:auto;box-shadow:0 12px 28px rgba(0,0,0,.35);margin-top:3px}
      .c3-ac button{width:100%;text-align:left;border:0;border-bottom:1px solid var(--rule);background:transparent;color:var(--ink);padding:7px 10px;cursor:pointer;font:500 12px/1.25 var(--fs);display:flex;justify-content:space-between;gap:8px}
      .c3-ac button:hover{background:var(--u)}
      .c3-pill{border:1px solid var(--rule);background:var(--s);color:var(--ink);border-radius:999px;padding:4px 10px;font:600 11px/1.2 var(--fm);cursor:pointer;display:inline-flex;align-items:center;gap:5px;min-height:30px}
      .c3-pill i{width:7px;height:7px;border-radius:50%;background:var(--c);display:inline-block}
      .c3-pill[aria-pressed="true"]{border-color:var(--teal);background:rgba(45,212,191,.16);color:var(--ink)}
      .c3-btn{border:1px solid var(--rule);background:var(--s);color:var(--ink);border-radius:5px;padding:5px 9px;font:600 11px/1.2 var(--fm);cursor:pointer;min-height:30px}
      .c3-btn:hover,.c3-btn[aria-pressed="true"]{border-color:var(--teal);color:var(--teal)}
      .c3-select{border:1px solid var(--rule);background:var(--s);color:var(--ink);border-radius:5px;padding:4px 8px;font:600 11px/1.2 var(--fm);min-height:30px}
      .c3-rel-drawer{padding:8px 10px;background:var(--s);border:1px solid var(--rule);border-radius:6px;display:flex;flex-wrap:wrap;gap:5px}
      .c3-stage{display:grid;grid-template-columns:minmax(0,1fr) 340px;height:clamp(560px,72vh,760px)}
      .c3-shell.expanded .c3-stage{flex:1;height:auto;min-height:0}
      .c3-canvas-wrap{position:relative;background:var(--leaf);overflow:hidden;min-height:460px}
      .c3-canvas-wrap canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}
      .c3-canvas-wrap canvas:active{cursor:grabbing}
      .c3-hud-badge{position:absolute;left:12px;top:10px;display:flex;gap:6px;flex-wrap:wrap;pointer-events:none}
      .c3-hud-chip{font:600 10.5px/1.2 var(--fm);background:var(--s);color:var(--ink);border:1px solid var(--rule);padding:4px 8px;border-radius:4px;opacity:.92}
      .c3-hint{position:absolute;left:12px;bottom:10px;font:500 11px/1.3 var(--fm);color:var(--mute);background:var(--s);border:1px solid var(--rule);padding:4px 9px;border-radius:4px;pointer-events:none;opacity:.92}
      .c3-inspector{border-left:1px solid var(--rule);background:var(--s);padding:14px 15px;overflow-y:auto;display:flex;flex-direction:column;gap:10px}
      .c3-inspector h3{margin:0;font:600 17px/1.25 var(--fd);color:var(--ink)}
      .c3-badge{display:inline-block;font:700 10px/1.2 var(--fm);text-transform:uppercase;letter-spacing:.05em;padding:3px 7px;border-radius:3px;border:1px solid currentColor}
      .c3-box{background:var(--u);border:1px solid var(--rule);border-radius:6px;padding:9px 11px;font-size:12.5px}
      .c3-nb-btn{width:100%;text-align:left;background:var(--u);border:1px solid var(--rule);border-radius:5px;padding:7px 9px;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;gap:2px}
      .c3-nb-btn:hover{border-color:var(--teal)}
      .c3-dyad-head{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center;text-align:center;background:var(--u);border:1px solid var(--teal);border-radius:6px;padding:9px}
      .c3-legend{display:flex;flex-wrap:wrap;gap:10px;padding:7px 14px;background:var(--u);border-top:1px solid var(--rule);font:500 11px/1.3 var(--fm);color:var(--mute)}
      @media(max-width:960px){.c3-stage{grid-template-columns:1fr;height:auto}.c3-canvas-wrap{height:430px;min-height:400px}.c3-inspector{border-left:0;border-top:1px solid var(--rule);max-height:460px}}
    `;
    document.head.appendChild(st);
  }

  // Draw 7 distinct entity class silhouettes
  function drawEntityGlyph(ctx, shape, x, y, r, fill, stroke, lw = 1.4) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    if (shape === 'sphere') {
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Subtle 3D specular highlight
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 'ring') {
      ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.45, r * 0.52, -0.35, 0, Math.PI * 2);
      ctx.strokeStyle = fill;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    } else if (shape === 'diamond') {
      ctx.moveTo(x, y - r * 1.25);
      ctx.lineTo(x + r * 1.1, y);
      ctx.lineTo(x, y + r * 1.25);
      ctx.lineTo(x - r * 1.1, y);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (shape === 'tri') {
      ctx.moveTo(x, y - r * 1.25);
      ctx.lineTo(x + r * 1.18, y + r * 0.95);
      ctx.lineTo(x - r * 1.18, y + r * 0.95);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (shape === 'hex') {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = x + Math.cos(a) * r * 1.15, py = y + Math.sin(a) * r * 1.15;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (shape === 'cross') {
      const s = r * 1.0;
      ctx.rect(x - s, y - s, s * 2, s * 2);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#0B0F14';
      ctx.lineWidth = Math.max(1.4, r * 0.26);
      ctx.beginPath();
      ctx.moveTo(x - s * 0.52, y); ctx.lineTo(x + s * 0.52, y);
      ctx.moveTo(x, y - s * 0.52); ctx.lineTo(x, y + s * 0.52);
      ctx.stroke();
    } else if (shape === 'pent') {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const px = x + Math.cos(a) * r * 1.18, py = y + Math.sin(a) * r * 1.18;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function mountConstellation(host, data) {
    if (!host || !data?.entities) return;
    const entities = data.entities;
    const period = ed => ed.evidence_years?.length ? [ed.date_basis,ed.evidence_years.join(' · ')].filter(Boolean).join(' ') : 'Undated';
    const references = urls => (urls || []).filter(u => /^https:\/\//i.test(u));
    host.setAttribute('aria-label', 'Strategic Constellation v' + data.version);
    if(!document.body.hasAttribute('data-workspace')){
      const counter = document.querySelector('.numbers b');
      if(counter?.parentElement.textContent.includes('Constellation Entities'))counter.textContent=entities.length;
    }
    const archive=data.edges||[];
    let edges=archive;
    // Historical windows show only years explicitly mentioned by the relationship evidence.
    function selectEra(value){
      const lo=Number(value), hi=lo===2020?2023:2025;
      edges=lo?archive.filter(ed=>{
        if(Array.isArray(ed.evidence_years))return ed.evidence_years.some(y=>y>=lo&&y<=hi);
        const years=Array.from((ed.evidence_basis||'').matchAll(/\b((?:19|20)\d\d)(?:\s*[–—-]\s*((?:19|20)\d\d))?\b/g));
        return years.some(([,a,b])=>Number(a)<=hi&&Number(b||a)>=lo);
      }):archive;
      adj.forEach(a=>a.length=0);
      for(const e of edges){adj.get(e.source)?.push(e);adj.get(e.target)?.push(e)}
      host.querySelector('#eraNote').textContent=lo?edges.length+' dated links · evidence years only':value==='full'?'All records, including undated':'Edition includes undated links';
      exitReticle();
    }
    const entMap = new Map(entities.map(e => [e.id, e]));

    // Build adjacency index
    const adj = new Map(entities.map(e => [e.id, []]));
    for (const ed of edges) {
      if (adj.has(ed.source) && adj.has(ed.target)) {
        adj.get(ed.source).push(ed);
        adj.get(ed.target).push(ed);
      }
    }

    // Dual-Shell 3D Layout: Inner Fibonacci Sphere (R=225) + Outer Equatorial Halo (R=355)
    const innerList = entities.filter(e => e.shell !== 'outer')
      .sort((a, b) => a.entity_class.localeCompare(b.entity_class) || a.country_iso.localeCompare(b.country_iso));
    const outerList = entities.filter(e => e.shell === 'outer');

    const R_INNER = 225;
    const R_OUTER = 355;
    const golden = Math.PI * (3 - Math.sqrt(5));
    innerList.forEach((e, i) => {
      const y = 1 - (i / Math.max(1, innerList.length - 1)) * 2;
      const radAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      e.x3 = Math.cos(theta) * radAtY * R_INNER;
      e.y3 = y * R_INNER * 0.88;
      e.z3 = Math.sin(theta) * radAtY * R_INNER;
    });
    outerList.forEach((e, i) => {
      const a = (i / Math.max(1, outerList.length)) * Math.PI * 2;
      e.x3 = Math.cos(a) * R_OUTER;
      e.y3 = Math.sin(i * 1.7) * 32; // subtle equatorial wave
      e.z3 = Math.sin(a) * R_OUTER;
    });

    // Top 10 hubs for strict default label discipline
    const topHubIds = new Set(
      entities.slice().sort((a, b) => (b.degree || 0) - (a.degree || 0)).slice(0, 10).map(e => e.id)
    );

    const allBlocs = [...new Set(entities.flatMap(e => e.blocs || []))].sort();

    const S = {
      lens: 'all',
      activeRelTypes: new Set(Object.keys(REL_META)),
      activeClasses: new Set(Object.keys(CLASS_META)),
      bloc: 'all',
      verifiedOnly: false,
      mode: 'sphere', // 'sphere' (Mode A) | 'reticle' (Mode B)
      reticleLerp: 0, // 0 = sphere, 1 = reticle
      selected: null,
      compareTarget: null, // Dyad X-Ray second node
      hover: null,
      tetherOrigin: null,  // Drag-to-Compare active origin node
      tetherMouse: null,
      expanded: false,
      yaw: 0.35,
      pitch: 0.24,
      zoom: 1.0,
      vy: 0,
      vp: 0,
      draggingCamera: false,
      lastX: 0,
      lastY: 0,
      moved: false,
    };

    host.innerHTML = `
      <div class="c3-shell" id="c3-shell">
        <div class="c3-top">
          <div class="c3-row">
            <div class="c3-group" role="group" aria-label="Analytical lenses">
              ${Object.entries(LENS_META).map(([k, m]) => `<button type="button" class="c3-pill" data-lens="${k}" aria-pressed="${k === 'all'}"><i style="--c:${m.color}"></i>${esc(m.label)}</button>`).join('')}
            </div>
            <div class="c3-search-wrap">
              <input type="search" id="c3-search" class="c3-search" placeholder="Search ${entities.length} entities…" autocomplete="off">
              <div class="c3-ac" id="c3-ac" hidden></div>
            </div>
            <div class="c3-group">
              <button type="button" class="c3-btn" id="c3-rel-toggle" aria-expanded="false">9 Relations ▾</button>
              <button type="button" class="c3-btn" id="c3-ver" aria-pressed="false">Verified Only</button>
              <button type="button" class="c3-btn" id="c3-reset">Reset</button>
              <button type="button" class="c3-btn" id="c3-expand" aria-pressed="false">⛶ Expand</button>
            </div>
          </div>
          <div class="c3-row">
            <div class="c3-group" role="group" aria-label="Entity classes">
              ${Object.entries(CLASS_META).map(([k, m]) => `<button type="button" class="c3-pill" data-cls="${k}" aria-pressed="true"><i style="--c:${m.dark}"></i>${esc(m.short)}</button>`).join('')}
            </div>
            <div class="c3-group">
              <label style="font:600 11px/1 var(--fm);color:var(--mute)">Era
                <select id="era" class="c3-select"><option value="current">2026 edition</option><option value="2024">2024–2025</option><option value="2020">2020–2023</option><option value="full">Full Timeline</option></select>
                <span id="eraNote">Edition includes undated links</span></label><label class="eyebrow">Bloc:
                <select id="c3-bloc" class="c3-select">
                  <option value="all">All Geopolitical Blocs</option>
                  ${allBlocs.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('')}
                </select>
              </label>
            </div>
          </div>
          <div class="c3-rel-drawer" id="c3-rel-drawer" hidden>
            ${Object.entries(REL_META).map(([k, m]) => `<button type="button" class="c3-pill" data-rt="${k}" aria-pressed="true"><i style="--c:${m.dark}"></i>${esc(m.label)}</button>`).join('')}
          </div>
        </div>
        <div class="c3-stage">
          <div class="c3-canvas-wrap" id="c3-wrap">
            <canvas id="c3-canvas" aria-label="3D Dual-Shell Strategic Actor Constellation"></canvas>
            <div class="c3-hud-badge" id="c3-hud-badge"></div>
            <div class="c3-hint" id="c3-hint">Drag background to orbit · Click node for Mode B Reticle · Shift-drag node→node for Dyad Tether Probe · Esc resets</div>
          </div>
          <aside class="c3-inspector" id="c3-inspector" aria-live="polite"></aside>
        </div>
        <div class="c3-legend">
          <span>● State Military</span>
          <span>◎ Regional Force</span>
          <span>◆ Paramilitary / NSA</span>
          <span>▲ PMC / Mercenary</span>
          <span>⬡ IGO / Coalition</span>
          <span>✚ NGO / Agency</span>
          <span>⬠ Port / Operator</span>
          <span style="margin-left:auto">Outer Halo = 18 External &amp; Global Powers · One-Somalia (ISO: SOM)</span>
        </div>
      </div>
    `;

    const shell = host.querySelector('#c3-shell');
    const wrap = host.querySelector('#c3-wrap');
    const canvas = host.querySelector('#c3-canvas');
    const inspector = host.querySelector('#c3-inspector');
    const hudBadge = host.querySelector('#c3-hud-badge');
    const searchInput = host.querySelector('#c3-search');
    const acBox = host.querySelector('#c3-ac');
    const ctx = canvas.getContext('2d');

    let W = 820, H = 640, dpr = 1;
    let screenNodes = [];

    function resize() {
      const rect = wrap.getBoundingClientRect();
      W = Math.max(320, Math.round(rect.width || 820));
      H = Math.max(400, Math.round(rect.height || 640));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }

    function visibleEntitiesSet() {
      const set = new Set();
      for (const e of entities) {
        if (!S.activeClasses.has(e.entity_class)|| (edges!==archive&&!adj.get(e.id)?.length)) continue;
        if (S.bloc !== 'all' && !(e.blocs || []).includes(S.bloc)) continue;
        set.add(e.id);
      }
      return set;
    }

    function visibleEdges(visSet) {
      return edges.filter(ed => {
        if (!visSet.has(ed.source) || !visSet.has(ed.target)) return false;
        if (S.lens !== 'all' && ed.lens !== S.lens) return false;
        if (!S.activeRelTypes.has(ed.rel_type)) return false;
        if (S.verifiedOnly && ed.corroboration_status !== 'verified_multi_source') return false;
        return true;
      });
    }

    function project3D(x, y, z) {
      const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      const fov = 980;
      const baseScale = Math.min(W, H) / 760;
      const scale = (fov / (fov - z2)) * S.zoom * baseScale;
      return { x: W * 0.5 + x1 * scale, y: H * 0.5 + y2 * scale, z: z2, scale };
    }

    function renderInspector() {
      const pal = palette();
      const visSet = visibleEntitiesSet();
      const vEdges = visibleEdges(visSet);
      hudBadge.innerHTML = `
        <span class="c3-hud-chip">${S.mode === 'reticle' ? 'MODE B · TACTICAL RETICLE' : 'MODE A · 3D DUAL-SHELL'}</span>
        <span class="c3-hud-chip">${visSet.size} / ${entities.length} Entities · ${vEdges.length} Edges</span>
      `;

      // Bilateral Dyad X-Ray Card (Drag-to-Compare / Tether Probe)
      if (S.selected && S.compareTarget && S.selected.id !== S.compareTarget.id) {
        const A = S.selected, B = S.compareTarget;
        const direct = vEdges.filter(ed => (ed.source === A.id && ed.target === B.id) || (ed.source === B.id && ed.target === A.id));
        const hasVerified = direct.some(d => d.corroboration_status === 'verified_multi_source');
        const nbA = new Set(vEdges.filter(e=>e.source===A.id||e.target===A.id).map(ed => ed.source === A.id ? ed.target : ed.source));
        const nbB = new Set(vEdges.filter(e=>e.source===B.id||e.target===B.id).map(ed => ed.source === B.id ? ed.target : ed.source));
        const shared = [...nbA].filter(id => nbB.has(id) && id !== A.id && id !== B.id).map(id => entMap.get(id)).filter(Boolean);
        const sharedBlocs = (A.blocs || []).filter(b => (B.blocs || []).includes(b));
        const srcs = [...new Set(direct.flatMap(d => references(d.source_urls)))];

        inspector.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <span class="eyebrow">5-Lens Bilateral Dyad X-Ray</span>
            <button type="button" class="c3-btn" id="c3-clear-dyad">✕ Close Dyad</button>
          </div>
          <div class="c3-dyad-head">
            <div><strong style="font-size:13px">${esc(A.short)}</strong><div class="mono" style="font-size:10px;color:var(--mute)">${esc(A.country_iso)}</div></div>
            <span class="c3-badge" style="color:${hasVerified ? pal.teal : pal.amber}">${direct.length ? (hasVerified ? 'VERIFIED' : 'GHOST CLAIM') : 'INDIRECT'}</span>
            <div><strong style="font-size:13px">${esc(B.short)}</strong><div class="mono" style="font-size:10px;color:var(--mute)">${esc(B.country_iso)}</div></div>
          </div>
          <div class="c3-box">
            <strong>Direct Typed Relationships (${direct.length})</strong>
            ${direct.length ? direct.map(d => {
              const rm = REL_META[d.rel_type];
              const col = isDark() ? rm?.dark : rm?.light;
              const ver = d.corroboration_status === 'verified_multi_source';
              return `<div style="margin-top:7px;padding-top:7px;border-top:1px solid var(--rule)">
                <div style="display:flex;justify-content:space-between;gap:4px"><span style="font:700 10.5px/1.2 var(--fm);color:${col}">${esc(rm?.label || d.rel_type)}</span><span class="mono" style="font-size:10px;color:${ver ? pal.teal : pal.amber}">${ver ? 'Verified' : 'Uncorroborated'}</span></div>
                <p class="small" style="margin:3px 0 0"><b>${esc(period(d))}</b> · ${esc(d.evidence_basis)}</p>
                ${d.context_record ? `<p class="small">${esc(d.context_record.id)} · ${esc(d.context_record.title)} · ${esc(d.context_record.period)}</p>` : ''}
                ${d.status_basis ? `<p class="small">${esc(d.status_basis)}</p>` : ''}
              </div>`;
            }).join('') : `<p class="small" style="margin:4px 0 0">No direct link under these filters. ${shared.length} common contacts. A comparison line indicates no relationship by itself.</p>`}
          </div>
          <div class="c3-box">
            <strong>Shared Allies / Backers / Interlocutors (${shared.length})</strong>
            <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">
              ${shared.slice(0, 10).map(s => `<button type="button" class="c3-btn" data-jump="${esc(s.id)}">${esc(s.short)}</button>`).join('') || '<span class="small">None recorded</span>'}
            </div>
          </div>
          <div class="c3-box">
            <strong>Shared country groupings</strong>
            <p class="small" style="margin:4px 0 0">${sharedBlocs.length ? esc(sharedBlocs.join(' · ')) : 'No common grouping'}<br><strong>A:</strong> ${esc(A.name)}<br><strong>B:</strong> ${esc(B.name)}</p>
          </div>
          <div class="c3-box">
            <strong>Relationship references</strong>
            ${!srcs.length ? '<p class="small">No direct source attached to this pair.</p>' : ''}
            <ul style="margin:4px 0 0;padding-left:16px;font-size:11.5px">${srcs.map(u => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\//, '').slice(0, 44))} ↗</a></li>`).join('')}</ul>
          </div>
        `;
        inspector.querySelector('#c3-clear-dyad').onclick = () => { S.compareTarget = null; renderInspector(); };
        inspector.querySelectorAll('[data-jump]').forEach(b => {
          b.onclick = () => { selectNode(entMap.get(b.dataset.jump)); };
        });
        return;
      }

      // Single Selected Entity (Mode B Inspector)
      if (S.selected) {
        const e = S.selected;
        const cm = CLASS_META[e.entity_class] || CLASS_META.state_military;
        const col = isDark() ? cm.dark : cm.light;
        const myEdges = vEdges.filter(ed => (ed.source===e.id||ed.target===e.id) &&
          (S.lens === 'all' || ed.lens === S.lens) &&
          S.activeRelTypes.has(ed.rel_type) &&
          (!S.verifiedOnly || ed.corroboration_status === 'verified_multi_source')
        );
        inspector.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <span class="eyebrow">${esc(cm.label)} · ${esc(e.country_iso)}</span>
            <button type="button" class="c3-btn" id="c3-back-sphere">← 3D Sphere</button>
          </div>
          <h3>${esc(e.official_name || e.name)}</h3>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            <span class="c3-badge" style="color:${col}">${esc(cm.short)}</span>
            <span class="c3-badge" style="color:var(--mute)">${e.shell === 'outer' ? 'Outer Halo Power' : 'Inner Theater Shell'}</span>
            ${e.has_dossier ? `<span class="c3-badge" style="color:${pal.teal}">Deep Dossier</span>` : ''}
          </div>
          ${e.administration_note ? `<div class="small" style="margin:0"><strong>Jurisdiction / Note:</strong> ${esc(e.administration_note)}</div>` : ''}
          <div class="c3-box">
            <p style="margin:0 0 6px;font-size:12.5px;line-height:1.45">${esc(e.estimated_posture_note || e.summary)}</p>
            ${e.area_of_operations ? `<p class="small" style="margin:4px 0"><strong>${esc(e.acronym)}</strong> · ${esc(e.area_of_operations)}</p>
              <p class="small" style="margin:4px 0">${esc(({'red_sea_theater_7':'Red Sea theater','eritrean_region_11':'Eritrean region','extended_corridor':'Extended corridor'})[e.theater_tier] || e.theater_tier)} · ${esc(e.key_capabilities.join(' · '))}</p>
              <details><summary class="small">Sources &amp; sanctions</summary>
                ${e.reporting_regions?.length ? `<p class="small">Historical reporting areas · ${esc(e.reporting_regions_as_of.slice(0,10))}<br>${esc(e.reporting_regions.join(' · '))}. No territorial control inferred.</p>` : ''}
                <p class="small">${esc(e.source_scope)} · ${references(e.sources).map((u,i)=>`<a href="${esc(u)}" target="_blank" rel="noopener">Source ${i+1}</a>`).join(' · ')}</p>
                <p class="small">${esc(e.sanctions_status)}. ${esc(e.sanctions_scope)}</p>
              </details>` : ''}
            ${e.blocs?.length ? `<div class="small" style="margin:0"><strong>Country groupings</strong> ${esc(e.blocs.join(', '))}</div>` : ''}
          </div>
          <div class="c3-box" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <label style="font:600 11px/1.2 var(--fm);color:var(--mute);flex:1">Tether Probe (Dyad X-Ray):
              <select id="c3-dyad-pick" class="c3-select" style="width:100%;margin-top:4px">
                <option value="">Compare ${esc(e.short)} with any entity…</option>
                ${entities.filter(x => x.id !== e.id && visSet.has(x.id)).slice().sort((a, b) => a.name.localeCompare(b.name)).map(x => `<option value="${esc(x.id)}">${esc(x.short)} (${esc(x.country_iso)})</option>`).join('')}
              </select>
            </label>
          </div>
          ${e.has_dossier ? `<a class="c3-btn" style="text-align:center;text-decoration:none;border-color:var(--teal);color:var(--teal);padding:8px" href="/actors/${esc(e.slug)}/">Open Full Dossier → /actors/${esc(e.slug)}/</a>` : ''}
          <div style="font:700 10.5px/1.2 var(--fm);color:var(--mute);text-transform:uppercase">Direct Connections (${myEdges.length})</div>
          <div style="display:flex;flex-direction:column;gap:6px">
            ${myEdges.map(ed => {
              const otherId = ed.source === e.id ? ed.target : ed.source;
              const other = entMap.get(otherId);
              const rm = REL_META[ed.rel_type];
              const rc = isDark() ? rm?.dark : rm?.light;
              const ver = ed.corroboration_status === 'verified_multi_source';
              return `<button type="button" class="c3-nb-btn" data-jump="${esc(otherId)}">
                <span style="display:flex;justify-content:space-between;gap:6px;width:100%">
                  <strong style="font-size:12.5px">${esc(other?.short || otherId)}</strong>
                  <span style="font:700 9.5px/1.2 var(--fm);color:${rc}">${esc(rm?.label || ed.rel_type)}</span>
                </span>
                <span class="small" style="margin:0;font-size:11px">${ver ? '● Verified' : '◌ Treat with caution'} · ${esc(period(ed))} · ${esc(ed.evidence_basis)}</span>
              </button>`;
            }).join('') || '<p class="small">No connections under active lens/filter.</p>'}
          </div>
        `;
        inspector.querySelector('#c3-back-sphere').onclick = () => { exitReticle(); };
        inspector.querySelector('#c3-dyad-pick').onchange = ev => {
          const t = entMap.get(ev.target.value);
          if (t) { S.compareTarget = t; renderInspector(); }
        };
        inspector.querySelectorAll('[data-jump]').forEach(b => {
          b.onclick = () => { selectNode(entMap.get(b.dataset.jump)); };
        });
        return;
      }

      // Default Mode A Overview Inspector
      const degree = new Map();
      for(const e of vEdges) for(const key of [e.source,e.target])degree.set(key,(degree.get(key)||0)+1);
      const topHubs = entities.filter(e=>degree.has(e.id)).sort((a,b)=>degree.get(b.id)-degree.get(a.id)).slice(0,8);
      inspector.innerHTML = `
        <span class="eyebrow">Strategic Constellation v${esc(data.version)}</span>
        <h3>${visSet.size} entities · ${new Set(vEdges.map(e=>e.rel_type)).size} relationship types</h3>
        <p class="small" style="margin:0">The 43-country edition includes regional actors and external partners. Dashed lines mark uncorroborated links. Era filters use years cited in the record. Country groupings do not prove affiliation.</p>
        <div class="c3-box">
          <strong>Interactive Controls</strong>
          <ul style="margin:5px 0 0;padding-left:16px;font-size:12px;line-height:1.45">
            <li><strong>Click any node</strong> → smooth Mode B Tactical Targeting Reticle</li>
            <li><strong>Shift-drag node → node</strong> → Tether Probe &amp; 5-Lens Dyad X-Ray</li>
            <li><strong>Top-10 hub label discipline</strong> prevents visual text pileups</li>
          </ul>
        </div>
        <div style="font:700 10.5px/1.2 var(--fm);color:var(--mute);text-transform:uppercase">Highest-Degree Strategic Hubs</div>
        <div style="display:flex;flex-direction:column;gap:5px">
          ${topHubs.map(h => {
            const cm = CLASS_META[h.entity_class];
            return `<button type="button" class="c3-nb-btn" data-jump="${esc(h.id)}">
              <span style="display:flex;justify-content:space-between;width:100%"><strong>${esc(h.short)}</strong><span class="mono" style="font-size:10.5px;color:var(--teal)">${degree.get(h.id)} links</span></span>
              <span class="small" style="margin:0;font-size:11px">${esc(cm?.label || '')} · ${esc(h.country_iso)}</span>
            </button>`;
          }).join('')}
        </div>
      `;
      inspector.querySelectorAll('[data-jump]').forEach(b => {
        b.onclick = () => { selectNode(entMap.get(b.dataset.jump)); };
      });
    }

    function selectNode(ent) {
      if (!ent) return;
      S.selected = ent;
      S.compareTarget = null;
      S.mode = 'reticle';
      renderInspector();
    }

    function exitReticle() {
      S.mode = 'sphere';
      S.selected = null;
      S.compareTarget = null;
      renderInspector();
    }

    // Main render loop (smooth 60fps Canvas 2D with 3D perspective & Mode A <-> Mode B lerping)
    let pulseT = 0;
    let lastPointer=0;
    function tick() {
      const targetLerp = S.mode === 'reticle' ? 1 : 0;
      S.reticleLerp += (targetLerp - S.reticleLerp) * (REDUCED ? 1 : 0.14);
      if (Math.abs(targetLerp - S.reticleLerp) < 0.004) S.reticleLerp = targetLerp;

      if (!S.draggingCamera && S.mode === 'sphere') {
        S.yaw += S.vy;
        S.pitch = Math.max(-1.15, Math.min(1.15, S.pitch + S.vp));
        S.vy *= 0.92;
        S.vp *= 0.92;
        if (!REDUCED && !S.tetherOrigin && (!S.hover||performance.now()-lastPointer>1500)) S.yaw += 0.0014;
      }
      pulseT += REDUCED ? 0 : 0.04;
      paint();
      requestAnimationFrame(tick);
    }

    function paint() {
      const pal = palette();
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, W, H);

      const visSet = visibleEntitiesSet();
      const vEdges = visibleEdges(visSet);
      const L = S.reticleLerp;

      // Mode A Background: Outer Equatorial Halo Ring + Inner Sphere Wireframe
      if (L < 0.95) {
        ctx.save();
        ctx.globalAlpha = 1 - L;
        // Outer Equatorial Halo ellipse
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const a = (i / 96) * Math.PI * 2;
          const p = project3D(Math.cos(a) * R_OUTER, 0, Math.sin(a) * R_OUTER);
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        ctx.strokeStyle = pal.haloRing;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Inner meridian reference ring
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const p = project3D(Math.cos(a) * R_INNER, Math.sin(a) * R_INNER, 0);
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        ctx.strokeStyle = pal.innerWire;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // Mode B Background: Concentric Tactical Targeting Reticle Rings
      if (L > 0.05 && S.selected) {
        const R1 = Math.min(W, H) * 0.23;
        const R2 = Math.min(W, H) * 0.38;
        ctx.save();
        ctx.globalAlpha = L;
        for (const [rad, dash] of [[R1, [4, 4]], [R2, []]]) {
          ctx.beginPath();
          ctx.arc(W * 0.5, H * 0.5, rad, 0, Math.PI * 2);
          ctx.strokeStyle = pal.reticleRing;
          ctx.lineWidth = 1.2;
          ctx.setLineDash(dash);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        // Crosshairs
        ctx.strokeStyle = pal.innerWire;
        ctx.beginPath();
        ctx.moveTo(W * 0.5 - R2 - 18, H * 0.5); ctx.lineTo(W * 0.5 + R2 + 18, H * 0.5);
        ctx.moveTo(W * 0.5, H * 0.5 - R2 - 18); ctx.lineTo(W * 0.5, H * 0.5 + R2 + 18);
        ctx.stroke();
        ctx.restore();
      }

      // Compute node screen coordinates (lerped smoothly between 3D Dual-Shell & Mode B Reticle)
      const selId = S.selected?.id || null;
      const nbSet = new Set();
      const nbAngles = new Map();
      if (selId) {
        const myEdges = vEdges.filter(ed => ed.source === selId || ed.target === selId);
        const nbList = [...new Set(myEdges.map(ed => ed.source === selId ? ed.target : ed.source))];
        nbList.forEach((id, i) => {
          nbSet.add(id);
          nbAngles.set(id, (i / Math.max(1, nbList.length)) * Math.PI * 2 - Math.PI / 2);
        });
      }

      const R_RET = Math.min(W, H) * 0.33;
      const posMap = new Map();
      screenNodes = [];

      for (const e of entities) {
        if (!visSet.has(e.id)) continue;
        const p3 = project3D(e.x3, e.y3, e.z3);
        let tx = p3.x, ty = p3.y, tz = p3.z, tScale = p3.scale;

        if (L > 0.001 && selId) {
          let rx = p3.x, ry = p3.y;
          if (e.id === selId) {
            rx = W * 0.5; ry = H * 0.5;
          } else if (nbSet.has(e.id)) {
            const a = nbAngles.get(e.id);
            const ringR = e.shell === 'outer' ? R_RET * 1.12 : R_RET * 0.78;
            rx = W * 0.5 + Math.cos(a) * ringR;
            ry = H * 0.5 + Math.sin(a) * ringR;
          } else {
            // Gently push non-neighbors outward to faint perimeter
            const a = Math.atan2(p3.y - H * 0.5, p3.x - W * 0.5);
            rx = W * 0.5 + Math.cos(a) * Math.max(W, H) * 0.46;
            ry = H * 0.5 + Math.sin(a) * Math.max(W, H) * 0.46;
          }
          tx = p3.x + (rx - p3.x) * L;
          ty = p3.y + (ry - p3.y) * L;
          if (e.id === selId || nbSet.has(e.id)) { tz = 300; tScale = 1.15; }
        }
        const entry = { e, x: tx, y: ty, z: tz, scale: tScale };
        posMap.set(e.id, entry);
        screenNodes.push(entry);
      }

      // Draw typed relationship edges
      const focusId = S.hover?.id || selId;
      for (const ed of vEdges) {
        const a = posMap.get(ed.source), b = posMap.get(ed.target);
        if (!a || !b) continue;
        const isFocus = focusId && (ed.source === focusId || ed.target === focusId);
        if (L > 0.3 && selId && !isFocus) continue;
        const rm = REL_META[ed.rel_type];
        const col = isDark() ? (rm?.dark || pal.teal) : (rm?.light || pal.teal);
        const alpha = focusId ? (isFocus ? 0.88 : 0.07) : 0.24;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = col;
        ctx.lineWidth = isFocus ? 2.0 : 0.9;
        if (ed.corroboration_status !== 'verified_multi_source') ctx.setLineDash([4, 4]);
        else if (ed.rel_type === 'kinetic_hostility' && isFocus) ctx.lineWidth = 2.0 + Math.sin(pulseT) * 0.45;
        ctx.beginPath();
        const mx = (a.x + b.x) * 0.5 + (b.y - a.y) * 0.08;
        const my = (a.y + b.y) * 0.5 - (b.x - a.x) * 0.08;
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Dyad Comparison Tether (solid verified vs translucent dashed amber ghost tether)
      if (S.selected && S.compareTarget) {
        const a = posMap.get(S.selected.id), b = posMap.get(S.compareTarget.id);
        if (a && b) {
          const direct = vEdges.filter(ed => (ed.source === S.selected.id && ed.target === S.compareTarget.id) || (ed.source === S.compareTarget.id && ed.target === S.selected.id));
          const verified = direct.some(d => d.corroboration_status === 'verified_multi_source');
          ctx.save();
          ctx.strokeStyle = verified ? pal.teal : pal.amber;
          ctx.lineWidth = 3.2;
          ctx.globalAlpha = verified ? 0.95 : 0.78;
          if (!verified) ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw live Drag-to-Compare Tether Probe line while Shift-dragging
      if (S.tetherOrigin && S.tetherMouse) {
        const a = posMap.get(S.tetherOrigin.id);
        if (a) {
          ctx.save();
          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 2.4;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(S.tetherMouse.x, S.tetherMouse.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw depth-sorted entity nodes
      screenNodes.sort((a, b) => a.z - b.z);
      for (const it of screenNodes) {
        const { e, x, y, scale } = it;
        const cm = CLASS_META[e.entity_class] || CLASS_META.state_military;
        const fill = isDark() ? cm.dark : cm.light;
        const isSel = e.id === selId || e.id === S.compareTarget?.id || e.id === S.hover?.id;
        const isNb = nbSet.has(e.id) || (S.hover && (adj.get(S.hover.id) || []).some(ed => ed.source === e.id || ed.target === e.id));
        const dim = (L > 0.3 && selId && !isSel && !nbSet.has(e.id)) || (S.hover && !isSel && !isNb);

        const baseR = e.shell === 'outer' ? 6.8 : (4.0 + Math.min(e.degree || 1, 10) * 0.35);
        const r = Math.max(3.2, baseR * Math.min(1.35, Math.max(0.62, scale))) * (isSel ? 1.35 : 1);

        ctx.save();
        ctx.globalAlpha = dim ? 0.16 : 0.96;
        drawEntityGlyph(ctx, cm.shape, x, y, r, fill, isSel ? pal.ink : pal.bg, isSel ? 2.2 : 1.1);
        ctx.restore();
      }

      // STRICT LABEL DISCIPLINE: Top 10 hubs (Mode A) OR Selected + 1st-Hop Neighbors (Mode B) + Hover
      // Enforces 2D screen-space bounding-box collision rejection so ZERO labels overlap!
      const labelCandidates = [];
      for (const it of screenNodes) {
        const { e } = it;
        const isPri = e.id === selId || e.id === S.compareTarget?.id || e.id === S.hover?.id;
        const isNb = nbSet.has(e.id) || (S.hover && (adj.get(S.hover.id) || []).some(ed => ed.source === e.id || ed.target === e.id));
        if (isPri) labelCandidates.push({ ...it, pri: 3 });
        else if (isNb) labelCandidates.push({ ...it, pri: 2 });
        else if (L < 0.3 && topHubIds.has(e.id)) labelCandidates.push({ ...it, pri: 1 });
      }
      labelCandidates.sort((a, b) => b.pri - a.pri || b.z - a.z);

      const placed = [];
      const pad = 6;
      const collides = b => placed.some(p => !(b.x2 + pad < p.x1 || b.x1 - pad > p.x2 || b.y2 + pad < p.y1 || b.y1 - pad > p.y2));

      for (const it of labelCandidates) {
        const { e, x, y, pri } = it;
        ctx.font = `${pri === 3 ? '700 12px' : '600 10.5px'} "IBM Plex Mono", monospace`;
        const txt = e.short;
        const tw = ctx.measureText(txt).width;
        const lx = x + 10;
        const ly = y + 4;
        const box = { x1: lx - 3, y1: ly - 12, x2: lx + tw + 4, y2: ly + 3 };
        if (pri < 3 && collides(box)) continue;
        placed.push(box);

        ctx.save();
        ctx.fillStyle = pal.pillBg;
        ctx.fillRect(box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1);
        ctx.strokeStyle = pri === 3 ? pal.teal : pal.rule;
        ctx.lineWidth = pri === 3 ? 1.2 : 0.7;
        ctx.strokeRect(box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1);
        ctx.fillStyle = pal.ink;
        ctx.fillText(txt, lx, ly);
        ctx.restore();
      }

      ctx.restore();
    }

    function hitNode(mx, my) {
      for (let i = screenNodes.length - 1; i >= 0; i--) {
        const it = screenNodes[i];
        if (Math.hypot(mx - it.x, my - it.y) < 15) return it.e;
      }
      return null;
    }

    // Pointer interactions (Orbit + Click Mode B + Shift-Drag Tether Probe)
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId);
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      const hit = hitNode(mx, my);
      S.moved = false;
      S.lastX = e.clientX;
      S.lastY = e.clientY;
      if (e.shiftKey && hit) {
        S.tetherOrigin = hit;
        S.tetherMouse = { x: mx, y: my };
        return;
      }
      S.draggingCamera = true;
    });

    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      if (S.tetherOrigin) {
        S.tetherMouse = { x: mx, y: my };
        S.hover = hitNode(mx, my);
        return;
      }
      lastPointer=performance.now();
      if (S.draggingCamera) {
        const dx = e.clientX - S.lastX, dy = e.clientY - S.lastY;
        if (Math.abs(dx) + Math.abs(dy) > 3) S.moved = true;
        if (S.mode === 'sphere') {
          S.yaw += dx * 0.007;
          S.pitch = Math.max(-1.15, Math.min(1.15, S.pitch + dy * 0.006));
          S.vy = dx * 0.002;
          S.vp = dy * 0.0018;
        }
        S.lastX = e.clientX;
        S.lastY = e.clientY;
        return;
      }
      S.hover = hitNode(mx, my);
      canvas.style.cursor = S.hover ? 'pointer' : 'grab';
    });

    canvas.addEventListener('pointerup', e => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      if (S.tetherOrigin) {
        const target = hitNode(mx, my);
        if (target && target.id !== S.tetherOrigin.id) {
          S.selected = S.tetherOrigin;
          S.compareTarget = target;
          S.mode = 'reticle';
          renderInspector();
        }
        S.tetherOrigin = null;
        S.tetherMouse = null;
        return;
      }
      S.draggingCamera = false;
      if (!S.moved) {
        const hit = hitNode(mx, my);
        if (hit) {
          if (e.shiftKey && S.selected && hit.id !== S.selected.id) {
            S.compareTarget = hit;
            renderInspector();
          } else {
            selectNode(hit);
          }
        }
      }
    });

    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      S.zoom = Math.max(0.65, Math.min(1.85, S.zoom - e.deltaY * 0.0008));
    }, { passive: false });

    // Top-bar controls
    host.querySelectorAll('[data-lens]').forEach(btn => {
      btn.onclick = () => {
        S.lens = btn.dataset.lens;
        host.querySelectorAll('[data-lens]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        renderInspector();
      };
    });
    host.querySelectorAll('[data-cls]').forEach(btn => {
      btn.onclick = () => {
        const c = btn.dataset.cls;
        if (S.activeClasses.has(c)) S.activeClasses.delete(c); else S.activeClasses.add(c);
        btn.setAttribute('aria-pressed', String(S.activeClasses.has(c)));
        renderInspector();
      };
    });
    host.querySelectorAll('[data-rt]').forEach(btn => {
      btn.onclick = () => {
        const rt = btn.dataset.rt;
        if (S.activeRelTypes.has(rt)) S.activeRelTypes.delete(rt); else S.activeRelTypes.add(rt);
        btn.setAttribute('aria-pressed', String(S.activeRelTypes.has(rt)));
        renderInspector();
      };
    });
    const relToggle = host.querySelector('#c3-rel-toggle');
    const relDrawer = host.querySelector('#c3-rel-drawer');
    relToggle.onclick = () => {
      const open = relDrawer.hidden;
      relDrawer.hidden = !open;
      relToggle.setAttribute('aria-expanded', String(open));
    };
    const verBtn = host.querySelector('#c3-ver');
    verBtn.onclick = () => {
      S.verifiedOnly = !S.verifiedOnly;
      verBtn.setAttribute('aria-pressed', String(S.verifiedOnly));
      renderInspector();
    };
    host.querySelector('#era').onchange=ev=>selectEra(ev.target.value);
    host.querySelector('#c3-bloc').onchange = ev => { S.bloc = ev.target.value; renderInspector(); };
    host.querySelector('#c3-reset').onclick = () => {
      S.lens = 'all'; S.bloc = 'all'; S.verifiedOnly = false;
      S.activeClasses = new Set(Object.keys(CLASS_META));
      S.activeRelTypes = new Set(Object.keys(REL_META));
      S.yaw = 0.35; S.pitch = 0.24; S.zoom = 1.0; S.vy = 0; S.vp = 0;
      host.querySelectorAll('[data-lens]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lens === 'all')));
      host.querySelectorAll('[data-cls],[data-rt]').forEach(b => b.setAttribute('aria-pressed', 'true'));
      verBtn.setAttribute('aria-pressed', 'false');
      host.querySelector('#era').value='current';selectEra('current');
      host.querySelector('#c3-bloc').value = 'all';
      exitReticle();
    };
    const expBtn = host.querySelector('#c3-expand');
    expBtn.onclick = () => {
      S.expanded = !S.expanded;
      shell.classList.toggle('expanded', S.expanded);
      expBtn.setAttribute('aria-pressed', String(S.expanded));
      expBtn.textContent = S.expanded ? '✕ Exit Full' : '⛶ Expand';
      setTimeout(resize, 40);
    };

    // Search the active edition and respect era visibility
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) { acBox.hidden = true; return; }
      const visible = visibleEntitiesSet();
      const hits = entities.filter(e => visible.has(e.id) && [e.name,e.short,e.country_iso,
        e.area_of_operations,e.acronym,...(e.key_capabilities || [])].some(value=>value?.toLowerCase().includes(q)))
        .sort((a,b)=>Number(b.short.toLowerCase()===q)-Number(a.short.toLowerCase()===q)).slice(0,10);
      if (!hits.length) { acBox.hidden = true; return; }
      acBox.innerHTML = hits.map(h => `<button type="button" data-pick="${esc(h.id)}"><span><strong>${esc(h.short)}</strong> · ${esc(h.name.slice(0, 40))}</span><span class="mono" style="color:var(--mute)">${esc(h.country_iso)}</span></button>`).join('');
      acBox.hidden = false;
      acBox.querySelectorAll('[data-pick]').forEach(b => {
        b.onclick = () => {
          const ent = entMap.get(b.dataset.pick);
          if (ent) selectNode(ent);
          acBox.hidden = true;
          searchInput.value = '';
        };
      });
    });
    document.addEventListener('click', e => { if (!searchInput.contains(e.target) && !acBox.contains(e.target)) acBox.hidden = true; });

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (S.compareTarget) { S.compareTarget = null; renderInspector(); }
        else if (S.mode === 'reticle') exitReticle();
        else if (S.expanded) expBtn.click();
      }
    });
    window.addEventListener('resize', resize);
    window.addEventListener('rsi:themechange', () => { renderInspector(); });

    // Expose clean programmatic test hook for Mode B & Dyad verification
    window.RSI_CONSTELLATION_V3 = {
      select: slug => selectNode(entMap.get(slug)),
      compare: (a, b) => {
        const ea = entMap.get(a), eb = entMap.get(b);
        if (ea && eb) { S.selected = ea; S.compareTarget = eb; S.mode = 'reticle'; renderInspector(); }
      },
      exit: exitReticle,
      getStats: () => data.stats,
    };

    resize();
    renderInspector();
    requestAnimationFrame(tick);
  }

  injectStyles();
  fetchFirst([
    `${root}data/v1.3/constellation-entities-v3.json`,
    `${root}snapshots/actors/constellation-entities-v3.json`,
  ]).then(data => {
    const host=document.getElementById('constellation');
    if(document.body.hasAttribute('data-workspace')&&self!==top){
      const scope=window.parent.Terminal.graphScope();
      document.documentElement.dataset.theme=scope.theme;
      data.edges=data.edges.filter(e=>!(e.rel_type==='defense_pact_coalition'&&[e.source,e.target].some(id=>['edf','gov-eritrea'].includes(id))));
      const valid=new Set(data.entities.filter(e=>scope.countries.includes(e.country_iso)).map(e=>e.id));
      data.edges=data.edges.filter(e=>valid.has(e.source)||valid.has(e.target));
      const ids=new Set(data.edges.flatMap(e=>[e.source,e.target]));
      data.entities=data.entities.filter(e=>ids.has(e.id));
      if(!ids.size){host.textContent='No relationships in this scope.';return;}
      data.stats={total_entities:ids.size,total_edges:data.edges.length};
    }
    mountConstellation(host, data);
    if(document.body.hasAttribute('data-workspace')&&self!==top){
      if(window.parent.Terminal.graphScope().verified)host.querySelector('#c3-ver')?.click();
      host.querySelector('#c3-bloc').parentElement.hidden=true;
    }
  });
})();
