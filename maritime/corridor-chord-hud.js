'use strict';
(() => {
  const root = document.body.dataset.root || '../';
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isDark = () => document.documentElement.dataset.theme === 'dark';
  const palette = () => isDark()
    ? {
        bg: '#0B0F14', surf: '#121821', subtle: '#182230', rule: '#233041',
        ink: '#F1F5F9', mute: '#94A3B8', accent: '#F38F77',
        defense: '#2DD4BF', port_lease: '#F59E0B', trade: '#38BDF8', dispute: '#EF4444',
        discFill: 'rgba(18, 24, 33, 0.72)', discEdge: 'rgba(56, 189, 248, 0.28)',
        tick: 'rgba(148, 163, 184, 0.25)', leftArc: 'rgba(45, 212, 191, 0.42)', rightArc: 'rgba(243, 143, 119, 0.42)',
        pillBg: 'rgba(11, 15, 20, 0.88)',
      }
    : {
        bg: '#FBF9F6', surf: '#FFFFFF', subtle: '#F2EDE6', rule: '#CFC7BD',
        ink: '#302C2A', mute: '#5D5651', accent: '#AE3929',
        defense: '#0F675F', port_lease: '#794500', trade: '#075B83', dispute: '#8C3242',
        discFill: 'rgba(242, 237, 230, 0.80)', discEdge: 'rgba(121, 69, 0, 0.25)',
        tick: 'rgba(93, 86, 81, 0.25)', leftArc: 'rgba(15, 103, 95, 0.48)', rightArc: 'rgba(174, 57, 41, 0.48)',
        pillBg: 'rgba(255, 255, 255, 0.92)',
      };

  const KIND_META = {
    defense: { label: 'Defense & Basing', short: 'Defense' },
    port_lease: { label: 'Port Leases', short: 'Port Lease' },
    trade: { label: 'Trade & Water', short: 'Trade / Energy' },
    dispute: { label: 'Disputes', short: 'Dispute' },
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
    if (document.getElementById('rsi-chord-styles')) return;
    const st = document.createElement('style');
    st.id = 'rsi-chord-styles';
    st.textContent = `
      .m-card{background:var(--s);border:1px solid var(--rule);border-radius:8px;padding:16px 18px;margin:14px 0}
      .m-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
      .m-head h3{margin:0;font:600 18px/1.25 var(--fd);color:var(--ink)}
      .m-seg{display:inline-flex;border:1px solid var(--rule);border-radius:6px;overflow:hidden;background:var(--u)}
      .m-seg button{border:0;background:transparent;color:var(--mute);font:600 12px/1 var(--fm);padding:8px 12px;cursor:pointer;min-height:36px}
      .m-seg button[aria-pressed="true"]{background:var(--teal);color:#fff}
      [data-theme="dark"] .m-seg button[aria-pressed="true"]{color:#0B0F14}
      .m-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}
      .m-kpi{background:var(--u);border:1px solid var(--rule);border-radius:6px;padding:10px 12px;display:flex;flex-direction:column;gap:4px;min-width:0}
      .m-kpi .k-l{font:600 10.5px/1.2 var(--fm);text-transform:uppercase;letter-spacing:.05em;color:var(--mute)}
      .m-kpi .k-v{font:700 20px/1.15 var(--fm);font-variant-numeric:tabular-nums;color:var(--ink)}
      .m-kpi .k-s{font:500 11.5px/1.3 var(--fs);color:var(--mute)}
      .m-kpi .k-b{align-self:flex-start;font:700 10.5px/1 var(--fm);padding:3px 6px;border-radius:3px}
      .m-kpi .k-neg{background:rgba(174,57,41,.14);color:var(--ox)}
      .m-kpi .k-pos{background:rgba(15,103,95,.14);color:var(--teal)}
      .m-kpi .k-warn{background:rgba(245,158,11,.16);color:#b45309}
      [data-theme="dark"] .m-kpi .k-warn{color:#F59E0B}
      .m-mirror-grid{display:grid;grid-template-columns:1.5fr 1fr;gap:14px;align-items:stretch}
      .m-darkwatch{background:var(--u);border:1px solid var(--rule);border-left:3px solid #F59E0B;border-radius:6px;padding:12px 14px;display:flex;flex-direction:column;justify-content:space-between;gap:8px}
      .m-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
      .m-btn{background:var(--s);color:var(--ink);border:1px solid var(--rule);border-radius:5px;padding:7px 11px;font:600 12px/1.2 var(--fm);cursor:pointer;min-height:36px;display:inline-flex;align-items:center;gap:6px}
      .m-btn:hover,.m-btn[aria-pressed="true"]{border-color:var(--teal);color:var(--teal)}
      .m-btn.primary{background:var(--teal);color:#fff;border-color:var(--teal)}
      [data-theme="dark"] .m-btn.primary{color:#0B0F14}
      .chord-shell{background:var(--s);border:1px solid var(--rule);border-radius:10px;overflow:hidden;margin:14px 0}
      .chord-shell.expanded{position:fixed;inset:12px;z-index:120;margin:0;display:flex;flex-direction:column;box-shadow:0 24px 64px rgba(0,0,0,.55)}
      .chord-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:10px 14px;background:var(--u);border-bottom:1px solid var(--rule)}
      .chord-pills{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
      .chord-pill{border:1px solid var(--rule);background:var(--s);color:var(--ink);border-radius:999px;padding:5px 11px;font:600 11.5px/1.2 var(--fm);cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:32px}
      .chord-pill i{width:8px;height:8px;border-radius:50%;background:var(--c);display:inline-block}
      .chord-pill[aria-pressed="true"]{border-color:var(--teal);background:rgba(45,212,191,.13);color:var(--ink)}
      .chord-stage{display:grid;grid-template-columns:minmax(0,1fr) 340px;min-height:540px}
      .chord-shell.expanded .chord-stage{flex:1;min-height:0}
      .chord-canvas-wrap{position:relative;min-height:520px;background:var(--leaf);overflow:hidden}
      .chord-canvas-wrap canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}
      .chord-canvas-wrap canvas:active{cursor:grabbing}
      .chord-hint{position:absolute;left:12px;bottom:10px;font:500 11px/1.3 var(--fm);color:var(--mute);background:var(--s);border:1px solid var(--rule);padding:4px 9px;border-radius:4px;pointer-events:none;opacity:.92}
      .chord-inspector{border-left:1px solid var(--rule);background:var(--s);padding:14px 16px;overflow-y:auto;max-height:600px;display:flex;flex-direction:column;gap:10px}
      .chord-shell.expanded .chord-inspector{max-height:none}
      .chord-inspector h4{margin:0;font:600 17px/1.25 var(--fd);color:var(--ink)}
      .chord-badge{display:inline-block;font:700 10px/1.2 var(--fm);text-transform:uppercase;letter-spacing:.06em;padding:3px 7px;border-radius:3px;border:1px solid currentColor}
      .chord-rel-item{width:100%;text-align:left;background:var(--u);border:1px solid var(--rule);border-radius:6px;padding:9px 10px;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;gap:3px}
      .chord-rel-item:hover,.chord-rel-item.active{border-color:var(--teal)}
      .chord-matrix{padding:12px 14px;overflow-x:auto}
      .chord-matrix th{cursor:pointer;user-select:none}
      .stamp.caution{color:#b45309;border-color:#d97706}
      [data-theme="dark"] .stamp.caution{color:#F59E0B;border-color:#F59E0B}
      .stamp.risk{color:#AE3929;border-color:#AE3929}
      [data-theme="dark"] .stamp.risk{color:#EF4444;border-color:#EF4444}
      @media(max-width:960px){.m-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.m-mirror-grid,.chord-stage{grid-template-columns:1fr}.chord-canvas-wrap{min-height:400px}.chord-inspector{border-left:0;border-top:1px solid var(--rule);max-height:none}}
    `;
    document.head.appendChild(st);
  }

  // ---------- 1. DIVERSION MIRROR + AIS DARK-SHIP WATCH + PNG CARD EXPORTER ----------
  function exportWeeklyCard(tonnage, width, height) {
    const cv = document.createElement('canvas');
    cv.width = width;
    cv.height = height;
    const ctx = cv.getContext('2d');
    const isTT = height > width;
    const suez = tonnage.suez || [];
    const cape = tonnage.cape_of_good_hope || [];
    const avg = (arr, k) => arr.reduce((a, r) => a + (Number(r[k]) || 0), 0) / Math.max(1, arr.length);
    const sShips = avg(suez, 'n_total'), cShips = avg(cape, 'n_total');
    const sBase = tonnage.baselines_2023?.suez?.ships_per_day || 74;
    const cBase = tonnage.baselines_2023?.cape_of_good_hope?.ships_per_day || 48;
    const sPct = Math.round(((sShips - sBase) / sBase) * 100);
    const cPct = Math.round(((cShips - cBase) / cBase) * 100);
    const sMt = avg(suez, 'capacity') / 1e6;
    const cMt = avg(cape, 'capacity') / 1e6;

    // Obsidian Dark press-card backdrop
    ctx.fillStyle = '#0B0F14';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#AE3929';
    ctx.fillRect(0, 0, width, 8);

    const pad = isTT ? 56 : 52;
    ctx.fillStyle = '#F38F77';
    ctx.font = `700 ${isTT ? 20 : 16}px "IBM Plex Mono", monospace`;
    ctx.fillText('RED SEA INTELLIGENCE · WEEKLY MARITIME BRIEFING', pad, pad + 26);

    ctx.fillStyle = '#F1F5F9';
    ctx.font = `700 ${isTT ? 44 : 36}px Lora, Georgia, serif`;
    ctx.fillText('Suez Canal vs. Cape of Good Hope', pad, pad + (isTT ? 86 : 74));

    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 ${isTT ? 22 : 18}px "IBM Plex Sans", sans-serif`;
    ctx.fillText(`Latest complete UTC day: ${tonnage.latest_complete_utc} · 30-day rolling average vs. 2023 baseline`, pad, pad + (isTT ? 124 : 108));

    // KPI boxes
    const boxY = pad + (isTT ? 160 : 138);
    const boxH = isTT ? 210 : 155;
    const boxW = (width - pad * 2 - 24) / 2;
    const drawBox = (x, title, val, sub, badge, badgeCol) => {
      ctx.fillStyle = '#121821';
      ctx.strokeStyle = '#233041';
      ctx.lineWidth = 2;
      ctx.fillRect(x, boxY, boxW, boxH);
      ctx.strokeRect(x, boxY, boxW, boxH);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 ${isTT ? 18 : 15}px "IBM Plex Mono", monospace`;
      ctx.fillText(title, x + 22, boxY + 34);
      ctx.fillStyle = '#F1F5F9';
      ctx.font = `700 ${isTT ? 48 : 40}px "IBM Plex Mono", monospace`;
      ctx.fillText(val, x + 22, boxY + (isTT ? 98 : 84));
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 ${isTT ? 20 : 16}px "IBM Plex Sans", sans-serif`;
      ctx.fillText(sub, x + 22, boxY + (isTT ? 136 : 114));
      ctx.fillStyle = badgeCol;
      ctx.font = `700 ${isTT ? 20 : 16}px "IBM Plex Mono", monospace`;
      ctx.fillText(badge, x + 22, boxY + (isTT ? 178 : 140));
    };
    drawBox(pad, 'SUEZ CANAL (BASE ~74/D)', `${sShips.toFixed(1)} ships/d`, `${sMt.toFixed(2)}M MT/d · Mean ${Math.round((sMt * 1e6) / sShips / 1000)}k MT/hull`, `${sPct}% vs 2023 baseline`, '#F38F77');
    drawBox(pad + boxW + 24, 'CAPE OF GOOD HOPE MIRROR', `${cShips.toFixed(1)} ships/d`, `${cMt.toFixed(2)}M MT/d · Mean ${Math.round((cMt * 1e6) / cShips / 1000)}k MT/hull`, `+${cPct}% diversion surge`, '#2DD4BF');

    // Dual trend chart
    const chY = boxY + boxH + (isTT ? 54 : 34);
    const chH = isTT ? 420 : 200;
    const chW = width - pad * 2;
    ctx.fillStyle = '#121821';
    ctx.strokeStyle = '#233041';
    ctx.fillRect(pad, chY, chW, chH);
    ctx.strokeRect(pad, chY, chW, chH);
    const maxV = 90;
    const mapY = v => chY + chH - 26 - ((v / maxV) * (chH - 52));
    // 2023 Suez baseline dashed
    ctx.save();
    ctx.strokeStyle = '#94A3B8';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad + 16, mapY(sBase));
    ctx.lineTo(pad + chW - 16, mapY(sBase));
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 14px "IBM Plex Mono", monospace`;
    ctx.fillText('2023 Suez Baseline (74/d)', pad + 22, mapY(sBase) - 8);

    const drawSeries = (arr, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      arr.forEach((r, i) => {
        const x = pad + 18 + (i / Math.max(1, arr.length - 1)) * (chW - 36);
        const y = mapY(r.n_total);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    drawSeries(cape, '#2DD4BF');
    drawSeries(suez, '#F38F77');

    // AIS Dark-ship watch footer box
    const noteY = chY + chH + (isTT ? 44 : 22);
    ctx.fillStyle = '#F59E0B';
    ctx.font = `700 ${isTT ? 18 : 14}px "IBM Plex Mono", monospace`;
    ctx.fillText('AIS SIGNAL-LOSS WATCH: AL HUDAYDAH (YEM) & ASSAB FLANK (ERI) — CORROBORATION TRIGGER ONLY', pad, noteY + 18);

    // Footer lockup
    ctx.fillStyle = '#233041';
    ctx.fillRect(pad, height - 76, width - pad * 2, 1.5);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 ${isTT ? 18 : 14}px "IBM Plex Mono", monospace`;
    ctx.fillText('Source: IMF PortWatch · UKMTO · U.S. MARAD 2026-013 · Washington, D.C.', pad, height - 40);
    ctx.fillStyle = '#F1F5F9';
    ctx.textAlign = 'right';
    ctx.fillText('@redseaintel · redseaintelligence.org', width - pad, height - 40);

    const a = document.createElement('a');
    a.download = `rsi-maritime-card-${width}x${height}-${tonnage.latest_complete_utc}.png`;
    a.href = cv.toDataURL('image/png');
    a.click();
  }

  function renderDiversionMirror(host, tonnage) {
    if (!host || !tonnage) return;
    let unit = 'dual';
    const suez = tonnage.suez || [];
    const cape = tonnage.cape_of_good_hope || [];
    const avg = (arr, k) => arr.reduce((a, r) => a + (Number(r[k]) || 0), 0) / Math.max(1, arr.length);

    const sShips = avg(suez, 'n_total'), cShips = avg(cape, 'n_total');
    const sMt = avg(suez, 'capacity'), cMt = avg(cape, 'capacity');
    const sBase = tonnage.baselines_2023?.suez?.ships_per_day || 74;
    const cBase = tonnage.baselines_2023?.cape_of_good_hope?.ships_per_day || 48;
    const sPct = Math.round(((sShips - sBase) / sBase) * 100);
    const cPct = Math.round(((cShips - cBase) / cBase) * 100);
    const sMean = Math.round(sMt / Math.max(1, sShips) / 1000);
    const cMean = Math.round(cMt / Math.max(1, cShips) / 1000);
    const sContShare = Math.round((avg(suez, 'capacity_container') / Math.max(1, sMt)) * 100);
    const cContShare = Math.round((avg(cape, 'capacity_container') / Math.max(1, cMt)) * 100);

    const draw = () => {
      const w = 520, h = 152, pL = 36, pR = 12, pT = 16, pB = 22;
      const isMt = unit === 'tons';
      const maxY = isMt ? 8.0 : 90;
      const sx = (i, n) => pL + (i / Math.max(1, n - 1)) * (w - pL - pR);
      const sy = v => pT + (1 - v / maxY) * (h - pT - pB);
      const pts = arr => arr.map((r, i) => `${sx(i, arr.length).toFixed(1)},${sy(isMt ? r.capacity / 1e6 : r.n_total).toFixed(1)}`).join(' ');
      const baseVal = isMt ? (tonnage.baselines_2023?.suez?.capacity_mt_per_day || 5180000) / 1e6 : sBase;

      host.innerHTML = `
        <div class="m-card">
          <div class="m-head">
            <div>
              <span class="eyebrow">IMF PortWatch · Observed-Date Denominator Lock (${esc(tonnage.latest_complete_utc)} UTC)</span>
              <h3>Suez Canal vs. 2023 Baseline &amp; Cape of Good Hope Diversion Mirror</h3>
            </div>
            <div class="m-seg" role="group" aria-label="Telemetry unit">
              <button type="button" data-u="dual" aria-pressed="${unit === 'dual'}">Dual</button>
              <button type="button" data-u="ships" aria-pressed="${unit === 'ships'}">Ships</button>
              <button type="button" data-u="tons" aria-pressed="${unit === 'tons'}">Metric Tons</button>
            </div>
          </div>
          <div class="m-kpis">
            <div class="m-kpi">
              <span class="k-l">Suez Canal (Base ~74/d)</span>
              <span class="k-v">${unit === 'tons' ? `${(sMt / 1e6).toFixed(2)}M MT/d` : `${sShips.toFixed(1)} ships/d`}</span>
              <span class="k-s">${unit === 'ships' ? `Mean ${sMean}k MT/vessel` : `${(sMt / 1e6).toFixed(2)}M MT/d · Mean ${sMean}k MT/hull`}</span>
              <span class="k-b k-neg">${sPct}% vs 2023</span>
            </div>
            <div class="m-kpi">
              <span class="k-l">Cape of Good Hope</span>
              <span class="k-v">${unit === 'tons' ? `${(cMt / 1e6).toFixed(2)}M MT/d` : `${cShips.toFixed(1)} ships/d`}</span>
              <span class="k-s">${unit === 'ships' ? `Mean ${cMean}k MT/vessel` : `${(cMt / 1e6).toFixed(2)}M MT/d · Mean ${cMean}k MT/hull`}</span>
              <span class="k-b k-pos">+${cPct}% vs 2023</span>
            </div>
            <div class="m-kpi">
              <span class="k-l">Container Tonnage Share</span>
              <span class="k-v">${sContShare}% vs ${cContShare}%</span>
              <span class="k-s">Suez vs. Cape ULCV share</span>
              <span class="k-b k-warn">ULCVs Diverted</span>
            </div>
            <div class="m-kpi">
              <span class="k-l">Observed Cutoff</span>
              <span class="k-v">${esc(tonnage.latest_complete_utc)}</span>
              <span class="k-s">30-day complete UTC series</span>
              <span class="k-b k-pos">Verified Series</span>
            </div>
          </div>
          <div class="m-mirror-grid">
            <div>
              <svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="Suez Canal versus Cape of Good Hope 30-day diversion mirror">
                <line x1="${pL}" y1="${sy(baseVal).toFixed(1)}" x2="${w - pR}" y2="${sy(baseVal).toFixed(1)}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="5 4"/>
                <text x="${pL + 4}" y="${(sy(baseVal) - 4).toFixed(1)}" font-size="10" fill="currentColor" opacity=".7">2023 Suez Baseline (${isMt ? '5.18M MT/d' : '74 ships/d'})</text>
                <polyline fill="none" stroke="${isDark() ? '#2DD4BF' : '#0F675F'}" stroke-width="2.4" points="${pts(cape)}"/>
                <polyline fill="none" stroke="${isDark() ? '#F38F77' : '#AE3929'}" stroke-width="2.4" points="${pts(suez)}"/>
                <text x="${pL}" y="${h - 4}" font-size="10" fill="currentColor" opacity=".65">${esc(suez[0]?.date || '')}</text>
                <text x="${w - pR}" y="${h - 4}" text-anchor="end" font-size="10" fill="currentColor" opacity=".65">${esc(tonnage.latest_complete_utc)} UTC</text>
              </svg>
              <div class="m-actions">
                <button type="button" class="m-btn primary" id="rsi-exp-x">Export X Card (1200×675)</button>
                <button type="button" class="m-btn" id="rsi-exp-tt">Export TikTok Card (1080×1350)</button>
                <a class="m-btn" href="../index.html#r=maritime_red_sea&dim=economic">Open Live Map ↗</a>
              </div>
            </div>
            <div class="m-darkwatch">
              <div>
                <span class="eyebrow">AIS Dark-Ship Watch · Berkeley Protocol</span>
                <h4 style="margin:4px 0 6px;font:600 15px/1.25 var(--fd)">Al Hudaydah (YEM) &amp; Assab Flank (ERI)</h4>
                <p class="small" style="margin:0">Monitored offshore corridors exhibiting elevated AIS transponder deactivation and GNSS position anomalies (12,234 anomalous AIS reports logged in UKMTO 7-day bulletin).</p>
              </div>
              <p class="small" style="margin:0;padding-top:6px;border-top:1px solid var(--rule)"><strong>Corroboration Trigger Only:</strong> AIS signal loss is NOT standalone proof of illicit transfer or sanction evasion; optical SAR/Sentinel-2 verification required.</p>
            </div>
          </div>
        </div>
      `;
      host.querySelectorAll('[data-u]').forEach(b => {
        b.onclick = () => { unit = b.dataset.u; draw(); };
      });
      host.querySelector('#rsi-exp-x')?.addEventListener('click', () => exportWeeklyCard(tonnage, 1200, 675));
      host.querySelector('#rsi-exp-tt')?.addEventListener('click', () => exportWeeklyCard(tonnage, 1080, 1350));
    };
    draw();
    window.addEventListener('rsi:themechange', draw);
  }

  // ---------- 2. HYDRATE 9-PORT STATUS BADGES ----------
  function hydratePortBadges(statusData) {
    if (!statusData?.ports) return;
    const byName = new Map(statusData.ports.map(p => [p.name.toLowerCase(), p]));
    document.querySelectorAll('#ports tbody tr').forEach(tr => {
      const a = tr.querySelector('th a');
      const stamp = tr.querySelector('td:last-child .stamp');
      if (!a || !stamp) return;
      const txt = a.textContent.trim().toLowerCase();
      const match = byName.get(txt) || statusData.ports.find(p => p.name.toLowerCase().includes(txt) || txt.includes(p.name.toLowerCase().split(' ')[0]));
      if (match) {
        stamp.textContent = match.status;
        stamp.className = `stamp ${match.tone}`;
        stamp.title = `${match.operator} · ${match.administration_note}`;
      }
    });
  }

  // ---------- 3. 3D ELEVATED SPATIAL TELEMETRY WHEEL (CORRIDOR CHORD AMPHITHEATER) ----------
  function mount3DChordHUD(host, data) {
    if (!host || !data) return;
    const leftNodes = (data.littoral_states || []).map((n, i, arr) => {
      // Left semicircle: angles from 102° to 258° (PI*0.57 to PI*1.43)
      const a = Math.PI * 0.56 + (i / Math.max(1, arr.length - 1)) * (Math.PI * 0.88);
      return { ...n, side: 'left', angle: a };
    });
    const rightNodes = (data.external_powers || []).map((n, i, arr) => {
      // Right semicircle: angles from -78° to +78°
      const a = -Math.PI * 0.44 + (i / Math.max(1, arr.length - 1)) * (Math.PI * 0.88);
      return { ...n, side: 'right', angle: a };
    });
    const allNodes = [...leftNodes, ...rightNodes];
    const nodeMap = new Map(allNodes.map(n => [n.id, n]));
    const relations = (data.relations || []).filter(r => nodeMap.has(r.from) && nodeMap.has(r.to));

    const S = {
      kind: 'all',
      verifiedOnly: false,
      viewMode: '3d', // '3d' | 'table'
      expanded: false,
      hoverNode: null,
      hoverRel: null,
      selectedNode: null,
      selectedRel: relations[0] || null,
      yaw: 0.08,
      pitch: 0.82,    // sculpted tilted amphitheater angle
      zoom: 1.0,
      vy: 0,
      vp: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
      moved: false,
      sortCol: 'title',
      sortAsc: true,
    };

    const filteredRels = () => relations.filter(r =>
      (S.kind === 'all' || r.kind === S.kind) &&
      (!S.verifiedOnly || r.status === 'verified_multi_source')
    );

    host.innerHTML = `
      <div class="chord-shell" id="chord-shell">
        <div class="chord-bar">
          <div class="chord-pills" role="group" aria-label="Filter bilateral treaties">
            <button type="button" class="chord-pill" data-k="all" aria-pressed="true">All (${relations.length})</button>
            <button type="button" class="chord-pill" data-k="defense" aria-pressed="false"><i style="--c:#2DD4BF"></i>Defense &amp; Basing</button>
            <button type="button" class="chord-pill" data-k="port_lease" aria-pressed="false"><i style="--c:#F59E0B"></i>Port Leases</button>
            <button type="button" class="chord-pill" data-k="trade" aria-pressed="false"><i style="--c:#38BDF8"></i>Trade &amp; Water</button>
            <button type="button" class="chord-pill" data-k="dispute" aria-pressed="false"><i style="--c:#EF4444"></i>Disputes</button>
          </div>
          <div class="chord-pills">
            <button type="button" class="m-btn" id="chord-ver" aria-pressed="false">Verified Only</button>
            <button type="button" class="m-btn" id="chord-mode" aria-pressed="false">Sortable Matrix Table</button>
            <button type="button" class="m-btn" id="chord-reset">Reset View</button>
            <button type="button" class="m-btn" id="chord-expand" aria-pressed="false" title="Expand Full-Width">⛶ Expand</button>
          </div>
        </div>
        <div class="chord-stage" id="chord-stage">
          <div class="chord-canvas-wrap" id="chord-canvas-wrap">
            <canvas id="chord-canvas" aria-label="3D Elevated Corridor Chord and Port-Lease Telemetry Wheel"></canvas>
            <div class="chord-hint">Drag to orbit/tilt · Scroll to zoom · Click any ribbon or state to inspect</div>
          </div>
          <aside class="chord-inspector" id="chord-inspector" aria-live="polite"></aside>
        </div>
        <div class="chord-matrix" id="chord-matrix" hidden></div>
      </div>
    `;

    const shell = host.querySelector('#chord-shell');
    const stage = host.querySelector('#chord-stage');
    const wrap = host.querySelector('#chord-canvas-wrap');
    const canvas = host.querySelector('#chord-canvas');
    const inspector = host.querySelector('#chord-inspector');
    const matrixBox = host.querySelector('#chord-matrix');
    const ctx = canvas.getContext('2d');

    // 3D projection helpers
    let W = 760, H = 540, dpr = 1;
    let screenNodes = [];
    let screenRibbons = [];

    function resize() {
      const rect = wrap.getBoundingClientRect();
      W = Math.max(320, Math.round(rect.width || 760));
      H = Math.max(380, Math.round(rect.height || 540));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }

    function project(x, y, z) {
      // Rotate around Z (yaw), then around X (pitch tilt)
      const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw);
      const x1 = x * cy - y * sy;
      const y1 = x * sy + y * cy;
      const cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
      const y2 = y1 * cp - z * sp;
      const z2 = y1 * sp + z * cp;
      const fov = 920;
      const scale = (fov / (fov - z2)) * S.zoom;
      return {
        x: W * 0.5 + x1 * scale,
        y: H * 0.54 + y2 * scale,
        z: z2,
        scale,
      };
    }

    function renderInspector() {
      const pal = palette();
      const rels = filteredRels();
      if (S.selectedNode) {
        const n = S.selectedNode;
        const conn = rels.filter(r => r.from === n.id || r.to === n.id);
        inspector.innerHTML = `
          <div>
            <span class="eyebrow">${n.side === 'left' ? 'Littoral / Hinterland State' : 'External &amp; Global Power'} · ${esc(n.id)}</span>
            <h4>${esc(n.name)}</h4>
            ${n.ports?.length ? `<p class="small" style="margin:4px 0 0"><strong>Monitored Ports:</strong> ${esc(n.ports.join(', '))}</p>` : ''}
            ${n.administration_note ? `<p class="small" style="margin:4px 0 0">${esc(n.administration_note)}</p>` : ''}
          </div>
          <div style="font:600 11px/1.3 var(--fm);color:var(--mute);text-transform:uppercase">Active Maritime Footprint (${conn.length})</div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${conn.map(r => {
              const other = nodeMap.get(r.from === n.id ? r.to : r.from);
              const col = pal[r.kind] || pal.trade;
              return `<button type="button" class="chord-rel-item" data-pick-rel="${esc(r.id)}">
                <span style="display:flex;justify-content:space-between;gap:6px;align-items:center">
                  <strong style="font:600 13px/1.25 var(--fs)">${esc(r.title)}</strong>
                  <span style="font:700 10px/1 var(--fm);color:${col}">${esc(KIND_META[r.kind]?.short || r.kind)}</span>
                </span>
                <span class="small" style="margin:0">${esc(other?.name || '')} · ${esc(r.date)}</span>
              </button>`;
            }).join('') || '<p class="small">No active treaties under current filters.</p>'}
          </div>
        `;
        inspector.querySelectorAll('[data-pick-rel]').forEach(b => {
          b.onclick = () => {
            const found = relations.find(x => x.id === b.dataset.pickRel);
            if (found) { S.selectedNode = null; S.selectedRel = found; renderInspector(); }
          };
        });
        return;
      }

      const r = S.selectedRel || rels[0];
      if (!r) {
        inspector.innerHTML = `<p class="small">No relations match the active filter.</p>`;
        return;
      }
      const nA = nodeMap.get(r.from), nB = nodeMap.get(r.to);
      const col = pal[r.kind] || pal.trade;
      const isVer = r.status === 'verified_multi_source';
      inspector.innerHTML = `
        <div>
          <span class="eyebrow">${esc(r.id)} · ${esc(KIND_META[r.kind]?.label || r.kind)}</span>
          <h4>${esc(r.title)}</h4>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            <span class="chord-badge" style="color:${col}">${esc(KIND_META[r.kind]?.short || r.kind)}</span>
            <span class="chord-badge" style="color:${isVer ? pal.defense : pal.port_lease}">${isVer ? 'Verified Multi-Source' : 'Uncorroborated Claim'}</span>
            ${r.dual_use ? `<span class="chord-badge" style="color:${pal.accent}">Dual-Use Mil/Com</span>` : ''}
          </div>
        </div>
        <div style="background:var(--u);border:1px solid var(--rule);border-radius:6px;padding:10px 12px;font-size:12.5px">
          <div><strong>Signatories:</strong> <button type="button" class="m-btn" style="padding:2px 7px;min-height:24px;font-size:11px" data-jump-node="${esc(nA?.id)}">${esc(nA?.name)}</button> ↔ <button type="button" class="m-btn" style="padding:2px 7px;min-height:24px;font-size:11px" data-jump-node="${esc(nB?.id)}">${esc(nB?.name)}</button></div>
          <div style="margin-top:6px"><strong>Term / Effective:</strong> <span class="mono">${esc(r.date)}</span></div>
          <div style="margin-top:4px"><strong>Operator / Mechanism:</strong> ${esc(r.operator || 'Bilateral State Framework')}</div>
        </div>
        <div style="font-size:13px;line-height:1.45">
          <p style="margin:0 0 8px"><strong style="color:${pal.port_lease}">Stated / Claimed Scope:</strong> ${esc(r.claim_text || r.detail)}</p>
          <p style="margin:0 0 8px"><strong style="color:${pal.defense}">Verified Facts:</strong> ${esc(r.verified_facts || r.detail)}</p>
        </div>
        <div style="margin-top:auto;padding-top:8px;border-top:1px solid var(--rule);display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px">
          <a href="${esc(r.source)}" target="_blank" rel="noopener">Archived Primary Source ↗</a>
          <span class="mono" style="color:var(--mute)">Weight ${r.weight || 4}/5</span>
        </div>
      `;
      inspector.querySelectorAll('[data-jump-node]').forEach(b => {
        b.onclick = () => {
          S.selectedNode = nodeMap.get(b.dataset.jumpNode) || null;
          renderInspector();
        };
      });
    }

    function renderMatrixTable() {
      const rels = filteredRels().slice().sort((a, b) => {
        const av = String(a[S.sortCol] || '');
        const bv = String(b[S.sortCol] || '');
        return S.sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      });
      matrixBox.innerHTML = `
        <div class="wrap" tabindex="0">
          <table aria-label="Sortable bilateral maritime treaties and port concessions matrix">
            <thead><tr>
              <th data-sc="id">ID</th>
              <th data-sc="title">Treaty / Concession</th>
              <th data-sc="from">Littoral / Party A</th>
              <th data-sc="to">Partner / Party B</th>
              <th data-sc="kind">Category</th>
              <th data-sc="operator">Operator</th>
              <th data-sc="date">Term</th>
              <th data-sc="status">Verification</th>
            </tr></thead>
            <tbody>
              ${rels.map(r => `<tr>
                <td class="mono">${esc(r.id)}</td>
                <td><strong>${esc(r.title)}</strong>${r.dual_use ? ' <span class="stamp caution" style="font-size:9px;padding:1px 4px">Dual-Use</span>' : ''}</td>
                <td>${esc(nodeMap.get(r.from)?.name || r.from)}</td>
                <td>${esc(nodeMap.get(r.to)?.name || r.to)}</td>
                <td>${esc(KIND_META[r.kind]?.short || r.kind)}</td>
                <td>${esc(r.operator || '—')}</td>
                <td class="mono">${esc(r.date)}</td>
                <td><span class="stamp ${r.status === 'verified_multi_source' ? 'good' : 'caution'}">${r.status === 'verified_multi_source' ? 'Verified' : 'Claim'}</span></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
      matrixBox.querySelectorAll('th[data-sc]').forEach(th => {
        th.onclick = () => {
          const c = th.dataset.sc;
          if (S.sortCol === c) S.sortAsc = !S.sortAsc;
          else { S.sortCol = c; S.sortAsc = true; }
          renderMatrixTable();
        };
      });
    }

    // Main 3D animation loop
    let animT = 0;
    function drawFrame() {
      if (S.viewMode === '3d') {
        if (!S.dragging) {
          S.yaw += S.vy;
          S.pitch = Math.max(0.28, Math.min(1.32, S.pitch + S.vp));
          S.vy *= 0.92;
          S.vp *= 0.92;
          if (!REDUCED && !S.hoverNode && !S.hoverRel) {
            S.yaw += 0.0009;
          }
        }
        animT += REDUCED ? 0 : 0.008;
        paint3D();
      }
      requestAnimationFrame(drawFrame);
    }

    function paint3D() {
      const pal = palette();
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, W, H);

      const R = Math.min(W, H) * (W < 460 ? 0.28 : 0.37);
      const rels = filteredRels();
      const focusNodeId = S.hoverNode?.id || S.selectedNode?.id || null;
      const focusRelId = S.hoverRel?.id || (!focusNodeId && S.selectedRel?.id) || null;

      // 1. Sculpted 3D Orbital Amphitheater Disc (concentric rings + radial ticks)
      const drawRing3D = (rad, stroke, width, dash = [], fill = null) => {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const a = (i / 96) * Math.PI * 2;
          const p = project(Math.cos(a) * rad, Math.sin(a) * rad, 0);
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = width;
          if (dash.length) ctx.setLineDash(dash);
          ctx.stroke();
        }
        ctx.restore();
      };

      drawRing3D(R * 1.08, pal.discEdge, 1.2, [], pal.discFill);
      drawRing3D(R, pal.rule, 1.4);
      drawRing3D(R * 0.66, pal.tick, 1, [3, 5]);
      drawRing3D(R * 0.34, pal.tick, 0.8, [2, 6]);

      // Hemisphere rim accents (Left: Littoral & Hinterland, Right: External Powers)
      const drawArcBand = (a0, a1, col) => {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = a0 + (i / 40) * (a1 - a0);
          const p = project(Math.cos(a) * (R * 1.04), Math.sin(a) * (R * 1.04), 0);
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = col;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      };
      drawArcBand(Math.PI * 0.56, Math.PI * 1.44, pal.leftArc);
      drawArcBand(-Math.PI * 0.44, Math.PI * 0.44, pal.rightArc);

      // 72 precision compass ticks around the disc
      ctx.strokeStyle = pal.tick;
      ctx.lineWidth = 1;
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const p1 = project(Math.cos(a) * (R * 0.96), Math.sin(a) * (R * 0.96), 0);
        const p2 = project(Math.cos(a) * (R * (i % 6 === 0 ? 1.08 : 1.02)), Math.sin(a) * (R * (i % 6 === 0 ? 1.08 : 1.02)), 0);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // 2. Elevated 3D Parabolic Ribbons (depth-sorted back-to-front)
      screenRibbons = [];
      const ribbonItems = rels.map(r => {
        const a = nodeMap.get(r.from), b = nodeMap.get(r.to);
        const ax = Math.cos(a.angle) * R, ay = Math.sin(a.angle) * R;
        const bx = Math.cos(b.angle) * R, by = Math.sin(b.angle) * R;
        const dist = Math.hypot(bx - ax, by - ay);
        const peakH = (48 + (r.weight || 3) * 18) * (0.65 + (dist / (2 * R)) * 0.55);
        const pts = [];
        let zSum = 0;
        const segs = 26;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          // Pull gently inward toward ring center so ribbons sculpt an amphitheater dome
          const pull = 1 - 0.16 * Math.sin(Math.PI * t);
          const x = (ax + (bx - ax) * t) * pull;
          const y = (ay + (by - ay) * t) * pull;
          const z = 4 * peakH * t * (1 - t);
          const p = project(x, y, z);
          pts.push(p);
          zSum += p.z;
        }
        return { r, pts, zAvg: zSum / pts.length };
      }).sort((u, v) => u.zAvg - v.zAvg);

      for (const item of ribbonItems) {
        const { r, pts } = item;
        const col = pal[r.kind] || pal.trade;
        const isHit = (focusNodeId && (r.from === focusNodeId || r.to === focusNodeId)) || (focusRelId && r.id === focusRelId);
        const dimAll = Boolean(focusNodeId || S.hoverRel);
        const alpha = dimAll ? (isHit ? 0.96 : 0.10) : (focusRelId === r.id ? 0.96 : 0.62);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = col;
        ctx.lineWidth = isHit ? 3.2 : (1.2 + (r.weight || 3) * 0.25);
        if (r.kind === 'dispute' || r.status !== 'verified_multi_source') {
          ctx.setLineDash(r.kind === 'dispute' ? [7, 5] : [3, 4]);
        }
        ctx.beginPath();
        pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
        ctx.stroke();

        // Subtle glowing telemetry pulse riding along highlighted/active ribbons
        if (!REDUCED && alpha > 0.35) {
          const idx = Math.floor(((animT * (0.45 + (r.weight || 3) * 0.08) + (parseInt(r.id.slice(2), 10) || 1) * 0.17) % 1) * (pts.length - 1));
          const pt = pts[idx];
          if (pt) {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isHit ? 3.5 : 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
        screenRibbons.push(item);
      }

      // 3. Orbital Nodes + Non-Colliding Monospace Labels
      screenNodes = allNodes.map(n => {
        const x = Math.cos(n.angle) * R, y = Math.sin(n.angle) * R;
        const p = project(x, y, 2);
        const lp = project(Math.cos(n.angle) * (R * 1.15), Math.sin(n.angle) * (R * 1.15), 2);
        const deg = rels.filter(r => r.from === n.id || r.to === n.id).length;
        return { n, p, lp, deg };
      }).sort((a, b) => a.p.z - b.p.z);

      const placedBoxes = [];
      const overlaps = box => placedBoxes.some(b => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2));

      for (const item of screenNodes) {
        const { n, p, lp, deg } = item;
        const isSel = S.selectedNode?.id === n.id || S.hoverNode?.id === n.id;
        const isConn = focusNodeId && rels.some(r => (r.from === focusNodeId && r.to === n.id) || (r.to === focusNodeId && r.from === n.id));
        const isRelEnd = focusRelId && rels.some(r => r.id === focusRelId && (r.from === n.id || r.to === n.id));
        const bright = !focusNodeId && !S.hoverRel ? true : (isSel || isConn || isRelEnd);

        const rad = Math.max(4, (4.2 + Math.min(deg, 6) * 0.7) * p.scale);
        ctx.save();
        ctx.globalAlpha = bright ? 1 : 0.25;
        ctx.fillStyle = n.side === 'left' ? pal.defense : pal.accent;
        ctx.strokeStyle = isSel ? pal.ink : pal.bg;
        ctx.lineWidth = isSel ? 2.4 : 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crisp radial label with bounding-box collision check
        const label = n.name.replace(' (ISO: SOM)', ' (SOM)');
        ctx.font = `${isSel || isRelEnd ? '700' : '600'} ${isSel ? 12 : 10.5}px "IBM Plex Mono", monospace`;
        const tw = ctx.measureText(label).width;
        const alignRight = lp.x < W * 0.5;
        const lx = alignRight ? lp.x - tw - 4 : lp.x + 4;
        const ly = lp.y + 4;
        const box = { x1: lx - 3, y1: ly - 12, x2: lx + tw + 3, y2: ly + 3 };

        if (isSel || isRelEnd || !overlaps(box)) {
          placedBoxes.push(box);
          ctx.fillStyle = pal.pillBg;
          ctx.fillRect(box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1);
          ctx.fillStyle = isSel || isRelEnd ? pal.ink : (bright ? pal.ink : pal.mute);
          ctx.fillText(label, lx, ly);
        }
        ctx.restore();
      }

      // Hemisphere header legends in canvas corners
      ctx.font = `700 ${W < 460 ? 9.5 : 10.5}px "IBM Plex Mono", monospace`;
      ctx.fillStyle = pal.defense;
      ctx.fillText(W < 460 ? '◂ LITTORAL (12)' : '◂ LITTORAL & HINTERLAND (12)', 12, 22);
      ctx.fillStyle = pal.accent;
      ctx.textAlign = 'right';
      ctx.fillText(W < 460 ? 'EXTERNAL (11) ▸' : 'EXTERNAL & GLOBAL POWERS (11) ▸', W - 12, 22);
      ctx.textAlign = 'left';
      ctx.restore();
    }

    function hitTest(mx, my) {
      // Check nodes first
      for (let i = screenNodes.length - 1; i >= 0; i--) {
        const it = screenNodes[i];
        if (Math.hypot(mx - it.p.x, my - it.p.y) < 16) return { type: 'node', item: it.n };
      }
      // Check ribbon polylines
      let best = null, bestD = 10;
      for (const rb of screenRibbons) {
        for (let i = 0; i < rb.pts.length - 1; i++) {
          const a = rb.pts[i], b = rb.pts[i + 1];
          const dx = b.x - a.x, dy = b.y - a.y;
          const len2 = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((mx - a.x) * dx + (my - a.y) * dy) / len2));
          const d = Math.hypot(mx - (a.x + t * dx), my - (a.y + t * dy));
          if (d < bestD) { bestD = d; best = rb.r; }
        }
      }
      if (best) return { type: 'rel', item: best };
      return null;
    }

    // Pointer events
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId);
      S.dragging = true;
      S.moved = false;
      S.lastX = e.clientX;
      S.lastY = e.clientY;
    });
    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      if (S.dragging) {
        const dx = e.clientX - S.lastX, dy = e.clientY - S.lastY;
        if (Math.abs(dx) + Math.abs(dy) > 3) S.moved = true;
        S.yaw += dx * 0.008;
        S.pitch = Math.max(0.28, Math.min(1.32, S.pitch + dy * 0.007));
        S.vy = dx * 0.0025;
        S.vp = dy * 0.002;
        S.lastX = e.clientX;
        S.lastY = e.clientY;
        return;
      }
      const hit = hitTest(mx, my);
      S.hoverNode = hit?.type === 'node' ? hit.item : null;
      S.hoverRel = hit?.type === 'rel' ? hit.item : null;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
    });
    canvas.addEventListener('pointerup', e => {
      S.dragging = false;
      if (!S.moved) {
        const rect = canvas.getBoundingClientRect();
        const hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
        if (hit?.type === 'node') {
          S.selectedNode = S.selectedNode?.id === hit.item.id ? null : hit.item;
          if (S.selectedNode) S.selectedRel = null;
          renderInspector();
        } else if (hit?.type === 'rel') {
          S.selectedNode = null;
          S.selectedRel = hit.item;
          renderInspector();
        }
      }
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      S.zoom = Math.max(0.72, Math.min(1.65, S.zoom - e.deltaY * 0.0008));
    }, { passive: false });

    // Toolbar controls
    host.querySelectorAll('[data-k]').forEach(btn => {
      btn.onclick = () => {
        S.kind = btn.dataset.k;
        host.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        renderInspector();
        if (S.viewMode === 'table') renderMatrixTable();
      };
    });
    const verBtn = host.querySelector('#chord-ver');
    verBtn.onclick = () => {
      S.verifiedOnly = !S.verifiedOnly;
      verBtn.setAttribute('aria-pressed', String(S.verifiedOnly));
      renderInspector();
      if (S.viewMode === 'table') renderMatrixTable();
    };
    const modeBtn = host.querySelector('#chord-mode');
    modeBtn.onclick = () => {
      S.viewMode = S.viewMode === '3d' ? 'table' : '3d';
      modeBtn.setAttribute('aria-pressed', String(S.viewMode === 'table'));
      modeBtn.textContent = S.viewMode === 'table' ? '3D Chord HUD' : 'Sortable Matrix Table';
      stage.hidden = S.viewMode === 'table';
      matrixBox.hidden = S.viewMode === '3d';
      if (S.viewMode === 'table') renderMatrixTable();
      else resize();
    };
    host.querySelector('#chord-reset').onclick = () => {
      S.yaw = 0.08; S.pitch = 0.82; S.zoom = 1.0; S.vy = 0; S.vp = 0;
      S.selectedNode = null; S.selectedRel = relations[0] || null;
      renderInspector();
    };
    const expBtn = host.querySelector('#chord-expand');
    expBtn.onclick = () => {
      S.expanded = !S.expanded;
      shell.classList.toggle('expanded', S.expanded);
      expBtn.setAttribute('aria-pressed', String(S.expanded));
      expBtn.textContent = S.expanded ? '✕ Exit Full' : '⛶ Expand';
      setTimeout(resize, 40);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('rsi:themechange', () => { renderInspector(); });
    resize();
    renderInspector();
    requestAnimationFrame(drawFrame);
  }

  // Boot
  injectStyles();
  Promise.all([
    fetchFirst([`${root}data/v1/maritime/portwatch-tonnage.json`, `${root}snapshots/maritime/portwatch-tonnage.json`]),
    fetchFirst([`${root}data/v1/maritime/status.json`, `${root}snapshots/maritime/status.json`]),
    fetchFirst([`${root}data/v1/geo/maritime-treaties-ports.json`, `${root}snapshots/geo/maritime-treaties-ports.json`]),
  ]).then(([tonnage, statusData, treaties]) => {
    renderDiversionMirror(document.getElementById('diversion-mirror-hud'), tonnage);
    hydratePortBadges(statusData);
    mount3DChordHUD(document.getElementById('corridor-chord-hud'), treaties);
  });
})();
