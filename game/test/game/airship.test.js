import test from 'node:test';
import assert from 'node:assert/strict';
import { disc } from '../../src/game/course/solids.js';
import { lab, named, run } from '../lab.js';

const deck = { id: 'deck', skin: 'stone', x: 0, top: 0, z: 0, poly: disc(11.5, 32), depth: 6, seed: 1 };
const set = (more = {}) => {
  const s = lab({
    floor: false, solids: [deck], hums: [{ id: 'hum0', kind: 'hum', x: 0, y: 0, z: 0, held: 'net' }],
    foes: [{ kind: 'airship', x: 0, y: 0, z: 0, hums: ['hum0'], ...more }], start: { x: 0, y: 0, z: 5 },
  });
  return { s, ship: s.foes[0], hum: s.hums.list[0] };
};

// Over to the dizzy one, up with him, turn round, away with him.
function play(s, i) {
  const h = s.hero;
  const ship = s.foes.find((f) => f.kind === 'airship');
  const press = i % 10 === 0;
  if (!ship || ship.phase === 'haywire') return {};
  if (h.carry) {
    const a = Math.atan2(ship.x - h.x, ship.z - h.z);
    return { x: Math.sin(a) * 0.4, z: Math.cos(a) * 0.4, hand: press && ship.phase === 'hang' && Math.hypot(ship.x - h.x, ship.z - h.z) < 18 };
  }
  const prey = s.foes.find((f) => f.kind === 'boing' && !f.dead && !f.ghost && f.phase === 'stun');
  if (!prey) return {};
  const dx = prey.x - h.x;
  const dz = prey.z - h.z;
  const l = Math.hypot(dx, dz) || 1;
  return { x: dx / l, z: dz / l, hand: press && l < 2.3 };
}

test('three of their own thrown back, and the pig comes down', () => {
  const { s, ship, hum } = set();
  const events = run(s, 90, play, () => ship.dead);
  assert.ok(ship.dead);
  assert.equal(named(events, 'leak').length, 3);
  assert.equal(named(events, 'airshipDown').length, 1);
  assert.equal(s.boss, null);
  assert.ok(hum.free, 'the one in the net goes free');
  assert.ok(named(events, 'airshipDown')[0].at < 60, `it takes ${named(events, 'airshipDown')[0].at.toFixed(0)} s`);
});

test('fists do nothing to tin', () => {
  const { s, ship } = set();
  run(s, 6, () => ({}), () => ship.phase === 'cruise');
  assert.equal(ship.hit(s, { dmg: 3, kind: 'punch', yaw: 0, x: 0, y: 0, z: 0 }), 'clink');
  assert.equal(ship.hp, 3);
});

test('nobody lands on Pip untold, and never more than three at once', () => {
  const { s, ship } = set();
  let most = 0;
  const events = run(s, 45, () => {
    s.hero.hp = 6;
    most = Math.max(most, s.foes.filter((f) => f.kind === 'boing' && !f.dead).length);
  });
  const wind = named(events, 'wind').filter((e) => e.kind === 'airship');
  const out = named(events, 'foeOut');
  assert.ok(out.length >= 3 && wind.length >= out.length);
  out.forEach((e, i) => assert.ok(e.at - wind[i].at > 0.95));
  assert.ok(most <= 3 && !ship.dead);
});

test('the net rides along and cannot be opened from below', () => {
  const { s, ship, hum } = set();
  run(s, 8);
  assert.ok(Math.hypot(hum.x - ship.x, hum.z - ship.z) < 2.5 && hum.hold.off && !hum.free);
});
