'use strict';
window.Orbital=(()=>{
  const H=RSI_DECK_HOOK,V=RSI_V2,S=V.state,D=RSIHistory,T=Terminal;
  const $=id=>document.getElementById(id), esc=H.esc;
  const bar=$('workbar'),deck=$('inspector');
  bar.prepend($('open'),document.querySelector('.dims'),bar.querySelector('[data-projection]').parentNode);
  bar.setAttribute('aria-label','Mission Control');
  bar.append($('theater'),$('share'));
  document.querySelector('.toolbar').hidden=true;
  deck.insertAdjacentHTML('beforeend','<details id="status"><summary>Telemetry &amp; legend</summary></details>');
  $('status').append($('ops'),$('tape'),$('freshbar'),document.querySelector('.legend'),document.querySelector('footer'));
  $('status').append($('modes'));
  const mode=document.createElement('select');
  mode.id='mode';mode.setAttribute('aria-label','Dimension');
  for(const b of bar.querySelectorAll('[data-dim]'))mode.add(new Option(b.dataset.dim,b.dataset.dim));
  mode.value=H.getState().dim;
  mode.onchange=()=>bar.querySelector('[data-dim="'+mode.value+'"]').click();
  $('open').after(mode);
  $('open').setAttribute('aria-label','Open Command Deck');
  new MutationObserver(()=>{mode.value=H.getState().dim}).observe(document.querySelector('.dims'),{attributes:true,subtree:true,attributeFilter:['aria-pressed']});
  document.querySelectorAll('[data-dim]').forEach(b=>b.addEventListener('click',()=>{
    if(['military','political'].includes(b.dataset.dim)){
      deck.querySelector('[data-tab="overview"]').click();
      H.toggle(true);
    }
  }));
  const fc=features=>({type:'FeatureCollection',features});
  const read=async path=>{
    const res=await fetch('/'+path);
    if(!res.ok)throw Error(path);
    return res.json();
  };
  const ghost='single_source_unverified',badge='Attributed OSINT — Treat With Caution';
  let pockets=[],attributedPins=[],leads=[],geoLeads=[],liveLeads=[],routes=[],revision=0,last='',map,popup;
  const normalizeLead=f=>{
    const p=f.properties||{};
    const headline=p.headline||p.name||p.summary||'Attributed OSINT lead';
    return {...f,properties:{...p,headline,name:p.name||headline,as_of_utc:p.as_of_utc||p.observed_at||p.date,date:p.date||String(p.observed_at||p.as_of_utc||'').slice(0,10),counts_in_totals:false}};
  };
  const publishLeads=()=>{leads=geoLeads.concat(liveLeads,attributedPins).map(normalizeLead);revision++;T.changed();H.paint()};
  for(const [file,assign] of [
    ['geo/attributed-pockets',f=>{
      pockets=f.filter(x=>x.geometry.type!=='Point'&&x.properties.corroboration_status===ghost);
      attributedPins=f.filter(x=>x.geometry.type==='Point'&&x.properties.counts_in_totals===false).map(normalizeLead);
      publishLeads();
    }],
    ['corridors/documented-airlift',f=>routes=f]
  ])read('data/v1/'+file+'.geojson').then(d=>{
    assign(d.features);revision++;H.paint();
  }).catch(()=>{$('status').append(file+' unavailable ')});
  read('data/v1/geo/osint-leads.geojson').then(d=>{geoLeads=d.features||[];publishLeads()}).catch(()=>{$('status').append('geo/osint-leads unavailable ')});
  read('data/v1/live/osint-leads.geojson').then(d=>{liveLeads=d.features||[];publishLeads()}).catch(()=>{liveLeads=[];publishLeads()});
  window.addEventListener('rsi:telemetry',()=>{revision++;H.paint()});
  // Match only named forces. Folder attribution alone cannot resolve a dispute.
  function pocket(f){
    const marked=Factions.feature(f),p=marked.properties;
    const text=[p.name,p.actor_id,p.actor_label,p.actor_code,p.actor_tags].join(' ');
    const names=new Set();
    if(p.country_iso==='ETH'){
      const ids={FANO:'fano-militias',ANRUF:'anurf-arduf',ANURF:'anurf-arduf',ARDUF:'anurf-arduf',UGUGUMO:'anurf-arduf'};
      for(const token of text.toUpperCase().match(/\b(?:ENDF|TDF|TPLF|AFNM|FANO|ANRUF|ANURF|ARDUF|UGUGUMO|OLA|ONLF|(?:AMHARA|OROMIA|AFAR|SOMALI)[ -]REGIONAL[ -]FORCES)\b/g)||[])
        names.add(ids[token]||token.toLowerCase().replace(/ /g,'-'));
    }
    const contested=p.feature_kind==='contested_zone'||/\b(contested|disputed|battleground|against|clashes between)\b/i.test(text)||
      (names.size>1&&![['tdf','tplf'],['afnm','fano-militias']].some(pair=>[...names].every(n=>pair.includes(n))));
    const forces=[...names].map(id=>Factions.actors.get(id));
    const tags=forces.map((a,i)=>a?.short||[...names][i].toUpperCase()).join(' / ');
    const props={...p,counts_in_totals:false,corroboration_status:'single_source_unverified',contested};
    if(contested)Object.assign(props,{tag:'Contested · '+(tags||p.name),ink:'#F59E0B',faction:''});
    else if(forces.length)Object.assign(props,{tag:tags,ink:forces[0]?.color||'#94A3B8',faction:[...names].join('+')});
    return {...marked,properties:props};
  }
  const dash={'line-color':'#F59E0B','line-width':2,'line-opacity':.45,'line-dasharray':[4,3]};
  function install(m){
    map=m;last='';
    for(const id of ['pockets','leads','lead-rings'])m.addSource(id,{type:'geojson',data:fc([])});
    m.addLayer({id:'pocket-fill',type:'fill',source:'pockets',filter:['==',['geometry-type'],'Polygon'],
      paint:{'fill-color':Factions.ink,'fill-opacity':.15}},'relief');
    m.addLayer({id:'pocket-contested',type:'line',source:'pockets',filter:['==',['get','contested'],true],
      paint:{...dash,'line-color':'#94A3B8','line-offset':-4,'line-dasharray':[2,2]}},'lyr-events-verified');
    m.addLayer({id:'pocket-edge',type:'line',source:'pockets',paint:{...dash,'line-width':2.5}},'lyr-events-verified');
    m.addLayer({id:'lead-rings',type:'line',source:'lead-rings',minzoom:5,paint:dash});
    m.addLayer({id:'lead-pins',type:'circle',source:'leads',minzoom:4,
      paint:{'circle-color':Factions.ink,'circle-opacity':.45,'circle-radius':6,'circle-stroke-width':1,'circle-stroke-color':'#F59E0B','circle-stroke-opacity':.45}});
    Factions.install(m);
    const refs=(S.cache['geo/political-pins.geojson']?.features||[]).filter(f=>f.properties.kind==='capital').map(f=>{
      const iso=f.properties.country_iso;
      const group=[...Factions.actors.values()].filter(a=>a.country_iso===iso);
      const a=Factions.incumbent(iso)||group[0];
      return {...f,properties:{...f.properties,ink:a?.color||'#94A3B8',tag:iso,group:group.map(x=>x.id)}};
    });
    m.addSource('force-directory',{type:'geojson',data:fc(refs)});
    m.addLayer({id:'force-directory',source:'force-directory',type:'symbol',maxzoom:6.5,
      layout:{'text-field':['get','tag'],'text-font':['Noto Sans Regular'],'text-size':13,'text-padding':4,'visibility':'none'},
      paint:{'text-color':Factions.ink,'text-halo-color':'#0B0F14','text-halo-width':2}});

    m.addSource('wire-events',{type:'geojson',data:fc([])});
    m.addLayer({id:'wire-events',type:'circle',source:'wire-events',paint:{'circle-radius':5,'circle-color':'#94A3B8','circle-opacity':.45,'circle-stroke-color':'#F59E0B','circle-stroke-width':1}});
  }
  function sync(m){
    if(!m.getLayer('lyr-adsb-arcs')||!m.getSource('woredas'))return;
    if(m!==map)install(m);
    window.Matrix?.sync(m);
    const dim=H.getState().dim, mil=dim==='military';
    const territorial=S.controlMode!=='sovereign'&&V.isLayerVisible(dim,mil?'military-control':'control-defacto',dim);
    const show=S.showCaution&&S.controlMode!=='sovereign'&&(mil||dim==='political')&&!D.focused();
    const pins=mil?V.isLayerVisible(dim,'events-kinetic',dim):territorial;
    const key=[revision,S.counts['adsb-arcs'],T.scopeKey(),S.controlMode,territorial,pins,show,V.serializeActiveLayers(dim)].join('|');
    if(last===key)return;
    last=key;
    m.setLayoutProperty('force-directory','visibility',mil&&S.controlMode!=='sovereign'&&V.isLayerVisible(dim,'military-control',dim)?'visible':'none');
    Factions.sync(m,mil);
    popup?.remove();
    const wire=show&&pins?RSILive.wire().filter(p=>p.dim===dim&&Scope.has(p.country_iso)&&Number.isFinite(p.lon)&&Number.isFinite(p.lat)&&D.overlaps(p.published||p.timestamp_utc||p.published_at)).map(p=>({type:'Feature',properties:{...p,name:p.title,date:p.published,source_url:p.url,counts_in_totals:false},geometry:{type:'Point',coordinates:[p.lon,p.lat]}})):[];
    m.getSource('wire-events').setData(fc(wire));
    const dated=({properties:p})=>D.overlaps(p.as_of_utc||p.observed||p.date);
    const allowed=f=>Scope.has(f.properties.country_iso)&&dated(f)&&f.properties.country_iso!=='ERI'&&f.properties.counts_in_totals===false&&
      (!S.activeBlocs.size||S.manifest.blocs.some(b=>S.activeBlocs.has(b.id)&&b.members.includes(f.properties.country_iso)));
    const points=show&&pins?leads.filter(f=>allowed(f)&&(S.milFilter==='all'||RSILive.subtype(f.properties)===S.milFilter)).map(Factions.feature):[];
    m.getSource('pockets').setData(fc(show&&territorial?pockets.filter(allowed).map(pocket):[]));
    m.getSource('leads').setData(fc(points));
    m.getSource('lead-rings').setData(V.buildPrecisionRingsGeoJSON(fc(points)));
    // Only published, delayed routes with explicit endpoints qualify. A nearby hub is not a departure.
    const departures=(RSILive.data['flights-live.geojson']?.features||[]).filter(({properties:p})=>
      p.public_display===1&&p.delayed&&p.origin&&p.destination&&p.source&&
      /^(ARE|SAU|QAT|OMN|BHR|KWT)$/.test(p.origin_iso)&&
      [p.origin_xy,p.destination_xy].every(x=>Array.isArray(x)&&x.length===2&&x.every(Number.isFinite)))
      .map(({properties:p})=>({type:'Feature',geometry:{type:'LineString',coordinates:[p.origin_xy,p.destination_xy]},
        properties:{name:p.origin+' → '+p.destination,source:p.source,date:p.observed,detail:'Delayed ADS-B route · Cargo unknown',
          corroboration_status:p.corroboration_status===T.verified&&p.verify_url?T.verified:ghost,secondary_url:p.verify_url}}));
    const arcs=(S.cache['corridors/arcs.geojson']?.features||[]).concat(routes,departures)
      .filter(f=>dated(f)&&!f.properties.is_training_example&&f.properties.public_display!==0)
      .map(f=>({...f,properties:{...f.properties,corroboration_status:f.properties.corroboration_status===T.verified?T.verified:ghost,counts_in_totals:false}}))
      .filter(f=>S.showCaution||f.properties.corroboration_status===T.verified);
    Corridors.index('src-adsb-arcs',fc(arcs));
    m.getSource('src-adsb-arcs').setData(fc(arcs));
  }
  const title=p=>String(p.headline||p.summary||p.name||p.dy||'Reported activity').replace(/Unspecified Violence · CAMEO 190/ig,'Reported violence').replace(/\s*·?\s*CAMEO\s*\d+/ig,'');
  const tags=p=>[p.actor_label,p.actor,p.actor_id,p.actors,p.actor_tags,p.dy,p.summary,p.name].filter(Boolean).join(' ');
  const matches=(a,text)=>[a.name,a.short,a.slug].some(x=>x&&x.length>=3&&
    new RegExp('(?:^|[^a-z0-9])'+x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:$|[^a-z0-9])','i').test(text));
  let catalog;
  async function investigate(p){
    popup?.remove();
    const name='Entity dossier';
    T.panels[name]=async node=>{
      node.textContent='Loading Actor Constellation…';
      try{
        catalog=catalog||await Factions.ready||await read('snapshots/actors/constellation-entities-v3.json');
        const {entities}=catalog;
        const actor=entities.find(a=>a.id===p.actor_id)||Factions.actors.get(p.faction)||(!p.folder&&entities.find(a=>matches(a,tags(p))));
        node.innerHTML='<p>'+esc(title(p))+'</p><select aria-label="Actor Constellation"><option value="">Select an entity · '+entities.length+'</option>'+
          entities.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select><section></section>';
        const select=node.querySelector('select'),body=node.querySelector('section');
        select.value=actor?.id||'';
        select.onchange=async()=>{
          const a=entities.find(e=>e.id===select.value);
          if(!a){body.textContent='No actor identified. Browse the catalog without assigning responsibility.';return}
          const query=encodeURIComponent(a.name);
          const force=Factions.actors.get(a.id);
          body.innerHTML=(force?Factions.label(force):'')+'<h3>'+esc(a.name)+'</h3><p>'+esc(a.summary)+'</p><small>'+esc(a.country_iso)+' · '+esc(catalog.as_of_utc.slice(0,10))+'</small><p>'+esc(a.sanctions_status)+' '+esc(a.sanctions_scope)+'</p>'+
            '<a target="_blank" rel="noopener" href="https://www.opensanctions.org/search/?q='+query+'">OpenSanctions ↗</a> · <a target="_blank" rel="noopener" href="https://sanctionssearch.ofac.treas.gov/">OFAC lookup ↗</a>'+
            (a.has_dossier?'<p><a href="/actors/'+encodeURIComponent(a.slug)+'/">Full profile ↗</a></p>':'');
          if(a.administration_note)body.insertAdjacentHTML('beforeend','<p>'+esc(a.administration_note)+'</p>');
          if(a.url)body.insertAdjacentHTML('beforeend','<p><a href="'+esc(a.url)+'" target="_blank" rel="noopener">Directory source ↗</a></p>');
          const links=[...Corridors.paths.values()].filter(({f})=>f.properties.countries_iso?.includes(a.country_iso)||f.properties.capital_iso===a.country_iso).map(({f})=>f.properties.name);
          const mentions=T.rows().filter(r=>r.status===T.verified&&matches(a,[r.summary,r.claim,r.facts].join(' ')));
          const field=x=>esc(Array.isArray(x)?x.join(' · '):typeof x==='object'&&x?JSON.stringify(x):x||'No figure documented');
          const fields=[
            ['Role',a.entity_class.replace(/_/g,' ')],['Jurisdiction',Scope.name(a.country_iso)],
            ['Area of operations',a.area_of_operations||a.region||'Unspecified'],
            ['Reported strength',a.strength||a.estimated_posture_note],
            ['Capabilities',a.key_capabilities?.length?a.key_capabilities:'No asset inventory documented'],
            ['Country corridors · geographic context only',links.slice(0,4).join(' · ')||'No linked corridor'],
            ['Verified mentions in this view',String(mentions.length)],
            ['Evidence status','Directory context. A mention alone does not establish responsibility.']
          ];
          body.insertAdjacentHTML('beforeend',fields.map(([k,v])=>'<p><small>'+esc(k)+'</small><br>'+field(v)+'</p>').join('')+(a.sources||[]).filter(u=>/^https:\/\//.test(u)).slice(0,3).map((u,i)=>'<a target="_blank" rel="noopener" href="'+esc(u)+'">Reference '+(i+1)+' ↗</a> ').join(''));
          const ged=await RSI59.records();
          if(select.value!==a.id)return;
          const rows=[...ged,...(RSILive.data['live-signals.geojson']?.features||[]),...(S.cache['events.geojson']?.features||[])]
            .map(f=>f.properties).filter(r=>D.overlaps(r.d||r.date||r.event_date_utc)&&matches(a,tags(r))&&
              (S.showCaution||(r.d?!r.c:r.corroboration_status===T.verified)));
          body.insertAdjacentHTML('beforeend','<h4>UCDP &amp; event mentions · '+rows.length+'</h4>'+rows.slice(0,20).map(r=>'<p>'+esc(r.d||r.date||r.event_date_utc)+' · '+esc(title(r))+'<br><small>'+esc(r.src||r.source||r.record_id)+'</small></p>').join(''));
        };
        select.onchange();
      }catch{node.textContent='Actor catalog unavailable.'}
    };
    T.panel(name,true);
  }
  function inspect(m,e){
    const ref=m.getLayer('force-directory')&&m.queryRenderedFeatures(e.point,{layers:['force-directory']})[0];
    if(ref){
      const iso=ref.properties.country_iso;
      T.panels['Country roster']=node=>{
        node.innerHTML='<h3>'+esc(iso)+'</h3><p>Capital reference · '+esc(ref.properties.name)+'. No deployment inferred.</p>'+
          [...Factions.actors.values()].filter(a=>a.country_iso===iso).map(a=>'<button class="notice" data-entity="'+esc(a.id)+'">'+Factions.label(a)+'<br>'+esc(a.name)+'</button>').join('');
      };
      T.panel('Country roster',true);return true;
    }
    const layers=['wire-events','lead-pins','signal-claims','live-signals','lyr-events-verified','lyr-events-ghost','airlift-confirmed','lyr-adsb-arcs','pocket-edge','pocket-fill'];
    const hits=m.queryRenderedFeatures(e.point,{layers:layers.filter(id=>m.getLayer(id))});
    const hit=hits.find(f=>!f.layer.id.startsWith('pocket'))||hits[0];
    if(!hit||hit.properties.cluster)return false;
    const p=hit.properties,verified=p.corroboration_status===T.verified;
    const content=document.createElement('div');
    content.innerHTML='<small style="color:'+(verified?'#2DD4BF':'#F59E0B')+'">'+(verified?'Verified · Multiple sources':badge)+'</small><h3>'+esc(title(p))+'</h3><p>'+esc(p.source_credit||p.source_type||p.mode||p.source||'Public record')+' · '+esc((p.date||p.as_of_utc||p.event_date_utc||'').slice(0,10))+'</p><p>Actor · '+esc(p.tag||p.actor_tags||p.actor_label||(!/^EVENTS|Geolocation/i.test(p.actor)?p.actor:'')||p.actors||'Unknown')+'<br>Weapon · '+esc(p.weapon||p.platform||'Unconfirmed')+'</p><p>'+esc(p.detail||p.description||p.verified_facts||'')+'</p>';
    if(hit.layer.id.startsWith('pocket')){
      const reports=new Set(hits.filter(h=>h.layer.id.startsWith('pocket')).map(({properties:q})=>
        [q.tag||q.actor_label,q.name,q.as_of_utc?.slice(0,10)].filter(Boolean).join(' · ')));
      if(reports.size>1)content.insertAdjacentHTML('beforeend','<h4>Overlapping reports · Treat With Caution</h4>'+
        [...reports].map(report=>'<p>'+esc(report)+'</p>').join(''));
    }
    const force=Factions.actors.get(p.faction);
    if(p.faction==='tplf+tdf')content.insertAdjacentHTML('afterbegin','<div>'+Factions.label(Factions.actors.get('tplf'))+'<br>'+Factions.label(Factions.actors.get('tdf'))+'</div>');
    if(force)content.insertAdjacentHTML('afterbegin','<div>'+Factions.label(force)+'</div>');
    for(const url of [p.source_url,p.secondary_url,p.source]){
      if(!/^(https:\/\/|\/[^/])/.test(url))continue;
      const link=document.createElement('a');
      link.href=url;link.target='_blank';link.rel='noopener';link.textContent='Source ↗ ';
      content.append(link);
    }
    const button=document.createElement('button');
    button.textContent='Investigate Entity';button.onclick=()=>investigate(p);content.append(button);
    popup?.remove();
    popup=new maplibregl.Popup({maxWidth:'310px',offset:10}).setLngLat(e.lngLat).setDOMContent(content).addTo(m);
    return true;
  }
  return {sync,inspect,investigate,leads:()=>leads,dismiss:()=>popup?.remove()};
})();
