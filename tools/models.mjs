// Add the comparison only to the public studio. The small offline starter
// and individual HTML players still contain exactly one model per scene.
import {readFileSync} from 'node:fs';
import {World} from '../src/language.mjs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

export function compareModels(studio,inject){
  const detailed=read('worlds/harbor-detailed.ll');
  const test=new World(detailed);
  test.apply(JSON.parse(read('worlds/balloon.json')));
  test.apply({...JSON.parse(read('worlds/harbor.json')),base:test.revision});
  const code=read('studio/site/models.js');
  const source=JSON.stringify(detailed).replaceAll('<','\\u003c');
  const put=(tag,replacement)=>{studio=inject(studio,tag,replacement)};
  put('</main>',`<div id="models" role="group" aria-label="島の造形" hidden>
<button data-model="original" type="button">通常</button>
<button data-model="detailed" type="button">精密</button>
</div>
</main>`);
  put('<h3>作例を書き換える</h3>',`<h3>島の造形を比べる</h3>
<p>灯台の島では「通常」と「精密」で建物や船の造形を切り替えられます。気球、昼と夕暮れ、視点はそのままです。モデルの変更は「元に戻す」で戻せます。編集中の下書きがあるときは切り替えを止め、独自の世界ではボタンを隠します。</p>
<h3>作例を書き換える</h3>`);
  // The original studio recognizes a single island and its two patch orders.
  // Replace those lookups with the catalog, keeping one editor and one clock.
  const start=studio.indexOf('const withBalloon=source=>');
  const end=studio.indexOf("const local=location.hostname",start);
  if(start<0||end<0)throw Error('Missing studio preset hooks');
  put(studio.slice(start,end),`${code}
const query=new URL(location.href).searchParams;
const requested=query.get('world');
const islands=islandCatalog(presets.harbor.src,${source},presets.harbor,World);
let islandModel=query.get('model')==='detailed'?'detailed':'original';
const sceneSource=name=>name==='harbor'?islands.family(islandModel).day:presets[name].src;
const modelButtons=$('models').querySelectorAll('button');
for(const button of modelButtons)button.onclick=()=>{
  if(dirty||working||active!=='harbor'||button.dataset.model===islandModel)return;
  const state=islands.identify(world.source);
  if(state)change({base:world.revision,source:islands.family(button.dataset.model)[state.key]});
};
let renderer,world=new World(sceneSource(['garden','sands'].includes(requested)?requested:'harbor'));
let active='harbor',alternate=false,flying=false;
`);
  put("  $('balloon').disabled=",`  for(const button of modelButtons)button.disabled=dirty||working||!connected;
  $('balloon').disabled=`);
  put(`  flying=[flightDay,flightNight,afternoon.source].includes(world.source);
  if(flying){active='harbor';alternate=world.source!==flightDay}`,`  const state=active&&active!=='harbor'?null:islands.identify(world.source);
  flying=!!state?.flying;
  if(state){active='harbor';alternate=state.night;islandModel=state.model}
  $('models').hidden=!state;
  for(const b of modelButtons)b.setAttribute('aria-pressed',b.dataset.model===islandModel);
  if(active)ui.syncURL(active,active==='harbor'&&islandModel==='detailed');`);
  put('source:presets[name].src','source:sceneSource(name)');
  put('source:flying?flightDay:p.src',`source:active==='harbor'?islands.family(islandModel)[flying?'balloon':'day']:p.src`);
  // A close-up link is useful for comparing the same joinery on both models.
  // Home still returns to the author's original view.
  put('function presetView(){\n  const v=world.scene.settings.view,ratio=',`function presetView(v=world.scene.settings.view){
  const ratio=`);
  put('function home(){view=presetView();redraw=true}',`function home(){
  view=presetView();redraw=true;
  if(info&&active==='harbor')ui.syncURL(active,islandModel==='detailed',true);
}`);
  put('home();controls();label();loadText();',`home();controls();label();loadText();
    if(active==='harbor'&&query.get('view')==='pier')view=presetView([3.7,1.63,8.5,1.38,1.15,3.16]);`);
  return studio;
}
