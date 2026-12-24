import {readFileSync,writeFileSync} from 'node:fs';
import {compile} from '../src/language.mjs';
import {pack} from '../src/pack.mjs';

const [input,output,...extra]=process.argv.slice(2);
if(!input||!output||extra.length)throw Error('Usage: node tools/export.mjs source.ll output.html');
const source=readFileSync(input,'utf8');
compile(source);
const core=readFileSync(new URL('../dist/little-l.mjs',import.meta.url),'utf8')
  .split('export {World,compile,limits,Renderer};')[0].trim();
const html=pack(core,source);
writeFileSync(output,html,{flag:'wx'});
console.log(output,Buffer.byteLength(html),'B');
