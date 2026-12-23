import assert from 'node:assert/strict';
import test from 'node:test';
import { best, record } from '../../src/modes/best.js';
import { gradeArena, gradeRun } from '../../src/modes/grade.js';
import { BULLIES } from '../../src/game/foes/lineup.js';
import { MODES, ORDER } from '../../src/modes/index.js';
import { ROSTER } from '../../src/game/foes/roster.js';
import { fly } from '../../src/pilot/pilot.js';
import { Stage } from '../../src/game/stage.js';
import { buildArcade, buildPractice } from '../../src/modes/yard/course.js';
import { ROUNDS } from '../../src/modes/yard/rounds.js';

const { hypot, abs } = Math;
const quiet = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false };
const run = (stage, seconds, each) => {
  for (let i = 0; i < seconds * 120; i++) {
    stage.tick(quiet);
    each?.(stage, i / 120);
    stage.events.length = 0;
  }
};
const beat = (stage) => {
  for (const f of stage.foes) if (!f.dead && !f.data.stays) f.hit(stage, { dmg: 99, big: true, kind: 'punch', yaw: 0, x: f.x, y: f.y + 1, z: f.z });
};

// Any part of the Arcade by itself.
const yard = (from, to) => {
  const course = buildArcade();
  course.rules.rounds = ROUNDS.slice(from, to);
  return new Stage(course);
};

test('the yard sends its rounds one after the other and is won after the last', () => {
  const stage = yard(0, -1);
  const { rules } = stage;
  const rounds = new Set();
  let score = 0;
  run(stage, 150, () => {
    stage.hero.hp = stage.hero.max;
    stage.hero.x = stage.hero.z = 0;
    rounds.add(rules.index);
    if (stage.status === 'live') beat(stage);
    assert.ok(rules.score >= score);
    score = rules.score;
  });
  assert.equal(rounds.size, ROUNDS.length - 1);
  assert.equal(stage.status, 'win');
  assert.ok(score > 10000);
  assert.ok(rules.view().best > 3);
});

test('every kind that can walk the yard is in it, and it gets rougher', () => {
  const kinds = new Set(ROUNDS.flatMap((r) => r.waves.flat().map((o) => o.kind)));
  for (const b of BULLIES) assert.ok(kinds.has(b.kind), `no ${b.kind}`);
  const tiers = ROUNDS.slice(0, -1).map((r) => Math.max(...r.waves.flat().map((o) => o.tier || 1)));
  for (let i = 1; i < tiers.length; i++) assert.ok(tiers[i] >= tiers[i - 1], ROUNDS[i].name);
  for (const r of ROUNDS) assert.ok(r.sub.length < 28, r.name);
  assert.ok(ROUNDS.slice(2).filter((r) => r.use).length > 5, 'the yard plays along');
});

test('the pilot clears the Arcade', () => {
  const stage = yard(0);
  fly(stage, { limit: 400 });
  assert.equal(stage.status, 'win');
  const { stats } = stage;
  assert.equal(stats.falls, 0);
  assert.ok(stats.hits <= 8, `${stats.hits} hits`);
  assert.ok(stats.time > 120 && stats.time < 300, `${stats.time.toFixed(0)} s`);
});

test('every round can be won by itself, and nobody comes down on Pip', () => {
  ROUNDS.forEach((round, i) => {
    const stage = yard(i, i + 1);
    let shows = 0;
    fly(stage, { limit: 120, each: (s) => {
      for (const e of s.events) {
        if (e.type === 'drop' && !round.waves.flat().find((o) => o.kind === e.kind).stays && e.kind !== 'king') {
          assert.ok(hypot(e.x - s.hero.x, e.z - s.hero.z) > 3 || abs(s.hero.y - e.y) > 3, `${e.kind} lands on Pip in ${round.name}`);
        }
        if (e.type === 'slam' && e.kind === 'yard') shows++;
      }
    } });
    assert.equal(stage.status, 'win', round.name);
    const props = [...stage.mallets, ...stage.rails, ...stage.swaps].filter((o) => round.use?.includes(o.prop));
    assert.equal(shows, props.length, `${round.name} puts out what it asks for`);
  });
});

// Pip stands still in the worst possible place.
test('saws and mallets wait until Pip has stepped aside', () => {
  const stage = yard(4, 5);
  const [mallet] = stage.mallets;
  run(stage, 4, (s) => {
    Object.assign(s.hero, { x: mallet.x, z: mallet.z, y: 0, hp: 6 });
    assert.ok(mallet.dead);
  });
  run(stage, 1, (s) => Object.assign(s.hero, { x: 8, z: 5, y: 0, hp: 6 }));
  assert.ok(!mallet.dead);
});

