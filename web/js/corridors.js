'use strict';
window.Corridors=(()=>{
  const groups={
    military:['military-corridors','adsb-arcs'],
    economic:['economic-corridors','hinterland-links','lanes','subsea-cables','oil','gas','regional-rail','arteries','connectors'],
    sociological:['sociological-corridors','sociological-refugees'],
    political:['treaty-arcs']
  };
  for(const list of Object.values(groups))list.push('local-transport');
  // Representative published alignments near administrative centres, never inferred movements.
  function local(m){
    const roads=Scope.cache('arteries'),pins=Scope.cache('political-pins');
    if(!roads.length||!pins.length||m.getSource('src-local-transport'))return;
    const data={type:'FeatureCollection',features:[]},seen=new Set();
    for(const pin of pins.filter(f=>f.properties.kind==='capital')){
      const [x,y]=pin.geometry.coordinates;
      const near=[];
      for(const f of roads){
        const point=lines(f.geometry)[0]?.[0];
        if(!point||seen.has(f))continue;
        const d=Math.hypot((point[0]-x)*Math.cos(y*Math.PI/180),point[1]-y)*111;
        if(d<=95)near.push({d,f});
      }
      for(const {f,d} of near.sort((a,b)=>a.d-b.d).slice(0,3)){
        seen.add(f);
        const iso=pin.properties.country_iso;
        data.features.push({...f,properties:{...f.properties,country_iso:iso,name:pin.properties.name+' · '+title(f)+' · '+Math.round(d)+' km',detail:'Approximate distance from the reference city to the first mapped vertex. '+(f.properties.detail||'OpenStreetMap contributors · ODbL')}});
      }
    }
    index('src-local-transport',data);
    m.addSource('src-local-transport',{type:'geojson',data});
    for(const [id,color,width] of [['edge','#0B0F14',5],['ink','#38BDF8',2.5]])
      m.addLayer({id:'local-'+id,type:'line',minzoom:6,source:'src-local-transport',paint:{'line-color':color,'line-width':width}},'lyr-events-verified');
    m.addLayer({id:'local-arrows',type:'symbol',minzoom:6,source:'src-local-transport',layout:{'symbol-placement':'line','icon-image':'rsi-arrow-verified','symbol-spacing':100,'icon-size':.6}},'lyr-events-verified');
  }
  const paths=new Map(), empty={type:'FeatureCollection',features:[]};
  const esc=v=>RSI_DECK_HOOK.esc(v);
  let selected='',map;
  const title=({properties:p})=>p.name||p.label||p.title||p.cable_name||p.route||p.id||'Regional linkage';
  const routeId=f=>'adsb-arcs-'+encodeURIComponent(JSON.stringify([title(f),f.properties.date,f.geometry.coordinates])).replace(/'/g,'%27');
  function index(src,fc){
    const group=src.slice(4);
    if(!Object.values(groups).some(g=>g.includes(group)))return;
    if(group==='adsb-arcs'){
      const prior=paths.get(selected);
      if(prior?.group===group&&!fc.features.some(f=>routeId(f)===selected))clear();
      for(const [key,item] of paths)if(item.group===group)paths.delete(key);
    }
    fc.features.forEach((f,i)=>{
      if(!/LineString$/.test(f.geometry?.type))return;
      const id=group==='adsb-arcs'?routeId(f):group+'-'+i;
      f.properties.rsiRoute=id;
      paths.set(id,{f,group});
    });
  }
  RSI.corridors.forEach(f=>paths.set('profile-'+f.properties.slug,{f,group:'profile'}));
  const lines=g=>g.type==='MultiLineString'?g.coordinates:[g.coordinates];
  function relevant(f){
    if(Scope.id()==='macro39')return true;
    const p=f.properties;
    if(Array.isArray(p.countries_iso))return p.countries_iso.some(Scope.has);
    if(p.capital_iso)return Scope.has(p.capital_iso);
    if(p.country_iso)return Scope.has(p.country_iso);
    if(/Darfur/.test(p.name))return Scope.has('SDN');
    if(/Panama|Malacca|Gibraltar|Bosporus|Bosphorus/i.test(p.name))return Scope.points().some(q=>q.split(' ').some(t=>t.length>5&&p.name.includes(t)));
    return lines(f.geometry).some(l=>l.some(Scope.within));
  }
  function list(dim,row){
    let html='';
    for(const g of [...groups[dim],'profile']){
      const items=[];
      for(const [key,{f,group}] of paths){
        if(group!==g||group==='profile'&&f.properties.dimension!==dim||!relevant(f))continue;
        if(group==='sociological-refugees'&&!RSI_V2.state.showGhostArcs&&!['verified_multi_source','external_dataset'].includes(f.properties.corroboration_status))continue;
        if(group==='adsb-arcs'&&!RSI_V2.state.showCaution&&f.properties.corroboration_status!=='verified_multi_source')continue;
        items.push(row('route:'+key,title(f),key===selected?'Selected · highlighted':f.properties.corroboration_status||f.properties.category||f.properties.status||f.properties.scope||g.replace(/-/g,' ')));
      }
      if(!items.length)continue;
      const label=g==='profile'?'Reference dossiers':g.replace(/-/g,' ');
      html+='<details '+(g===groups[dim][0]||selected.startsWith(g+'-')?'open':'')+'><summary>'+esc(label)+' · '+items.length+'</summary><div class="list">'+items.join('')+'</div></details>';
    }
    return html||'<p>No published corridors in this scope.</p>';
  }
  function draw(f){
    const m=RSI_DECK_HOOK.getMap();
    if(!m?.getSource('src-treaty-arcs'))return;
    map=m;
    if(!m.getSource('focus-route')){
      m.addSource('focus-route',{type:'geojson',data:empty});
      for(const [id,color,width] of [['edge','#0B0F14',9],['line','#FFD487',5]]){
        m.addLayer({id:'focus-route-'+id,type:'line',source:'focus-route',paint:{'line-color':color,'line-width':width}});
      }
      m.addLayer({id:'focus-route-points',type:'circle',source:'focus-route',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':7,'circle-color':'#FFD487','circle-stroke-color':'#0B0F14','circle-stroke-width':2}});
      m.addLayer({id:'focus-route-direction',type:'symbol',source:'focus-route',filter:['==',['geometry-type'],'LineString'],layout:{'symbol-placement':'line','symbol-spacing':68,'icon-image':'rsi-arrow-verified','icon-size':.85,'icon-rotation-alignment':'map','icon-allow-overlap':true}});
    }
    m.getSource('focus-route').setData(f);
  }
  function clear(){
    if(selected&&map===RSI_DECK_HOOK.getMap())map?.getSource('focus-route')?.setData(empty);
    selected='';
  }
  function select(key,fly){
    const f=paths.get(key)?.f;
    if(!f)return false;
    const h=RSI_DECK_HOOK,p=f.properties;
    h.clearInspection();selected=key;draw(f);
    const detail=p.detail||p.scope||p.description||'Reference geometry. Current movements are unknown.';
    const link=p.slug?'<a href="/districts/corridors/#'+esc(p.slug)+'">Open full dossier ↗</a>':'';
    h.routeCard('<div class="spec-card"><small>'+esc(paths.get(key).group.replace(/-/g,' '))+'</small><h2>'+esc(title(f))+'</h2><p>'+esc(detail)+'</p><small>'+esc([p.date,p.source_type,p.corroboration_status,p.corroboration_status==='single_source_unverified'?'Attributed OSINT — Treat With Caution':p.status,p.source||p.source_url].filter(Boolean).join(' · '))+'</small>'+link+'<button data-go="route:'+esc(key)+'">Fit to route</button></div>');
    if(fly&&map){
      const b=new maplibregl.LngLatBounds();
      lines(f.geometry).forEach(l=>l.forEach(pt=>b.extend(pt)));
      map.fitBounds(b,{duration:650,maxZoom:8,padding:{top:145,bottom:110,left:innerWidth>1023?420:32,right:40}});
    }
    return true;
  }
  function hit(m,pt,dim){
    const allowed=groups[dim];
    const layers=m.getStyle().layers.filter(l=>l.type==='line'&&(l.id==='focus-route-line'||allowed.includes(l.source?.slice(4)))).map(l=>l.id);
    if(!layers.length)return false;
    for(const f of m.queryRenderedFeatures([[pt.x-3,pt.y-3],[pt.x+3,pt.y+3]],{layers})){
      if(select(f.layer.id==='focus-route-line'?selected:f.properties.rsiRoute,false))return true;
    }
    return false;
  }
  return {local,index,list,hit,clear,select,paths};
})();
