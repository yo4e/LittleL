// Compare the same recipe with ordinary near masks and with resident roots.
import {RangeWorld} from '../src/range.mjs';
import {World} from '../src/language.mjs';
import {Batch,camera} from '../src/space.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const src=readFileSync(new URL('../worlds/grove.ll',import.meta.url),'utf8');
const full=new World(src),range=new RangeWorld(src),baseline=new Batch(full.scene);
const near=range.view.slice(0,3),target=range.view.slice(3);
const far=near.map((v,i)=>target[i]+68*(v-target[i])/Math.hypot(...near.map((x,j)=>x-target[j])));
const view=eye=>camera(eye,target);
let batch;
function prepare(eye,frame=0){
  const scene=range.at(eye);
  if(batch?.scene!==scene)batch=new Batch(scene,batch?.stream);
  return batch.update(frame/30,view(eye),854,1350/854);
}
function measure(fn){
  const times=[];
  for(let i=-10;i<100;i++){
    const start=performance.now();
    fn(i);
    if(i>=0)times.push(performance.now()-start);
  }
  times.sort((a,b)=>a-b);
  return {p50:+times[49].toFixed(3),p95:+times[94].toFixed(3)};
}
const stats=prepare(near),start=batch.stream.slice(),out=prepare(far);
const masked=baseline.update(0,view(far),854,1350/854);
assert.equal(out.instances,masked.instances);
assert.equal(out.triangles,masked.triangles);
// The final field is the GPU picking index into the current scene. Its
// numeric value can change when nodes are removed. Compare the resolved ID.
for(let i=0;i<out.instances;i++){
  const j=i*16;
  assert.deepEqual(batch.stream.subarray(j,j+15),baseline.stream.subarray(j,j+15));
  assert.equal(batch.scene.nodes[batch.stream[j+15]-1].id,full.scene.nodes[baseline.stream[j+15]-1].id);
}
assert.deepEqual(prepare(near),stats);
assert.deepEqual(start,batch.stream);
const report={node:process.version,sourceBytes:Buffer.byteLength(src),near:stats,far:out,
  farMaskMs:measure(i=>baseline.update(i/30,view(far),854,1350/854)),
  farRangeMs:measure(i=>prepare(far,i)),
  transitionsMs:measure(()=>{prepare(near);prepare(far)})};
console.log(JSON.stringify(report,null,2));
