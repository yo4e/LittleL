// Static Pages edition. Keep the measured offline files and the live CLI separate.
import './build.mjs';
import {painterlyHTML} from '../studies/painterly/build.mjs';
import {walking,walkingPlayer} from './walk.mjs';
import {compareModels} from './models.mjs';
import {bilingual,bilingualPlayer} from './translate.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const out='.tmp/pages';
mkdirSync(out,{recursive:true});
function write(name,html){
  writeFileSync(out+'/'+name,html);
  console.log('Pages',name,Buffer.byteLength(html),'B');
}
function inject(html,tag,value){
  assert.equal(html.split(tag).length,2,'Expected one '+tag);
  return html.replace(tag,()=>value);
}

const git='https://github.com/yo4e/LittleL';
const mark=`<a class="source" href="${git}" target="_blank" rel="noopener noreferrer" title="GitHubでソースを読む（別タブ）">Little L<sup>↗</sup></a>`;
const common=`
.source{color:inherit;text-decoration:none}.source sup{font:14px system-ui;margin-left:4px;vertical-align:top}
.source:hover,.source:focus-visible{color:#bdfbdf}
#tabs a{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:38px;border-radius:24px;color:inherit;text-decoration:none;font:560 13px system-ui;white-space:nowrap;padding:0 17px}
#tabs a:hover{background:#ffffff20}
#tabs a[aria-current]{background:#fffbee;color:#10222b}
#tabs a::before{content:'';background:var(--dot);border-radius:50%;width:9px;height:9px}
#tabs a:focus-visible{outline:2px solid #88ffdc}
@media(max-width:1100px){#tabs a{padding:0 12px}}
@media(max-width:620px){
 #tabs a,#tabs button{height:34px;gap:5px;padding:0 9px;font-size:12px}
}
@media(max-width:370px){
 #tabs a,#tabs button{padding:0 7px;font-size:11px}
 #tabs a::before,#tabs i{width:6px;height:6px}
}
@media(max-width:330px){#tabs a,#tabs button{padding:0 6px;gap:3px}}
`;
const logo=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#12383a"/><path d="M9 8h8v23l22-5v8L9 41" fill="#fffae8"/><path d="M31 4Q30 15 20 16Q30 17 31 28Q32 17 42 16Q32 15 31 4" fill="#9aefcb"/></svg>`;
const intro=`<link rel="icon" href="mark.svg">
<meta name="theme-color" content="#12383a">
<meta name="description" content="小さな言葉でできた、動く世界。白樺の森の郵便局、灯台の島、空中庭園、砂漠の時計をブラウザで体験できます。">
<noscript>Little L を動かすには JavaScript と WebGL 2 が必要です。</noscript>`;
function page(file,style){
  let html=readFileSync('dist/'+file,'utf8');
  const boundary=html.indexOf('<script');
  assert.ok(boundary>0);
  let head=inject(html.slice(0,boundary),'</title>','</title>\n'+intro.replace(/<noscript>.*/,''));
  head=inject(head,'</style>',style+common+'</style>\n'+intro.slice(intro.indexOf('<noscript>')));
  html=head+html.slice(boundary);
  return inject(html,'<strong>Little L</strong>','<strong>'+mark+'</strong>');
}
const forest=`<a style="--dot:#53b697" href="./">森の郵便局</a>`;
const links=`<nav id="tabs" aria-label="世界を選ぶ">
${forest.replace('<a ','<a aria-current="page" ')}
<a style="--dot:#e47653" href="studio.html">灯台の島</a>
<a style="--dot:#cb82cb" href="studio.html?world=garden">空中庭園</a>
<a style="--dot:#d69c4d" href="studio.html?world=sands">砂漠の時計</a>
</nav>`;
let grove=page('grove.html',`
#tabs{display:flex;align-items:center;gap:1px;position:absolute;top:22px;left:50%;transform:translateX(-50%);margin:0;padding:4px;border-radius:30px;z-index:2;background:#0a212bd4;backdrop-filter:blur(15px);border:1px solid #ffffff33}
footer p{margin:6px 0 0;font-weight:550;font-size:13px;text-shadow:0 1px 4px #052a2a}
footer{pointer-events:none}
#studyRow{display:flex;align-items:center;gap:12px}
#painterlyLink{display:inline-flex;align-items:center;gap:6px;pointer-events:auto;text-decoration:none;
 padding:6px 11px;border-radius:18px;color:#ffe1a3;background:#112b31dd;border:1px solid #ffe1a355;
 font:600 12px/1.5 system-ui;letter-spacing:0;white-space:nowrap;text-shadow:none}
#painterlyLink::after{content:'→';font-size:15px;line-height:1}
#painterlyLink:hover,#painterlyLink:focus-visible{background:#ffdf99;color:#202f2a}
@media(max-width:420px){#studyRow{gap:8px}#studyRow small{letter-spacing:1px}#painterlyLink{font-size:11px;padding:6px 9px}}
@media(max-height:540px){
 body:not(.walking)>footer{display:block;left:12px;bottom:16px;right:auto}
 footer :is(h1,p,small){display:none}
}
@media(max-height:540px) and (max-width:760px){body:not(.walking)>footer{bottom:124px}}
@media(max-height:370px) and (max-width:760px){body:not(.walking)>footer{bottom:99px}}

body:after{background:linear-gradient(#10273260,transparent 22%,transparent 59%,#061f25cd)}
@media(max-width:970px){
 #tabs{top:133px}output{top:195px}
}
@media(max-width:760px){
 #tabs{top:116px}output{top:172px}footer p{font-size:12px}
}
@media(max-height:540px){
 #tabs{top:10px;left:10px;transform:none}header{display:none}
 #tabs a{padding:0 8px;font-size:12px}aside{top:65px;width:174px;padding:9px;font-size:11px}
 aside b{font-size:11px}output{top:120px;left:12px;transform:none;min-width:0;width:235px}
}
@media(max-width:355px){header svg{display:none}aside{width:170px}}
`);
grove=inject(grove,'</header>','</header>\n'+links);
// Keep the optional comparison alongside this world's caption. Its code loads only on navigation.
const studyLabel='<small>01　 /　 DISTANCE &amp; MEMORY</small>';
grove=inject(grove,studyLabel,`<div id="studyRow">${studyLabel}<a id="painterlyLink" href="painterly.html">Painterly で比較</a></div>`);
grove=inject(grove,'</h1>','</h1><p>遠ざかってから、ポストを青くして戻ってみよう。</p>');
grove=inject(grove,'<aside>', '<aside title="対象の配列と GPU バッファの公称値です。追加領域は Real の描画用データで、影・反射・画面や端末の総メモリは含みません。">');
grove=inject(grove,'<nav><button id="travel">','<nav aria-label="距離と色を変える"><button id="travel">');
grove=inject(grove,'</aside>', '<div id="targetsRow" hidden>追加領域 <b id="targets"></b></div></aside>');
let studio=page('index.html',`
@container stage (max-width:880px){
 #tabs a,#tabs button{padding:0 10px}
}
@container stage (max-width:620px){
 #tabs a,#tabs button{height:34px;font-size:12px;padding:0 8px;gap:5px}
}
@media(max-height:515px) and (max-width:640px){#tabs{top:60px}}
`);
studio=inject(studio,'形状と影、水面用の配列・バッファの公称値です。','主な配列とバッファの公称値です。');
studio=inject(studio,'<h3>作例を書き換える</h3>',`<h3>地面を歩く</h3>
<p>「歩く」で地上に降ります。WASD で移動、ドラッグで見回し、Shift で早歩き。上下の矢印で前後に進み、左右の矢印で方向を変え、Q と E で下と上を見ます。タッチ画面では左のスティックで歩き、別の指で見回せます。「俯瞰」か Esc で元の視点に戻ります。</p>
<h3>描画を切り替える</h3>
<p>Classic と Real で、同じ世界を見比べられます。Real は初めて選んだときに読み込みます。一時停止して切り替えると、同じ瞬間で比べられます。Real で HTML を保存すると両方が入ります。</p>
<h3>作例を書き換える</h3>`);
const opening='<nav id="tabs" class="glass" aria-label="作例">';
studio=inject(studio,opening,opening+forest);
studio=compareModels(studio,inject);
studio=inject(studio,"function begin(){",`document.querySelector('#tabs a').onclick=e=>{
  if((dirty||!active)&&!confirm('保存していない編集は消えます。森の郵便局に移りますか？'))e.preventDefault();
};
function begin(){`);
write('index.html',walking(bilingual(grove,'grove'),false,inject));
studio=bilingualPlayer(bilingual(studio,'studio'),true);
studio=walking(studio,true,inject);
write('studio.html',walkingPlayer(studio,true,inject));
write('flight.html',walkingPlayer(bilingualPlayer(readFileSync('dist/flight.html','utf8'),false),false,inject));
write('painterly.html',painterlyHTML({site:true}));
write('real.js',readFileSync('dist/real.js','utf8'));
write('mark.svg',logo);
write('LICENSE',readFileSync('LICENSE','utf8'));
write('.nojekyll','');
