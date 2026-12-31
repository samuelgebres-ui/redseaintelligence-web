'use strict';
window.Matrix=(()=>{
  const V=RSI_V2,S=V.state,H=RSI_DECK_HOOK;
  const missing='No verified control data in window',slate='#475569';
  // Stable sovereign hues are independent of sector, actor affiliations and time.
  const hues={
    AFG:192,ARE:330,ARM:107,AZE:245,BDI:22,BEN:160,BFA:297,BHR:75,CAF:212,
    COD:350,DJI:60,DZA:265,EGY:42,ERI:172,ETH:317,IRN:95,IRQ:232,ISR:10,
    JOR:147,KEN:285,KWT:62,LBN:200,LBY:337,MAR:115,MLI:252,MRT:30,NER:167,
    NGA:305,OMN:82,PAK:270,PSE:287,QAT:135,RWA:272,SAU:55,SDN:222,SOM:132,
    SSD:102,SYR:303,TCD:17,TGO:15,TUN:292,TUR:70,TZA:207,UGA:345,YEM:122
  };
  let map,flags=false,opacity=80,last='';
  function controls(){
    if(S.controlMode==='defacto')return '<p class="small"><span style="color:#94A3B8">■ Slate</span> · '+missing+'</p>';
    return '<div class="row"><button type="button" id="sovereignFlags" aria-pressed="'+flags+'">Sovereign flags</button><output for="flagOpacity" id="flagPercent">'+opacity+'%</output></div>'+
      '<label class="tint">Flag opacity<input type="range" id="flagOpacity" min="0" max="100" step="5" value="'+opacity+'" '+(flags?'':'disabled')+'></label>';
  }
  document.addEventListener('click',e=>{
    if(e.target.id!=='sovereignFlags')return;
    flags=!flags;
    e.target.setAttribute('aria-pressed',String(flags));
    document.getElementById('flagOpacity').disabled=!flags;
    H.paint();
  });
  document.addEventListener('input',e=>{
    if(e.target.id!=='flagOpacity')return;
    opacity=Number(e.target.value);
    document.getElementById('flagPercent').textContent=opacity+'%';
    if(map?.getLayer('sovereign-flags'))map.setPaintProperty('sovereign-flags','icon-opacity',opacity/100);
  });
  function install(m){
    map=m;last='';
    const colors=['match',['get','country_iso']];
    for(const [iso,hue] of Object.entries(hues))colors.push(iso,'hsl('+hue+',78%,64%)');
    colors.push(slate);
    for(const [id,source,color] of [
      ['sovereign-colors','src-human-terrain',colors],
      ['control-gaps','src-human-terrain',slate],
      ['control-local-gaps','src-military-control',slate]
    ]){
      m.addLayer({id,type:'fill',source,layout:{visibility:'none'},
        paint:{'fill-color':color,'fill-opacity':.22,'fill-antialias':false}},'lyr-military-control-solid');
    }
    m.addLayer({id:'sovereign-flags',type:'symbol',source:'src-political-pins',
      filter:['==',['get','kind'],'capital'],
      layout:{visibility:'none','icon-image':['concat','flag-',['get','flag']],
        'icon-size':['interpolate',['linear'],['zoom'],1,.82,5,1.35,8,1.6],
        'icon-allow-overlap':true,'icon-ignore-placement':true},
      paint:{'icon-opacity':opacity/100}});
  }
  function sync(m){
    if(map!==m||!m.getLayer('sovereign-colors'))install(m);
    const dim=H.getState().dim,political=dim==='political',military=dim==='military';
    const operational=S.controlMode==='defacto';
    const active=(military||political)&&(!S.soloLayer||S.soloLayer===(military?'military-control':'control-defacto'));
    const fill=active&&operational&&V.isLayerVisible(dim,military?'military-control':'control-defacto',dim);
    const overlay=flags&&active&&!operational;
    const {since,until}=RSIHistory.bounds();
    const key=[S.counts['military-control'],dim,active,operational,fill,overlay,since,until].join('|');
    if(key===last)return;
    last=key;
    const show=(id,on)=>m.setLayoutProperty(id,'visibility',on?'visible':'none');
    show('sovereign-colors',active&&!operational);
    show('sovereign-flags',overlay);
    // The capital layer keeps the contested badges while the optional overlay owns state flags.
    m.setFilter('lyr-political-flags',['in',['get','kind'],['literal',overlay?['contested']:['capital','contested']]]);
    show('control-gaps',fill);
    show('control-local-gaps',fill);
    if(!fill)return;

    // The two neutral masks are disjoint. Never tint a corroborated area twice.
    // A region-wide attribution in Ethiopia or Sudan is not an operational pocket.
    const rows=S.cache['geo/military-control.geojson']?.features||[];
    const covered=new Set();
    for(const {properties:p} of rows){
      if(!p.ink||p.corroboration_status!=='verified_multi_source')continue;
      if(['ETH','SDN'].includes(p.country_iso)&&p.feature_kind!=='pocket')continue;
      if(p.country_iso!=='ERI'&&!RSIHistory.overlaps(p.as_of_utc||p.date,p.valid_until))continue;
      covered.add(p.country_iso);
    }
    const date=['slice',['coalesce',['get','as_of_utc'],['get','date'],''],0,10];
    const verified=['all',['has','ink'],['==',['get','corroboration_status'],'verified_multi_source'],
      ['any',['==',['get','feature_kind'],'pocket'],['!',['in',['get','country_iso'],['literal',['ETH','SDN']]]]],
      ['any',['==',['get','country_iso'],'ERI'],['all',['!=',date,''],['<=',date,until],
        ['>=',['coalesce',['get','valid_until'],date],since]]]];
    const hasCoverage=['in',['get','country_iso'],['literal',[...covered]]];
    m.setFilter('control-gaps',['!',hasCoverage]);
    m.setFilter('control-local-gaps',['all',hasCoverage,['!',verified]]);
    for(const id of ['lyr-military-control-solid','lyr-control-defacto-fill']){
      m.setFilter(id,verified);
      m.setPaintProperty(id,'fill-color',Factions.ink);
    }
  }
  return {controls,sync};
})();
