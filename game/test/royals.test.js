import test from 'node:test';
import assert from 'node:assert/strict';
import { FINALE, LAUGH, POUND } from '../src/stage/beats.js';
import { lab, named, run } from './stageLab.js';

const king = { kind: 'bruiser', x: 0, y: 0, z: -8, yaw: 0, arena: 11.8 };
const queen = { kind: 'queen', x: 0, y: 3, z: -23, yaw: 0 };

// Skips to a phase of the fight without playing up to it.
function facing(more = [queen]) {
  const s = lab({ foes: [king, ...more], start: { x: 0, y: 0, z: 0 } });
  const boss = s.foes.find((f) => f.kind === 'bruiser');
  run(s, 6, () => ({}), () => s.boss === boss);
  return { s, boss, lady: s.foes.find((f) => f.kind === 'queen') };
}

test('one word from her comes before his first roar', () => {
  const s = lab({ foes: [king, queen], start: { x: 0, y: 0, z: 6 } });
  const boss = s.foes[0];
  run(s, 0.3);
  assert.equal(boss.rig(), 'adore');
  s.hero.z = 0;
  const seen = [];
  const events = run(s, 5, () => {
    seen.push(boss.phase);
  }, () => s.boss === boss);
  assert.ok(seen.includes('meek'));
  assert.equal(named(events, 'order').length, 1);
  assert.equal(named(events, 'roar').length, 1);
});

test('he fights without her too', () => {
  const { s, boss } = facing([]);
  assert.equal(s.boss, boss);
});

test('what he winds up for is what he does, in every round', () => {
  const LANDS = { lane: 'lane', slam: 'leap', spin: 'spin' };
  const seen = new Set();
  for (const round of [1, 2, 3]) {
    const { s, boss } = facing([]);
    Object.assign(boss, { round, step: 0 });
    let told = null;
    run(s, 40, () => {
      s.hero.hp = 6;
      if (boss.phase === 'wind' && !told) told = boss.act === 'pair' ? 'lane' : boss.act;
      if (boss.phase === 'wind' || !told) return;
      seen.add(told);
      const done = ['punch', 'strike'].includes(boss.phase) ? 'lane' : boss.phase;
      assert.equal(done, LANDS[told], `round ${round}: ${told} became ${boss.phase}`);
      told = null;
    });
  }
  assert.deepEqual([...seen].sort(), ['lane', 'slam', 'spin']);
});

test('a tantrum is four waves and then a good cry', () => {
  const { s, boss } = facing();
  s.hero.inv = 99;
  Object.assign(boss, { round: 2, step: 0 });
  boss.next(s);
  assert.equal(boss.phase, 'tantrum');
  const events = run(s, 6, () => ({}), () => boss.phase === 'sob');
  assert.equal(named(events, 'slam').length, POUND.count);
  assert.equal(boss.phase, 'sob');
  assert.equal(boss.open, true);
});

test('they leave together and the crown stays', () => {
  const { s, boss, lady } = facing();
  boss.launchOff(s);
  const events = run(s, 5);
  assert.equal(named(events, 'bossKO').length, 1);
  assert.equal(named(events, 'twinkle').length, 1);
  assert.ok(boss.dead && lady.dead);
  assert.ok(s.crown);
});

test('where a hill can wake, all four leave as one twinkle inside nine seconds', () => {
  const { s, boss, lady } = facing();
  s.course.oom = { x: 0, y: -70, z: -60 };
  boss.launchOff(s);
  const from = s.time;
  const events = run(s, 9, () => ({}), () => s.hero.crowned);
  const when = (type) => named(events, type).map((e) => e.at - from);
  for (const [type, at] of [['bump', FINALE.bump], ['chainsOff', FINALE.chains], ['oomStir', FINALE.stir], ['oomWake', FINALE.sneeze], ['squeak', FINALE.squeak], ['twinkle', FINALE.twinkle]]) {
    assert.equal(when(type).length, 1, type);
    assert.ok(Math.abs(when(type)[0] - at) < 0.05, `${type} at ${when(type)[0]}`);
  }
  assert.ok(boss.dead && lady.dead);
  assert.ok(!s.foes.some((f) => ['nut', 'bolt'].includes(f.kind) && !f.dead));
  assert.ok(s.hero.crowned && s.time - from < 9);
  // One last look at the hill, and it fits before the stage is over.
  const after = run(s, 6, () => ({}), () => s.status === 'win');
  const [last] = named(after, 'oomSmile');
  assert.ok(last.moment && s.time - last.at > 2.5);
});

test('she laughs in three, and the crown lands last', () => {
  const s = lab({ foes: [{ ...queen, y: 0, z: -10 }], start: { x: 0, y: 0, z: 0 } });
  const events = run(s, LAUGH.time + 1);
  assert.deepEqual(named(events, 'ho').map((e) => e.power), [1, 2, 3]);
  assert.equal(named(events, 'crownOff').length, 1);
  const order = events.filter((e) => ['ho', 'crownOff', 'crownLand'].includes(e.type)).map((e) => e.type);
  assert.deepEqual(order.slice(-3), ['ho', 'crownOff', 'crownLand']);
  const last = named(events, 'ho')[2].at;
  assert.ok(named(events, 'fan').find((e) => e.power === 2).at - last > 0.7, 'the held beat is the joke');
});

test('on cue she laughs to the beat of the trailer, however far away', () => {
  const s = lab({ foes: [{ ...queen, y: 0, z: -90 }], start: { x: 0, y: 0, z: 0 } });
  run(s, 1);
  const from = s.time;
  s.foes[0].cue(s);
  const events = run(s, 4);
  const at = [...named(events, 'ho'), ...named(events, 'crownLand')].map((e) => e.at - from);
  [1.04, 1.46, 1.93, 3.07].forEach((t, i) => assert.ok(Math.abs(at[i] - t) < 0.02, `${i}: ${at[i]}`));
});

test('with `leave` she has her laugh and goes, ground and all', () => {
  const s = lab({ foes: [{ ...queen, y: 0, z: -10, leave: { x: 5, y: 20, z: -30, time: 4 } }], start: { x: 0, y: 0, z: 0 } });
  const lady = s.foes[0];
  const events = run(s, LAUGH.time + 5);
  assert.equal(named(events, 'ho').length, 3);
  assert.equal(named(events, 'queenOff').length, 1);
  assert.equal(lady.away, 1);
  assert.ok(lady.dead && !s.foes.length);
});
