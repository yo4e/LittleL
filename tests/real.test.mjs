import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import {bundleReal} from '../tools/build-real.mjs';
import {World} from '../src/language.mjs';
import {RangeWorld} from '../src/range.mjs';
import {Batch,camera} from '../src/space.mjs';
import {Plants} from '../src/real/plants.mjs';
import {RealRenderer} from '../src/real/renderer.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('Real is optional, reproducible and fits the combined uncompressed budget',()=>{
  const classic=read('dist/little-l.mjs'),real=read('dist/real.js');
  assert.equal(real,bundleReal());
  assert.ok(Buffer.byteLength(classic)+Buffer.byteLength(real)<=320000);
  assert.ok(real.includes(read('LICENSE').trim()));
  for(const name of ['index.html','flight.html','grove.html','little-l.mjs']){
    assert.doesNotMatch(read('dist/'+name),/LittleLReal|real\.js/);
  }
  const host={};
  runInNewContext(real,host);
  assert.equal(host.LittleLReal.name,RealRenderer.name);
  const oneFile={};
  assert.doesNotMatch(host.LittleLRealSource,/<\/script/i);
  runInNewContext(host.LittleLRealSource,oneFile);
  assert.equal(oneFile.LittleLReal.toString(),host.LittleLReal.toString());
});

// No image fixtures or GPU required. Exercise real transform/instance generation.
const fakeGL={
  createVertexArray(){return {}},createBuffer(){return {}},
  bindBuffer(){},bufferData(){},bufferSubData(){},bindVertexArray(){},
  enableVertexAttribArray(){},vertexAttribDivisor(){},
  deleteBuffer(){},deleteVertexArray(){}
};
function details(plants,scene,view){
  const b=new Batch(scene),cam=camera(view.slice(0,3),view.slice(3));
  b.update(0,cam,854,1350/854);
  plants.update(b,cam,854,1350/854,0,false);
  const active=plants.groups.reduce((count,list)=>count+list.length,0);
  const stride=plants.records.length?plants.stream.length/plants.records.length:0;
  return {triangles:plants.triangles,bytes:plants.bytes,stream:plants.stream.slice(0,active*stride)};
}
test('Real plant records rebuild identically on a return trip without changing the world',()=>{
  const range=new RangeWorld(read('worlds/grove.ll'));
  const plants=new Plants(fakeGL),start=range.view,away=[11,19,75,...start.slice(3)];
  const before=details(plants,range.at(start),start);
  assert.ok(before.triangles>0);
  const far=details(plants,range.at(away),away);
  // Grove keeps the same canopies while the number of generated blades drops.
  // Only submitted parent records count when comparing the visible result.
  assert.ok(far.triangles<before.triangles);
  assert.equal(far.bytes,before.bytes);
  assert.deepEqual(details(plants,range.at(start),start),before);
  assert.equal(range.source,read('worlds/grove.ll'));
  plants.dispose();
});
test('Geometry detail uses the seed and path and does not expand authored nodes',()=>{
  const input=read('worlds/harbor.ll'),world=new World(input);
  const snapshot=world.snapshot(),count=world.scene.nodes.length;
  const plants=new Plants(fakeGL),view=world.scene.settings.view;
  const a=details(plants,world.scene,view);
  assert.ok(a.triangles>0&&a.triangles<=12288*2*9);
  assert.deepEqual(world.snapshot(),snapshot);
  assert.equal(world.scene.nodes.length,count);
  assert.equal(world.scene.bytes,4473);
  const other=new World(input.replace('seed 1321','seed 1312'));
  assert.notDeepEqual(details(plants,other.scene,view).stream,a.stream);
  plants.dispose();
});
