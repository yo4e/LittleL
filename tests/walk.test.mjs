import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {World} from '../src/language.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const space=read('src/space.mjs').replace(/^export /gm,'');
const ground=runInNewContext(space+'\n'+read('studio/site/ground.js')+'\nwalkingGround');
const example=name=>new World(read('worlds/'+name+'.ll'));

// Sample the whole route, carrying the last valid height across every seam.
function walk(g,from,metres){
  const {x,z,yaw}=from;
  const count=Math.ceil(Math.abs(metres)/.02);
  let point=from;
  for(let i=1;i<=count;i++){
    const d=metres*i/count;
    const px=x+Math.sin(yaw)*d,pz=z-Math.cos(yaw)*d;
    const y=g.floor(px,pz,point.y);
    assert.ok(Number.isFinite(y),g.kind+' blocked after '+d.toFixed(2)+' m');
    assert.ok(Math.abs(y-point.y)<.32,'no large jumps between steps');
    point={x:px,z:pz,y,yaw};
  }
  return point;
}

for(const name of ['harbor','harbor-detailed']){
  test(name+' connects the pier to the meadow in both directions',()=>{
    const g=ground(example(name).scene);
    assert.equal(g.kind,'harbor');
    const meadow=walk(g,g.start,3.8);
    assert.ok(Math.abs(meadow.y-1.13)<.04);
    const back=walk(g,meadow,-3.8);
    assert.equal(back.y,g.start.y);
    assert.equal(g.floor(2.21,4.11,back.y),null,'right-hand pier post');
    assert.equal(g.floor(-1.43,1.17,meadow.y),null,'west cottage');
    assert.equal(g.floor(4,6,back.y),null,'open water');
  });
}

test('the post office path is open but the post, office and birch trunks are solid',()=>{
  const g=ground(example('grove').scene);
  assert.equal(g.kind,'grove');
  walk(g,g.start,5);
  assert.equal(g.floor(3.27,2.61,0),null);
  assert.equal(g.floor(-1.71,-.65,0),null);
  assert.equal(g.floor(-2.52,5.68,0),null);
});

test('the clock stairs work both ways and the flooded city starts above water',()=>{
  const world=example('sands'),g=ground(world.scene);
  assert.equal(g.kind,'sands');
  const landing=walk(g,g.start,g.start.z-4.6);
  assert.ok(landing.y>2.35 && landing.y<2.5);
  assert.equal(walk(g,landing,landing.z-g.start.z).y,g.start.y);
  world.apply(JSON.parse(read('worlds/sands.json')));
  const wet=ground(world.scene);
  assert.ok(wet.start.y>world.scene.settings.ground[1]);
  walk(wet,wet.start,1);
  assert.equal(wet.floor(0,7.4,1.61),null,'submerged tread');
});

test('the sky garden supports a walk inside the pavilion but not across the lake',()=>{
  const g=ground(example('garden').scene);
  assert.equal(g.kind,'garden');
  walk(g,g.start,1);
  assert.equal(g.floor(2.82,2,g.start.y),null);
});

test('custom land and nested obstacles follow their source edits',()=>{
  const world=new World(`little 1
land 2 #678944
group yard at 5 2 0 rot 0 90 0
  box wall #cc8844 4 3 .2 at 0 1.5 0
  rod post #bb8833 .3 .3 3 at 0 0 2
end`);
  const g=ground(world.scene);
  assert.equal(g.kind,'custom');
  assert.equal(g.start.y,2);
  assert.equal(g.floor(5,1,2),null);
  assert.equal(g.floor(6,0,2),2);
  assert.equal(g.floor(7,0,2),null);
  world.apply({base:0,ops:[{op:'add',path:'',code:'edit yard hide'}]});
  const edited=ground(world.scene);
  assert.equal(edited.floor(5,1,2),2);
  assert.equal(edited.floor(7,0,2),2);
});

test('a floating platform is a valid entry but open water alone is not',()=>{
  const world=new World('little 1\nwater 1 #126588');
  assert.equal(ground(world.scene).start,null);
  world.apply({base:0,ops:[{op:'add',path:'',code:'box raft #ac762a 4 .4 4 at 3 2 5'}]});
  const g=ground(world.scene);
  assert.ok(Math.abs(g.start.y-2.2)<1e-5);
  assert.equal(g.floor(3,5,g.start.y),g.start.y);
  assert.equal(g.floor(3,8,g.start.y),null);
});
