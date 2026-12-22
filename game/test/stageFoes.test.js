import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse } from '../src/stage/course.js';
import { floorAt } from '../src/stage/solids.js';
import { Stage } from '../src/stage/stage.js';
import { NONE, lab, named, run } from './stageLab.js';

const { sin, cos, hypot, abs, PI } = Math;
const course = buildCourse();

// Stands an unbeatable Pip in front of one bully and times every warning:
// from the first sign of a blow to the moment it lands.
function warnings(index, seconds = 9) {
  const s = new Stage(course);
  const foe = s.foes[index];
  const far = { rotor: 3.2, achoo: 6, blockade: 4 }[foe.kind] || 2.6;
  const under = {};
  let spot = null;
  for (let i = 0; i < 16 && !spot; i++) {
    const yaw = foe.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * PI / 8;
    const x = foe.x + sin(yaw) * far;
    const z = foe.z + cos(yaw) * far;
    if (floorAt(s.solids, x, z, foe.y + 0.2, 0.5, 1.5, under) && abs(under.y - foe.y) < 1.3) spot = { x, y: under.y, z };
  }
  if (!spot) return null;
  // Only him. The neighbours can wait.
  s.foes = s.foes.filter((f) => f === foe);
  Object.assign(s.hero, { ...spot, state: 'ground' });
  const out = [];
  let wind = null;
  for (let i = 0; i < seconds * 120; i++) {
    s.hero.hp = 6;
    s.tick(NONE);
    if (s.hero.state !== 'air') Object.assign(s.hero, { x: spot.x, z: spot.z });
    for (const e of s.events) {
      if (e.type === 'wind' && e.kind === foe.kind) wind = s.time;
      if (e.type === 'hurt' && wind !== null) {
        out.push(s.time - wind);
        wind = null;
      }
    }
    s.events.length = 0;
  }
  return out;
}

test('every blow in the valley is announced, and the first of each kind slowest', () => {
  const first = {};
  for (const [i, f] of course.foes.entries()) {
    if (f.line || f.sleep || f.taxi || f.kind === 'bruiser') continue;
    const times = warnings(i);
    if (!times?.length) continue;
    const least = Math.min(...times);
    assert.ok(least > 0.6, `${f.kind} ${i} gives only ${least.toFixed(2)} s`);
    if (!(f.kind in first)) {
      first[f.kind] = times[0];
      assert.ok(times[0] > 0.8, `the first ${f.kind} gives only ${times[0].toFixed(2)} s`);
    }
    assert.ok(times[0] <= first[f.kind] + 0.3, `${f.kind} ${i} should not be slower than the first one`);
  }
  for (const kind of ['boing', 'bonk', 'timber', 'saw', 'blockade', 'achoo', 'walker']) assert.ok(kind in first, `never timed a ${kind}`);
});

test('Bonk guards until he misses, then he is anybody\'s', () => {
  const s = lab({ foes: [{ kind: 'bonk', x: 0, y: 0, z: -3, yaw: 0 }] });
  const [foe] = s.foes;
  run(s, 1, () => NONE, () => foe.phase === 'wind');
  const early = run(s, 0.25, () => ({ hand: true }));
  assert.ok(named(early, 'clink').length > 0, 'a punch bounces off the hammer');
  assert.equal(foe.hp, foe.max);
  // Step aside, let it land, then hit him.
  run(s, 3, () => ({ x: s.hero.x < 4 ? 1 : 0 }), () => foe.phase === 'recover' || foe.phase === 'stuck');
  const late = run(s, 1.4, () => ({ x: s.hero.x > foe.x + 2.4 ? -1 : 0, z: 0, hand: hypot(s.hero.x - foe.x, s.hero.z - foe.z) < 4.5 }));
  assert.ok(named(late, 'hit').length > 0, 'and lands once the hammer is stuck');
});

test('a felled giant stays down while Pip is standing on him', () => {
  const at = course.foes.findIndex((f) => f.kind === 'timber' && f.bridge);
  const s = new Stage(course);
  const giant = s.foes[at];
  const stand = () => ({ x: giant.x + sin(giant.yaw) * 4, z: giant.z + cos(giant.yaw) * 4 });
  // On the near bank, looking up at him.
  const bank = course.frames[1];
  Object.assign(s.hero, { x: bank.x + 60, y: giant.y + 6, z: bank.z - 47.2, state: 'air', hp: 6 });
  run(s, 12, () => NONE, () => giant.phase === 'down');
  assert.equal(giant.phase, 'down');
  Object.assign(s.hero, { ...stand(), y: giant.top(), vx: 0, vy: 0, vz: 0, state: 'ground', hp: 6 });
  run(s, 9);
  assert.equal(giant.phase, 'down');
  assert.ok(s.hero.y > giant.y + 0.3, 'and he is a floor, not a wall');
});

test('three rounds: no single opening ends one and no blow skips one', () => {
  const s = new Stage(course, { from: course.bells.length - 1 });
  const boss = s.foes.find((f) => f.boss);
  const share = boss.max / 3;
  const open = (time = 9) => boss.go('recover', time);
  Object.assign(boss, { awake: true });
  s.startBoss(boss);
  const beat = (dmg) => boss.hit(s, { dmg, yaw: 0, x: boss.x, y: boss.y + 1, z: boss.z });
  boss.go('walk', 9);
  assert.equal(beat(4), 'clink', 'fists up');
  open();
  let taken = 0;
  while (boss.phase === 'recover' && taken < 99) taken += beat(1) === 'hit' ? 1 : 99;
  assert.equal(boss.phase, 'shrug');
  assert.ok(taken < share / 2, `one opening is worth ${taken} of ${share}`);
  assert.equal(boss.round, 1);
  open();
  beat(999);
  assert.equal(boss.round, 2);
  assert.equal(boss.hp, share * 2);
  open();
  beat(999);
  assert.equal(boss.round, 3);
  assert.equal(boss.hp, share);
  open();
  beat(999);
  assert.equal(boss.phase, 'last', 'nobody wins without the last sling');
  assert.equal(s.hero.state, 'sling');
  assert.equal(s.status, 'live');
  const said = [];
  const end = run(s, 12, () => {
    if (s.hint && said.at(-1) !== s.hint.text) said.push(s.hint.text);
    return { hand: true, handHeld: s.hero.state === 'sling' && s.hero.stretch < 1, z: -1 };
  }, () => s.status === 'win');
  assert.deepEqual(said.slice(0, 2), ['Stretch the yarn', 'Let go!']);
  assert.equal(named(end, 'bossKO').length, 1);
  assert.equal(s.status, 'win');
});

test('a knocked-out Pip wakes at the last bell with full hearts', () => {
  const s = new Stage(course, { from: 3 });
  assert.equal(s.hero.hp, s.hero.max);
  const { spawn } = course.bells[3];
  assert.ok(hypot(s.hero.x - spawn.x, s.hero.z - spawn.z) < 0.01);
});
