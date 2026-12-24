import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const cwd=fileURLToPath(new URL('../',import.meta.url));
const read=path=>readFileSync(join(cwd,path),'utf8');
const notice=read('LICENSE').trim();
function check(file){
  assert.equal(file.split(notice).length,2,'one complete MIT notice');
}

test('every offline build carries the MIT notice inside the engine',()=>{
  assert.equal(JSON.parse(read('package.json')).license,'MIT');
  assert.ok(notice.startsWith('MIT License'));
  for(const file of ['little-l.mjs','index.html','grove.html','flight.html'])check(read('dist/'+file));
  const core=read('dist/index.html').split('<script id="littleCore">')[1].split('</script>')[0];
  check(core);
});

test('exported HTML keeps the engine license and the original world',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'little-l-license-'));
  try{
    const path=join(tmp,'world.html');
    execFileSync(process.execPath,['tools/export.mjs','worlds/garden.ll',path],{cwd});
    const file=readFileSync(path,'utf8');
    check(file);
    assert.ok(file.includes(JSON.stringify(read('worlds/garden.ll'))));
  }finally{rmSync(tmp,{recursive:true,force:true})}
});
