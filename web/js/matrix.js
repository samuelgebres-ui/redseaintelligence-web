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

  // =========================================================================
  // UNIFIED HARBOR INK WORKSPACE (GRAPH & TABLE ACROSS ALL 4 DIMENSIONS)
  // =========================================================================
  const DIM_META={
    military:{
      title:'Military Kinetic & Force Matrix',
      sub:'Kinetic incidents, strikes, force posture, and regional security corridors.',
      accent:'var(--ox)',
      leftLabel:'Kinetic & Force Vectors',
      rightLabel:'Primary Sources & Feeds'
    },
    economic:{
      title:'Economic & Trade Corridors & Ports',
      sub:'Maritime chokepoints, strategic ports, shipping routes, and trade disruptions.',
      accent:'var(--teal)',
      leftLabel:'Corridors & Trade Vectors',
      rightLabel:'Maritime & Market Sources'
    },
    political:{
      title:'Political Coalitions & Governance',
      sub:'Diplomatic alignments, sanctions, sovereign governance, and bilateral treaties.',
      accent:'var(--b)',
      leftLabel:'Governance & Coalition Vectors',
      rightLabel:'Diplomatic & Wire Sources'
    },
    sociological:{
      title:'Sociological Displacement & Human Terrain',
      sub:'Displacement corridors, refugee camps, humanitarian access, and civilian impact.',
      accent:'var(--a)',
      leftLabel:'Humanitarian & Terrain Vectors',
      rightLabel:'Relief & Field Sources'
    }
  };

  const WS={
    mode:'table',      // 'graph' | 'table' | 'feed'
    query:'',
    statusFilter:'all', // 'all' | 'verified' | 'attributed'
    sortKey:'utc',
    sortDir:-1,
    page:0,
    pageSize:50,
    selectedNode:null,
    rendering:false
  };

  const esc=H.esc;
  const isVerified=s=>s===(window.Terminal?.verified||'verified_multi_source');
  const isArchive=s=>s==='external_dataset'||s==='provisional';

  function statusTier(s){
    if(isVerified(s))return 'verified';
    if(isArchive(s))return 'archive';
    return 'attributed';
  }

  function statusBadgeHtml(s){
    const tier=statusTier(s);
    if(tier==='verified'){
      return '<span style="display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:4px;font:700 10px/1 var(--fm,monospace);letter-spacing:.05em;text-transform:uppercase;color:var(--teal);border:1px solid var(--teal);background:rgba(15,103,95,.14);white-space:nowrap"><span style="width:6px;height:6px;border-radius:50%;background:var(--teal)"></span>VERIFIED</span>';
    }
    if(tier==='archive'){
      return '<span style="display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:4px;font:700 10px/1 var(--fm,monospace);letter-spacing:.05em;text-transform:uppercase;color:var(--b);border:1px solid var(--b);background:rgba(7,91,131,.14);white-space:nowrap"><span style="width:6px;height:6px;border-radius:50%;background:var(--b)"></span>ARCHIVE</span>';
    }
    return '<span style="display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:4px;font:700 10px/1 var(--fm,monospace);letter-spacing:.05em;text-transform:uppercase;color:var(--a);border:1px solid var(--a);background:rgba(245,158,11,.14);white-space:nowrap"><span style="width:6px;height:6px;border-radius:50%;background:var(--a)"></span>ATTRIBUTED</span>';
  }

  function cleanCategory(cat){
    if(!cat)return 'General';
    return String(cat).replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  }

  function collectScopedRecords(){
    const dim=H.getState().dim||'military';
    const base=(window.Terminal?.rows?.()||[]).map(r=>({
      id:r.id||'',
      utc:r.utc||'',
      date:String(r.utc||'').slice(0,10)||'—',
      category:r.category||r.kind||'event',
      iso:r.iso||'—',
      location:r.location||(r.iso&&window.Scope?.name?.(r.iso))||r.iso||'Regional',
      summary:r.summary||r.id||'Intelligence record',
      status:r.status||'single_source_unverified',
      sources:r.sources||'RSI Ledger',
      xy:Array.isArray(r.xy)&&r.xy.length>=2?r.xy:null,
      kind:r.kind||'Event',
      facts:r.facts||'',
      claim:r.claim||'',
      corridorId:null
    }));

    // Enrich with dimension-specific structural entities when helpful (corridors, ports, camps)
    const seen=new Set(base.map(r=>r.id));
    if(dim==='economic'&&window.Corridors?.list){
      for(const c of window.Corridors.list()){
        const id='COR-'+(c.id||c.name);
        if(seen.has(id))continue;
        seen.add(id);
        const coords=c.center||(Array.isArray(c.coordinates)&&c.coordinates[0])||null;
        const iso=(c.countries&&c.countries[0])||c.iso||'RED';
        base.push({
          id,
          utc:RSIHistory?.bounds?.().until||'',
          date:RSIHistory?.bounds?.().until||'Active',
          category:c.type||'maritime_corridor',
          iso,
          location:c.name||'Strategic Corridor',
          summary:(c.name||'Corridor')+(c.status?' · '+c.status:'')+(c.note?' — '+c.note:''),
          status:window.Terminal?.verified||'verified_multi_source',
          sources:'RSI Corridor Registry',
          xy:Array.isArray(coords)&&coords.length>=2?coords:null,
          kind:'Corridor',
          facts:c.note||'',
          claim:'',
          corridorId:c.id||null
        });
      }
    }
    if(dim==='sociological'){
      const camps=S.cache['geo/sociological-refugees.geojson']?.features||[];
      for(const f of camps){
        const p=f.properties||{};
        const iso=p.country_iso||p.iso||'';
        const xy=f.geometry?.type==='Point'?f.geometry.coordinates:null;
        if(iso&&window.Scope?.has&&!window.Scope.has(iso))continue;
        const id='CAMP-'+(p.id||p.name||Math.random().toString(36).slice(2,7));
        if(seen.has(id))continue;
        seen.add(id);
        base.push({
          id,
          utc:p.as_of_utc||RSIHistory?.bounds?.().until||'',
          date:String(p.as_of_utc||RSIHistory?.bounds?.().until||'Active').slice(0,10),
          category:'displacement_site',
          iso:iso||'—',
          location:p.name||p.camp_name||iso||'Displacement Site',
          summary:(p.name||p.camp_name||'Displacement site')+(p.population?' · '+Number(p.population).toLocaleString('en-US')+' displaced':''),
          status:window.Terminal?.verified||'verified_multi_source',
          sources:p.source||'UNHCR / OCHA',
          xy,
          kind:'Human Terrain',
          facts:p.notes||'',
          claim:'',
          corridorId:null
        });
      }
    }
    return base;
  }

  function focusOnAtlas(rec){
    try{window.RSI_POPUP?.closeAll?.();}catch{}
    try{window.RSI_GROUNDLINE?.clearCorridorHighlight?.();}catch{}
    window.Terminal?.show?.(0);
    window.Terminal?.panel?.('');
    H.clearInspection?.();
    if(rec.corridorId&&window.Corridors?.select){
      try{window.Corridors.select(rec.corridorId);}catch{}
    }
    if(rec.id&&rec.id.startsWith('RSI-')&&H.jump){
      H.jump('e:'+rec.id);
      return;
    }
    const target=rec.xy||(rec.iso&&window.Scope?.center?.(rec.iso));
    if(target&&Array.isArray(target)&&target.length>=2){
      const zoom=rec.xy?7:4.8;
      H.flyTo?.(target[0],target[1],zoom,35);
    }
    const dt=document.getElementById('dt'), modal=document.getElementById('modal'), dlg=document.getElementById('dialog');
    if(dt&&modal&&dlg&&rec.summary&&!rec.id.startsWith('RSI-')){
      dt.textContent=rec.location+' · '+cleanCategory(rec.category);
      modal.innerHTML=`<p class="mono">${esc(rec.date)} UTC · ${esc(statusTier(rec.status).toUpperCase())}</p>
        <p>${esc(rec.summary)}</p>
        ${rec.facts?'<h3>Verified facts</h3><p>'+esc(rec.facts)+'</p>':''}
        ${rec.claim?'<h3>Attributed claim</h3><p>'+esc(rec.claim)+'</p>':''}
        <p class="small">Source: ${esc(rec.sources)}</p>`;
      try{if(!dlg.open)dlg.showModal();}catch{}
    }
  }

  function renderHeaderAndKpis(records,viewMode){
    const dim=H.getState().dim||'military';
    const meta=DIM_META[dim]||DIM_META.military;
    const theater=window.Scope?.label?.()||H.getState().r||'Theater';
    const timeLabel=window.RSIHistory?.formatRange?.()||(window.RSIHistory?.bounds?.().until||'UTC');
    const verifiedCount=records.filter(r=>statusTier(r.status)==='verified').length;
    const attributedCount=records.filter(r=>statusTier(r.status)==='attributed').length;
    const statesCount=new Set(records.map(r=>r.iso).filter(x=>x&&x!=='—')).size;
    const verifiedOnly=!S.showCaution;

    const btnBase='border:1px solid var(--rule);border-radius:6px;padding:6px 11px;min-height:32px;font:600 11.5px/1 var(--fm,monospace);cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:border-color .15s ease,background .15s ease;';
    const activePill='background:var(--teal);color:#0B0F14;border-color:var(--teal);font-weight:700;';
    const idlePill='background:var(--panel,var(--s));color:var(--ink);';

    return `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--rule);margin-bottom:14px">
        <div style="min-width:220px;flex:1 1 320px">
          <div style="font:700 10.5px/1.2 var(--fm,monospace);letter-spacing:.08em;text-transform:uppercase;color:${meta.accent};margin-bottom:4px">
            RSI WORKSPACE · ${esc(theater)} · ${esc(timeLabel)}
          </div>
          <h2 style="margin:0;font:600 21px/1.2 var(--fd,Georgia,serif);color:var(--ink)">${esc(meta.title)}</h2>
          <p style="margin:4px 0 0;font:400 12.5px/1.4 var(--fu,sans-serif);color:var(--mute)">${esc(meta.sub)}</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
          <div role="group" aria-label="Workspace mode" style="display:inline-flex;gap:2px;padding:2px;border-radius:8px;border:1px solid var(--rule);background:var(--u,var(--panel,var(--s)))">
            <button type="button" data-mx-view="atlas" style="${btnBase}border-color:transparent;background:transparent;color:var(--mute)">← Atlas</button>
            <button type="button" data-mx-view="graph" aria-pressed="${viewMode==='graph'}" style="${btnBase}${viewMode==='graph'?activePill:'border-color:transparent;background:transparent;color:var(--ink)'}">Graph</button>
            <button type="button" data-mx-view="table" aria-pressed="${viewMode==='table'}" style="${btnBase}${viewMode==='table'?activePill:'border-color:transparent;background:transparent;color:var(--ink)'}">Table</button>
            <button type="button" data-mx-view="feed" aria-pressed="${viewMode==='feed'}" style="${btnBase}${viewMode==='feed'?activePill:'border-color:transparent;background:transparent;color:var(--ink)'}">Feed</button>
          </div>
          <button type="button" id="mx-verified-toggle" aria-pressed="${verifiedOnly}" style="${btnBase}${verifiedOnly?activePill:idlePill}">
            ${verifiedOnly?'● Verified Only':'Verified Only'}
          </button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-bottom:16px">
        <div style="background:var(--panel,var(--s));border:1px solid var(--rule);border-left:3px solid ${meta.accent};border-radius:8px;padding:10px 12px">
          <div style="font:700 10px/1.2 var(--fm,monospace);letter-spacing:.06em;text-transform:uppercase;color:var(--mute)">Scoped Records</div>
          <div style="font:700 22px/1.2 var(--fm,monospace);font-variant-numeric:tabular-nums;color:var(--ink);margin-top:3px">${records.length.toLocaleString('en-US')}</div>
          <div style="font:500 11px/1.2 var(--fu,sans-serif);color:var(--mute);margin-top:2px">${esc(dim.toUpperCase())} dimension</div>
        </div>
        <div style="background:var(--panel,var(--s));border:1px solid var(--rule);border-left:3px solid var(--teal);border-radius:8px;padding:10px 12px">
          <div style="font:700 10px/1.2 var(--fm,monospace);letter-spacing:.06em;text-transform:uppercase;color:var(--mute)">Verified (Multi-Source)</div>
          <div style="font:700 22px/1.2 var(--fm,monospace);font-variant-numeric:tabular-nums;color:var(--teal);margin-top:3px">${verifiedCount.toLocaleString('en-US')}</div>
          <div style="font:500 11px/1.2 var(--fu,sans-serif);color:var(--mute);margin-top:2px">${records.length?Math.round((verifiedCount/records.length)*100):0}% corroborated</div>
        </div>
        <div style="background:var(--panel,var(--s));border:1px solid var(--rule);border-left:3px solid var(--a);border-radius:8px;padding:10px 12px">
          <div style="font:700 10px/1.2 var(--fm,monospace);letter-spacing:.06em;text-transform:uppercase;color:var(--mute)">Attributed / Caution</div>
          <div style="font:700 22px/1.2 var(--fm,monospace);font-variant-numeric:tabular-nums;color:var(--a);margin-top:3px">${attributedCount.toLocaleString('en-US')}</div>
          <div style="font:500 11px/1.2 var(--fu,sans-serif);color:var(--mute);margin-top:2px">${S.showCaution?'Included in view':'Hidden (Verified Only)'}</div>
        </div>
        <div style="background:var(--panel,var(--s));border:1px solid var(--rule);border-left:3px solid var(--b);border-radius:8px;padding:10px 12px">
          <div style="font:700 10px/1.2 var(--fm,monospace);letter-spacing:.06em;text-transform:uppercase;color:var(--mute)">Active States</div>
          <div style="font:700 22px/1.2 var(--fm,monospace);font-variant-numeric:tabular-nums;color:var(--ink);margin-top:3px">${statesCount}</div>
          <div style="font:500 11px/1.2 var(--fu,sans-serif);color:var(--mute);margin-top:2px">${esc(theater)}</div>
        </div>
      </div>
    `;
  }

  function renderEmptyState(){
    return `
      <div style="background:var(--panel,var(--s));border:1px dashed var(--rule);border-radius:10px;padding:28px 20px;text-align:center;margin-top:8px">
        <div style="font:600 15px/1.3 var(--fd,Georgia,serif);color:var(--ink);margin-bottom:6px">No scoped intelligence records match the current filters</div>
        <p style="margin:0 0 14px;font:400 12.5px/1.4 var(--fu,sans-serif);color:var(--mute)">Try widening the time window to 30D / ALL or enabling attributed reports.</p>
        <div style="display:inline-flex;flex-wrap:wrap;gap:8px;justify-content:center">
          <button type="button" id="mx-expand-30d" style="border:1px solid var(--teal);background:var(--teal);color:#0B0F14;border-radius:6px;padding:7px 14px;font:700 11.5px/1 var(--fm,monospace);cursor:pointer">Switch to 30D Window</button>
          <button type="button" id="mx-show-all-status" style="border:1px solid var(--rule);background:var(--u,var(--panel,var(--s)));color:var(--ink);border-radius:6px;padding:7px 14px;font:600 11.5px/1 var(--fm,monospace);cursor:pointer">Show All Sources</button>
        </div>
      </div>
    `;
  }

  function renderTableView(container,allRecords){
    const filtered=allRecords.filter(r=>{
      if(WS.statusFilter==='verified'&&statusTier(r.status)!=='verified')return false;
      if(WS.statusFilter==='attributed'&&statusTier(r.status)!=='attributed')return false;
      if(WS.query){
        const hay=[r.id,r.date,r.category,r.iso,r.location,r.summary,r.sources,r.status].join(' ').toLowerCase();
        if(!hay.includes(WS.query))return false;
      }
      return true;
    }).sort((a,b)=>{
      const av=String(a[WS.sortKey]??''), bv=String(b[WS.sortKey]??'');
      return WS.sortDir*av.localeCompare(bv,'en',{numeric:true});
    });

    const totalPages=Math.max(1,Math.ceil(filtered.length/WS.pageSize));
    if(WS.page>=totalPages)WS.page=totalPages-1;
    if(WS.page<0)WS.page=0;
    const start=WS.page*WS.pageSize;
    const slice=filtered.slice(start,start+WS.pageSize);

    const pillStyle=active=>`border:1px solid ${active?'var(--teal)':'var(--rule)'};background:${active?'var(--teal)':'var(--panel,var(--s))'};color:${active?'#0B0F14':'var(--ink)'};border-radius:999px;padding:5px 11px;min-height:30px;font:600 11px/1 var(--fm,monospace);cursor:pointer;white-space:nowrap;`;
    const cols=[
      ['date','UTC Date'],
      ['location','State / Location'],
      ['category','Category'],
      ['summary','Summary'],
      ['status','Status'],
      ['sources','Sources']
    ];

    const sortArrow=k=>WS.sortKey===k?(WS.sortDir>0?' ▲':' ▼'):'';

    container.innerHTML=renderHeaderAndKpis(allRecords,'table')+`
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;flex:1 1 280px">
          <input type="search" id="mx-search" value="${esc(WS.query)}" placeholder="Search location, ISO, category, summary, source…" aria-label="Filter intelligence table"
            style="flex:1 1 220px;max-width:380px;min-height:34px;padding:6px 11px;border-radius:7px;border:1px solid var(--rule);background:var(--panel,var(--s));color:var(--ink);font:500 12.5px/1.2 var(--fu,sans-serif)">
          <div role="group" aria-label="Verification status filter" style="display:inline-flex;gap:5px">
            <button type="button" data-mx-sf="all" style="${pillStyle(WS.statusFilter==='all')}">All (${allRecords.length})</button>
            <button type="button" data-mx-sf="verified" style="${pillStyle(WS.statusFilter==='verified')}">Verified</button>
            <button type="button" data-mx-sf="attributed" style="${pillStyle(WS.statusFilter==='attributed')}">Attributed</button>
          </div>
        </div>
        <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">
          <button type="button" id="mx-csv" style="border:1px solid var(--rule);background:var(--panel,var(--s));color:var(--ink);border-radius:6px;padding:6px 10px;min-height:32px;font:600 11px/1 var(--fm,monospace);cursor:pointer">Export CSV</button>
          <button type="button" id="mx-geo" style="border:1px solid var(--rule);background:var(--panel,var(--s));color:var(--ink);border-radius:6px;padding:6px 10px;min-height:32px;font:600 11px/1 var(--fm,monospace);cursor:pointer">Export GeoJSON</button>
        </div>
      </div>

      ${filtered.length?`
        <div style="border:1px solid var(--rule);border-radius:10px;background:var(--panel,var(--s));overflow:hidden">
          <div style="overflow-x:auto;-webkit-overflow-scrolling:touch">
            <table style="width:100%;border-collapse:collapse;font:400 12.5px/1.4 var(--fu,sans-serif);color:var(--ink);min-width:680px">
              <thead>
                <tr style="background:var(--u,var(--paper,var(--leaf)));border-bottom:1px solid var(--rule)">
                  ${cols.map(([k,lbl])=>`
                    <th style="text-align:left;padding:9px 11px;font:700 10.5px/1.2 var(--fm,monospace);text-transform:uppercase;letter-spacing:.05em;color:${WS.sortKey===k?'var(--teal)':'var(--mute)'};white-space:nowrap">
                      <button type="button" data-mx-sort="${k}" style="background:transparent;border:0;padding:0;min-height:24px;min-width:0;color:inherit;font:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:4px">
                        ${esc(lbl)}<span style="font-size:9px">${sortArrow(k)}</span>
                      </button>
                    </th>`).join('')}
                  <th style="text-align:right;padding:9px 11px;font:700 10.5px/1.2 var(--fm,monospace);text-transform:uppercase;letter-spacing:.05em;color:var(--mute);white-space:nowrap">Atlas</th>
                </tr>
              </thead>
              <tbody>
                ${slice.map((r,idx)=>`
                  <tr data-mx-row="${start+idx}" tabindex="0" role="button" aria-label="Focus ${esc(r.location)} on 3D Atlas"
                    style="border-bottom:1px solid var(--rule);cursor:pointer;transition:background .12s ease">
                    <td style="padding:9px 11px;font:600 11.5px/1.2 var(--fm,monospace);font-variant-numeric:tabular-nums;color:var(--mute);white-space:nowrap">${esc(r.date)}</td>
                    <td style="padding:9px 11px;white-space:nowrap">
                      <span style="font:700 11px/1 var(--fm,monospace);color:var(--b);margin-right:5px">${esc(r.iso)}</span>
                      <span style="font-weight:600;color:var(--ink)">${esc(r.location)}</span>
                    </td>
                    <td style="padding:9px 11px;font:600 11px/1.2 var(--fm,monospace);color:var(--mute);white-space:nowrap">${esc(cleanCategory(r.category))}</td>
                    <td style="padding:9px 11px;max-width:360px;color:var(--ink)">${esc(r.summary)}</td>
                    <td style="padding:9px 11px;white-space:nowrap">${statusBadgeHtml(r.status)}</td>
                    <td style="padding:9px 11px;font:500 11.5px/1.3 var(--fu,sans-serif);color:var(--mute);max-width:180px">${esc(r.sources)}</td>
                    <td style="padding:9px 11px;text-align:right;white-space:nowrap">
                      <span style="display:inline-flex;align-items:center;gap:4px;font:700 10.5px/1 var(--fm,monospace);color:var(--teal)">Focus ↗</span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;border-top:1px solid var(--rule);background:var(--u,var(--paper,var(--leaf)));font:600 11px/1 var(--fm,monospace);color:var(--mute)">
            <span>Showing ${start+1}–${Math.min(start+WS.pageSize,filtered.length)} of ${filtered.length} records · Click any row to fly to 3D Atlas</span>
            <div style="display:inline-flex;gap:6px">
              <button type="button" id="mx-prev" ${WS.page===0?'disabled':''} style="border:1px solid var(--rule);background:var(--panel,var(--s));color:var(--ink);border-radius:5px;padding:4px 10px;min-height:28px;font:inherit;cursor:pointer;opacity:${WS.page===0?'.45':'1'}">Prev</button>
              <button type="button" id="mx-next" ${start+WS.pageSize>=filtered.length?'disabled':''} style="border:1px solid var(--rule);background:var(--panel,var(--s));color:var(--ink);border-radius:5px;padding:4px 10px;min-height:28px;font:inherit;cursor:pointer;opacity:${start+WS.pageSize>=filtered.length?'.45':'1'}">Next</button>
            </div>
          </div>
        </div>
      `:renderEmptyState()}
    `;

    // Bind table interactions
    const searchEl=container.querySelector('#mx-search');
    if(searchEl){
      searchEl.focus({preventScroll:true});
      try{const len=searchEl.value.length;searchEl.setSelectionRange(len,len);}catch{}
      searchEl.oninput=e=>{
        WS.query=e.target.value.trim().toLowerCase();
        WS.page=0;
        renderWorkspace('table');
      };
    }
    container.querySelectorAll('[data-mx-sf]').forEach(btn=>{
      btn.onclick=()=>{WS.statusFilter=btn.dataset.mxSf;WS.page=0;renderWorkspace('table');};
    });
    container.querySelectorAll('[data-mx-sort]').forEach(btn=>{
      btn.onclick=()=>{
        const k=btn.dataset.mxSort;
        WS.sortDir=WS.sortKey===k?-WS.sortDir:1;
        WS.sortKey=k;
        renderWorkspace('table');
      };
    });
    container.querySelectorAll('tr[data-mx-row]').forEach(tr=>{
      tr.onmouseenter=()=>{tr.style.background='rgba(45,212,191,.08)';};
      tr.onmouseleave=()=>{tr.style.background='';};
      tr.onclick=()=>{const rec=filtered[Number(tr.dataset.mxRow)];if(rec)focusOnAtlas(rec);};
      tr.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();const rec=filtered[Number(tr.dataset.mxRow)];if(rec)focusOnAtlas(rec);}};
    });
    const prev=container.querySelector('#mx-prev');
    if(prev)prev.onclick=()=>{WS.page=Math.max(0,WS.page-1);renderWorkspace('table');};
    const next=container.querySelector('#mx-next');
    if(next)next.onclick=()=>{WS.page=Math.min(totalPages-1,WS.page+1);renderWorkspace('table');};

    const csvBtn=container.querySelector('#mx-csv');
    if(csvBtn)csvBtn.onclick=()=>{
      const keys=['id','date','category','iso','location','summary','status','sources'];
      const quote=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,"'$&").replace(/"/g,'""')+'"';
      window.Terminal?.download?.('rsi-'+H.getState().dim+'.csv',[keys.join(','),...filtered.map(r=>keys.map(k=>quote(r[k])).join(','))].join('\r\n'),'text/csv');
    };
    const geoBtn=container.querySelector('#mx-geo');
    if(geoBtn)geoBtn.onclick=()=>{
      window.Terminal?.download?.('rsi-'+H.getState().dim+'.geojson',JSON.stringify({
        type:'FeatureCollection',
        features:filtered.map(({xy,...props})=>({type:'Feature',geometry:xy?{type:'Point',coordinates:xy}:null,properties:props}))
      }),'application/geo+json');
    };
  }

  function renderFeedView(container,allRecords){
    const sorted=allRecords.slice().sort((a,b)=>String(b.utc).localeCompare(String(a.utc))).slice(0,120);
    let currentDay='';
    const cards=[];
    for(const [i,r] of sorted.entries()){
      if(r.date!==currentDay){
        currentDay=r.date;
        cards.push(`<div style="font:700 11px/1.2 var(--fm,monospace);letter-spacing:.07em;text-transform:uppercase;color:var(--mute);margin:14px 0 6px;padding-bottom:4px;border-bottom:1px solid var(--rule)">${esc(currentDay)} UTC</div>`);
      }
      cards.push(`
        <button type="button" data-mx-feed="${i}" style="width:100%;text-align:left;background:var(--panel,var(--s));border:1px solid var(--rule);border-radius:8px;padding:10px 12px;margin-bottom:8px;cursor:pointer;display:flex;flex-direction:column;gap:5px;color:var(--ink)">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div style="display:inline-flex;align-items:center;gap:8px">${statusBadgeHtml(r.status)}<span style="font:600 11px/1 var(--fm,monospace);color:var(--b)">${esc(r.iso)} · ${esc(r.location)}</span></div>
            <span style="font:600 11px/1 var(--fm,monospace);color:var(--teal)">Focus Atlas ↗</span>
          </div>
          <div style="font:500 13px/1.4 var(--fu,sans-serif);color:var(--ink)">${esc(r.summary)}</div>
          <div style="font:500 11px/1.2 var(--fm,monospace);color:var(--mute)">${esc(cleanCategory(r.category))} · ${esc(r.sources)}</div>
        </button>
      `);
    }
    container.innerHTML=renderHeaderAndKpis(allRecords,'feed')+(sorted.length?cards.join(''):renderEmptyState());
    container.querySelectorAll('[data-mx-feed]').forEach(btn=>{
      btn.onclick=()=>{const rec=sorted[Number(btn.dataset.mxFeed)];if(rec)focusOnAtlas(rec);};
    });
  }

  function buildGraphModel(records){
    // Build a clean 3-column Harbor Ink flow graph:
    // Col 0: Categories / Corridors (left)
    // Col 1: Sovereign States / Locations (center)
    // Col 2: Intelligence Sources / Feeds (right)
    const countMap=(fn)=>{
      const m=new Map();
      for(const r of records){
        const k=fn(r);
        if(!k)continue;
        if(!m.has(k))m.set(k,{label:k,total:0,verified:0,attributed:0,records:[]});
        const entry=m.get(k);
        entry.total++;
        if(statusTier(r.status)==='verified')entry.verified++;else entry.attributed++;
        entry.records.push(r);
      }
      return Array.from(m.values()).sort((a,b)=>b.total-a.total).slice(0,8);
    };

    const leftRaw=countMap(r=>cleanCategory(r.category));
    const midRaw=countMap(r=>r.iso&&r.iso!=='—'?r.iso+' · '+(window.Scope?.name?.(r.iso)||r.location):r.location);
    const rightRaw=countMap(r=>String(r.sources||'RSI Ledger').split(/[·,;]/)[0].trim());

    const W=920, Hsvg=440;
    const cols=[
      {items:leftRaw,x:135,role:'vector',color:'var(--ox)'},
      {items:midRaw,x:460,role:'state',color:'var(--teal)'},
      {items:rightRaw,x:785,role:'source',color:'var(--b)'}
    ];

    const nodes=[];
    const nodeById=new Map();
    for(const col of cols){
      const n=col.items.length;
      const step=n>1?(Hsvg-96)/(n-1):0;
      col.items.forEach((it,idx)=>{
        const y=n===1?Hsvg/2:52+idx*step;
        const id=col.role+':'+it.label;
        const domColor=col.role==='state'?(it.verified>=it.attributed?'var(--teal)':'var(--a)'):col.color;
        const node={
          id,
          label:it.label.length>24?it.label.slice(0,22)+'…':it.label,
          fullLabel:it.label,
          role:col.role,
          x:col.x,
          y,
          r:Math.max(9,Math.min(20,8+Math.sqrt(it.total)*2.4)),
          total:it.total,
          verified:it.verified,
          attributed:it.attributed,
          records:it.records,
          color:domColor
        };
        nodes.push(node);
        nodeById.set(id,node);
      });
    }

    const edgeMap=new Map();
    const addEdge=(aId,bId,tier)=>{
      if(!nodeById.has(aId)||!nodeById.has(bId))return;
      const k=aId+'->'+bId;
      if(!edgeMap.has(k))edgeMap.set(k,{from:aId,to:bId,count:0,verified:0});
      const e=edgeMap.get(k);
      e.count++;
      if(tier==='verified')e.verified++;
    };

    for(const r of records){
      const lId='vector:'+cleanCategory(r.category);
      const mLabel=r.iso&&r.iso!=='—'?r.iso+' · '+(window.Scope?.name?.(r.iso)||r.location):r.location;
      const mId='state:'+mLabel;
      const rId='source:'+String(r.sources||'RSI Ledger').split(/[·,;]/)[0].trim();
      const t=statusTier(r.status);
      addEdge(lId,mId,t);
      addEdge(mId,rId,t);
    }

    return {W,Hsvg,nodes,edges:Array.from(edgeMap.values()),nodeById};
  }

  function renderGraphView(container,allRecords){
    const dim=H.getState().dim||'military';
    const meta=DIM_META[dim]||DIM_META.military;
    if(!allRecords.length){
      container.innerHTML=renderHeaderAndKpis(allRecords,'graph')+renderEmptyState();
      return;
    }

    const model=buildGraphModel(allRecords);
    const activeId=WS.selectedNode&&model.nodeById.has(WS.selectedNode)?WS.selectedNode:null;
    const connected=new Set();
    if(activeId){
      connected.add(activeId);
      for(const e of model.edges){
        if(e.from===activeId)connected.add(e.to);
        if(e.to===activeId)connected.add(e.from);
      }
    }

    const edgesSvg=model.edges.map(e=>{
      const a=model.nodeById.get(e.from), b=model.nodeById.get(e.to);
      const mx=(a.x+b.x)/2;
      const isLit=!activeId||e.from===activeId||e.to===activeId;
      const stroke=e.verified>=e.count/2?'var(--teal)':'var(--a)';
      const sw=Math.max(1.2,Math.min(5,1+Math.sqrt(e.count)*0.9));
      const op=isLit?(activeId?0.78:0.34):0.07;
      return `<path d="M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}" fill="none" stroke="${stroke}" stroke-width="${sw.toFixed(2)}" stroke-opacity="${op}" data-edge="${esc(e.from)}|${esc(e.to)}" style="transition:stroke-opacity .18s ease"/>`;
    }).join('');

    const nodesSvg=model.nodes.map(n=>{
      const isLit=!activeId||connected.has(n.id);
      const isSel=activeId===n.id;
      const textAnchor=n.role==='vector'?'end':n.role==='source'?'start':'middle';
      const lx=n.role==='vector'?n.x-n.r-8:n.role==='source'?n.x+n.r+8:n.x;
      const ly=n.role==='state'?n.y-n.r-7:n.y+4;
      return `
        <g data-mx-node="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.fullLabel)} (${n.total} records)" style="cursor:pointer;opacity:${isLit?1:0.22};transition:opacity .18s ease">
          <circle cx="${n.x}" cy="${n.y}" r="${n.r+(isSel?3:0)}" fill="${n.color}" fill-opacity="${isSel?0.95:0.22}" stroke="${n.color}" stroke-width="${isSel?2.5:1.8}"/>
          <text x="${n.x}" y="${n.y+3.5}" text-anchor="middle" style="font:700 10px/1 var(--fm,monospace);fill:${isSel?'#0B0F14':'var(--ink)'};pointer-events:none">${n.total}</text>
          <text x="${lx}" y="${ly}" text-anchor="${textAnchor}" style="font:${isSel?'700':'600'} 11.5px/1 var(--fu,sans-serif);fill:var(--ink);pointer-events:none">${esc(n.label)}</text>
        </g>
      `;
    }).join('');

    const selNode=activeId?model.nodeById.get(activeId):null;
    const inspectorRecords=(selNode?selNode.records:allRecords).slice(0,18);

    const isNarrow=window.innerWidth<980;
    container.innerHTML=renderHeaderAndKpis(allRecords,'graph')+`
      <div style="display:grid;grid-template-columns:${isNarrow?'1fr':'minmax(0,1.65fr) minmax(280px,1fr)'};gap:14px;align-items:start">
        <div style="background:var(--panel,var(--s));border:1px solid var(--rule);border-radius:10px;overflow:hidden;position:relative">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-bottom:1px solid var(--rule);background:var(--u,var(--paper,var(--leaf)))">
            <div style="display:inline-flex;flex-wrap:wrap;align-items:center;gap:12px;font:600 10.5px/1 var(--fm,monospace);color:var(--mute)">
              <span style="display:inline-flex;align-items:center;gap:5px"><span style="width:8px;height:8px;border-radius:50%;background:var(--teal)"></span>Verified</span>
              <span style="display:inline-flex;align-items:center;gap:5px"><span style="width:8px;height:8px;border-radius:50%;background:var(--a)"></span>Attributed</span>
              <span style="display:inline-flex;align-items:center;gap:5px"><span style="width:8px;height:8px;border-radius:50%;background:var(--ox)"></span>Vectors</span>
              <span style="display:inline-flex;align-items:center;gap:5px"><span style="width:8px;height:8px;border-radius:50%;background:var(--b)"></span>Sources</span>
            </div>
            <div style="display:inline-flex;gap:6px;align-items:center">
              ${activeId?'<button type="button" id="mx-reset-graph" style="border:1px solid var(--teal);background:transparent;color:var(--teal);border-radius:5px;padding:4px 9px;min-height:26px;font:700 10.5px/1 var(--fm,monospace);cursor:pointer">Reset Focus</button>':''}
              <span style="font:500 10.5px/1 var(--fm,monospace);color:var(--mute)">Click any node to inspect</span>
            </div>
          </div>
          <div style="position:relative;width:100%;overflow-x:auto">
            <svg id="mx-graph-svg" viewBox="0 0 ${model.W} ${model.Hsvg}" style="display:block;width:100%;min-width:620px;height:auto;max-height:460px;background:var(--paper,var(--leaf))">
              <text x="135" y="22" text-anchor="middle" style="font:700 10px/1 var(--fm,monospace);letter-spacing:.08em;text-transform:uppercase;fill:var(--mute)">${esc(meta.leftLabel)}</text>
              <text x="460" y="22" text-anchor="middle" style="font:700 10px/1 var(--fm,monospace);letter-spacing:.08em;text-transform:uppercase;fill:var(--mute)">Sovereign States &amp; Nodes</text>
              <text x="785" y="22" text-anchor="middle" style="font:700 10px/1 var(--fm,monospace);letter-spacing:.08em;text-transform:uppercase;fill:var(--mute)">${esc(meta.rightLabel)}</text>
              ${edgesSvg}
              ${nodesSvg}
            </svg>
            <div id="mx-graph-tip" hidden style="position:absolute;pointer-events:none;z-index:10;background:var(--panel,var(--s));border:1px solid var(--teal);border-radius:7px;padding:7px 10px;box-shadow:0 8px 24px rgba(0,0,0,.35);font:500 11.5px/1.35 var(--fu,sans-serif);color:var(--ink);max-width:240px"></div>
          </div>
        </div>

        <div style="background:var(--panel,var(--s));border:1px solid var(--rule);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;max-height:500px;overflow-y:auto">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:8px;border-bottom:1px solid var(--rule)">
            <div>
              <div style="font:700 10px/1.2 var(--fm,monospace);letter-spacing:.06em;text-transform:uppercase;color:${meta.accent}">${selNode?'Selected Node':'Top Scoped Links'}</div>
              <div style="font:600 15px/1.25 var(--fd,Georgia,serif);color:var(--ink);margin-top:2px">${esc(selNode?selNode.fullLabel:meta.title)}</div>
            </div>
            <span style="font:700 11px/1 var(--fm,monospace);color:var(--teal)">${selNode?selNode.total:allRecords.length}</span>
          </div>
          ${inspectorRecords.map((r,idx)=>`
            <button type="button" data-mx-grec="${idx}" style="width:100%;text-align:left;background:var(--u,var(--paper,var(--leaf)));border:1px solid var(--rule);border-radius:7px;padding:8px 10px;cursor:pointer;display:flex;flex-direction:column;gap:4px;color:var(--ink)">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                ${statusBadgeHtml(r.status)}
                <span style="font:600 10.5px/1 var(--fm,monospace);color:var(--mute)">${esc(r.date)}</span>
              </div>
              <div style="font:600 12px/1.35 var(--fu,sans-serif);color:var(--ink)">${esc(r.summary)}</div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font:500 10.5px/1.2 var(--fm,monospace);color:var(--mute)">
                <span>${esc(r.iso)} · ${esc(r.sources)}</span>
                <span style="color:var(--teal);font-weight:700">Atlas ↗</span>
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    const tip=container.querySelector('#mx-graph-tip');
    const svg=container.querySelector('#mx-graph-svg');
    container.querySelectorAll('[data-mx-node]').forEach(g=>{
      const id=g.dataset.mxNode;
      const node=model.nodeById.get(id);
      if(!node)return;
      g.onmouseenter=e=>{
        if(!tip||!svg)return;
        const rect=svg.parentElement.getBoundingClientRect();
        tip.innerHTML=`<div style="font-weight:700;margin-bottom:2px">${esc(node.fullLabel)}</div>
          <div style="font:600 10.5px/1.3 var(--fm,monospace);color:var(--mute)">${node.verified} verified · ${node.attributed} attributed</div>
          <div style="font-size:10.5px;color:var(--teal);margin-top:3px">Click to isolate connections</div>`;
        tip.hidden=false;
        const left=Math.min(rect.width-250,Math.max(8,e.clientX-rect.left+12));
        const top=Math.max(8,e.clientY-rect.top-44);
        tip.style.left=left+'px';
        tip.style.top=top+'px';
      };
      g.onmouseleave=()=>{if(tip)tip.hidden=true;};
      g.onclick=()=>{
        WS.selectedNode=WS.selectedNode===id?null:id;
        renderWorkspace('graph');
      };
      g.onkeydown=e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();WS.selectedNode=WS.selectedNode===id?null:id;renderWorkspace('graph');}
      };
    });

    const resetBtn=container.querySelector('#mx-reset-graph');
    if(resetBtn)resetBtn.onclick=()=>{WS.selectedNode=null;renderWorkspace('graph');};

    container.querySelectorAll('[data-mx-grec]').forEach(btn=>{
      btn.onclick=()=>{const rec=inspectorRecords[Number(btn.dataset.mxGrec)];if(rec)focusOnAtlas(rec);};
    });
  }

  function renderWorkspace(forceMode){
    const work=document.getElementById('workspace');
    if(!work||work.hidden)return;
    if(forceMode)WS.mode=forceMode;
    WS.rendering=true;
    try{
      const records=collectScopedRecords();
      work.style.padding='16px 18px 64px';
      work.style.background='var(--paper,var(--leaf))';
      work.style.color='var(--ink)';
      work.style.overflowY='auto';
      if(WS.mode==='graph')renderGraphView(work,records);
      else if(WS.mode==='feed')renderFeedView(work,records);
      else renderTableView(work,records);

      // Shared header & empty-state bindings
      work.querySelectorAll('[data-mx-view]').forEach(btn=>{
        btn.onclick=()=>{
          const v=btn.dataset.mxView;
          if(v==='atlas'){window.Terminal?.show?.(0);return;}
          WS.mode=v;
          if(v==='graph')window.Terminal?.show?.(1);
          else if(v==='feed')renderWorkspace('feed');
          else renderWorkspace('table');
        };
      });
      const verBtn=work.querySelector('#mx-verified-toggle');
      if(verBtn)verBtn.onclick=()=>{S.showCaution=!S.showCaution;H.render();renderWorkspace();};
      const exp30=work.querySelector('#mx-expand-30d');
      if(exp30)exp30.onclick=()=>{
        const b=document.querySelector('#windows button[data-win="30d"]');
        if(b)b.click();
        setTimeout(()=>renderWorkspace(),80);
      };
      const showAll=work.querySelector('#mx-show-all-status');
      if(showAll)showAll.onclick=()=>{
        WS.statusFilter='all';WS.query='';S.showCaution=true;H.render();renderWorkspace();
      };
    }finally{
      WS.rendering=false;
    }
  }

  function attachWorkspaceObserver(){
    const work=document.getElementById('workspace');
    if(!work||work.dataset.mxBound)return;
    work.dataset.mxBound='1';
    const obs=new MutationObserver(()=>{
      if(WS.rendering||work.hidden)return;
      if(work.querySelector('iframe[title="Filtered constellation"]')){
        WS.selectedNode=null;
        renderWorkspace('graph');
      }else if(work.querySelector('#asTable')||work.querySelector('#asFeed')){
        const isFeed=work.querySelector('#asFeed')?.getAttribute('aria-pressed')==='true';
        renderWorkspace(isFeed?'feed':'table');
      }
    });
    obs.observe(work,{childList:true,attributes:true,attributeFilter:['hidden']});
    window.addEventListener('rsi:themechange',()=>{if(!work.hidden)renderWorkspace();});
    window.addEventListener('rsi:telemetry',()=>{if(!work.hidden)renderWorkspace();});
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',attachWorkspaceObserver,{once:true});
  }else{
    queueMicrotask(attachWorkspaceObserver);
  }

  return {controls,sync,pick,renderWorkspace};
})();
