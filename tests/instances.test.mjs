import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Batch,camera} from '../src/space.mjs';
import {World} from '../src/language.mjs';

const source=`little 1
seed 35
def lantern
  box pane #ffa321 .2 .5 .9 at 0 .8~1.2 0
end
row pier 16 1 0 0
  use light lantern
end`;
const target='pier[2]/light/pane';
const frame=batch=>batch.update(2,camera([0,3,14],[0,0,0]),700,1.5);
const add=code=>({op:'add',path:'',code});

test('one copy changes color, only one GPU record needs a write',()=>{
  const w=new World(source),before=new Batch(w.scene);
  frame(before);
  assert.equal(before.length*4,16*64);
  const original=before.stream.slice();
  w.apply({base:0,ops:[add('edit '+target+' tint #2985ff')]});
  const after=new Batch(w.scene,before.stream);frame(after);
  assert.equal(after.length*4,64);
  const changed=Object.keys(original).filter(i=>after.stream[i]!==original[i]);
  assert.deepEqual(changed,['39']);assert.equal(after.stream[39],0x2985ff);
  frame(after);assert.equal(after.length,0);
  assert.deepEqual(new World(w.snapshot().source).scene,w.scene);
  const previous=w.snapshot();
  assert.throws(()=>w.apply({base:1,ops:[{op:'remove',path:'pier'}]}));
  assert.deepEqual(w.snapshot(),previous);
  w.apply({base:1,ops:[{op:'remove',path:'@edit/'+target}]});
  const again=new Batch(w.scene,after.stream);frame(again);
  assert.deepEqual(again.stream,original);
});

test('hide, shift and remove individual overrides',()=>{
  const w=new World(source);
  w.apply({base:0,ops:[add('edit pier[0] hide'),add('edit '+target+' move 0 0 7')]});
  const batch=new Batch(w.scene);
  assert.equal(frame(batch).instances,15);assert.equal(batch.stream[30],7);
  w.apply({base:1,ops:[{op:'set',path:'@edit/pier[0]',code:'edit pier[0] move 1 0 0'}]});
  assert.equal(frame(new Batch(w.scene)).instances,16);
});

test('duplicate or invalid overrides fail atomically',()=>{
  for(const cmd of ['edit bad hide','edit pier tint #123456','edit pier move 1 1',
    'edit pier[0] hide hide','edit pier[0] hide\nedit pier[0] move 1 1 1','edit pier[1]','edit pier[1] x']){
    assert.throws(()=>new World(source+'\n'+cmd));
  }
});

for(const name of ['harbor','garden','sands']){
  test(name+' and its supplied patch compile, change and replay',()=>{
    const read=ext=>readFileSync(new URL('../worlds/'+name+ext,import.meta.url),'utf8');
    const w=new World(read('.ll')),before=w.scene,patch=JSON.parse(read('.json'));
    w.apply(patch);
    assert.notDeepEqual(w.scene,before);
    assert.deepEqual(w.scene,new World(w.source).scene);
    assert.throws(()=>w.apply(patch),{code:'CONFLICT'});
    for(const scene of [before,w.scene]){
      const b=new Batch(scene);assert.ok(frame(b).instances>0);
      assert.ok(b.stream.every(Number.isFinite));
    }
  });
}
