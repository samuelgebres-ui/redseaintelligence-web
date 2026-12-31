'use strict';
window.Terminal=(()=>{
  const hook=RSI_DECK_HOOK, {getState:S,getMap:map,esc}=hook, V=RSI_V2, filters=V.state;
  const $=id=>document.getElementById(id), root=document.body.dataset.root;
  const verified='verified_multi_source', live=RSILive.data;
  const main=document.querySelector('main'), stage=$('stage');
  const buttons=(key,items)=>items.map((t,i)=>`<button data-${key}="${i}">${t}</button>`).join('');
  main.insertAdjacentHTML('beforebegin',`<div class="rail" id="ops"><b id="utc"></b><span id="metrics"></span></div>
    <div class="rail" id="workbar"><div>${buttons('view',['Atlas','Graph','Table'])}</div>
    <div>${buttons('projection',['3D Globe','2D Flat'])}</div><div>${buttons('base',['Vector','Satellite'])}</div>
    <div><button id="draw">Measure</button><button id="assistant" aria-keyshortcuts="Shift+A">Assistant</button><button id="alerts">Alerts</button></div></div>`);
  $('ops').append($('pulse'));
  $('bm').hidden=true;
  main.insertAdjacentHTML('afterend','<div class="rail" id="tape"><span id="pointer"></span><span id="market"></span><div id="ticker"><span></span></div></div>');
  stage.insertAdjacentHTML('beforeend','<section id="workspace" hidden></section><section id="drawer" hidden><div class="row"><h3 id="panelName"></h3><button id="shut" aria-label="Close drawer">×</button></div><div id="bodyPanel"></div></section>');
  let globe=true, view=0, active='', cursor, meta={}, maritime={}, traffic={}, tab='All', search='', source='', order='utc', direction=-1, previous='';
  const panels={}, work=$('workspace');
  function panel(name,force=false){
    if(!force&&active===name) name='';
    active=name;
    if(!name)$('bodyPanel').replaceChildren();
    $('drawer').hidden=!name;
    const button=name==='Share map'?$('share'):name==='Live Alerts'?$('alerts'):null;
    const drawer=$('drawer');
    drawer.style.cssText='';
    if(button){
      const rect=button.getBoundingClientRect();
      drawer.style.top=rect.bottom-stage.getBoundingClientRect().top+6+'px';
      drawer.style.width='min('+(button.id==='share'?255:368)+'px,calc(100% - 20px))';
      drawer.style.right=Math.max(10,Math.min(innerWidth-drawer.offsetWidth-10,innerWidth-rect.right))+'px';
      drawer.style.maxHeight='min(56vh,490px)';
    }
    if(name){
      window.Orbital?.dismiss();
      if(innerWidth<1024) hook.toggle(false);
      $('panelName').textContent=name;
      $('bodyPanel').onclick=null;
      $('bodyPanel').replaceChildren();
      $('drawer').scrollTop=0;
      panels[name]($('bodyPanel'));
    }
    for(const [id,label] of [['assistant','RSI Command Assistant'],['alerts','Live Alerts'],['draw','Draw & Measure']]) $(id).setAttribute('aria-pressed',String(name===label));
  }
  panels['Share map']=node=>{
    const ref='https://redseaintelligence.org/map/'+location.search+location.hash;
    const day=window.RSIHistory?.bounds().until||'undated';
    const title=Scope.label()+' · '+S().dim+' map';
    const values=[['Copy Map Link',ref],['Copy Embed <iframe>','<iframe title="Red Sea Intelligence" src="'+ref.replace('/map/','/embed/').replace(/&/g,'&amp;')+'" width="100%" height="560" loading="lazy"></iframe>'],['Copy Legal Citation','Red Sea Intelligence, '+title+', '+day+' UTC, '+ref],['Copy APA Citation','Red Sea Intelligence. ('+day+'). '+title+' [Interactive map]. '+ref]];
    node.classList.remove('list');
    for(const [label,value] of values){
      const b=document.createElement('button');b.type='button';b.textContent=label;b.style.width='100%';
      b.onclick=async()=>{try{await navigator.clipboard.writeText(value);hook.msg('Copied!')}catch{window.prompt('Copy selection',value)}};
      node.append(b);
    }
  };
  $('share').onclick=()=>panel('Share map');
  document.addEventListener('pointerdown',e=>{
    if(e.target.closest('#drawer,.maplibregl-popup,#inspector,dialog'))return;
    if(active&&!e.target.closest('#share,#alerts,#assistant,#draw')&&active!=='Draw & Measure')panel('');
    if(!e.target.closest('#map'))hook.clearInspection();
  });
  $('shut').onclick=()=>panel('');
  $('alerts').onclick=()=>panel('Live Alerts');
  $('layers').addEventListener('click',()=>panel(''));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')) panel('');});
  const toggle=(key,n)=>document.querySelectorAll('[data-'+key+']').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
  function project(m){
    if(!m||m!==map()||m.isMoving()||!m.getSource('terrarium-dem')) return;
    const orbital=globe&&m.getZoom()<5.5;
    const terrain=globe&&!orbital&&(m.getPitch()>0||m.getZoom()>=5.5);
    if(!terrain&&m.getTerrain())m.setTerrain(null);
    const type=globe?'globe':'mercator';
    if(m.getProjection()?.type!==type)m.setProjection({type});
    if(terrain&&!m.getTerrain())m.setTerrain({source:'terrarium-dem',exaggeration:1.8});
    toggle('projection',globe?0:1);
  }
  function install(m){
    cursor=null;
    project(m);
    m.on('moveend',()=>{if(m===map())requestAnimationFrame(()=>project(m))});
    m.on('mousemove',e=>{cursor=e.lngLat;coords()});
    m.on('mouseout',()=>{cursor=null});
    window.ArcLayers?.restore(m);
    window.RSIDraw?.restore(m);
    window.RSIHistory?.install(m);
    changed();
  }
  function coords(){
    const m=map(); if(!m)return;
    const c=cursor||m.getCenter();
    $('pointer').textContent=`COORDS ${c.lat.toFixed(3)}, ${c.lng.toFixed(3)} · z${m.getZoom().toFixed(1)} · ${globe&&m.getZoom()<5.5?'GLOBE':m.getPitch()?'3D':'2D'}`;
  }
  $('workbar').addEventListener('click',e=>{
    const d=e.target.dataset;
    if(d.view!=null){panel('');show(+d.view===2?3:+d.view)}
    if(d.projection!=null){
      show(0);globe=d.projection==='0';
      const m=map();
      if(!globe)m?.easeTo({pitch:0,bearing:0});
      else if(m?.getZoom()>=5.5)m.easeTo({zoom:1.7,pitch:0});
      project(m);
    }
    if(d.base!=null){
      show(0);
      $('bm').value=[document.documentElement.dataset.theme==='light'?'harbor_paper':'obsidian_dark','esri_satellite','topo_terrain'][+d.base];
      $('bm').onchange();toggle('base',+d.base);
    }
  });
  function scopeKey(){return JSON.stringify([S().r,S().dim,[...filters.activeBlocs],filters.showCaution,filters.milFilter,filters.controlMode,window.Orbital?.leads().length,window.RSIHistory?.key()])}
  function members(){
    return new Set((filters.manifest?.blocs||[]).filter(b=>filters.activeBlocs.has(b.id)).flatMap(b=>b.members));
  }
  function inside(x,y){return Scope.within([x,y])}
  function inScope(iso,xy){
    if(iso&&Scope.views.macro39[0].includes(iso))return Scope.has(iso);
    return xy?inside(...xy):Scope.id()==='macro39';
  }
  function accept(f){
    const p=f.properties;
    return inScope(p.country_iso,f.geometry.coordinates)&&(!filters.activeBlocs.size||members().has(p.country_iso))&&(filters.showCaution||p.status===verified||p.corroboration_status===verified||p.corroboration_status==='historical_ged');
  }
  function graphScope(){
    const countries=Scope.countries();
    return {countries:[...countries].filter(c=>!filters.activeBlocs.size||members().has(c)),dim:S().dim,verified:!filters.showCaution,theme:document.documentElement.dataset.theme};
  }
  function ledger(all=false){
    return V.getAllEvents(all).filter(e=>!e.is_training_example&&e.public_display!==0).map(e=>({
      id:e.record_id,utc:e.timestamp_utc||e.event_date_utc,category:e.event_category,iso:e.country_iso,summary:e.summary,
      status:e.corroboration_status,sources:meta.citations?.[e.record_id]?.map(s=>s.publisher).join(', ')||e.source_type,
      severity:e.severity,type:e.source_type,location:e.location_name,xy:[e.lon,e.lat],claim:e.claim_text,facts:e.verified_facts,kind:/maritime|port/.test(e.event_category)?'Maritime':/clash|deployment|strike|airlift|attack|convoy|shelling|explosion|troop/.test(e.event_category)?'Kinetic':'Regional',kinetic:RSILive.subtype(e)
    }));
  }
  function records(all=false){
    const ports=(maritime.ports||[]).map(p=>({id:p.port_id||p.id,utc:maritime.as_of_utc||maritime.generated_at,category:'port_status',iso:p.country_iso||p.iso3||'',summary:(p.name||p.port_name||p.port_id||'Port')+' · '+(p.status||p.operational_status||'Monitored'),status:p.corroboration_status||'single_source_unverified',type:'primary_official',sources:maritime.source||'IMF PortWatch',kind:'Maritime',xy:[p.lon,p.lat],facts:p.note||p.summary||''}));
    const wire=RSILive.wire().map((p,i)=>({dim:p.dim,id:p.record_id||'WIRE-'+i,utc:p.timestamp_utc||p.published_at||p.published||live['rapid-wire.json']?.as_of,category:'wire',iso:p.country_iso||'',summary:Scope.clean(p.title||p.summary||'Live Wire Signal'),status:p.corroboration_status||p.status||'single_source_unverified',sources:p.source||p.url||'Rapid wire',severity:p.severity,type:p.source_type||(p.status==='independent_wire'?'independent_wire':'caution'),kind:'Wire',xy:p.lon!=null&&p.lat!=null?[p.lon,p.lat]:null,claim:p.claim_text,facts:p.verified_facts}));
    const feed=live['live-signals.geojson']?.features||[];
    const thermal=feed.some(f=>f.properties.signal_kind==='firms_thermal')?[]:filters.cache['geo/firms.geojson']?.features||[];
    const signals=[...feed,...thermal].map(({properties:p,geometry})=>({
      id:p.record_id,utc:p.observed||p.date,category:p.signal_kind,iso:p.country_iso,summary:Scope.clean(p.headline||p.name),
      status:p.corroboration_status,sources:p.source,kind:'Signal',dim:p.dim,xy:geometry.coordinates,kinetic:RSILive.subtype(p),claim:p.detail
    }));
    const leads=filters.showCaution&&filters.controlMode==='defacto'?(window.Orbital?.leads()||[]).map(({properties:p,geometry:g},i)=>({
        id:'OSINT-'+i,utc:p.as_of_utc,category:'Attributed OSINT',iso:p.country_iso,summary:p.name,status:p.corroboration_status,sources:p.source_credit,kind:'Signal',dim:'military',xy:g.coordinates,claim:p.description,kinetic:RSILive.subtype(p)
      })):[];
    return chronological([...ledger(all),...ports,...wire,...signals,...leads]);
  }
  function chronological(list){
    return list.filter(r=>Number.isFinite(Date.parse(r.utc))).map(r=>({...r,utc:new Date(r.utc).toISOString()}))
      .sort((a,b)=>b.utc.localeCompare(a.utc));
  }
  function timeline(all=false){
    const list=all?records(true).filter(r=>scoped(r)&&dimension(r,true)):rows();
    if(S().dim==='military'&&(all||!window.RSIHistory?.focused()&&filters.milFilter==='all')){
      for(const {properties:p,geometry} of RSILive.ged()){
        if(!all&&!window.RSIHistory?.overlaps(p.date,p.end))continue;
        const r={id:p.record_id,utc:p.date,category:'UCDP',iso:p.country_iso,xy:geometry.coordinates,kind:'UCDP',
          status:p.candidate?'provisional':'external_dataset',sources:p.source,summary:p.name};
        if(scoped(r))list.push(r);
      }
    }
    return chronological(list);
  }
  function scoped(r){
    return (r.track||inScope(r.iso,r.xy))&&(!filters.activeBlocs.size||members().has(r.iso))&&(filters.showCaution||r.status===verified||r.status==='external_dataset');
  }
  function dimension(r,all=false){
    if(!all&&window.RSIHistory?.focused())return r.id.startsWith('RSI-')&&r.kind!=='Wire';
    if(!all&&window.RSIHistory&&!window.RSIHistory.overlaps(String(r.utc).slice(0,10)))return false;
    if(r.kind==='Wire')return !r.dim||r.dim===S().dim;
    if(r.kind==='Signal')return r.dim===S().dim&&(r.dim!=='military'||filters.milFilter==='all'||r.kinetic===filters.milFilter);
    switch(S().dim){
      case 'military':return ['Kinetic','Maritime'].includes(r.kind)&&(filters.milFilter==='all'||r.kinetic===filters.milFilter);
      case 'economic':return r.kind==='Maritime'||/finance|airlift/.test(r.category);
      case 'political':return /diplomatic|sanctions|border|disinformation/.test(r.category);
      default:return /displacement|humanitarian|clash|strike|disinformation/.test(r.category);
    }
  }
  const rows=()=>records().filter(r=>scoped(r)&&dimension(r));
  function allowed(){return ledger().filter(r=>scoped(r)&&dimension(r)&&
    /armed_clash|attack|strike|deployment|convoy|shelling|explosion|troop|maritime_incident|aviation_airlift/.test(r.category)).map(r=>r.id)}
  function visible(){
    const m=map(); if(!m)return [];
    return rows().filter(r=>r.xy&&m.getBounds().contains(r.xy)&&m.getCanvas().clientWidth>0).filter(r=>{
      const p=m.project(r.xy);return p.x>=0&&p.y>=0&&p.x<m.getCanvas().clientWidth&&p.y<m.getCanvas().clientHeight;
    });
  }
  function trackMode(id){
    const data=live[id+'-live.geojson'];
    if(!data)return 'unavailable';
    if(data.mode==='live'&&Date.now()-Date.parse(data.generated_at)>2400000)return 'stale snapshot';
    return data.mode==='baseline_snapshot'?'examples':data.mode;
  }
  function digest(){
    const list=visible(), events=list.filter(r=>r.id.startsWith('RSI-')), m=map();
    const counts=['ships','flights'].map(id=>m?.getLayer(id)?m.queryRenderedFeatures({layers:[id]}).length:0);
    const latest=[...list.map(r=>r.utc),...['ships','flights'].flatMap(id=>m?.getLayer(id)?m.queryRenderedFeatures({layers:[id]}).map(f=>f.properties.observed):[])].filter(Boolean).sort().pop();
    return [S().dim.toUpperCase()+' · '+S().r.replace(/_/g,' '),
      events.filter(r=>r.status===verified).length+' verified events · '+events.filter(r=>r.status!==verified).length+' other reports',
      counts[0]+' ships ('+trackMode('ships')+') · '+counts[1]+' aircraft ('+trackMode('flights')+')',
      'Ports · '+(list.filter(r=>r.category==='port_status').map(r=>r.summary.split(' · ')[0]).join(', ')||'none'),
      'Latest UTC · '+(latest||'unavailable'),
      ...events.slice(0,1).map(r=>r.id+' · '+r.sources+'\nVerified facts · '+(r.facts||'None recorded')+'\nClaim · '+(r.claim||'None recorded'))].join('\n');
  }
  function comparison(){
    if(!traffic.suez)return 'PortWatch unavailable';
    return [['Suez','suez','suez'],['Cape','cape_of_good_hope','cape_of_good_hope']].map(([name,key,b])=>{
      const a=traffic[key],mean=a.reduce((s,r)=>s+r.n_total,0)/a.length;
      const change=(mean/traffic.baselines_2023[b].ships_per_day-1)*100;
      return name+' '+(change>0?'+':'')+change.toFixed(1)+'%';
    }).join(' · ')+' vs 2023';
  }
  function download(name,text,type){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([text],{type}));link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  function jump(r){
    show(0);panel('');
    hook.clearInspection();
    if(r.xy)hook.flyTo(...r.xy,7,0);
    else if(Scope.center(r.iso))hook.flyTo(...Scope.center(r.iso),4.5,0);
    $('dt').textContent=r.summary;
    $('modal').innerHTML=`<p class="mono">${esc(r.utc)} · ${esc(r.status)}</p><h3>Verified facts</h3><p>${esc(r.facts||'None recorded')}</p><h3>Claim</h3><p>${esc(r.claim||'None recorded')}</p><small>${esc(r.sources)}</small>`+
      (meta.citations?.[r.id]||[]).filter(s=>/^https:\/\//.test(s.url)).map(s=>`<p><a target="_blank" rel="noopener" href="${esc(s.url)}">${esc(s.publisher)} ↗</a></p>`).join('');
    $('dialog').showModal();
  }
  const rowHtml=(r,i)=>`<button class="notice" data-row="${i}"><small style="color:var(${r.status===verified?'--t':'--ox'})">● ${esc(r.status)} · ${esc(r.utc)}</small><br>${esc(r.summary)}<br><small>${esc(r.sources)} · ${esc(r.location||r.iso)}</small></button>`;
  const columns=['id','utc','category','iso','summary','status','sources'];
  function show(n){
    if(n!==view)hook.clearInspection();
    view=n;toggle('view',Math.min(2,n));work.hidden=!n;work.replaceChildren();
    if(!n)return;
    panel('');
    if(innerWidth<1024)hook.toggle(false);
    const list=n===2?timeline():n!==3?[]:timeline().sort((a,b)=>direction*String(a[order]).localeCompare(String(b[order]),'en',{numeric:true}));
    work.innerHTML=`<div class="row"><h2>${['','Graph','Timeline','Table'][n]}</h2><button id="verified" aria-pressed="${!filters.showCaution}">Verified only</button></div><p class="mono">${esc(S().dim)} · ${esc(S().r)} · ${esc([...filters.activeBlocs].join(', ')||'All blocs')}</p>`;
    if(n>=2){
      work.querySelector('h2').outerHTML='<div><button id="asTable" aria-pressed="'+(n===3)+'">Table</button> <button id="asFeed" aria-pressed="'+(n===2)+'">Feed</button></div>';
      $('asTable').onclick=()=>show(3);$('asFeed').onclick=()=>show(2);
    }
    $('verified').onclick=()=>{filters.showCaution=!filters.showCaution;hook.render()};
    if(n===1){work.insertAdjacentHTML('beforeend',`<iframe title="Filtered constellation" src="${root}web/graph.html"></iframe>`);return}
    if(n===2){
      work.insertAdjacentHTML('beforeend','<label>Stream <select id="stream"><option value="">Dimension + regional wire</option><option value="local">Dimension only</option></select></label><div id="dated"></div>');
      const stream=$('stream');
      for(const source of new Set(list.map(r=>r.sources).filter(Boolean)))stream.add(new Option(source,source));
      function display(limit=100){
        let day='',html='',shown=0;
        for(const [i,r] of list.entries()){
          if(stream.value==='local'?r.kind==='Wire'&&r.dim!==S().dim:stream.value&&r.sources!==stream.value)continue;
          if(++shown>limit){html+='<button id="moreRows">Show more</button>';break}
          const date=String(r.utc).slice(0,10);
          if(day!==date){html+='<h3>'+esc(date)+' UTC</h3>';day=date}
          html+=rowHtml(r,i);
        }
        $('dated').innerHTML=html;
        if($('moreRows'))$('moreRows').onclick=()=>display(limit+100);
      }
      stream.onchange=()=>display();
      display();
    }else{
      work.insertAdjacentHTML('beforeend',`<p><button id="csv">Export CSV</button> <button id="geo">Export GeoJSON</button> · ${list.length} records</p><input type="search" id="archiveQuery" placeholder="Search all dates" aria-label="Search all dates"><button id="prevPage">Previous</button> <span id="pageCount"></span> <button id="nextPage">Next</button><table><thead><tr>${['ID','UTC Date','Category','Country/ISO','Summary','Corroboration Status','Sources'].map((k,i)=>`<th><button data-sort="${i}">${k}</button></th>`).join('')}</tr></thead><tbody></tbody></table>`);
      let offset=0,matches;
      function page(){
        work.querySelector('tbody').innerHTML=`${matches.slice(offset,offset+100).map(({r,i})=>'<tr>'+columns.map(k=>'<td>'+(k==='id'?`<button data-row="${i}">${esc(r[k])}</button>`:esc(r[k]))+'</td>').join('')+'</tr>').join('')}`;
        $('pageCount').textContent=(matches.length?offset+1:0)+'–'+Math.min(offset+100,matches.length)+' / '+matches.length;
        $('prevPage').disabled=!offset;$('nextPage').disabled=offset+100>=matches.length;
      }
      $('archiveQuery').oninput=e=>{
        const q=e.target.value.trim().toLowerCase();offset=0;
        matches=list.map((r,i)=>({r,i})).filter(({r})=>!q||columns.some(k=>String(r[k]??'').toLowerCase().includes(q)));page();
      };
      $('prevPage').onclick=()=>{offset-=100;page()};
      $('nextPage').onclick=()=>{offset+=100;page()};
      $('archiveQuery').dispatchEvent(new Event('input'));
      $('geo').onclick=()=>download('rsi.geojson',JSON.stringify({type:'FeatureCollection',features:list.map(({xy,...properties})=>({type:'Feature',geometry:xy?{type:'Point',coordinates:xy}:null,properties}))}),'application/geo+json');
      const quote=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,"'$&").replace(/"/g,'""')+'"';
      $('csv').onclick=()=>download('rsi.csv',[columns.join(','),...list.map(r=>columns.map(k=>quote(r[k])).join(','))].join('\r\n'),'text/csv');
    }
    if(!list.length)work.insertAdjacentHTML('beforeend','<p>No records match these filters.</p>');
    work.onclick=e=>{
      const d=e.target.closest('button')?.dataset;
      if(d?.row!=null)jump(list[d.row]);
      if(d?.sort!=null){const k=columns[d.sort];direction=order===k?-direction:1;order=k;show(3)}
    };
  }
  function feeds(){
    return [...Object.entries(live).filter(([k])=>['rapid-wire.json','ships-live.geojson','flights-live.geojson','live-signals.geojson'].includes(k)).map(([k,v])=>[k.split('.')[0],['unavailable','baseline_snapshot'].includes(v.mode)?null:v.generated_at]),['Reviewed ledger',filters.cache['events.geojson']?.as_of_utc],['OSINT edition',window.Orbital?.leads().map(f=>f.properties.as_of_utc).sort().pop()]].map(([name,date])=>({name,date,age:Math.floor((Date.now()-Date.parse(date))/60000)}));
  }
  function alerts(node){
    const kinds=['All','Wire','Signal','Kinetic','Feeds'], stats=['Severe','Signal','Kinetic','Wire'];
    const classes={'':'All Sources',primary_official:'Primary Official / Maritime (UKMTO/MARAD/UN)',independent_wire:"Independent Wire (Reuters/AP/Lloyd’s List)",regional_press:'Regional Press',technical_telemetry:'Technical Telemetry (AIS/ADS-B/FIRMS/Sentinel-2)',caution:'Treat With Caution (Single-Source Unverified)'};
    node.innerHTML=`<p class="mono" id="health"></p><div id="tiles"></div><div class="filter-pills">${buttons('tabalert',kinds)}</div><input type="search" id="queryAlerts" placeholder="Headline or location" aria-label="Search alerts"><select id="classAlert" aria-label="Source class">${Object.entries(classes).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><div id="notices"></div>`;
    function update(){
      const health=feeds(),fresh=health.filter(f=>f.date&&f.age>=0&&f.age<=40);
      $('health').textContent=fresh.length+'/'+health.length+' SOURCES LIVE · 40 min · '+(window.RSIHistory?.bounds().until||'')+' UTC · '+(filters.showCaution?'Includes attributed reports':'Verified only');
      const all=rows().filter(r=>(!source||(source==='caution'?r.status==='single_source_unverified':r.type===source))&&[r.summary,r.location,r.iso,r.sources].join(' ').toLowerCase().includes(search.toLowerCase()));
      const end=Math.min(Date.now(),Date.parse(RSIHistory.bounds().until)+86400000-1);
      const count=n=>all.filter(r=>Date.parse(r.utc)>end-n*86400000&&Date.parse(r.utc)<=end).length;
      $('health').textContent+=' · 24H '+count(1)+' · 7D '+count(7);
      const match=(r,k)=>k==='All'||r.kind===k||(k==='Severe'&&r.severity==='severe');
      $('tiles').innerHTML=stats.map(k=>`<button data-stat="${k}" aria-pressed="${tab===k}">${k}<br><strong>${all.filter(r=>match(r,k)).length}</strong></button>`).join('');
      toggle('tabalert',kinds.indexOf(tab));
      const list=all.filter(r=>match(r,tab));
      $('notices').innerHTML=tab==='Feeds'?health.map(f=>`<p>${f.name} · ${esc(f.date||'Unavailable')}</p>`).join(''):list.map(rowHtml).join('')||'<p>No matching alerts.</p>';
      $('notices').onclick=e=>{const b=e.target.closest('[data-row]');if(b)jump(list[b.dataset.row])};
    }
    $('queryAlerts').value=search;$('classAlert').value=source;
    $('queryAlerts').oninput=e=>{search=e.target.value;update()};
    $('classAlert').onchange=e=>{source=e.target.value;update()};
    node.onclick=e=>{const d=e.target.closest('button')?.dataset;if(d?.stat||d?.tabalert!=null){tab=d.stat||kinds[d.tabalert];update()}};
    update();
  }
  panels['Live Alerts']=alerts;
  function changed(){
    toggle('base',S().bm==='topo_terrain'?2:S().bm==='esri_satellite'?1:0);
    window.RSIHistory?.sync();
    const k=scopeKey();
    if(k!==previous){
      previous=k;
      if(view)show(view);
      if(active==='Live Alerts')panel(active,true);
    }
  }
  async function refresh(){
    await Promise.all(['data/v1/terminal.json','snapshots/maritime/status.json','snapshots/maritime/portwatch-tonnage.json','snapshots/events.geojson'].map(async (path,i)=>{
      try{
        const pathR2='https://data.redseaintelligence.org/v1/'+path.slice('snapshots/'.length);
        let res;
        if(i>0&&location.hostname.endsWith('redseaintelligence.org')){
          try{res=await fetch(pathR2,{cache:'no-cache'})}catch{}
        }
        if(!res?.ok)res=await fetch(root+path,{cache:'no-cache'});
        if(!res.ok)return;
        const obj=await res.json();
        if(i===0)meta=obj;
        if(i===1)maritime=obj;
        if(i===2)traffic=obj;
        if(i===3&&!V.acceptLedger(obj)){
          const fallback=await fetch(root+path,{cache:'no-cache'});
          if(fallback.ok)V.acceptLedger(await fallback.json());
        }
      }catch{}
    }));
    try{
      const ledger=await fetch(root+'data/v1/events.geojson',{cache:'no-store'});
      if(ledger.ok)V.acceptLedger(await ledger.json());
    }catch{}
    $('market').innerHTML=esc(comparison())+(meta.brent?` · <a href="${esc(meta.brent.url)}" target="_blank" rel="noopener">Brent $${esc(meta.brent.usd)} · ${esc(meta.brent.date)}</a>`:'');
    if(meta.scfi)$('market').insertAdjacentHTML('beforeend',` · <a href="${esc(meta.scfi.url)}" target="_blank" rel="noopener">SCFI ${esc(meta.scfi.points)} · ${esc(meta.scfi.date)}</a>`);
    $('ticker').firstChild.textContent=records().filter(r=>r.status===verified&&r.category!=='port_status').map(r=>String(r.utc).slice(0,10)+' · '+r.summary).join('　 /　 ');
    previous='';window.RSIHistory?.refresh(maritime.latest_complete_utc_day);changed();tick();
  }
  function tick(){
    $('utc').textContent='ZULU '+new Date().toISOString().slice(11,19)+'Z';
    const tracks=['ships-live.geojson','flights-live.geojson','tactical-units.geojson'].map(k=>live[k]);
    const eligible=RSILive.flightFilter(S().dim);
    const total=tracks.reduce((a,j,i)=>{
      const enabled=V.isLayerVisible(S().dim,['vessels','flights','orbat-bases'][i],S().dim);
      return a+(enabled&&j?.mode!=='baseline_snapshot'?j?.features.filter(f=>(i===2?accept(f):RSILive.trackVisible(f))&&(i!==1||eligible(f.properties))).length||0:0);
    },0);
    const socExtra = S().dim === 'sociological'
      ? (filters.cache['geo/sociological-refugees.geojson']?.features?.length || 0) + (live['live-signals.geojson']?.features?.filter(f => f.properties.dim === 'sociological')?.length || 0)
      : 0;
    const stamp=RSILive.newest();
    const layers=(filters.manifest?.layers||[]).filter(l=>V.isLayerVisible(l.dim,l.id,S().dim)).length;
    const latestDay=stamp?new Date(stamp).toISOString().slice(0,10):'—';
    $('metrics').textContent=`STATUS: ${RSILive.health()}　 ACTIVE LAYERS: ${layers+(window.ArcLayers?.size()||0)}　 TRACKED ENTITIES: ${total+socExtra}　 LATEST COMPLETE DAY: ${latestDay} UTC`;
    coords();
  }
  window.addEventListener('rsi:telemetry',()=>{tick();hook.render();refresh()});
  window.addEventListener('rsi:themechange',()=>{if(view===1)show(1)});
  setInterval(tick,1000);tick();refresh();show(0);changed();toggle('projection',0);
  return {rows,install,project,scoped,inside,scopeKey,accept,graphScope,allowed,changed,download,panels,panel,show,visible,digest,comparison,verified,meta:()=>meta,alerts:()=>{tab='Maritime';search='';source='';panel('Live Alerts',true)}};
})();
