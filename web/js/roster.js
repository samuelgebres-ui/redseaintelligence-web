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
    ['QAT','QIA','Qatar Investment Authority','port_corp','https://www.qia.qa/'],
    ['CHE','IOM','International Organization for Migration','ngo_agency','https://www.iom.int/'],
    ...[
      ['HKG','Hutchison','Hutchison Ports','https://hutchisonports.com/'],
      ['CHE','MSC','Mediterranean Shipping Company','https://www.msc.com/'],
      ['DEU','Hapag-Lloyd','Hapag-Lloyd','https://www.hapag-lloyd.com/'],
      ['ARE','ADNOC','Abu Dhabi National Oil Company','https://www.adnoc.ae/'],
      ['QAT','QatarEnergy','QatarEnergy','https://www.qatarenergy.qa/'],
      ['SSD','DPOC','Dar Petroleum Operating Company','https://www.eia.gov/international/analysis/country/SDN'],
      ['SDN','GNPOC','Greater Nile Petroleum Operating Company · historical reference','https://www.eia.gov/international/analysis/country/SDN'],
      ['INT','AAE-1','Asia–Africa–Europe 1 cable system','https://www.aaeone.com/aaeportal/'],
      ['INT','EIG','Europe India Gateway cable system','https://www.submarinecablemap.com/submarine-cable/europe-india-gateway-eig'],
      ['INT','SEA-ME-WE 5','SeaMeWe-5 cable consortium','https://seamewe5.com/about/members/'],
      ['INT','SEACOM','SEACOM subsea network','https://seacom.com/'],
      ['EGY','CBE','Central Bank of Egypt','https://www.cbe.org.eg/'],
      ['SAU','SAMA','Saudi Central Bank','https://www.sama.gov.sa/'],
      ['ETH','NBE','National Bank of Ethiopia','https://nbe.gov.et/'],
      ['KEN','CBK','Central Bank of Kenya','https://www.centralbank.go.ke/'],
      ['ARE','CBUAE','Central Bank of the UAE','https://www.centralbank.ae/']
    ].map(([iso,short,name,url])=>[iso,short,name,'port_corp',url])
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
      if(a.id==='corp-esl')a.short='ESL / ESLSE';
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
  // These tags index regional subjects. They do not assign political membership
  // or establish a deployment, concession, service or current position.
  const links={
    'corp-dpworld':'EGY SOM SAU','corp-adports':'EGY JOR','corp-cmport':'DJI','corp-albayrak':'SOM',
    'ref-hkg-hutchison':'EGY PAK','ref-int-aae-1':'EGY DJI SAU YEM OMN ARE QAT PAK',
    'ref-int-eig':'EGY DJI SAU OMN ARE','ref-int-sea-me-we-5':'EGY DJI SAU YEM OMN ARE PAK TUR',
    'ref-int-seacom':'EGY DJI KEN TZA','ref-egy-2africa':'EGY DJI KEN TZA NGA SOM SAU',
    'igo-au':'SOM SDN SSD EGY KEN UGA DJI ERI','igo-igad':'SOM ETH SDN SSD KEN UGA DJI',
    'igo-rsc':'SAU EGY JOR SDN YEM ERI DJI SOM','igo-aes':'MLI NER BFA','igo-aes-jf':'MLI NER BFA',
    'igo-unifil':'LBN','ngo-unrwa':'PSE JOR LBN SYR','igo-unmiss':'SSD','igo-monusco':'COD'
  };
  const global=new Set(['corp-maersk','corp-cosco','corp-cmacgm','ref-che-msc','ref-deu-hapag-lloyd',
    'ngo-unhcr','ngo-ocha','ngo-wfp','ngo-icrc','ngo-msf','ref-che-iom','igo-un','igo-unsc','igo-icc','igo-icj']);
  const aid=new Set(['ngo-unhcr','ngo-ocha','ngo-wfp','ngo-icrc','ngo-msf','ref-che-iom','ngo-unrwa','ngo-unhcr-afpak','ngo-icrc-caucasus']);
  function directory(dim){
    const h=RSI_DECK_HOOK.esc;
    const states=Scope.countries(), macro=states.length>=45;
    const visible=a=>macro||Scope.has(a.country_iso)||(dim!=='military'&&global.has(a.id))||
      (links[a.id]||'').split(' ').some(iso=>iso&&Scope.has(iso));
    const list=rows.filter(a=>visible(a)&&(dim==='economic'?a.entity_class==='port_corp':
      dim==='sociological'?aid.has(a.id):dim==='political'?a.entity_class==='igo_coalition':
      !['ngo_agency','port_corp'].includes(a.entity_class)));
    const rank=a=>{const i=states.indexOf(a.country_iso);return i<0?states.length:i};
    list.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name));
    const roles=dim==='political'?states.map(iso=>
      '<button data-office="'+h(iso)+'"><span>'+h(Scope.name(iso))+'<small>'+h(iso)+' · Head of state · Foreign ministry</small></span></button>').join(''):'';
    return '<h2>'+({military:'Military',political:'Political',economic:'Economic',sociological:'Humanitarian'}[dim])+' actors</h2><p class="small">Directory entries indicate context only. No control or deployment inferred.</p><input id="actorFilterInput" aria-label="Filter actors" placeholder="Name or ISO"><div id="actorDirList" class="list">'+roles+list.map(a=>{
      const force=Factions.actors.get(a.id);
      const label=global.has(a.id)?'International':Scope.has(a.country_iso)?a.country_iso:'Regional reference';
      return '<button data-entity="'+h(a.id)+'"><span>'+h(a.name)+'<small>'+h(label)+' · '+(force?Factions.label(force):h(a.short))+'</small></span></button>';
    }).join('')+'</div>';
  }
  document.addEventListener('click',e=>{
    const iso=e.target.closest('[data-office]')?.dataset.office;
    if(iso&&Scope.has(iso)){
      Terminal.panels['Entity dossier']=node=>{
        node.innerHTML='<h3>'+RSI_DECK_HOOK.esc(Scope.name(iso))+'</h3><p>Head of state · Head of government · Minister for foreign affairs</p><p>Check the latest UN Protocol list for officeholders and effective dates. An entry does not establish territorial control.</p><a href="https://www.un.org/dgacm/en/content/protocol/hshgnfa" target="_blank" rel="noopener">UN Protocol directory ↗</a>';
      };
      Terminal.panel('Entity dossier',true);
      return;
    }
    const id=e.target.closest('[data-entity]')?.dataset.entity;
    if(id){const a=rows.find(x=>x.id===id);if(a)Orbital.investigate({name:a.name,actor_id:id,faction:id})}
  });
  return {extend,directory};
})();
