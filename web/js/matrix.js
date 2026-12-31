'use strict';
window.Matrix=(()=>{
  const V=RSI_V2,S=V.state,H=RSI_DECK_HOOK;
  const missing='No verified control data in window',slate='#475569';
  let map,last='',texture;
  function controls(){
    return S.controlMode==='defacto'?'<p class="small">■ Slate · '+missing+'</p>':'';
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
    m.addLayer({id:'ghana-context',type:'fill',source:'coverage-context',paint:{'fill-color':slate,'fill-opacity':.22}},'relief');
    // Keep the entire footprint underneath sparse observations, including
    // countries where only a single pocket has usable evidence.
    const colors=Scope.views.macro39[0].slice().sort().flatMap((iso,i)=>
      [iso,'hsl('+Math.round(i*137.508%360)+',65%,60%)']);
    m.addLayer({id:'control-gaps',type:'fill',source:'src-human-terrain',
      layout:{visibility:'none'},paint:{'fill-color':slate,'fill-opacity':.22,
        'fill-antialias':false}},'lyr-military-control-solid');
    m.addLayer({id:'sovereign-base',type:'fill',source:'src-human-terrain',
      layout:{visibility:'none'},paint:{'fill-color':['match',['get','country_iso'],...colors,slate],
        'fill-opacity':.22}},'lyr-military-control-solid');
  }
  function sync(m){
    if(map!==m||!m.getLayer('control-gaps'))install(m);
    const dim=H.getState().dim,political=dim==='political',military=dim==='military';
    const operational=S.controlMode==='defacto';
    const active=(military||political)&&(!S.soloLayer||S.soloLayer===(military?'military-control':'control-defacto'));
    const fill=active&&operational&&V.isLayerVisible(dim,military?'military-control':'control-defacto',dim);
    const overlay=active&&!operational;
    if(overlay)flags(m);
    const {since,until}=RSIHistory.bounds();
    const key=[S.counts['military-control'],dim,active,operational,fill,overlay,since,until].join('|');
    if(key===last)return;
    last=key;
    const show=(id,on)=>m.setLayoutProperty(id,'visibility',on?'visible':'none');
    if(m.getLayer('country-flags'))show('country-flags',overlay);
    show('ghana-context',fill||dim==='sociological');
    m.setFilter('lyr-political-flags',['==',['get','kind'],operational?'capital':'none']);
    show('control-gaps',fill);
    show('sovereign-base',overlay);
    const labels='lyr-admin1-labels';
    m.setLayoutProperty(labels,'text-field',['get','name']);
    if(!fill)return;

    // A region-wide attribution in Ethiopia or Sudan is not an operational pocket.
    const rows=S.cache['geo/military-control.geojson']?.features||[];
    const regions=new Set(),latest=new Map();
    for(const {properties:p} of rows){
      if(!p.ink||p.corroboration_status!=='verified_multi_source')continue;
      if(['ETH','SDN'].includes(p.country_iso)&&p.feature_kind!=='pocket')continue;
      if(p.country_iso!=='ERI'&&!RSIHistory.overlaps(p.as_of_utc||p.date,p.valid_until))continue;
      const day=(p.as_of_utc||p.date||'').slice(0,10);
      const id=p.code||p.record_id;
      if(id&&day&&day>(latest.get(id)||''))latest.set(id,day);
      if(p.code&&p.feature_kind!=='pocket')regions.add(p.code);
    }
    const date=['slice',['coalesce',['get','as_of_utc'],['get','date'],''],0,10];
    const verified=['all',['!=',['coalesce',['get','ink'],''],''],['==',['get','corroboration_status'],'verified_multi_source'],
      ['any',['==',['get','feature_kind'],'pocket'],['!',['in',['get','country_iso'],['literal',['ETH','SDN']]]]],
      ['any',['==',['get','country_iso'],'ERI'],['all',['!=',date,''],['<=',date,until],
        ['>=',['coalesce',['get','valid_until'],date],since]]]];
    if(latest.size)verified.push(['>=',date,['coalesce',['get',['coalesce',['get','code'],['get','record_id'],''],['literal',Object.fromEntries(latest)]],'']]);
    const name=['coalesce',['get','name'],['get','country_iso'],''];
    m.setLayoutProperty(labels,'text-field',['case',
      ['in',['get','code'],['literal',[...regions]]],name,
      ['concat',name,'\n',missing]]);
    for(const id of ['lyr-military-control-solid','lyr-control-defacto-fill']){
      m.setFilter(id,verified);
      m.setPaintProperty(id,'fill-color',Factions.ink);
    }
  }
  return {controls,sync};
})();
