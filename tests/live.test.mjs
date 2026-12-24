import test from 'node:test';
import assert from 'node:assert/strict';
import {request} from 'node:http';
import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {startLive} from '../tools/live.mjs';

const html = '<!doctype html><title>Little L</title>';
const patch = {base: 0, ops: [{op: 'add', path: '', code: 'orb a #ffccaa 1 1 1'}]};

async function open(t) {
  const live = await startLive({source: 'little 1', html});
  t.after(live.close);
  const {origin, hash} = new URL(live.url);
  assert.match(live.url, /^http:\/\/127\.0\.0\.1:\d+\/#[a-f0-9]{64}$/);
  const auth = {Authorization: 'Bearer ' + hash.slice(1)};
  const get = (path, headers = auth) => fetch(origin + path, {headers});
  const post = (data, extra = {}) => fetch(origin + '/apply', {
    method: 'POST', headers: {...auth, 'Content-Type': 'application/json', ...extra},
    body: typeof data === 'string' ? data : JSON.stringify(data)
  });
  return {get, post, auth, origin, url: live.url};
}

async function rejected(response, status) {
  assert.equal(response.status, status);
  assert.equal(response.headers.has('access-control-allow-origin'), false);
  const problem = await response.json();
  assert.equal(typeof problem.error, 'string');
  assert.ok(problem.code);
}

test('studio exposes only its HTML and authenticated local requests', async t => {
  const {get, post, auth, origin} = await open(t);
  const root = await get('/', {});
  assert.equal(root.headers.get('cache-control'), 'no-store');
  assert.equal(await root.text(), html);
  await rejected(await get('/tools/live.mjs'), 404);
  await rejected(await get('/state?token=anything'), 404);
  await rejected(await get('/apply'), 405);
  await rejected(await get('/state', {}), 401);
  await rejected(await post(patch, {Authorization: 'Bearer ' + '0'.repeat(64)}), 401);
  await rejected(await post(patch, {Origin: 'null'}), 403);
  await rejected(await get('/state', {...auth, Origin: 'https://example.invalid'}), 403);
  const status = await new Promise((ok, fail) => {
    request(origin + '/state', {headers: {...auth, Host: 'example.invalid'}}, res => {
      res.resume();
      ok(res.statusCode);
    }).on('error', fail).end();
  });
  assert.equal(status, 403);
  const first = await get('/state', {...auth, Origin: origin});
  assert.equal((await first.json()).revision, 0);
});

test('invalid requests leave the world unchanged, including failed transactions', async t => {
  const {get, post} = await open(t);
  const before = await (await get('/state')).json();
  await rejected(await post(patch, {'Content-Type': 'text/plain'}), 415);
  await rejected(await post('{'), 400);
  await rejected(await post(null), 400);
  await rejected(await post('x'.repeat(256 * 1024 + 1)), 413);
  await rejected(await post({base: 0, ops: [...patch.ops, {op: 'remove', path: 'missing'}]}), 400);
  assert.deepEqual(await (await get('/state')).json(), before);
});

test('two writers at one base revision commit exactly once', async t => {
  const {get, post, origin} = await open(t);
  const results = await Promise.all([post(patch, {Origin: origin}), post(patch, {Origin: origin})]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  const snapshot = await results.find(r => r.ok).json();
  assert.equal(snapshot.revision, 1);
  assert.match(snapshot.source, /orb a #ffccaa/);
  assert.deepEqual(await (await get('/state')).json(), snapshot);
  await rejected(results.find(r => !r.ok), 409);
  const next = await (await post({base: 1, source: 'little 1\nseed 7'})).json();
  assert.equal(next.revision, 2);
  assert.match(next.source, /seed 7/);
});

function cli(url, command, stdin = '') {
  const file = fileURLToPath(new URL('../tools/send.mjs', import.meta.url));
  return new Promise(resolve => {
    const child = execFile(process.execPath, [file, command],
      {env: {LITTLE_L_URL: url}, timeout: 12_000},
      (error, stdout, stderr) => resolve({error, stdout, stderr}));
    child.stdin.end(stdin);
  });
}

test('CLI reads, applies, reports conflicts and refuses non-local destinations', async t => {
  const {url} = await open(t);
  const result = await cli(url, 'state');
  assert.ifError(result.error);
  assert.equal(JSON.parse(result.stdout).revision, 0);
  const edit = await cli(url, 'apply', JSON.stringify(patch));
  assert.ifError(edit.error);
  assert.equal(JSON.parse(edit.stdout).revision, 1);
  const again = await cli(url, 'apply', JSON.stringify(patch));
  assert.ok(again.error);
  assert.match(again.stderr, /409/);
  assert.equal((await cli(url, 'source')).stdout, JSON.parse(edit.stdout).source);
  const invalid = await cli(url.replace('127.0.0.1', 'example.invalid'), 'state');
  assert.ok(invalid.error);
  assert.match(invalid.stderr, /LITTLE_L_URL/);
  assert.ok(!invalid.stderr.includes(new URL(url).hash.slice(1)));
});

test('a reader can wait for a new revision without retransmitting a scene',async t=>{
  const {get,post,auth}=await open(t);
  const pending=get('/state',{...auth,'X-Little-L-After':'0'});
  assert.equal((await post(patch)).status,200);
  const snapshot=await (await pending).json();
  assert.equal(snapshot.revision,1);
  assert.deepEqual(await (await get('/state',{...auth,'X-Little-L-After':'0'})).json(),snapshot);
});

test('CLI prompt carries grammar and snapshot, never the bearer token',async t=>{
  const {url}=await open(t);
  const {stdout,error}=await cli(url,'prompt');
  assert.ifError(error);
  assert.match(stdout,/Little L 1/);
  assert.ok(stdout.includes('"revision":0'));
  assert.ok(stdout.includes('"source":"little 1"'));
  assert.ok(!stdout.includes(new URL(url).hash.slice(1)));
});
