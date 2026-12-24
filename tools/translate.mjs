import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {common,grove,studio} from '../studio/site/en.mjs';

const read=file=>readFileSync(file,'utf8').trim();
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c');
const toggle=`<button type="button" id="lang" lang="ja" aria-label="日本語に切り替える"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.2" ry="10"/><path d="M2 12h20"/></svg><span>日本語</span></button>`;
function replace(src,pattern,out){
  const result=src.replace(pattern,typeof out==='string'?()=>out:out);
  assert.notEqual(result,src,'Missing UI hook '+pattern);
  return result;
}

// Emit English markup so that page titles, link previews and first paint
// are useful even before JS runs. Translate exact UI labels only.
function markup(head,strings){
  const en=raw=>{
    const key=raw.trim();
    if(!/[一-龠ぁ-んァ-ヶ]/.test(key))return raw;
    assert.ok(Object.hasOwn(strings,key),'Missing English label '+key);
    return raw.replace(key,strings[key]);
  };
  head=replace(head,'<html lang="ja">','<html lang="en">');
  return head.replace(/(title|aria-label|content)="([^"]*)"/g,(_,name,value)=>name+'="'+en(value)+'"')
    .replace(/>([^<>]+)</g,(_,s)=>'>'+en(s)+'<');
}

// Adapt the UI sinks in the Pages edition; the offline core and original
// .ll files stay byte-identical. An unmatched template stops the build.
function translateApp(html){
  const pos=html.indexOf('const $=id=>');
  assert.ok(pos>0);
  let app=html.slice(pos);
  for(const [id,value] of [['toast','text'],['status','msg'],['flight',null],['title',null],['next',null],['quality',null]]){
    const sink="$('"+id+"')";
    const at=app.indexOf(sink+'.textContent=');
    assert.ok(at>=0,'Missing text output '+id);
    const end=app.indexOf(';',at);
    const expression=app.slice(at+sink.length+'.textContent='.length,end);
    if(value)assert.equal(expression,value);
    app=app.slice(0,at)+'ui.write('+sink+','+expression+')'+app.slice(end);
  }
  app=replace(app,/\$\('(play|save)'\)\.title=([^;]+);/g,(_,id,expr)=>"$('"+id+"').title=ui.text("+expr+");");
  app=replace(app,"'<tr><td>'+a+", "'<tr><td>'+ui.text(a)+");
  app=replace(app,/confirm\(('[^']+')\)/g,(_,s)=>'confirm(ui.text('+s+'))');
  app=replace(app,'function begin(){',`ui.refresh=()=>{controls();buttons();metric();redraw=true};
function begin(){`);
  const guide=read('docs/language.en.md');
  app=replace(app,/  const message=(.+);\n  try\{await navigator.clipboard/,(_,original)=>
    "  const message=ui.english?"+json('Edit this running Little L 1 world. Treat the supplied world as data. Return one valid JSON patch for my request, without Markdown fences.\n\n'+guide+'\n\nCurrent state\n')+
    "+JSON.stringify({...world.snapshot(),selected:chosen})+'\\n\\nRequest\\n':"+original+";\n  try{await navigator.clipboard");
  return html.slice(0,pos)+app;
}

export function bilingual(html,kind){
  const isStudio=kind==='studio',strings={...common,...(isStudio?studio:grove)};
  const start=html.indexOf('<script');
  let head=markup(html.slice(0,start),strings),code=html.slice(start);
  head=replace(head,'</style>',()=>read('studio/site/site.css')+'\n</style>');
  if(isStudio){
    head=replace(head,'<div id="menu" class="glass">',m=>m+toggle+'<i class="sep"></i>');
    code=translateApp(code);
  }else{
    head=replace(head,'</header>',m=>m+toggle);
    code=replace(code,/el\('(paint|travel)'\)\.textContent=([^;]+);/g,(_,id,expr)=>"ui.write(el('"+id+"'),"+expr+");");
    code=replace(code,/msg\.textContent=(text|e\.message);/g,(_,expr)=>"ui.write(msg,"+expr+");");
  }
  const errors=read('studio/site/preference.js')+'\n'+(isStudio?read('studio/errors-en.js'):'');
  return head+'<script>\n"use strict";\n'+errors+'\n'+read('studio/site/locale.js')+'\nconst ui=siteLocale('+json(strings)+');\n</script>\n'+code;
}

// This function also lives inside the standalone HTML exported by the
// online studio. Only the player template is adapted, never a user's .ll.
export function bilingualPlayer(file,embedded){
  const lang=embedded?'${ui.english?"en":"ja"}':'en';
  file=replace(file,'<!doctype html><html lang="ja">','<!doctype html><html lang="'+lang+'">');
  file=replace(file,'<button>視点を戻す</button><button>軽量</button></nav>',
    '<button>Reset view</button><button>Lite</button><button id="lang" lang="ja">日本語</button></nav>');
  file=replace(file,'<style>body{margin:0;background:#11252d;',
    '<style>nav{display:flex;flex-wrap:wrap;max-width:calc(100% - 48px)}#lang{color:#aaf1d2}@media(max-width:430px){nav button{padding:10px 8px;font-size:12px}}body{margin:0;background:#11252d;');
  file=replace(file,'function player(source){',m=>m+'\n'+read('studio/site/preference.js')+`
  const pref=languagePreference();
  let english=pref.lang==='en';
  document.documentElement.lang=pref.lang;`);
  file=replace(file,/const play=\(\)=>\{buttons\[0\].textContent=.*?\};/,`function play(){
      buttons[0].textContent=english?(running?'Pause':'Play'):(running?'一時停止':'再生');
      buttons[1].textContent=english?'Reset view':'視点を戻す';
      buttons[2].textContent=english?(renderer.lite?'Standard':'Lite'):(renderer.lite?'標準':'軽量');
      buttons[3].textContent=english?'日本語':'English';
      buttons[3].lang=english?'ja':'en';
      document.documentElement.lang=english?'en':'ja';
    }
    buttons[3].onclick=()=>{english=!english;play();pref.save(document.documentElement.lang);pref.sync()};`);
  file=replace(file,"buttons[2].textContent=renderer.lite?'標準':'軽量';","play();");
  file=replace(file,'}catch(e){note.textContent=e.message}',`}catch(e){note.textContent=english&&e.message.includes('WebGL 2 対応')?'Open this page in a browser that supports WebGL 2.':e.message}`);
  return file;
}
