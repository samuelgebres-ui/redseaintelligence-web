'use strict';
window.RSILive = (() => {
  const files = ['ships-live.geojson','flights-live.geojson','tactical-units.geojson','rapid-wire.json','live-signals.geojson','weather-marine.json','cisa-kev-infra.json'];
  const ids = ['ships','flights','units'];
  let ucdpFc = {type:'FeatureCollection',features:[]};
  const data = {}, root = document.body.dataset.root, byId = id => document.getElementById(id);
  const empty = () => ({type:'FeatureCollection',features:[]});
  let map, next = Date.now(), busy = false, opacity = 22, key = '', fills = [];
  const pulse = document.createElement('div');
  pulse.id = 'pulse';
  pulse.innerHTML = '<span></span><button title="Refresh telemetry" aria-label="Refresh telemetry">↻</button><button title="Clean Focus Mode" aria-label="Clean Focus Mode" aria-pressed="false">⛶</button>';
  byId('stage').append(pulse);
  pulse.children[1].onclick = refresh;
  pulse.children[2].onclick = function () {
    const hide = !byId('inspector').hidden;
    byId(hide?'close':'open').click();
    this.setAttribute('aria-pressed', String(hide));
  };
  const stamp=v=>Date.parse(v?.generated_at||v?.as_of||v?.as_of_utc||v?.updated_at)||0;
  const newest=()=>Math.max(0,...files.filter(f=>f!==files[2]&&!['baseline_snapshot','unavailable'].includes(data[f]?.mode)).map(f=>stamp(data[f])).filter(t=>t<=Date.now()));
  const health=()=>!newest()?'Offline':Date.now()-newest()>3600000?'Stale':'LIVE';
  function status() {
    const age=newest()?Math.floor((Date.now()-newest())/60000):NaN,label=health();
    const countdown = Math.max(0, Math.ceil((next-Date.now())/60000));
    pulse.firstChild.textContent = busy?'Syncing…':label+' · '+(Number.isFinite(age)?'Updated '+Math.max(0,age)+'m ago · ':'')+'Next sync in '+countdown+'m';
    pulse.title = files.slice(0,3).map(f=>f+' · '+(data[f]?.mode||'unavailable')).join('\n');
  }
  async function get(file) {
    const local = root+'data/v1/live/';
    // Reviewed tactical reference units ship with the site.
    const urls=[local]; // The first-party Worker revalidates against the upstream feed.
    for (const url of urls) {
      const abort = new AbortController(), timeout = setTimeout(()=>abort.abort(),9000);
      try {
        const res = await fetch(url+file,{cache:'no-cache',credentials:'omit',signal:abort.signal});
        if (!res.ok) continue;
        const obj = await res.json();
        for(const p of obj.items||obj.features?.map(f=>f.properties)||[]){
          if(!/CAMEO \d+/i.test([p.title,p.name,p.headline,p.detail].join(' ')))continue;
          const title=/CAMEO 190/i.test(p.name||p.title||p.headline)?'Reported violence near '+(p.location_name||p.country_iso||'an approximate location'):String(p.name||p.title||p.headline||'News report').replace(/ *·? *CAMEO \d+/ig,'');
          p.title=p.name=p.headline=title;
          p.detail='Automated news signal. Location approximate. Actor and weapon unconfirmed.';
          p.counts_in_totals=false;
        }
        const valid=file===files[5]?Array.isArray(obj.marine)&&Array.isArray(obj.airfields):
          [files[3],files[6]].includes(file)?Array.isArray(obj.items):obj.type==='FeatureCollection'&&Array.isArray(obj.features);
        if(valid){
          if(!data[file]||stamp(obj)>=stamp(data[file]))data[file]=obj;
          return;
        }
      } catch {} finally { clearTimeout(timeout); }
    }
  }
  let archive;
  function loadArchive(){
    if(!archive)archive=fetch(root+'data/v1/events/ucdp-horn-backbone.json').then(r=>{
      if(!r.ok)throw Error('UCDP archive unavailable');
      return r.json();
    }).catch(e=>{archive=null;throw e});
    return archive;
  }
  async function refresh() {
    if (busy) return;
    busy=true;
    status();
    await Promise.all([
      ...files.filter(f=>f!==files[2]||!data[f]).map(async file=>{
        await get(file);
        if(file===files[0]||file===files[1]){key='';syncTracks()}
      }),
      (async () => {
        if (ucdpFc.features.length) return;
        try {
          const j = await loadArchive();
          const rows = Array.isArray(j) ? j : (j.records || j.events || j.features || []);
          ucdpFc = {
            type: 'FeatureCollection',
            features: rows.map(ev => {
              if (ev.type === 'Feature') return ev;
              const lon = Number(ev.xy?.[0] ?? ev.longitude ?? ev.lon ?? ev.lng);
              const lat = Number(ev.xy?.[1] ?? ev.latitude ?? ev.lat);
              if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
              return {
                type: 'Feature',
                geometry: { type: 'Point', coordinates: [lon, lat] },
                properties: {
                  record_id:'GED-'+ev.id, candidate:!!ev.candidate, end:ev.end,
                  name: ev.conflict_name || ev.dyad_name || ev.where || ev.where_description || `UCDP #${ev.id || ''}`,
                  country_iso: ev.iso || ev.iso3 || ev.country_iso || '',
                  date: String(ev.start || ev.date_start || ev.date || '').slice(0, 10),
                  fatalities: ev.best ?? ev.fatalities ?? null,
                  source: ev.candidate?'UCDP Candidate · provisional':'UCDP GED Backbone',
                  corroboration_status: ev.candidate?'provisional_ged':'historical_ged',
                  dim: 'military',
                },
              };
            }).filter(Boolean),
          };
        } catch {}
      })(),
    ]);
    busy=false;
    next=Date.now()+1200000;
    status();
    key='';
    window.RSI_DECK_HOOK?.paint();
    window.dispatchEvent(new Event('rsi:telemetry'));
  }
  setInterval(()=>Date.now()>=next?refresh():status(),1000);
  refresh();

  function relief(style,dark) {
    style.sources['terrarium-dem']={type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,maxzoom:14};
    style.sky={'sky-color':dark?'#20384e':'#a2c7db','horizon-color':dark?'#577080':'#edf6fb','fog-color':dark?'#1b3346':'#ddebf2','sky-horizon-blend':0.6,'horizon-fog-blend':0.6,'fog-ground-blend':0.15};
    const imagery=style.layers.findIndex(l=>l.id==='imagery');
    const i=imagery>=0?imagery+1:style.layers.findIndex(l=>l.type==='line'||l.type==='symbol'||/water/.test(l['source-layer']));
    style.layers.splice(i<0?style.layers.length:i,0,{id:'relief',type:'hillshade',source:'terrarium-dem',paint:{
      'hillshade-exaggeration':dark?0.72:0.62,'hillshade-illumination-direction':315,
      'hillshade-highlight-color':dark?'#93b4c9':'#fffef4','hillshade-shadow-color':dark?'#020814':'#526472','hillshade-accent-color':dark?'#101c2a':'#adaca5'
    }});
  }
  function humanTerrainOpacityExpr() {
    const light = document.documentElement.dataset.theme === 'light';
    const scale = opacity <= 22 ? opacity / 22 : 1 + ((opacity - 22) / 33) * 0.25;
    const sc = (v, cap = 0.92) => +Math.min(cap, Math.max(0, v * scale)).toFixed(3);
    return ['interpolate', ['linear'], ['zoom'],
      1, sc(light ? 0.66 : 0.76, 0.92),
      5.5, sc(light ? 0.50 : 0.60, 0.78),
      7.5, sc(0.22, 0.30),
      9.2, sc(0.06, 0.10)
    ];
  }
  function tint() {
    const a=opacity/100, b=Math.min(.18,a*.72);
    for(const id of ['woreda-fill','priority-fill'])if(map.getLayer(id))map.setPaintProperty(id,'fill-opacity',0);
    for (const id of fills) {
      if(!map.getLayer(id))continue;
      if(id==='lyr-military-control-solid'||id==='lyr-control-defacto-fill'||id.startsWith('lyr-rsi-'))continue;
      if(id==='lyr-human-terrain-fill'){
        map.setPaintProperty(id,'fill-opacity',humanTerrainOpacityExpr());
        continue;
      }
      const value=id.includes('hatch')?b*.35:id.includes('defacto')?b*.65:/gnss|dark-zone/.test(id)?b:a;
      map.setPaintProperty(id,'fill-opacity',/control/.test(id)?['interpolate',['linear'],['zoom'],1,.22,6.2,.20,7.5,.14,9.5,.06]:value);
    }
  }
  function dock() {
    return `<label class="tint">Overlay Opacity <input type="range" min="0" max="55" value="${opacity}" id="tint"><output>${opacity}%</output></label>`;
  }
  document.addEventListener('input',e=>{
    if(e.target.id!=='tint') return;
    opacity=+e.target.value;
    e.target.nextElementSibling.textContent=opacity+'%';
    if(map) tint();
  });
  const verified='verified_multi_source';
  // Regional tracks can cross a theater edge while still in the viewport.
  const trackVisible=f=>(!window.RSIHistory||RSIHistory.overlaps(String(f.properties.observed).slice(0,10)))&&(!window.Terminal||Terminal.scoped({track:true,iso:f.properties.country_iso,status:f.properties.status||'external_dataset'}));
  const reliefFlight=p=>p.category==='sociological'||/UNHAS|^UNO|^WFP|humanitarian|relief/i.test([p.callsign||p.name,p.role].join(' '));
  const flights=()=>data[files[1]]?.features||[];
  const civilFallback=()=>!flights().some(f=>reliefFlight(f.properties)&&trackVisible(f));
  function flightFilter(dim){
    if(dim!=='sociological')return ()=>true;
    return civilFallback()?p=>p.category!=='military':reliefFlight;
  }
  const legend={};
  const types={
    airstrike_uav:'strike-drone',ground_clash:'clash-ground',artillery_missile:'artillery',
    territorial_shift:'troop-move',maritime_kinetic:'maritime-kinetic',aviation_airlift:'airlift-logistics'
  };
  // Prefer the documented event class over older cross-domain tags.
  function subtype(p) {
    const family=p.event_category||p.category||'';
    const tag=[family,p.sub_type,p.kinetic_type,p.signal_kind].join(' ').toLowerCase();
    if(/aviation_airlift|military_cargo|airlift_logistics/.test(tag))return 'aviation_airlift';
    if(/maritime_incident|naval|interdiction/.test(tag))return 'maritime_kinetic';
    if(/deploy|convoy|troop|territorial|orbat/.test(tag))return 'territorial_shift';
    if(/artillery|shelling|rocket|missile/.test(tag))return 'artillery_missile';
    if(/drone|airstrike|air_strike|uav|ucav|loitering/.test(tag))return 'airstrike_uav';
    if(/armed_clash|skirmish|ground_clash/.test(tag))return 'ground_clash';
    if(tag.includes('maritime_kinetic'))return 'maritime_kinetic';
    return 'unspecified';
  }
  const tactical=p=>'rsi-'+(types[subtype(p)]||'attack-explosion')+(p.corroboration_status===verified?'':'-claim');
  const matchIcon=claim=>['match',['get','sub_type'],...Object.entries(types).flatMap(([k,v])=>[k,'rsi-'+v+claim]),'rsi-attack-explosion'+claim];
  const icon=['case',['==',['get','corroboration_status'],verified],matchIcon(''),matchIcon('-claim')];
  const order=['coalesce',['get','recency_rank'],0];
  const weight=(a,b,c,d)=>['step',['coalesce',['get','age_days'],0],a,4,b,15,c,31,d];
  const size=n=>['*',n,weight(1.15,.95,.80,.65)];
  const solid=weight(1,.85,.60,.40),ghost=.45;
  const tacticalPaint={'icon-opacity':['case',['==',['get','corroboration_status'],verified],solid,ghost]};
  // Fan out distinct classes only at identical coordinates. The source point
  // and precision ring stay at the reported position.
  function separate(features){
    const groups=new Map();
    for(const {geometry:g,properties:p} of features){
      const key=g.coordinates.slice(0,2).join(',');
      if(!groups.has(key))groups.set(key,new Set());
      groups.get(key).add(p.sub_type);
    }
    for(const {geometry:g,properties:p} of features){
      const group=groups.get(g.coordinates.slice(0,2).join(','));
      if(group.size<2||!types[p.sub_type])continue;
      const angle=Object.keys(types).indexOf(p.sub_type)*Math.PI/3;
      p.spread=[Math.round(34*Math.cos(angle)),Math.round(34*Math.sin(angle))];
    }
    return features;
  }
  const tacticalLayout={'icon-image':icon,'symbol-sort-key':['-',0,order],
    'icon-allow-overlap':false,'icon-padding':['step',['zoom'],4,6,2,9,0],
    'icon-offset':['coalesce',['get','spread'],['literal',[0,0]]],
    'icon-size':['interpolate',['linear'],['zoom'],2,size(.72),6,size(.94),10,size(1.15)]};
  function regionalHistory(features,active){
    const buckets=new Map(),out=[];
    for(let i=features.length-1;i>=0;i--){
      const f=features[i],iso=f.properties.country_iso;
      if(!active(f))continue;
      if(!buckets.has(iso))buckets.set(iso,[]);
      buckets.get(iso).push(f);
    }
    for(let j=0;buckets.size&&out.length<600;j++){
      for(const [iso,rows] of buckets){
        if(!rows[j])buckets.delete(iso);
        else out.push(rows[j]);
        if(out.length===600)break;
      }
    }
    return out;
  }
  function install(m) {
    map=m;
    key='';
    fills=[];
    function tilt() {
      window.Terminal?.project(m);
    }
    m.on('pitch',tilt);
    m.on('pitchend',e=>{
      if(e.originalEvent && m.getPitch()>0 && m.getPitch()<54.9) m.easeTo({pitch:55,duration:350});
    });
    tilt();
    for(const id of [...ids,'uncertainty','trails','live-signals','ucdp-backbone']){
      const cluster=['live-signals','ucdp-backbone'].includes(id);
      m.addSource(id,{type:'geojson',data:empty(),cluster,clusterProperties:cluster?{recency_rank:["max",["get","recency_rank"]],age_days:["min",["get","age_days"]]}:undefined,clusterMaxZoom:5,clusterRadius:32});
      if(cluster)m.addLayer({id,type:'symbol',source:id,minzoom:2,layout:{
        ...tacticalLayout,'icon-image':id==='ucdp-backbone'?'rsi-ged':['case',['has','point_count'],'rsi-attack-explosion',icon],
        'icon-size':id==='ucdp-backbone'?['interpolate',['linear'],['zoom'],3,size(.5),6,size(.58),9,size(.8)]:tacticalLayout['icon-size'],
        'text-field':['to-string',['coalesce',['get','point_count'],'']],'text-offset':[0,1.2],
        'text-font':['Noto Sans Regular'],'text-size':11
      },paint:{...tacticalPaint,'icon-opacity':solid,
        'text-color':'#fff','text-halo-color':'#0B0F14','text-halo-width':1.5}});
    }
    m.addSource('signal-claims',{type:'geojson',data:empty()});
    m.addLayer({id:'signal-claims',source:'signal-claims',type:'symbol',minzoom:2,
      layout:{...tacticalLayout,'icon-ignore-placement':true},paint:{'icon-opacity':.45}});
    for(const id of ['uncertainty','trails']) m.addLayer({id,type:'line',source:id,minzoom:id==='trails'?4.5:7.5,paint:{'line-color':id==='trails'?'#64bfee':'#F59E0B','line-dasharray':[3,3],'line-width':1.7}});
    ids.forEach((id,i)=>m.addLayer({id,source:id,minzoom:i===2?2:0,type:'symbol',layout:{
      'icon-image':i===0?['coalesce',['image',['get','sprite']],['image','rsi-ship-other']]:['get','sprite'],'icon-size':['interpolate',['linear'],['zoom'],2.5,.55,8,.95],
      'icon-rotate':['coalesce',['get',i===1?'track':'heading'],['get',i===1?'heading':'course'],0],
      'icon-rotation-alignment':i===2?'viewport':'map','icon-pitch-alignment':'viewport','icon-allow-overlap':true
    },paint:i===2?{'icon-opacity':['case',['in',['get','status'],['literal',['authenticated_claim_uncorroborated','single_source_unverified']]],.45,1]}:{}}));
    syncTracks();
  }
  function underlays(m){
    fills=m.getStyle().layers.filter(l=>l.type==='fill'&&l.id.startsWith('lyr-')).map(l=>l.id);
    for(const id of fills)m.moveLayer(id,'relief');
    tint();
    for(const id of ['ships','flights','units','live-signals','lyr-events-verified','lyr-events-ghost','signal-claims','lyr-refugee-camps'])m.moveLayer(id);
    key='';
  }
  function syncTracks(){
    const h=window.RSI_DECK_HOOK,v=window.RSI_V2;
    if(map&&h?.getMap()===map&&v?.state.manifest)sync(map,h.getState(),v.isLayerVisible,v.geodesicRingCoords);
  }
  function sync(m,S,on,ring) {
    if(m!==map||!m.getLayer('units')) return;
    const flags=[on(S.dim,'vessels',S.dim),on(S.dim,'flights',S.dim),S.dim==='military'&&on(S.dim,'orbat-bases',S.dim)];
    const current=S.dim+flags.join()+window.Terminal?.scopeKey()+'|'+(RSI_V2.state.counts.firms||0);
    if(key===current) return;
    key=current;
    const eligible=flightFilter(S.dim);
    const circles=empty(),trails=empty();
    ids.forEach((id,i)=>{
      const fc=empty();
      if(flags[i]) for(const f of data[files[i]]?.features||[]) {
        const p=f.properties;
        // Static ORBAT badges are drawn separately, including above z7.5.
        if(i===2&&p.status==='baseline_snapshot'&&p.branch)continue;
        if(i===2?window.Terminal&&!Terminal.accept(f):!trackVisible(f))continue;
        if(i===1&&!eligible(p))continue;
        const claim=p.status==='authenticated_claim_uncorroborated'||p.status==='single_source_unverified';
        const sprite=i===0?(/tanker/i.test(p.hull)?'rsi-ship-tanker':/cargo|bulk|container|pctc/i.test(p.hull)?'rsi-ship-cargo':'rsi-ship-other'):
          i===1?(reliefFlight(p)?'rsi-plane-hum':p.category==='military'?'rsi-plane-mil':'rsi-plane-econ'):
          ({air:'rsi-airfield',naval:'rsi-naval',air_naval:'rsi-joint'})[p.branch]||'rsi-facility';
        const props={...(i===2&&window.Factions?Factions.mark(p):p),sprite};
        if(i===1)props.track=p.track??p.heading??p.heading_deg??0;
        else props.heading=p.heading??p.course??p.heading_deg??0;
        fc.features.push({...f,properties:props});
        if(i===2&&p.radius_km) circles.features.push({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:ring(...f.geometry.coordinates,p.radius_km)}});
        if(i===1&&p.trail?.length>1) trails.features.push({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:p.trail}});
      }
      m.getSource(id).setData(fc);
    });
    m.getSource('uncertainty').setData(circles);
    m.getSource('trails').setData(trails);
    if(!m.getSource('src-firms'))return;
    const signals=data[files[4]]?.features||[];
    const thermal=signals.filter(f=>f.properties.signal_kind==='firms_thermal');
    const snapshot=RSI_V2.state.cache['geo/firms.geojson'];
    const thermalRows=thermal.length?thermal:snapshot?.features||[];
    m.getSource('src-firms').setData({type:'FeatureCollection',features:thermalRows.filter(f=>window.RSIHistory?.overlaps(f.properties.date)).map(f=>({...f,properties:ranked(f.properties)}))});
    const active=f=>!window.Terminal||Terminal.accept(f)&&(!window.RSIHistory||RSIHistory.overlaps(f.properties.observed||f.properties.date,f.properties.end));
    const kinetic=window.RSIHistory?.focused()?[]:signals.filter(f=>f.properties.dim==='military'&&f.properties.signal_kind!=='firms_thermal'&&active(f)&&
      (RSI_V2.state.milFilter==='all'||subtype(f.properties)===RSI_V2.state.milFilter));
    // Never recluster confirmed positions with claims when the toggle changes.
    for(const id of ['live-signals','signal-claims']){
      const claim=id==='signal-claims';
      const rows=kinetic.filter(({properties:p})=>claim===(p.corroboration_status!==verified));
      const features=rows.map(f=>{
        const p=ranked(f.properties);
        if(claim)Object.assign(p,{counts_in_totals:false,corroboration_status:'single_source_unverified'});
        return {...f,properties:{...p,sub_type:subtype(p),sprite:tactical(p)}};
      });
      m.getSource(id).setData({type:'FeatureCollection',features:separate(features)});
    }
    const history=window.RSIHistory;
    // The dated workspace owns the full archive. Keep the latest 600 in live view.
    const recent=S.dim==='military'?regionalHistory(ucdpFc.features,active):[];
    m.getSource('ucdp-backbone').setData({type:'FeatureCollection',features:history?.focused()||history?.dated?.()||RSI_V2.state.milFilter!=='all'?[]:recent.map(f=>({...f,properties:ranked(f.properties)}))});
  }
  function inspect(m,e,esc) {
    if(!m.getLayer('units')) return false;
    if(m.queryRenderedFeatures(e.point,{layers:['lyr-refugee-camps','lyr-firms']}).length)return false;
    const f=m.queryRenderedFeatures(e.point,{layers:[...ids,'live-signals','ucdp-backbone']})[0];
    if(!f) return false;
    const p=f.properties,i=ids.indexOf(f.layer.id);
    if(i===-1){
      if(p.cluster){
        const zoom=m.getZoom();
        m.getSource(f.layer.id).getClusterExpansionZoom(p.cluster_id)
          .catch(()=>zoom+1).then(z=>m.easeTo({center:f.geometry.coordinates,zoom:Math.max(z,zoom+1)}));
        return true;
      }
      const ged=f.layer.id==='ucdp-backbone';
      byId('dt').textContent=ged?'UCDP · historical record':'Rapid Signal · Treat With Caution';
      byId('modal').innerHTML=`<h3>${esc(p.headline||p.name)}</h3><p>${esc(p.country_iso)} · ${esc(p.date)} · ${esc(p.source)}</p><p>${esc(ged?'Historical record only. Weapon and present control cannot be inferred.':p.detail)}</p>`;
      byId('dialog').showModal();return true;
    }
    const elev=m.queryTerrainElevation(f.geometry.coordinates);
    const fields=[
      {'Source':p.attribution||p.source,'Position type':p.synthesized?'Source-reconstructed AIS':'AIS report','Hull class':p.hull,Flag:p.flag,MMSI:p.mmsi,IMO:p.imo,'Speed · kt':p.speed,'Heading · °':p.heading_deg,Route:(p.origin||'—')+' → '+(p.destination||'—'),'OpenSanctions · exact IMO':p.screen||'Unchecked'},
      {ICAO24:p.icao24,Aircraft:p.model,'Altitude · ft':p.altitude,'Ground speed · kt':p.speed,'Heading · °':p.heading_deg,'Inferred category':{military:'Military',economic:'Commercial / cargo',sociological:'Humanitarian'}[p.category],Corridor:p.corridor},
      {Platform:p.platform,Location:p.country_iso,Elevation:elev==null?'Enable 3D':Math.round(elev/1.8)+' m',Claim:p.claim_text,Facts:p.verified_facts,Status:p.status,Archives:p.archives||p.source}
    ][i];
    byId('dt').textContent=['Vessel Telemetry','Flight Telemetry','Unit & Terrain Inspector'][i];
    byId('modal').innerHTML=`<h3>${esc(p.name)}</h3><small>${esc(p.source||p.status)}</small>`+
      Object.entries({...fields,'Observed UTC':p.observed}).map(([k,v])=>`<div class="teleRow"><span>${esc(k)}</span><strong>${esc(v??'—')}</strong></div>`).join('')+
      (i===1?'<p>ADS-B confirms track/identity only; onboard cargo requires independent corroboration</p>':'')+
      (i===2&&/^[a-z0-9-]+$/.test(p.actor||'')?`<a href="${root}actors/${p.actor}/">Parent actor ↗</a>`:'');
    if(i===0&&/^[a-z]{2}$/i.test(p.flag||'')){
      const flag=new Image(24,18);
      flag.alt=p.flag;
      flag.onload=()=>byId('modal').querySelector('h3')?.prepend(flag);
      flag.src=root+'assets/flags/'+p.flag.toLowerCase()+'.svg';
    }
    byId('dialog').showModal();
    return true;
  }
  function coverageNote(){
    const items=[['ships-live.geojson','AIS'],['flights-live.geojson','ADS-B']];
    return '<p class="small"><a href="https://openwaters.io/terms/" target="_blank" rel="noopener">Open Waters AIS</a> · Rotating coastal samples. Commercial use requires a plan or permission. <a href="https://www.adsb.lol/docs/open-data/free-adsb-api" target="_blank" rel="noopener">ADS-B.lol contributors · ODbL 1.0</a> · Terrestrial receivers have blind spots.</p>'+items.map(([file,label])=>{
      const gaps=Object.entries(data[file]?.coverage||{}).filter(([,v])=>!v.retained).map(([name])=>name);
      return gaps.length?'<p class="small">'+label+' · No public positions returned for '+RSI_DECK_HOOK.esc(gaps.join(', '))+'. Coverage gaps do not establish absence.</p>':'';
    }).join('');
  }
  function count(id,dim) {
    if(id==='vessels')return data[files[0]]?.features.filter(trackVisible).length;
    if(id==='firms')return data[files[4]]?.features.filter(f=>f.properties.signal_kind==='firms_thermal').length||undefined;
    if(id==='flights'){
      const eligible=flightFilter(dim);
      return flights().filter(f=>eligible(f.properties)&&trackVisible(f)).length;
    }
  }
  const ranked=p=>{
    const when=Date.parse(p.timestamp_utc||p.observed||p.event_date_utc||p.date||p.start||p.d)||0;
    const day=window.RSIHistory?.bounds().until||new Date().toISOString().slice(0,10);
    return {...(window.Factions&&(p.actor||p.actor_id||p.actor_tags||p.actors||p.actor_code)?Factions.mark(p):p),age_days:Math.max(0,Math.floor(Date.parse(day)/86400000)-Math.floor(when/86400000)),recency_rank:when};
  };
  return {separate,underlays,syncTracks,size,solid,ghost,order,weight,ranked,newest,health,data,coverageNote,loadArchive,trackVisible,legend,types,subtype,tactical,tacticalLayout,tacticalPaint,civilFallback,flightFilter,ged:()=>ucdpFc.features,tint,count,relief,install,dock,sync,inspect,wire:()=>data[files[3]]?.items||[]};
})();
