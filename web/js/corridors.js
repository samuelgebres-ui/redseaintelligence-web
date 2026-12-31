'use strict';
window.Corridors=(()=>{
  const groups={
    military:['military-corridors'],
    economic:['economic-corridors','hinterland-links','lanes','subsea-cables','oil','gas','regional-rail','arteries','connectors'],
    sociological:['sociological-corridors','sociological-refugees'],
    political:['treaty-arcs']
  };
  const paths=new Map(), empty={type:'FeatureCollection',features:[]};
  const esc=v=>RSI_DECK_HOOK.esc(v);
  let selected='',map;
  const title=({properties:p})=>p.name||p.label||p.title||p.cable_name||p.route||p.id||'Regional linkage';
  function index(src,fc){
    const group=src.slice(4);
    if(!Object.values(groups).some(g=>g.includes(group)))return;
    fc.features.forEach((f,i)=>{
      if(!/LineString$/.test(f.geometry?.type))return;
      const id=group+'-'+i;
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
        items.push(row('route:'+key,title(f),key===selected?'Selected · highlighted':f.properties.category||f.properties.status||f.properties.scope||g.replace(/-/g,' ')));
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
    h.routeCard('<div class="spec-card"><small>'+esc(paths.get(key).group.replace(/-/g,' '))+'</small><h2>'+esc(title(f))+'</h2><p>'+esc(detail)+'</p><small>'+esc([p.date,p.status,p.source].filter(Boolean).join(' · '))+'</small>'+link+'<button data-go="route:'+esc(key)+'">Fit to route</button></div>');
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
  return {index,list,hit,clear,select,paths};
})();
