// What the arms learned in round two: hooks, cables, following a fist,
// throwing people and taking cages apart. And what momentum pays for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Pilot, fly } from '../../src/pilot/pilot.js';
import { FLOW, PIP } from '../../src/game/tuning.js';
import { block, lab, named, run } from '../lab.js';

const north = { z: -1, jumpHeld: true };
const hook = (x, y, z, more) => ({ kind: 'hook', x, y, z, ...more });
const wire = (points, more) => ({ kind: 'cable', points: points.map(([x, y, z]) => ({ x, y, z })), ...more });
const past = (z) => (s) => (s.hero.state === 'ground' && s.hero.z < z) || s.hero.state === 'fall';

// Runs north, presses the hand button whenever there is something to hold.
const reach = (kind) => (s, i) => ({ ...north, hand: i > 2 && s.focus?.kind === kind });

test('a tap on a hook carries him 14 m past it, 20 with a hand-up, whatever the run-up', () => {
  for (const [y, back] of [[6, 7], [6.5, 9], [7, 5]]) {
    const land = (up) => {
      const s = lab({ floor: false, start: { z: back }, solids: [block(0, 0, back + 3, 8, 8), block(0, 0, -30, 12, 52)], things: [hook(0, y, 0)] });
      run(s, 6, (o, i) => ({ ...reach('hook')(o, i), jump: up && o.hero.soar && o.hero.vy < -2 && !o.hero.spent }), past(-5));
      return -s.hero.z;
    };
    const one = land(false);
    const two = land(true);
    assert.ok(one > 13.4 && one < 15.4, `from ${back} m back, hook at ${y}: ${one.toFixed(1)}`);
    assert.ok(two > 19.6 && two < 22, `with a hand-up: ${two.toFixed(1)}`);
  }
});

test('held, he swings for as long as he likes and leaves the way he leans', () => {
  for (const [lean, side] of [[-1, 'north'], [1, 'south']]) {
    const s = lab({ start: { z: 6 }, things: [hook(0, 7, 0)] });
    run(s, 1, (o, i) => ({ ...reach('hook')(o, i), handHeld: true }), (o) => o.hero.state === 'swing');
    run(s, 3, () => ({ handHeld: true }));
    assert.equal(s.hero.state, 'swing');
    run(s, 2, () => ({ z: lean, jumpHeld: true }), (o) => o.hero.state === 'air');
    assert.equal(s.hero.state, 'air');
    assert.ok(Math.sign(s.hero.vz) === lean, `let go ${side}, flew the other way`);
  }
});

test('three hooks in a row, fourteen metres apart, and his boots never touch anything', () => {
  const s = lab({
    floor: false, start: { z: 7 }, solids: [block(0, 0, 9, 8, 8), block(0, 0, -44, 10, 12)],
    things: [hook(0, 7, 0), hook(0, 7, -14), hook(0, 7, -28)],
  });
  const events = run(s, 9, reach('hook'), past(-36));
  assert.equal(named(events, 'hook').length, 3);
  assert.equal(named(events, 'land').length, 1);
  assert.equal(s.hero.state, 'ground');
});

test('a trolley hook gives him its own speed on top', () => {
  const s = lab({ start: { z: 6 }, things: [hook(0, 7, 0, { path: [{ x: 0, y: 7, z: 0 }, { x: 20, y: 7, z: 0 }], period: 3 })] });
  run(s, 4, (o, i) => ({ ...reach('hook')(o, i), handHeld: true }), (o) => o.things.all[0].hold.vx > 7);
  run(s, 2, () => ({ jumpHeld: true }), (o) => o.hero.state === 'air');
  assert.ok(s.hero.vx > 3, `${s.hero.vx}`);
});

test('a cable catches his fist, runs, lets him hop a saw and catches him again', () => {
  const s = lab({
    floor: false, start: { z: 3 }, solids: [block(0, 0, 4, 8, 8), block(0, -6, -92, 12, 24)],
    things: [wire([[0, 2.4, 1], [0, 2, -10], [6, -1, -40], [0, -3, -78]], { saws: [44] })],
  });
  let hops = 0;
  const events = run(s, 12, (o) => {
    const h = o.hero;
    const jump = (h.state === 'ground' && h.z < 2.2 && h.z > -4) || (h.state === 'cable' && Math.abs(h.line.s - 40) < 0.4);
    if (jump) hops++;
    return { ...north, jump };
  }, past(-60));
  assert.equal(s.hero.state, 'ground');
  assert.equal(hops, 2);
  assert.equal(named(events, 'cable').length, 2, 'on, off over the saw, and on again');
  assert.equal(s.hero.hp, PIP.hp);
});

