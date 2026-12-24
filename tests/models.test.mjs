import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {World} from '../src/language.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const original=read('worlds/harbor.ll'),detailed=read('worlds/harbor-detailed.ll');
const patches={change:JSON.parse(read('worlds/harbor.json')),flight:JSON.parse(read('worlds/balloon.json'))};
const catalog=runInNewContext(read('studio/site/models.js')+'\nislandCatalog');
const create=()=>catalog(original,detailed,patches,World);

test('the detailed island shares the original camera and environment within twice its text budget',()=>{
  const a=new World(original).scene,b=new World(detailed).scene;
  assert.equal(a.bytes,4473);
  assert.equal(b.bytes,Buffer.byteLength(detailed));
  assert.ok(b.bytes>a.bytes && b.bytes<=2*a.bytes);
  assert.deepEqual(a.settings,b.settings);
  for(const id of ['beacon/red','beacon/lens','pier/pairs[2]/r/cap']){
    for(const scene of [a,b])assert.ok(scene.nodes.some(node=>node.id===id),id);
  }
  for(const id of ['moored/keel/cabin','island/west/window/pane','pier/buoy/ring','beacon/flag']){
    assert.ok(b.nodes.some(node=>node.id===id),id);
  }
});

test('the two presets preserve both patch orders and the original when removing the balloon',()=>{
  for(const model of ['detailed','original']){
    const islands=create(),source=model==='detailed'?detailed:original;
    assert.equal(islands.identify(source).model,model);
    for(const [key,steps] of Object.entries({
      day:[],night:['change'],balloon:['flight'],nightBalloon:['change','flight'],balloonNight:['flight','change']
    })){
      const w=new World(source);
      for(const step of steps)w.apply({...patches[step],base:w.revision});
      const state=islands.identify(w.source);
      assert.equal(state.model,model);
      assert.equal(state.key,key);
      assert.equal(state.flying,steps.includes('flight'));
      assert.equal(state.night,steps.includes('change'));
      assert.equal(islands.family(model)[key],w.source);
      if(state.flying){
        assert.equal(w.scene.nodes.find(node=>node.id==='pier/pairs[2]/r/cap').mat[0],'#6ddaff');
        w.apply({base:w.revision,ops:[{op:'remove',path:'balloon'},{op:'remove',path:'@edit/pier/pairs[2]/r/cap'}]});
        assert.equal(w.source,islands.family(model)[state.night?'night':'day']);
      }
    }
  }
});

test('custom edits keep their own identity, even if they only change a comment',()=>{
  const islands=create();
  assert.equal(islands.identify(detailed+'// my island\n'),undefined);
  assert.equal(islands.identify(original+'// my island\n'),undefined);
  assert.equal(islands.identify(read('worlds/garden.ll')),undefined);
});

test('close-up, language, renderer and model have independent URL parameters',()=>{
  const location=new URL('https://example.test/studio.html?lang=ja&render=real&view=pier');
  const pref=runInNewContext(read('studio/site/preference.js')+'\nlanguagePreference()',{
    document:{documentElement:{lang:'en'}},location,URL,
    history:{replaceState(state,title,url){location.href=url}}
  });
  pref.sync('harbor',true);
  const query=location.searchParams;
  assert.equal(query.get('model'),'detailed');
  assert.equal(query.get('view'),'pier');
  pref.save('en');pref.sync();
  assert.equal(query.get('lang'),'en');
  assert.equal(query.get('model'),'detailed');
  pref.sync('harbor',true,true);
  assert.equal(query.get('view'),null);
  assert.equal(query.get('model'),'detailed');
  pref.sync('garden');
  assert.equal(query.get('model'),null);
  assert.equal(query.get('world'),'garden');
  assert.equal(query.get('render'),'real');
  pref.sync('harbor',false);
  assert.equal(query.get('world'),null);
});
