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

  // Station coordinates match the feed's named offshore approaches and airfields.
  const stations={
    marine:{Suez:[32.58,29.53],Jeddah:[38.97,21.41],'Port Sudan':[37.39,19.62],Massawa:[39.68,15.67],
      Assab:[42.91,12.96],'Bab el-Mandeb':[43.32,12.57],Djibouti:[43.27,11.74],Aden:[44.96,12.61],
      Berbera:[45.02,10.59],Mogadishu:[45.46,1.9],'Strait of Hormuz':[56.54,26.54]},
    airfields:{Cairo:[31.41,30.12],Jeddah:[39.16,21.68],'Port Sudan':[37.23,19.43],Asmara:[38.91,15.29],
      Djibouti:[43.16,11.55],'Addis Ababa':[38.8,8.98],Mogadishu:[45.3,2.01],Aden:[45.03,12.83],
      Riyadh:[46.7,24.96],Baghdad:[44.23,33.26],Tehran:[51.15,35.42],"N'Djamena":[15.03,12.13]}
  };
  const toggle=q('#weather input'),label=q('#weather small');
  label.insertAdjacentHTML('beforebegin','<label><input type="checkbox" id="animateWind"> Animate wind direction</label>');
  const animateWind=q('#animateWind'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,drawn=0;
  function animate(t){
    if(!active||!animateWind.checked||reduced.matches)return;
    if(t-drawn>=80){drawn=t;draw()}
    frame=requestAnimationFrame(animate);
  }
  const overlay=document.createElement('canvas');
  overlay.id='marine-weather';
  overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  let active,points=[];
  function draw(){
    const m=active,ctx=overlay.getContext('2d'),scale=Math.min(devicePixelRatio,2);
    const width=overlay.clientWidth,height=overlay.clientHeight;
    if(!width||!height)return;
    if(overlay.width!==width*scale||overlay.height!==height*scale){
      overlay.width=width*scale;overlay.height=height*scale;
    }
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,width,height);
    const labels=[];
    const projected=points.map(p=>({...p,...m.project(p.xy)}));
    ctx.font='bold 12px monospace';ctx.textBaseline='middle';
    for(const {x,y,sea,value,angle} of projected){
      if(x<0||y<0||x>width||y>height)continue;
      const color=sea?'#38BDF8':'#FFD487',radius=sea?13+Math.min(18,value*8):11;
      ctx.save();ctx.translate(x,y);
      ctx.strokeStyle=color;ctx.fillStyle=color;
      if(sea){
        for(const r of [radius,radius*.7]){
          ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.globalAlpha=.14;ctx.fill();ctx.globalAlpha=.7;ctx.stroke();
        }
      }
      ctx.globalAlpha=1;ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fillStyle='#041629';ctx.fill();ctx.stroke();
      ctx.fillStyle=color;
      if(Number.isFinite(angle)){
        ctx.rotate((angle+180-m.getBearing())*Math.PI/180);
        ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,4);ctx.lineTo(0,2);ctx.lineTo(-4,4);ctx.fill();
        if(!sea&&value>0&&animateWind.checked&&!reduced.matches){
          const phase=(performance.now()/2000)%1;
          ctx.globalAlpha=Math.sin(Math.PI*phase)*.85;
          ctx.translate(0,-11-phase*15);
          ctx.lineWidth=2;
          ctx.beginPath();ctx.moveTo(-4,3);ctx.lineTo(0,0);ctx.lineTo(4,3);ctx.stroke();
        }
      }else ctx.fillRect(-2,-2,4,4);
      ctx.restore();
      const text=sea?value.toFixed(1)+' m':Math.round(value)+' km/h',w=ctx.measureText(text).width+12;
      for(const dx of sea?[12,-w-12]:[-w-12,12]){
        const left=x+dx;
        if(left<0||left+w>width||projected.some(p=>Math.abs(y-p.y)<16&&p.x>left-9&&p.x<left+w+9)
          ||labels.some(l=>Math.abs(y-l.y)<20&&left<l.end&&left+w>l.left))continue;
        labels.push({left,end:left+w,y});
        ctx.fillStyle='#041629';ctx.beginPath();ctx.roundRect(left,y-9,w,18,4);ctx.fill();
        ctx.fillStyle=color;ctx.fillText(text,left+6,y);break;
      }
    }
  }
  function opacity(input){
    if(input)overlay.style.opacity=String(Math.sqrt(input.valueAsNumber/Number(input.max)));
  }
  function weather(){
    cancelAnimationFrame(frame);
    if(active){active.off('move',draw);active.off('resize',draw);overlay.remove();active=null}
    if(!toggle.checked||q('#weather').hidden||window.RSI_V2?.state.soloLayer||!map())return;
    const feed=RSILive.data['weather-marine.json'];
    points=[];
    for(const kind of Object.keys(stations))for(const row of feed?.[kind]||[]){
      const xy=stations[kind][row.name],sea=kind==='marine',value=sea?row.wave_height:row.wind_speed_10m;
      if(window.RSIHistory&&!RSIHistory.overlaps(String(row.time||feed.generated_at).slice(0,10)))continue;
      if(xy&&row.status==='current'&&Number.isFinite(value))points.push({xy,sea,value,angle:sea?row.wave_direction:row.wind_direction_10m});
    }
    label.textContent=points.length?'Waves (m) · Wind (km/h) · Open-Meteo · '+feed.generated_at:'Awaiting weather observations';
    if(!points.length)return;
    active=map();active.getCanvasContainer().append(overlay);
    opacity(document.getElementById('tint'));
    active.on('move',draw);active.on('resize',draw);draw();
    if(animateWind.checked&&!reduced.matches)frame=requestAnimationFrame(animate);
  }
  toggle.onchange=()=>{label.textContent='';weather()};
  animateWind.onchange=()=>{if(animateWind.checked)toggle.checked=true;weather()};
  reduced.addEventListener('change',weather);
  document.addEventListener('input',e=>{if(e.target.id==='tint')opacity(e.target)});
  window.addEventListener('rsi:telemetry',weather);
  function mount(){
    document.getElementById('imports')?.append(dock);
    if(region!==getState().r){pending?.abort();results.replaceChildren()}
    q('#weather').hidden=!['economic','military'].includes(getState().dim);
    weather();
  }
  return {mount,size:()=>imports.size+(active?1:0),restore:m=>{imports.forEach((a,id)=>paint(m,id,a));weather()}};
})();
