// Exercise the shipped palette against the deployed constellation without a browser.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const catalog=JSON.parse(fs.readFileSync('public/snapshots/actors/constellation-entities-v3.json','utf8'));
const context={window:{},fetch:async()=>({json:()=>catalog}),innerWidth:1280,
  document:{createElement:()=>({}),getElementById:()=>({append(){}})}};
vm.runInNewContext(fs.readFileSync('web/js/factions.js','utf8'),context);
(async()=>{
  const {actors,ready,mark}=context.window.Factions;
  await ready;
  const list=[...actors.values()];
  assert.equal(list.length,new Set(list.map(a=>a.color)).size);
  const delta=(a,b)=>180-Math.abs(180-Math.abs(a.h-b.h));
  const tdf=actors.get('tdf'),fano=actors.get('fano-militias'),endf=actors.get('endf');
  assert(delta(tdf,fano)<Math.min(delta(tdf,endf),delta(fano,endf)));
  let allies=0,hostile=0;
  for(const a of list)for(const link of a.links){
    if(a.id>=link.peer.id)continue;
    const d=delta(a,link.peer);
    assert(link.hostile?d>=80:d>=12&&d<=75,a.id+' / '+link.peer.id+' separation '+d);
    if(link.hostile)hostile++;else allies++;
  }
  assert.equal(mark({actor:'edf'}).faction,'edf');
  assert.equal(mark({folder:'FANO ACTIVITIES',name:'AFNM salient'}).faction,'afnm');
  assert.equal(mark({folder:'TPLF CONTROLLED',name:'TPLF-TDF Presence'}).tag,'TPLF + TDF');
  assert.equal(mark({folder:'FANO ACTIVITIES',name:'Contested'}).faction,undefined);
  assert.equal(mark({actor_tags:['SAF','RSF']}).faction,undefined);
  assert.equal(mark({country_iso:'ETH'}).faction,undefined);
  console.log(list.length+' colors, '+allies+' pact pairs, '+hostile+' hostility pairs');
})();
