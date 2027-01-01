'use strict';
window.Matrix=(()=>{
  const V=RSI_V2,S=V.state,H=RSI_DECK_HOOK;
  const slate='#475569';
  let map,last='',texture;
  function controls(){
    return S.controlMode!=='sovereign'?'<p class="small">Incumbent colors provide a baseline. Local control may differ.</p>':'';
  }
  // A single reusable Mercator atlas. Clip every island and interior ring before
  // drawing, so changing the camera never shifts a flag relative to its border.
  async function build(flags,features){
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    const merc=y=>Math.asinh(Math.tan(y*Math.PI/180))*180/Math.PI;
    canvas.width=4096;canvas.height=2560;
    const colors=new Map(flags.filter(f=>f.properties.kind==='capital').map(f=>[f.properties.country_iso,f.properties.flag]));
    let count=0;
    await Promise.all(features.map(async f=>{
      const code=colors.get(f.properties.country_iso);
      if(!code)return;
      const image=new Image();
      image.src='/assets/flags/'+code+'.svg';
      try{await image.decode()}catch{return}
      const path=new Path2D();
      let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
      const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
      for(const rings of polygons)for(const ring of rings){
        ring.forEach(([lon,lat],i)=>{
          const x=(lon+20)*40.96,y=(merc(46)-merc(lat))*canvas.height/(merc(46)-merc(-16));
          l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
          if(i)path.lineTo(x,y);else path.moveTo(x,y);
        });
        path.closePath();
      }
      g.save();g.clip(path,'evenodd');g.drawImage(image,l,t,r-l,b-t);g.restore();count++;
    }));
    canvas.dataset.countries=count;
    return canvas;
  }
  function flags(m){
    const features=Scope.cache('human-terrain'),pins=Scope.cache('political-pins');
    if(!features.length||!pins.length||m.getSource('country-flags'))return;
    if(!texture)texture=build(pins,features);
    texture.then(canvas=>{
      if(m!==H.getMap()||m.getSource('country-flags'))return;
      m.addSource('country-flags',{type:'canvas',canvas,animate:false,coordinates:[[-20,46],[80,46],[80,-16],[-20,-16]]});
      m.addLayer({id:'country-flags',source:'country-flags',type:'raster',layout:{visibility:'none'},paint:{'raster-opacity':.26,'raster-fade-duration':0}},'relief');
      last='';sync(m);
    });
  }
  function install(m){
    map=m;last='';
    const ghana=RSI.land.filter(f=>f.properties.iso==='GHA');
    m.addSource('coverage-context',{type:'geojson',data:{type:'FeatureCollection',features:ghana}});
    m.addLayer({id:'ghana-context',type:'fill',source:'coverage-context',layout:{visibility:'none'},paint:{'fill-color':slate,'fill-opacity':.22}},'relief');
    // Keep the entire footprint underneath sparse observations, including
    // countries where only a single pocket has usable evidence.
    const colors=Scope.views.macro39[0].slice().sort().flatMap((iso,i)=>
      [iso,'hsl('+Math.round(i*137.508%360)+',65%,60%)']);
    const palette=['match',['get','country_iso']];
    for(let i=0;i<colors.length;i+=2){
      const iso=colors[i];
      palette.push(iso,Factions.incumbent(iso)?.color||colors[i+1]);
    }
    palette.push('#38BDF8');
    m.addLayer({id:'incumbent-base',type:'fill',source:'src-human-terrain',
      layout:{visibility:'none'},paint:{'fill-color':palette,'fill-opacity':.22,
        'fill-antialias':false}},'lyr-military-control-solid');
    m.addLayer({id:'sovereign-base',type:'fill',source:'src-human-terrain',
      layout:{visibility:'none'},paint:{'fill-color':['match',['get','country_iso'],...colors,slate],
        'fill-opacity':.22}},'lyr-military-control-solid');
  }
  function sync(m){
    if(map!==m||!m.getLayer('incumbent-base'))install(m);
    const dim=H.getState().dim,political=dim==='political',military=dim==='military';
    const operational=S.controlMode!=='sovereign';
    const active=(military||political)&&(!S.soloLayer||S.soloLayer===(military?'military-control':'control-defacto'));
    const fill=active&&operational&&V.isLayerVisible(dim,military?'military-control':'control-defacto',dim);
    const overlay=active&&(!operational||S.controlMode==='split');
    if(overlay)flags(m);
    const {since,until}=RSIHistory.bounds();
    const key=[S.showCaution,S.revision,S.counts['military-control'],dim,active,operational,fill,overlay,since,until].join('|');
    if(key===last)return;
    last=key;
    const show=(id,on)=>m.setLayoutProperty(id,'visibility',on?'visible':'none');
    if(m.getLayer('country-flags'))show('country-flags',overlay);
    show('ghana-context',dim==='sociological');
    m.setFilter('lyr-political-flags',['==',['get','kind'],operational?'capital':'none']);
    show('incumbent-base',fill);
    show('sovereign-base',overlay&&!operational);
    V.syncDistricts(m,fill,until);
    if(!fill)return;

    // The scrubber end is the assessment cutoff. The start limits shift
    // reporting only. Expired observations never establish current control.
    const latest=new Map();
    const rows=S.cache['geo/military-control.geojson']?.features||[];
    for(const {properties:p} of rows){
      const iso=p.country_iso, pocket=['pocket','operational_pocket','contested_zone'].includes(p.feature_kind);
      if(iso==='ERI'||(!pocket&&['ETH',...V.coreCountries].includes(iso)))continue;
      if(!p.ink||p.corroboration_status!=='verified_multi_source'||p.counts_in_totals===false)continue;
      const date=p.as_of_utc||p.date;
      if(!date||date.slice(0,10)>until)continue;
      const key=iso+'/'+(pocket?'pocket/'+(p.pocket_id||p.record_id||p.controlIndex):p.code||p.record_id||p.controlIndex);
      if(!latest.has(key)||latest.get(key).date<date)latest.set(key,{date,p});
    }
    const selected=[];
    for(const {p} of latest.values()){
      if(p.valid_until&&p.valid_until.slice(0,10)<until)continue;
      selected.push(p.controlIndex);
    }
    const verified=['in',['get','controlIndex'],['literal',selected]];
    for(const id of ['lyr-military-control-solid','lyr-control-defacto-fill']){
      m.setFilter(id,verified);
      m.setPaintProperty(id,'fill-color',Factions.ink);
      // Keep matching records pickable without double-tinting the baseline.
      m.setPaintProperty(id,'fill-opacity',['case',['==',Factions.ink,
        m.getPaintProperty('incumbent-base','fill-color')],0,.22]);
    }
  }
  function pick(m,pt){
    if(!m.getLayer('incumbent-base')||m.getLayoutProperty('incumbent-base','visibility')!=='visible')return null;
    const layers=['pocket-fill','pocket-edge','core-control-fill','eth-control-fill','lyr-military-control-solid','lyr-control-defacto-fill','incumbent-base'];
    const hits=m.queryRenderedFeatures(pt,{layers:layers.filter(id=>m.getLayer(id))});
    const feature=hits.find(f=>f.layer.id.startsWith('pocket-'))||hits[0];
    if(!feature)return null;
    const p=feature.properties,esc=H.esc;
    if(feature.layer.id.startsWith('pocket-'))return {feature,tooltipHtml:
      '<strong style="color:#F59E0B">Attributed OSINT — Treat With Caution</strong><br>'+esc(p.tag||p.name||p.country_iso)};
    if(feature.layer.id==='core-control-fill')return {feature,tooltipHtml:V.coreCard(p)};
    if(feature.layer.id==='eth-control-fill')return {feature,tooltipHtml:V.districtCard(p)};
    const reports=new Set(hits.filter(h=>h.properties.feature_kind&&h.properties.tag).map(h=>h.properties.tag));
    const actor=Factions.incumbent(p.country_iso);
    const date=p.as_of_utc||p.date;
    const shift=p.shift_date||p.territorial_shift_utc||(p.territorial_shift===true||p.sub_type==='territorial_shift'?date:null);
    const range=RSIHistory.bounds(),[win,,start]=RSIHistory.key().split('/');
    const period=start?range.since+' – '+range.until:win==='all'?'all-time':win;
    const status=shift&&RSIHistory.overlaps(shift)?'Verified territorial shift · '+shift.slice(0,10):
      (date?'Last confirmed baseline':'Baseline incumbent')+' · No verified shift in '+period+' window';
    return {feature,tooltipHtml:'<strong>'+esc(p.region_name||p.name||p.country_iso)+' · '+
      esc(reports.size>1?[...reports].join(' / '):p.tag||actor?.short||p.country_iso)+'</strong><br>'+esc(status)+
      '<br><small>'+esc(date?'Last assessment · '+date.slice(0,10):'Reference only · Local control may differ')+'</small>'};
  }
  return {controls,sync,pick};
})();
