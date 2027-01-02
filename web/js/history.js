'use strict';
window.RSIHistory=(()=>{
  const H=RSI_DECK_HOOK,V=RSI_V2,T=Terminal, $=id=>document.getElementById(id), {esc}=H;
  const state=H.getState, military=()=>state().dim==='military', params=new URLSearchParams(location.search);
  const first='2019-01-01', day=86400000, iso=n=>new Date(n).toISOString().slice(0,10);
  const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  let last=iso(Date.now());const valid=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&s>=first&&s<=last&&Number.isFinite(Date.parse(s))&&iso(Date.parse(s))===s;
  let end=valid(params.get('date'))?params.get('date'):'', start=end&&valid(params.get('from'))&&params.get('from')<=end?params.get('from'):'';
  let focus=military()&&params.get('focus')==='strikes',weapon='',latest='',ged=null,areas={},previous='',serial=0,installed;
  const title='Strikes Analytics',focused=()=>military()&&focus;
  const windows={'24h':'24H','7d':'7D','30d':'30D','90d':'90D',all:'ALL'};
  let win=[...Object.keys(windows),'live'].includes(params.get('win'))?params.get('win'):end?'24h':'30d';
  function bounds(){
    const until=end||iso(Date.now()),days=win==='24h'||win==='live'?1:parseInt(win,10);
    return {until,since:start||(win==='all'?'':iso(Date.parse(until)-(days-1)*day))};
  }
  function fmtDay(s,withYear=true){
    if(!s||s.length<10)return '';
    const y=s.slice(0,4), m=parseInt(s.slice(5,7),10)-1, d=parseInt(s.slice(8,10),10);
    if(m<0||m>11||!d)return s;
    return MONTHS[m]+' '+d+(withYear?', '+y:'');
  }
  function formatRange(){
    const r=bounds();
    if(!end&&!start){
      if(win==='live')return 'LIVE · Past 1H UTC';
      if(win==='all')return 'ALL · 2019 – '+fmtDay(r.until,true)+' UTC';
      return 'LIVE · Last '+windows[win]+' ('+fmtDay(r.since,r.since.slice(0,4)!==r.until.slice(0,4))+' – '+fmtDay(r.until,true)+' UTC)';
    }
    if(start)return fmtDay(r.since,r.since.slice(0,4)!==r.until.slice(0,4))+' – '+fmtDay(r.until,true)+' UTC';
    if(win==='all')return '2019 – '+fmtDay(r.until,true)+' UTC';
    return fmtDay(r.since,r.since.slice(0,4)!==r.until.slice(0,4))+' – '+fmtDay(r.until,true)+' UTC';
  }
  const key=()=>[win,end||iso(Date.now()),start,focus,weapon,serial].join('/');
  let range=bounds();
  function overlaps(a,b){
    if(!a||typeof a!=='string')return false;
    if(!end&&!start&&(win==='24h'||win==='live')&&a.length>10){
      const now=Date.now();
      return Date.parse(a)<=now&&Date.parse(b||a)>=now-(win==='live'?3600000:86400000);
    }
    return a.slice(0,10)<=range.until&&String(b||a).slice(0,10)>=range.since;
  }
  const weapons=['UCAV / Drone','Airstrike','Artillery / Missile','Loitering Munition','Air / UAV unspecified'];
  function classify(e){
    const k=e.kinetic_type;
    if(!['air_drone_strike','armed_clash','airstrike','drone_strike','missile_strike','artillery_strike','loitering_munition'].includes(e.event_category))return '';
    if(![T.verified,'authenticated_claim_uncorroborated','single_source_unverified'].includes(e.corroboration_status))return '';
    if(k==='artillery_missile')return weapons[2];
    if(k==='loitering_munition'||e.event_category==='loitering_munition')return weapons[3];
    if(['ucav','drone','drone_strike'].includes(k)||e.event_category==='drone_strike')return weapons[0];
    if(k==='airstrike'||e.event_category==='airstrike')return weapons[1];
    if(k==='airstrike_uav'&&(e.event_category==='air_drone_strike'||/\bstrike\b/i.test(e.summary)))return weapons[4];
    return '';
  }
  const include=e=>overlaps(e.timestamp_utc||e.event_date_utc)&&(!focused()||!!classify(e)&&(!weapon||classify(e)===weapon));
  const scoped=e=>T.scoped({xy:[e.lon,e.lat],iso:e.country_iso,status:e.corroboration_status});
  const strikes=()=>V.getAllEvents().filter(e=>e.public_display!==0&&!e.is_training_example&&classify(e)&&scoped(e));
  const fc=features=>({type:'FeatureCollection',features});
  const point=(coordinates,properties)=>({type:'Feature',geometry:{type:'Point',coordinates},properties:RSILive.ranked(properties)});
  const bar=document.createElement('div');
  bar.className='rail';bar.id='dates';
  bar.innerHTML=`<div id="modes" role="group" aria-label="Strikes Mode"><button id="normal">All Military</button><button id="strikeMode">Strikes</button></div>
    <div id="timePills" role="group" aria-label="Time Window"><button id="latestDay" title="Live feed · past hour UTC">LIVE</button><div class="filter-pills" id="windows">${Object.entries(windows).map(([k,v])=>`<button data-win="${k}" title="${k==='all'?'All-Time (2019–present)':v+' UTC window'}">${v}</button>`).join('')}</div></div>
    <div id="timeScrubWrap"><span id="timeRangeStamp" class="mono" aria-live="polite"></span><input type="range" min="0" max="${(Date.parse(last)-Date.parse(first))/day}" aria-label="Date snapshot" id="snapshot"></div>
    <div id="dateInputs"><label><span>From</span><input type="date" min="${first}" max="${last}" id="fromDay" aria-label="From UTC date"></label><label><span>To</span><input type="date" min="${first}" max="${last}" id="toDay" aria-label="To UTC date"></label></div>
    <button id="gedInfo" title="UCDP Historical Conflict Archive">UCDP</button>`;
  $('tape').before(bar);
  $('windows').onclick=e=>{
    const b=e.target.closest('button[data-win]');
    if(b){win=b.dataset.win;start='';apply();}
  };
  function write(){
    range=bounds();
    const url=new URL(location.href);
    for(const [k,v] of Object.entries({win,date:end,from:start,focus:focused()?'strikes':''})){
      if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);
    }
    if(location.href!==url.href) history.replaceState(null,'',url);
  }
  function apply(){
    if(state().id&&!V.findEvent(state().id))H.clearEvent();
    write();H.render();
  }
  $('normal').onclick=()=>{focus=false;weapon='';T.panel('');apply()};
  $('strikeMode').onclick=()=>{
    if(focused()){T.panel(title);return}
    focus=true;V.state.milFilter='all';apply();T.panel(title,true);
  };
  $('latestDay').onclick=()=>{start=end='';win='live';apply()};
  $('fromDay').onchange=e=>{
    start=valid(e.target.value)?e.target.value:'';
    if(start&&!end)end=last;
    if(start>end)end=start;
    apply();
  };
  function setDate(v){end=valid(v)?v:'';start='';apply()}
  $('toDay').onchange=e=>setDate(e.target.value);
  let frame=0, scrubTimer=0, pendingDate=null;
  function commitScrub(){
    if(scrubTimer){clearTimeout(scrubTimer);scrubTimer=0;}
    if(pendingDate!==null){
      const d=pendingDate;pendingDate=null;
      setDate(d);
    }
  }
  $('snapshot').oninput=e=>{
    const date=iso(Date.parse(first)+day*Number(e.target.value));
    pendingDate=date;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      end=valid(date)?date:'';start='';range=bounds();
      const stamp=$('timeRangeStamp');
      if(stamp)stamp.textContent=formatRange();
      const toEl=$('toDay');
      if(toEl)toEl.value=end||last;
      $('snapshot').setAttribute('aria-valuetext',end?end+' UTC':'Live · today UTC');
    });
    clearTimeout(scrubTimer);
    scrubTimer=setTimeout(commitScrub,120);
  };
  $('snapshot').onchange=commitScrub;
  $('snapshot').addEventListener('pointerup',commitScrub);
  $('snapshot').addEventListener('keyup',commitScrub);
  function selectedGED(){
    return (ged||[]).filter(r=>(!r.candidate||V.state.showCaution)&&overlaps(r.start,r.end)&&T.scoped({xy:r.xy,iso:r.iso,status:'external_dataset'}));
  }
  const totals=rows=>rows.filter(r=>!r.candidate).length.toLocaleString('en-US')+' GED · '+rows.filter(r=>r.candidate).length.toLocaleString('en-US')+' provisional';
  const source='<a href="https://ucdp.uu.se/downloads/">Uppsala Conflict Data Program (UCDP)</a> · GED 26.1, 2019–2025 · Candidate releases through October 2026.';
  T.panels['UCDP history']=node=>{
    node.innerHTML=`<p>${source}</p><p>${ged?totals(selectedGED()):'History unavailable'} in this theater and date window.</p>
    <p>Choose a date or range in All Military to see historical points. Diamond markers show historical violence. Select a marker to check whether the entry is provisional. Dates use UTC. Enable Ghost to include provisional records.</p>
    <p>Location precision varies. A point inside a current district does not establish historical control or the weapon used.</p>
    <a href="/data/v1/events/ucdp-horn-backbone.json" download>Download regional JSON ↗</a>`;
  };
  $('gedInfo').onclick=()=>T.panel('UCDP history');
  function exportData(list,geo){
    const keys=['record_id','event_date_utc','country_iso','admin1','ADM3_PCODE','platform','corroboration_status','uncertainty_radius_km','summary','lon','lat'];
    const rows=list.map(e=>({...e,ADM3_PCODE:e.ADM3_PCODE||areas[e.record_id]?.code||null,platform:classify(e)}));
    if(geo)return T.download('strikes.geojson',JSON.stringify(fc(rows.map(e=>point([e.lon,e.lat],{...e,sub_type:RSILive.subtype(e)})))),'application/geo+json');
    const quote=v=>'"'+String(v??'').replace(/^[=+@-](?=\D)/,"'$&").replace(/"/g,'""')+'"';
    T.download('strikes.csv',[keys.join(','),...rows.map(e=>keys.map(k=>quote(e[k])).join(','))].join('\r\n'),'text/csv');
  }
  T.panels[title]=node=>{
    const list=strikes(),counts=new Map();
    for(const e of list){
      const region=[e.country_iso,e.admin1,e.woreda||areas[e.record_id]?.name||e.ADM3_PCODE].filter(Boolean).join(' · ');
      counts.set(region,(counts.get(region)||0)+1);
    }
    const verified=list.filter(e=>e.corroboration_status===T.verified).length;
    node.innerHTML=`<p class="eyebrow">RSI ledger · ${end?(start?start+' – ':'')+end:'Latest snapshot'}</p>
      <div class="row"><strong class="big">${list.length}</strong> Total logged strikes</div>
      <p>${verified} verified · ${list.length-verified} claim${list.length-verified===1?"":"s"}</p>
      <label>Platform / weapon<select id="weapon"><option value="">All platforms</option>${weapons.map(w=>'<option>'+w+'</option>').join('')}</select></label>
      <p class="eyebrow">Region / woreda</p>${Array.from(counts,([k,v])=>'<div class="teleRow">'+esc(k)+'<strong>'+v+'</strong></div>').join('')||'No matching strikes in this scope.'}
      <p>Solid icons mark verified events. Dashed rings mark claims. A verified event can still have an unidentified platform.</p>
      <div class="actions"><button id="strikeCsv">Export Strikes CSV</button><button id="strikeGeo">Export Strikes GeoJSON</button></div>
      <p><a href="/map/?dim=military&amp;focus=strikes">Strikes permalink ↗</a> · <a href="/map/?dim=military&amp;focus=strikes&amp;r=macro39">45-country view</a></p>
      ${list.map(e=>`<button class="notice" data-go="e:${esc(e.record_id)}"><small>${e.event_date_utc} · ${esc(e.corroboration_status)}</small><br>${esc(e.summary)}</button>`).join('')}`;
    $('weapon').value=weapon;
    $('weapon').onchange=e=>{weapon=e.target.value;apply()};
    $('strikeCsv').onclick=()=>exportData(list,false);
    $('strikeGeo').onclick=()=>exportData(list,true);
  };
  function sync(){
    if(!military()&&focus){focus=false;weapon='';write();if($('panelName').textContent===title)T.panel('')}
    const k=[key(),T.scopeKey(),latest].join(':');
    if(k===previous)return;
    previous=k;
    range=bounds();last=iso(Date.now());
    $('snapshot').max=(Date.parse(last)-Date.parse(first))/day;
    $('toDay').max=$('fromDay').max=last;
    for(const b of $('windows').children)b.setAttribute('aria-pressed',String(!start&&b.dataset.win===win));
    $('modes').hidden=!military();
    $('normal').setAttribute('aria-pressed',String(!focused()));
    $('strikeMode').setAttribute('aria-pressed',String(focused()));
    $('latestDay').textContent='LIVE';
    $('latestDay').setAttribute('aria-pressed',String(!end&&win==='live'));
    $('fromDay').value=start;$('toDay').value=end||last;
    $('snapshot').value=(Date.parse(end||last)-Date.parse(first))/day;
    $('snapshot').setAttribute('aria-valuetext',end?end+' UTC':'Live · today UTC');
    const stamp=$('timeRangeStamp');
    if(stamp){stamp.textContent=formatRange();stamp.title=formatRange();}
    if(!$('drawer').hidden&&[title,'UCDP history'].includes($('panelName').textContent))T.panel($('panelName').textContent,true);
    if(installed&&installed===H.getMap()){
      const ledger=V.state.cache['events.geojson'];
      if(ledger)installed.getSource('src-events')?.setData(fc(ledger.features.filter(f=>include(f.properties)).map(f=>({...f,properties:RSILive.ranked(f.properties)}))));
      if(ledger)installed.getSource('src-precision-rings')?.setData(V.buildPrecisionRingsGeoJSON(fc(ledger.features.filter(f=>include(f.properties)))));
      const rows=(end||win==='all'||win==='90d')&&military()&&!focus?selectedGED():[];
      installed.getSource('ged-points')?.setData(fc(rows.map(r=>point(r.xy,r))));
      installed.getSource('strike-points')?.setData(fc(focused()?strikes().map(e=>point([e.lon,e.lat],{...e,sub_type:RSILive.subtype(e)})):[]));
    }
  }
  function install(m){
    if(m.getSource('woredas'))return;
    installed=m;
    m.addSource('woredas',{type:'geojson',data:fc([]),tolerance:0,attribution:'<a href="https://frontlines.et/en/methodology/">Frontlines.et</a> · OCHA COD-AB Ethiopia · CC BY-IGO'});
    const mob=window.matchMedia?.('(max-width: 960px), (pointer: coarse)')?.matches||window.innerWidth<=960;
    const adm2Min=mob?5.8:5.2, adm3Min=mob?6.8:6.2;
    m.addLayer({id:'woreda-fill',source:'woredas',type:'fill',minzoom:adm3Min,paint:{'fill-color':'#45988e','fill-opacity':.18}},'relief');
    V.installDistricts(m);
    m.addSource('priority',{type:'geojson',data:fc([]),tolerance:0,attribution:'OCHA COD-AB · CC BY-IGO'});
    m.addLayer({id:'priority-fill',source:'priority',type:'fill',minzoom:adm2Min,paint:{'fill-color':'#429D9B','fill-opacity':.18}},'relief');
    function loadPriority(){
      if(m.getZoom()<(adm2Min-0.2)||!m.getSource('priority'))return;
      m.off('zoom',loadPriority);
      m.getSource('priority').setData('/data/v1/geo/priority-subunits.geojson');
    }
    m.on('zoom',loadPriority);
    loadPriority();
    RSILive.tint();
    const before=m.getStyle().layers.find(l=>l.type==='symbol')?.id;
    m.addLayer({id:'woreda-line',source:'woredas',type:'line',minzoom:adm3Min,paint:{'line-color':document.documentElement.dataset.theme==='dark'?'#9ce2d6':'#165a55','line-width':.8}},before);
    m.addLayer({id:'priority-line',source:'priority',type:'line',minzoom:adm2Min,paint:{
      'line-color':document.documentElement.dataset.theme==='dark'?'#8FE1D3':'#186455','line-width':.85}},before);
    for(const id of ['ged-points','strike-points'])m.addSource(id,{type:'geojson',data:fc([]),cluster:id==='ged-points',clusterProperties:id==='ged-points'?{recency_rank:['max',['get','recency_rank']],age_days:['min',['get','age_days']]}:undefined,clusterMaxZoom:3,clusterRadius:36});
    m.addLayer({id:'ged-history',type:'symbol',source:'ged-points',layout:{'icon-image':'rsi-ged','symbol-sort-key':RSILive.order,'icon-size':RSILive.size(.6),'icon-allow-overlap':true},paint:{'icon-opacity':RSILive.solid}});
    for(const ghost of [false,true]){
      const id=ghost?'strike-claim':'strike-verified';
      m.addLayer({id,type:'symbol',source:'strike-points',filter:[ghost?'!=':'==',['get','corroboration_status'],T.verified],
        layout:RSILive.tacticalLayout,paint:RSILive.tacticalPaint});
    }
    previous='';sync();
  }
  function inspect(m,e){
    if(m.getLayer('military-corridors')&&m.queryRenderedFeatures(e.point,{layers:['military-corridors']}).length)return false;
    if(!m.getLayer('woreda-fill')||m.queryRenderedFeatures(e.point,{layers:['lyr-refugee-camps','lyr-firms']}).length)return false;
    const list=m.queryRenderedFeatures(e.point,{layers:['strike-claim','strike-verified','ged-history','priority-fill','core-control-fill','woreda-fill','eth-control-fill','lyr-events-verified','lyr-events-ghost'].filter(l=>m.getLayer(l))});
    const hit=list[0];if(!hit||hit.layer.id.startsWith('lyr-'))return false;
    const p=hit.properties;
    const core=list.find(f=>f.source==='core-admin2');
    if(core&&e.originalEvent?.shiftKey)return false;
    if(core&&(hit.source==='priority'||hit.source==='core-admin2')){
      $('dt').textContent=core.properties.name+' · District assessment';
      $('modal').innerHTML=V.coreCard(core.properties);
      $('dialog').showModal();return true;
    }
    if(hit.source==='priority'){
      $('dt').textContent=p.name+' · Sub-District Inspector';
      $('modal').innerHTML=`<p>Parent Admin-1 · ${esc(p.parent)}</p><p>Sovereign ISO · ${esc(p.iso)}</p>
        <p class="mono">OCHA P-code · ${esc(p.pcode)}</p>
        <a href="https://data.humdata.org/dataset/cod-ab-${esc(p.iso.toLowerCase())}">OCHA COD-AB · CC BY-IGO</a>`;
      $('dialog').showModal();return true;
    }
    if(hit.source==='strike-points'){T.panel('');H.jump('e:'+p.record_id);return true}
    if(hit.source==='ged-points'&&p.cluster){m.easeTo({center:hit.geometry.coordinates,zoom:4});return true}
    if(hit.source==='ged-points'){
      $('dt').textContent='UCDP '+(p.candidate?'Candidate ':'GED ')+p.id;
      $('modal').innerHTML=`<p>${p.start} – ${p.end} · ${esc(p.iso)} · ${esc(p.ADM3_PCODE||'No district match')}</p><p>Location precision code ${p.where_prec} · Date precision code ${p.date_prec}</p><p>${source}</p>`;
    }else{
      const rows=(ged||[]).filter(r=>r.ADM3_PCODE===p.ADM3_PCODE&&overlaps(r.start,r.end));
      const local=(V.state.cache["events.geojson"]?.features||[]).map(f=>f.properties).filter(r=>overlaps(r.event_date_utc)&&r.public_display!==0&&!r.is_training_example).filter(r=>r.country_iso==='ETH'&&(r.ADM3_PCODE||areas[r.record_id]?.code)===p.ADM3_PCODE);
      const n=local.filter(r=>r.corroboration_status===T.verified).length;
      $('dt').textContent=p.ADM3_NAME+' · Woreda intelligence';
      const control=m.getLayoutProperty('eth-control-fill','visibility')==='visible'&&p.edition;
      $('modal').innerHTML=`${control?'<p>'+V.districtCard(p)+'</p>':''}<p>${esc(p.ADM2_NAME)} zone · ${esc(p.ADM1_NAME)} region</p>
      <p class="mono">OCHA P-code · ${esc(p.ADM3_PCODE)} / ${esc(p.ADM3_SRCID)}</p>
      <p>Historical UCDP events · ${ged?totals(rows):'Unavailable'} ${end?'in selected dates':'since 2019'}</p>
      <p>${n?n+' verified':'No verified report'} · ${local.filter(r=>['authenticated_claim_uncorroborated','single_source_unverified'].includes(r.corroboration_status)).length} attributed or unverified claims. Boundary and historical records imply no control finding.</p>
      <p><a href="/districts/?code=${encodeURIComponent(p.ADM3_PCODE)}">District directory ↗</a> · <a href="https://data.humdata.org/dataset/cod-ab-eth">OCHA COD-AB · CC BY-IGO</a></p>`;
    }
    $('dialog').showModal();return true;
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('#bodyPanel [data-go]')&&focused())T.panel('');
  });
  let linked=false;
  function refresh(date){
    if(valid(date))latest=date;
    $('latestDay').title='Live feed · past hour UTC '+last;
    if(!focused()&&state().id&&V.findEvent(state().id)===undefined&&end)H.clearEvent();
    if(!linked&&state().id&&V.findEvent(state().id)){linked=true;H.jump('e:'+state().id)}
    serial++;sync();H.paint();
  }
  RSILive.loadArchive().then(data=>{
    if(data.status==='ok'){ged=data.records;areas=data.ledger_areas||{}}
    refresh();
  }).catch(()=>{$('gedInfo').textContent='UCDP offline'});
  queueMicrotask(()=>{
    if(focus){H.toggle(false);T.panel(title,true)}
    sync();H.render();
  });
  write();return {selectedGED,bounds,formatRange,dated:()=>!!end||win==='all'||win==='90d',install,inspect,overlaps,sync,include,focused,key,refresh};
})();
