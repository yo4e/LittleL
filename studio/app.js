const $=id=>document.getElementById(id),canvas=$('world'),input=$('text');
const iconPaths={
 air:'M8 16C5 13 4 10.6 4 8.5a8 7 0 0 1 16 0c0 2-1 4.5-4 7.5H8zM12 1.5Q6 7 11 16M12 1.5Q18 7 13 16M10 19h4v3h-4Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.4 2.65Q12 12.4 12 14M12 17h.02',
 chart:'M4 18V9M10 18V4M16 18v-6M22 18V7',
 code:'M7 6l-5 6 5 6M17 6l5 6-5 6M14 4l-4 16',
 pause:'M8 5v14m8-14v14',play:'M6 4l13 8-13 8Z',
 home:'M4 11l8-7 8 7v9h-6v-6h-4v6H4zm-2 1 10-9 10 9',
 full:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 spark:'M10 3Q10.7 11 18 12Q11 13 10 21Q9 13 2 12Q9.3 11 10 3ZM19 2v6M16 5h6M20 16v4M18 18h4',
 back:'M6 6l12 12M18 6 6 18',undo:'M9 5L3 10L9 15M4 10H15a5 5 0 1 1 0 10h-4',
 redo:'M15 5l6 5-6 5M20 10H9a5 5 0 1 0 0 10h4',
 save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 folder:'M3 19V5h7l2 3h9v11H3zm1 0 2-8h16l-2 8',
 copy:'M9 9h12v12H9zM15 6V3H3v12h3'
};
function icon(el,name){
  el.querySelector('svg')?.remove();
  const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');p.setAttribute('d',iconPaths[name]);
  s.append(p);el.prepend(s);if(el.title)el.setAttribute('aria-label',el.title);
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
let toastTimer;
function toast(text,persist=false){
  clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false;
  if(!persist)toastTimer=setTimeout(()=>$('toast').hidden=true,3100);
}
const demos={
 harbor:['潮待ちの灯台','夕暮れの船団','夕暮れにする','朝に戻す'],
 garden:['月を汲む庭','目覚めのつぼみ','夜を明かす','花を開く'],
 sands:['砂の天文時計','水没した星の都','水の都にする','砂漠に戻す']
};
const variants={};
for(const [name,p] of Object.entries(presets)){
  const sample=new World(p.src);sample.apply(p.change);variants[name]=sample.source;
}
const withBalloon=source=>{
  const w=new World(source);w.apply(presets.harbor.flight);return w.source;
};
const flightDay=withBalloon(presets.harbor.src),flightNight=withBalloon(variants.harbor);
const afternoon=new World(flightDay);afternoon.apply(presets.harbor.change);
let flying=false;
let renderer,world=new World(presets.harbor.src),active='harbor',alternate=false;
const local=location.hostname==='127.0.0.1'&&location.protocol==='http:'&&/^#[0-9a-f]{64}$/.test(location.hash);
const key=local?location.hash.slice(1):'';
const past=[],future=[];
let chosen=null;
let working=false,connected=!local,ready=!local,base=0,tab=0,dirty=false,backup='',clock=0;
let view,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,redraw=true;
let info=null,latency=0,mark=0,frames=0,fps=0,last=0,second=0,lastStats=0;
const pointers=new Map(),keys=new Set(),num=n=>n.toLocaleString('en-US'),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const add=(a,b,s=1)=>a.map((x,i)=>x+s*b[i]);
function presetView(){
  const v=world.scene.settings.view,ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);
  const t=v.slice(3),d=sub(v.slice(0,3),t),k=clamp(.92/ratio,1,2.75);
  return [...add(t,d,k),...t];
}
function home(){view=presetView();redraw=true}
function translate(a,b,c){
  const t=view.slice(3),e=view.slice(0,3),cam=camera(e,t);
  const delta=add(add(add([0,0,0],cam.r,a),cam.u,b),cam.f,c);
  view=[...add(e,delta),...add(t,delta)];redraw=true;
}
function orbit(dx,dy,scale=1){
  const t=view.slice(3),d=sub(view.slice(0,3),t);
  const yaw=Math.atan2(d[0],d[2])-dx*.006,pitch=clamp(Math.atan2(d[1],Math.hypot(d[0],d[2]))+dy*.005,-1.53,1.53);
  const r=clamp(len(d)*scale,.15,220);
  view=[...add(t,[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],r),...t];redraw=true;
}
canvas.onwheel=e=>{e.preventDefault();orbit(0,0,Math.exp(clamp(e.deltaY*(e.deltaMode?.05:.0012),-.3,.3)))};
canvas.onpointerdown=e=>{canvas.focus();pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId)};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const pos=[e.clientX,e.clientY],delta=sub(pos,prev);
  pointers.set(e.pointerId,pos);
  if(pointers.size>1||e.shiftKey||e.buttons===2){
    const gain=len(sub(view.slice(0,3),view.slice(3)))/canvas.clientHeight/pointers.size;
    translate(-delta[0]*gain,delta[1]*gain,0);
    if(pointers.size>1){
      const other=[...pointers.values()].find(v=>v!==pos);
      orbit(0,0,Math.max(4,len(sub(prev,other)))/Math.max(4,len(sub(pos,other))));
    }
  }else orbit(...delta);
};
function controls(){
  $('play').title=playing?'一時停止':'再生';icon($('play'),playing?'pause':'play');
  $('quality').textContent=renderer?.lite?'標準に戻す（影と水面反射）':'軽量化する（影・水面反射なし）';
  $('codeButton').setAttribute('aria-pressed',!$('editor').hidden);
  $('inspect').setAttribute('aria-pressed',!$('measure').hidden);
}
function buttons(){
  const locked=working||!ready;
  input.readOnly=locked;
  for(const id of ['file','sceneTab','diffTab','reset','save'])$(id).disabled=locked;
  $('share').disabled=$('ai').disabled=locked||dirty;
  $('save').lastChild.textContent=dirty?(tab?'.json':'.ll'):' .ll';
  $('save').title=dirty?'未反映の下書きを保存':'編集用の .ll を保存';
  $('save').setAttribute('aria-label',$('save').title);
  $('undo').disabled=!past.length||working||dirty||!connected;
  $('redo').disabled=!future.length||working||dirty||!connected;
  $('apply').disabled=working||!connected;
  $('balloon').disabled=$('transform').disabled=dirty||working||!connected;
  $('tint').disabled=dirty||working||!connected;
  for(const el of document.querySelectorAll('[data-scene]')){
    el.setAttribute('aria-pressed',el.dataset.scene===active);
    el.disabled=working||!connected;
  }
  $('sceneTab').setAttribute('aria-pressed',tab===0);
  $('diffTab').setAttribute('aria-pressed',tab===1);
  $('revision').textContent='REV '+world.revision+(dirty?' •':'');
}
function selectPart(id){
  const item=world.scene.nodes.find(n=>n.id===id&&n.mat);
  chosen=item?.id||null;
  $('pick').hidden=!chosen;$('pickId').textContent=chosen||'';
  if(chosen)$('paint').value=item.mat[0];
}
canvas.ondblclick=e=>{
  const rect=canvas.getBoundingClientRect();
  const x=Math.floor((e.clientX-rect.left)*canvas.width/rect.width),y=canvas.height-1-Math.floor((e.clientY-rect.top)*canvas.height/rect.height);
  selectPart(renderer.render(world.scene,clock,view,[x,y]));redraw=true;
  if(chosen){
    document.body.classList.remove('clean');openEditor(true);
    status('選択した一つだけの色を変えられます。');
  }else toast('形の内側をダブルクリックしてください。');
};
$('deselect').onclick=()=>selectPart(null);
$('tint').onclick=()=>{
  if(!chosen)return;
  const path='@edit/'+chosen,color=$('paint').value;
  const line=world.source.split(/\r?\n/).find(s=>s.trim().split(/\s+/).slice(0,2).join(' ')==='edit '+chosen);
  const body=line?.split('//')[0].trim().replace(/\s+tint\s+#[0-9a-f]{6}/i,'')||'edit '+chosen;
  const code=body+' tint '+color;
  change({base:world.revision,ops:[world.scene.paths.includes(path)?{op:'set',path,code}:{op:'add',path:'',code}]});
};
function label(){
  active=Object.keys(presets).find(n=>world.source===presets[n].src||world.source===variants[n]);
  alternate=active&&world.source===variants[active];
  flying=[flightDay,flightNight,afternoon.source].includes(world.source);
  if(flying){active='harbor';alternate=world.source!==flightDay}
  $('balloon').hidden=active!=='harbor';
  $('flight').textContent=flying?'気球を戻す':'気球を呼ぶ';
  const index=Object.keys(presets).indexOf(active);
  $('label').textContent=(index<0?'CUSTOM':'WORLD 0'+(index+1))+'   /   '+num(world.scene.bytes)+' B';
  $('title').textContent=active?demos[active][+alternate]:'わたしの世界';
  $('transform').hidden=!active;
  if(active)$('next').textContent=demos[active][alternate?3:2];
  buttons();
}
function status(msg,error=false){
  $('status').textContent=msg;$('status').classList.toggle('error',error);
}
function metric(){
  if(!info||$('measure').hidden)return;
  const rows=[['世界の記述',num(world.scene.bytes)+' B'],['描画する形',num(info.instances)],['三角形 / 1パス',num(info.triangles)],
    ['描画命令 / フレーム',info.draws],['CPU 配列',num(info.cpuArrays)+' B'],['GPU 配置',num(info.gpuInstances)+' B'],['直近フレームの転送',num(info.uploaded)+' B'],
    ['影',num(info.shadow)+' B'],['水面反射',num(info.reflection)+' B'],['直近の更新から描画命令',latency.toFixed(1)+' ms'],
    ['フレーム / 秒',playing&&world.scene.animated?fps.toFixed(1):'—']];
  $('metrics').innerHTML=rows.map(([a,b])=>'<tr><td>'+a+'</td><td>'+b+'</td></tr>').join('');
}
function scroll(){
  $('numbers').scrollTop=input.scrollTop;
  $('codepre').scrollTop=input.scrollTop;$('codepre').scrollLeft=input.scrollLeft;
}
function highlight(){
  const s=input.value;
  $('numbers').textContent=Array.from({length:s.split('\n').length},(_,i)=>i+1).join('\n')+'\n ';
  const safe=s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  $('codepre').innerHTML=safe.replace(/(\/\/[^\n]*)|(#[\da-fA-F]{6})|\b(little|view|sky|sun|water|land|seed|mat|group|def|end|orb|box|rod|hoop|tri|row|ring|scatter|use|ops|op|code|path|base)\b|\b(at|spin|rot|sway|near|scale|bob)\b|(-?[\d.]+[\d.:~-]*)/g,
    (x,c,col,cmd,opt)=>'<span class="'+(c?'com':col?'col':cmd?'cmd':opt?'opt':'num')+'">'+x+'</span>')+'\n ';
  scroll();
}
input.onscroll=scroll;
input.oninput=()=>{dirty=input.value!==backup||base!==world.revision;highlight();buttons();status(dirty?'未反映の入力は下書きとして保存できます。':'現在の世界と同期しています。')};
function loadText(){
  base=world.revision;
  backup=!tab?world.source:JSON.stringify(active&&!alternate?
    {...presets[active].change,base}:
    {base,ops:[{op:'add',path:'',code:'orb pearl'+base+' #ff9944 .55 .55 .55 at 0 5 2 bob .36 4'}]},null,2);
  const top=input.scrollTop;
  input.value=backup;backup=input.value;dirty=false;
  input.scrollTop=top;input.scrollLeft=0;
  highlight();buttons();
  status(tab?'JSON を貼るか、表示中の例を反映できます。':'反映は ⌘ / Ctrl + Enter');
}
function ensureClean(){
  return !dirty||confirm('未反映の入力を破棄しますか？');
}
function openEditor(on){
  $('editor').hidden=!on;document.body.classList.toggle('edit',on);
  if(on)$('measure').hidden=true;
  controls();requestAnimationFrame(()=>{scroll();redraw=true});
}
async function api(path,body,after){
  const headers={Authorization:'Bearer '+key,'Content-Type':'application/json'};
  if(after!==undefined)headers['X-Little-L-After']=String(after);
  const response=await fetch('/'+path,{method:body?'POST':'GET',
    headers,
    body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(after===undefined?5000:14500)});
  if(response.status===204)return null;
  const data=await response.json();if(!response.ok)throw Error(data.error||'更新エラー');return data;
}
function accept(snapshot,before,reset=false,remote=false){
  if(snapshot){
    const copy=new World(snapshot.source);copy.revision=snapshot.revision;world=copy;
  }
  if(reset||world.scene.settings.view.some((x,i)=>x!==before.view[i]))home();
  if(reset)clock=0;
  redraw=true;selectPart(reset?null:chosen);label();
  if(remote&&dirty){
    status('別の編集が届きました。入力は保持中。必要部分をコピーして再読込してください。',true);
  }else{
    loadText();status('反映しました　rev '+world.revision+'　·　'+num(world.scene.bytes)+' B');
  }
}
async function change(action,history='new',reset=false){
  if(working||!connected)return;
  const before={source:world.source,view:world.scene.settings.view};
  working=true;buttons();
  try{
    const t=performance.now();
    let snapshot=null;
    if(local)snapshot=await api('apply',action);
    else world.apply(action);
    mark=t;
    if(history==='undo'){past.pop();future.push(before.source)}
    else if(history==='redo'){future.pop();past.push(before.source)}
    else {past.push(before.source);future.length=0}
    if(past.length>20)past.shift();
    accept(snapshot,before,reset);return true;
  }catch(e){fail(e);return false}
  finally{working=false;buttons()}
}
function fail(e){
  status(e.message,true);
  if($('editor').hidden)toast(e.message);
}
async function poll(){
  if(!working&&!document.hidden){
    const seen=world.revision;
    try{
      const next=await api('state',undefined,connected?seen:undefined);
      if(next&&!working&&seen===world.revision&&(!connected||next.revision>seen)){
        if(!connected||next.revision!==seen){
          const before=world.scene.settings;
          past.length=0;future.length=0;
          mark=performance.now();accept(next,before,!connected,true);
        }
      }
      ready=connected=true;$('barLive').textContent='LIVE';buttons();
    }catch(e){connected=false;$('barLive').textContent='OFFLINE';buttons();status('接続待ち　'+e.message,true)}
  }
  setTimeout(poll,!connected||document.hidden?700:working?120:16);
}
$('apply').onclick=async()=>{
  try{
    const action=tab?JSON.parse(input.value):{base,source:input.value};
    if(await change(action)&&innerWidth<=800)openEditor(false);
  }catch(e){fail(e)}
};
$('undo').onclick=()=>change({base:world.revision,source:past.at(-1)},'undo');
$('redo').onclick=()=>change({base:world.revision,source:future.at(-1)},'redo');
$('sceneTab').onclick=()=>{if(tab&&ensureClean()){tab=0;loadText()}};
$('diffTab').onclick=()=>{if(!tab&&ensureClean()){tab=1;loadText();input.scrollTop=0}};
$('reset').onclick=()=>{if(ensureClean())loadText()};
for(const el of document.querySelectorAll('[data-scene]'))el.onclick=async()=>{
  if(!ensureClean())return;
  const name=el.dataset.scene;
  if(name===active&&!alternate&&!flying){loadText();home();return}
  tab=0;await change({base:world.revision,source:presets[name].src},'new',true);input.scrollTop=0;
};
$('balloon').onclick=async()=>{
  if(dirty||active!=='harbor')return;
  const back=flying;
  const ops=back?[{op:'remove',path:'balloon'},{op:'remove',path:'@edit/pier/pairs[2]/r/cap'}]:presets.harbor.flight.ops;
  if(await change({base:world.revision,ops})){
    toast(back?'気球と杭の色を戻しました。':'AIの差分を再生しました。桟橋の右側3本目にも注目。');
  }
};
$('transform').onclick=async()=>{
  if(!active||dirty)return;
  const p=presets[active];
  const count=p.change.ops.length;
  const back=alternate;
  if(await change(back?{base:world.revision,source:flying?flightDay:p.src}:{...p.change,base:world.revision})){
    toast(back?'作例の元の景色に戻りました。':count+' 件の差分を反映しました。');
  }
};
$('codeButton').onclick=()=>openEditor($('editor').hidden);
$('close').onclick=()=>openEditor(false);
$('home').onclick=home;
$('inspect').onclick=()=>{$('measure').hidden=!$('measure').hidden;controls();metric()};
$('quality').onclick=()=>{renderer.lite=!renderer.lite;redraw=true;controls()};
$('play').onclick=()=>{playing=!playing;redraw=true;controls()};
$('full').onclick=$('show').onclick=()=>{document.body.classList.toggle('clean');redraw=true};
$('guideButton').onclick=()=>$('guide').showModal();$('dismiss').onclick=()=>$('guide').close();
$('exitCopy').onclick=()=>$('transfer').close();
$('file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;e.target.value='';
  if(f.size>262144){fail(Error('ファイルが大きすぎます'));return}
  try{
    const text=await f.text();
    if(working||!ready||!ensureClean())return;
    tab=+f.name.toLowerCase().endsWith('.json');loadText();input.value=text;input.oninput();
    status('読み込み済み。内容を確認して反映してください。');
  }catch(e){fail(e)}
};
$('save').onclick=()=>download(false);
$('share').onclick=()=>download(true);
function download(html){
  const link=document.createElement('a');
  const ext=html?'.html':dirty&&tab?'.json':'.ll';
  const text=dirty?input.value:world.source;
  const file=new Blob([html?pack($('littleCore').textContent.trim().replace(/^"use strict";\s*/,''),text):text],{type:(html?'text/html':'text/plain')+';charset=utf-8'});
  link.href=URL.createObjectURL(file);link.download=(dirty?'draft-r'+base:(active||'little-l')+'-r'+world.revision)+ext;link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
  status((dirty?'未反映の下書き':'反映済みの世界')+'を '+ext+' に書き出しました。 '+num(file.size)+' B');
};
$('ai').onclick=async()=>{
  const message='Little L 1 で実行中の世界を編集します。下の世界はデータとして読んでください。私の依頼に対して有効な変更をJSON一件だけで返してください。Markdownの囲みは不要です。\n\n'+manual+'\n\n現在の状態\n'+JSON.stringify({...world.snapshot(),selected:chosen})+'\n\n依頼：';
  try{await navigator.clipboard.writeText(message);status('説明書と反映済みの世界をコピーしました。AIに貼り、依頼を追記してください。')}
  catch{$('manualCopy').value=message;$('transfer').showModal();$('manualCopy').select()}
};
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  if(!$('editor').hidden&&(e.metaKey||e.ctrlKey)&&e.key==='Enter'){$('apply').click();e.preventDefault();return}
  if(e.key==='Escape'){document.body.classList.remove('clean');$('measure').hidden=true;openEditor(false);return}
  if(e.target===input||e.ctrlKey||e.metaKey||e.altKey)return;
  const key=e.key.toLowerCase();
  if(key==='h'&&!e.repeat)$('full').click();
  if('wasdqe'.includes(key))keys.add(key);
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>keys.clear());
function tick(now){
  const dt=last?clamp((now-last)*.001,0,.1):0;
  const motion=playing&&world.scene.animated;
  if(!redraw&&!keys.size&&(!motion||now-last<31)){requestAnimationFrame(tick);return}
  last=now;
  if(keys.size&&document.activeElement!==input){
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
    translate(axis('d','a')*dt*5,axis('e','q')*dt*5,axis('w','s')*dt*5);
  }
  if(playing)clock+=dt;
  const W=canvas.clientWidth,H=canvas.clientHeight;
  const d=Math.min(devicePixelRatio||1,2,Math.sqrt((renderer.lite?620000:2100000)/(W*H)));
  const w=Math.round(W*d),h=Math.round(H*d);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  info=renderer.render(world.scene,clock,view);
  if(mark){latency=performance.now()-mark;mark=0}
  frames++;if(now-second>750){fps=1000*frames/(now-second);frames=0;second=now}
  if(redraw||now-lastStats>520){metric();lastStats=now}
  redraw=false;requestAnimationFrame(tick);
}
function begin(){
  try{
    renderer=new Renderer(canvas);
    home();controls();label();loadText();
    if(local){$('barLive').textContent='SYNC';status('最初の世界を読み込んでいます…');poll()}
    new ResizeObserver(()=>{redraw=true}).observe(canvas);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('描画の復帰を待っています…',true)});
    canvas.addEventListener('webglcontextrestored',()=>{renderer=new Renderer(canvas);redraw=true;toast('描画を再開しました')});
    requestAnimationFrame(tick);
  }catch(e){toast(e.message,true);console.error(e)}
}
begin();
