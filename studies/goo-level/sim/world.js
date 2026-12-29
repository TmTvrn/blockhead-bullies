// The level as a machine: the original game's hero (hero-v2/moves.js, untouched) on a stage full of sponge and slime.
// Metres, seconds, y up. No drawing and no sound in here, so it also runs in node (test/run.mjs). Everything stays above y = 0.
//
//   const L = makeLevel(course, { calm });      course(k) builds with the words of sim/words.js
//   L.tick(dt, { x, z })                        stick in the WORLD
//   L.press / L.release                         as in moves.js
//   L.me L.camera L.on(name, fn)                as in moves.js, plus the level's own events (tide, soaked, squirt, twin ...: see slime.js, sponge.js and twin.js)
//   L.solids L.things L.sponges L.pools L.gems L.friends L.foes L.zones L.checks L.flags L.shots L.waves
import { floorAt } from '../../../game/src/game/course/solids.js';
import { bounce, press as pressInto, setState } from '../../../game/src/game/hero/body.js';
import { tickMissiles, tickWaves } from '../../../game/src/game/systems/missiles.js';
import { makeMoves } from '../../hero-v2/moves.js';
import { addFilm, rollFilm } from './film.js';
import { addFinds, checkpoints, pickUp } from './finds.js';
import { addSaving } from './saving.js';
import { placeOf, stageOf } from './stage.js';
import { tickTwin } from './twin.js';
import { makeKit } from './words.js';

const { max, min, ceil } = Math;
const AWAKE = 34;
const STILL = { x: 0, z: 0 };
const LIFT = { bomb: 1.72, rocket: 2.02 };
// What a course fills. Emptied and filled again by L.reset.
const lists = () => ({
  solids: [],
  things: [],
  sponges: [],
  pools: [],
  gems: [],
  friends: [],
  foes: [],
  zones: [],
  checks: [],
  decor: [],
  routes: [],
  parts: [],
  timers: [],
});
const LISTS = Object.keys(lists());
const fresh = () => ({ flags: {}, check: 0, falls: 0, hits: 0, beads: 0, owed: 0, won: false, time: 0, clock: 0 });

// Everything the level will ever carry, named from the start: an object that gets its fields by copying ends as a hash table, and this one is asked
// thousands of times a picture.
const blank = (calm) => ({
  calm,
  offs: null,
  flags: null,
  check: 0,
  falls: 0,
  hits: 0,
  beads: 0,
  owed: 0, // beads that are paid already but still come flying out one by one
  won: false,
  time: 0,
  clock: 0,
  solids: null,
  things: null,
  sponges: null,
  pools: null,
  gems: null,
  friends: null,
  foes: null,
  zones: null,
  checks: null,
  decor: null,
  routes: null,
  parts: null,
  timers: null,
  work: { of: -1, before: null, tick: null, hold: null, target: null, danger: null, marks: null }, // see sortWork
  s: null,
  moves: null,
  me: null,
  camera: null,
  press: null,
  release: null,
  on: null,
  twin: null,
  show: null,
  found: null,
  hidden: undefined,
  // what parts put here for others: see their play files
  band: undefined,
  breath: undefined,
  chute: undefined,
  drain: undefined,
  lift: undefined,
  tank: undefined,
  wheel: undefined,
  wring: undefined,
});

// Thrown bullies would be fenced in at 25 m from the middle of the training room (hero-v2/place.js). Not here.
class Hurled extends Array {
  push(...list) {
    for (const b of list) b.ghost = true;
    return super.push(...list);
  }
}

// from: the checkpoint it starts at.
export function makeLevel(course, { calm = false, from = 0 } = {}) {
  const near = [];
  const L = Object.assign(blank(calm), { offs: [] }, fresh(), lists());
  L.poolAt = (x, y, z) => poolAt(L, x, y, z);
  L.later = (time, run) => L.timers.push({ time, run });
  // The very step moves.js takes, or belts and pools run at another speed than he does on 75, 90, 144, 240 Hz.
  let step = 1 / 120;
  const moves = makeMoves(placeOf(L, near), calm, {
    stage: stageOf(L),
    lift: (kind) => LIFT[kind] ?? 2.14,
    gather: () => gather(L, near, step),
    after: (_, dt) => after(L, dt),
  });
  addGame(L, moves);
  Object.assign(L.s, { cables: [], freed: 0, hurled: new Hurled() });
  build(L, course);
  addFinds(L);
  addFilm(L);
  addSaving(L);
  addEnd(L);
  L.reset = () => {
    for (const off of L.offs) off();
    // Everything new. The course is built again from nothing, so no half-finished state is left anywhere.
    for (const n of ['offs', ...LISTS]) L[n].length = 0;
    near.length = 0;
    L.found.clear();
    L.hidden = [];
    Object.assign(L, fresh());
    moves.reset();
    Object.assign(L.s, {
      shots: [],
      waves: [],
      springs: [],
      grips: [],
      gates: [],
      cables: [],
      status: 'live',
      freed: 0,
      hurled: new Hurled(),
    });
    build(L, course);
    L.camera.zones = L.zones;
    L.restart(from);
  };
  L.tick = (dt, want) => {
    const isFilm = !!L.show;
    if (isFilm) rollFilm(L, dt);
    const d = min(dt, 11 / 120);
    step = d / max(1, ceil(d * 120 - 0.02));
    moves.tick(dt, isFilm ? STILL : want);
    return L.me;
  };
  L.camera.zones = L.zones;
  if (L.checks.length) L.restart(from);
  return L;
}

