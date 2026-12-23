import test from 'node:test';
import assert from 'node:assert/strict';
import { buildValley } from '../../src/modes/valley/course.js';
import { floorAt } from '../../src/game/course/solids.js';
import { Stage } from '../../src/game/stage.js';
import { MITT } from '../../src/game/tuning.js';

const { hypot, abs } = Math;
const course = buildValley();
const fresh = () => new Stage(course);

test('nothing in the course is lost in space', () => {
  const walk = (o, path) => {
    for (const [k, v] of Object.entries(o || {})) {
      if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path}.${k} is ${v}`);
      else if (v && typeof v === 'object') walk(v, `${path}.${k}`);
    }
  };
  walk(course, 'course');
  assert.equal(course.shooters.length, 3);
  assert.ok(course.marbles.length > 100);
  assert.ok(course.bells.length >= 10);
});

test('he always wakes up on solid ground, and nobody is standing there', () => {
  const s = fresh();
  const out = {};
  for (const [i, spawn] of [course.start, ...course.bells.map((b) => b.spawn)].entries()) {
    assert.ok(floorAt(s.solids, spawn.x, spawn.z, spawn.y + 0.1, 0.3, 0.3, out), `bell ${i - 1} hangs over nothing`);
    assert.ok(abs(out.y - spawn.y) < 0.12, `bell ${i - 1} is ${spawn.y - out.y} m off the ground`);
    for (const f of s.foes) {
      if (f.line || f.sleep || f.taxi || abs(f.y - spawn.y) > 3) continue;
      const d = hypot(f.x - spawn.x, f.z - spawn.z);
      assert.ok(d > f.r + 1.6, `${f.kind} is ${d.toFixed(1)} m from bell ${i - 1}`);
    }
  }
});

// These fly, hang or come up from below.
const AFLOAT = new Set(['imp', 'thud', 'muncher', 'airship']);

test('bullies start with their feet on something', () => {
  const s = fresh();
  const out = {};
  const cast = new Set(s.hums.scenes.flatMap((o) => o.foes));
  for (const [i, f] of s.foes.entries()) {
    if (cast.has(f) || AFLOAT.has(f.kind) || f.taxi || f.line) continue;
    assert.ok(floorAt(s.solids, f.x, f.z, f.y + 0.1, 0.1, 0.4, out, f.solid), `${f.kind} ${i} has no floor`);
    assert.ok(abs(out.y - f.y) < 0.4, `${f.kind} ${i} floats ${(f.y - out.y).toFixed(2)} m`);
  }
});

test('every marble can be touched', () => {
  const s = fresh();
  for (const [x, y, z] of course.marbles) {
    const buried = s.solids.some((o) => o.skin !== 'none' && o.on !== false && o.contains?.(x, z) && y < o.top - 0.1 && y > o.top - o.depth);
    assert.ok(!buried, `buried at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`);
  }
});

test('bells ring in the order he meets them and never far apart', () => {
  const s = fresh();
  const along = [course.start, ...course.bells.map((b) => b.spawn)].map((p) => s.rail.find ? s.rail.find(p.x, p.y, p.z).s : null);
  if (along[0] === null) return;
  for (let i = 1; i < along.length; i++) {
    assert.ok(along[i] > along[i - 1], `bell ${i - 1} comes before the one ahead of it`);
    assert.ok(along[i] - along[i - 1] < 110, `${(along[i] - along[i - 1]).toFixed(0)} m to bell ${i - 1}`);
  }
});

test('grips can be reached from the ground before them', () => {
  const s = fresh();
  for (const g of course.grips) {
    const near = s.solids.some((o) => o.skin !== 'none' && hypot(Math.max(0, abs(o.x - g.x) - 8), Math.max(0, abs(o.z - g.z) - 8)) < MITT.grip && g.y - o.top < 9 && g.y - o.top > -2);
    assert.ok(near, `grip at ${g.x.toFixed(0)}, ${g.z.toFixed(0)} has nothing under it`);
  }
});
