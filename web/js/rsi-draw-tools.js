'use strict';
window.RSIDraw=(()=>{
  const T=Terminal,H=RSI_DECK_HOOK,items=[],node=document.createElement('div');
  const R=6371.0088,rad=Math.PI/180;
  let mode='',points=[];
  node.innerHTML='<div class="filter-pills">'+['Distance','Area','Point','Zone'].map(k=>'<button>'+k+'</button>').join('')+'</div><input placeholder="Annotation" aria-label="Annotation" maxlength="100"><p>Choose a tool and click the map. Finish to save locally for this session.</p><output></output><p><button>Finish</button> <button>Undo</button> <button>Clear</button></p><button>Export Drawn GeoJSON</button>';
  const output=node.querySelector('output');
  function distance(a,b){
    // Vincenty inverse on WGS84. Spherical fallback for near-antipodal points.
    const A=6378.137,f=1/298.257223563,B=A*(1-f);
    const u=Math.atan((1-f)*Math.tan(a[1]*rad)),v=Math.atan((1-f)*Math.tan(b[1]*rad));
    const su=Math.sin(u),cu=Math.cos(u),sv=Math.sin(v),cv=Math.cos(v);
    const L=((b[0]-a[0]+540)%360-180)*rad;
    let lambda=L;
    for(let i=0;i<100;i++){
      const sin=Math.hypot(cv*Math.sin(lambda),cu*sv-su*cv*Math.cos(lambda));
      const cos=su*sv+cu*cv*Math.cos(lambda);
      if(sin===0&&cos>0)return 0;
      const sigma=Math.atan2(sin,cos),alpha=cu*cv*Math.sin(lambda)/sin;
      const c2=1-alpha*alpha,mid=c2>1e-14?cos-2*su*sv/c2:0;
      const C=f/16*c2*(4+f*(4-3*c2));
      const next=L+(1-C)*f*alpha*(sigma+C*sin*(mid+C*cos*(2*mid*mid-1)));
      if(Math.abs(next-lambda)<1e-12){
        const x=c2*(A*A-B*B)/(B*B);
        const k=1+x/16384*(4096+x*(-768+x*(320-175*x)));
        const h=x/1024*(256+x*(-128+x*(74-47*x)));
        const delta=h*sin*(mid+h/4*(cos*(2*mid*mid-1)-h/6*mid*(4*sin*sin-3)*(4*mid*mid-3)));
        return B*k*(sigma-delta);
      }
      lambda=next;
    }
    const h=Math.sin((b[1]-a[1])*rad/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(L/2)**2;
    return 2*R*Math.asin(Math.sqrt(Math.min(1,h)));
  }
  function area(ps){
    const total=ps.reduce((sum,a,i)=>{
      const b=ps[(i+1)%ps.length],dl=((b[0]-a[0]+540)%360-180)*rad;
      return sum+dl*(Math.sin(a[1]*rad)+Math.sin(b[1]*rad));
    },0);
    return Math.abs(total)*R*R/2;
  }
  function feature(){
    const polygon=['Area','Zone'].includes(mode)&&points.length>=3;
    const type=polygon?'Polygon':points.length>1?'LineString':'Point';
    const coordinates=polygon?[[...points,points[0]]]:points.length===1?points[0]:points.slice();
    const km=points.slice(1).reduce((s,b,i)=>s+distance(points[i],b),0);
    let measure=polygon?area(points).toFixed(2)+' km²':mode==='Point'?points[0].map(n=>n.toFixed(5)).join(', '):km.toFixed(3)+' km · '+(km/1.852).toFixed(3)+' nm';
    if(points.length>=2){
      const a=points[0],b=points[points.length-1],dl=(b[0]-a[0])*rad,u=a[1]*rad,v=b[1]*rad;
      const bearing=(Math.atan2(Math.sin(dl)*Math.cos(v),Math.cos(u)*Math.sin(v)-Math.sin(u)*Math.cos(v)*Math.cos(dl))/rad+360)%360;
      const m=H.getMap(),z=[a,b].map(x=>m?.getTerrain()?m.queryTerrainElevation(x):null);
      measure+=' · '+bearing.toFixed(1)+'° initial · Δ '+(z.every(Number.isFinite)?Math.round((z[1]-z[0])/(m.getTerrain().exaggeration||1))+' m':'elevation unavailable');
    }
    return {type:'Feature',geometry:{type,coordinates},properties:{tool:mode,label:[node.querySelector('input').value,measure].filter(Boolean).join(' · '),measure}};
  }
  function update(){
    const features=items.slice();
    if(points.length)features.push(feature());
    H.getMap()?.getSource('sketch')?.setData({type:'FeatureCollection',features});
    output.textContent=(mode||'Saved')+' · '+(features.slice(-1)[0]?.properties.measure||'Click to begin');
    node.querySelectorAll('.filter-pills button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===mode)));
    return {type:'FeatureCollection',features};
  }
  function restore(m){
    m.addSource('sketch',{type:'geojson',data:update()});
    for(const [type,paint] of Object.entries({fill:{'fill-color':'#F59E0B','fill-opacity':.16},line:{'line-color':'#F59E0B','line-width':3},circle:{'circle-color':'#F59E0B','circle-radius':5},symbol:{'text-color':'#fff','text-halo-color':'#0B0F14','text-halo-width':2}})){
      m.addLayer({id:'draw-'+type,type,source:'sketch',paint,layout:type==='symbol'?{'text-field':['get','label'],'text-font':['Noto Sans Regular'],'text-size':13,'text-offset':[0,1.4],'text-allow-overlap':false}:{}},type==='fill'?'relief':undefined);
    }
  }
  function finish(){
    if(points.length<({Point:1,Distance:2,Area:3,Zone:3}[mode]||1)){output.textContent='Add more points first.';return}
    items.push(feature());mode='';points=[];update();
  }
  function click(c){
    if(!mode||!node.isConnected)return false;
    points.push([c.lng,c.lat]);if(mode==='Point')finish();else update();return true;
  }
  node.insertAdjacentHTML('beforeend','<button>Copy coordinates</button>');
  node.onclick=e=>{
    if(e.target.tagName!=='BUTTON')return;
    const k=e.target.textContent;
    if(k==='Copy coordinates'){
      const coords=points.length?points:items[items.length-1]?.geometry.coordinates;
      if(coords)navigator.clipboard.writeText(JSON.stringify(coords)).then(()=>H.msg('Coordinates copied')).catch(()=>H.msg('Clipboard unavailable'));
      return;
    }
    if(k==='Finish')return finish();
    if(k==='Clear'){items.length=0;mode='';points=[]}
    else if(k==='Undo'){if(points.length)points.pop();else items.pop()}
    else if(k.startsWith('Export')){T.download('annotations.geojson',JSON.stringify(update()),'application/geo+json');return}
    else{mode=k;points=[]}
    update();
  };
  T.panels['Draw & Measure']=p=>{p.append(node);update()};
  document.getElementById('draw').onclick=()=>{T.show(0);T.panel('Draw & Measure')};
  return {restore,click};
})();
