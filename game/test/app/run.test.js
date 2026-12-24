// What the device keeps of a run, driven the way a session drives it: the stage
// says what happened and the run decides what is worth writing down.
import assert from 'node:assert/strict';
import test from 'node:test';
import { makeRun } from '../../src/app/run.js';
import { STEP } from '../../src/game/tuning.js';
import { MODES } from '../../src/modes/index.js';
import { Pilot } from '../../src/pilot/pilot.js';
import { NONE } from '../lab.js';

const store = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
});
const KEPT = ['valley', 'isles', 'city'];
const courses = Object.fromEntries(KEPT.map((id) => [id, MODES[id].build()]));
const saved = (id) => store.get(`bb.run.${id}`) || '';

// A run with nothing to look at. `bot` puts the pilot at the person's buttons.
function game(id, { from = -1, watched = false, course = courses[id], bot = false } = {}) {
  const said = { cards: [], results: null };
  let pilot = null;
  let of = null;
  const person = {
    release() {},
    play(stage) {
      if (bot && of !== stage) {
        of = stage;
        pilot = new Pilot(stage, { from: stage.checkpoint });
      }
      for (let i = 0; i < 4; i++) stage.tick(bot ? pilot.read() : NONE);
    },
  };
  const run = makeRun({
    id, mode: MODES[id], place: { course, view: { bind() {} } }, person, reduce: true, watched,
    hud: { card: (c) => said.cards.push(c), results: (r) => { said.results = r; } },
    director: { on: false, stop() {}, play() {} },
  });
  // One picture, in the order a session does it.
  const frame = () => {
    run.play(STEP * 4, false);
    const { stage } = run;
    for (const e of stage.events) run.event(e);
    stage.events.length = 0;
    run.after(STEP * 4);
  };
  const wait = (seconds) => {
    for (let i = 0; i < seconds / (STEP * 4); i++) frame();
  };
  run.open(from);
  return { run, said, frame, wait, get stage() { return run.stage; } };
}

// Stands him under a bell and lets it ring.
function ring(g, n) {
  const b = g.stage.bells[n];
  Object.assign(g.stage.hero, { x: b.x, y: b.y, z: b.z + 1, vx: 0, vy: 0, vz: 0 });
  g.stage.snapCamera();
  g.frame();
  assert.equal(g.stage.checkpoint, n, `bell ${n} rang`);
}

const free = (g, n = Infinity) => {
  for (const h of g.stage.hums.list) if (!h.free && n-- > 0) g.stage.hums.release(h);
  g.frame();
};

// The last one goes down, and everything that follows it.
function beatLast(g, id) {
  const { last } = courses[id].rules;
  g.stage.emit({ type: 'bossKO', kind: last, x: 0, y: 0, z: 0 });
  for (const f of g.stage.foes) if (f.kind === last) f.dead = true;
  g.wait(10);
  assert.ok(g.run.over, `${id} is over`);
}

// The pilot plays until the results are up.
function win(g) {
  for (let i = 0; i < 30000 && !g.run.over; i++) g.frame();
  assert.ok(g.said.results?.won, 'the pilot won');
}

// ---- Keeping ------------------------------------------------------------------

for (const id of KEPT) {
  test(`${id}: a bell is kept, and the next visit starts there`, () => {
    store.clear();
    ring(game(id), 1);
    assert.ok(saved(id), 'written down when the bell rang');
    assert.equal(game(id).stage.checkpoint, 1);
  });

  test(`${id}: a friend who is freed is still free on the next visit`, () => {
    store.clear();
    free(game(id), 1);
    assert.equal(game(id).stage.freed, 1);
  });
}

test('the way opening is kept', () => {
  store.clear();
  const g = game('city');
  free(g, courses.city.rules.need);
  store.clear();
  g.wait(3);
  assert.ok(saved('city'));
  assert.equal(game('city').stage.won.rescue, true);
});

test('a beaten machine is kept', () => {
  store.clear();
  const g = game('city');
  g.stage.emit({ type: 'bossKO', kind: 'crane', x: 0, y: 0, z: 0 });
  g.frame();
  assert.ok(saved('city'));
});

// ---- After a win -------------------------------------------------------------

test('a won valley is forgotten, and stays forgotten', () => {
  store.clear();
  const g = game('valley', { bot: true });
  win(g);
  assert.equal(saved('valley'), '');
  free(g);
  g.wait(2);
  assert.equal(saved('valley'), '', 'nothing that happens behind the results brings it back');
  const next = game('valley');
  assert.equal(next.stage.checkpoint, -1);
  assert.equal(next.stage.freed, 0);
});

