'use strict';
window.Roster=(()=>{
  const references=[
    ['BEN','FAB','Forces armées béninoises','state_military','https://www.gouv.bj/article/3459/'],
    ['TGO','FAT','Forces armées togolaises','state_military','https://www.defense.gouv.tg/ministere/les-armees'],
    ['PSE','PASF','Palestinian Authority security forces','regional_force','https://www.un.org/unispal/en/document/coi-report-2026-14oct26'],
    ['SDN','Beja','Beja Congress and Beja confederation references','context','https://digitallibrary.un.org/record/584709'],
    ['SDN','Free Lions','Rashaida Free Lions · Eastern Front historical record','context','https://digitallibrary.un.org/record/584709'],
    ['SDN','Beni Amer','Beni Amer community and reported local armed formations','context','https://sudantransparency.org/wp-content/uploads/2024/07/EasternSudanWeaponsEN.pdf'],
    ['SSD','Communal groups','Local armed youth and communal militias','context','https://peacekeeping.un.org/en/news/unmiss-calls-for-government-intervention-and-deployment-of-security-services-to'],
    ['ARE','ADIA','Abu Dhabi Investment Authority · sovereign investor','port_corp','https://www.adia.ae/'],
    ['SAU','PIF','Public Investment Fund · sovereign investor','port_corp','https://www.pif.gov.sa/'],
    ['EGY','CIB','Commercial International Bank','port_corp','https://www.cibeg.com/'],
    ['EGY','2Africa','2Africa cable consortium · regional landing network','port_corp','https://www.2africacable.net/'],
    ['QAT','QIA','Qatar Investment Authority','port_corp','https://www.qia.qa/']
  ];
  let rows=[];
  function extend(d){
    rows=d.entities;
    for(const [country_iso,short,name,entity_class,url] of references){
      const id='ref-'+country_iso.toLowerCase()+'-'+short.toLowerCase().replace(/ /g,'-');
      rows.push({country_iso,short,name,id,slug:id,entity_class,url,summary:entity_class==='context'?
        'Historical or community reference. No unified command, current activity or territorial control is implied.':'Directory entry only. No deployment or territorial control inferred.',
        sanctions_status:'No screening result attached.',sanctions_scope:'Consult the primary register.'});
    }
    for(const a of rows){
      if(a.country_iso==='ERI')a.blocs=[];
      if(a.id==='anurf-arduf')a.name+=' · also indexed under ANRUF';
      if(a.id==='sdn-splm-agar')a.name+=' · Agar';
      if(a.id==='splm-n-al-hilu')a.name+=' · Al-Hilu';
      if(a.id==='ext-israel')a.url='https://www.gov.il/en/departments/israel_defense_forces/govil-landing-page';
      if(a.id==='ext-qatar')a.url='https://www.mod.gov.qa/';
      if(a.country_iso==='SOM'&&!a.administration_note)a.administration_note='Somalia · subnational administration where applicable, ISO SOM.';
    }
    queueMicrotask(()=>window.RSI_DECK_HOOK?.render());
    return d;
  }
  const countries=()=>window.RSI_V2?.state.manifest?.scope_tiers||{};
  function directory(dim){
    const h=RSI_DECK_HOOK.esc;
    const list=rows.filter(a=>dim==='economic'?a.entity_class==='port_corp':dim==='sociological'?['ngo_agency','igo_coalition'].includes(a.entity_class):dim==='political'?['state_military','igo_coalition','regional_force'].includes(a.entity_class):!['ngo_agency','port_corp'].includes(a.entity_class));
    const scope=countries();
    list.sort((a,b)=>(scope[a.country_iso]||'z').localeCompare(scope[b.country_iso]||'z')||a.country_iso.localeCompare(b.country_iso)||a.name.localeCompare(b.name));
    return '<h2>'+({military:'Military',political:'Political',economic:'Economic',sociological:'Humanitarian'}[dim])+' actors</h2><p class="small">Directory coverage does not establish territorial control. Search by name or ISO.</p><input id="actorFilterInput" aria-label="Filter actors" placeholder="Name or ISO"><div id="actorDirList" class="list">'+list.map(a=>{
      const force=Factions.actors.get(a.id);
      return '<button data-entity="'+h(a.id)+'"><span>'+h(a.name)+'<small>'+h(a.country_iso)+' · '+(force?Factions.label(force):h(a.short))+'</small></span></button>';
    }).join('')+'</div>';
  }
  document.addEventListener('click',e=>{
    const id=e.target.closest('[data-entity]')?.dataset.entity;
    if(id){const a=rows.find(x=>x.id===id);if(a)Orbital.investigate({name:a.name,actor_id:id,faction:id})}
  });
  return {extend,directory};
})();
