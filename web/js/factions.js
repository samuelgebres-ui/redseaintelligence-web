'use strict';
// Hue represents a visual neighborhood, never proof of a pact or of control.
window.Factions=(()=>{
  const kinds={
    state_military:['■','State'],regional_force:['▲','Regional force'],
    paramilitary_nsa:['◆','Paramilitary / armed group'],igo_coalition:['●','Coalition'],
    pmc_mercenary:['✚','Contractor']
  };
  const neutral='#94A3B8',actors=new Map(),aliases=new Map();
  const distance=(a,b)=>180-Math.abs(180-Math.abs(a-b));
  // Map editorial anchors. Explicit neighbor contrast across all 44 countries (CAF 172 vs TCD 36 = 136° separation).
  const anchors={
    tdf:190,tplf:210,'fano-militias':157,afnm:139,endf:15,edf:268,saf:48,rsf:327,ola:248,eaf:78,
    'faca-car':172,'ant-chad':36,'fardc':220,'naf-nigeria':128,'fan-niger':292,'lby-gnu':62,
    'anp-algeria':148,'far-morocco':10,'pak-forces':135,'afg-iea-taliban':28,'irn-artesh':275,
    'tur-tsk':350,'syr-trans-army':95,'isf-iraq':205,'arm-forces':255,'aze-forces':185,
    'ref-ben-fab':195,'ref-tgo-fat':310,'fabf-burkina':54,'fama-mali':240,'mrt-forces':112,
    'taf-tunisia':335,'rdf-rwanda':142,'fdnb-burundi':304,'tpdf-tanzania':88,'updf':24,'kdf':162,
    'sspdf':298,'jaf-jordan':42,'laf-lebanon':198,'ext-israel':228,'ref-pse-pasf':146
  };
  function build(data){
    for(const a of data.entities){
      if(!Object.hasOwnProperty.call(kinds,a.entity_class))continue;
      const id=a.id;
      actors.set(id,{...a,links:[],h:anchors[id]});
      for(const alias of [id,a.slug,a.name,a.short]){
        if(!alias)continue;
        const key=alias.trim().toLowerCase();
        aliases.set(key,aliases.has(key)&&aliases.get(key)!==id?null:id);
      }
    }
    // Direct ties only. Supply, commerce and common adversaries do not establish alignment.
    for(const e of data.edges){
      const a=actors.get(e.source),b=actors.get(e.target);
      const hostile=e.rel_type==='kinetic_hostility';
      if(!a||!b||(!hostile&&[a,b].some(x=>x.country_iso==='ERI'))||(!hostile&&(e.rel_type!=='defense_pact_coalition'||e.corroboration_status!=='verified_multi_source')))continue;
      a.links.push({peer:b,hostile});b.links.push({peer:a,hostile});
    }
    const ordered=[...actors.values()].sort((a,b)=>b.links.length-a.links.length||a.id.localeCompare(b.id,'en'));
    const hues=Array.from({length:72},(_,i)=>i*5);
    // Prefer contrast on hostile edges, then proximity for pacts and separation locally.
    for(let pass=0;pass<5;pass++)for(const a of ordered){
      if(anchors[a.id]!==undefined)continue;
      const neighbors=ordered.filter(b=>a!==b&&a.country_iso===b.country_iso&&b.h!==undefined);
      const offset=[...a.id].reduce((s,c)=>s+c.charCodeAt(0),0)%hues.length;
      let best=Infinity;
      for(let i=0;i<hues.length;i++){
        const h=hues[(i+offset)%hues.length];
        let score=0;
        for(const {peer,hostile} of a.links){
          if(peer.h===undefined)continue;
          const d=distance(h,peer.h);
          score+=hostile?10*Math.max(0,95-d)**2:(d-28)**2;
        }
        for(const b of neighbors)score+=3*Math.max(0,28-distance(h,b.h))**2;
        if(score<best){best=score;a.h=h}
      }
    }
    const used=new Set();
    for(const a of ordered){
      [a.glyph,a.kind]=kinds[a.entity_class];
      let l=a.entity_class==='state_military'?66:56;
      while(used.has(a.h+'-'+l))l++;
      used.add(a.h+'-'+l);
      a.color='hsl('+a.h+',88%,'+l+'%)';
    }
    return data;
  }
  const ready=fetch('/snapshots/actors/constellation-entities-v3.json').then(r=>r.json()).then(d=>window.Roster?Roster.extend(d):d).then(build).catch(()=>null);
  const lookup=x=>typeof x==='string'?actors.get(aliases.get(x.trim().toLowerCase())):undefined;
  function identify(p){
    // Never attribute by country, proximity, or one side of a multi-party event.
    if(/\b(contested|disputed|battleground)\b/i.test(p.name||''))return;
    const explicit=lookup(p.actor_id)||lookup(p.actor_code)||lookup(p.actor_label)||(!p.folder&&lookup(p.actor));
    if(explicit)return explicit;
    if(p.actor_tags||p.actors){
      const tags=p.actor_tags||p.actors;
      return lookup(Array.isArray(tags)?(tags.length===1?tags[0]:''):tags);
    }
    if(!p.folder)return;
    if(/clashes between|against|ambush/i.test(p.name))return;
    const names=new Set((p.name||'').toUpperCase().match(/\b(?:AFNM|FANO|TDF|TPLF|OLA|ENDF|SAF|RSF|EDF|TPF)\b/g)||[]);
    if(names.size===1)return lookup([...names][0]);
    if(names.size)return;
    return lookup({'OLA':'ola','FANO ACTIVITIES':'Fano','TPLF CONTROLLED':'TPLF','Ethiopian Federal Forces and Co.':'ENDF'}[p.folder]);
  }
  function mark(p){
    if(p.folder&&/\bTPLF-TDF\b/i.test(p.name)&&!/(contested|clash|against|\b(?:ENDF|EDF|FANO|OLA|TPF)\b)/i.test(p.name)&&actors.has('tdf')&&actors.has('tplf')){
      return {...p,faction:'tplf+tdf',ink:'hsl(200,88%,60%)',tag:'TPLF + TDF'};
    }
    const a=identify(p);
    return a?{...p,faction:a.id,ink:a.color,tag:a.short}:p;
  }
  // Explicit data-provider identifiers. The same abbreviation can have different
  // meanings across states. Country alone is never used to assign a force.
  const controller={
    'AFG:IEA':'afg-iea-taliban','ARE:UAE-AF':'are-forces','ARM:ARM-AF':'arm-forces',
    'AZE:AZE-AF':'aze-forces','BDI:FDNB':'fdnb-burundi','BFA:FABF':'fabf-burkina',
    'BHR:BDF':'bhr-bdf','CAF:FACA':'faca-car','COD:FARDC':'fardc','DJI:FAD':'fad-djibouti',
    'DZA:ANP':'anp-algeria','EGY:EAF':'eaf','ERI:EDF':'edf','IRN:IRN':'ext-iran',
    'IRQ:ISF-PMF':'isf-iraq+irq-pmf','IRQ:KRG':'irq-peshmerga','ISR:IDF':'ext-israel',
    'JOR:JAF':'jaf-jordan','KEN:KDF':'kdf','KWT:KAF':'kwt-forces','LBN:LAF':'laf-lebanon',
    'LBY:GNU':'lby-gnu','LBY:LNA':'lby-lna','MAR:FAR':'far-morocco','MLI:FAMA':'fama-mali',
    'MRT:MAF':'mrt-forces','NER:FAN':'fan-niger','NGA:NAF':'naf-nigeria','OMN:SAF-OMN':'omn-forces',
    'PAK:PAK-AF':'pak-forces','QAT:QAF':'ext-qatar','RWA:RDF':'rdf-rwanda','SAU:RSAF':'saudi-armed-forces',
    'SOM:SNA':'sna','SOM:SOM-PL':'puntland-forces','SOM:SOM-SL':'somaliland-forces',
    'SSD:SSPDF':'sspdf','TCD:ANT':'ant-chad','TUN:TAF':'taf-tunisia','TUR:TUR':'tur-tsk',
    'TZA:TPDF':'tpdf-tanzania','UGA:UPDF':'updf','YEM:ANSAR-ALLAH':'ansar-allah-houthis',
    'YEM:STC-PLC':'stc-yemen+yemen-plc-army'
  };
  // Explicit local references where a country has multiple forces or aliases.
  // This lookup is for cartographic context only. Never use it to attribute events.
  const defaults={
    ETH:'endf',SDN:'saf',ERI:'edf',SOM:'sna',EGY:'eaf',YEM:'yemen-plc-army',
    LBY:'lby-gnu',IRQ:'isf-iraq',SYR:'syr-trans-army',IRN:'irn-artesh',
    ARM:'arm-forces',ARE:'are-forces',TUR:'tur-tsk',PSE:'ref-pse-pasf',
    BEN:'ref-ben-fab',TGO:'ref-tgo-fat'
  };
  function incumbent(iso){
    if(defaults[iso])return actors.get(defaults[iso]);
    const local=[...actors.values()].filter(a=>a.country_iso===iso&&a.entity_class==='state_military');
    return local.length===1?local[0]:undefined;
  }
  function feature(f){
    const p=f.properties;
    if(['pocket','operational_pocket','contested_zone'].includes(p.feature_kind)){
      const forces=[...new Set([...(Array.isArray(p.actor_ids)?p.actor_ids:[]),p.actor_id,p.actor_code]
        .map(lookup).filter(Boolean))];
      const contested=p.feature_kind==='contested_zone'||p.contested===true||forces.length>1;
      if(contested)return {...f,properties:{...p,ink:'#F59E0B',tag:'Contested · '+(forces.map(a=>a.short).join(' / ')||p.actor_label||p.name),faction:forces.map(a=>a.id).join('+')}};
      if(forces.length)return {...f,properties:mark({...p,actor_id:forces[0].id})};
      return {...f,properties:mark(p)};
    }
    if(!p.region_name||!p.actor_code)return {...f,properties:mark(p)};
    const faction=controller[p.country_iso+':'+p.actor_code];
    if(!faction||p.corroboration_status!=='verified_multi_source')return f;
    const [a,b]=faction.split('+').map(id=>actors.get(id));
    if(!a||(!b&&faction.includes('+')))return f;
    const ink=b?'hsl('+((a.h+((b.h-a.h+540)%360-180)/2+360)%360)+',76%,62%)':a.color;
    const properties={...p,faction,ink,tag:b?a.short+' + '+b.short:a.short};
    if(p.country_iso==='SOM')properties.administration_note=p.actor_label;
    return {...f,properties};
  }
  const ink=['coalesce',['get','ink'],neutral];
  const key=document.createElement('details');
  key.id='factions';key.hidden=true;key.open=innerWidth>780;
  key.innerHTML='<summary>Actor colors</summary><div></div><small>Similar hues suggest affinity, not a formal alliance. Baseline colors indicate incumbents. Local control may differ. Amber dashes and rings mark attributed reports.</small>';
  document.getElementById('stage').append(key);
  const esc=x=>window.RSI_DECK_HOOK.esc(x);
  const label=a=>'<b style="color:'+a.color+'">'+a.glyph+' '+esc(a.short)+'</b> · '+a.kind;
  function legend(m){
    if(key.hidden||!key.open||m!==RSI_DECK_HOOK.getMap())return;
    const layers=['incumbent-base','core-control-fill','pocket-fill','pocket-edge','lead-pins','lyr-military-control-solid','units','lyr-events-verified','lyr-events-ghost','live-signals','strike-claim','strike-verified','lyr-adsb-arcs','airlift-confirmed'];
    const ids=new Set(),districts=new Map();
    for(const f of m.queryRenderedFeatures({layers:layers.filter(id=>m.getLayer(id))})){
      const p=f.properties;
      if(f.layer.id==='core-control-fill'&&p.actor_code){
        districts.set(p.actor_code,p);
      }else if(f.layer.id==='incumbent-base'||f.layer.id==='core-control-fill'){
        const actor=incumbent(p.country_iso);
        if(actor)ids.add(actor.id);
      }else if(p.faction)ids.add(p.faction);
    }
    for(const id of ids)if(id.includes('+'))for(const part of id.split('+'))ids.add(part);
    const visible=[...ids].map(id=>actors.get(id)).filter(Boolean).sort((a,b)=>a.h-b.h);
    const districtKey=districts.size?'<div>Admin-2 assessments</div>'+[...districts.values()].map(p=>
      '<b title="'+esc(p.actor_label)+'" style="color:'+esc(p.color)+'">■ '+esc(p.actor_code)+'</b>').join('　'):'';
    key.querySelector('div').innerHTML=districtKey+Object.entries(kinds).map(([kind,[glyph,caption]])=>{
      const group=visible.filter(a=>a.entity_class===kind);
      if(!group.length)return '';
      return '<div>'+caption+'</div>'+group.map(a=>'<b title="'+esc(a.name)+'" style="color:'+a.color+'">'+glyph+' '+esc(a.short)+'</b>').join('　');
    }).join('')||'No identified forces in view';
  }
  function install(m){
    const paint={'text-color':ink,'text-halo-color':'#0B0F14','text-halo-width':2};
    if(m.getSource('src-countries')&&!m.getLayer('incumbent-border')){
      m.addLayer({id:'incumbent-border',type:'line',source:'src-countries',paint:{'line-color':'#0B0F14','line-width':1.8,'line-opacity':.85}},'relief');
    }
    m.addLayer({id:'actor-labels',source:'pockets',type:'symbol',minzoom:5,
      filter:['all',['has','tag'],['==',['geometry-type'],'Polygon']],
      layout:{'text-field':['get','tag'],'text-font':['Noto Sans Regular'],'text-size':13,'text-padding':16},paint});
    for(const id of ['units','lyr-events-verified','lyr-events-ghost','live-signals','strike-verified','strike-claim']){
      const layer=m.getLayer(id);
      if(!layer)continue;
      const filter=['all',['has','ink']];
      if(m.getFilter(id))filter.push(m.getFilter(id));
      m.addLayer({id:'actor-'+id,source:layer.source,type:'circle',minzoom:layer.minzoom||2,filter,
        paint:{'circle-color':'#0B0F14','circle-opacity':.55,'circle-stroke-color':ink,'circle-stroke-width':3,
          'circle-stroke-opacity':['case',['any',['==',['get','status'],'verified_multi_source'],['==',['get','corroboration_status'],'verified_multi_source']],1,.45],
          'circle-radius':['interpolate',['linear'],['zoom'],2,7,8,14]}},id);
    }
    m.on('idle',()=>legend(m));
    m.on('moveend',()=>legend(m));
    key.ontoggle=()=>legend(m);
  }
  function sync(m,military){
    key.hidden=!military;
    for(const id of ['units','lyr-events-verified','lyr-events-ghost','live-signals','strike-verified','strike-claim']){
      const halo='actor-'+id;
      if(!m.getLayer(halo))continue;
      const visibility=military&&m.getLayoutProperty(id,'visibility')!=='none'?'visible':'none';
      if(m.getLayoutProperty(halo,'visibility')!==visibility)m.setLayoutProperty(halo,'visibility',visibility);
      const filter=m.getFilter(id);
      if(filter)m.setFilter(halo,['all',['has','ink'],filter]);
    }
    legend(m);
  }
  return {incumbent,ready,mark,feature,ink,install,sync,actors,label};
})();
