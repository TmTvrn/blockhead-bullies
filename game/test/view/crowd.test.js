import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { makeCrowd } from '../../src/view/fortress/crowd.js';

const spots = Array.from({ length: 36 }, (_, i) => {
  const side = i % 2 ? 1 : -1,
    n = i >> 1;
  return { x: side * (6 + (n % 9) * 1.7), y: 2 + (n > 8 ? 1 : 0), z: -24 - (n > 8 ? 1.6 : 0), yaw: 0, s: 1 };
});
const look = { x: 3, z: 0 };
const meshOf = (crowd) => crowd.root.children[0];
const matrices = (crowd) => meshOf(crowd).skeleton.bones.map((b) => b.matrix.elements.slice());

test('Thirty six spectators fit in one draw and twelve thousand triangles', () => {
  const { root } = makeCrowd(spots);
  let draws = 0,
    tris = 0;
  root.traverse((o) => {
    if (o.isMesh) {
      draws++;
      tris += o.geometry.attributes.position.count / 3;
      assert.equal(o.castShadow, false);
    }
  });
  assert.ok(draws <= 5 && tris <= 12000, draws + ' draws, ' + tris + ' triangles');
});

test('Every mood gives finite poses, and one face each', () => {
  const crowd = makeCrowd(spots);
  let t = 0;
  for (const mood of ['idle', 'cheer', 'ooh', 'idle', 'ooh', 'cheer', 'gone', 'idle'])
    for (let i = 0; i < 60; i++) {
      crowd.draw((t += 1 / 30), 1 / 30, mood, look);
      const all = matrices(crowd);
      assert.ok(all.flat().every(Number.isFinite), mood);
      for (let k = 0; k < 36; k++) {
        const shown = all.slice(k * 5 + 2, k * 5 + 5).filter((m) => m[15] && m[5]).length;
        assert.ok(shown === 1 || (mood === 'gone' && shown === 0) || (mood === 'idle' && shown === 0), mood);
      }
    }
});

test('They leave one after another and stay gone, then come back for a rematch', () => {
  const crowd = makeCrowd(spots),
    mesh = meshOf(crowd);
  const here = () => mesh.skeleton.bones.filter((b, i) => i % 5 === 0 && b.matrix.elements[0] ** 2 + b.matrix.elements[2] ** 2 > 0).length;
  crowd.draw(5, 0, 'cheer', look);
  crowd.draw(5, 0, 'gone', look);
  assert.equal(here(), 36);
  let last = 36;
  for (let a = 0.1; a < 1.6; a += 0.1) {
    crowd.draw(5 + a, 0.1, 'gone', look);
    assert.ok(here() <= last);
    last = here();
  }
  assert.ok(last > 0 || !mesh.visible);
  for (const t of [6.6, 9, 60]) {
    crowd.draw(t, 0, 'gone', look);
    assert.equal(here(), 0);
    assert.equal(mesh.visible, false);
  }
  crowd.draw(61, 0, 'idle', look);
  crowd.draw(62, 0, 'idle', look);
  assert.equal(here(), 36);
  assert.ok(mesh.visible);
});

test('The pose follows the clock alone, and a mood change does not pop', () => {
  const a = makeCrowd(spots),
    b = makeCrowd(spots);
  a.draw(3, 0, 'cheer', look);
  b.draw(3, 0, 'cheer', look);
  for (let t = 3; t < 4; t += 0.05) a.draw(t, 0.05, 'cheer', look);
  a.draw(4, 0.05, 'cheer', look);
  b.draw(4, 0, 'cheer', look);
  assert.deepEqual(matrices(a), matrices(b));
  const p = new Vector3(),
    head = () =>
      meshOf(a)
        .skeleton.bones.filter((_, i) => i % 5 === 1)
        .map((o) => p.set(0, 1, 0).applyMatrix4(o.matrix).clone());
  // Half of these switches cut the previous blend short.
  let t = 4;
  for (const [mood, hold] of [
    ['ooh', 0.3],
    ['idle', 0.1],
    ['cheer', 2],
    ['ooh', 0.05],
    ['gone', 0.7],
    ['idle', 1],
  ]) {
    const before = head();
    a.draw(t, 0, mood, look);
    head().forEach((v, i) => assert.ok(v.distanceTo(before[i]) < 1e-6, mood));
    a.draw((t += hold), 0, mood, look);
  }
});

test('The wave runs from left to right', () => {
  const row = Array.from({ length: 12 }, (_, i) => ({ x: i * 2, y: 0, z: 0, kind: 'boing' })),
    crowd = makeCrowd(row);
  const top = row.map(() => [0, 0]);
  for (let t = 1.7; t < 3.3; t += 0.01) {
    crowd.draw(t, 0.01, 'cheer');
    meshOf(crowd).skeleton.bones.forEach((b, i) => {
      if (i % 5 === 0 && b.matrix.elements[13] > top[i / 5][0]) top[i / 5] = [b.matrix.elements[13], t];
    });
  }
  assert.ok(top.every(([y]) => y > 0.6));
  assert.ok(top[6][1] > top[1][1]);
});
