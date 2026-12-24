import test from 'node:test';
import assert from 'node:assert/strict';
import {compile, World} from '../src/language.mjs';
import {Batch, camera, dot, len} from '../src/space.mjs';

const scene = code => new Batch(compile('little 1\n' + code));
const look = z => camera([0,0,z], [0,0,0]);

// Test the submitted frame, not the inactive tail reserved by the renderer.
function frame(batch, cam = look(10), time = 0, height = 720) {
  const stats = batch.update(time, cam, height, 1.6);
  const active = batch.stream.slice(0, stats.used / Float32Array.BYTES_PER_ELEMENT);
  assert.equal(active.byteLength, stats.used);
  assert.ok(active.every(Number.isFinite));
  return {stats, active};
}

// The renderer consumes 4 vec4 attributes per instance. Translation is the last column.
function origins({stats, active}) {
  assert.equal(active.length, stats.instances * 16);
  return Array.from({length: stats.instances}, (_, i) => [...active.slice(i*16+12, i*16+15)]);
}

function close(actual, expected) {
  assert.equal(actual.length, expected.length);
  actual.forEach((value,i) => assert.ok(Math.abs(value - expected[i]) < 1e-5,
    'expected ' + expected.join(', ') + ', got ' + actual.join(', ')));
}

test('right-handed camera produces an orthonormal view basis', () => {
  close(look(5).r, [1,0,0]);
  close(look(5).u, [0,1,0]);
  close(look(5).f, [0,0,-1]);
  const {f,r,u} = camera([7, 11, 3], [1, 2, 3]);
  close([len(f),len(r),len(u),dot(f,r),dot(f,u),dot(r,u)], [1,1,1,0,0,0]);
});

test('all five shapes produce finite geometry, an empty world submits nothing', () => {
  const batch = scene(`box a #e8c695 4 2 3
orb b #335599 1 2 1
rod c #997766 1 0 3
hoop d #556677 2 .5
tri e #11dd88 0 0 0 1 0 0 0 1 0`);
  const {stats} = frame(batch);
  assert.equal(stats.instances, 5);
  assert.equal(stats.visible, 5);
  assert.equal(stats.used, 5 * 64);
  const empty = frame(scene(''));
  assert.equal(empty.stats.instances, 0);
  assert.equal(empty.stats.triangles, 0);
  assert.equal(empty.stats.used, 0);
});

test('a nested shape is scaled, rotated around Z, X, Y and translated', () => {
  const batch = scene(`group parent at 4 5 6 rot 90 90 90 scale 2 3 4
  group child at 1 2 3
    box block #ffffff 2 2 2
  end
end`);
  close(origins(frame(batch))[0], [6,-7,12]);
});

test('ring copies face radially outward, rotating their local offsets', () => {
  const batch = scene('ring around 4 2\nbox bead #eeeeee 1 1 1 at 0 0 1\nend');
  close(origins(frame(batch)).flat(), [0,0,3, 3,0,0, 0,0,-3, -3,0,0]);
});

test('a triangle sends its transformed first vertex and both world-space edges', () => {
  const batch = scene('tri paper #ab0102 1 1 0 2 1 0 1 3 0 rot 0 0 90 at 3 4 0 scale 2 3 1');
  const result = frame(batch);
  assert.equal(result.stats.triangles, 1);
  close(origins(result)[0], [0,6,0]);
  close(result.active.slice(0,3), [0,2,0]);
  close(result.active.slice(4,7), [-6,0,0]);
});

test('motion is sampled at absolute time, including children of moving groups', () => {
  const batch = scene('group mast bob 2 4 sway 90 4\norb lamp #fe9035 .5 .5 .5 at 1 0 0\nend');
  close(origins(frame(batch, look(10), 1))[0], [0,3,0]);
  close(origins(frame(batch, look(10), 3))[0], [0,-3,0]);
  close(origins(frame(batch, look(10), 0))[0], [1,0,0]);
  const spin = scene('group planet spin 0 90 0\norb moon #aaaaaa .2 .2 .2 at 0 0 2\nend');
  close(origins(frame(spin, look(10), 1))[0], [2,0,0]);
});

test('near uses world-space distance, includes the boundary and hides descendants', () => {
  const batch = scene(`group parent near 5 at 3 0 0
  group child at -3 0 0
    orb bead #c39e76 1 1 1
  end
end
box sibling #aaaaaa 1 1 1`);
  const before = frame(batch, look(4));
  assert.equal(before.stats.instances, 2); // Parent is exactly 5 m from the eye.
  const far = frame(batch, look(4.01));
  assert.equal(far.stats.instances, 1);
  assert.equal(far.stats.triangles, 12);
  assert.ok(far.stats.used < before.stats.used);
  assert.deepEqual(frame(batch, look(4)), before);
});

test('LOD reduces triangles, while offscreen geometry remains eligible for shadow passes', () => {
  const batch = scene('orb a #ffeedd 1 1 1');
  const near = frame(batch, look(4)), far = frame(batch, look(300));
  assert.ok(far.stats.triangles < near.stats.triangles);
  assert.ok(frame(batch, look(20), 0, 1400).stats.triangles > frame(batch, look(20), 0, 120).stats.triangles);
  const away = frame(batch, camera([0,0,4],[0,0,8]));
  assert.equal(away.stats.visible, 0);
  assert.equal(away.stats.instances, 1);
  assert.deepEqual(frame(batch, look(4)), near);
});

test('seeded detail returns after a detour and recompile, including a saved local edit', () => {
  const world = new World(`little 1
seed 55
group forest near 9
  scatter trees 11 4 3
    rod trunk #bb9966 .12 .05 2~3
  end
end
box mark #ff2200 .4 .4 .4`);
  const cam = look(6);
  const before = frame(new Batch(world.scene), cam);
  world.apply({base:0, ops:[{op:'set', path:'mark', code:'box mark #ff2200 .4 .4 .4 at 2 1 0'}]});
  const saved = world.snapshot();
  const batch = new Batch(world.scene);
  const edited = frame(batch, cam);
  assert.equal(edited.stats.instances, 12);
  assert.notDeepEqual(edited, before);
  // Use colour to select the trunks without assuming a draw order for the two shapes.
  const trunks = ({active}) => Array.from({length:active.length/16},
    (_,i) => active.slice(i*16,(i+1)*16)).filter(packet => packet[7] === 0xbb9966);
  assert.equal(trunks(edited).length, 11);
  assert.deepEqual(trunks(edited), trunks(before));
  assert.equal(frame(batch, look(110)).stats.instances, 1);
  frame(batch, camera([-3,2,4], [0,1,0]));
  assert.deepEqual(frame(batch, cam), edited);
  assert.deepEqual(frame(new Batch(compile(saved.source)), cam), edited);
});
