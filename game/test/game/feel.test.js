import test from 'node:test';
import assert from 'node:assert/strict';
import { MITT, PIP } from '../../src/game/tuning.js';
import { block, lab, named, run } from '../lab.js';

const north = { z: -1 };

test('one jump clears 2 m and a hand-up clears 3.7 m', () => {
  const peak = (press) => {
    const s = lab();
    run(s, 0.2);
    let top = 0;
    run(s, 2, (o, i) => { top = Math.max(top, o.hero.y); return press(o, i); });
    return top;
  };
  const one = peak((s, i) => ({ jump: i === 0, jumpHeld: true }));
  const two = peak((s, i) => ({ jump: i === 0 || (i > 20 && s.hero.vy < 0.4 && !s.hero.spent), jumpHeld: true }));
  const tap = peak((s, i) => ({ jump: i === 0, jumpHeld: i < 6 }));
  assert.ok(one > 2 && one < 2.3, `one jump: ${one}`);
  assert.ok(two > 3.7 && two < 4.1, `with a hand-up: ${two}`);
  assert.ok(tap < one * 0.72, `a tap should be a small hop: ${tap}`);
});

test('gaps in the course fit his legs: 6 m running, 10 m with a hand-up', () => {
  const reach = (up) => {
    const s = lab();
    run(s, 0.6, () => north);
    const from = s.hero.z;
    run(s, 3, (o, i) => ({ ...north, jump: i === 0 || (up && i > 20 && o.hero.vy < 0.4 && !o.hero.spent), jumpHeld: true }), (o) => o.hero.state === 'ground' && o.hero.z < from - 2);
    return from - s.hero.z;
  };
  const one = reach(false);
  const two = reach(true);
  assert.ok(one > 5.9 && one < 6.9, `one jump: ${one}`);
  assert.ok(two > 9.8 && two < 11, `with a hand-up: ${two}`);
});

test('late and early presses still count', () => {
  const late = lab({ floor: false, solids: [block(0, 0, 0, 8, 8)] });
  let left = null;
  run(late, 2, (s, i) => {
    if (left === null && !s.hero.floor && i > 10) left = i;
    return { ...north, jump: left !== null && i === left + Math.round(PIP.coyote * 120) - 3, jumpHeld: true };
  }, (s) => s.hero.vy > 5);
  assert.ok(late.hero.vy > 5, 'a jump just after the edge works');

  const early = lab();
  run(early, 0.1);
  run(early, 0.5, (s, i) => ({ jump: i === 0, jumpHeld: true }));
  run(early, 3, (s) => ({ jump: s.hero.vy < 0 && s.hero.y < 0.7 && s.hero.y > 0.3, jumpHeld: true }), (s) => s.hero.vy > 8);
  assert.ok(early.hero.vy > 8, 'a jump just before landing works');
});

test('his hands catch a ledge that his feet miss', () => {
  const climb = (top) => {
    const s = lab({ solids: [block(0, top, -7, 8, 6)] });
    run(s, 0.1);
    const events = run(s, 4, (o, i) => ({ ...north, jump: i === 0 || (o.hero.state === 'hang' && o.hero.age > 0.1), jumpHeld: true }), (o) => o.hero.state === 'ground' && o.hero.y > top - 0.1);
    return { y: s.hero.y, hung: events.some((e) => e.type === 'ledge') };
  };
  assert.ok(climb(1.5).y > 1.4);
  const three = climb(3);
  assert.ok(three.y > 2.9 && three.hung, 'two steps up is a ledge grab');
  assert.ok(climb(4.5).y < 1, 'three steps up needs a spring');
});