test('a chain breaks when Pip is hit and when he dawdles', () => {
  const stage = new Stage(buildArcade());
  const { rules } = stage;
  const ko = { type: 'ko', kind: 'boing', x: 0, y: 0, z: 0 };
  for (let i = 0; i < 6; i++) rules.event(ko);
  assert.equal(rules.chain, 6);
  assert.equal(rules.times, 3);
  rules.event({ type: 'hurt' });
  assert.equal(rules.chain, 0);
  rules.event(ko);
  rules.phase = 'clear';
  rules.age = -99;
  for (let i = 0; i < 6; i++) rules.tick(1);
  assert.equal(rules.chain, 0);
  assert.equal(rules.best, 6);
});

test('practice brings the same bully back for ever and swaps him on request', () => {
  const stage = new Stage(buildPractice('bonk'));
  const seen = [];
  run(stage, 12, (s, t) => {
    s.hero.hp = s.hero.max;
    if (t > 6 && t < 6.01) s.rules.call('imp', 3);
    const f = s.foes.find((o) => !o.dead);
    if (f && seen.at(-1) !== f) {
      seen.push(f);
      assert.equal(f.kind, t < 6 ? 'bonk' : 'imp');
      if (t > 6) assert.equal(f.extra.tier ?? f.tier, 3);
    }
    if (f && t % 2 < 0.01) beat(s);
  });
  assert.ok(seen.filter((f) => f.kind === 'bonk').length > 1);
  assert.ok(seen.some((f) => f.kind === 'imp'));
});

test('Practice can call everybody at every level, and Pip is never left hanging', () => {
  const stage = new Stage(buildPractice());
  const calls = [1, 2, 3].flatMap((tier) => BULLIES.map((b) => [b.kind, tier]));
  let same = 0;
  let was = '';
  let n = -1;
  let seen = true;
  fly(stage, { limit: calls.length * 3.2, each: (s, i) => {
    const f = s.foes.find((o) => !o.dead);
    if (f && n >= 0) {
      assert.equal(f.kind, calls[n][0]);
      assert.equal(f.tier, calls[n][1]);
      seen = true;
    }
    if (i % 384 === 0 && n < calls.length - 1) {
      assert.ok(seen, `${calls[n]} never came`);
      seen = false;
      s.rules.call(...calls[++n]);
    }
    const { state } = s.hero;
    same = state === was && state !== 'ground' ? same + 1 : 0;
    was = state;
    assert.ok(same < 480, `stuck in ${state} with ${calls[n]}`);
  } });
  assert.equal(n, calls.length - 1);
});

test('grades reward freed Hums, care and pace, and stay letters', () => {
  const clean = gradeRun({ time: 200, par: 330, hits: 0, falls: 0, freed: 20, hums: 20 });
  const rough = gradeRun({ time: 900, par: 330, hits: 20, falls: 9, freed: 2, hums: 20 });
  assert.deepEqual([clean.letter, clean.points], ['S', 100]);
  assert.equal(rough.letter, 'C');
  assert.ok(rough.points >= 0);
  assert.equal(gradeArena({ won: true, hits: 0, round: 10, rounds: 10 }).letter, 'S');
  assert.equal(gradeArena({ won: false, hits: 5, round: 2, rounds: 10 }).letter, 'C');
});

test('a best is kept once, and only when it is better', () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  try {
    const first = record('valley', { time: 300, grade: 'B', marbles: 50 });
    assert.ok(first.fresh);
    const worse = record('valley', { time: 400, grade: 'C', marbles: 20 });
    assert.ok(!worse.fresh.time);
    const better = record('valley', { time: 250, grade: 'A', marbles: 60 });
    assert.ok(better.fresh.time);
    assert.equal(best('valley').time, 250);
  } finally {
    delete globalThis.localStorage;
  }
});

test('every mode has a name, a pitch and a place that builds, and Practice knows everybody', () => {
  for (const id of ORDER) {
    const m = MODES[id];
    assert.ok(m.name && m.pitch && m.world, id);
    const course = m.build();
    const stage = new Stage(course);
    run(stage, 1);
    assert.equal(stage.status, 'live', id);
  }
  for (const b of BULLIES) assert.ok(Object.hasOwn(ROSTER, b.kind) && b.name && b.line && b.more && b.line.length < 36 && b.more.length < 36, b.kind);
});