for (const id of ['isles', 'city']) {
  test(`${id}: won with friends still out there, the place can be continued`, () => {
    store.clear();
    const g = game(id);
    free(g, courses[id].rules.need);
    g.wait(3);
    beatLast(g, id);
    assert.equal(g.said.results.more, true);
    const next = game(id);
    assert.equal(next.stage.status, 'live');
    assert.equal(next.stage.freed, courses[id].rules.need);
    assert.equal(next.stage.won.rescue, true);
    assert.ok(!next.stage.foes.some((f) => f.kind === courses[id].rules.last), 'nobody has to be beaten twice');
    next.wait(8);
    assert.equal(next.said.results, null, 'no second party for the same night');
  });

  test(`${id}: with everybody home it is forgotten`, () => {
    store.clear();
    const g = game(id);
    free(g);
    g.wait(3);
    beatLast(g, id);
    assert.equal(g.said.results.more, false);
    assert.equal(saved(id), '');
  });
}

test('the isles the pilot won can be walked on', () => {
  store.clear();
  const g = game('isles', { bot: true });
  win(g);
  assert.ok(saved('isles'));
  const next = game('isles');
  next.wait(5);
  assert.equal(next.stage.status, 'live');
  assert.ok(next.stage.hero.hp > 0);
  assert.ok(next.stage.solids.filter((s) => s.role === 'bridge').every((s) => s.on), 'the way back down is there');
});

// ---- A save that cannot be used -----------------------------------------------

const good = () => {
  store.clear();
  ring(game('city'), 1);
  return JSON.parse(saved('city'));
};

const DAMAGED = {
  'half a line': () => '{"v":2,"at":',
  nothing: () => 'null',
  'the old form': () => JSON.stringify({ ...good(), v: undefined }),
  'a bell that is not there': () => JSON.stringify({ ...good(), at: 99 }),
  'no stage': () => JSON.stringify({ ...good(), stage: null }),
  'a list that is not one': () => {
    const k = good();
    k.stage.hums = 3;
    return JSON.stringify(k);
  },
  'something that breaks on the way back': () => {
    const k = good();
    k.stage.beaten = 5;
    return JSON.stringify(k);
  },
};

for (const [what, text] of Object.entries(DAMAGED)) {
  test(`${what}: a fresh run opens and the bad save is put aside`, () => {
    const bad = text();
    store.clear();
    store.set('bb.run.city', bad);
    const g = game('city');
    g.frame();
    assert.equal(g.stage.checkpoint, -1);
    assert.equal(g.stage.freed, 0);
    assert.equal(saved('city'), '');
    assert.equal(store.get('bb.bad.city'), bad);
  });
}

test('a course where something has moved does not take an old save', () => {
  store.clear();
  ring(game('city'), 1);
  const course = MODES.city.build();
  course.marbles[0][0] += 0.5;
  assert.equal(game('city', { course }).stage.checkpoint, -1);
});

test('a storage that fails is no reason to stop', () => {
  const had = globalThis.localStorage;
  const no = () => { throw new Error('full'); };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: no, setItem: no } });
  try {
    const g = game('city');
    ring(g, 1);
    assert.equal(g.run.atStake, false);
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: had });
  }
});

// ---- Runs that are not his own -------------------------------------------------

// His own night, five friends in.
function own() {
  store.clear();
  free(game('city'), 5);
  return saved('city');
}

const BORROWED = {
  'a run from a bell in the address': () => game('city', { from: 2 }),
  'a watched run': () => game('city', { watched: true }),
  'a run taken over from the pilot': () => {
    const g = game('city', { watched: true });
    g.run.takeover();
    return g;
  },
};

for (const [what, start] of Object.entries(BORROWED)) {
  test(`${what} leaves the kept run alone, won or not`, () => {
    const mine = own();
    const g = start();
    // The pilot plays a watched run himself. The others are moved along by hand.
    if (g.run.watched) win(g);
    else {
      ring(g, 1);
      free(g);
      g.wait(3);
      beatLast(g, 'city');
    }
    assert.ok(g.run.over);
    assert.equal(saved('city'), mine);
    assert.equal(g.run.atStake, false);
  });

  for (const press of ['restart', 'again']) {
    test(`${what}: ${press} opens his own run again`, () => {
      const mine = own();
      const g = start();
      g.run.act(press);
      assert.equal(saved('city'), mine);
      assert.equal(g.stage.freed, 5);
    });
  }
}

test('restart throws his own run away, and says beforehand that there is one', () => {
  own();
  const g = game('city');
  assert.equal(g.run.atStake, true);
  g.run.act('restart');
  assert.equal(saved('city'), '');
  assert.equal(g.stage.freed, 0);
  assert.equal(g.run.atStake, false);
});

test('the results say whether there is anything to lose', () => {
  store.clear();
  const g = game('city');
  free(g, courses.city.rules.need);
  g.wait(3);
  beatLast(g, 'city');
  assert.equal(g.said.results.atStake, true);
  g.run.act('on');
  assert.equal(g.stage.freed, courses.city.rules.need);
  store.clear();
  const done = game('city');
  free(done);
  done.wait(3);
  beatLast(done, 'city');
  assert.equal(done.said.results.atStake, false);
});

test('a night saved twice over is the same course', () => {
  store.clear();
  const g = game('isles', { bot: true });
  win(g);
  assert.ok(game('isles').stage.freed > 0, 'playing on it does not change its print');
});
