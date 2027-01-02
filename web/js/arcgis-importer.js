'use strict';
window.ArcLayers=(()=>{
  const {getMap:map,getState,esc}=RSI_DECK_HOOK;
  const imports=new Map(), dock=document.createElement('div');
  let seq=0;
  dock.innerHTML=`<details><summary>+ IMPORT LAYERS</summary><div class="filter-pills">${['Pipelines','Power Grid','Ports','Railways','Refugee Sites','Maritime Lanes'].map(s=>'<button>'+s+'</button>').join('')}</div><form><input required type="search" aria-label="ArcGIS search" placeholder="Search public ArcGIS"><button>Search</button></form><small>External layers · unverified · up to 1,000 features per import</small><div id="results"></div></details><div id="added"></div><details id="weather"><summary>Weather / Sea-State</summary><label><input type="checkbox"> Marine weather</label><small style="display:block;margin:6px 0;line-height:1.5"></small></details>`;
  const q=s=>dock.querySelector(s), results=q('#results');
  async function request(url,params,signal){
    const u=new URL(url);
    if(u.protocol!=='https:'||!u.hostname.endsWith('.arcgis.com')||u.username||u.password||u.port)throw Error();
    u.search=new URLSearchParams(params);
    const r=await fetch(u,{credentials:'omit',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(9000)])});
    if(!r.ok)throw Error();
    const j=await r.json();if(j.error)throw Error();return j;
  }
  function paint(m,id,item){
    if(m.getSource(id))return;
    m.addSource(id,{type:'geojson',data:item.data});
    for(const [type,geom,style] of [['fill','Polygon',{}],['line','LineString',{'line-width':2}],['circle','Point',{'circle-radius':4}]]){
      m.addLayer({id:id+type,source:id,type,filter:['==',['geometry-type'],geom],paint:{...style,[type+'-color']:'#17abac',[type+'-opacity']:type==='fill'?item.opacity*.35:item.opacity}},m.getLayer(type==='fill'?'relief':'ships')?.id);
    }
  }
  function remove(m,id){
    for(const suffix of ['fill','line','circle',''])if(m?.getLayer(id+suffix))m.removeLayer(id+suffix);
    if(m?.getSource(id))m.removeSource(id);
  }
  function importRow(item){
    const id='external-'+(++seq);
    paint(map(),id,item);imports.set(id,item);
    const div=document.createElement('div');
    div.innerHTML=`<small>${esc(item.title)} · ${item.data.features.length}</small><div class="row"><input aria-label="External layer opacity" type="range" value="70"><button>Remove</button></div>`;
    div.querySelector('input').oninput=e=>{
      item.opacity=e.target.value/100;
      for(const type of ['fill','line','circle'])map().setPaintProperty(id+type,type+'-opacity',type==='fill'?item.opacity*.35:item.opacity);
    };
    div.querySelector('button').onclick=()=>{remove(map(),id);imports.delete(id);div.remove()};
    q('#added').append(div);
  }
  const presets={
    'Power Grid':['africa power lines','electric transmission lines','electricity network'],
    'Pipelines':['pipelines','oil gas pipelines'],
    'Ports':['world port index','ports'],
    'Railways':['africa railways','railways'],
    'Refugee Sites':['UNHCR refugee camps','refugee sites'],
    'Maritime Lanes':['shipping lanes','maritime lanes']
  };
  const topics={
    'Power Grid':/transmission|(?:electric\w*|power) (?:grid|lines?|network)/i,
    'Pipelines':/pipe[ -]?lines?/i,
    'Ports':/\b(?:sea)?ports?\b|harbou?rs?/i,
    'Railways':/rail(?:way|road| line| network| transport)|\brail\b/i,
    'Refugee Sites':/refugee|UNHCR|displacement (?:sites|camps)/i,
    'Maritime Lanes':/(?:shipping|maritime|ship|sea) (?:lanes?|routes?|traffic)/i
  };
  const unrelated=/\b(?:NASA|MERRA2?|GEOSIT|SYN1deg|FLASHFlux|SRB|climate|precipitation|solar irradiance|weather|outages?|Mexico|USA|United States|North America)\b/i;
  // Independently validate the returned coordinates, even for services ignoring geometry.
  function intersects(geometry,[w,s,e,n]){
    if(!geometry)return false;
    const {type,coordinates:c}=geometry;
    const inside=([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=w&&x<=e&&y>=s&&y<=n;
    function line(points){
      if(points.length<2)return false;
      return points.some(([x,y],i)=>{
        if(!i)return false;
        const [a,b]=points[i-1];
        let lo=0,hi=1;
        for(const [start,d,min,max] of [[a,x-a,w,e],[b,y-b,s,n]]){
          if(!d){if(start<min||start>max)return false;continue}
          const u=(min-start)/d,v=(max-start)/d;
          lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
        }
        return lo<=hi;
      });
    }
    if(type==='Point')return inside(c);
    if(type==='MultiPoint')return c.some(inside);
    if(type==='LineString')return line(c);
    if(type==='MultiLineString'||type==='Polygon')return c.some(line);
    return type==='MultiPolygon'&&c.some(poly=>poly.some(line));
  }
  async function preview(r,box,signal,topic){
    const base=r.url.replace(/\/$/,'');
    let urls=[base];
    if(/\/FeatureServer$/i.test(base)){
      const info=await request(base,{f:'json'},signal);
      urls=info.layers.filter(l=>l.type!=='Group Layer'&&Number.isInteger(l.id)&&!unrelated.test(l.name)
        &&(info.layers.length===1||!topic||topic.test(l.name.replace(/_/g,' '))))
        .slice(0,4).map(l=>base+'/'+l.id);
    }
    for(const url of urls){
      if(signal.aborted)return;
      try{
        const data=await request(url+'/query',{where:'1=1',outFields:'*',outSR:4326,f:'geojson',resultRecordCount:1000,
          geometry:box.join(','),geometryType:'esriGeometryEnvelope',inSR:4326,spatialRel:'esriSpatialRelIntersects'},signal);
        if(data.type!=='FeatureCollection')continue;
        const features=data.features.filter(f=>intersects(f.geometry,box)).slice(0,1000)
          .map(({geometry})=>({type:'Feature',geometry,properties:{}}));
        if(features.length)return {title:r.title,data:{type:'FeatureCollection',features},opacity:.7};
      }catch{/* Skip inaccessible sublayers. */}
    }
  }
  let pending,region;
  async function search(t){
    pending?.abort();
    pending=new AbortController();
    const {signal}=pending;
    region=getState().r;
    const box=RSI.theaters.find(x=>x.id===region)?.bbox;
    if(!box||!t.trim()){results.replaceChildren();return}
    results.textContent='Checking features in this theater…';
    const preset=Object.keys(presets).find(k=>k.toLowerCase()===t.trim().toLowerCase());
    const terms=presets[preset]||[t.trim()],topic=topics[preset];
    const lists=await Promise.allSettled(terms.map(term=>request('https://www.arcgis.com/sharing/rest/search',
      {f:'json',num:100,bbox:box.join(','),q:term+' type:"Feature Service" access:public'},signal)));
    if(signal.aborted)return;
    const seen=new Set(),queue=[];
    for(const list of lists)for(const r of list.value?.results||[]){
      const title=r.title.replace(/_/g,' ');
      if(!/^https:\/\/[\w.-]+\.arcgis\.com\/.*\/FeatureServer(?:\/\d+)?\/?$/i.test(r.url)||unrelated.test(title)
        ||(topic&&!topic.test(title))
        ||seen.has(title.toLowerCase()))continue;
      seen.add(title.toLowerCase());
      queue.push(r);
    }
    const regional=/africa|red sea|arab|egypt|sudan|ethiopia|eritrea|somali|djibouti|yemen|world|global|UNHCR|AFR_/i;
    queue.sort((a,b)=>Number(regional.test(b.title))-Number(regional.test(a.title)));
    queue.length=Math.min(queue.length,18);
    let count=0;
    async function check(){
      while(queue.length&&!signal.aborted&&count<6){
        const item=await preview(queue.shift(),box,signal,topic).catch(()=>null);
        if(!item||signal.aborted||region!==getState().r||count>=6)continue;
        if(!count++)results.replaceChildren();
        const div=document.createElement('div');div.className='row';
        div.innerHTML='<span>'+esc(item.title)+'</span><button class="solo-btn">IMPORT</button>';
        div.lastChild.onclick=()=>{
          if(region!==getState().r||!map()?.getLayer('ships'))return;
          importRow(item);pending.abort();results.replaceChildren();
        };
        results.append(div);
      }
    }
    await Promise.all(Array.from({length:4},check));
    if(!signal.aborted&&!count)results.textContent=lists.every(x=>x.status==='rejected')?
      'ArcGIS unavailable. Try again.':'No matching features verified in this theater.';
  }
  q('form').onsubmit=e=>{e.preventDefault();search(q('input').value)};
  q('.filter-pills').onclick=e=>{if(e.target.tagName==='BUTTON')search(q('input').value=e.target.textContent)};

  // Global Weather & Sea-State Network (64 strategic maritime chokepoints, ocean basins & global hubs)
  // Synced live to Open-Meteo Global Weather + Marine APIs (15-min refresh) with instant Harbor Ink baseline fallback.
  const GLOBAL_STATIONS = [
    // Red Sea, Gulf of Aden & Arabian Sea (Core Theater)
    { name: 'Suez', xy: [32.58, 29.53], sea: true, v: 0.9, w: 22, a: 335, t: 19, c: 1 },
    { name: 'Jeddah', xy: [38.97, 21.41], sea: true, v: 1.2, w: 24, a: 330, t: 25, c: 0 },
    { name: 'Port Sudan', xy: [37.39, 19.62], sea: true, v: 1.1, w: 21, a: 345, t: 24, c: 1 },
    { name: 'Massawa', xy: [39.68, 15.67], sea: true, v: 0.9, w: 19, a: 350, t: 27, c: 0 },
    { name: 'Assab', xy: [42.91, 12.96], sea: true, v: 1.3, w: 28, a: 145, t: 28, c: 1 },
    { name: 'Bab el-Mandeb', xy: [43.32, 12.57], sea: true, v: 1.7, w: 32, a: 135, t: 27, c: 2 },
    { name: 'Djibouti', xy: [43.27, 11.74], sea: true, v: 1.4, w: 26, a: 120, t: 27, c: 1 },
    { name: 'Aden', xy: [44.96, 12.61], sea: true, v: 1.6, w: 29, a: 95, t: 26, c: 1 },
    { name: 'Berbera', xy: [45.02, 10.59], sea: true, v: 1.5, w: 27, a: 80, t: 26, c: 0 },
    { name: 'Socotra Gap', xy: [53.80, 12.40], sea: true, v: 2.4, w: 38, a: 55, t: 25, c: 2 },
    { name: 'Mogadishu', xy: [45.46, 1.90], sea: true, v: 2.1, w: 34, a: 50, t: 28, c: 2 },
    { name: 'Strait of Hormuz', xy: [56.54, 26.54], sea: true, v: 1.3, w: 24, a: 305, t: 22, c: 0 },
    { name: 'Arabian Sea', xy: [64.00, 16.50], sea: true, v: 2.2, w: 31, a: 45, t: 26, c: 1 },
    // Mediterranean, Black Sea & North Atlantic / Europe
    { name: 'Gibraltar', xy: [-5.60, 35.95], sea: true, v: 2.1, w: 34, a: 265, t: 15, c: 2 },
    { name: 'Central Med', xy: [16.50, 35.80], sea: true, v: 1.8, w: 30, a: 300, t: 16, c: 3 },
    { name: 'Eastern Med', xy: [29.80, 33.80], sea: true, v: 1.5, w: 26, a: 315, t: 17, c: 2 },
    { name: 'Black Sea', xy: [34.20, 43.20], sea: true, v: 2.0, w: 36, a: 35, t: 8, c: 61 },
    { name: 'English Channel', xy: [-1.50, 50.10], sea: true, v: 2.9, w: 46, a: 245, t: 9, c: 63 },
    { name: 'North Sea', xy: [3.20, 56.20], sea: true, v: 3.4, w: 52, a: 255, t: 6, c: 65 },
    { name: 'Baltic Sea', xy: [19.50, 57.20], sea: true, v: 1.9, w: 34, a: 260, t: 3, c: 71 },
    { name: 'Norwegian Sea', xy: [4.00, 64.50], sea: true, v: 3.8, w: 56, a: 235, t: 4, c: 65 },
    { name: 'Bay of Biscay', xy: [-5.00, 45.50], sea: true, v: 3.2, w: 48, a: 260, t: 11, c: 61 },
    // African Coast, Cape of Good Hope & Indian Ocean
    { name: 'Dakar Offshore', xy: [-18.20, 14.60], sea: true, v: 1.9, w: 29, a: 25, t: 22, c: 0 },
    { name: 'Gulf of Guinea', xy: [2.80, 3.80], sea: true, v: 1.4, w: 18, a: 210, t: 28, c: 80 },
    { name: 'Cape of Good Hope', xy: [18.40, -34.80], sea: true, v: 3.6, w: 50, a: 155, t: 18, c: 2 },
    { name: 'Mozambique Ch.', xy: [41.50, -17.50], sea: true, v: 2.5, w: 38, a: 120, t: 28, c: 95 },
    { name: 'Mombasa Offshore', xy: [40.20, -4.10], sea: true, v: 1.7, w: 26, a: 45, t: 28, c: 2 },
    { name: 'Central Indian Oc.', xy: [74.00, 2.00], sea: true, v: 2.1, w: 28, a: 75, t: 29, c: 61 },
    { name: 'Bay of Bengal', xy: [88.50, 14.50], sea: true, v: 1.8, w: 26, a: 40, t: 27, c: 1 },
    { name: 'Malacca Strait', xy: [101.20, 2.80], sea: true, v: 0.9, w: 16, a: 35, t: 29, c: 80 },
    { name: 'South China Sea', xy: [114.50, 14.00], sea: true, v: 2.7, w: 42, a: 40, t: 26, c: 61 },
    { name: 'East China Sea', xy: [125.00, 28.50], sea: true, v: 2.8, w: 44, a: 350, t: 14, c: 3 },
    { name: 'Sea of Japan', xy: [135.50, 39.50], sea: true, v: 3.1, w: 48, a: 315, t: 5, c: 73 },
    // Global Oceans (Atlantic & Pacific for full 3D Globe spin)
    { name: 'North Atlantic', xy: [-36.00, 44.00], sea: true, v: 4.1, w: 58, a: 255, t: 11, c: 95 },
    { name: 'Mid-Atlantic', xy: [-38.00, 21.00], sea: true, v: 2.3, w: 32, a: 70, t: 24, c: 1 },
    { name: 'South Atlantic', xy: [-15.00, -24.00], sea: true, v: 2.6, w: 34, a: 115, t: 22, c: 2 },
    { name: 'Caribbean Sea', xy: [-75.00, 16.50], sea: true, v: 1.9, w: 31, a: 75, t: 27, c: 1 },
    { name: 'Panama Approach', xy: [-79.90, 9.40], sea: true, v: 1.3, w: 22, a: 30, t: 28, c: 61 },
    { name: 'North Pacific', xy: [165.00, 42.00], sea: true, v: 4.2, w: 60, a: 270, t: 8, c: 95 },
    { name: 'East Pacific', xy: [-135.00, 34.00], sea: true, v: 3.1, w: 42, a: 285, t: 15, c: 3 },
    { name: 'Tasman Sea', xy: [160.00, -35.00], sea: true, v: 2.7, w: 38, a: 205, t: 21, c: 2 },
    // Continental Land / Airfield Weather Stations across Afro-Eurasia & Globe
    { name: 'Cairo', xy: [31.41, 30.12], sea: false, v: 0, w: 18, a: 340, t: 17, c: 1 },
    { name: 'Asmara', xy: [38.91, 15.29], sea: false, v: 0, w: 16, a: 75, t: 19, c: 0 },
    { name: 'Addis Ababa', xy: [38.80, 8.98], sea: false, v: 0, w: 15, a: 90, t: 18, c: 1 },
    { name: 'Riyadh', xy: [46.70, 24.96], sea: false, v: 0, w: 20, a: 325, t: 18, c: 0 },
    { name: 'Tehran', xy: [51.15, 35.42], sea: false, v: 0, w: 17, a: 280, t: 6, c: 2 },
    { name: 'Baghdad', xy: [44.23, 33.26], sea: false, v: 0, w: 19, a: 310, t: 14, c: 1 },
    { name: 'N\'Djamena', xy: [15.03, 12.13], sea: false, v: 0, w: 26, a: 55, t: 27, c: 45 },
    { name: 'Lagos', xy: [3.38, 6.52], sea: false, v: 0, w: 16, a: 215, t: 29, c: 2 },
    { name: 'Nairobi', xy: [36.82, -1.29], sea: false, v: 0, w: 18, a: 60, t: 22, c: 2 },
    { name: 'Johannesburg', xy: [28.04, -26.20], sea: false, v: 0, w: 19, a: 45, t: 23, c: 80 },
    { name: 'London', xy: [-0.12, 51.50], sea: false, v: 0, w: 32, a: 245, t: 8, c: 61 },
    { name: 'Istanbul', xy: [28.97, 41.01], sea: false, v: 0, w: 28, a: 35, t: 7, c: 61 },
    { name: 'Moscow', xy: [37.62, 55.75], sea: false, v: 0, w: 22, a: 260, t: -7, c: 71 },
    { name: 'Astana', xy: [71.45, 51.17], sea: false, v: 0, w: 34, a: 240, t: -14, c: 73 },
    { name: 'Ulaanbaatar', xy: [106.91, 47.92], sea: false, v: 0, w: 24, a: 310, t: -21, c: 1 },
    { name: 'New Delhi', xy: [77.21, 28.61], sea: false, v: 0, w: 14, a: 300, t: 15, c: 45 },
    { name: 'Karachi', xy: [67.01, 24.86], sea: false, v: 0, w: 22, a: 285, t: 22, c: 0 },
    { name: 'Beijing', xy: [116.40, 39.90], sea: false, v: 0, w: 24, a: 325, t: -2, c: 0 },
    { name: 'Tokyo', xy: [139.69, 35.69], sea: false, v: 0, w: 26, a: 330, t: 7, c: 1 },
    { name: 'Singapore', xy: [103.82, 1.35], sea: false, v: 0, w: 18, a: 30, t: 28, c: 80 },
    { name: 'New York', xy: [-74.00, 40.71], sea: false, v: 0, w: 29, a: 290, t: 2, c: 3 },
    { name: 'Sao Paulo', xy: [-46.63, -23.55], sea: false, v: 0, w: 17, a: 135, t: 26, c: 80 },
    { name: 'Sydney', xy: [151.21, -33.87], sea: false, v: 0, w: 23, a: 65, t: 25, c: 1 },
  ];

  const toggle = q('#weather input'), label = q('#weather small');
  label.insertAdjacentHTML('beforebegin', '<label><input type="checkbox" id="animateWind"> Animate global wind &amp; sea-state</label>');
  const animateWind = q('#animateWind'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Always-on by default on Economic & Trade; opt-in on Military
  toggle.checked = false;
  animateWind.checked = true;
  let econUserOff = false;
  let milUserOn = false;

  const overlay = document.createElement('canvas');
  overlay.id = 'marine-weather';
  overlay.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';
  let active = null, frame = 0, drawn = 0, lastSyncMs = 0, syncing = false, syncSource = 'Live Baseline';
  let livePoints = GLOBAL_STATIONS.map(s => ({ ...s }));
  let currentOpacity = 0.85;

  const isLightTheme = () => document.documentElement.dataset.theme === 'light';

  // 90 crisp global animated streamlines + precomputed 36x18 O(1) lookup grid (64x faster than per-frame IDW!)
  const PARTICLES = Array.from({ length: 90 }, (_, i) => ({
    lon: -175 + ((i * 53.7) % 350),
    lat: -52 + ((i * 29.3) % 118),
    age: (i * 19) % 85,
    maxAge: 65 + (i % 40),
    trail: [],
  }));

  const GW = 36, GH = 18;
  let fieldGrid = null;
  function rebuildFieldGrid() {
    fieldGrid = new Float32Array(GW * GH * 4);
    for (let gy = 0; gy < GH; gy++) {
      const lat = -60 + (gy / (GH - 1)) * 130;
      for (let gx = 0; gx < GW; gx++) {
        const lon = -180 + (gx / (GW - 1)) * 360;
        let wx = 0, wy = 0, ws = 0, wv = 0, wsum = 0;
        for (const p of livePoints) {
          let dl = lon - p.xy[0];
          if (dl > 180) dl -= 360; else if (dl < -180) dl += 360;
          const d2 = dl * dl + (lat - p.xy[1]) * (lat - p.xy[1]) + 20;
          const wt = 1 / (d2 * d2);
          const rad = ((p.a + 180) % 360) * Math.PI / 180;
          wx += Math.sin(rad) * p.w * wt;
          wy += Math.cos(rad) * p.w * wt;
          ws += p.w * wt;
          wv += (p.sea ? p.v : 0) * wt;
          wsum += wt;
        }
        const off = (gy * GW + gx) * 4;
        fieldGrid[off] = wsum ? wx / wsum : 10;
        fieldGrid[off + 1] = wsum ? wy / wsum : 0;
        fieldGrid[off + 2] = wsum ? ws / wsum : 15;
        fieldGrid[off + 3] = wsum ? wv / wsum : 1;
      }
    }
  }
  rebuildFieldGrid();

  function sampleField(lon, lat) {
    if (!fieldGrid) rebuildFieldGrid();
    const gx = Math.max(0, Math.min(GW - 1, Math.round(((lon + 180) / 360) * (GW - 1))));
    const gy = Math.max(0, Math.min(GH - 1, Math.round(((lat + 60) / 130) * (GH - 1))));
    const off = (gy * GW + gx) * 4;
    return { vx: fieldGrid[off], vy: fieldGrid[off + 1], spd: fieldGrid[off + 2], wave: fieldGrid[off + 3] };
  }
  let moving = false;

  function isFrontFacing(m, lon, lat) {
    if (m.getProjection?.()?.type !== 'globe') return true;
    const c = m.getCenter();
    const toRad = Math.PI / 180;
    const lat1 = c.lat * toRad, lat2 = lat * toRad, dLon = (lon - c.lng) * toRad;
    const cosAng = Math.sin(lat1) * Math.sin(lat2) + Math.cos(lat1) * Math.cos(lat2) * Math.cos(dLon);
    return cosAng > 0.08;
  }

  async function syncGlobalOpenMeteo() {
    if (syncing || Date.now() - lastSyncMs < 900000) return;
    syncing = true;
    try {
      const lats = GLOBAL_STATIONS.map(s => s.xy[1].toFixed(2)).join(',');
      const lons = GLOBAL_STATIONS.map(s => s.xy[0].toFixed(2)).join(',');
      const marineIdx = [];
      const mLats = [], mLons = [];
      GLOBAL_STATIONS.forEach((s, i) => { if (s.sea) { marineIdx.push(i); mLats.push(s.xy[1].toFixed(2)); mLons.push(s.xy[0].toFixed(2)); } });
      const [wxRes, marRes] = await Promise.allSettled([
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m&timezone=UTC`, { signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : null),
        fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${mLats.join(',')}&longitude=${mLons.join(',')}&current=wave_height,wave_direction&timezone=UTC`, { signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : null),
      ]);
      let updated = 0;
      const wxArr = wxRes.status === 'fulfilled' && Array.isArray(wxRes.value) ? wxRes.value : [];
      wxArr.forEach((row, i) => {
        const cur = row?.current;
        if (!cur || !livePoints[i]) return;
        if (Number.isFinite(cur.wind_speed_10m)) { livePoints[i].w = cur.wind_speed_10m; updated++; }
        if (Number.isFinite(cur.wind_direction_10m)) livePoints[i].a = cur.wind_direction_10m;
        if (Number.isFinite(cur.temperature_2m)) livePoints[i].t = Math.round(cur.temperature_2m);
        if (Number.isFinite(cur.weather_code)) livePoints[i].c = cur.weather_code;
      });
      const marArr = marRes.status === 'fulfilled' && Array.isArray(marRes.value) ? marRes.value : [];
      marArr.forEach((row, j) => {
        const cur = row?.current;
        const idx = marineIdx[j];
        if (!cur || !livePoints[idx]) return;
        if (Number.isFinite(cur.wave_height)) livePoints[idx].v = cur.wave_height;
        if (Number.isFinite(cur.wave_direction)) livePoints[idx].a = cur.wave_direction;
      });
      if (updated > 0) {
        lastSyncMs = Date.now();
        rebuildFieldGrid();
        syncSource = 'Open-Meteo Live Global · ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
        if (label) label.textContent = `${livePoints.length} global stations · ${syncSource}`;
      }
    } catch {} finally { syncing = false; }
  }

  function mergeLocalFeed() {
    const feed = RSILive.data?.['weather-marine.json'];
    if (!feed) return;
    const byName = new Map(livePoints.map(p => [p.name.toLowerCase(), p]));
    for (const row of (feed.marine || [])) {
      const p = byName.get(String(row.name || '').toLowerCase());
      if (p && Number.isFinite(row.wave_height)) p.v = row.wave_height;
      if (p && Number.isFinite(row.wave_direction)) p.a = row.wave_direction;
    }
    for (const row of (feed.airfields || [])) {
      const p = byName.get(String(row.name || '').toLowerCase());
      if (p && Number.isFinite(row.wind_speed_10m)) p.w = row.wind_speed_10m;
      if (p && Number.isFinite(row.wind_direction_10m)) p.a = row.wind_direction_10m;
      if (p && Number.isFinite(row.temperature_2m)) p.t = Math.round(row.temperature_2m);
      if (p && Number.isFinite(row.weather_code)) p.c = row.weather_code;
    }
  }

  // Custom Harbor Ink Brand-Kit Geometric Weather Icon Renderer (adapts to Dark & Paper Light)
  function drawBrandWeatherIcon(ctx, p, pulse, light) {
    const storm = p.c >= 95 || p.w >= 48 || (p.sea && p.v >= 3.2);
    const rain = p.c >= 51 && p.c < 95;
    const dust = p.c === 45 || p.c === 48;
    const cloudy = p.c >= 2 && p.c < 45;
    const color = storm ? '#AE3929'
      : (p.w >= 30 || (p.sea && p.v >= 2.0)) ? (light ? '#B45309' : '#F59E0B')
      : p.sea ? (light ? '#0F766E' : '#2DD4BF')
      : (light ? '#0284C7' : '#38BDF8');

    if (p.sea || storm) {
      const baseR = p.sea ? 11 + Math.min(14, p.v * 4.5) : 14;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = storm ? 1.8 : 1.2;
      ctx.globalAlpha = 0.22 + 0.35 * Math.sin(pulse * Math.PI);
      ctx.beginPath(); ctx.arc(0, 0, baseR + pulse * 6, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = light ? '#F4EFE6' : '#0B0F14';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (storm) {
      ctx.moveTo(0, -10); ctx.lineTo(10, 0); ctx.lineTo(0, 10); ctx.lineTo(-10, 0); ctx.closePath();
    } else {
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    }
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = light ? '#1C2430' : '#F8FAFC'; ctx.fillStyle = color; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    if (storm) {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath(); ctx.moveTo(1, -5); ctx.lineTo(-3, 1); ctx.lineTo(0.5, 1); ctx.lineTo(-1, 5.5); ctx.lineTo(3.5, -0.5); ctx.lineTo(0, -0.5); ctx.closePath(); ctx.fill();
    } else if (rain) {
      ctx.beginPath(); ctx.arc(0, -1.5, 3, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = light ? '#0284C7' : '#38BDF8';
      ctx.beginPath(); ctx.moveTo(-2, 1.5); ctx.lineTo(-3, 4.5); ctx.moveTo(1.5, 1.5); ctx.lineTo(0.5, 4.5); ctx.stroke();
    } else if (dust) {
      ctx.strokeStyle = light ? '#B45309' : '#F59E0B';
      ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(4, -2); ctx.moveTo(-3, 0.5); ctx.lineTo(3, 0.5); ctx.moveTo(-4, 3); ctx.lineTo(4, 3); ctx.stroke();
    } else if (p.sea) {
      ctx.strokeStyle = color;
      ctx.beginPath(); ctx.moveTo(-4, 2); ctx.quadraticCurveTo(-2, -1, 0, 2); ctx.quadraticCurveTo(2, 5, 4, 2); ctx.stroke();
    } else if (cloudy) {
      ctx.strokeStyle = light ? '#475569' : '#CBD5E1';
      ctx.beginPath(); ctx.arc(-1.5, 0.5, 2.5, Math.PI * 0.5, Math.PI * 1.8); ctx.arc(2, 0.5, 2, Math.PI * 1.2, Math.PI * 0.5); ctx.closePath(); ctx.stroke();
    } else {
      ctx.fillStyle = light ? '#D97706' : '#FFD487';
      ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    return color;
  }

  function draw() {
    const m = active;
    if (!m) return;
    const ctx = overlay.getContext('2d'), scale = Math.min(devicePixelRatio, 2);
    const width = overlay.clientWidth, height = overlay.clientHeight;
    if (!width || !height) return;
    if (overlay.width !== width * scale || overlay.height !== height * scale) {
      overlay.width = width * scale; overlay.height = height * scale;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (currentOpacity <= 0.01) return;

    const animating = animateWind.checked && !reduced.matches && !moving;
    const light = isLightTheme();
    const pulse = (performance.now() / 1800) % 1;
    const zoom = m.getZoom();

    // 1. Animated Global Wind & Swell Streamlines (paused during drag/zoom for 60fps smoothness)
    ctx.save();
    ctx.lineCap = 'round';
    if (!moving) for (const pt of PARTICLES) {
      const f = sampleField(pt.lon, pt.lat);
      if (animating) {
        const step = 0.022 * Math.max(8, Math.min(60, f.spd)) / Math.max(1, zoom * 0.45);
        pt.lon += (f.vx / Math.max(1, f.spd)) * step;
        pt.lat += (f.vy / Math.max(1, f.spd)) * step * 0.85;
        if (pt.lon > 180) pt.lon -= 360; else if (pt.lon < -180) pt.lon += 360;
        if (pt.lat > 72 || pt.lat < -58 || ++pt.age > pt.maxAge) {
          pt.lon = -175 + Math.random() * 350;
          pt.lat = -52 + Math.random() * 118;
          pt.age = 0;
          pt.trail = [];
          continue;
        }
        pt.trail.push([pt.lon, pt.lat]);
        if (pt.trail.length > 9) pt.trail.shift();
      } else if (!pt.trail.length) {
        const step = 0.8;
        pt.trail = [[pt.lon, pt.lat], [pt.lon + (f.vx / Math.max(1, f.spd)) * step, pt.lat + (f.vy / Math.max(1, f.spd)) * step]];
      }
      if (pt.trail.length < 2 || !isFrontFacing(m, pt.lon, pt.lat)) continue;
      const head = m.project([pt.lon, pt.lat]);
      if (head.x < -20 || head.y < -20 || head.x > width + 20 || head.y > height + 20) continue;

      const fade = Math.sin((pt.age / pt.maxAge) * Math.PI);
      const col = f.spd >= 45 || f.wave >= 3.0 ? '#AE3929' : (f.spd >= 28 || f.wave >= 1.9) ? (light ? '#B45309' : '#F59E0B') : (light ? '#0284C7' : '#38BDF8');
      ctx.strokeStyle = col;
      ctx.lineWidth = f.spd >= 40 ? 2.2 : 1.5;
      ctx.globalAlpha = Math.max(0.18, fade * 0.78);
      ctx.beginPath();
      pt.trail.forEach(([lo, la], idx) => {
        const pr = m.project([lo, la]);
        if (idx === 0) ctx.moveTo(pr.x, pr.y); else ctx.lineTo(pr.x, pr.y);
      });
      ctx.stroke();
    }
    ctx.restore();

    // 2. Custom Harbor Ink Weather & Sea-State Icons + Non-Colliding Readout Pills
    const labels = [];
    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    for (const p of livePoints) {
      if (!isFrontFacing(m, p.xy[0], p.xy[1])) continue;
      const { x, y } = m.project(p.xy);
      if (x < 12 || y < 12 || x > width - 12 || y > height - 12) continue;

      ctx.save();
      ctx.translate(x, y);
      const color = drawBrandWeatherIcon(ctx, p, pulse, light);
      // Directional wind/swell pointer on outer rim
      if (Number.isFinite(p.a)) {
        ctx.rotate((p.a + 180 - m.getBearing()) * Math.PI / 180);
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(3.2, -8.5); ctx.lineTo(-3.2, -8.5); ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      const text = p.sea ? `${p.v.toFixed(1)}m · ${Math.round(p.w * 0.54)}kt` : `${p.t}°C · ${Math.round(p.w)}km/h`;
      const tw = ctx.measureText(text).width + 10;
      const left = x + 12;
      if (left + tw < width - 6 && !labels.some(l => Math.abs(y - l.y) < 19 && left < l.end + 4 && left + tw > l.left - 4)) {
        labels.push({ left, end: left + tw, y });
        ctx.fillStyle = light ? 'rgba(244,239,230,0.92)' : 'rgba(11,15,20,0.86)';
        ctx.strokeStyle = light ? 'rgba(15,23,42,0.28)' : 'rgba(56,189,248,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(left, y - 8.5, tw, 17, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = color;
        ctx.fillText(text, left + 5, y);
      }
    }
  }

  function animate(t) {
    if (!active || moving || !animateWind.checked || reduced.matches) { frame = 0; return; }
    if (t - drawn >= 80) { drawn = t; draw(); }
    frame = requestAnimationFrame(animate);
  }

  function applyOpacity(input) {
    const val = input ? input.valueAsNumber : 35;
    const max = input ? Number(input.max || 55) : 55;
    currentOpacity = max > 0 ? Math.max(0, Math.min(1, val / max)) : 0.85;
    overlay.style.opacity = String(currentOpacity);
    // Keep Economic monochrome overlay responsive to slider without turning ugly gray/black
    const m = map();
    if (m && getState().dim === 'economic' && m.getLayer('lyr-rsi-mono-econ-fill')) {
      const z1 = +(0.62 + currentOpacity * 0.24).toFixed(3);
      const ratio = z1 / 0.85;
      m.setPaintProperty('lyr-rsi-mono-econ-fill', 'fill-opacity', [
        'interpolate', ['linear'], ['zoom'],
        1, z1,
        5.2, +(0.72 * ratio).toFixed(3),
        7.2, +(0.28 * ratio).toFixed(3),
        9.0, +(0.06 * ratio).toFixed(3),
      ]);
    }
    if (active) draw();
  }

  const onStart = () => {
    moving = true;
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
  };
  const onEnd = () => {
    moving = false;
    if (!active) return;
    draw();
    if (animateWind.checked && !reduced.matches && !frame) {
      drawn = performance.now();
      frame = requestAnimationFrame(animate);
    }
  };

  function weather() {
    cancelAnimationFrame(frame);
    frame = 0;
    moving = false;
    if (active) { active.off('move', draw); active.off('resize', draw); active.off('dragstart', onStart); active.off('zoomstart', onStart); active.off('movestart', onStart); active.off('moveend', onEnd); overlay.remove(); active = null; }
    const dim = getState().dim;
    const weatherAllowed = ['economic', 'military'].includes(dim);
    if (q('#weather')) q('#weather').hidden = !weatherAllowed;
    if (dim === 'economic') {
      toggle.checked = !econUserOff;
      if (toggle.checked) animateWind.checked = true;
    } else if (dim === 'military') {
      toggle.checked = milUserOn;
    }
    if (!toggle.checked || !weatherAllowed || window.RSI_V2?.state.soloLayer || !map()) return;
    mergeLocalFeed();
    syncGlobalOpenMeteo();
    label.textContent = `${livePoints.length} global stations · ${syncSource}`;
    active = map();
    active.getCanvasContainer().append(overlay);
    applyOpacity(document.getElementById('tint'));
    active.on('move', draw);
    active.on('resize', draw);
    active.on('dragstart', onStart);
    active.on('zoomstart', onStart);
    active.on('movestart', onStart);
    active.on('moveend', onEnd);
    draw();
    if (animateWind.checked && !reduced.matches) frame = requestAnimationFrame(animate);
  }
  window.addEventListener('rsi:themechange', () => { setTimeout(() => { if (active) draw(); else weather(); }, 250); });

  toggle.onchange = () => {
    const dim = getState().dim;
    if (dim === 'economic') econUserOff = !toggle.checked;
    else if (dim === 'military') milUserOn = toggle.checked;
    label.textContent = '';
    weather();
  };
  animateWind.onchange = () => {
    if (animateWind.checked) {
      toggle.checked = true;
      if (getState().dim === 'economic') econUserOff = false;
      else if (getState().dim === 'military') milUserOn = true;
    }
    weather();
  };
  reduced.addEventListener('change', weather);
  document.addEventListener('input', e => { if (e.target.id === 'tint') applyOpacity(e.target); });
  window.addEventListener('rsi:telemetry', weather);
  document.addEventListener('click', e => { if (e.target.closest('[data-dim]')) setTimeout(weather, 120); });

  function mount() {
    document.getElementById('imports')?.append(dock);
    if (region !== getState().r) { pending?.abort(); results.replaceChildren(); }
    weather();
  }
  return { mount, size: () => imports.size + (active ? 1 : 0), restore: m => { imports.forEach((a, id) => paint(m, id, a)); weather(); } };
})();