test('a saw on the cable costs a bead, never the grip', () => {
  const s = lab({ floor: false, start: { z: 3 }, solids: [block(0, 0, 4, 8, 8), block(0, -6, -72, 12, 24)], things: [wire([[0, 2.4, 1], [0, 0, -30], [0, -3, -58]], { saws: [30] })] });
  s.run.value = 0.9;
  const events = run(s, 12, (o) => ({ ...north, jump: o.hero.state === 'ground' && o.hero.z < 2.2 && o.hero.z > -4 }), past(-58));
  assert.equal(named(events, 'hurt').length, 1);
  assert.equal(s.hero.hp, PIP.hp - 1);
  assert.equal(s.hero.state, 'ground');
});

test('bullies in the way of a cable are kicked off it, and one hand is free to punch', () => {
  const s = lab({
    floor: false, start: { z: 3 }, solids: [block(0, 0, 4, 8, 8), block(0, -3, -30, 6, 8), block(0, -8, -72, 12, 24)],
    foes: [{ kind: 'boing', x: 0, y: -3, z: -30, sight: 0 }],
    things: [wire([[0, 2.4, 1], [0, 0, -30], [0, -3, -58]])],
  });
  let swung = 0;
  const events = run(s, 10, (o) => {
    const hand = o.hero.state === 'cable' && o.hero.line.s > 44 && !swung;
    if (hand) swung++;
    return { ...north, hand, jump: o.hero.state === 'ground' && o.hero.z < 2.2 && o.hero.z > -4 };
  }, past(-58));
  assert.equal(named(events, 'kick').length, 1);
  assert.equal(named(events, 'ko').length, 1);
  assert.equal(named(events, 'punch').length, 1);
});

test('in the air he follows his fist, and one small bully after another is a bridge', () => {
  const at = [-7, -14.5, -22];
  const s = lab({
    floor: false, start: { z: 1 }, solids: [block(0, 0, 3, 8, 8), block(0, 0, -34, 10, 14)],
    foes: at.map((z) => ({ kind: 'imp', x: 0, y: 1.6, z, sight: 0 })),
  });
  const events = run(s, 8, (o) => {
    const h = o.hero;
    return { ...north, jump: h.state === 'ground' && h.z < 0 && h.z > -2, hand: h.state === 'air' && h.vy < 3 && h.z > -22 };
  }, past(-27));
  assert.equal(named(events, 'follow').length, 3);
  assert.equal(s.hero.state, 'ground', 'made it across');
});

test('a small bully caught mid-hop goes overhead, and the next one gets him in the face', () => {
  const s = lab({ foes: [{ kind: 'boing', x: 0, y: 0, z: -3 }, { kind: 'bonk', x: 0, y: 0, z: -12, sight: 0 }] });
  const [boing] = s.foes;
  run(s, 6, (o) => ({ clap: boing.phase === 'strike' && boing.p > 0.62 && o.hero.clapWait <= 0 }), (o) => !!o.hero.carry);
  assert.equal(s.hero.carry?.foe, boing);
  assert.equal(s.hero.hp, PIP.hp);
  run(s, 0.3);
  assert.ok(boing.y > s.hero.y + 1.5, 'he is being held up');
  const events = run(s, 3, (o, i) => ({ z: -0.4, hand: i === 1 }));
  assert.equal(named(events, 'throw').length, 1);
  assert.equal(s.foes.length, 0, 'both of them');
});

test('somebody who is busy laughing can simply be picked up', () => {
  const s = lab({ foes: [{ kind: 'boing', x: 0, y: 0, z: -2.2, act: 'toss' }] });
  const [boing] = s.foes;
  run(s, 0.3, (o, i) => ({ z: -0.2, hand: i === 1 }));
  assert.equal(s.hero.carry?.foe, boing);
  // And if Pip is hit he lands on his feet again.
  s.blow({ x: 0, z: 3 }, {});
  run(s, 1.5);
  assert.ok(!boing.ghost && !boing.dead && boing.y < 0.1);
});

