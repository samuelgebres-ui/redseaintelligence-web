'use strict';
window.Scope=(()=>{
  const sea='EGY SDN ERI DJI SOM YEM SAU',horn=sea+' ETH SSD UGA KEN';
  const points=['Suez Canal','Bab el-Mandeb Strait','Cape of Good Hope','Strait of Hormuz','Gibraltar Strait','Bosporus Strait','Malacca Strait','Panama Canal'];
  // Presets are editorial views. Membership is independent of camera bounds and political blocs.
  const views={
    maritime_red_sea:[sea,'012','Red Sea Theater 7'],
    horn_substate_conflict:[horn,'012','Eritrean Region 11'],
    nile_valley_corridor:['EGY SDN SSD ETH ERI UGA KEN RWA BDI TZA COD','012','Nile River Valley Corridor'],
    greater_arabian_peninsula:['SAU YEM OMN ARE QAT BHR KWT IRQ IRN JOR','013','Greater Arabian Peninsula'],
    north_africa_sahara:['MAR DZA TUN LBY EGY SDN MRT MLI NER TCD BFA NGA TGO BEN','042','North Africa & Saharan Corridor'],
    levant_eastern_med:['PSE ISR JOR LBN SYR TUR EGY IRQ','045','Levant & Eastern Mediterranean'],
    macro39:[horn+' AFG ARE ARM AZE BDI BEN BFA BHR CAF COD DZA IRN IRQ ISR JOR KWT LBN LBY MAR MLI MRT NER NGA OMN PAK PSE QAT RWA SYR TCD TGO TUN TUR TZA','01234567','45-Country Macro']
  };
  for(const [key,v] of Object.entries(views)){
    v[0]=v[0].split(' ');
    const t=RSI.theaters.find(t=>t.id===key);
    if(t)t.label=v[2];
  }
  const id=()=>window.RSI_DECK_HOOK?.getState()?.r||'maritime_red_sea';
  const countries=()=>views[id()][0],has=iso=>countries().includes(iso);
  const name=iso=>iso==='SOM'?'Somalia':RSI.land.find(f=>f.properties.iso===iso)?.properties.name||iso;
  const cache=k=>window.RSI_V2?.state.cache['geo/'+k+'.geojson']?.features||[];
  function center(iso){
    const pin=cache('political-pins').find(f=>f.properties.country_iso===iso&&/capital/i.test(f.properties.kind));
    if(pin)return pin.geometry.coordinates;
    return cache('admin1-labels').find(f=>f.properties.country_iso===iso)?.geometry.coordinates;
  }
  function within([x,y]){
    const [w,s,e,n]=RSI.theaters.find(t=>t.id===id()).bbox;
    return x>=w&&x<=e&&y>=s&&y<=n;
  }
  const selected=()=>[...views[id()][1]].map(i=>points[i]);
  const clean=t=>String(t||'').replace(/Unspecified Violence/ig,'Reported violence').replace(/\s*·?\s*CAMEO\s*\d+/ig,'');
  return {id,countries,has,within,name,cache,center,clean,points:selected,label:()=>views[id()][2],views};
})();
