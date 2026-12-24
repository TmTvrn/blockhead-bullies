// The teeth of a floor mark keep time. A clap works in the last fifth of a
// second, so the mark has to show when that is: its teeth meet as the blow lands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lab, NONE } from '../lab.js';

const { abs, hypot, min } = Math;

// Pip stands still until something reaches him, clapping only if told to when
// the teeth have `clapAt` seconds to go. `set` arranges the bully first.
function blow(kind, z, { tier = 1, clapAt = -1, set, spot } = {}) {
  const s = lab({ foes: [{ kind, x: 0, y: kind === 'imp' ? 2 : 0, z, yaw: 0, tier, sight: 16 }] });
  const [f] = s.foes;
  set?.(f, s);
  const said = [];
  let clapped = false;
  for (let i = 0; i < 20 * 120; i++) {
    const h = s.hero;
    Object.assign(h, { hp: 6, inv: 0, x: 0, z: 0 }, spot?.(f));
    const last = said.at(-1);
    const clap = !clapped && last?.left <= clapAt;
    clapped ||= clap;
    s.tick({ ...NONE, clap });
    const hit = s.events.find((e) => e.type === 'hurt' || e.type === 'catch');
    s.events.length = 0;
    // What it said a moment before, and how long before that it was right.
    if (hit) return { type: hit.type, last: last?.left, early: said.findLast((e) => e.t <= s.time - 0.3), at: s.time };
    let left;
    const see = (o) => { if (o?.left !== undefined) left = min(left ?? 9, o.left); };
    // Of several discs he reads the one he is standing in.
    f.marks({ disc: (x, _y, far, r, o) => { if (hypot(x - h.x, far - h.z) < r || kind !== 'walker') see(o); }, lane: (_x, _y, _z, _yaw, _len, _w, o) => see(o) }, h);
    if (!(s.freeze > 0)) said.push({ t: s.time, left });
  }
  return null;
}

const CASES = {
  'Bonk, the slam': ['bonk', -2.4],
  'Bonk, the sweep': ['bonk', -2.4, { tier: 3 }],
  'Boing from the sky': ['boing', -6, { tier: 3 }],
  'Timber falling': ['timber', -4],
  'Timber kicking a block': ['timber', -7, { tier: 2 }],
  'Imp swooping': ['imp', -4],
  'Imp stamping': ['imp', -5, { tier: 3 }],
  'Achoo': ['achoo', -5],
  'Achoo, far off': ['achoo', -8, { tier: 3 }],
  Oi: ['oi', -8],
  Saw: ['saw', -8],
  Blockade: ['blockade', -6, { tier: 3 }],
  Conk: ['conk', -6],
  'the King\'s punch': ['king', -6, { set: (f, s) => { s.startBoss(f); f.awake = true; f.go('walk', 0.5); } }],
};

for (const [name, [kind, z, how]] of Object.entries(CASES)) {
  test(`${name}: the teeth meet as the blow lands, and a clap then works`, () => {
    const hit = blow(kind, z, how);
    assert.equal(hit?.type, 'hurt');
    assert.ok(abs(hit.last) < 0.03, `${hit.last} left on the tick before`);
    assert.ok(abs(hit.early.t + hit.early.left - hit.at) < 0.09, 'and they were on time a third of a second before');
    assert.equal(blow(kind, z, { ...how, clapAt: 0.15 })?.type, 'catch', 'clapping as they close');
  });
}

test('the Walker\'s four discs each keep their own time', () => {
  for (let i = 0; i < 4; i++) {
    // Pip stands where foot `i` is coming down.
    const spot = (f) => (f.phase === 'wind' && f.step === i ? f.foot(i, {}) : { x: 0, z: 0 });
    const hit = blow('walker', -4, { spot });
    assert.equal(hit?.type, 'hurt', `foot ${i}`);
    assert.ok(abs(hit.last) < 0.03, `foot ${i}: ${hit.last}`);
    assert.equal(blow('walker', -4, { spot, clapAt: 0.15 })?.type, 'catch', `foot ${i}`);
  }
});

test('a mark for a blow no clap stops has no closing teeth', () => {
  const s = lab({ foes: [{ kind: 'yoink', x: 0, y: 0, z: -2.8, yaw: 0 }] });
  const said = [];
  for (let i = 0; i < 6 * 120; i++) {
    s.tick(NONE);
    s.foes[0].marks({ disc: (_x, _y, _z, _r, o) => said.push(o) }, s.hero);
  }
  assert.ok(said.length > 0 && said.every((o) => o.left === undefined));
});
