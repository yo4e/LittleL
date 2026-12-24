import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {World} from '../src/language.mjs';
import {camera,Batch} from '../src/space.mjs';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const bytes=s=>({raw:Buffer.byteLength(s),gzip9:gzipSync(s,{level:9}).length});
function measure(fn,n=100){
  const results=[];
  for(let i=-10;i<n;i++){
    const t=performance.now();fn();
    if(i>=0)results.push(performance.now()-t);
  }
  results.sort((a,b)=>a-b);
  return {p50:+results[Math.ceil(n*.5)-1].toFixed(3),p95:+results[Math.ceil(n*.95)-1].toFixed(3)};
}
const report={node:process.version,platform:process.platform,arch:process.arch,
  engine:bytes(read('dist/little-l.mjs')),studio:bytes(read('dist/index.html')),worlds:{}};
for(const name of ['harbor','garden','sands']){
  const text=read('worlds/'+name+'.ll'),patch=read('worlds/'+name+'.json'),change=JSON.parse(patch);
  const w=new World(text),v=w.scene.settings.view,cam=camera(v.slice(0,3),v.slice(3));
  const b=new Batch(w.scene),sample=t=>b.update(t,cam,720,1280/720),stats=sample(0);
  let i=0;
  const initial=measure(()=>new World(text));
  const frame=measure(()=>sample(i++/30));
  // Make an independent initial state for every timed edit. Setup time is excluded.
  function delta(n=100){
    const samples=[];
    for(let i=-10;i<n;i++){
      const x=new World(text),t=performance.now();
      x.apply(change);const y=new Batch(x.scene);
      const v=x.scene.settings.view;
      y.update(0,camera(v.slice(0,3),v.slice(3)),720,1280/720);
      if(i>=0)samples.push(performance.now()-t);
    }
    samples.sort((a,b)=>a-b);
    return {p50:+samples[Math.ceil(n*.5)-1].toFixed(3),p95:+samples[Math.ceil(n*.95)-1].toFixed(3)};
  }
  report.worlds[name]={source:bytes(text),patch:bytes(patch),nodes:w.scene.nodes.length,stats,initial,frame,applyAndStage:delta()};
}
const row='little 1\nrow deck 1024 1 0 0\n  box board #ff8233 1 1 1\nend';
const expanded='little 1\n'+Array.from({length:1024},(_,i)=>'box board'+i+' #ff8233 1 1 1 at '+i+' 0 0').join('\n');
const w=new World(row),cam=camera([0,1,18],[0,0,0]),one=new Batch(w.scene),flat=new Batch(new World(expanded).scene);
const tick=x=>x.update(0,cam,720,1280/720);
tick(one);tick(flat);
for(let i=0;i<1024;i++)assert.deepEqual(flat.stream.slice(i*16,i*16+15),one.stream.slice(i*16,i*16+15));
const before=one.stream.slice(),patch={base:0,ops:[{op:'add',path:'',code:'edit deck[336]/board tint #1984ff'}]};
w.apply(patch);const two=new Batch(w.scene,one.stream);tick(two);
assert.equal(two.length*4,64);
assert.equal(before.filter((x,i)=>two.stream[i]!==x).length,1);
report.row={repeated:bytes(row),explicit:bytes(expanded),patch:bytes(JSON.stringify(patch)),transferBytes:two.length*4};
console.log(JSON.stringify(report,null,2));
