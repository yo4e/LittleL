// Additive renderer. Keep the measured Classic module and single-file builds intact.
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
export function bundleReal(){
  const get=name=>read(name).trim();
  const list=['space',...['common','environment','geometry','materials','plants','gpu','finish','renderer'].map(x=>'real/'+x)];
  const parts=list.map(name=>get('src/'+name+'.mjs').replace(/^import .*;$/gm,'').replace(/^export /gm,''));
  const source=`/*!\n${get('LICENSE')}\n*/\n;(function installReal(host){\n"use strict";\n${parts.join('\n\n')}\n
host.LittleLReal=RealRenderer;
host.LittleLRealSource=';('+installReal.toString()+')(globalThis);';
})(globalThis);\n`;
  assert.ok(!/<\/script/i.test(source),'Standalone player must be safe to embed');
  const core=Buffer.from(read('dist/little-l.mjs'));
  const bytes=core.length+Buffer.byteLength(source);
  assert.ok(bytes<=320000,'Classic plus Real exceeded 320,000 uncompressed bytes');
  console.log('Classic + Real',bytes,'B / gzip -9 (separate)',gzipSync(core,{level:9}).length+gzipSync(source,{level:9}).length,'B');
  return source;
}