test('left, right, both: four hits in half a second', () => {
  const s = lab({ foes: [{ kind: 'timber', x: 0, y: 0, z: -3.6, yaw: 0, hp: 40, sight: 0 }] });
  run(s, 0.1);
  const [foe] = s.foes;
  foe.flinch = () => {};
  const hp = foe.hp;
  const events = run(s, 0.62, () => ({ ...north, z: -0.2, hand: true }));
  const swings = events.filter((e) => e.type === 'punch' || e.type === 'double').map((e) => e.type);
  assert.deepEqual(swings.slice(0, 3), ['punch', 'punch', 'double']);
  assert.equal(hp - foe.hp >= 4, true, `dealt ${hp - foe.hp}`);
});

test('backing away and punching hits whoever is behind him', () => {
  const s = lab({ foes: [{ kind: 'timber', x: 0, y: 0, z: -2.6, yaw: 0, hp: 40, sight: 0 }] });
  run(s, 0.1);
  const events = run(s, 0.3, () => ({ z: 1, hand: true }));
  assert.ok(named(events, 'hit').length > 0);
});

test('punches stop short of a bully on the far side of the lawn', () => {
  const s = lab({ foes: [{ kind: 'timber', x: 0, y: 0, z: -MITT.range - 2.4, yaw: 0, hp: 40, sight: 0 }] });
  run(s, 0.1);
  assert.equal(named(run(s, 0.8, () => ({ hand: true })), 'hit').length, 0);
});

test('a clap catches a hammer and pays it back in one punch', () => {
  const s = lab({ foes: [{ kind: 'bonk', x: 0, y: 0, z: -2.2, yaw: 0, hp: 20 }] });
  const [foe] = s.foes;
  let clapped = false;
  const events = run(s, 6, () => {
    const now = foe.phase === 'strike' && !clapped;
    clapped ||= now;
    return { clap: now };
  }, (o) => (o.hero.catches || 0) > 0);
  assert.equal(named(events, 'catch').length, 1);
  assert.equal(named(events, 'hurt').length, 0);
  assert.equal(foe.phase, 'stun');
  assert.ok(s.hero.charged > 0);
  const { hp } = foe;
  run(s, 0.8, (o, i) => ({ hand: i > 20 }), () => foe.hp < hp);
  assert.equal(hp - foe.hp, 4);
  assert.equal(s.hero.charged, 0);
});

test('a caught cube is the prize, so it does not charge his mitts as well', () => {
  const s = lab({ foes: [{ kind: 'achoo', x: 0, y: 0, z: -9, yaw: 0, sight: 14 }] });
  const [foe] = s.foes;
  const events = run(s, 8, (o) => ({ clap: o.shots.some((b) => b.owner === 'foe' && Math.hypot(b.x - o.hero.x, b.z - o.hero.z) < 2.6) }), (o) => !!o.hero.carry);
  assert.equal(s.hero.carry?.kind, 'cube');
  assert.equal(s.hero.charged, 0);
  assert.equal(named(events, 'hurt').length, 0);
  run(s, 0.4);
  run(s, 1.5, () => ({ z: -0.3, hand: true }), () => foe.dead);
  assert.ok(foe.dead, 'one cube returned to sender');
});

test('clapping at nothing leaves him open for a moment', () => {
  const s = lab();
  run(s, 0.1);
  const events = run(s, 1, () => ({ clap: true }));
  const claps = named(events, 'clap');
  assert.ok(claps.length <= 3, `${claps.length} claps in a second`);
});

test('the same buttons always give the same journey', () => {
  const trip = () => {
    const s = lab({ foes: [{ kind: 'bonk', x: 2, y: 0, z: -5, yaw: 0 }, { kind: 'boing', x: -2, y: 0, z: -7, yaw: 0 }] });
    run(s, 6, (o, i) => ({ x: Math.sin(i / 50), z: -Math.cos(i / 70), jump: i % 97 === 0, jumpHeld: i % 97 < 30, hand: i % 31 === 0, clap: i % 111 === 0 }));
    return JSON.stringify([s.hero.x, s.hero.y, s.hero.z, s.hero.hp, s.foes.map((f) => [f.x, f.z, f.hp, f.phase])]);
  };
  assert.equal(trip(), trip());
});
