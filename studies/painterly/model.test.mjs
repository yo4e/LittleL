import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {World} from '../../src/language.mjs';
import {Batch,camera,cross,dot,sub} from '../../src/space.mjs';

const source=readFileSync(new URL('autumn.ll',import.meta.url),'utf8');
const create=()=>new Batch(new World(source).scene);
const close=camera([0,4,0],[0,4,1]),far=camera([0,4,100],[0,4,0]);

test('the same seed and time restore the submitted instances after a distant view',()=>{
  const batch=create();
  function sample(b,cam){
    const {used}=b.update(2,cam,720,1.6);
    return b.stream.slice(0,used/Float32Array.BYTES_PER_ELEMENT);
  }
  const blades=batch.scene.nodes.flatMap(({id},i)=>id.endsWith('/drop/one')?[i]:[]);
  assert.ok(blades.length);
  const initial=sample(batch,close);
  assert.ok(sample(batch,far).length<initial.length);
  assert.ok(blades.every(i=>batch.mask[i]===1));
  assert.deepEqual(sample(batch,close),initial);
  assert.ok(blades.every(i=>batch.mask[i]===0));
  assert.deepEqual(sample(create(),close),initial);
});

// Test the analytic .ll shapes before tessellation or painterly displacement.
// Invert the complete affine frame, including nonuniform scales above a fork.
function shape(batch,i){
  const m=batch.transforms[i],{id,a,kind}=batch.scene.nodes[i];
  assert.equal(batch.mask[i],0,id);
  const x=m.slice(0,3),y=m.slice(3,6),z=m.slice(6,9),base=m.slice(9);
  const inverse=[cross(y,z),cross(z,x),cross(x,y)],det=dot(x,inverse[0]);
  const local=p=>inverse.map(axis=>dot(axis,sub(p,base))/det);
  const tip=Array.from(base,(v,j)=>v+y[j]*a[2]);
  return {id,a,kind,base,tip,local};
}
function rooted(rod,child){
  assert.equal(rod.kind,'rod',rod.id);
  assert.equal(child.kind,'rod',child.id);
  const [r,s,h]=rod.a,[x,y,z]=rod.local(child.base);
  assert.ok(y>=0&&y<=h&&Math.hypot(x,z)<=r+(s-r)*y/h,child.id+' outside '+rod.id);
}
function touches(rod,leaf){
  assert.equal(leaf.kind,'orb',leaf.id);
  // Closest point of the finite twig axis in the leaf's unit sphere.
  const unit=p=>leaf.local(p).map((v,j)=>v/leaf.a[j]);
  const p=unit(rod.base),d=sub(unit(rod.tip),p);
  const t=Math.max(0,Math.min(1,-dot(p,d)/dot(d,d)));
  assert.ok(Math.hypot(...p.map((v,j)=>v+t*d[j]))<=1,leaf.id+' misses '+rod.id);
}

test('mature birches carry both leaf masses and five individual leaves through sway',()=>{
  const batch=create(),index=new Map(batch.scene.nodes.map((n,i)=>[n.id,i]));
  const get=id=>{assert.ok(index.has(id),id);return shape(batch,index.get(id))};
  const splits=[...index.keys()].filter(id=>id.includes('/branches/levels[')&&id.endsWith('/split'));
  assert.ok(splits.length);
  for(const time of [0,2,6]){
    batch.update(time,close,720,1.6);
    for(const split of splits){
      const stem=get(split.split('/branches/')[0]+'/stem');
      const arm=get(split+'/arm'),fork=split+'/fork/';
      rooted(stem,arm);
      for(const name of ['endFan','sideFan']){
        const twig=get(fork+name+'/twig');
        rooted(arm,twig);
        touches(twig,get(fork+name+'/shade'));
        for(const [side,pad] of [['left','hem'],['right','fold']]){
          const support=get(fork+name+'/'+side);
          rooted(twig,support);
          touches(support,get(fork+name+'/'+pad));
        }
      }
      const mid=get(fork+'drop/mid');
      rooted(arm,mid);
      for(const leaf of ['one','two','three','four','five'])touches(mid,get(fork+'drop/'+leaf));
    }
  }
});
