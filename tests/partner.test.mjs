import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {World} from '../src/language.mjs';
import * as bundled from '../dist/little-l.mjs';
import {pack} from '../src/pack.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('the AI balloon request preserves every old part except one pier cap',()=>{
  const w=new World(read('worlds/harbor.ll')),old=w.scene;
  const patch=read('worlds/balloon.json');
  w.apply(JSON.parse(patch));
  assert.equal(old.nodes.length,797);
  assert.deepEqual(old.settings,w.scene.settings);
  assert.equal(w.scene.nodes.length,845);
  const targets=new Map(w.scene.nodes.map(n=>[n.id,n]));
  for(const n of old.nodes){
    const after=targets.get(n.id);
    if(n.id==='pier/pairs[2]/r/cap'){
      assert.deepEqual(after,{...n,mat:['#6ddaff',n.mat[1]]});
    }else assert.deepEqual(after,n);
    targets.delete(n.id);
  }
  assert.ok([...targets.keys()].every(id=>id==='balloon'||id.startsWith('balloon/')));
  assert.deepEqual(targets.get('balloon').bob,[.24,9]);
  assert.deepEqual(new World(w.source).scene,w.scene);
});
test('built module matches source for all three world transitions',()=>{
  for(const name of ['harbor','sands','garden']){
    const source=read('worlds/'+name+'.ll'),patch=JSON.parse(read('worlds/'+name+'.json'));
    const a=new World(source),b=new bundled.World(source);
    assert.deepEqual(b.scene,a.scene);
    a.apply(patch);b.apply(patch);
    assert.deepEqual(b.scene,a.scene);
  }
});
test('the standalone viewer embeds scene comments as data',()=>{
  const text='little 1\n// </script><script>throw Error("unexpected")</script>';
  const file=pack('/* core */',text);
  assert.equal(file.match(/<script>/g).length,1);
  assert.equal(file.match(/<\/script>/g).length,1);
  assert.ok(file.includes('\\u003c/script>'));
});
