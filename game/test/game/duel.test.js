import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIsles } from '../../src/modes/isles/course.js';
import { fly, Pilot } from '../../src/pilot/pilot.js';
import { Stage } from '../../src/game/stage.js';
import { lab, named, run } from '../lab.js';

const set = () => {
  const s = lab({ foes: [{ kind: 'queen', x: 0, y: 0, z: -4, yaw: 0, sight: 10, duel: true }], start: { x: 0, y: 0, z: 4 } });
  return { s, q: s.foes[0] };
};

// Steps out of lanes, hops rings, punches carriers, claps the wind if he can,
// and pulls whatever hangs loose.
const player = (claps) => (s, i) => {
  const h = s.hero;
  const q = s.foes.find((f) => f.kind === 'queen');
  if (!q || q.phase === 'leave') return {};
  const wave = s.waves.some((w) => !w.hit && Math.hypot(h.x - w.x, h.z - w.z) > w.r && Math.hypot(h.x - w.x, h.z - w.z) - w.r < 1.5);
  if (wave || h.state === 'air') return { jump: wave, jumpHeld: true };
  const a = Math.atan2(q.x - h.x, q.z - h.z);
  const on = { x: Math.sin(a), z: Math.cos(a) };
  if (q.fight.open) return { x: on.x * 0.4, z: on.z * 0.4, hand: s.focus === q.grab && i % 8 === 0 };
  if (q.phase === 'pant') return { ...on, hand: q.gap(h) < 4 && i % 10 === 0 };
  const { act, front } = q.fight;
  if (claps && act === 'gust' && ['wind', 'gust'].includes(q.phase)) return { clap: q.phase === 'gust' && q.gap(h) - front < 1.4 };
  if ((q.phase === 'wind' && q.p > 0.35) || q.phase === 'gust') {
    const side = Math.sign((h.x - q.x) * Math.cos(q.yaw) - (h.z - q.z) * Math.sin(q.yaw)) || 1;
    return { x: Math.cos(q.yaw) * side, z: -Math.sin(q.yaw) * side };
  }
  return {};
};

for (const claps of [true, false]) {
  test(`three boxes and off she goes, ${claps ? 'with' : 'without'} a clap`, () => {
    const { s, q } = set();
    const events = run(s, 120, player(claps), () => q.dead);
    assert.ok(q.dead, `still ${q.phase} with ${q.fight.lost} gone`);
    assert.deepEqual(named(events, 'hairOff').map((e) => e.power), [1, 2, 3]);
    for (const type of ['entrance', 'bossKO', 'squeak', 'shoeOff', 'twinkle', 'queenDown']) assert.equal(named(events, type).length, 1, type);
    assert.ok((s.hero.hits || 0) <= 2, `hit ${s.hero.hits} times`);
    assert.equal(s.boss, null);
    const time = named(events, 'queenDown')[0].at;
    assert.ok(time > 25 && time < 90, `it takes ${time.toFixed(0)} s`);
  });
}

test('up on their heads nobody reaches her, but a carrier can be punched', () => {
  const { s, q } = set();
  run(s, 6, () => ({}), () => q.phase === 'stroll');
  q.fight.lost = 1;
  q.fight.step = 0;
  run(s, 12, () => {
    s.hero.hp = 6;
    return {};
  }, () => q.phase === 'pant');
  assert.equal(q.phase, 'pant');
  assert.ok(q.ghost && q.y > 1);
  const [one] = q.fight.crew;
  assert.equal(one.hit(s, { dmg: 1, kind: 'punch', yaw: 0, x: one.x, y: 1, z: one.z }), 'hit');
  run(s, 0.1);
  assert.equal(q.phase, 'dizzy');
  assert.equal(q.y, 0);
});

test('every blow is announced, and she never leaves her floor', () => {
  const { s, q } = set();
  let far = 0;
  const events = run(s, 70, () => {
    s.hero.hp = 6;
    if (q.fight.lost < 2 && q.phase === 'dizzy' && q.p > 0.5) q.fight.pluck();
    if (q.phase === 'pant') q.fight.crew[0]?.hit(s, { dmg: 1, kind: 'punch', yaw: 0, x: 0, y: 0, z: 0 });
    far = Math.max(far, Math.hypot(q.x - q.home.x, q.z - q.home.z));
  });
  const winds = named(events, 'wind').filter((e) => e.who === 'queen');
  const strikes = named(events, 'strike').filter((e) => e.who === 'queen');
  assert.ok(strikes.length > 5);
  strikes.forEach((e, i) => assert.ok(e.at - winds[i].at > 0.95));
  assert.ok(far <= 9.6, `${far.toFixed(1)} m out`);
});

test('fists only make her look down on him', () => {
  const { s, q } = set();
  run(s, 6, () => ({}), () => q.phase === 'stroll');
  assert.equal(q.hit(s, { dmg: 3, kind: 'punch', yaw: 0, x: 0, y: 0, z: 0 }), 'clink');
});

test('without a duel she stays the lady on the balcony', () => {
  const s = lab({ foes: [{ kind: 'queen', x: 0, y: 0, z: -5, yaw: 0 }], start: { x: 0, y: 0, z: 3 } });
  const events = run(s, 20);
  assert.equal(named(events, 'strike').length, 0);
  assert.equal(s.hero.hits || 0, 0);
});

test('on her peak in Crash Isles the pilot sends her home', () => {
  const course = buildIsles();
  const from = course.bells.findIndex((b) => b.name === 'peak');
  const s = new Stage(course, { from });
  class Peak extends Pilot {
    constructor(stage, o) {
      super(stage, { ...o, from });
    }
  }
  fly(s, { Script: Peak, limit: 120 });
  assert.equal(s.status, 'win');
  assert.ok((s.hero.hits || 0) <= 1 && !s.hero.falls);
});
