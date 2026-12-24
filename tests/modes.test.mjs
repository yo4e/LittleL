import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {setImmediate} from 'node:timers/promises';

const source = readFileSync(new URL('../studio/site/modes.js', import.meta.url), 'utf8');

class Classic {
  render(scene) { return scene }
  dispose() { this.disposed = true }
}
class Real extends Classic {}

// Drive the actual site controller with manual script completion and no GPU.
function fixture() {
  const scripts = [], window = {}, canvas = new EventTarget();
  const location = new URL('https://example.test/studio.html?world=garden&lang=ja');
  const link = {href: 'https://example.test/?lang=ja'};
  const element = () => ({setAttribute(key, value) { this[key] = String(value) }, remove() {}});
  const classic = element(), real = element(), note = element();
  canvas.parentElement = {append() {}};
  const document = {
    documentElement: {dataset: {}, lang: 'ja'},
    createElement: tag => tag === 'script' ? element() : {...element(), children: [classic, real, note]},
    head: {append(script) { scripts.push(script) }},
    querySelectorAll: () => [link]
  };
  const renderModes = runInNewContext(source + '\nrenderModes', {
    document, window, URL, location, Renderer: Classic, MutationObserver: class {observe() {}},
    history: {replaceState(_, title, url) { location.href = url }},
    setTimeout() {}, clearTimeout() {}, console: {warn() {}}
  });
  let active = new Classic();
  const modes = renderModes(canvas, () => active, next => { active = next });
  function complete(type = Real) {
    window.LittleLReal = type;
    scripts.at(-1).onload();
  }
  return {modes, canvas, classic, real, scripts, location, link, complete, current: () => active};
}

test('Real loads on demand and a late response cannot override Classic', async () => {
  const f = fixture(), original = f.current();
  assert.equal(f.scripts.length, 0);
  const pending = f.real.onclick();
  assert.equal(f.scripts[0].src, 'real.js');
  await f.classic.onclick();
  f.complete();
  await pending;
  assert.equal(f.current(), original);
  assert.equal(f.modes.loading, false);
  assert.equal(f.location.searchParams.has('render'), false);
  original.lite = true;
  await f.real.onclick();
  assert.equal(f.scripts.length, 1);
  const real = f.current();
  assert.ok(real instanceof Real && real.lite && original.disposed);
  assert.equal(new URL(f.link.href).searchParams.get('render'), 'real');
  await f.classic.onclick();
  assert.ok(real.disposed && f.current().lite);
  assert.equal(f.location.search, '?world=garden&lang=ja');
});

test('a failed script can be retried and WebGL restoration keeps the selected mode', async () => {
  const f = fixture();
  const attempt = f.real.onclick();
  f.scripts[0].onerror();
  await attempt;
  assert.equal(f.modes.real, false);
  assert.equal(f.real.disabled, false);
  const retry = f.real.onclick();
  assert.equal(f.scripts.length, 2);
  f.complete();
  await retry;
  const before = f.current();
  assert.ok(before instanceof Real);
  const loss = new Event('webglcontextlost', {cancelable: true});
  f.canvas.dispatchEvent(loss);
  assert.ok(loss.defaultPrevented);
  assert.ok(f.modes.lost && f.real.disabled);
  f.canvas.dispatchEvent(new Event('webglcontextrestored'));
  await setImmediate();
  assert.ok(f.modes.real && !f.modes.lost && f.current() instanceof Real);
  assert.notEqual(f.current(), before);
  assert.equal(f.scripts.length, 2);
});

test('Real initialization and drawing failures leave the same scene usable in Classic', async () => {
  for (const bad of [
    class {constructor() { throw Error('compile') }},
    class extends Classic {render() { throw Error('draw') }}
  ]) {
    const f = fixture(), scene = {};
    const attempt = f.real.onclick();
    f.complete(bad);
    await attempt;
    const candidate = f.current();
    assert.equal(f.modes.render(scene), scene);
    if (candidate instanceof bad) assert.ok(candidate.disposed);
    assert.equal(f.current().constructor, Classic);
    assert.equal(f.classic['aria-pressed'], 'true');
    assert.equal(f.location.searchParams.has('render'), false);
  }
});
