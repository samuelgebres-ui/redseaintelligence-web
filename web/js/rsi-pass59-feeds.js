'use strict';
// Static public snapshots only. No keys, provider queries or pageview database reads.
window.RSI59=(()=>{
  const H=RSI_DECK_HOOK,V=RSI_V2, $=id=>document.getElementById(id);
  const esc=x=>H.esc(String(x??'—')), dim=()=>H.getState().dim;
  const cache=new Map(), layer='rsi59-ged', types=['All','State-Based','Non-State','One-Sided (Civilians)'];
  const paths={events:'events/ucdp-43-events.geojson',roll:'events/ucdp-43-rollups.json',
    weather:'live/weather-marine.json',kev:'live/cisa-kev-infra.json'};
  async function read(key){
    if(key==='weather'||key==='kev'){
      const file=key==='weather'?'weather-marine.json':'cisa-kev-infra.json';
      if(!RSILive.data[file]&&!RSILive.newest())await new Promise(resolve=>window.addEventListener('rsi:telemetry',resolve,{once:true}));
      return RSILive.data[file]||null;
    }
    const entry=cache.get(key), now=Date.now();
    if(entry&&entry.until>now)return entry.value;
    const urls=['/data/v1/'];
    if(['redseaintelligence.org','www.redseaintelligence.org'].includes(location.hostname))urls.unshift('https://data.redseaintelligence.org/v1/');
    const value=(async()=>{
      for(const url of urls){
        const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6000);
        try{
          const res=await fetch(url+paths[key],{signal:abort.signal,credentials:'omit'});
          if(!res.ok)continue;
          const data=await res.json();
          if(data[{events:'features',roll:'countries',weather:'marine',kev:'items'}[key]])return data;
        }catch{}finally{clearTimeout(timer)}
      }
      return null;
    })();
    cache.set(key,{value,until:now+(key==='weather'||key==='kev'?1200000:86400000)});
    return value;
  }
  function panel(title,body){
    $('dt').textContent=title;
    $('modal').innerHTML=body;
    if(!$('dialog').open)$('dialog').showModal();
    $('dialog').scrollTop=0;
  }
  const time=t=>t?esc(t.slice(0,16).replace('T',' '))+' UTC'+(Date.now()-Date.parse(t)>7200000?' · Stale':''):'Time unavailable';
  const unit=(n,u)=>Number.isFinite(n)?esc(n)+u:'—';
  const wave=p=>p.wave_height==null&&p.swell_wave_height==null?'Wave / swell unavailable':
    `Wave ${unit(p.wave_height,' m')} · Swell ${unit(p.swell_wave_height,' m')}`;
  const credit='<a href="https://open-meteo.com/en/docs/marine-weather-api" target="_blank" rel="noopener">Open-Meteo</a>';
  const portName=s=>['Suez','Jeddah','Port Sudan','Massawa','Assab','Djibouti','Aden','Berbera','Mogadishu'].find(n=>s.toLowerCase().includes(n.toLowerCase()));
  const badge=name=>`<div class="chart" data-sea="${esc(portName(name)||name)}">Checking sea state…</div>`;
  function hydrate(node){
    read('weather').then(data=>{
      if(!node.isConnected)return;
      const p=data?.marine.find(r=>r.name===node.dataset.sea);
      node.innerHTML=`<strong>${p?wave(p):'Wave / swell unavailable'}</strong><br><small>${credit} · Offshore model · ${time(p?.time)}</small>`;
    });
  }
  async function weather(){
    const w=await read('weather');
    if(!w)return panel('Marine & Airfield Weather','<p>Weather snapshot unavailable.</p>');
    const rows=(items,format)=>items.map(p=>`<p><b>${esc(p.name)} · ${esc(p.iso)}</b><br>${format(p)}<br><small>${time(p.time)}</small></p>`).join('');
    panel('Marine & Airfield Weather',`<p>Offshore and airport area model estimates. No operational guidance.</p>
      <p class="small">${credit} · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · ${esc(w.attribution)}</p>
      <details open><summary>Marine approaches · ${w.marine.length}</summary>${rows(w.marine,p=>wave(p)+' · '+unit(p.wave_period,' s')+' · '+unit(p.wave_direction,'°'))}</details>
      <details open><summary>Airfields · ${w.airfields.length}</summary>${rows(w.airfields,p=>`${unit(p.temperature_2m,' °C')} · Wind ${unit(p.wind_speed_10m,' km/h')} · ${unit(p.wind_direction_10m,'°')} · Visibility ${unit(p.visibility,' m')} · WMO ${esc(p.weather_code)}`)}</details>`);
  }
  async function cyber(){
    const d=await read('kev');
    if(!d)return panel('Cyber & Infra Watch (CISA KEV)','<p>Advisory snapshot unavailable.</p>');
    const report=(n,title)=>`<a href="/reports/RSI-${encodeURIComponent(title)}.pdf" target="_blank" rel="noopener">White Paper ${n}</a>`;
    panel('Cyber & Infra Watch (CISA KEV)',`<div class="chart"><strong>${d.items.length}</strong> Total tracked KEVs · <strong>${esc(d.ransomware)}</strong> Ransomware-linked · <strong>${esc(d.last30d)}</strong> Last 30d critical infrastructure</div>
      <small><a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog">CISA KEV</a> · ${esc(d.dateReleased)} · Additions to this watch, independent of CVSS severity. No local exposure implied.</small>
      <p>${report(3,'Subsea Cables, Energy Terminals & Critical Maritime Infrastructure')} · ${report(4,'Information Operations, GNSS Spoofing & Synthetic Media in the Red Sea Theater')}</p>
      <input type="search" id="kevQuery" aria-label="Search CVE, vendor or product" placeholder="Search CVE, vendor or product"><div id="kevList"></div>`);
    const input=$('kevQuery');
    input.oninput=()=>{
      const q=input.value.trim().toLowerCase();
      $('kevList').innerHTML=d.items.filter(i=>[i.cveID,i.vendorProject,i.product,i.shortDescription].join(' ').toLowerCase().includes(q))
        .map(i=>`<details class="chart"><summary>${esc(i.cveID)} · ${esc(i.vendorProject)} · ${esc(i.product)}</summary><p>${esc(i.shortDescription)}</p>
        <small>Added ${esc(i.dateAdded)} · CISA due ${esc(i.dueDate)} · Ransomware use ${esc(i.knownRansomwareCampaignUse)}</small></details>`).join('')||'<p>No matching advisory.</p>';
    };
    input.oninput();
  }
  let vt=0,fc,active=true,loading=false;
  const views=new WeakMap(), byId=new Map();
  function loadEvents(){
    if(loading)return;
    loading=true;
    read('events').then(data=>{
      if(!data){const n=$('gedNote');if(n)n.textContent='Snapshot unavailable. Showing archive.';return}
      const ranks=new Map();
      data.features.sort((a,b)=>b.properties.d.localeCompare(a.properties.d)||(b.properties.b||0)-(a.properties.b||0));
      for(const f of data.features){
        const p=f.properties,k=p.iso+p.vt;
        p.rank=(ranks.get(k)||0)+1;ranks.set(k,p.rank);byId.set(String(p.id),f);
      }
      fc=data;
      H.paint();updateList();
    });
  }
  const visible=p=>(!vt||p.vt===vt)&&RSIHistory.overlaps(p.d)&&(!p.c||V.state.showCaution)&&Terminal.scoped({iso:p.iso,status:'external_dataset'});
  function sync(m){
    const st=V.state;
    const on=dim()==='military'&&active&&V.isLayerVisible('military','events-kinetic',dim())&&
      !RSIHistory.focused()&&st.milFilter==='all';
    if(on&&!fc)loadEvents();
    if(!fc||!m.getLayer('ucdp-backbone')||(!on&&!views.has(m)))return;
    if(!m.getSource(layer)){
      if(!on)return;
      m.addSource(layer,{type:'geojson',data:fc});
      m.addLayer({id:layer,type:'circle',source:layer,minzoom:2,layout:{'circle-sort-key':RSILive.order},paint:{
        'circle-radius':['*',RSILive.size(1),['interpolate',['linear'],['sqrt',['max',0,['to-number',['get','b'],0]]],0,2.3,3,4.5,10,8,30,12]],
        'circle-color':['match',['get','vt'],1,'#38BDF8',2,'#F59E0B','#C4B5FD'],
        'circle-opacity':['case',['==',['get','c'],1],RSILive.ghost,RSILive.solid],
        'circle-stroke-width':1,'circle-stroke-color':'#233041'
      }},'lyr-events-verified');
      views.set(m,{key:'',old:{}});
    }
    const view=views.get(m),{since,until}=RSIHistory.bounds();
    const use=on&&until>='2022-01-01'&&(!since||since>='2022-01-01');
    if(use&&view.day!==until){
      view.day=until;
      for(const f of fc.features)f.properties=RSILive.ranked(f.properties);
      m.getSource(layer).setData(fc);
    }
    const density=since||m.getZoom()>=6?0:m.getZoom()>=4?14:1;
    const key=[use,st.showCaution,vt,since,until,density,...st.activeBlocs].join('/');
    if(view.key===key)return;
    view.key=key;
    m.setLayoutProperty(layer,'visibility',use?'visible':'none');
    for(const id of ['ucdp-backbone','ged-history']){
      if(!m.getLayer(id))continue;
      if(use&&!(id in view.old)){
        view.old[id]=m.getFilter(id)||null;
        m.setFilter(id,['==',['literal',1],0]);
      }else if(!use&&id in view.old){
        m.setFilter(id,view.old[id]);delete view.old[id];
      }
    }
    if(!use)return;
    const filter=['all'];
    if(!st.showCaution)filter.push(['!=',['get','c'],1]);
    if(vt)filter.push(['==',['get','vt'],vt]);
    if(until)filter.push(['>=',['get','d'],since],['<=',['get','d'],until]);
    if(density)filter.push(['<=',['get','rank'],density]);
    if(st.activeBlocs.size){
      const isos=[...new Set(fc.features.map(f=>f.properties.iso))].filter(iso=>Terminal.scoped({iso}));
      filter.push(['in',['get','iso'],['literal',isos]]);
    }
    m.setFilter(layer,filter.length>1?filter:null);
  }
  function spark(label,values){
    if(!values?.length)return '<p>Series unavailable for this selection.</p>';
    const peak=Math.max(1,...values);
    const path=values.map((v,i)=>`${i?'L':'M'}${(i*300/(values.length-1)).toFixed(1)},${(52-49*v/peak).toFixed(1)}`).join('');
    return `<div class="chart"><b>${esc(label)}</b><p>${values.reduce((a,b)=>a+b,0).toLocaleString()} events · Latest month ${values[values.length-1]}</p>
      <svg viewBox="0 0 300 55" width="100%" role="img" aria-label="Monthly event counts, peak ${Math.max(...values)}">
      <path d="${path} L300 54 H0Z" fill="currentColor" opacity=".09"/><path d="${path}" stroke="currentColor" stroke-width="1.6" fill="none"/></svg></div>`;
  }
  async function detail(p){
    panel('Conflict intensity · '+p.iso,`<small>${p.c?'UCDP Candidate · Provisional':'UCDP GED · Historical'} · ${esc(p.d)} · ${esc(types[p.vt])}</small>
      <h3>${esc(p.dy)}</h3><p>${esc([p.s,p.a].filter(Boolean).join(' · ')||p.iso)} · ${esc(p.id)}</p>
      <div class="chart"><strong>Fatalities · Low / Best / High</strong><h3>${esc(p.l)} / ${esc(p.b)} / ${esc(p.h)}</h3><small>Estimates as published. ${p.l>p.b||p.b>p.h?'Reported bounds are inconsistent. ':''}Location precision varies by record.</small></div>
      <p>${esc(p.src)}</p><p class="small"><a href="https://ucdp.uu.se/downloads/" target="_blank" rel="noopener">Source: Uppsala Conflict Data Program [UCDP] GED</a> · Candidate updates</p><section id="gedChart">Loading monthly series…</section>`);
    const node=$('gedChart'), r=await read('roll'),c=r?.countries[p.iso];
    if(!node.isConnected)return;
    node.innerHTML=c?`<h3>Monthly conflict intensity</h3><small>${esc(r.start)} – ${esc(r.end)} · All event starts, including provisional records from ${esc(r.candidate_from)}. Scales vary by series.</small>${spark(p.iso,c.monthly)}${spark(p.dy,c.dyads[p.dy])}`:'Monthly series unavailable.';
  }
  function inspect(m,point){
    if(!m.getLayer(layer)||m.getLayoutProperty(layer,'visibility')==='none')return false;
    const ids=[layer,'lyr-events-verified','lyr-events-ghost','live-signals','units','ships','flights','lyr-firms'].filter(id=>m.getLayer(id));
    const hits=m.queryRenderedFeatures(point,{layers:ids});
    if(!hits.length||hits.some(f=>f.layer.id!==layer))return false;
    const rec=byId.get(String(hits[0].properties.id));
    if(!rec)return false;
    detail(rec.properties);return true;
  }
  function updateList(){
    for(const b of document.querySelectorAll('[data-violence]'))b.setAttribute('aria-pressed',String(active&&vt===+b.dataset.violence));
    const n=$('gedNote');
    if(n)n.textContent=!active?'Archive view':fc?'Sample from 2022 · '+fc.as_of+' edition · Zoom for more. Circle size reflects best fatalities.':'Loading GED + Candidate…';
    const stream=$('gedStream');
    if(!stream||!fc)return;
    const rows=fc.features.filter(f=>visible(f.properties)).slice(0,30);
    stream.innerHTML=rows.map(({properties:p})=>`<button type="button" data-ged="${esc(p.id)}"><span>${esc(p.d)} · ${esc(p.iso)} · ${p.c?'Candidate':'GED'}<small>${esc(p.dy)} · ${esc(p.b)} estimated fatalities</small></span></button>`).join('')||'<p>No matching sampled events.</p>';
  }
  function timeline(){
    if(dim()!=='military'||!$('stream')||$('gedStream')||RSIHistory.focused())return;
    $('dated')?.insertAdjacentHTML('beforebegin','<details id="gedRecent"><summary>Recent UCDP events · Inspect country and dyad</summary><div class="list" id="gedStream">Loading…</div></details>');
    loadEvents();updateList();
  }
  function mount(tab){
    const pane=$('pane');
    if(tab==='tools'&&!$('wx59')){
      pane.insertAdjacentHTML('afterbegin',`<div class="filter-pills"><button type="button" id="wx59">Marine &amp; Airfield Weather</button><button type="button" id="kev59">Cyber &amp; Infra Watch (CISA KEV)</button></div>`);
      $('wx59').onclick=weather;
      $('kev59').onclick=cyber;
    }
    if(tab==='layers'&&dim()==='military'&&!$('gedBar')){
      const group=pane.querySelector('[data-lkey="events-kinetic"]')?.closest('.layer-row');
      group?.insertAdjacentHTML('afterend',`<div class="chart" id="gedBar"><strong>UCDP · Conflict intensity</strong>
        <div class="filter-pills" role="group" aria-label="UCDP violence type">${types.map((s,i)=>`<button type="button" data-violence="${i}">${s}</button>`).join('')}</div>
        <small id="gedNote"></small><div class="filter-pills"><button type="button" id="gedFirst">Inspect latest</button><button type="button" id="gedToggle">${active?'Use archive':'Use intensity'}</button></div></div>`);
      if(group){
        $('gedFirst').onclick=()=>{
          const f=fc?.features.find(f=>visible(f.properties));
          if(f)detail(f.properties);else H.msg('No matching UCDP record');
        };
        $('gedToggle').onclick=()=>setType(vt,!active);
        loadEvents();updateList();
      }
    }
    if(tab==='overview')pane.querySelectorAll('[data-sea]').forEach(hydrate);
  }
  function setType(i,on){
    active=on;vt=i;
    if($('gedToggle'))$('gedToggle').textContent=active?'Use archive':'Use intensity';
    updateList();H.paint();
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-violence],[data-ged]');
    if(!b)return;
    if(b.dataset.violence!=null)setType(+b.dataset.violence,true);
    else if(byId.has(b.dataset.ged))detail(byId.get(b.dataset.ged).properties);
  });
  new MutationObserver(timeline).observe($('workspace'),{childList:true,subtree:true});
  mount(document.querySelector('.tabs [aria-pressed="true"]')?.dataset.tab);
  return {mount,sync,inspect,badge,records:async()=>(await read('events'))?.features||[]};
})();
