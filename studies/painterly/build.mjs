// One viewer for the optional Pages study and the standalone local preview.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {World} from '../../src/language.mjs';
import {painted} from './paint.mjs';
const root=new URL('../../',import.meta.url),read=file=>readFileSync(new URL(file,root),'utf8');
const dir=new URL('.local/outputs/Painterly/',root);
const local=name=>read('studies/painterly/'+name);
const encode=obj=>JSON.stringify(obj).replaceAll('<','\\u003c');
export function painterlyHTML({site=false}={}){
  const originalSource=read('worlds/grove.ll'),painterlySource=local('autumn.ll');
  const sample=new World(painterlySource).scene;
  const shots={
    post:sample.settings.view,
    birch:[1.65,1.64,7.65,-2.10,4.05,5.4],
    canopy:[-3.61,1.55,7.23,-2.58,5.36,5.59]
  };
  const core=read('dist/little-l.mjs').split('export {World,compile,limits,Renderer};')[0];
  assert.ok(core.includes('class Renderer')&&!core.includes('export {World,'));
  const real=read('dist/real.js');
  // Supply just the program sources to the Classic renderer via a derived
  // copy of its factory. Avoid changes to the distributed renderer API.
  const render=read('src/renderer.mjs').split('export class Renderer')[1];
  assert.ok(render&&render.includes('pipeline(g,meshVertex,meshFragment)'));
  const shaders=`const PainterlyRenderer=(({meshVertex,meshFragment,envVertex,envFragment})=>class PainterlyRenderer${render})(${encode(painted)});`;
  const brief=local('STYLE.md')+'\n\n---\n\n';
  const refs={ja:read('docs/language.md'),en:read('docs/language.en.md')};
  const bundle=[core,real,shaders,read('studio/site/preference.js'),read('studio/errors-en.js'),read('studio/site/ground.js'),read('studio/site/walk.js'),
    'const shots='+encode(shots)+',originalSource='+encode(originalSource)+',painterlySource='+encode(painterlySource)+',aiBrief='+encode(brief)+',references='+encode(refs)+';'].join('\n');
  assert.ok(!/<\/script/i.test(bundle));
  const template=local('view.html')
    .replace('<html lang="ja">',site?'<html lang="en">':'<html lang="ja">')
    .replace('<!--SITE_HEAD-->',site?'<link rel="icon" href="mark.svg">\n<meta name="description" content="Walk through a painterly autumn grove. Compare the same post office in Classic, Real and Painterly, then edit its Little L source.">':'')
    .replace('<!--HOME_BEGIN-->',site?'<a id="homeLink" href="index.html">':'')
    .replace('<!--HOME_END-->',site?'</a>':'');
  const html=template.replace('/*WALK_CSS*/',()=>read('studio/site/walk.css')).replace('/*BUNDLE*/',()=>bundle);
  assert.ok(html.includes('class PainterlyRenderer'));
  return html;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const html=painterlyHTML();
  mkdirSync(dir,{recursive:true});
  const output=new URL('Painterly.html',dir);
  writeFileSync(output,html);
  console.log(fileURLToPath(output),Buffer.byteLength(html),'B');
}
