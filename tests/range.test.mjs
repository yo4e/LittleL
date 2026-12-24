import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {World} from '../src/language.mjs';
import {RangeWorld} from '../src/range.mjs';
import {Batch,camera} from '../src/space.mjs';

const source=`little 1
seed 9
def tower
  rod mast #ffee66 .2 .1 1~3
end
row rowA 200 .1 0 0 near 12
  use t tower
end
group yard near 15 at 3 0 0
  orb bead #dd8844 .2 .2 .2
end
orb far #765432 1 1 1 at 1~2 3~4 5~6
edit rowA[3]/t/mast tint #004411
edit rowA[4] hide
edit yard move 4 0 0`;
const near=[0,0,7],far=[0,0,50];
test('a distance round trip discards subtrees, shrinks arrays, then reproduces IDs and bytes',()=>{
  const w=new RangeWorld(source),full=new World(source).scene;
  const n=new Batch(w.at(near)),camera1=camera(near,[0,0,0]);
  n.update(2,camera1,540,1.6);
  assert.deepEqual(n.scene,full);
  const f=new Batch(w.at(far));
  assert.equal(f.scene.nodes.length,1);
  assert.equal(f.stream.byteLength,64);
  assert.ok(n.stream.byteLength>100*f.stream.byteLength);
  assert.deepEqual(f.scene.nodes[0],full.nodes.at(-1));
  assert.equal(w.source,source);
  const n2=new Batch(w.at(near));
  assert.notEqual(n2.scene,n.scene);
  n2.update(2,camera1,540,1.6);
  assert.deepEqual(n2.scene,n.scene);
  assert.deepEqual(n2.stream,n.stream);
});
test('edits to absent objects are checked now and appear on return',()=>{
  const w=new RangeWorld(source),path='@edit/rowA[3]/t/mast';
  w.at(far);
  const change={base:0,ops:[{op:'set',path,code:'edit rowA[3]/t/mast tint #9988ee'}]};
  const updated=w.apply(change);
  const current=w.at(far);
  assert.equal(current.nodes.length,1);
  assert.throws(()=>w.apply(change),{code:'CONFLICT'});
  assert.throws(()=>w.apply({base:1,ops:[{op:'remove',path:'rowA'}]}),/編集対象/);
  assert.deepEqual(w.snapshot(),updated);
  assert.equal(w.at(far),current);
  assert.deepEqual(w.at(near),new World(updated.source).scene);
  assert.equal(w.scene.nodes.find(n=>n.id==='rowA[3]/t/mast').mat[0],'#9988ee');
});
test('margin avoids rebuilding at threshold and respects moved centers',()=>{
  const w=new RangeWorld(source.replaceAll('\n','\r\n'));
  const all=w.at([12,0,0]);
  assert.equal(all.nodes.length,w.fullCount);
  assert.equal(w.at([12.8,0,0]),all);
  const some=w.at([14,0,0]);
  assert.notEqual(some,all);
  assert.equal(some.nodes.length,3);
  assert.equal(w.at([22,0,0]),some);
  assert.equal(w.at([24,0,0]).nodes.length,1);
});
test('nested, moving and defined roots keep their original near behavior',()=>{
  const src=`little 1
def tree
  orb leaf #ccdd44 1 1 1 near 8
end
use birch tree near 18
group lantern near 5 bob 2 3
  use small tree
end`;
  const w=new RangeWorld(src);
  assert.deepEqual(w.at(far).nodes.map(n=>n.id),['lantern','lantern/small','lantern/small/leaf']);
  assert.equal(w.at(near).nodes.length,5);
});
test('the post office forgets the mailbox but restores its new color from a saved recipe',()=>{
  const recipe=readFileSync(new URL('../worlds/grove.ll',import.meta.url),'utf8');
  const id='mail/post/body',w=new RangeWorld(recipe),home=w.view.slice(0,3);
  const source=w.at(home),find=scene=>scene.nodes.find(n=>n.id===id);
  assert.ok(find(source));
  assert.equal(find(w.at(far)),undefined);
  const snap=w.apply({base:0,ops:[{op:'add',path:'',code:'edit '+id+' tint #297cff'}]});
  assert.equal(find(w.at(far)),undefined);
  const restored=w.at(home);
  assert.equal(find(restored).mat[0],'#297cff');
  assert.deepEqual(new RangeWorld(snap.source).at(home),restored);
  for(let i=0;i<source.nodes.length;i++)
    if(source.nodes[i].id!==id)assert.deepEqual(restored.nodes[i],source.nodes[i]);
});
