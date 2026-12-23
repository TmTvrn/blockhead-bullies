import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRing, postAngles, postHeight } from '../../src/view/fortress/ring.js';

const { PI, sin, cos, abs, hypot } = Math;

test('a post stands on each side of the way in and none due south', () => {
  for (const [n, gap] of [
    [20, 1.1],
    [16, 0.8],
    [24, 1.4],
  ]) {
    const at = postAngles(n, gap);
    assert.equal(at.length, n);
    for (const side of [-1, 1]) assert.ok(at.some((a) => abs(a - side * gap) < 1e-9));
    assert.ok(at.every((a) => abs(a) > 0.1));
    assert.ok(at.every((a) => postHeight(a) <= 1.15 && postHeight(a) >= 0.75));
  }
});

test('only the way in moves, and buried it stays under the grass', () => {
  const gap = 1.1,
    r = 12.75,
    { root } = makeRing({ r, gap }),
    g = root.children[0].geometry,
    p = g.attributes.position,
    a = g.attributes.aux;
  assert.equal(root.children.length, 1);
  let opens = 0;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      inGap = abs(Math.atan2(x, z)) < gap - 0.03;
    assert.ok(y <= 1.15 && Math.abs(hypot(x, z) - r) < 0.5);
    if (inGap) assert.equal(a.getW(i), 1);
    if (abs(Math.atan2(x, z)) > gap + 0.03) assert.equal(a.getW(i), 0);
    if (a.getW(i)) {
      opens++;
      assert.ok(y - (a.getY(i) + 0.45) < -0.2, 'sticks out by ' + (y - a.getY(i) - 0.25));
    }
  }
  assert.ok(opens > 500);
});

test('pose and bump keep to their uniforms', () => {
  const ring = makeRing();
  ring.root.position.set(0, 72.2, -534.8);
  ring.pose(2, 3);
  for (let i = 0; i < 9; i++) ring.bump(12, -534.8 + sin(i) * cos(PI * i), 5);
  ring.bump(0, -534.8);
  ring.dispose();
});
