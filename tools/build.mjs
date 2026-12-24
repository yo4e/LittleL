import {World} from '../src/language.mjs';
import {pack} from '../src/pack.mjs';
import {bundleReal} from './build-real.mjs';
import {readFileSync as read,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const get=path=>read(path,'utf8').trim();
const parts=['language','space','shaders','renderer'].map(name=>get('src/'+name+'.mjs')
  .replace(/^import .*;$/gm,'').replace(/^export /gm,''));
// Keep the notice inside the shared core so CLI and browser HTML exports retain it.
const notice='/*!\n'+get('LICENSE')+'\n*/\n';
const code=notice+parts.join('\n\n')+'\n';
const engine=code+'export {World,compile,limits,Renderer};\n';
const sample={};
for(const name of ['harbor','garden','sands']){
  const src=read('worlds/'+name+'.ll','utf8'),file='worlds/'+name+'.json';
  sample[name]={src,change:JSON.parse(get(file))};
  new World(src).apply(sample[name].change);
}
sample.harbor.flight=JSON.parse(get('worlds/balloon.json'));
const flight=new World(sample.harbor.src);
flight.apply(sample.harbor.flight);
const encode=v=>JSON.stringify(v).replaceAll('<','\\u003c');
const js='"use strict";\n'+code+'</script><script>\n"use strict";\n'+get('src/pack.mjs').replace(/^export /gm,'')+'\nconst manual='+encode(get('docs/language.md'))+';\nconst presets='+encode(sample)+';\n'+get('studio/app.js');
const page=get('studio/page.html').replace('/*BUNDLE*/',()=>js)+'\n';
const recipe=read('worlds/grove.ll','utf8');
new World(recipe);
const adapter=get('src/range.mjs').replace(/^import .*;$/gm,'').replace(/^export /gm,'');
const grove=get('studio/grove.html').replace('/*BUNDLE*/',()=>code+adapter+'\nconst recipe='+encode(recipe)+';\n'+get('studio/grove.js'))+'\n';
mkdirSync('dist',{recursive:true});
for(const [path,file] of [['little-l.mjs',engine],['index.html',page],['flight.html',pack(code.trim(),flight.source)],['grove.html',grove]]){
  writeFileSync('dist/'+path,file);
  console.log(path,Buffer.byteLength(file),'B / gzip -9',gzipSync(file,{level:9}).length,'B');
}
writeFileSync('dist/real.js',bundleReal());