// The slime at this place: the pool whose column holds the point. null = none.
function poolAt(L, x, y, z) {
  let best = null;
  for (const p of L.pools)
    if (p.on !== false && y > p.y - p.deep && y < p.y + (p.over ?? 60) && p.inside(x, z) && (!best || p.y > best.y))
      best = p;
  return best;
}

// The hero, his stage, his camera and his buttons, as in moves.js.
function addGame(L, moves) {
  const s = moves.stage;
  Object.assign(L, {
    s,
    moves,
    me: moves.me,
    camera: moves.camera,
    press: moves.press,
    release: moves.release,
    on: moves.events.on,
  });
  // Live, because the game makes these lists anew all the time.
  Object.defineProperties(L, { shots: { get: () => s.shots }, waves: { get: () => s.waves } });
  L.emit = (type, o) => s.emit({ type, x: s.hero.x, y: s.hero.y, z: s.hero.z, ...o });
  L.pressInto = (pad) => pressInto(s, s.hero, pad);
  L.bounce = (height, power, at) => bounce(s, s.hero, height, power, at);
}

function addEnd(L) {
  const { s } = L;
  const under = {};
  L.win = () => {
    if (L.won) return;
    L.won = true;
    s.status = 'won';
    setState(s.hero, 'ground');
    L.emit('won', { time: L.clock, beads: L.beads, freed: s.freed });
  };
  L.on('fall', () => L.falls++);
  L.on('hurt', () => L.hits++);
  L.on('respawn', () => {
    const h = s.hero;
    const p = L.poolAt(h.x, h.y, h.z);
    const f = floorAt(s.solids, h.x, h.z, h.y, 0.2, 0.5, under);
    if (!f || h.y < (p?.high ?? p?.y ?? -Infinity) + 0.1) {
      const c = L.checks[L.check];
      Object.assign(h, { x: c.x, y: c.y, z: c.z, yaw: c.yaw });
      h.safe = { x: c.x, y: c.y, z: c.z, yaw: c.yaw };
      L.camera.find(h);
    }
  });
}

// Who has anything to do in which round, in the order of the level: most things have a word in only one or two of them.
// What a thing only gets while one plays it must have had as a field before (null will do).
function sortWork({ work, things }) {
  work.of = things.length;
  for (const n of ['before', 'tick', 'hold', 'target', 'danger', 'marks']) work[n] = things.filter((t) => n in t);
}

function build(L, course) {
  course(makeKit(L));
  sortWork(L);
}

const isWithin = (o, h, d) => (o.x - h.x) * (o.x - h.x) + (o.z - h.z) * (o.z - h.z) < d * d;
// What is worth ticking: what is always on, what has no place, and what is near him.
const isClose = (t, h) => t.always || !t.at || isWithin(t.at, h, t.range ?? 60);

// Before he moves: everything that carries, presses or floats has already moved.
function gather(L, near, dt) {
  const { s } = L;
  const h = s.hero;
  const { work } = L;
  if (work.of !== L.things.length) sortWork(L);
  L.time += dt;
  if (!L.won) L.clock += dt;
  // A caught block has nobody in it, but moves.js asks.
  if (h.carry && !h.carry.foe) h.carry.foe = {};
  near.length = 0;
  for (const f of L.foes) if (!f.dead && (f.boss || isWithin(f, h, AWAKE))) near.push(f);
  tickTwin(L, dt);
  for (const p of L.pools) p.tick(L, dt);
  for (const t of work.before) if (isClose(t, h)) t.before?.(L, dt);
  for (const p of L.sponges) p.before(L, dt);
  for (const f of near) if (f.grab) s.holds.push(f.grab);
  for (const g of s.grips) if (isWithin(g, h, 14)) s.holds.push(g);
  for (const { hold } of work.hold) if (hold && !hold.off && isWithin(hold, h, 16)) s.holds.push(hold);
  for (const { target } of work.target) if (target && !target.dead && isWithin(target, h, 20)) s.targets.push(target);
  for (const { target } of L.sponges) if (target && isWithin(target, h, 20)) s.targets.push(target);
  keep(s.targets, isAlive);
}

// Throws out of the list what does not pass, without a new list.
function keep(list, passes) {
  let n = 0;
  for (const o of list) if (passes(o)) list[n++] = o;
  list.length = n;
}
const isAlive = (t) => !t.dead;
const isWaiting = (t) => t.time > 0;

function after(L, dt) {
  const { s } = L;
  const h = s.hero;
  tickMissiles(s, dt);
  tickWaves(s, dt);
  for (const t of L.work.tick) if (isClose(t, h)) t.tick?.(L, dt);
  for (const c of s.springs) c.age += dt;
  for (const g of s.grips) g.age += dt;
  pickUp(L, h);
  checkpoints(L, h);
  runTimers(L, dt);
  // Where he came back to may lie under slime by now: then the last checkpoint it is. A fall never ends in a loop of falls.
  if (h.state === 'dead' && h.age > 1.4) L.restart();
}

function runTimers(L, dt) {
  if (!L.timers.length) return;
  for (const t of L.timers) t.time -= dt;
  if (L.timers.every(isWaiting)) return;
  // Out of the list before they run: they may set new ones.
  const due = L.timers.filter((t) => !isWaiting(t));
  keep(L.timers, isWaiting);
  for (const t of due) t.run();
}
