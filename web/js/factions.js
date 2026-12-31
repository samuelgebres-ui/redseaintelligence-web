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
  // Map editorial anchors. TDF and Fano share a family without adding a graph edge.
  const anchors={tdf:190,tplf:210,'fano-militias':157,afnm:139,endf:15,edf:268,saf:48,rsf:327,ola:248,eaf:78};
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
  const feature=f=>({...f,properties:mark(f.properties)});
  const ink=['coalesce',['get','ink'],neutral];
  const key=document.createElement('details');
  key.id='factions';key.hidden=true;key.open=innerWidth>780;
  key.innerHTML='<summary>Actor colors</summary><div></div><small>Similar hues suggest affinity, not a formal alliance. Slate = contested or unclear. Dashes and amber rings mark attributed reports.</small>';
  document.getElementById('stage').append(key);
  const esc=x=>window.RSI_DECK_HOOK.esc(x);
  const label=a=>'<b style="color:'+a.color+'">'+a.glyph+' '+esc(a.short)+'</b> · '+a.kind;
  function legend(m){
    if(key.hidden||!key.open||m!==RSI_DECK_HOOK.getMap())return;
    const layers=['pocket-fill','pocket-edge','lead-pins','lyr-military-control-solid','units','lyr-events-verified','lyr-events-ghost','live-signals','strike-claim','strike-verified','lyr-adsb-arcs','airlift-confirmed'];
    const ids=new Set(m.queryRenderedFeatures({layers:layers.filter(id=>m.getLayer(id))}).map(f=>f.properties.faction).filter(Boolean));
    if(ids.has('tplf+tdf')){ids.add('tplf');ids.add('tdf')}
    const visible=[...ids].map(id=>actors.get(id)).filter(Boolean).sort((a,b)=>a.h-b.h);
    key.querySelector('div').innerHTML=Object.entries(kinds).map(([kind,[glyph,caption]])=>{
      const group=visible.filter(a=>a.entity_class===kind);
      if(!group.length)return '';
      return '<div>'+caption+'</div>'+group.map(a=>'<b title="'+esc(a.name)+'" style="color:'+a.color+'">'+glyph+' '+esc(a.short)+'</b>').join('　');
    }).join('')||'No identified forces in view';
  }
  function install(m){
    const paint={'text-color':ink,'text-halo-color':'#0B0F14','text-halo-width':2};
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
  return {ready,mark,feature,ink,install,sync,actors,label};
})();
