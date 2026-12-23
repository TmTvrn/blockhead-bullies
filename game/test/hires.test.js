import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOUT } from '../src/stage/crew/hires.js';
import { lab, named, run } from './stageLab.js';

const meet = (kind, gap, more = []) => {
  const s = lab({ foes: [{ kind, x: 0, y: 0, z: -gap, yaw: 0 }, ...more], start: { x: 0, y: 0, z: 0 } });
  return { s, foe: s.foes[0] };
};
const pulse = (on, i) => on && i % 8 === 0;

test('Oi: standing in front of the horn hurts, and it is told in time', () => {
  const { s } = meet('oi', 5);
  const events = run(s, 6, () => ({}), () => (s.hero.hits || 0) > 0);
  assert.equal(s.hero.hits, 1);
  assert.ok(named(events, 'hurt')[0].at - named(events, 'wind')[0].at > 0.8);
});

test('Oi: whoever stands beside the mark is safe', () => {
  const { s, foe } = meet('oi', 5);
  let drawn = null;
  const events = run(s, 6, () => {
    foe.marks({ lane: (...a) => {
      drawn = a;
    } });
    return { x: foe.phase === 'wind' && foe.p > 0.71 && Math.abs(s.hero.x) < SHOUT.wide / 2 + 0.6 ? 1 : 0 };
  }, () => foe.phase === 'recover');
  assert.equal(drawn[4], SHOUT.reach);
  assert.equal(drawn[5], SHOUT.wide);
  assert.equal(named(events, 'shout').length, 1);
  assert.equal(s.hero.hits || 0, 0);
});

test('Oi: a clap sends it back and stuns everybody near him', () => {
  const { s, foe } = meet('oi', 5, [{ kind: 'boing', x: 3, y: 0, z: -7, yaw: 0 }]);
  const events = run(s, 8, () => ({ clap: foe.phase === 'strike' && foe.gap(s.hero) - foe.front < SHOUT.speed * 0.08 }), () => foe.phase === 'stun');
  assert.equal(foe.phase, 'stun');
  assert.equal(named(events, 'feedback').length, 1);
  assert.equal(s.foes[1].phase, 'stun');
});

test('Oi: one punch at the ladder and he is down', () => {
  const { s, foe } = meet('oi', 3);
  const events = run(s, 3, (_, i) => ({ hand: pulse(foe.gap(s.hero) < 4.6, i) }), () => foe.phase === 'down');
  assert.equal(named(events, 'ladder').length, 1);
});

test('Yoink: step aside, take the net, and he wears it', () => {
  const { s, foe } = meet('yoink', 3);
  const press = (_, i) => {
    if (foe.phase === 'wind' && foe.p > 0.67) return { x: 1 };
    if (foe.phase !== 'recover') return {};
    // Back towards the net: hands only take what Pip is facing.
    const dx = foe.grab.x - s.hero.x;
    const dz = foe.grab.z - s.hero.z;
    const l = Math.hypot(dx, dz);
    return { x: dx / l, z: dz / l, hand: pulse(s.focus === foe.grab, i) };
  };
  const events = run(s, 9, press, () => foe.phase === 'hooded');
  assert.equal(foe.phase, 'hooded');
  assert.equal(s.hero.hits || 0, 0);
  assert.equal(named(events, 'net').length, 1);
});

test('Yoink: blind, he runs off whatever he is standing on', () => {
  const { s, foe } = meet('yoink', 3);
  s.solids[0].on = true;
  foe.awake = true;
  foe.world = s;
  foe.hood();
  const from = { x: foe.x, z: foe.z };
  run(s, 2);
  assert.ok(Math.hypot(foe.x - from.x, foe.z - from.z) > 3);
});

test('Conk: a fist sends the ball home and he goes with it', () => {
  const { s, foe } = meet('conk', 6);
  const events = run(s, 8, (_, i) => ({ hand: pulse(foe.phase === 'strike' && foe.p > 0.3, i) }), () => foe.doomed || foe.dead);
  assert.equal(named(events, 'conkBack').length, 1);
  assert.ok(foe.doomed || foe.dead);
  assert.equal(s.hero.hits || 0, 0);
});

test('Conk: on its way home the ball takes his friends along', () => {
  const { s, foe } = meet('conk', 6, [{ kind: 'boing', x: 0.3, y: 0, z: -3.4, yaw: 0, sight: 0.1 }]);
  foe.awake = true;
  foe.ball = { x: 0, y: 1, z: -1 };
  foe.sendBack(s);
  run(s, 0.6);
  const friend = s.foes.find((f) => f.kind === 'boing');
  assert.ok(!friend || friend.doomed || friend.dead);
});

test('Conk: nobody punches, somebody gets hurt', () => {
  const { s } = meet('conk', 6);
  run(s, 8, () => ({}), () => (s.hero.hits || 0) > 0);
  assert.equal(s.hero.hits, 1);
});
