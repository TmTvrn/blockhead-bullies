import assert from 'node:assert/strict';
import test from 'node:test';
import { best, record } from '../src/modes/best.js';
import { gradeArena, gradeRun } from '../src/modes/grade.js';
import { BULLIES } from '../src/modes/bullies.js';
import { MODES, ORDER } from '../src/modes/index.js';
import { ROSTER } from '../src/stage/roster.js';
import { Stage } from '../src/stage/stage.js';
import { buildArcade, buildPractice, ROUNDS } from '../src/stage/courses/arena.js';

const quiet = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false };
const run = (stage, seconds, each) => {
  for (let i = 0; i < seconds * 120; i++) {
    stage.tick(quiet);
    each?.(stage, i / 120);
    stage.events.length = 0;
  }
};
const beat = (stage) => {
  for (const f of stage.foes) if (!f.dead) f.hit(stage, { dmg: 99, big: true, kind: 'punch', yaw: 0, x: f.x, y: f.y + 1, z: f.z });
};

test('the yard sends its rounds one after the other and is won after the last', () => {
  const stage = new Stage(buildArcade());
  const { rules } = stage;
  const rounds = new Set();
  let score = 0;
  run(stage, 150, () => {
    stage.hero.hp = stage.hero.max;
    stage.hero.x = stage.hero.z = 0;
    rounds.add(rules.index);
    if (stage.status !== 'win') beat(stage);
    assert.ok(rules.score >= score);
    score = rules.score;
  });
  assert.equal(rounds.size, ROUNDS.length);
  assert.equal(stage.status, 'win');
  assert.ok(score > 10000);
  assert.ok(rules.view().best > 3);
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
    if (t > 6 && t < 6.01) s.rules.call('rotor', 3);
    const f = s.foes.find((o) => !o.dead);
    if (f && seen.at(-1) !== f) {
      seen.push(f);
      assert.equal(f.kind, t < 6 ? 'bonk' : 'rotor');
      if (t > 6) assert.equal(f.extra.tier ?? f.tier, 3);
    }
    if (f && t % 2 < 0.01) beat(s);
  });
  assert.ok(seen.filter((f) => f.kind === 'bonk').length > 1);
  assert.ok(seen.some((f) => f.kind === 'rotor'));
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
  for (const b of BULLIES) assert.ok(Object.hasOwn(ROSTER, b.kind) && b.name && b.line, b.kind);
});
