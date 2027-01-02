'use strict';
(() => {
  const phone = matchMedia('(max-width:600px)');
  const choices = [...document.querySelectorAll('#theater option,#bm option')];
  const names = choices.map(i => i.textContent);
  const briefByVal = {
    maritime_red_sea: 'Red Sea Theater 7',
    horn_substate_conflict: 'Eritrean Region 11',
    nile_valley_corridor: 'Nile River Valley Corridor',
    greater_arabian_peninsula: 'Greater Arabian Peninsula',
    north_africa_sahara: 'North Africa & Saharan Corridor',
    levant_eastern_med: 'Levant & Eastern Mediterranean',
    macro39: '45-Country Macro',
    obsidian_dark: 'Obsidian',
    esri_satellite: 'Satellite',
    topo_terrain: 'Terrain',
    harbor_paper: 'Harbor paper',
  };
  function optionLabels() {
    choices.forEach((item, i) => {
      const full = briefByVal[item.value] && item.parentElement?.id === 'theater' ? briefByVal[item.value] : names[i];
      item.setAttribute('aria-label', full);
      item.title = full;
      item.textContent = phone.matches ? (briefByVal[item.value] || full) : full;
    });
  }
  optionLabels();
  phone.addEventListener('change', optionLabels);

  const $ = x => document.querySelector(x);
  const all = x => Array.from(document.querySelectorAll(x));
  const el = x => document.getElementById(x);
  const D = window.RSI;
  const { actors, ports, land, theaters: ts, corridors: cs } = D;
  ts.push({id:'macro39',label:'45-Country Macro',bbox:[-18,-12,78,43],default_dim:'military'});
  const { web, root } = document.body.dataset;
  const pane = el('pane'), sheet = el('inspector'), stage = el('stage'), bg = el('fallback'), marks = el('marks'), box = el('dialog'), modal = el('modal');

  const esc = v => String(v ?? '').replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
  const dimColors = { military: '#EF4444', economic: '#38BDF8', political: '#F59E0B', sociological: '#2DD4BF' };
  const dims = Object.keys(dimColors);
  const maps = all('#bm option').map(o => o.value);
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  const findA = id => actors.find(x => x.slug === id);
  const findC = id => cs.find(x => x.properties.slug === id);

  let S, tab = 'overview', pick = '', sel = '', map = null, provider = '', gen = 0;
  let zoom = 4.6, lon = 39.5, lat = 16.5, pitch = 0, k = 1, W = 900, H = 700, touched = false;
  let mapReady = false, tid = 0, selectedCard = null, selectedPort = '', highlightedHinterlandIso = '';

  let triageMap = null, triageMeta = null, triagePromise = null, actorFilterMode = 'all';
  const actorPayloadCache = Object.create(null);

  function ensureTriage() {
    if (triageMap || triagePromise || location.protocol === 'file:') return triagePromise;
    triagePromise = fetch(`${root}data/v1/actors/unverified-gaps-triage.json`, { credentials: 'omit' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!data || !Array.isArray(data.items)) return null;
        const mapBySlug = Object.create(null);
        for (const it of data.items) {
          const sl = it.slug;
          if (!sl) continue;
          if (!mapBySlug[sl]) mapBySlug[sl] = { P0: 0, P1: 0, P2: 0, archiveBEmpty: false, items: [] };
          const rec = mapBySlug[sl];
          if (it.priority_tier === 'P0') rec.P0 += 1;
          else if (it.priority_tier === 'P1') rec.P1 += 1;
          else if (it.priority_tier === 'P2') rec.P2 += 1;
          if (it.gap_category === 'dual_horizon_archive_b_empty') rec.archiveBEmpty = true;
          rec.items.push(it);
        }
        triageMap = mapBySlug;
        triageMeta = { cutoff: data.cutoff_utc || '2026-12-31T00:00:00Z', total: data.items.length };
        if (tab === 'actors') render();
        return triageMap;
      })
      .catch(() => null);
    return triagePromise;
  }

  function ensureActorPayload(slug) {
    if (!slug || slug in actorPayloadCache || location.protocol === 'file:') return;
    actorPayloadCache[slug] = 'loading';
    fetch(`${root}data/v1/actors/${encodeURIComponent(slug)}.json`, { credentials: 'omit' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        actorPayloadCache[slug] = data || null;
        if (tab === 'actors' && S.actor === slug) render();
      })
      .catch(() => { actorPayloadCache[slug] = null; });
  }

  const merc = y => Math.asinh(Math.tan(y * Math.PI / 180)) * 180 / Math.PI;
  const inv = m => Math.atan(Math.sinh(m * Math.PI / 180)) * 180 / Math.PI;
  const clip = (a, b, c) => Math.min(c, Math.max(b, a));
  const xy = ([x, y]) => [W / 2 + (x - lon) * k, H / 2 + (merc(lat) - merc(clip(y, -85, 85))) * k];
  const geo = (x, y) => [lon + (x - W / 2) / k, inv(merc(lat) - (y - H / 2) / k)];

  function msg(t) {
    const node = el('toast');
    if (!node) return;
    node.textContent = t;
    node.hidden = false;
    clearTimeout(tid);
    tid = setTimeout(() => { node.hidden = true; }, 3200);
  }

  function computeMaxObsDate() {
    const dates = [];
    if (Array.isArray(D.flow)) for (const o of D.flow) if (/^\d{4}-\d\d-\d\d$/.test(o.date)) dates.push(o.date);
    const v2d = window.RSI_V2?.getLatestObservedUtc?.();
    if (v2d) dates.push(v2d);
    dates.sort();
    return dates.length ? dates[dates.length - 1] : '2026-12-06';
  }

  function zoomTierLabel(z) {
    const zv = Number.isFinite(z) ? z.toFixed(1) : '4.6';
    if (z < 3.8) return `Strategic Global (z${zv})`;
    if (z < 6.2) return `Operational Theater (z${zv})`;
    if (z < 8.0) return `Tactical Corridor (z${zv})`;
    if (z < 12.5) return `Local Terrain HD (z${zv})`;
    return `Local Street & POI HD (z${zv})`;
  }

  function registerDeckIcons(m) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    if (!g) throw new Error('Map icons require a canvas context');
    const ink='#0B0F14', blue='#38BDF8', amber='#F59E0B', teal='#2DD4BF', red='#EF4444';
    function draw(path,fill,stroke=ink,width=4) {
      const shape=new Path2D(path);
      g.lineWidth=width;
      g.lineJoin='round';
      if(fill){g.fillStyle=fill;g.fill(shape)}
      g.strokeStyle=stroke;
      g.stroke(shape);
    }
    function icon(id,paint,claim=false) {
      id='rsi-'+id;
      if(m.hasImage(id))return;
      g.clearRect(0,0,64,64);
      g.save();
      if(claim){
        g.setLineDash([7,4]);
        draw('M61 32A29 29 0 1 1 3 32A29 29 0 1 1 61 32',null,amber,5);
        g.setLineDash([]);
        g.translate(9,9);g.scale(.72,.72);
      }
      paint();
      g.restore();
      if(!claim && Object.values(RSILive.types).some(name=>id==='rsi-'+name))RSILive.legend[id]=c.toDataURL();
      m.addImage(id,g.getImageData(0,0,64,64),{pixelRatio:2});
      if(!m.hasImage(id))throw new Error('Missing map icon '+id);
    }
    // Global OSINT-grade Civic/Strategic + Commercial POI category badges (2x retina Harbor Ink)
    const poiLight = S.bm === 'harbor_paper' || S.bm === 'topo_terrain';
    const poiRing = poiLight ? '#FBF9F6' : '#0B0F14';
    const poiSpecs = [
      ['poi-civic', '#2DD4BF', 'diamond'],
      ['poi-transit', '#38BDF8', 'bar'],
      ['poi-health', '#AE3929', 'cross'],
      ['poi-finance', '#64748B', 'dot'],
      ['poi-food', '#B48A5A', 'dot'],
      ['poi-shop', '#9A7B68', 'dot'],
      ['poi-lodging', '#5E8C7F', 'dot'],
      ['poi-general', '#7C8A9A', 'dot'],
    ];
    for (const [pid, fillCol, glyph] of poiSpecs) {
      const fullId = 'rsi-' + pid;
      if (m.hasImage(fullId)) continue;
      const pc = document.createElement('canvas');
      pc.width = pc.height = 20;
      const pg = pc.getContext('2d');
      if (!pg) continue;
      pg.beginPath();
      pg.arc(10, 10, 7.5, 0, Math.PI * 2);
      pg.fillStyle = fillCol;
      pg.fill();
      pg.lineWidth = 2;
      pg.strokeStyle = poiRing;
      pg.stroke();
      pg.fillStyle = glyph === 'cross' ? '#FDE8E8' : (poiLight ? '#FBF9F6' : '#0B0F14');
      if (glyph === 'cross') {
        pg.fillRect(8.8, 5.5, 2.4, 9);
        pg.fillRect(5.5, 8.8, 9, 2.4);
      } else if (glyph === 'diamond') {
        pg.beginPath();
        pg.moveTo(10, 5.8); pg.lineTo(14.2, 10); pg.lineTo(10, 14.2); pg.lineTo(5.8, 10);
        pg.closePath(); pg.fill();
      } else if (glyph === 'bar') {
        pg.fillRect(6.2, 8.6, 7.6, 2.8);
      } else {
        pg.beginPath();
        pg.arc(10, 10, 2.2, 0, Math.PI * 2);
        pg.fill();
      }
      m.addImage(fullId, pg.getImageData(0, 0, 20, 20), { pixelRatio: 2 });
    }
    icon('facility',()=>draw('M6 6H58V58H6Z M17 19H47V26H17Z M20 31H26V46H20Z M38 31H44V46H38Z','#233041','#38BDF8',3));
    function facility(id,runway,naval) {
      icon(id,()=>{
        draw('M4 4H60V60H4Z',ink,blue,4);
        if(runway){
          g.save();
          if(naval){g.translate(1,6);g.scale(.5,.8)}
          draw('M21 13H43V51H21Z M32 16V23 M32 28V36 M32 41V48',null,'#F1F5F9',4);
          g.restore();
        }
        if(naval){
          if(runway){g.translate(23,5);g.scale(.6,.85)}
          draw('M32 22A5 5 0 1 1 32 12A5 5 0 1 1 32 22 M32 22V51 M20 28H44 M13 36Q32 64 51 36 M13 43V36H20 M44 36H51V43',null,teal,4);
        }
      });
    }
    facility('airfield',true,false);
    facility('naval',false,true);
    facility('joint',true,true);
    for(const [type,color] of Object.entries({cargo:blue,tanker:amber,other:teal}))
      icon('ship-'+type,()=>draw('M32 3Q49 15 48 30L45 58Q32 63 19 58L16 30Q15 15 32 3Z M22 42H42M25 49H39',color));
    for(const [type,color] of Object.entries({mil:red,econ:'#FACC15',hum:teal}))
      icon('plane-'+type,()=>draw('M32 2Q38 3 38 21L61 35V42L38 35V49L47 56V61L32 58L17 61V56L26 49V35L3 42V35L26 21Q26 3 32 2Z',color));
    for(const [name,color,shape] of [
      ['dry_port','#A78BFA','M8 8H56V56H8Z M18 17V47M32 17V47M46 17V47'],
      ['border_crossing','#F38F77','M32 2L62 32L32 62L2 32Z M15 32H49M32 15V49'],
      ['refinery',amber,'M6 55V24L24 34V22L40 32V7H52L58 55Z'],
      ['desalination',blue,'M32 2L61 32L32 62L3 32Z M15 34Q22 25 32 34T49 34'],
      ['secondary_port',teal,'M6 6H58V58H6Z M32 12V50M20 21H44M14 32Q32 65 50 32']
    ])icon('node-'+name,()=>draw(shape,color,ink,5));
    const tactical={
      'strike-drone':()=>{
        draw('M55 32A23 23 0 1 1 9 32A23 23 0 1 1 55 32M32 1V12M32 52V63M1 32H12M52 32H63',null,red,5);
        draw('M32 10L38 23L58 29V36L37 33L36 41L44 49H20L28 41L27 33L6 36V29L26 23Z',red,ink,3);
      },
      'attack-explosion':()=>draw('M32 2L39 19L55 8L49 25L62 31L47 38L56 56L38 47L30 62L24 46L7 55L15 37L2 29L19 24L11 7L26 18Z','#F97316'),
      'clash-ground':()=>{
        draw('M4 4L32 20L60 4V20L42 32L60 44V60L32 44L4 60V44L22 32L4 20Z','#F97316');
        draw('M18 18L46 46M46 18L18 46',null,'#FFF0DB',4);
      },
      artillery:()=>{
        draw('M5 47Q20 -15 51 29',null,ink,10);
        draw('M5 47Q20 -15 51 29',null,'#F59E0B',5);
        draw('M22 58L33 47L22 32L41 38L49 21L52 41L63 36L57 58Z','#D97706',ink,3);
      },
      'maritime-kinetic':()=>{
        draw('M5 7H59V37L32 61L5 37Z','#7C3AED');
        draw('M32 12V47M21 22H43M14 29Q32 61 50 29',null,'#fff',5);
      },
      'airlift-logistics':()=>{
        draw('M27 4H37L40 22L62 30V41L39 37V49L51 54V61H13V54L25 49V37L2 41V30L24 22Z','#0F675F','#99F6E4',3);
        draw('M32 13V43M13 31V40M51 31V40',null,'#FFF',3);
      },
      'troop-move':()=>{
        draw('M32 3L57 16V37L32 61L7 37V16Z','#2563EB');
        draw('M13 35L32 20L51 35V45L32 31L13 45Z','#E0F2FE',ink,3);
      }
    };
    for(const [id,paint] of Object.entries(tactical)){
      icon(id,paint);icon(id+'-claim',paint,true);
    }
    icon('ged',()=>{
      draw('M32 4L60 32L32 60L4 32Z','#433E41','#F2A362',4);
      draw('M20 27H44M20 37H44',null,'#FFF0DC',5);
    });
    icon('camp-shelter',()=>{
      draw('M62 32A30 30 0 1 1 2 32A30 30 0 1 1 62 32',ink,teal,3);
      draw('M5 49L32 10L59 49H39L32 29L25 49Z',teal,ink,2);
    });
    icon('firms-thermal',()=>draw('M29 3Q56 15 44 31L54 23C69 65 5 76 10 35L20 17L23 32Q34 24 29 3Z','#F97316'));
    for(const [id,color] of [['verified',teal],['ghost',amber]])
      icon('arrow-'+id,()=>{
        draw('M17 5L61 32L17 59L30 32Z',color);
        draw('M3 32H16',null,color,7);
      });
  }

  function parse() {
    const q = new URLSearchParams(location.search);
    new URLSearchParams(location.hash.slice(1)).forEach((v,k)=>q.set(k,v));
    if(!q.has('at')&&['lon','lat','zoom'].every(k=>q.has(k))) q.set('at',[q.get('lon'),q.get('lat'),q.get('zoom'),q.get('pitch')||0].join(','));
    if(q.get('focus')==='strikes'&&!q.has('r'))q.set('r','macro39');
    const read = (key, set, d) => set.includes(q.get(key)) ? q.get(key) : d;
    const t = ts.find(x => x.id === q.get('r')) || ts[0];
    S = {
      r: t.id,
      dim: read('dim', dims, 'military'),
      bm: read('bm', maps, document.documentElement.dataset.theme === 'light' ? 'harbor_paper' : 'obsidian_dark'),
      l: q.get('l') || '',
      id: /^RSI-\d{4}-\d\d-\d\d-[A-Z0-9]{4}$/.test(q.get('id') || '') ? q.get('id') : '',
      actor: findA(q.get('actor')) ? q.get('actor') : '',
      at: '',
    };
    const a = (q.get('at') || '').split(',').map(Number);
    touched = a.length >= 3 && Math.abs(a[0]) <= 180 && Math.abs(a[1]) <= 85 && a[2] >= 1 && a[2] <= 13;
    if (touched) {
      [lon, lat, zoom] = a;
      if (Number.isFinite(a[3])) pitch = clip(a[3], 0, 55);
    } else if (!q.has('r') && !document.body.classList.contains('embed')) {
      lon=39;lat=16;zoom=Math.log2(Math.min(innerHeight*.72,innerWidth*.90)*Math.PI/512);pitch=0;touched=true;
    } else {
      fit();
    }
    tab = S.actor ? 'actors' : 'overview';
    if (window.RSI_V2?.syncUrlLayers && S.l) window.RSI_V2.syncUrlLayers(S.dim, S.l);
  }

  function save() {
    if (window.RSI_V2?.state.manifest) {
      S.l = window.RSI_V2.serializeActiveLayers(S.dim);
    }
    S.at = [lon.toFixed(4), lat.toFixed(4), zoom.toFixed(2), Math.round(pitch)].join(',');
    const params = new URLSearchParams();
    params.set('r', S.r);
    params.set('dim', S.dim);
    params.set('bm', S.bm);
    if (S.l) params.set('l', S.l);
    if (S.id) params.set('id', S.id);
    if (S.actor) params.set('actor', S.actor);
    params.set('at', S.at);
    try {
      const url=new URL(location.href);
      for(const key of ['dim','r','at','bm','actor','l','id','lon','lat','zoom','pitch']) url.searchParams.delete(key);
      url.searchParams.set('dim',S.dim);
      if(S.dim!=='military')url.searchParams.delete('focus');
      url.hash=params.toString().replace(/%2C/g, ',');
      if(url.href!==location.href)history.replaceState(null,'',url);
    } catch {}
    if (el('format')) cite();
  }

  function fit() {
    const t = ts.find(x => x.id === S.r) || ts[0];
    const [l, b, r, top] = t.bbox;
    W = stage.clientWidth || 900;
    H = stage.clientHeight || 650;
    lon = (l + r) / 2;
    lat = inv((merc(top) + merc(b)) / 2 - 0.35);
    zoom = clip(Math.log2(Math.min((W - 64) / (r - l), Math.max(H - (phone.matches ? 260 : 210), 120) / (merc(top) - merc(b))) * 360 / 512), 2.1, 11.5);
    if(t===ts[0])zoom=Math.min(3.3,zoom);
    touched = false;
  }

  function move(ease = false) {
    lon = clip(lon, -180, 180);
    lat = clip(lat, -80, 80);
    zoom = clip(zoom, 0.4, 18.5);
    if (map) {
      if (ease) map.easeTo({ center: [lon, lat], zoom, pitch, duration: 420 });
      else map.jumpTo({ center: [lon, lat], zoom, pitch });
    }
    paint();
    save();
  }

  function shape(a) {
    const line = c => c.map((p, i) => {
      const [x, y] = xy(p);
      return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }).join('');
    const c = a.coordinates;
    return a.type === 'LineString' ? line(c) : a.type === 'MultiLineString' ? c.map(line).join('') : (a.type === 'Polygon' ? [c] : c).map(z => z.map(r => line(r) + 'Z').join('')).join('');
  }

  // Sync time is independent of the observation dates in cards.
  function paintSync() {
    const pill=el('freshness'),ms=window.RSILive?.newest();
    if(pill)pill.textContent='Live sync · '+(ms?new Date(ms).toISOString().slice(0,16).replace('T',' ')+'Z':'unavailable');
  }
  window.addEventListener('rsi:telemetry',paintSync);
  function updateFreshnessBar() {
    paintSync();
    if (el('ztier')) el('ztier').textContent = zoomTierLabel(zoom);
    if (el('layerstat') && window.RSI_V2?.getLayerSummary) {
      el('layerstat').textContent = window.RSI_V2.getLayerSummary(S.dim);
    }
    if (el('pitch')) {
      const is3D = pitch >= 20;
      el('pitch').textContent = is3D ? '2D' : '3D';
      el('pitch').setAttribute('aria-pressed', String(is3D));
    }
  }

  function paint() {
    W = stage.clientWidth || 900;
    H = stage.clientHeight || 650;
    k = 512 * (2 ** zoom) / 360;
    const ok = el('map').classList.contains('ready') && mapReady;
    const p = S.bm === 'harbor_paper', topo = S.bm === 'topo_terrain';
    bg.style.background = p ? '#dae8ee' : topo ? '#0e2630' : '#071824';

    if (!ok && (!map || !bg.childNodes.length)) {
      const ground = land.map(o => `<path d="${shape(o.geometry)}" fill-rule="evenodd" fill="${p ? '#fbf9f6' : topo ? '#263a33' : '#162231'}" stroke="${p ? '#afa79e' : '#3d5268'}" stroke-width=".9"/>`).join('');
      let grid = '';
      for (let i = -180; i <= 180; i += 5) {
        const [x, y] = xy([i, i]);
        grid += 'M' + x.toFixed(1) + ' 0v' + H;
        if (Math.abs(i) <= 80) grid += 'M0 ' + y.toFixed(1) + 'h' + W;
      }
      bg.innerHTML = ground + `<path d="${grid}" stroke="${p ? '#60605c' : '#5f849e'}" stroke-opacity=".13" fill="none"/>`;
      // Offline / file:// SVG fallback overlay
      let out = window.RSI_V2?.renderSvgFallback ? window.RSI_V2.renderSvgFallback({ S, xy, W, H, zoom, ports, root, esc, highlightedHinterlandIso }) : '';
      for (const [x, y, n] of [[29, 24.6, 'EGYPT'], [29, 17, 'SUDAN'], [38.8, 15.5, 'ERITREA'], [39, 8, 'ETHIOPIA'], [47.5, 15.6, 'YEMEN'], [45, 23, 'SAUDI ARABIA'], [46.3, 5, 'SOMALIA'], [30.5, 6.5, 'SOUTH SUDAN'], [37.5, 0.5, 'KENYA'], [17, 27, 'LIBYA'], [18, 15, 'CHAD'], [38, 34.8, 'SYRIA'], [56, 21, 'OMAN'], [3, 28, 'ALGERIA'], [8, 17, 'NIGER'], [48.5, 11.9, 'Gulf of Aden'], [37.8, 21.2, 'Red Sea']]) {
        const [u, v] = xy([x, y]);
        if (zoom > 6.4 || u < 30 || u > W - 30 || v < 12 || v > H - 12) continue;
        out += `<text class="${n === n.toUpperCase() ? 'country' : 'sea'}" text-anchor="middle" transform="translate(${u.toFixed(1)} ${v.toFixed(1)}) rotate(${n === 'Red Sea' ? 56 : 0})">${n}</text>`;
      }
      marks.innerHTML = out;
    } else if(ok) {
      // MapLibre WebGL handles 100% of vector rendering cleanly with 3D pitch & collision-free labels
      marks.innerHTML = '';
      if (window.RSI_V2?.state.installedMap===map) {
        window.RSI_V2.syncWebGLLayers(map, S, highlightedHinterlandIso);
        window.RSI59?.sync(map);
        window.Orbital?.sync(map);
      }
    }

    updateFreshnessBar();
    if (window.RSI_V2?.updateLegend) window.RSI_V2.updateLegend($('.legend'), S, ok);
    if (el('coord')) el('coord').textContent = `${lat.toFixed(3)}° / ${lon.toFixed(3)}° · z${zoom.toFixed(1)}${pitch ? ' · ' + Math.round(pitch) + '°' : ''}`;
    if (el('credit')) el('credit').innerHTML = `${ok ? provider : 'Local atlas'} · Natural Earth · OCHA · PortWatch · UNHCR <a href="${root}methodology/#atlas">Sources</a>`;
  }

  let frame = 0;
  function batch() {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(); });
  }

  async function getJson(url, ms = 9000) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(url, { signal: ctl.signal, credentials: 'omit' });
      if (!r.ok) throw new Error(String(r.status));
      return await r.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function mergeHarborSprites(m) {
    try {
      const dpr = window.devicePixelRatio >= 1.5 ? '@2x' : '';
      const pr = dpr ? 2 : 1;
      const meta = await getJson(`${root}assets/brand/markers/sprite/harbor${dpr}.json`, 5000);
      const img = await new Promise((res, rej) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = `${root}assets/brand/markers/sprite/harbor${dpr}.png`;
      });
      const cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = img.height;
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0);
      for (const [name, box] of Object.entries(meta)) {
        if (m.hasImage(name)) continue;
        const data = ctx.getImageData(box.x, box.y, box.width, box.height);
        m.addImage(name, data, { pixelRatio: box.pixelRatio || pr });
      }
    } catch {}
  }

  async function basemap() {
    const seq = ++gen;
    const b = S.bm, dark = b === 'obsidian_dark', sat = b === 'esri_satellite', topo = b === 'topo_terrain';
    mapReady = false;
    el('map').classList.remove('ready');
    if (map) { map.remove(); map = null; }
    paint();
    if (location.protocol === 'file:' || !window.maplibregl) return;

    try {
      const themeName = dark || sat ? 'dark' : topo ? 'liberty' : 'positron';
      const style = await getJson(`${web}styles/${themeName}.json`, 5000).catch(() => getJson(`https://tiles.openfreemap.org/styles/${themeName}`, 7000));
      if (seq !== gen) return;
      provider = (sat ? 'Esri · Maxar · ' : '') + 'OpenFreeMap · OpenMapTiles · © OpenStreetMap' + (topo ? ' · Terrarium DEM' : '');

      const isMobLod = Boolean(window.matchMedia?.('(max-width: 960px), (pointer: coarse)')?.matches || window.innerWidth <= 960);

      // Remove upstream disputed/boundary/unrecognized-country, duplicate poi_* & building-3d so our unified One-Somalia & global local-zoom layers govern
      style.layers = style.layers.filter(a =>
        a['source-layer'] !== 'boundary' &&
        a['source-layer'] !== 'poi' &&
        a.id !== 'building-3d' &&
        !/boundary|state|disputed|country/i.test(a.id)
      );

      // Enforce global text-allow-overlap: false + high-contrast Harbor Ink typography across base vector symbol layers
      for (const a of style.layers) {
        if (a.type === 'symbol') {
          if (a.layout?.['text-field'] && a['source-layer'] === 'place') {
            a.paint = { ...a.paint, 'text-color': dark || sat ? '#E2ECF5' : '#1E293B', 'text-halo-color': dark || sat ? '#091524' : '#FBF9F6', 'text-halo-width': 1.8 };
          } else if (a['source-layer'] === 'transportation_name') {
            a.paint = { ...a.paint, 'text-color': dark || sat ? '#CBD5E1' : '#334155', 'text-halo-color': dark || sat ? '#0B0F14' : '#FBF9F6', 'text-halo-width': 1.5 };
          } else if (a['source-layer'] === 'water_name') {
            a.paint = { ...a.paint, 'text-color': dark || sat ? '#7DD3FC' : '#1D5C82', 'text-halo-color': dark || sat ? '#091524' : '#FBF9F6', 'text-halo-width': 1.5 };
          }
          a.layout = a.layout || {};
          a.layout['text-allow-overlap'] = false;
          a.layout['icon-allow-overlap'] = false;
          a.layout['text-padding'] = Math.max(a.layout['text-padding'] || 0, 4);
          if (a.layout['icon-image'] === 'circle-11') delete a.layout['icon-image'];
          if (/country/i.test(a.id)) {
            a.minzoom = 1.0;
            a.maxzoom = 6.8;
          } else if (a['source-layer'] === 'place') {
            const isMicroPlace = /village|suburb|other|hamlet|neighbourhood/i.test(a.id);
            a.minzoom = Math.max(a.minzoom || 0, isMicroPlace ? 7.5 : 6.2);
          }
        }
      }

      if (sat) {
        style.sources.imagery = {
          type: 'raster',
          tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
          tileSize: 256,maxzoom:17,
        };
        style.layers.splice(Math.max(1,style.layers.findIndex(l=>l.type==='symbol')),0,{id:'imagery',type:'raster',source:'imagery'});
      } else {
        for (const a of style.layers) {
          if (a.type === 'background' || (a.type === 'fill' && a['source-layer'] === 'water')) {
            const isBg = a.type === 'background';
            a.paint = a.paint || {};
            a.paint[isBg ? 'background-color' : 'fill-color'] = dark ? (isBg ? '#0B0F14' : '#0E2436') : (isBg ? '#FBF9F6' : '#CCE4ED');
          }
        }
      }
      RSILive.relief(style,dark||sat);

      // Global Planet GPU-Native Local/Tactical Vector Layers (Admin-1/2/3, Landuse/Parks, Railways, Runways, 3D Buildings, Street Names & OSINT/Business POIs)
      const buildGlobalLocalDefs = () => {
        const isDarkTheme = dark || sat;
        const nameExpr = ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
        const nonEmptyName = ['!=', ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name'], ''], ''];
        const strategicClasses = [
          'hospital', 'clinic', 'emergency', 'fire_station',
          'embassy', 'town_hall', 'courthouse', 'police', 'government', 'prison', 'military',
          'university', 'college', 'library', 'museum', 'monument', 'castle', 'place_of_worship',
          'airport', 'aerodrome', 'ferry_terminal', 'harbor', 'port', 'rail', 'railway', 'bus', 'station', 'subway', 'tram_stop', 'marina'
        ];
        const strategicSubclasses = [
          'hospital', 'clinic', 'embassy', 'consulate', 'diplomatic', 'government', 'ministry', 'parliament',
          'townhall', 'courthouse', 'police', 'fire_station', 'university', 'college',
          'station', 'subway', 'bus_station', 'ferry_terminal', 'aerodrome', 'port', 'harbor', 'marina', 'military'
        ];
        const isStrategicPoi = ['any',
          ['match', ['coalesce', ['get', 'class'], ''], strategicClasses, true, false],
          ['match', ['coalesce', ['get', 'subclass'], ''], strategicSubclasses, true, false],
          ['all', ['<=', ['coalesce', ['get', 'rank'], 99], 6], ['match', ['coalesce', ['get', 'class'], ''], ['lodging', 'hotel', 'bank', 'stadium', 'park', 'attraction'], true, false]]
        ];
        const poiIconExpr = [
          'match', ['coalesce', ['get', 'class'], ''],
          ['hospital', 'clinic', 'emergency', 'fire_station', 'doctors'], 'rsi-poi-health',
          ['airport', 'aerodrome', 'ferry_terminal', 'harbor', 'port', 'rail', 'railway', 'bus', 'station', 'subway', 'tram_stop', 'marina'], 'rsi-poi-transit',
          ['embassy', 'town_hall', 'courthouse', 'police', 'government', 'prison', 'military', 'university', 'college', 'school', 'library', 'museum', 'monument', 'castle', 'place_of_worship'], 'rsi-poi-civic',
          ['bank', 'atm', 'office', 'commercial', 'post'], 'rsi-poi-finance',
          ['restaurant', 'cafe', 'fast_food', 'bar', 'pub', 'bakery', 'food', 'ice_cream', 'biergarten'], 'rsi-poi-food',
          ['shop', 'supermarket', 'grocery', 'mall', 'department_store', 'convenience', 'marketplace', 'clothing', 'electronics', 'fuel', 'pharmacy', 'hardware', 'retail', 'car'], 'rsi-poi-shop',
          ['hotel', 'lodging', 'hostel', 'motel', 'guest_house', 'park', 'garden', 'stadium', 'attraction', 'theatre', 'cinema', 'zoo'], 'rsi-poi-lodging',
          [
            'match', ['coalesce', ['get', 'subclass'], ''],
            ['hospital', 'clinic', 'pharmacy', 'doctors', 'fire_station'], 'rsi-poi-health',
            ['station', 'subway', 'bus_station', 'ferry_terminal', 'aerodrome', 'port', 'harbor', 'marina'], 'rsi-poi-transit',
            ['embassy', 'consulate', 'diplomatic', 'government', 'ministry', 'parliament', 'townhall', 'courthouse', 'police', 'university', 'college', 'military'], 'rsi-poi-civic',
            ['bank', 'atm', 'post_office', 'office'], 'rsi-poi-finance',
            ['restaurant', 'cafe', 'fast_food', 'bar', 'pub', 'bakery'], 'rsi-poi-food',
            ['supermarket', 'mall', 'department_store', 'convenience', 'marketplace', 'fuel'], 'rsi-poi-shop',
            ['hotel', 'hostel', 'motel', 'guest_house', 'park', 'stadium'], 'rsi-poi-lodging',
            'rsi-poi-general'
          ]
        ];
        const surface = [];
        if (!sat) {
          surface.push(
            {
              id: 'rsi-omt-landuse-industrial', type: 'fill', source: 'openmaptiles', 'source-layer': 'landuse', minzoom: 10,
              filter: ['match', ['coalesce', ['get', 'class'], ''], ['industrial', 'commercial', 'railway', 'quarry'], true, false],
              paint: { 'fill-color': dark ? '#1E293B' : '#CBD5E1', 'fill-opacity': dark ? 0.24 : 0.18 },
            },
            {
              id: 'rsi-omt-park-global', type: 'fill', source: 'openmaptiles', 'source-layer': 'park', minzoom: 9,
              paint: { 'fill-color': dark ? '#113832' : '#B7D7C2', 'fill-opacity': dark ? 0.28 : 0.30 },
            }
          );
        }
        surface.push(
          {
            id: 'rsi-omt-rail-global', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 9.5,
            filter: ['all', ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false], ['match', ['coalesce', ['get', 'class'], ''], ['rail', 'transit'], true, false]],
            paint: {
              'line-color': isDarkTheme ? '#7C93AA' : '#64748B',
              'line-width': ['interpolate', ['linear'], ['zoom'], 9.5, 0.75, 14, 1.6],
              'line-opacity': isDarkTheme ? 0.62 : 0.58,
              'line-dasharray': [4, 2.5],
            },
          },
          {
            id: 'rsi-omt-aeroway-runway', type: 'line', source: 'openmaptiles', 'source-layer': 'aeroway', minzoom: 10.5,
            filter: ['all', ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false], ['==', ['get', 'class'], 'runway']],
            paint: {
              'line-color': isDarkTheme ? '#94A3B8' : '#475569',
              'line-width': ['interpolate', ['linear'], ['zoom'], 10.5, 1.8, 14, 6.5, 16, 12],
              'line-opacity': 0.82,
            },
          },
          {
            id: 'rsi-omt-aeroway-taxiway', type: 'line', source: 'openmaptiles', 'source-layer': 'aeroway', minzoom: 12,
            filter: ['all', ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false], ['==', ['get', 'class'], 'taxiway']],
            paint: {
              'line-color': isDarkTheme ? '#64748B' : '#94A3B8',
              'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.9, 15, 3.0],
              'line-opacity': 0.72,
            },
          },
          {
            id: 'rsi-omt-building-footprint', type: 'fill', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13,
            paint: {
              'fill-color': sat ? 'rgba(27,37,51,0.14)' : (dark ? '#162030' : '#DDD6C9'),
              'fill-outline-color': isDarkTheme ? '#2B3D54' : '#C2B9A8',
              'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0.25, 14, sat ? 0.25 : 0.72],
            },
          },
          {
            id: 'rsi-omt-building-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14.5,
            filter: ['!', ['has', 'hide_3d']],
            paint: {
              'fill-extrusion-color': isDarkTheme ? '#1b2533' : '#d6cfc2',
              'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.0, ['coalesce', ['get', 'render_height'], 10]],
              'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': sat ? 0.32 : 0.55,
            },
          },
          {
            id: 'rsi-omt-admin1-boundary', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary', minzoom: isMobLod ? 5.2 : 4.5,
            filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1], ['!=', ['get', 'disputed'], 1], ['!', ['has', 'claimed_by']]],
            paint: {
              'line-color': isDarkTheme ? '#7A96B2' : '#64748B',
              'line-width': ['interpolate', ['linear'], ['zoom'], 4.5, 0.55, 8, 1.15, 12, 1.5],
              'line-opacity': ['interpolate', ['linear'], ['zoom'], 4.5, 0.22, 6.5, 0.48, 9, 0.62],
            },
          },
          {
            id: 'rsi-omt-admin2-boundary', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary', minzoom: isMobLod ? 5.8 : 5.2,
            filter: ['all', ['==', ['typeof', ['get', 'admin_level']], 'number'], ['>=', ['get', 'admin_level'], 5], ['<=', ['get', 'admin_level'], 6], ['!=', ['get', 'maritime'], 1], ['!=', ['get', 'disputed'], 1], ['!', ['has', 'claimed_by']]],
            paint: {
              'line-color': isDarkTheme ? '#93B4D1' : '#475569',
              'line-width': ['interpolate', ['linear'], ['zoom'], 5.2, 0.55, 7.5, 1.05, 10, 1.45],
              'line-opacity': ['interpolate', ['linear'], ['zoom'], 5.2, 0.26, 6.4, 0.58, 7.8, 0.78],
              'line-dasharray': [4, 2],
            },
          },
          {
            id: 'rsi-omt-admin3-boundary', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary', minzoom: isMobLod ? 6.8 : 6.2,
            filter: ['all', ['==', ['typeof', ['get', 'admin_level']], 'number'], ['>=', ['get', 'admin_level'], 7], ['<=', ['get', 'admin_level'], 9], ['!=', ['get', 'maritime'], 1], ['!=', ['get', 'disputed'], 1], ['!', ['has', 'claimed_by']]],
            paint: {
              'line-color': isDarkTheme ? '#7DD3FC' : '#334155',
              'line-width': ['interpolate', ['linear'], ['zoom'], 6.2, 0.45, 8.2, 0.85, 11, 1.25],
              'line-opacity': ['interpolate', ['linear'], ['zoom'], 6.2, 0.22, 7.6, 0.55, 9.0, 0.72],
              'line-dasharray': [2, 2],
            },
          }
        );
        const symbols = [
          {
            id: 'rsi-omt-street-names', type: 'symbol', source: 'openmaptiles', 'source-layer': 'transportation_name', minzoom: 13.5,
            filter: ['all', ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false], nonEmptyName],
            layout: {
              'symbol-placement': 'line', 'symbol-spacing': 320,
              'text-field': nameExpr, 'text-font': ['Noto Sans Regular'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 13.5, 10, 16, 12],
              'text-rotation-alignment': 'map', 'text-max-angle': 30,
              'text-allow-overlap': false, 'text-padding': 4,
            },
            paint: {
              'text-color': isDarkTheme ? '#CBD5E1' : '#334155',
              'text-halo-color': isDarkTheme ? '#0B0F14' : '#FBF9F6',
              'text-halo-width': 1.5,
            },
          },
          {
            id: 'rsi-omt-housenumber', type: 'symbol', source: 'openmaptiles', 'source-layer': 'housenumber', minzoom: 16.5,
            layout: {
              'text-field': ['to-string', ['get', 'housenumber']], 'text-font': ['Noto Sans Regular'],
              'text-size': 9, 'text-allow-overlap': false, 'text-padding': 3,
            },
            paint: {
              'text-color': isDarkTheme ? '#64748B' : '#94A3B8',
              'text-halo-color': isDarkTheme ? '#0B0F14' : '#FBF9F6',
              'text-halo-width': 1.0,
            },
          },
          {
            id: 'rsi-omt-aerodrome-label', type: 'symbol', source: 'openmaptiles', 'source-layer': 'aerodrome_label', minzoom: 10,
            filter: nonEmptyName,
            layout: {
              'icon-image': 'rsi-poi-transit', 'icon-size': 0.9, 'icon-allow-overlap': false,
              'text-field': ['case', ['has', 'iata'], ['concat', nameExpr, ' (', ['get', 'iata'], ')'], nameExpr],
              'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 10, 14, 12],
              'text-anchor': 'left', 'text-offset': [0.85, 0], 'text-max-width': 11,
              'text-allow-overlap': false, 'text-padding': 4,
            },
            paint: {
              'text-color': isDarkTheme ? '#7DD3FC' : '#0369A1',
              'text-halo-color': isDarkTheme ? '#0B0F14' : '#FBF9F6',
              'text-halo-width': 1.7,
            },
          },
          {
            id: 'rsi-omt-poi-strategic', type: 'symbol', source: 'openmaptiles', 'source-layer': 'poi', minzoom: 12.5,
            filter: ['all', ['==', ['geometry-type'], 'Point'], nonEmptyName, isStrategicPoi],
            layout: {
              'icon-image': poiIconExpr, 'icon-size': ['interpolate', ['linear'], ['zoom'], 12.5, 0.85, 15.5, 1.0],
              'icon-allow-overlap': false,
              'text-field': nameExpr, 'text-font': ['Noto Sans Regular'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 12.5, 10, 15.5, 11.5],
              'text-anchor': 'left', 'text-offset': [0.8, 0], 'text-max-width': 10,
              'symbol-sort-key': ['coalesce', ['get', 'rank'], 25],
              'text-allow-overlap': false, 'text-padding': 3,
            },
            paint: {
              'text-color': isDarkTheme ? '#E2F5F2' : '#0F172A',
              'text-halo-color': isDarkTheme ? '#0B0F14' : '#FBF9F6',
              'text-halo-width': 1.6,
            },
          },
          {
            id: 'rsi-omt-poi-businesses', type: 'symbol', source: 'openmaptiles', 'source-layer': 'poi', minzoom: 14.2,
            filter: ['all', ['==', ['geometry-type'], 'Point'], nonEmptyName, ['!', isStrategicPoi]],
            layout: {
              'icon-image': poiIconExpr, 'icon-size': ['interpolate', ['linear'], ['zoom'], 14.2, 0.72, 16.5, 0.88],
              'icon-allow-overlap': false,
              'text-field': nameExpr, 'text-font': ['Noto Sans Regular'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 14.2, 9.5, 16.5, 11],
              'text-anchor': 'left', 'text-offset': [0.75, 0], 'text-max-width': 9,
              'symbol-sort-key': ['coalesce', ['get', 'rank'], 50],
              'text-allow-overlap': false, 'text-padding': 3,
            },
            paint: {
              'text-color': isDarkTheme ? '#C8D3DF' : '#475569',
              'text-halo-color': isDarkTheme ? '#0B0F14' : '#FBF9F6',
              'text-halo-width': 1.5,
            },
          }
        ];
        return { surface, symbols };
      };
      const globalDefs = style.sources?.openmaptiles ? buildGlobalLocalDefs() : null;

      // Sovereign border layer (One-Somalia unified via D.land)
      style.sources.sovereign = { type: 'geojson', data: { type: 'FeatureCollection', features: land } };
      const firstSym = Math.max(1, style.layers.findIndex(a => a.type === 'symbol'));
      style.layers.splice(firstSym, 0,
        ...(globalDefs ? globalDefs.surface : []),
        {
          id: 'sovereign-edge',
          type: 'line',
          source: 'sovereign',
          paint: { 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.9, 6, 1.5, 10, 2.2], 'line-color': dark ? '#586E84' : sat ? '#F6E9D4' : '#7C7267' },
        }
      );
      if (globalDefs) style.layers.push(...globalDefs.symbols);

      // Macro sovereign country labels (z2.0-6.5, strictly One-Somalia ISO: SOM)
      const countryPts = [
        ['EGY', 'EGYPT', 29.8, 26.5], ['SDN', 'SUDAN', 29.8, 16.2], ['ERI', 'ERITREA', 38.6, 15.6],
        ['ETH', 'ETHIOPIA', 39.5, 8.6], ['DJI', 'DJIBOUTI', 42.6, 11.8], ['SOM', 'SOMALIA', 46.2, 5.6],
        ['YEM', 'YEMEN', 47.6, 15.6], ['SAU', 'SAUDI ARABIA', 44.5, 23.8], ['SSD', 'SOUTH SUDAN', 30.2, 7.3],
        ['KEN', 'KENYA', 37.8, 0.4], ['UGA', 'UGANDA', 32.4, 1.3], ['TZA', 'TANZANIA', 34.9, -6.3],
        ['RWA', 'RWANDA', 29.9, -2.0], ['BDI', 'BURUNDI', 29.9, -3.4], ['COD', 'DR CONGO', 23.6, -2.8],
        ['CAF', 'CENTRAL AFRICAN REP.', 20.6, 6.6], ['TCD', 'CHAD', 18.6, 15.4], ['LBY', 'LIBYA', 17.5, 27.2],
        ['DZA', 'ALGERIA', 2.8, 28.1], ['TUN', 'TUNISIA', 9.5, 34.2], ['MAR', 'MOROCCO', -6.5, 31.8],
        ['MRT', 'MAURITANIA', -10.5, 20.3], ['MLI', 'MALI', -3.5, 17.3], ['NER', 'NIGER', 8.2, 17.4],
        ['BFA', 'BURKINA FASO', -1.7, 12.3], ['LBN', 'LEBANON', 35.8, 33.9], ['SYR', 'SYRIA', 38.5, 35.0],
        ['JOR', 'JORDAN', 36.8, 31.2], ['ISR', 'ISRAEL', 34.9, 31.4], ['PSE', 'PALESTINE', 35.25, 32.0],
        ['TUR','TURKEY',35,39],['IRN','IRAN',54,32],['IRQ','IRAQ',43.5,33],['PAK','PAKISTAN',69,30],
        ['KWT','KUWAIT',47.5,29.3],['QAT','QATAR',51.2,25.4],['BHR','BAHRAIN',50.55,26],
        ['OMN', 'OMAN', 56.2, 20.8], ['ARE', 'UAE', 54.3, 23.8],
      ];
      style.sources['rsi-macro-labels'] = {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: countryPts.map(([iso, name, x, y]) => ({
            type: 'Feature',
            properties: { iso, name },
            geometry: { type: 'Point', coordinates: [x, y] },
          })),
        },
      };
      style.layers.push({
        id: 'rsi-macro-country-labels',
        type: 'symbol',
        source: 'rsi-macro-labels',
        minzoom: 1.0,
        maxzoom: 6.8,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 2, 9.5, 5, 12],
          'text-letter-spacing': 0.14,
          'text-allow-overlap': false,
          'text-padding': 6,
        },
        paint: {
          'text-color': dark || sat ? '#CBD5E1' : '#334155',
          'text-halo-color': dark || sat ? '#0B0F14' : '#FBF9F6',
          'text-halo-width': 1.8,
        },
      });

      const m = new maplibregl.Map({
        container: 'map',
        style,
        center: [lon, lat],
        zoom,
        pitch,
        minZoom: 0.4,
        maxZoom: 18.5,
        maxPitch: 55,
        attributionControl: false,
        renderWorldCopies: false,
        dragRotate: true,
        touchPitch: true,
        pitchWithRotate: true,
      });
      map = m;

      m.on('styleimagemissing', e => {
        if (!e.id || m.hasImage(e.id)) return;
        if(e.id.startsWith('rsi-')){
          registerDeckIcons(m);
          if(m.hasImage(e.id))return;
        }
        if (window.RSI_V2?.provideMissingImage && window.RSI_V2.provideMissingImage(m, e.id)) return;
        const c = document.createElement('canvas');
        c.width = c.height = 12;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(6, 6, 3.5, 0, 2 * Math.PI);
        ctx.fill();
        m.addImage(e.id, ctx.getImageData(0, 0, 12, 12));
      });

      let pending=0;
      function settle(){
        if(pending||m!==map)return;
        pending=requestAnimationFrame(()=>{
          pending=0;
          if(m!==map||!mapReady)return;
          m.resize();batch();m.triggerRepaint();
        });
      }
      m.on('load',settle);
      const ensureGlobalLocalOnMap = () => {
        if (m !== map || !globalDefs || !m.getSource('openmaptiles') || m.getLayer('rsi-omt-poi-strategic')) return;
        registerDeckIcons(m);
        const beforeSym = m.getLayer('sovereign-edge') ? 'sovereign-edge' : m.getStyle()?.layers?.find(l => l.type === 'symbol')?.id;
        for (const def of globalDefs.surface) { if (!m.getLayer(def.id)) try { m.addLayer(def, beforeSym); } catch {} }
        for (const def of globalDefs.symbols) { if (!m.getLayer(def.id)) try { m.addLayer(def); } catch {} }
      };
      m.on('styledata', ensureGlobalLocalOnMap);
      m.on('style.load', () => {
        if (m !== map || m.getSource('ships')) return;
        m.setProjection({type:'globe'});
        m.setSky({'atmosphere-blend':['interpolate',['linear'],['zoom'],0,1,5,1,7,0]});
        registerDeckIcons(m);
        ensureGlobalLocalOnMap();
        RSILive.install(m);
        mapReady=true;
        el('map').classList.add('ready');
        settle();
        // Paint the canvas and the live symbols before hydrating reference layers.
        requestAnimationFrame(()=>requestAnimationFrame(async()=>{
          if(m!==map)return;
          mergeHarborSprites(m);
          await RSI_V2.installDeckLayers(m,S,{ports,land,root,highlightedHinterlandIso});
          if(m!==map)return;
          RSILive.underlays(m);
          window.Terminal?.install(m);
          render();
        }));
      });

      m.on('move', () => {
        if (map === m) {
          const c = m.getCenter();
          lon = c.lng;
          lat = c.lat;
          zoom = m.getZoom();
          pitch = m.getPitch();
          batch();
        }
      });
      const tip = el('hover');
      let isMoving = false, lastHover = 0;
      m.on('movestart', () => { isMoving = true; tip.hidden = true; });
      m.on('dragstart', () => { touched = true; isMoving = true; tip.hidden = true; });
      m.on('dragend', () => { isMoving = false; });
      m.on('moveend', () => { isMoving = false; if (m === map) save(); });
      m.on('wheel', () => { touched = true; });

      m.on('mousemove', e => {
        if (isMoving || !mapReady || !window.RSI_V2?.pickFeature) return;
        const now = performance.now();
        if (now - lastHover < 65) return;
        lastHover = now;
        const hit = window.RSI_V2.pickFeature(m, e.point);
        if (!hit) {
          tip.hidden = true;
          m.getCanvas().style.cursor = 'grab';
          return;
        }
        m.getCanvas().style.cursor = 'pointer';
        tip.innerHTML = hit.tooltipHtml;
        tip.hidden = false;
        tip.style.left = Math.max(6, Math.min(W - tip.offsetWidth - 10, e.point.x + 14)) + 'px';
        tip.style.top = Math.max(6, e.point.y - tip.offsetHeight - 10) + 'px';
      });
      m.on('mouseout', () => { tip.hidden = true; });

      m.on('click', e => {
        if (!mapReady || !window.RSI_V2?.handleMapClick) return;
        if(window.RSIDraw?.click(e.lngLat)) return;
        if(Corridors.hit(m,e.point,S.dim))return;
        clearInspection();
        if(window.Orbital?.inspect(m,e))return;
        if(window.RSI59?.inspect(m,e.point)) return;
        if(RSILive.inspect(m,e,esc)||window.RSIHistory?.inspect(m,e)) return;
        const handled = window.RSI_V2.handleMapClick(m, e, S, {
          setCard: (html, targetTab = 'overview') => {
            selectedCard = html;
            tab = targetTab;
            if (!sheet.hidden || !phone.matches) toggle(true);
            render();
            pane.scrollTop = 0;
          },
          setHinterland: (iso) => {
            highlightedHinterlandIso = highlightedHinterlandIso === iso ? '' : iso;
            batch();
          },
          render,
          msg,
        });
        if (handled) tip.hidden = true;
        else {
          window.RSI_POPUP?.closeAll?.();
          window.RSI_GROUNDLINE?.clearCorridorHighlight?.();
        }
      });
    } catch {
      if (seq === gen) msg('Local reference atlas active');
    }
  }

  function row(id, name, detail = '') {
    return `<button type="button" data-go="${esc(id)}"><span>${esc(name)}${detail ? `<small>${esc(detail)}</small>` : ''}</span><b>›</b></button>`;
  }

  function overview() {
    let html = selectedCard ? `<div class="spec-card">${selectedCard}<div class="actions" style="margin-top:8px"><button type="button" id="clearCardBtn">Dismiss inspection card</button></div></div>` : '';
    if (window.RSI_V2?.renderDimensionOverview) {
      html += window.RSI_V2.renderDimensionOverview({ S, D, ports, cs, root, esc, row, highlightedHinterlandIso, maxObsDate: computeMaxObsDate() });
    }
    return html+'<button data-view-all>View all in Table →</button>';
  }

  function layersTab() {
    if (window.RSI_V2?.renderLayerDock) {
      return window.RSI_V2.renderLayerDock(S, esc);
    }
    return '<p>Loading layer manifest…</p>';
  }

  function triageBadge(label, color, bg) {
    return `<span class="k-delta" style="color:${color};background:${bg};border:1px solid ${color}44">${esc(label)}</span>`;
  }

  function actorView() {
    if(window.Roster&&!S.actor&&actorFilterMode==='all'){
      return Roster.directory(S.dim)+(S.dim==='military'?'<button data-afilt="triage">Verification triage</button>':'');
    }
    const actors=D.actors.filter(x=>Scope.has(x.iso));
    ensureTriage();
    const a = findA(S.actor);
    if (!a) {
      const p0Count = triageMap ? actors.filter(x => (triageMap[x.slug]?.P0 || 0) > 0).length : 0;
      const archBCount = triageMap ? actors.filter(x => triageMap[x.slug]?.archiveBEmpty).length : 0;
      const visible = actors.filter(x => {
        const tr = triageMap?.[x.slug];
        if (actorFilterMode === 'p0') return (tr?.P0 || 0) > 0;
        if (actorFilterMode === 'archb') return Boolean(tr?.archiveBEmpty);
        return true;
      });
      const pills = `<div class="filter-pills" role="group" aria-label="Verification gap filter">` +
        `<button type="button" data-afilt="all" aria-pressed="${actorFilterMode === 'all'}">All (${actors.length})</button>` +
        `<button type="button" data-afilt="p0" aria-pressed="${actorFilterMode === 'p0'}">Has P0 Drift${triageMap ? ` (${p0Count})` : ''}</button>` +
        `<button type="button" data-afilt="archb" aria-pressed="${actorFilterMode === 'archb'}">Empty Archive B${triageMap ? ` (${archBCount})` : ''}</button>` +
        `</div>`;
      const rows = visible.map(x => {
        const tr = triageMap?.[x.slug];
        const tag = tr ? ` · P0:${tr.P0} P1:${tr.P1} P2:${tr.P2}${tr.archiveBEmpty ? ' · Arch-B empty' : ''}` : '';
        return row('a:' + x.slug, x.name, `${x.iso} · ${x.aka || x.slug}${tag}`);
      }).join('');
      return `<input type="search" id="actorFilterInput" placeholder="Filter ${actors.length} actors by name or ISO…" aria-label="Filter actors">${pills}<div class="list" id="actorDirList">${rows || '<p class="small">No actors match this verification filter.</p>'}</div>`;
    }

    ensureActorPayload(a.slug);
    const tr = triageMap?.[a.slug] || null;
    const payload = actorPayloadCache[a.slug] && actorPayloadCache[a.slug] !== 'loading' ? actorPayloadCache[a.slug] : null;
    const p0 = tr ? tr.P0 : 0, p1 = tr ? tr.P1 : 0, p2 = tr ? tr.P2 : 0;
    const archWin = payload?.dual_horizon_status?.archive_b_window_utc || '2026-12-17..2026-12-31';
    const archPop = payload ? (payload.dual_horizon_status?.archive_b_last_14_days_count || 0) > 0 : (tr ? !tr.archiveBEmpty : false);
    const badgeRow = tr
      ? `<div class="chart" id="actorTriageSummary" style="background:var(--s);border-color:var(--l)"><div class="eyebrow" style="margin-bottom:6px">Verification Triage · ${esc(archWin)}</div><div class="row" style="flex-wrap:wrap;gap:6px">` +
        triageBadge(`P0: ${p0}`, p0 > 0 ? '#EF4444' : '#94A3B8', p0 > 0 ? '#EF444424' : '#94A3B81c') +
        triageBadge(`P1: ${p1}`, p1 > 0 ? '#F59E0B' : '#94A3B8', p1 > 0 ? '#F59E0B24' : '#94A3B81c') +
        triageBadge(`P2: ${p2}`, '#94A3B8', '#94A3B81c') +
        triageBadge(`Archive B: ${archPop ? 'Populated' : 'Empty'}`, archPop ? '#2DD4BF' : '#F59E0B', archPop ? '#2DD4BF22' : '#F59E0B24') +
        `</div></div>`
      : `<div class="chart" id="actorTriageSummary"><p class="small mono">Loading verification triage ledger…</p></div>`;

    let sepHtml = '';
    if (payload?.attribution_separation) {
      const sep = payload.attribution_separation;
      const vf = (sep.verified_facts || []).slice(0, 2);
      const ct = (sep.claim_text || []).slice(0, 2);
      const uf = (sep.unverified_flags || []).slice(0, 2);
      sepHtml = `<div style="display:grid;gap:8px">` +
        `<div class="spec-card"><div class="eyebrow" style="color:#2DD4BF">Verified Facts (${(sep.verified_facts || []).length})</div>${vf.map(t => `<p class="small" style="margin-top:4px;color:var(--ink)">${esc(t)}</p>`).join('')}</div>` +
        `<div class="spec-card warn"><div class="eyebrow" style="color:#F59E0B">Claim Text / Uncorroborated Boundary (${(sep.claim_text || []).length})</div>${ct.map(t => `<p class="small" style="margin-top:4px">${esc(t)}</p>`).join('')}</div>` +
        (uf.length ? `<div class="spec-card ox"><div class="eyebrow" style="color:#EF4444">UNVERIFIED / NEEDS PRIMARY SOURCE (${(sep.unverified_flags || []).length})</div>${uf.map(t => `<p class="small" style="margin-top:4px">${esc(t)}</p>`).join('')}</div>` : '') +
        `</div>`;
    }

    let gapsHtml = '';
    if (tr && tr.items.length) {
      const tierCol = { P0: '#EF4444', P1: '#F59E0B', P2: '#94A3B8' };
      const gapItems = tr.items.map(it => {
        const c = tierCol[it.priority_tier] || '#94A3B8';
        return `<div style="padding:8px 0;border-top:1px solid var(--l)"><div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:4px">` +
          triageBadge(it.priority_tier, c, c + '24') +
          `<span class="mono" style="font-size:10.5px;color:#94A3B8">${esc(it.gap_category.replace(/_/g, ' '))}</span>` +
          `</div><div class="mono" style="font-size:10px;color:#EF4444;margin-bottom:3px">UNVERIFIED / NEEDS PRIMARY SOURCE</div>` +
          `<p class="small" style="color:var(--ink)">${esc(it.flag_text)}</p>` +
          `<p class="small mono" style="margin-top:3px;font-size:10.5px">Source: ${esc(it.recommended_lawful_primary_source)}</p></div>`;
      }).join('');
      gapsHtml = `<details class="layer-acc" id="openVerificationGaps"><summary>Open Verification Gaps (${tr.items.length})</summary>${gapItems}</details>`;
    }

    return `<button type="button" data-tab="actors">← All ${actors.length} actors</button><div class="eyebrow">${esc(a.iso)} / ${esc(a.slug)}</div><h2>${esc(a.name)}</h2><p>${esc(a.note)}</p>${badgeRow}<div class="chart"><div class="row"><span>Allies: <strong>${a.allies.length}</strong></span><span>Rivals: <strong>${a.rivals.length}</strong></span></div><p class="small">Verify dated operational command separately from political statements.</p></div>${sepHtml}${gapsHtml}<p><a href="${root}actors/${esc(a.slug)}/index.html">Open full zero-JS dossier ↗</a></p>`;
  }

  function corridorsView() {
    return (selectedCard||'<p>Choose a line or entry to inspect its source and extent. Schematic lines indicate geographic context only.</p>')+Corridors.list(S.dim,row);
  }

  const toolLabels = ['Sentinel-2 Suez imagery comparator', 'Nine-port benchmark matrix', 'Delayed ADS-B airlift & maritime key', 'Exact-identifier sanctions check', 'Cite or embed this view'];
  function toolsView() {
    const tools={military:[1,3,4,5],economic:[1,2,3,4,5],political:[4,5],sociological:[5]}[S.dim];
    if (!pick) return '<h3>'+esc(Scope.label())+'</h3><div class="list">' + tools.filter(i=>i!==1||Scope.has('EGY')).map(i=>row('w:'+i,toolLabels[i-1],cap(S.dim))).join('') + '</div>';
    let content = '';
    if (pick === '1') {
      content = `<div class="split"><img alt="Suez tile March 24" src="${web}media/24.jpg"><img alt="Suez tile March 19" src="${web}media/19.jpg"></div><input aria-label="Compare imagery" type="range" id="compare" value="50"><div class="row mono"><span>19 MAR 2021</span><span>24 MAR 2021</span></div><p>Copernicus Sentinel-2 L2A · Tile 36RVU optical before/after verification slider.</p><a href="${root}exhibits/suez/index.html">Open forensic exhibit &amp; SHA-256 hashes ↗</a>`;
    } else if (pick === '2') {
      const calls = { 'PORT-SUEZ': 13, 'PORT-JED': 52, 'PORT-PZU': 32, 'PORT-MSW': 7, 'PORT-JIB': 107, 'PORT-ADE': 36, 'PORT-BBO': 31, 'PORT-MGQ': 21 };
      content = `<p>Select any port to fly to site-precision level (z8.5+). Berbera and Mogadishu are recorded under unified Somalia (ISO: SOM).</p><div class="list">${ports.filter(o=>Scope.has(o.country_iso)).map(o => row('p:' + o.id, o.name, `${o.country_iso} · ${calls[o.id] ? calls[o.id] + ' calls (30d)' : 'No PortWatch series'}`)).join('')}</div><p><a href="${root}maritime/index.html">Open full Maritime Monitor ↗</a></p>`;
    } else if (pick === '3') {
      content = `<div class="chart"><p><strong>Solid Teal / Cobalt:</strong> Multi-source verified corridors &amp; PortWatch series.<br><strong>Purple Dashed Arcs:</strong> Delayed aggregate ADS-B heavy airlift corridors (cargo intent not inferred).<br><strong>Amber Hatched Envelopes:</strong> AIS dark-ship &amp; JMIC GNSS interference triggers (corroboration triggers only).</p></div>`;
    } else if (pick === '4') {
      content = `<label>Authority<select id="authority"><option>OpenSanctions</option><option>OFAC</option><option>EU</option><option>UN</option></select></label><label>Identifier Basis<select id="basis"><option value="imo_exact">IMO (7 digits)</option><option value="icao24_exact">ICAO24 (6 hex)</option><option value="registration_exact">Tail / Registration</option></select></label><label>Exact Identifier<input id="entity" maxlength="32" autocomplete="off" placeholder="e.g. 9123456"></label><button type="button" id="match">Verify Exact ID</button><p role="status" id="matchout">Exact identifier matching only — zero fuzzy name matching.</p>`;
    } else if (pick === '5') {
      content = `<label>Citation Format<select id="format"><option>Legal</option><option>APA</option><option>Chicago</option></select></label><textarea id="citation" aria-label="Citation" rows="5" readonly></textarea><button type="button" data-copy="citation">Copy Citation</button><textarea id="iframe" aria-label="Embed code" rows="4" readonly></textarea><button type="button" data-copy="iframe">Copy Embed HTML</button>`;
    }
    return `<button type="button" data-tab="tools">← All tools</button><h2>${esc(toolLabels[Number(pick) - 1])}</h2>${content}`;
  }

  function cite() {
    if (!el('format')) return;
    const url = 'https://redseaintelligence.org/', h = location.search + location.hash, ref = url + 'map/' + h;
    const maxD = computeMaxObsDate();
    const t = `Command Deck, ${S.r.replace(/_/g, ' ')}, ${S.dim} dimension (as of ${maxD} UTC)`;
    const fmt = el('format').value;
    el('citation').value = fmt === 'APA'
      ? `Red Sea Intelligence. (2026). ${t} [Interactive geospatial ledger]. Washington, D.C. ${ref}`
      : fmt === 'Chicago'
      ? `Red Sea Intelligence. "${t}." Washington, D.C., 2026. ${ref}.`
      : `Red Sea Intelligence, ${t}, Washington, D.C., ${ref}`;
    el('iframe').value = `<iframe title="Red Sea Intelligence · Command Deck" src="${url}embed/${h}" width="100%" height="560" loading="lazy" referrerpolicy="no-referrer"></iframe>`;
  }

  let previousDimension;
  function render() {
    if(window.RSI_V2&&previousDimension!==S.dim)RSI_V2.state.soloLayer='';
    previousDimension=S.dim;
    const prev = pane.scrollTop;
    const tLabel = (ts.find(x => x.id === S.r) || ts[0]).label.split(' & ')[0];
    const titles = { overview: `${tLabel} · ${cap(S.dim)}`, layers: 'Dynamic Layer Dock', actors: 'Actor Intelligence', corridors: 'Corridor Atlas', tools: 'Forensic Tools' };
    el('head').textContent = titles[tab] || titles.overview;
    const stamp=RSILive.newest();
    if(!el('updatedBadge'))el('head').insertAdjacentHTML('afterend','<small id="updatedBadge"></small>');
    const badge=el('updatedBadge');
    badge.textContent=stamp?'Last updated: '+new Date(stamp).toISOString().slice(0,16).replace('T',' ')+' UTC':'Awaiting snapshot';
    if(window.Terminal&&window.RSIHistory){
      const end=Date.parse(RSIHistory.bounds().until);
      const bins=Array(14).fill(0);
      for(const r of Terminal.rows()){
        const i=13-(end-Date.parse(r.utc.slice(0,10)))/86400000;
        if(i>=0&&i<14&&r.status===Terminal.verified)bins[i]++;
      }
      const max=Math.max(1,...bins);
      badge.insertAdjacentHTML('beforeend',' <svg width="64" height="16" role="img" aria-label="Verified tempo, 14 UTC days"><title>'+bins.join(' · ')+'</title><polyline fill="none" stroke="#2DD4BF" stroke-width="2" points="'+bins.map((n,i)=>[i*4.8,14-n*12/max].join(',')).join(' ')+'"/></svg>');
    }
    all('.tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
    all('.dims button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dim === S.dim)));
    el('theater').value = S.r;
    el('bm').value = S.bm;

    pane.innerHTML = ({ overview, layers: layersTab, actors: actorView, corridors: corridorsView, tools: toolsView })[tab]();
    window.Terminal?.changed();
    window.ArcLayers?.mount();
    window.RSI59?.mount(tab);
    pane.scrollTop = prev;

    if(pane.querySelector('[data-view-all]'))pane.querySelector('[data-view-all]').onclick=()=>Terminal.show(3);
    if (el('clearCardBtn')) el('clearCardBtn').onclick = () => { selectedCard = null; render(); };
    if (el('actorFilterInput')) {
      el('actorFilterInput').oninput = e => {
        const q = e.target.value.trim().toLowerCase();
        all('#actorDirList button').forEach(btn => { btn.hidden = q && !btn.textContent.toLowerCase().includes(q); });
      };
    }
    all('[data-afilt]').forEach(btn => {
      btn.onclick = () => {
        actorFilterMode = btn.dataset.afilt || 'all';
        render();
      };
    });
    if (el('compare')) el('compare').oninput = e => $('.split')?.style.setProperty('--pos', e.target.value + '%');
    if (el('format')) { el('format').onchange = cite; cite(); }
    if (el('match')) {
      el('match').onclick = () => {
        const id = el('entity').value.trim().toUpperCase(), basis = el('basis').value;
        const ok = (basis === 'imo_exact' ? /^[0-9]{7}$/ : basis === 'icao24_exact' ? /^[0-9A-F]{6}$/ : /^[A-Z0-9-]{2,24}$/).test(id);
        el('matchout').textContent = !ok ? 'Invalid identifier format for selected registry.' : `Checked ${id} (${basis}) · No public designation match in local snapshot.`;
      };
    }
    if (window.RSI_V2?.bindInspectorEvents) {
      window.RSI_V2.bindInspectorEvents({
        S, tab, pane, render, paint: batch, msg,
        setDim: d => setDim(d),
        flyTo: (x, y, z) => { lon = x; lat = y; zoom = z; touched = true; move(true); },
        setHinterland: iso => { highlightedHinterlandIso = highlightedHinterlandIso === iso ? '' : iso; render(); batch(); },
      });
    }
    save();
    paint();
  }

  function toggle(on) {
    sheet.hidden = !on;
    el('open').hidden = on;
    resize();
  }

  function clearInspection(){
    window.Orbital?.dismiss();
    window.Corridors?.clear();
    el('hover').hidden=true;
    if(!el('drawer')?.hidden&&['Entity dossier','Share map','Country roster'].includes(el('panelName')?.textContent))window.Terminal?.panel('');
    const change=!!selectedCard||!!sel||!!S.id;
    selectedCard=null;sel='';S.id='';
    if(change)render();
  }
  function setDim(v) {
    if (!dims.includes(v)) return;
    window.RSI_POPUP?.closeAll?.();
    window.RSI_GROUNDLINE?.clearCorridorHighlight?.();
    clearInspection();window.Terminal?.show(0);S.actor='';pick='';highlightedHinterlandIso='';
    actorFilterMode='all';
    if(v!==S.dim)window.RSI_V2?.state.activeBlocs.clear();
    selectedCard = null;
    S.dim = v;
    sel = '';
    render();
  }

  function frameGeo(g) {
    const xs = [], ys = [];
    function visit(o) { if (typeof o[0] === 'number') { xs.push(o[0]); ys.push(merc(o[1])); } else o.forEach(visit); }
    visit(g.coordinates);
    const l = Math.min(...xs), r = Math.max(...xs), b = Math.min(...ys), top = Math.max(...ys);
    lon = (l + r) / 2;
    lat = inv((b + top) / 2);
    zoom = clip(Math.log2(Math.min((W - 80) / Math.max(0.6, r - l), Math.max(100, H - 240) / Math.max(0.6, top - b)) * 360 / 512), 2.5, 9.5);
    touched = true;
  }

  function jump(code) {
    box.close();
    const [t, v] = code.split(':');
    clearInspection();
    if(t==='region'){el('theater').value=v;el('theater').onchange();return}
    if(t==='route'){Corridors.select(v,true);return}
    if (t === 'a' && findA(v)) { S.actor = v; tab = 'actors'; toggle(true); }
    else if (t === 'p') {
      const p = ports.find(o => o.id === v);
      if (!p) return;
      selectedPort = v;
      lon = p.lon; lat = p.lat; zoom = 8.7; touched = true;
      selectedCard = `<div class="eyebrow">9-Port Benchmark · ${esc(p.country_iso)}</div><h3>${esc(p.name)}</h3><p class="mono">WGS84 ${p.lat.toFixed(4)}°N, ${p.lon.toFixed(4)}°E · ID: ${esc(p.id)}</p><p>Zoomed to Site-Precision tier (z8.5+). Review berth calls &amp; advisories in the <a href="${root}maritime/index.html#ports">Maritime Monitor ↗</a>.</p>`;
      if(S.dim==='economic') selectedCard+=window.RSI59?.badge(p.name)||'';
      tab = 'overview';
      toggle(true);
    } else if (t === 'c' && findC(v)) {
      S.dim=findC(v).properties.dimension;
      Corridors.select('profile-'+v,true);return;
    } else if (t === 'w' && /^[1-5]$/.test(v)) {
      pick = v; tab = 'tools'; toggle(true);
    } else if (t === 'e') {
      S.id = v;
      const ev = window.RSI_V2?.findEvent?.(v);
      if (ev) {
        lon = ev.lon; lat = ev.lat; zoom = 7.4; touched = true;
        selectedCard = `<div class="eyebrow">${esc(ev.record_id)} · ${esc(ev.event_date_utc)} UTC</div><h3>${esc(ev.summary)}</h3><p><strong>Status:</strong> <code>${esc(ev.corroboration_status)}</code> · <strong>Precision:</strong> ±${esc(ev.uncertainty_radius_km)} km</p><p><strong>Claim:</strong> ${esc(ev.claim_text || '—')}</p><p><strong>Verified Facts:</strong> ${esc(ev.verified_facts || '—')}</p>`;
        tab = 'overview';
        toggle(true);
      }
    } else if (t === 'fly') {
      const [fx, fy, fz] = v.split(',').map(Number);
      if (Number.isFinite(fx)) { lon = fx; lat = fy; zoom = fz || 6.5; touched = true; }
    }
    move(true);
    render();
  }

  function openSearch() {
    const evs = window.RSI_V2?.getAllEvents?.() || [];
    const items = [
      ...ts.map(t=>['region:'+t.id,t.label,'Theater preset']),
      ...ports.map(o => ['p:' + o.id, o.name, `${o.country_iso} · Monitored Littoral Port`]),
      ...actors.map(o => ['a:' + o.slug, o.name, `${o.iso} · Actor · ${o.aka || o.slug}`]),
      ...cs.map(g => ['c:' + g.properties.slug, g.properties.name, `Corridor · ${g.properties.dimension} · ${g.properties.countries_iso.join(' ')}`]),
      ...evs.map(o => ['e:' + o.record_id, o.summary, `${o.event_date_utc} · ${o.country_iso} · ${o.corroboration_status}`]),
    ];
    el('dt').textContent = 'Search Command Deck';
    modal.innerHTML = '<input aria-label="Search" type="search" id="q" placeholder="Search ports, actors, 25 corridors, or event IDs…"><p role="status" id="hits" class="mono"></p><div id="results" class="list"></div>';
    box.showModal();
    const q = el('q');
    q.oninput = () => {
      const term = q.value.trim().toLowerCase();
      const r = items.filter(x => !term || x.join(' ').toLowerCase().includes(term)).slice(0, 40);
      el('hits').textContent = `${r.length} matching records`;
      el('results').innerHTML = r.map(x => row(...x)).join('');
    };
    q.onkeydown = e => { if (e.key === 'Enter') $('#results button')?.click(); };
    q.oninput();
    q.focus();
  }

  function showLatestEventsModal() {
    const evs = (window.RSI_V2?.getAllEvents?.() || []).slice().sort((a, b) => b.event_date_utc.localeCompare(a.event_date_utc));
    el('dt').textContent = 'Verified & Quarantined Event Feed';
    modal.innerHTML = `<p class="small">Solid markers = <code>verified_multi_source</code> (&ge;2 independent origins). Ghost 45% dashed amber = uncorroborated claims.</p><div class="list">${evs.map(e => row('e:' + e.record_id, e.summary, `${e.event_date_utc} · ${e.country_iso} · ${e.corroboration_status}`)).join('')}</div>`;
    for(const item of RSILive.wire()) {
      const label=esc(item.title||item.summary);
      modal.insertAdjacentHTML('beforeend',item.url?.startsWith('https://')?
        `<p><a rel="noopener noreferrer" target="_blank" href="${esc(item.url)}">${label}</a></p>`:`<p>${label}</p>`);
    }
    box.showModal();
  }

  // Controls & bindings
  el('bm').onchange = () => { S.bm = el('bm').value; save(); basemap(); };
  el('theater').onchange = () => {
    window.RSI_POPUP?.closeAll?.();
    window.RSI_GROUNDLINE?.clearCorridorHighlight?.();
    selectedCard = null;
    S.r = el('theater').value;
    clearInspection();pitch=0;
    window.Terminal?.show(0);
    window.RSI_V2?.state.activeBlocs.clear();
    highlightedHinterlandIso='';
    S.actor = S.id = pick = sel = '';
    tab = 'overview';
    fit();
    move(true);
    render();
  };
  if (el('pitch')) {
    el('pitch').onclick = () => {
      pitch = pitch >= 20 ? 0 : 55;
      touched = true;
      move(true);
    };
  }
  el('layers').onclick = () => { tab = 'layers'; toggle(true); render(); };
  if (el('find')) el('find').onclick = openSearch;
  if (el('latest')) el('latest').onclick = showLatestEventsModal;
  el('dismiss').onclick = () => box.close();
  el('close').onclick = () => { clearInspection();toggle(false); el('open').focus(); };
  el('open').onclick = () => { toggle(true); pane.focus(); };
  el('share').onclick = () => { pick = '5'; tab = 'tools'; toggle(true); render(); };
  el('plus').onclick = () => { zoom += 0.75; touched = true; move(true); };
  el('minus').onclick = () => { zoom -= 0.75; touched = true; move(true); };
  el('reset').onclick = () => { clearInspection();pitch = 0; fit(); move(true); };

  document.addEventListener('click', async e => {
    const n = e.target.closest('[data-go],[data-tab],[data-dim],[data-copy]');
    if (!n) return;
    const d = n.dataset;
    if(d.go){window.Terminal?.show(0);jump(d.go);}
    else if (d.tab) {
      if (d.tab === 'tools') pick = '';
      if (d.tab === 'actors') S.actor = '';
      if(d.tab!==tab)clearInspection();
      tab = d.tab;
      toggle(true);
      render();
    } else if (d.dim) {
      setDim(d.dim);
      if (tab === 'overview') pane.scrollTop = 0;
    } else if (d.copy) {
      const f = el(d.copy);
      if (!f) return;
      f.select();
      try { await navigator.clipboard.writeText(f.value); msg('Copied to clipboard'); }
      catch { msg('Selected — press Ctrl+C to copy'); }
    }
  });

  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){e.preventDefault();e.stopPropagation();if(!box.open)openSearch();return}
    if (e.key === 'Escape') {
      window.RSI_POPUP?.closeAll?.();
      window.RSI_GROUNDLINE?.clearCorridorHighlight?.();
      return;
    }
    if (box.open || e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input,select,textarea')) return;
    if (/^[1-4]$/.test(e.key)) setDim(dims[Number(e.key) - 1]);
    else if (!e.shiftKey && e.key.toLowerCase() === 't') { el('theater').selectedIndex = (el('theater').selectedIndex + 1) % el('theater').length; el('theater').onchange(); }
    else if (e.key.toLowerCase() === 'b') { el('bm').selectedIndex = (el('bm').selectedIndex + 1) % el('bm').length; el('bm').onchange(); }
    else if (e.key.toLowerCase() === 'p' && el('pitch')) el('pitch').click();
  });

  // Fallback pointer pan/zoom when WebGL canvas isn't covering
  let drag = null;
  bg.onpointerdown = e => { drag = [lon, merc(lat), e.clientX, e.clientY]; bg.setPointerCapture(e.pointerId); };
  bg.onpointermove = e => { if (drag) { lon = drag[0] - (e.clientX - drag[2]) / k; lat = inv(drag[1] + (e.clientY - drag[3]) / k); touched = true; move(); } };
  bg.onpointerup = bg.onpointercancel = () => { drag = null; };
  bg.onwheel = e => { e.preventDefault(); zoom -= Math.sign(e.deltaY) * 0.35; touched = true; move(); };
  stage.oncontextmenu = e => {
    if (e.target.closest('button,select,input,a') || e.buttons===2 || map?.isMoving()) return;
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    const p = map && mapReady ? (() => { const ll = map.unproject([e.clientX - r.left, e.clientY - r.top]); return [ll.lng, ll.lat]; })() : geo(e.clientX - r.left, e.clientY - r.top);
    el('dt').textContent = 'WGS84 Coordinate Probe';
    modal.innerHTML = `<p class="mono">${p[1].toFixed(4)}°N, ${p[0].toFixed(4)}°E</p><p class="small">Cursor reference coordinate · Open Sentinel-2 comparator or exact ID lookup from Tools.</p>`;
    box.showModal();
  };

  function resize() {
    if (!touched) fit();
    if (map) map.resize();
    paint();
  }

  function syncSurface() {
    if (['obsidian_dark', 'harbor_paper'].includes(S.bm)) {
      S.bm = document.documentElement.dataset.theme === 'light' ? 'harbor_paper' : 'obsidian_dark';
    }
  }

  window.addEventListener('rsi:themechange', () => {
    const old = S.bm;
    syncSurface();
    render();
    if (old !== S.bm) basemap();
  });

  function init() {
    parse();
    if (!location.hash.includes('bm=')) syncSurface();
    sheet.hidden = !S.actor && !S.id;
    el('open').hidden = !sheet.hidden;
    render();
    basemap();
  }

  window.addEventListener('hashchange', init);
  new ResizeObserver(resize).observe(stage);

  // Load MapLibre GL JS vendor bundle on HTTP(S)
  if (location.protocol !== 'file:' && !window.maplibregl) {
    const lib = document.createElement('script');
    lib.src = `${web}vendor/maplibre.js`;
    lib.onload = () => basemap();
    document.head.append(lib);
  }
  if (el('signal')) el('signal').textContent = `WASHINGTON, D.C. · SNAPSHOTS`;

  window.RSI_DECK_HOOK = {
    routeCard(html){
      selectedCard=html;tab='corridors';toggle(true);render();pane.scrollTop=0;
    },
    clearInspection,clearEvent:()=>{if(S.id){S.id='';selectedCard=null}},setDim, toggle, esc, jump,
    getState: () => S,
    getMap: () => map,
    flyTo: (x, y, z, p = pitch) => { lon = x; lat = y; zoom = z; pitch = p; touched = true; move(true); },
    paint: batch,
    render,
    msg,
  };

  init();
})();
