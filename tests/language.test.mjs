import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile, World, limits} from '../src/language.mjs';

const ll = text => 'little 1\n' + text;
const forms = scene => scene.nodes.filter(n => n.mat);

test('the published scene and patch in the language guide work together', () => {
  const guide = readFileSync(new URL('../docs/language.md', import.meta.url), 'utf8');
  const example = lang => guide.split('```' + lang + '\n')[1].split('```')[0].trim();
  const world = new World(example('text'));
  assert.equal(world.revision, 0);
  assert.equal(forms(world.scene).length, 14);
  assert.equal(forms(world.scene).filter(n => n.kind === 'rod').length, 7);
  const updated = world.apply(JSON.parse(example('json')));
  assert.equal(updated.revision, 1);
  assert.deepEqual(world.snapshot(), updated);
  assert.equal(forms(world.scene).length, 15);
  assert.equal(forms(world.scene).filter(n => n.mat[0] === '#fa6840').length, 7);
  assert.deepEqual(compile(updated.source), world.scene);
});

test('UTF-8, comments, CRLF, empty lines and forward references', () => {
  const source = '// 海岸\r\nlittle 1\r\n\r\nuse a stamp\r\ndef stamp\r\nbox b clay 1 2 3 // 家\r\nend\r\nmat clay #bc8965 matte';
  const scene = compile(source);
  assert.equal(scene.bytes, Buffer.byteLength(source));
  assert.deepEqual(forms(scene).map(n => n.mat[0]), ['#bc8965']);
  assert.deepEqual(forms(scene).map(n => n.a), [[1, 2, 3]]);
  assert.equal(scene.animated, false);
  assert.equal(compile(ll('water 0 #feeaaa')).animated, true);
});

test('invalid syntax, references and dimensions are rejected', () => {
  assert.throws(() => compile('little 2'));
  for (const text of [
    'group missingEnd', 'end', 'group a\nseed 1\nend',
    'group a\nend\ngroup a\nend', 'box 0id #111111 1 1 1',
    'land 1 #aaaaaa\nwater 0 #bbbbbb', 'seed 2147483648', 'sun 1 0 1',
    'view 0 1 0 0 2 0', 'sky #gggggg #112233', 'mat a #aaaaaa mystery',
    'use a unknown', 'orb a unknown 1 1 1', 'def a\nuse self a\nend',
    'def a\nuse b1 b\nend\ndef b\nuse a1 a\nend',
    'orb a #ff0000 -1 1 1', 'box a #aaaaaa 1 0 1', 'rod a #111111 0 .2 2',
    'hoop a #eeeeee 2 2', 'tri a #eeeeee 0 0 0', 'unknown a',
    'row a 2.5 1 0 0\nend', 'ring a 3 0\nend', 'scatter a 4 1 -1\nend',
    'orb a #123456 NaN 2 3', 'box a #aaaaaa (2+3) 1 1', 'box a #ff0000 2~1 1 1',
    'group a scale 1 0 1\nend', 'group a at 0 0 0 at 1 2 3\nend',
    'group a near 0\nend', 'group a sway 2 0\nend', 'group a bob 1 -2\nend',
    'group a spin 99999 0 0\nend', 'group a\n//\x01\nend'
  ]) assert.throws(() => compile(ll(text)), text);
});

test('limits apply to UTF-8 bytes, line count, depth, expansion and composed transforms', () => {
  const prefix = ll('// 海');
  const exact = prefix + 'x'.repeat(limits.bytes - Buffer.byteLength(prefix));
  assert.equal(compile(exact).bytes, limits.bytes);
  assert.throws(() => compile(exact + 'x'));
  assert.throws(() => compile(ll('\n'.repeat(limits.lines))));
  assert.throws(() => compile(ll('group a\n'.repeat(limits.depth + 1) + 'end\n'.repeat(limits.depth + 1))));
  assert.throws(() => compile(ll('ring a ' + (limits.copies + 1) + ' 1\nend')));
  assert.throws(() => compile(ll('ring a 100 1\nring b 100 1\nbox s #ffaabb 1 1 1\nend\nend')));
  assert.throws(() => compile(ll('row a 3 1 0 0\nbox s #ffaabb 1:6000 1 1\nend')));
  assert.throws(() => compile(ll('group a scale 101 1 1\nbox b #112233 1 1 1 scale 100 1 1\nend')));
});

test('deep references cannot borrow a previously checked short path', () => {
  const defs = Array.from({length:12}, (_,i) =>
    'def d' + i + '\n' + (i ? 'use child d' + (i-1) : 'box core #ffffff 1 1 1') + '\nend');
  const short = 'use shallow d5', deep = 'use root d11';
  assert.equal(forms(compile(ll([...defs.slice(0,6), short].join('\n')))).length, 1);
  for (const refs of [[short,deep], [deep,short]]) {
    assert.throws(() => compile(ll([...defs,...refs].join('\n'))));
  }
});

