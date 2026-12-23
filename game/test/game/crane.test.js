import test from 'node:test';
import assert from 'node:assert/strict';
import { disc } from '../../src/game/course/solids.js';
import { lab, named, run } from '../lab.js';

const deck = { id: 'deck', skin: 'stone', x: 0, top: 0, z: 0, poly: disc(10, 32), depth: 6, seed: 1 };
const set = (at = { x: 5, z: 4 }) => {
  const s = lab({ floor: false, solids: [deck], foes: [{ kind: 'crane', x: 0, y: 0, z: 0 }], start: { x: at.x, y: 0, z: at.z } });
  return { s, crane: s.foes[0] };
};

// Steps out of the ring on the floor, hops the waves, takes the hook.
function play(s, i) {
  const h = s.hero;
  const c = s.foes.find((f) => f.kind === 'crane');
  if (!c) return {};
  const keys = {};
  const wave = s.waves.some((w) => !w.hit && Math.hypot(h.x - w.x, h.z - w.z) > w.r && Math.hypot(h.x - w.x, h.z - w.z) - w.r < 1.5);
  if (wave || h.state === 'air') keys.jumpHeld = true;
  if (wave) keys.jump = true;
  if (c.phase === 'stuck') {
    if (h.state === 'ground') {
      const a = Math.atan2(c.x - h.x, c.z - h.z);
      Object.assign(keys, { x: Math.sin(a) * 0.3, z: Math.cos(a) * 0.3 });
      keys.hand = s.focus === c.grab && i % 6 === 0;
    }
    return keys;
  }
  // Across the floor from it, and one step aside for a peck.
  const away = Math.hypot(c.x, c.z) || 1;
  const side = c.phase === 'wind' && c.p > 0.6 ? 6 : 0;
  const dx = -c.x / away * 3.5 + c.z / away * side - h.x;
  const dz = -c.z / away * 3.5 - c.x / away * side - h.z;
  const l = Math.hypot(dx, dz);
  if (l > 0.3 && !wave) Object.assign(keys, { x: dx / l, z: dz / l });
  return keys;
}

test('three kicks, the two of them in the sky and the boom on the ground', () => {
  const { s, crane } = set();
  const events = run(s, 90, play, () => crane.phase === 'wreck');
  assert.equal(crane.phase, 'wreck');
  assert.equal(named(events, 'hit').length, 3);
  assert.equal(named(events, 'boomDown').length, 1);
  assert.equal(named(events, 'twinkle').length, 1);
  assert.equal(s.boss, null);
  assert.ok(named(events, 'boomDown')[0].at < 60, `it takes ${named(events, 'boomDown')[0].at.toFixed(0)} s`);
});

test('from wherever Pip takes the hook, he reaches the tub', () => {
  for (let n = 0; n < 12; n++) {
    const { s, crane } = set();
    s.hero.inv = 99;
    run(s, 12, () => ({}), () => crane.phase === 'stuck');
    const a = n * Math.PI / 6;
    Object.assign(s.hero, { x: crane.x + Math.sin(a) * 5, z: crane.z + Math.cos(a) * 5, y: 0, vx: 0, vz: 0, yaw: a + Math.PI, state: 'ground' });
    if (Math.hypot(s.hero.x, s.hero.z) > 9.5) continue;
    run(s, 4, (_, i) => ({ hand: s.focus === crane.grab && i % 6 === 0 }), () => crane.kicks > 0);
    assert.equal(crane.kicks, 1, `from ${n * 30} degrees`);
  }
});

test('it tells a second ahead and lets go of the floor again', () => {
  const { s, crane } = set();
  s.hero.inv = 99;
  const events = run(s, 14, () => ({}), () => crane.phase === 'free');
  const wind = named(events, 'wind')[0].at;
  assert.ok(named(events, 'strike')[0].at - wind > 1);
  assert.equal(named(events, 'unstuck').length, 1);
  assert.equal(crane.grab.off, true);
});
