import {readFileSync as read,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const get=path=>read(path,'utf8').trim();
const parts=['language','space','shaders','renderer'].map(name=>get('src/'+name+'.mjs')
  .replace(/^import .*;$/gm,'').replace(/^export /gm,''));
const code=parts.join('\n\n')+'\n';
const engine=code+'export {World,compile,limits,Renderer};\n';
const sample={};
for(const name of ['harbor','garden','sands']){
  if(!existsSync('worlds/'+name+'.ll'))continue;
  const src=get('worlds/'+name+'.ll'),file='worlds/'+name+'.json';
  sample[name]={src,change:existsSync(file)?JSON.parse(get(file)):null};
}
const encode=v=>JSON.stringify(v).replaceAll('<','\\u003c');
const js='"use strict";\n'+code+'\nconst manual='+encode(get('docs/language.md'))+';\nconst presets='+encode(sample)+';\n'+get('studio/app.js');
const page=get('studio/page.html').replace('/*BUNDLE*/',()=>js)+'\n';
mkdirSync('dist',{recursive:true});
for(const [path,file] of [['little-l.mjs',engine],['index.html',page]]){
  writeFileSync('dist/'+path,file);
  console.log(path,Buffer.byteLength(file),'B / gzip -9',gzipSync(file,{level:9}).length,'B');
}
