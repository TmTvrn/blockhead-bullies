import test from 'node:test';
import assert from 'node:assert/strict';
import { block, lab, named, run } from './stageLab.js';

// A road to the east with a hole in it, and a lawn after the end.
const road = [block(0, 0, 0, 60, 7), block(60, -2, 0, 50, 7), block(105, -2, 0, 30, 12)];
const set = (more = {}) => {
  const s = lab({
    floor: false, solids: road, hums: [{ id: 'hum0', kind: 'hum', x: 0, y: 0, z: 0, held: 'net' }],
    foes: [{ kind: 'muncher', x: -28, y: 0, z: 0, to: 85, track: [[25, 0], [36, -2]], hums: ['hum0'], ...more }, { kind: 'boing', x: 14, y: 0, z: 2, yaw: 0, sight: 1 }],
    start: { x: -14, y: 0, z: 0 },
  });
  return { s, it: s.foes[0] };
};
// Runs, and jumps where the road stops.
const flee = (s) => {
  const { hero: h } = s;
  const gap = [29, 84].some((x) => h.x > x - 1.6 && h.x < x + 0.6);
  return { x: h.x < 104 ? 1 : 0, jump: gap && h.state === 'ground', jumpHeld: h.state === 'air' };
};

test('whoever keeps running is never touched, and in the end the road is over', () => {
  const { s, it } = set();
  let near = 99;
  const events = run(s, 60, () => {
    if (it.phase === 'walk' && s.hero.x < 84) near = Math.min(near, s.hero.x - it.x);
    return it.awake && it.phase !== 'roar' ? flee(s) : {};
  }, () => it.dead);
  assert.ok(it.dead);
  assert.equal(s.hero.hits || 0, 0);
  assert.ok(s.hero.y > -3, 'he is standing when it looks at him');
  assert.ok(near > 3, `as close as ${near.toFixed(1)} m`);
  for (const type of ['muncherDown', 'bossKO']) assert.equal(named(events, type).length, 1);
  assert.ok(named(events, 'munch').length > 20);
  assert.ok(s.hums.list[0].free);
  assert.ok(s.foes.find((f) => f.kind === 'boing')?.dead ?? true, 'it does not stop for its own people');
});

test('whoever stands still has time, gets bitten once and lands in front of it', () => {
  const { s, it } = set();
  const events = run(s, 30, () => ({}), () => (s.hero.hits || 0) > 0);
  assert.equal(s.hero.hits, 1);
  assert.ok(named(events, 'hurt')[0].at - named(events, 'entrance')[0].at > 4, 'time to understand');
  const at = s.hero.x;
  run(s, 1);
  assert.ok(s.hero.x > at + 1 && s.hero.x > it.x);
});

test('it never pushes anybody off the end of the road', () => {
  const { s, it } = set();
  run(s, 60, () => {
    s.hero.hp = 6;
    return s.hero.x < 81 && it.phase !== 'roar' && it.awake ? flee(s) : {};
  });
  assert.ok(it.x <= 85 - 9 + 0.01);
  assert.ok(s.hero.y > -3);
});