test('a cage comes apart behind him while he runs on', () => {
  const s = lab({ start: { z: 0 } });
  let open = 0;
  s.things.all.push({ x: 1.2, y: 0, z: -8, hold: { kind: 'cage', x: 1.2, y: 0.7, z: -8, range: 4.6, w: 1.2, rip() { open++; this.off = true; } } });
  const events = run(s, 1.6, (o) => ({ ...north, hand: o.focus?.kind === 'cage' && !o.hero.ripping }));
  assert.equal(open, 1);
  assert.equal(named(events, 'cageRip').length, 1);
  assert.ok(s.hero.z < -10, `he stopped at ${s.hero.z}`);
});

test('momentum: earned by variety, kept by moving, halved by a blow, gone after a fall', () => {
  const s = lab();
  const { run: flow } = s;
  const say = (type) => s.emit({ type, x: 0, y: 0, z: 0 });
  for (const type of ['ko', 'hook', 'cable', 'follow', 'catch', 'humFree', 'cageRip', 'ko']) say(type);
  assert.ok(flow.value > 0.9 && flow.tier >= 2, `eight different things: ${flow.value}`);
  const mixed = flow.value;
  flow.value = 0;
  for (let i = 0; i < 8; i++) say('hook');
  assert.ok(flow.value < mixed * 0.6, 'the same thing eight times is dull');
  flow.value = 1;
  say('hurt');
  assert.ok(Math.abs(flow.value - FLOW.hurt) < 1e-6);
  say('fall');
  assert.equal(flow.value, 0);
  flow.value = 0.8;
  flow.calm = 0;
  run(s, 2.5);
  assert.ok(flow.value < 0.1, 'standing about');
});

test('no gap may need momentum: it buys distance and never height', () => {
  const jump = (value) => {
    const s = lab();
    let top = 0;
    run(s, 0.8, () => { s.run.value = value; return { z: -1 }; });
    const from = s.hero.z;
    run(s, 3, (o, i) => { o.run.value = value; top = Math.max(top, o.hero.y); return { ...north, jump: i === 0 }; }, (o) => o.hero.state === 'ground' && o.hero.z < from - 2);
    return { far: from - s.hero.z, top };
  };
  const cold = jump(0);
  const hot = jump(1);
  assert.ok(Math.abs(hot.top - cold.top) < 0.02);
  assert.ok(hot.far > cold.far + 0.8 && hot.far < cold.far + 2.2, `${cold.far} and ${hot.far}`);
});

test('the pilot can string hooks, a cable and a landing together, cold or in full flow', () => {
  for (const flow of [0, 1]) {
    const s = lab({
      floor: false, start: { z: 9 }, solids: [block(0, 0, 9, 10, 8), block(0, 0, -34, 12, 12), block(6, -6, -126, 16, 14)],
      things: [hook(0, 7, 0), hook(0, 7, -14), wire([[0, 2.6, -36], [0, 2.4, -44], [10, 0, -80], [6, -3.4, -116]], { saws: [30, 52] })],
      route: [{ x: 0, y: 0, z: 20 }, { x: 0, y: 0, z: -40 }, { x: 6, y: -6, z: -130 }].map((p) => ({ yaw: 0, pitch: 0.4, dist: 13, lift: 0, kill: 14, hold: 2.3, ...p })),
    });
    class Run extends Pilot {
      * play() {
        const [a, b, line] = this.s.things.all;
        yield* this.hooks([a.hold, b.hold], 0, -31);
        yield* this.walk(0, -34);
        yield* this.ride(line, 6, -126);
      }
    }
    fly(s, { Script: Run, limit: 30, each: () => { if (flow) s.run.value = 1; } });
    assert.equal(s.hero.hp, PIP.hp, 'no saw touched him');
    assert.ok(s.hero.z < -118 && s.hero.state === 'ground', `${s.hero.z}`);
    assert.ok(s.time < 14, `${s.time.toFixed(1)} s for 130 m`);
  }
});

test('a press right behind the double punch is kept, and throws one punch', () => {
  for (const after of [0.01, 0.08, 0.15, 0.25]) {
    const s = lab();
    run(s, 0.3);
    // Left, right, both.
    let double = null;
    for (let i = 0; !double && i < 120; i++) [double] = named(run(s, 1 / 120, () => ({ hand: i % 14 === 0 })), 'double');
    assert.ok(double, 'no double punch to follow');
    run(s, after);
    const events = run(s, 1.5, (_, i) => ({ hand: i === 0 }));
    const punches = named(events, 'punch');
    assert.equal(punches.length, 1, `pressed ${after} s after`);
    assert.ok(punches[0].at - double.at < 0.36, `thrown ${(punches[0].at - double.at).toFixed(2)} s after the double`);
  }
});
