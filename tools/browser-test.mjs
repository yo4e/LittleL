// Optional integration check. No accounts, installed extensions or network services needed.
import {spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,mkdirSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {startLive} from './live.mjs';
import {World} from '../src/language.mjs';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const dest=resolve('.tmp'),profile=mkdtempSync(join(tmpdir(),'little-l-'));
mkdirSync(dest,{recursive:true});
const exe=process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome');
const child=spawn(exe,['--headless=new','--no-first-run','--no-default-browser-check','--disable-extensions',
  '--disable-background-networking','--disable-sync','--disable-component-update','--mute-audio',
  '--remote-debugging-pipe','--user-data-dir='+profile,...(process.argv.includes('--native')?[]:['--use-angle=swiftshader']),'about:blank'],
  {stdio:['ignore','ignore','ignore','pipe','pipe']});
let seq=0,buffer='',sid,server;
const pending=new Map(),errors=[],report={};
const finished=new Promise(ok=>child.on('close',ok));
function cancel(e){for(const w of pending.values())w.reject(e);pending.clear()}
child.on('error',cancel);child.on('exit',()=>cancel(Error('Chrome closed')));
child.stdio[4].setEncoding('utf8');
child.stdio[4].on('data',chunk=>{
  buffer+=chunk;
  while(buffer.includes('\0')){
    const end=buffer.indexOf('\0'),x=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);
    if(x.id){
      const w=pending.get(x.id);pending.delete(x.id);
      if(x.error)w.reject(Error(x.error.message));else w.ok(x.result);
    }else if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.text);
  }
});
function call(method,params={}){
  const id=++seq;
  return new Promise((ok,reject)=>{
    pending.set(id,{ok,reject});
    child.stdio[3].write(JSON.stringify({method,params,id,sessionId:sid})+'\0');
  });
}
async function run(expression){
  const x=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
  if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description||x.exceptionDetails.text);
  return x.result.value;
}
async function wait(expr){
  for(let i=0;i<180;i++){
    if(await run(expr))return;
    await sleep(70);
  }
  throw Error('Timed out waiting for '+expr);
}
const dims=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
const click=id=>run('$('+JSON.stringify(id)+').click()');
const after=()=>run('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>{renderer.gl.finish();ok()})))');
async function snap(name){
  await after();
  const {data}=await call('Page.captureScreenshot',{format:'png'});
  writeFileSync(join(dest,name+'.png'),Buffer.from(data,'base64'));
  if(['garden','sands','flight','studio','garden-after','sands-after','grove','grove-far','grove-blue','grove-en','flight-en','grove-ja','flight-ja','harbor-real-en','harbor-real-ja','harbor-detailed-en','harbor-detailed-ja','walk-forest-en','walk-forest-ja','walk-pier-en','walk-pier-ja','pier-detail','grove-real-en','grove-real-ja'].includes(name)){
    const shot=await call('Page.captureScreenshot',{format:'jpeg',quality:89});
    writeFileSync(join(dest,name+'.jpg'),Buffer.from(shot.data,'base64'));
  }
  assert.equal(await run('renderer.gl.getError()'),0);
}
async function go(url){
  await call('Page.navigate',{url});
  await wait('document.readyState==="complete" && document.title.includes("Little L") && typeof info!=="undefined" && !!info');
}
const kill=setTimeout(()=>child.kill('SIGTERM'),240000);
try{
  report.browser=(await call('Browser.getVersion')).product;
  let {targetId}=await call('Target.createTarget',{url:'about:blank'});
  sid=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await call('Page.enable');await call('Runtime.enable');
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await dims(1350,854);
  if(process.argv.includes('--pages')){
    const license=readFileSync('LICENSE','utf8');
    assert.equal(readFileSync('.tmp/pages/LICENSE','utf8'),license);
    for(const file of ['index.html','studio.html','flight.html','painterly.html','real.js']){
      assert.ok(readFileSync('.tmp/pages/'+file,'utf8').includes(license));
    }
    await go(pathToFileURL(resolve('.tmp/pages/index.html')).href);
    assert.equal(await run('typeof window.LittleLReal'),'undefined');
    const mode=async value=>{
      await run(`document.querySelector('#mode [data-render=${value}]').click()`);
      await wait(`document.documentElement.dataset.render==='${value}'`);
      await after();
      assert.equal(await run('renderer.gl.getError()'),0);
      assert.equal(await run('!!info.targets'),value==='real');
    };
    const measure=async name=>{
      if(!process.argv.includes('--timing'))return;
      report[name]=await run(`(()=>{
        const g=renderer.gl,px=new Uint8Array(4),times=[];
        const cameraView=typeof view==='undefined'?[...eye,...target]:view;
        let stats;
        for(let i=0;i<18;i++){
          const t=performance.now();
          stats=renderer.render(world.scene,i/30,cameraView);
          g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);
          if(i>=3)times.push(performance.now()-t);
        }
        times.sort((a,b)=>a-b);
        return {width:g.canvas.width,height:g.canvas.height,median:+times[7].toFixed(2),...stats};
      })()`);
      await run("typeof redraw==='undefined'?dirty=true:redraw=true");await after();
    };
    const switchLanguage=async lang=>{
      await run("document.getElementById('lang').click()");
      await after();
      assert.equal(await run('document.documentElement.lang'),lang);
    };
    assert.equal(await run('document.documentElement.lang'),'en');
    assert.equal(await run("el('paint').textContent"),'Paint it blue');
    await snap('grove-en');await measure('groveClassic');
    await mode('real');await snap('grove-real-en');await measure('groveReal');
    await switchLanguage('ja');await snap('grove-real-ja');
    await switchLanguage('en');await mode('classic');
    await switchLanguage('ja');
    assert.equal(await run("document.querySelector('h1').textContent"),'白樺の森の郵便局');
    assert.ok(await run("Array.from(document.querySelectorAll('#tabs>a')).every(a=>a.href.includes('lang=ja'))"));
    await snap('grove-ja');await checkNav();
    const press=(key,on)=>call('Input.dispatchKeyEvent',{type:on?'keyDown':'keyUp',key});
    const walkForward=async(level=true)=>{
      const from=await run('walk.view(0)');
      await press('w',true);
      await wait('walk.view(0)[2]<'+(from[2]-.15));
      await press('w',false);await after();
      const to=await run('walk.view(0)');
      if(level)assert.equal(from[1],to[1],'movement follows level ground');
      assert.equal(await run('renderer.gl.getError()'),0);
    };
    const exitWalk=async()=>{
      await press('Escape',true);await press('Escape',false);await after();
      assert.ok(await run("!walk.active&&!document.body.classList.contains('walking')"));
    };
    const groveEye=await run('[...eye]');
    await run("el('walk').click()");await mode('real');
    assert.equal(await run("el('walk').textContent"),'俯瞰');
    await snap('walk-forest-ja');await switchLanguage('en');await snap('walk-forest-en');
    assert.ok(await run("Array.from(document.querySelectorAll('#tabs>a')).every(a=>a.href.includes('walk=1'))"));
    await walkForward();await exitWalk();
    assert.deepEqual(await run('eye'),groveEye);
    await mode('classic');await switchLanguage('ja');
    const jpIsland=await run("document.querySelector('#tabs>a:nth-child(2)').href");
    const jpStudy=new URL(await run("document.querySelector('a#painterlyLink').href"));
    assert.equal(jpStudy.pathname,pathToFileURL(resolve('.tmp/pages/painterly.html')).pathname);
    assert.equal(jpStudy.searchParams.get('lang'),'ja');
    await switchLanguage('en');
    const links=await run("Array.from(document.querySelectorAll('#tabs>a'),a=>a.href)");
    assert.equal(links.length,4);
    assert.equal(await run("document.querySelector('.source').href"),"https://github.com/yo4e/LittleL");
    const nearGPU=await run('info.gpuInstances');
    for(const id of ['travel','paint','travel']){
      await run("document.getElementById('"+id+"').click()");
      await after();
      if(id==='paint'){
        assert.ok(await run("info.gpuInstances")<nearGPU);
        await mode('real');
        assert.ok(await run('blue&&distance>60&&world.scene.nodes.length<world.fullCount'));
        await mode('classic');
        await switchLanguage('ja');
        assert.ok(await run("blue&&distance>60&&el('paint').textContent==='ポストを赤く'"));
        await switchLanguage('en');
      }
    }
    assert.ok(await run("world.scene.nodes.some(n=>n.id==='mail/post/body'&&n.mat[0]==='#297cff')"));
    assert.equal(await run('info.gpuInstances'),nearGPU);
    async function checkNav(){
      for(const [width,height] of [[320,640],[390,844],[667,375],[768,1024],[844,390],[1024,768],[1350,854]]){
        await dims(width,height);await after();
        assert.ok(await run(`Array.from(document.querySelectorAll('#tabs>*,#lang,#walk,#mode button,#models:not([hidden]) button')).every(t=>{
          const r=t.getBoundingClientRect();
          return r.left>=0&&r.right<=innerWidth&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('a,button')===t;
        })`),'Pages navigation at '+width+'×'+height);
      }
      await dims(1350,854);
    }
    await checkNav();
    // The study has a separate renderer and keeps its camera across comparisons.
    await call('Page.navigate',{url:jpStudy.href});
    await wait('document.readyState==="complete"&&!!window.study');
    const studyFrame=async()=>{
      await run('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))');
      assert.equal(await run('study.renderer.gl.getError()'),0);
      assert.ok(await run("document.getElementById('notice').hidden"));
    };
    assert.equal(await run('study.style'),'painterly');
    assert.equal(await run("document.querySelector('[data-mode=form]').textContent"),'造形のみ');
    const home=new URL(await run("document.querySelector('a#homeLink').href"));
    assert.equal(home.pathname.replace(/index\.html$/,''),new URL('./',jpStudy).pathname);
    assert.equal(home.searchParams.get('lang'),'ja');
    await run("document.getElementById('lang').click()");
    assert.equal(await run("document.querySelector('[data-mode=form]').textContent"),'Form only');
    const views=new Set();
    for(const shot of ['post','canopy','birch']){
      await run(`document.querySelector('[data-shot=${shot}]').click()`);
      await studyFrame();
      views.add(await run('JSON.stringify(study.view)'));
    }
    assert.equal(views.size,3);
    const birch=await run('study.view');
    for(const style of ['classic','real','form','painterly']){
      await run(`document.querySelector('[data-mode=${style}]').click()`);
      await studyFrame();
      assert.equal(await run('study.style'),style);
      assert.deepEqual(await run('study.view'),birch);
    }
    await run("document.getElementById('walk').click()");
    await studyFrame();assert.ok(await run('study.walk.active'));
    await run("document.getElementById('walk').click()");
    await studyFrame();assert.deepEqual(await run('study.view'),birch);
    await call('Page.navigate',{url:jpIsland});
    await wait('typeof active!=="undefined"&&active==="harbor"&&!!info');
    assert.equal(await run("$('flight').textContent"),'気球を呼ぶ');
    await checkNav();
    await switchLanguage('en');
    await measure('islandClassic');await mode('real');await measure('islandReal');
    assert.equal(await run('world.scene.bytes'),4473);
    assert.equal(await run('renderer.render(world.scene,clock,view,[662,499])'),'beacon/red');
    await run('redraw=true');await after();
    await snap('harbor-real-en');await switchLanguage('ja');await snap('harbor-real-ja');await switchLanguage('en');
    const model=async name=>{
      const before=await run('JSON.stringify([view,clock,playing,flying,alternate,modes.real])');
      await run(`document.querySelector('#models [data-model=${name}]').click()`);
      await after();
      assert.equal(await run('islandModel'),name);
      assert.equal(await run("document.querySelector('#models [aria-pressed=true]').dataset.model"),name);
      assert.equal(await run('JSON.stringify([view,clock,playing,flying,alternate,modes.real])'),before);
      assert.equal(await run('renderer.gl.getError()'),0);
    };
    const fine=readFileSync('worlds/harbor-detailed.ll','utf8');
    await model('detailed');
    assert.equal(await run('world.source'),fine);
    await snap('harbor-detailed-en');await switchLanguage('ja');await snap('harbor-detailed-ja');
    const orbitBefore=await run('[...view]');
    await click('walk');await after();await snap('walk-pier-ja');
    await switchLanguage('en');await snap('walk-pier-en');await walkForward();
    const walked=await run('[...view]');
    await mode('classic');await model('original');await model('detailed');await mode('real');
    assert.deepEqual(await run('view'),walked);
    await exitWalk();assert.deepEqual(await run('view'),orbitBefore);
    await measure('detailedReal');
    await mode('classic');await measure('detailedClassic');
    await checkNav();
    await run('orbit(45,22,.7);clock=8;redraw=true');
    await click('balloon');await click('transform');await after();
    assert.ok(await run('flying&&alternate'));
    const flight=await run('world.source');
    await model('original');await click('undo');await after();
    assert.equal(await run('world.source'),flight);
    await click('redo');await after();assert.equal(await run('islandModel'),'original');
    await model('detailed');await click('balloon');await click('transform');await after();
    assert.equal(await run('world.source'),fine);
    await run("input.value+=' // draft';input.oninput()");
    assert.ok(await run("Array.from(modelButtons).every(button=>button.disabled)"));
    await run("input.value=backup;input.oninput()");
    await model('original');await mode('real');await click('home');
    assert.equal(await run('world.source'),readFileSync('worlds/harbor.ll','utf8'));
    await click('quality');await after();
    assert.ok(await run('renderer.lite&&!info.reflection&&!info.shadow'));
    await mode('classic');assert.ok(await run('renderer.lite'));await click('quality');await after();
    await click('codeButton');
    await run("Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}})");
    await click('ai');
    assert.ok(await run("window.copied.includes('Little L 1 language reference')&&window.copied.includes('Current state')"));
    await switchLanguage('ja');await click('ai');
    assert.ok(await run("window.copied.includes('言語リファレンス')&&window.copied.includes('現在の状態')"));
    await switchLanguage('en');
    await run("input.value+='\\norb broken #ff8822 1 0 1';input.oninput()");
    await click('apply');
    assert.ok(await run("$('status').textContent.includes('Invalid dimensions.')&&dirty"));
    await switchLanguage('ja');
    assert.ok(await run("$('status').textContent.includes('寸法が不正です')&&dirty"));
    await switchLanguage('en');
    await run("input.value=backup;input.oninput()");
    await click('close');
    await call('Page.navigate',{url:'about:blank'});await wait('location.href==="about:blank"');
    await go(pathToFileURL(resolve('.tmp/pages/studio.html')).href+'?model=detailed&view=pier&render=real&lang=ja');
    await wait('typeof modes!=="undefined"&&modes.real&&!modes.loading');
    assert.equal(await run('world.source'),fine);
    assert.deepEqual(await run('view'),[3.7,1.63,8.5,1.38,1.15,3.16]);
    await snap('pier-detail');await model('original');await click('home');
    assert.deepEqual(await run('view'),await run('world.scene.settings.view'));
    await call('Page.navigate',{url:'about:blank'});await wait('location.href==="about:blank"');
    // One thumb walks while the other pans. Cancelling both must stop movement.
    await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
    await dims(390,844);
    await go(pathToFileURL(resolve('.tmp/pages/studio.html')).href+'?model=detailed&walk=1');
    await after();
    const stick=await run("(()=>{const p=$('walkPad').getBoundingClientRect();return {x:p.x+p.width/2,y:p.y+p.height/2,id:1}})()");
    const touch=(type,...touchPoints)=>call('Input.dispatchTouchEvent',{type,touchPoints});
    const push={...stick,y:stick.y-42},finger={x:240,y:440,id:2};
    await touch('touchStart',stick);await touch('touchMove',push);
    await wait('view[2]<5.81');
    await touch('touchStart',push,finger);await touch('touchMove',push,{...finger,x:186,y:422});
    await wait('view[3]-view[0]>-.16');
    await touch('touchCancel');await after();
    const held=await run('[...view]');await sleep(180);await after();
    assert.deepEqual(await run('view'),held);
    await call('Emulation.setTouchEmulationEnabled',{enabled:false});
    await dims(1350,854);
    await call('Page.navigate',{url:'about:blank'});await wait('location.href==="about:blank"');
    let realURL;
    for(const [i,name] of [[1,'harbor'],[2,'garden'],[3,'sands']]){
      await call('Page.navigate',{url:links[i]});
      await wait('typeof active!=="undefined"&&active==="'+name+'"&&!!info');
      assert.equal(await run("$('models').hidden"),name!=='harbor');
      if(i===1){
        await checkNav();
        await mode('real');await click('balloon');await after();assert.ok(await run('flying'));
        const out=mkdtempSync(join(dest,'real-'));
        await call('Page.setDownloadBehavior',{behavior:'allow',downloadPath:out});
        await click('share');
        const realFile=join(out,'harbor-r1.html');
        for(let step=0;step<60&&!existsSync(realFile);step++)await sleep(75);
        const source=readFileSync(realFile,'utf8');
        assert.ok(source.includes('group balloon')&&source.includes('class RealRenderer'));
        assert.equal(source.split(license.trim()).length,2);
        report.realPlayer=Buffer.byteLength(source);
        realURL=pathToFileURL(realFile).href;
        await mode('classic');
        await run("$('toast').hidden=true");await snap('flight-en');
        assert.equal(await run("world.scene.bytes"),5125);
        await switchLanguage('ja');
        assert.ok(await run("flying&&$('flight').textContent==='気球を戻す'"));
        await snap('flight-ja');
        await switchLanguage('en');
        assert.ok(await run("flying&&$('flight').textContent==='Remove balloon'"));
      }
      await click('walk');await after();assert.ok(await run('walk.active'));
      await click('transform');await after();assert.ok(await run('alternate&&walk.active'));
      await walkForward(name!=='sands');
      await click('codeButton');
      assert.ok(await run('!walk.active'));
      await run("input.value+='\\n// preview';input.oninput()");
      const state=()=>run("JSON.stringify([world.snapshot(),input.value,view,tab,chosen,dirty,past,future,clock,playing])");
      const before=await state();
      await mode('real');assert.equal(await state(),before);
      await mode('classic');assert.equal(await state(),before);
      await mode('real');assert.equal(await state(),before);
      await switchLanguage('ja');assert.equal(await state(),before);
      await switchLanguage('en');assert.equal(await state(),before);
      await click('apply');await after();
      assert.ok(await run("world.source.endsWith('// preview')&&$('models').hidden"));
      assert.equal(await run('renderer.gl.getError()'),0);
    }
    await call('Page.navigate',{url:'about:blank'});
    await wait('location.href==="about:blank"');
    await call('Page.navigate',{url:pathToFileURL(resolve('.tmp/pages/flight.html')).href});
    await wait("document.title==='Little L · World'&&document.querySelector('button').textContent==='Play'");
    await run("document.getElementById('walk').click()");
    await wait("document.body.classList.contains('walking')");
    await run("document.getElementById('walk').click()");
    await run("document.getElementById('lang').click()");
    assert.equal(await run("document.querySelector('button').textContent"),'再生');
    await run("document.getElementById('lang').click()");
    assert.equal(await run("document.querySelector('button').textContent"),'Play');
    await call('Page.navigate',{url:'about:blank'});await wait('location.href==="about:blank"');
    await call('Page.navigate',{url:realURL});
    await wait('document.documentElement.dataset.render==="real"');
    await run("document.getElementById('walk').click()");
    await wait("document.body.classList.contains('walking')");
    assert.equal(await run('document.querySelector("p").textContent'),'');
    assert.equal(await run('document.querySelector("canvas").getContext("webgl2").getError()'),0);
    await run("document.querySelector('#mode [data-render=classic]').click()");
    await wait('document.documentElement.dataset.render==="classic"');
    await call('Page.navigate',{url:'about:blank'});await wait('location.href==="about:blank"');
    console.log('Pages preview, Classic/Real switching, exports, bilingual controls, drafts and edits OK');
  }
  await go(pathToFileURL(resolve('dist/index.html')).href);
  report.backend=await run(`(()=>{
    const g=renderer.gl,a=g.getExtension('WEBGL_debug_renderer_info');
    if(!a)return 'not reported';
    const id=g.getParameter(a.UNMASKED_RENDERER_WEBGL);
    return /SwiftShader/i.test(id)?'SwiftShader':/Metal/i.test(id)?'Metal':'Other';
  })()`);
  assert.equal(await run('playing'),false);
  await snap('studio');
  await click('balloon');await after();
  assert.ok(await run('flying&&active==="harbor"'));
  const downloadDir=mkdtempSync(join(dest,'download-'));
  await call('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloadDir});
  await click('share');
  await run("$('toast').hidden=true");await snap('flight');
  await click('transform');await after();
  assert.ok(await run('flying&&alternate'));
  await click('balloon');await after();
  assert.ok(await run('!flying&&alternate'));
  await click('transform');await after();
  assert.ok(await run('!flying&&!alternate&&active==="harbor"'));
  for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x:662,y:354,button:'left',clickCount:2});
  await after();
  report.hit=await run('chosen');
  assert.equal(report.hit,'beacon/red');
  await run("document.getElementById('paint').value='#31c2ba'");
  await click('tint');await snap('selected');
  assert.equal(await run('world.scene.nodes.find(n=>n.id===chosen).mat[0]'),'#31c2ba');
  assert.equal(await run('info.uploaded'),64);
  await click('undo');await after();assert.equal(await run('active'),'harbor');
  await click('redo');await after();assert.ok(await run('world.source.includes("edit beacon/red")'));
  await click('undo');await click('deselect');
  await run("input.value+='\\norb broken #cafe 1 0 1';input.oninput()");
  const rev=await run('world.revision');await click('apply');
  assert.equal(await run('world.revision'),rev);
  assert.ok(await run("$('status').classList.contains('error')"));
  await run('input.value=backup;input.oninput()');
  await click('diffTab');await click('apply');await after();
  assert.ok(await run('alternate'));await click('close');await click('transform');await after();
  await run("document.getElementById('toast').hidden=true");
  await snap('restored');
  await dims(390,844);await click('home');await snap('mobile');
  await dims(1080,760);
  await run("document.getElementById('show').style.visibility='hidden';document.body.classList.add('clean')");
  for(const name of ['harbor','garden','sands']){
    await run('document.querySelector("[data-scene='+name+']").click();home()');
    await after();assert.equal(await run('active'),name);
    report[name]=await run('info');
    await snap(name);
    await click('transform');await after();
    assert.equal(await run('alternate'),true);await snap(name+'-after');
    assert.ok(await run('world.source===variants[active]'));
    await click('transform');await after();await snap(name+'-return');
    assert.ok(readFileSync(join(dest,name+'.png')).equals(readFileSync(join(dest,name+'-return.png'))),'image mismatch '+name);
    console.log(name,'replay OK');
  }
  await click('quality');await after();assert.equal(await run('info.shadow+info.reflection'),0);
  await click('play');await wait('clock>.1');await click('play');
  await after();
  await dims(800,540);await after();
  assert.ok(await run('canvas.width===800&&canvas.height===540'));
  if(process.argv.includes('--timing')){
    report.readbackMs=await run(`(()=>{
      const result={},g=renderer.gl,px=new Uint8Array(4);
      for(const name of Object.keys(presets)){
        const w=new World(presets[name].src);
        for(const lite of [false,true]){
          renderer.lite=lite;
          let times=[];
          for(let i=0;i<23;i++){
            const t=performance.now();renderer.render(w.scene,i/30);
            g.readPixels(410,240,1,1,g.RGBA,g.UNSIGNED_BYTE,px);
            if(i>=3)times.push(performance.now()-t);
          }
          times.sort((a,b)=>a-b);result[name+(lite?'Lite':'')]=[times[9],times[18]].map(x=>+x.toFixed(2));
        }
      }
      return result;
    })()`);
  }
  const saved=join(downloadDir,'harbor-r1.html');
  const file=readFileSync(saved,'utf8');
  assert.ok(!file.includes('const presets=')&&file.includes('group balloon'));
  report.playerBytes=Buffer.byteLength(file);
  assert.equal(file,readFileSync('dist/flight.html','utf8'));
  assert.ok(file.includes(readFileSync('LICENSE','utf8')));
  await call('Page.navigate',{url:pathToFileURL(saved).href});
  await wait('document.title==="Little L · World"&&document.readyState==="complete"&&document.querySelector("nav button").textContent.length>0');
  await run('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))');
  assert.equal(await run('document.querySelector("p").textContent'),'');
  assert.equal(await run('document.querySelector("canvas").getContext("webgl2").getError()'),0);
  const player=await call('Page.captureScreenshot',{format:'png'});
  writeFileSync(join(dest,'player.png'),Buffer.from(player.data,'base64'));
  await dims(1350,854);
  await go(pathToFileURL(resolve('dist/grove.html')).href);
  await wait('typeof recipe!=="undefined"&&!!world.scene');
  const readRange=()=>run(`(()=>{
    const g=renderer.gl;
    g.bindBuffer(g.ARRAY_BUFFER,renderer.buffer);
    const gpu=g.getBufferParameter(g.ARRAY_BUFFER,g.BUFFER_SIZE);
    return {n:world.scene.nodes.length,shapes:info.instances,cpu:info.cpuArrays,gpu,seconds};
  })()`);
  const travel=async()=>{
    await run("el('travel').click()");await after();
  };
  const bytes=name=>readFileSync(join(dest,name+'.png'));
  await snap('grove');
  const near=await readRange();
  await travel();await snap('grove-far');
  const far=await readRange();
  assert.ok(far.n<near.n&&far.cpu<near.cpu&&far.gpu<near.gpu);
  await travel();await snap('grove-return');
  assert.deepEqual(await readRange(),near);
  assert.ok(bytes('grove').equals(bytes('grove-return')));
  await travel();await run('paint();msg.hidden=true');await after();
  assert.deepEqual(await readRange(),far);
  await travel();await snap('grove-blue');
  assert.ok(!bytes('grove').equals(bytes('grove-blue')));
  assert.ok(await run("world.scene.nodes.some(n=>n.id==='mail/post/body'&&n.mat[0]==='#297cff')"));
  await run('paint()');await snap('grove-revert');
  assert.ok(bytes('grove').equals(bytes('grove-revert')));
  report.range={near,far};
  await dims(390,844);
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await call('Page.reload');
  await wait('typeof recipe!=="undefined"&&typeof reduce!=="undefined"&&!reduce&&!!info');
  await wait('seconds>0');await snap('grove-mobile');
  await travel();await wait('!move&&distance===68');
  assert.equal((await readRange()).gpu,far.gpu);
  await travel();await wait('!move&&Math.abs(distance-homeLength)<.001');
  assert.equal((await readRange()).gpu,near.gpu);
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  console.log('Grove unload, restore, remote tint and revert OK',report.range);
  await dims(800,540);
  server=await startLive({source:readFileSync('worlds/harbor.ll','utf8'),html:readFileSync('dist/index.html')});
  // Delay only the first state read and this tab's first write, like a slow connection.
  await call('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
    const get=window.fetch.bind(window),hold=new Set(['/state','/apply']);
    window.fetch=async(url,opts)=>{
      if(hold.delete(url))await new Promise(res=>window.resumeFetch=res);
      return get(url,opts);
    };
  })()`});
  await go(server.url);
  await wait("typeof local!=='undefined'&&local&&typeof window.resumeFetch==='function'");
  assert.ok(await run("!ready&&input.readOnly&&$('file').disabled&&$('save').disabled&&$('apply').disabled"));
  await run('window.resumeFetch()');
  await wait("typeof local!=='undefined'&&local&&connected&&world.revision===0");
  const send=(cmd,input)=>new Promise((ok,reject)=>{
    const cli=spawn(process.execPath,['tools/send.mjs',cmd],{env:{...process.env,LITTLE_L_URL:server.url}});
    let stdout='',stderr='';
    cli.stdout.setEncoding('utf8');cli.stderr.setEncoding('utf8');
    cli.stdout.on('data',x=>stdout+=x);cli.stderr.on('data',x=>stderr+=x);
    cli.on('error',reject);cli.on('close',c=>c?reject(Error(stderr)):ok(JSON.parse(stdout)));cli.stdin.end(input);
  });
  const state=await send('state'),expected=new World(state.source);
  assert.equal(state.revision,0);
  const patch=readFileSync('worlds/harbor.json','utf8');
  expected.apply(JSON.parse(patch));
  const t=performance.now();
  assert.deepEqual(await send('apply',patch),expected.snapshot());
  await wait('world.revision===1');await after();
  report.bridgeMs=Math.round(performance.now()-t);
  assert.equal(await run('world.source'),expected.source);
  await snap('live');
  await assert.rejects(send('apply',patch),/409/);
  assert.deepEqual(await send('state'),expected.snapshot());
  await click('codeButton');await run("input.value+='\\n// local draft';input.oninput()");
  await send('apply',JSON.stringify({base:1,ops:[{op:'add',path:'',code:'orb comet #00ccff .5 .5 .5 at 2 6 0'}]}));
  await wait('world.revision===2');
  assert.ok(await run("dirty&&input.value.endsWith('local draft')"));
  assert.ok(await run("$('share').disabled&&!$('save').disabled&&$('ai').disabled"));
  await click('save');
  const draft=join(downloadDir,'draft-r1.ll');
  for(let i=0;i<60&&!existsSync(draft);i++)await sleep(50);
  assert.equal(readFileSync(draft,'utf8'),await run('input.value'));
  await click('apply');
  assert.ok(await run("working&&input.readOnly&&$('sceneTab').disabled&&$('diffTab').disabled&&$('file').disabled"));
  await run('window.resumeFetch()');await wait('!working');
  assert.ok(await run("!input.readOnly&&dirty&&input.value.endsWith('local draft')"));
  assert.equal((await send('state')).revision,2);
  await run("window.confirm=()=>true");await click('reset');
  assert.ok(await run('!dirty&&base===2&&input.value===world.source'));
  await run("input.value+='\\n// shared';input.oninput()");await click('apply');await wait('world.revision===3');
  assert.ok((await send('state')).source.endsWith('// shared'));
  assert.deepEqual(errors,[]);
  writeFileSync(join(dest,process.argv.includes('--native')?'native.json':'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log('Offline, rendering and live CLI ↔ browser OK. Results in .tmp/');
}finally{
  if(server)await server.close();
  clearTimeout(kill);sid=undefined;
  const timer=setTimeout(()=>child.kill('SIGTERM'),1800);
  if(child.exitCode===null&&child.pid)await call('Browser.close').catch(()=>{});
  await finished;clearTimeout(timer);
  rmSync(profile,{recursive:true,force:true,maxRetries:3});
}