test('tiny periods and degenerate triangles are rejected before rendering', () => {
  const period = '.' + '0'.repeat(310) + '1';
  assert.throws(() => compile(ll('orb a #ffaaaa .5 .5 .5 bob .1 ' + period)));
  assert.throws(() => compile(ll('tri line #ffffff 0 0 0 1 1 1 2 2 2')));
  assert.throws(() => compile(ll('tri dot #ffffff 1 2 3 1 2 3 1 2 3')));
  assert.throws(() => compile(ll('tri tiny #ffffff 0 0 0 .000001 0 0 0 .000001 0')));
  assert.doesNotThrow(() => compile(ll('tri ok #ffffff 0 0 0 .00001 0 0 0 .00001 0')));
});

test('decimal progressions can reach zero without spurious range failures', () => {
  const beads = forms(compile(ll('row line 4 1 0 0\norb bead #ffaa33 1 1 1 at 0.3:-0.1 -0.6:0.2 0\nend')));
  assert.deepEqual(beads[3].at, [0,0,0]);
});

test('nested progressions use the inner copy index through a definition', () => {
  const scene = compile(ll(`def stamp
  rod spike #133557 1 0 1:.5
end
row x 2 4 0 0
  row z 3 0 0 2
    use tower stamp
  end
end`));
  assert.deepEqual(forms(scene).map(n => n.a[2]), [1, 1.5, 2, 1, 1.5, 2]);
  assert.equal(new Set(forms(scene).map(n => n.id)).size, 6);
});

test('random values use stable IDs, not declaration order or previous draw count', () => {
  const a = 'orb a #cc4411 1~2 1 1 at 0 0 0';
  const b = 'row r 5 2 0 0\norb b #ffaa33 1~2 .7~1.2 1 at 0 0~3 0\nend';
  const sample = (seed, code) => forms(compile(ll('seed ' + seed + '\n' + code)))
    .filter(n => n.mat[0] === '#ffaa33').map(n => [n.id, n.a, n.at]);
  const base = sample(5, b);
  assert.equal(new Set(base.map(row => row[1][0])).size, 5);
  assert.deepEqual(sample(5, a + '\n' + b), base);
  assert.deepEqual(sample(5, b + '\n' + a), base);
  assert.notDeepEqual(sample(8, b), base);
});

test('edits resolve paths in sequence, commit once and preserve untargeted properties', () => {
  const world = new World(ll('land 0 #005500\ngroup keep\norb k #778899 1~2 2 3\nend'));
  const kept = forms(world.scene)[0].a;
  world.apply({base: 0, ops: [
    {op: 'set', path: '@ground', code: 'water .5 #113355'},
    {op: 'add', path: '', code: 'group new\nend'},
    {op: 'add', path: 'new', code: 'box b m 2 3 4'},
    {op: 'add', path: '', code: 'mat m #111111 wood'},
    {op: 'set', path: '@mat/m', code: 'mat m #223344 rock'}
  ]});
  assert.equal(world.revision, 1);
  assert.equal(forms(world.scene).length, 2);
  assert.equal(forms(world.scene)[1].mat[0], '#223344');
  assert.deepEqual(world.scene.settings.ground, ['water', .5, '#113355']);
  world.apply({base: 1, ops: [{op:'remove', path:'new'}]});
  assert.equal(world.revision, 2);
  assert.deepEqual(forms(world.scene).map(n => n.a), [kept]);
  assert.equal(world.apply({base:2, source:'little 1'}).revision, 3);
  assert.equal(forms(world.scene).length, 0);
});

test('a failed edit leaves both snapshot and compiled scene intact', () => {
  const world = new World(ll('mat oak #556677 wood\nbox a oak 1 1 1'));
  const before = world.snapshot(), scene = structuredClone(world.scene);
  const remove = {op:'remove', path:'a'};
  assert.throws(() => world.apply({base:1, ops:[remove]}), {code:'CONFLICT'});
  for (const edit of [
    {}, {source:'little 1', ops:[remove]}, {source:'bad'}, {ops:[]},
    {ops:[{op:'set', path:'a', code:'box b oak 1 1 1'}]},
    {ops:[{op:'add', path:'a', code:'box b oak 1 1 1'}]},
    {ops:[{op:'add', path:'', code:'box b oak 1 1 1\nbox c oak 1 1 1'}]},
    {ops:[{op:'remove', path:'@mat/oak'}]},
    {ops:[remove, remove]},
    {ops:Array(limits.ops + 1).fill({op:'set', path:'a', code:'box a oak 2 2 2'})}
  ]) {
    assert.throws(() => world.apply({base:0, ...edit}));
    assert.deepEqual(world.snapshot(), before);
    assert.deepEqual(world.scene, scene);
  }
});
