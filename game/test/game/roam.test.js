// The two side trips: any order, a few friends to find, somebody at the end,
// and a night that can go on tomorrow.
import assert from 'node:assert/strict';
import test from 'node:test';
import { forget, keep, recall } from '../../src/modes/best.js';
import { MODES } from '../../src/modes/index.js';
import { DISTRICTS } from '../../src/modes/city/course.js';
import { Pilot } from '../../src/pilot/pilot.js';
import { Stage } from '../../src/game/stage.js';
import { NONE } from '../lab.js';

const isles = MODES.isles.build();
const city = MODES.city.build();
const places = (course) => course.rules.places;

function tour(course, limit) {
  const s = new Stage(course);
  const p = new Pilot(s);
  while (s.status !== 'win' && s.time < limit && !p.done) {
    s.tick(p.read());
    s.events.length = 0;
  }
  return s;
}

const wait = (s, seconds, seen = []) => {
  for (const until = s.time + seconds; s.time < until;) {
    s.tick(NONE);
    seen.push(...s.events);
    s.events.length = 0;
  }
  return seen;
};
const freeAll = (s, n = Infinity) => {
  for (const h of s.hums.list) if (!h.free && n-- > 0) s.hums.release(h);
};

test('the pilot brings Crash Isles home, and nobody lays a hand on him', () => {
  const s = tour(isles, 160);
  assert.equal(s.status, 'win');
  assert.equal(s.hero.falls || 0, 0);
  assert.equal(s.hero.hits || 0, 0);
  assert.ok(s.freed >= isles.rules.need);
});

test('the pilot brings Bully City through its night', () => {
  const s = tour(city, 240);
  assert.equal(s.status, 'win');
  assert.equal(s.hero.falls || 0, 0);
  assert.ok((s.hero.hits || 0) <= 1);
  assert.ok(s.freed >= city.rules.need);
});

test('every place has a name, a bell, people to find and an act for its card', () => {
  for (const course of [isles, city]) {
    assert.equal(course.roam.zones.length, places(course).length);
    course.bells.forEach((b) => assert.ok(b.name && Number.isFinite(b.spawn?.x ?? b.x)));
    assert.equal(new Set(places(course)).size, places(course).length);
    for (const h of course.hums) assert.ok(places(course)[h.place], `${h.name} lives nowhere`);
    assert.ok(course.hums.length >= course.rules.need);
    assert.equal(course.foes.filter((f) => f.kind === course.rules.last).length, 1);
  }
  // Four friends to a district, each with a name of their own.
  for (const [i, d] of DISTRICTS.entries()) assert.equal(city.hums.filter((h) => h.place === i).length, 4, d.name);
  const all = [...city.hums, ...isles.hums].map((h) => h.name);
  assert.equal(new Set(all).size, all.length);
});

test('the last way opens once enough of them are home, not before', () => {
  for (const course of [isles, city]) {
    const s = new Stage(course);
    freeAll(s, course.rules.need - 1);
    wait(s, 3);
    assert.equal(s.won.rescue, false);
    freeAll(s, 1);
    const seen = wait(s, 3);
    assert.equal(seen.filter((e) => e.type === 'gateOpen').length, 1);
    assert.equal(s.won.rescue, true);
  }
});

test('after the party he can go on looking, and the last one found is a party too', () => {
  const s = new Stage(city);
  freeAll(s, city.rules.need);
  wait(s, 3);
  s.emit({ type: 'bossKO', kind: city.rules.last, x: 0, y: 0, z: 0 });
  for (const f of s.foes) if (f.boss) f.dead = true;
  const seen = wait(s, 9);
  assert.equal(s.status, 'win');
  assert.equal(seen.filter((e) => e.type === 'win').length, 1);
  const on = new Stage(city, { from: s.checkpoint, keep: s.snapshot() });
  assert.equal(on.status, 'live');
  assert.equal(on.freed, city.rules.need);
  assert.equal(on.won.rescue, true);
  assert.ok(!on.foes.some((f) => f.kind === city.rules.last && !f.dead && f.boss), 'nobody has to be beaten twice');
  freeAll(on);
  assert.equal(wait(on, 9).filter((e) => e.type === 'win').length, 1);
  assert.equal(on.status, 'win');
  // And that was that.
  const quiet = new Stage(city, { from: on.checkpoint, keep: on.snapshot() });
  assert.equal(wait(quiet, 5).filter((e) => e.type === 'win').length, 0);
});

test('a night is kept on the device, unless the city has been rebuilt since', () => {
  const kept = new Map();
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) } });
  try {
    const s = new Stage(city);
    freeAll(s, 5);
    s.checkpoint = 2;
    assert.equal(recall('city', city), null);
    keep('city', city, s);
    const was = recall('city', city);
    assert.equal(was.at, 2);
    const next = new Stage(city, { from: was.at, keep: was.stage });
    assert.equal(next.freed, 5);
    assert.equal(recall('city', isles), null);
    forget('city');
    assert.equal(recall('city', city), null);
  } finally {
    if (had) Object.defineProperty(globalThis, 'localStorage', had);
    else delete globalThis.localStorage;
  }
});
