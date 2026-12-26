// The level as a machine: the original game's hero (hero-v2/moves.js, untouched) on a stage full of sponge and slime.
// Metres, seconds, y up. No drawing and no sound in here, so it also runs in node (play/run.mjs). Everything stays above y = 0.
//
//   const L = makeLevel(course, { calm });      course(k) builds with the words of sim/kit.js
//   L.tick(dt, { x, z })                        stick in the WORLD
//   L.press / L.release                         as in moves.js
//   L.me L.camera L.on(name, fn)                as in moves.js, plus the level's own events (see CONTRACT.md)
//   L.solids L.things L.sponges L.pools L.gems L.friends L.foes L.zones L.checks L.flags L.shots L.waves
import { floorAt, wallAt } from '../../../game/src/game/course/solids.js';
import { isFree, land, press as pressInto, bounce, makePipState, setState } from '../../../game/src/game/hero/body.js';
import { caughtBlow, clapping, hurt } from '../../../game/src/game/hero/blows.js';
import { overhead as bodies } from '../../../game/src/game/systems/bodies.js';
import { boom, dropCargo, launch, tickMissiles, tickWaves } from '../../../game/src/game/systems/missiles.js';
import { sendHome } from '../../../game/src/game/hero/mitts.js';
import { PIP } from '../../../game/src/game/tuning.js';
import { makeMoves } from '../../hero-v2/moves.js';
import { makeKit } from './words.js';
const { hypot, abs, max, min, ceil } = Math,
  FAR = 1e6,
  AWAKE = 34,
  STILL = { x: 0, z: 0 },
  LIFT = { bomb: 1.72, rocket: 2.02 };
// Thrown bullies would be fenced in at 25 m from the middle of the training room (hero-v2/place.js). Not here.
class Hurled extends Array {
  push(...list) {
    for (const b of list) b.ghost = true;
    return super.push(...list);
  }
}

export function makeLevel(course, { calm = false, from = 0 } = {}) {
  const near = [],
    under = {},
    own = { dt: 1 / 120, y: 0 },
    L = {
      calm,
      time: 0,
      solids: [],
      things: [],
      sponges: [],
      pools: [],
      gems: [],
      friends: [],
      foes: [],
      zones: [],
      checks: [],
      hazards: [],
      knocks: [],
      decor: [],
      routes: [],
      parts: [],
      flags: {},
      offs: [],
      check: 0,
      falls: 0,
      hits: 0,
      beads: 0,
      won: false,
      timers: [],
      clock: 0,
    };
  let moves = null;
  const S = () => moves.stage;
  const place = {
    rim: FAR,
    start: { x: 0, y: 30, z: 0, yaw: Math.PI },
    blocks: [],
    solids: L.solids,
    hits: [],
    dummies: near,
    gate: { x: FAR, y: 0, z: FAR, yaw: 0, dx: 0, dz: 1, posts: [], off: true },
    hook: {
      tug(x, z) {
        S()?.hero.swing?.hook?.tug?.(x, z);
      },
    },
    floorAt: (x, z, y = 200) => floorAt(L.solids, x, z, y, 0, 0.05, {})?.y ?? 0,
    wallAt: (x, y, z) => wallAt(L.solids, x, y, z),
    mark() {},
    tick() {},
    reset() {},
  };
  // Slime at this place: the pool whose column holds the point. null = none.
  L.poolAt = (x, y, z) => {
    let best = null;
    for (const p of L.pools)
      if (p.on !== false && y > p.y - p.deep && y < p.y + (p.over ?? 60) && p.inside(x, z) && (!best || p.y > best.y))
        best = p;
    return best;
  };
  L.later = (time, run) => L.timers.push({ time, run });
  const stage = {
    springs: [],
    grips: [],
    gates: [],
    cables: [],
    waves: [],
    walls: [],
    crates: [],
    freed: 0,
    later: L.later,
    // In slime he goes under. Where slime or floor is far, he falls 12 m below his last footing and no further, unless there is ground to land on.
    killY() {
      const h = S().hero,
        p = L.poolAt(h.x, h.y, h.z),
        low = p ? p.y - 0.22 : 3;
      if (h.state !== 'air') {
        own.y = h.y;
        return low;
      }
      return h.below && h.groundY > low ? low : max(low, own.y - 12);
    },
    danger(h) {
      return (
        L.things.some((t) => t.danger?.(h)) ||
        L.pools.some((p) => p.high !== undefined && p.inside(h.x, h.z) && h.y < p.high + 0.1 && h.y > p.y - p.deep)
      );
    },
    overhead(h, before) {
      for (const s of L.sponges) if (s.catch?.(S(), h, before)) return true;
      return bodies(S(), h, before);
    },
    mayAttack(foe) {
      const s = S();
      return (
        s.status === 'live' &&
        isFree(s.hero) &&
        s.foes.filter(
          (f) => f !== foe && !f.dead && !f.fixed && (f.phase === 'wind' || f.phase === 'strike') && s.near(f, 11),
        ).length < 2
      );
    },
    blow(from, o = {}) {
      const s = S(),
        h = s.hero;
      if (h.hp <= 0 || s.status !== 'live') return 'miss';
      if (o.clap !== false && clapping(h)) {
        caughtBlow(s, o.at || from, o.silent);
        if (!o.silent) from.stun?.(s);
        return 'caught';
      }
      return hurt(s, o.at || from, o) ? 'hurt' : 'miss';
    },
    launch(o) {
      launch(S(), o);
    },
    drop(h) {
      dropCargo(S(), h);
    },
    wave(x, y, z, limit, speed, from) {
      S().waves.push({ x, y, z, r: 0.6, limit, speed, from });
    },
    boom(x, y, z, r, own) {
      boom(S(), x, y, z, r, own);
    },
    revive() {},
    snapCamera() {
      S().camera.find(S().hero);
    },
  };
  moves = makeMoves(place, calm, { stage, lift: (kind) => LIFT[kind] ?? 2.14, gather, after });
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
  L.hero = () => s.hero;
  s.cables = [];
  s.freed = 0;
  makeCourse();

  function makeCourse() {
    const k = makeKit(L);
    course(k);
    L.kit = k;
  }

  // Before he moves: everything that carries, presses or floats has already moved.
  function gather() {
    const dt = own.dt,
      h = s.hero; // the very step moves.js takes, or belts and pools run at another speed than he does on 75, 90, 144, 240 Hz
    L.time += dt;
    if (!L.won) L.clock += dt;
    if (h.carry && !h.carry.foe) h.carry.foe = {}; // a caught block has nobody in it, but moves.js asks
    near.length = 0;
    for (const f of L.foes) if (!f.dead && (f.boss || hypot(f.x - h.x, f.z - h.z) < AWAKE)) near.push(f);
    for (const p of L.pools) p.tick?.(L, dt);
    for (const t of L.things)
      if (t.always || !t.at || hypot(t.at.x - h.x, t.at.z - h.z) < (t.range ?? 60)) t.before?.(L, dt);
    for (const p of L.sponges) p.before(L, dt);
    for (const f of near) if (f.grab) s.holds.push(f.grab);
    for (const g of s.grips) if (s.near(g, 14)) s.holds.push(g);
    for (const t of L.things) {
      if (t.hold && !t.hold.off && s.near(t.hold, 16)) s.holds.push(t.hold);
      if (t.target && !t.target.dead && s.near(t.target, 20)) s.targets.push(t.target);
    }
    for (const p of L.sponges) if (p.target && s.near(p.target, 20)) s.targets.push(p.target);
    s.targets = s.targets.filter((t) => !t.dead);
  }
  function after(_, dt) {
    const h = s.hero;
    tickMissiles(s, dt);
    tickWaves(s, dt);
    for (const t of L.things)
      if (t.always || !t.at || hypot(t.at.x - h.x, t.at.z - h.z) < (t.range ?? 60)) t.tick?.(L, dt);
    for (const c of s.springs) c.age += dt;
    for (const g of s.grips) g.age += dt;
    pickUp(h);
    checkpoints(h);
    const due = [];
    L.timers = L.timers.filter((t) => ((t.time -= dt) > 0 ? true : (due.push(t), false)));
    for (const t of due) t.run();
    // Where he came back to may lie under slime by now: then the last checkpoint it is. A fall never ends in a loop of falls.
    if (h.state === 'dead' && h.age > 1.4) L.restart();
  }
  function pickUp(h) {
    for (const g of L.gems) {
      if (g.taken || abs(g.x - h.x) > 4 || abs(g.z - h.z) > 4) continue;
      const d = hypot(g.x - h.x, g.y - h.y - 0.7, g.z - h.z);
      if (d < 1.05 || (h.state === 'swing' && d < 1.9) || (h.state === 'cable' && d < 1.6)) {
        g.taken = true;
        L.beads++;
        L.emit('gem', { x: g.x, y: g.y, z: g.z, n: L.beads });
        if (L.beads % 25 === 0 && h.hp < h.max) {
          h.hp++;
          L.emit('heal', {});
        }
      }
    }
    for (const f of L.friends)
      if (!f.free && !f.jar && hypot(f.x - h.x, f.z - h.z) < 1.5 && abs(f.y - h.y) < 1.6) L.free(f);
  }
  L.free = (f) => {
    if (f.free) return;
    f.free = true;
    f.t = L.time;
    s.freed++;
    L.emit('friend', { x: f.x, y: f.y + 0.6, z: f.z, id: f.id, n: s.freed, of: L.friends.length });
  };
  function checkpoints(h) {
    if (h.state !== 'ground') return;
    L.checks.forEach((c, i) => {
      if (!c.rung && hypot(c.x - h.x, c.z - h.z) < c.r && abs(c.y - h.y) < 1.5) {
        c.rung = true;
        if (i > L.check) L.check = i;
        h.hp = min(h.max, h.hp + 2);
        L.emit('check', { x: c.x, y: c.y, z: c.z, i, name: c.name, part: c.part });
      }
    });
  }
  // Put him down at checkpoint i, everything around as it is.
  // A moment to look at something: L.film([{ eye: [x, y, z], at: [x, y, z], eyeTo?, atTo?, time }, ...]). He stands still and safe meanwhile; any button ends it.
  // An eye far away is a cut, there and back: a flight would go through walls.
  // The page looks at L.show = { eye, at, blend 0..1 }. Shots after the first are cuts.
  L.film = (shots) => {
    const h = s.hero,
      e = shots[0].eye;
    L.show = {
      cut: hypot(e[0] - h.x, e[1] - h.y, e[2] - h.z) > 26,
      shots,
      i: 0,
      t: 0,
      all: 0,
      blend: 0,
      end: 0,
      eye: [...shots[0].eye],
      at: [...shots[0].at],
    };
    L.emit('film', { n: shots.length });
  };
  L.skipFilm = () => {
    if (L.show && L.show.all > 0.5 && !L.show.end) L.show.end = 1e-6;
  };
  function roll(dt) {
    const f = L.show,
      c = f.shots[f.i],
      u = min(1, f.t / c.time),
      k = u * u * (3 - 2 * u);
    f.t += dt;
    f.all += dt;
    s.hero.inv = max(s.hero.inv ?? 0, 0.5);
    for (let a = 0; a < 3; a++) {
      f.eye[a] = c.eye[a] + ((c.eyeTo ?? c.eye)[a] - c.eye[a]) * k;
      f.at[a] = c.at[a] + ((c.atTo ?? c.at)[a] - c.at[a]) * k;
    }
    if (f.t >= c.time) {
      if (f.i < f.shots.length - 1) {
        f.i++;
        f.t = 0;
      } else f.end ||= 1e-6;
    }
    if (f.end) {
      f.end += dt;
      const b = f.cut ? 0 : max(0, 1 - f.end / 0.7);
      f.blend = min(f.blend, b * b * (3 - 2 * b));
      if (b <= 0) {
        L.show = null;
        L.emit('filmend', {});
      }
    } else {
      const b = f.cut ? 1 : min(1, f.all / 0.6);
      f.blend = b * b * (3 - 2 * b);
    }
  }
  L.restart = (i = L.check, full = true) => {
    L.show = null;
    const c = L.checks[i];
    Object.assign(s.hero, makePipState(c), { hp: full ? PIP.hp : s.hero.hp, inv: 1.2 });
    s.status = 'live';
    s.freeze = 0;
    sendHome(s, true);
    L.check = i;
    L.camera.find(s.hero);
    L.emit('restart', { i });
  };
  // What is kept when the page is closed: a plain object. L.load(o) before the first tick. Bosses beaten stay beaten through L.flags; the great drain is done again.
  L.found = new Set();
  L.on('secret', (e) => L.found.add(e.id));
  L.save = () => ({
    v: 1,
    n: L.gems.length,
    check: L.check,
    rung: L.checks.map((c) => +!!c.rung),
    gems: L.gems.flatMap((g, i) => (g.taken ? [i] : [])),
    friends: L.friends.flatMap((f, i) => (f.free ? [i] : [])),
    found: [...L.found],
    flags: Object.fromEntries(['guzzler', 'press', 'squeezer'].filter((n) => L.flags[n]).map((n) => [n, L.flags[n]])),
    clock: L.clock,
    falls: L.falls,
    hits: L.hits,
  });
  L.load = (o) => {
    if (o?.v !== 1 || o.n !== L.gems.length || !(o.check > 0)) return false;
    for (const i of o.gems) if (L.gems[i]) L.gems[i].taken = true;
    L.beads = o.gems.length;
    o.rung.forEach((r, i) => {
      if (L.checks[i]) L.checks[i].rung = !!r;
    });
    for (const i of o.friends) {
      const f = L.friends[i];
      if (f) {
        f.free = true;
        f.jar = null;
        f.t = -20 - i;
        s.freed++;
      }
    }
    for (const id of o.found) L.found.add(id);
    Object.assign(L.flags, o.flags);
    Object.assign(L, { clock: o.clock, falls: o.falls, hits: o.hits });
    L.restart(o.check);
    return true;
  };
  L.win = () => {
    if (L.won) return;
    L.won = true;
    s.status = 'won';
    setState(s.hero, 'ground');
    L.emit('won', { time: L.clock, beads: L.beads, freed: s.freed });
  };
  L.on('fall', () => L.falls++);
  L.on('hurt', () => L.hits++);
  L.on('respawn', (e) => {
    const h = s.hero,
      p = L.poolAt(h.x, h.y, h.z),
      f = floorAt(s.solids, h.x, h.z, h.y, 0.2, 0.5, under);
    if (!f || h.y < (p?.high ?? p?.y ?? -FAR) + 0.1) {
      const c = L.checks[L.check];
      Object.assign(h, { x: c.x, y: c.y, z: c.z, yaw: c.yaw });
      h.safe = { x: c.x, y: c.y, z: c.z, yaw: c.yaw };
      L.camera.find(h);
    }
  });
  L.reset = () => {
    for (const off of L.offs) off();
    L.offs.length = 0;
    // Everything new. The course is built again from nothing, so no half-finished state is left anywhere.
    for (const n of [
      'things',
      'sponges',
      'pools',
      'gems',
      'friends',
      'foes',
      'zones',
      'checks',
      'hazards',
      'decor',
      'routes',
      'parts',
      'timers',
    ])
      L[n].length = 0;
    L.found.clear();
    L.hidden = [];
    L.solids.length = 0;
    Object.assign(L, { flags: {}, check: 0, falls: 0, hits: 0, beads: 0, won: false, time: 0, clock: 0 });
    near.length = 0;
    moves.reset();
    Object.assign(s, {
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
    makeCourse();
    L.camera.zones = L.zones;
    L.restart(from);
  };
  s.hurled = new Hurled();
  L.camera.zones = L.zones;
  L.checks.length && L.restart(from);
  L.tick = (dt, want) => {
    if (L.show) {
      roll(dt);
      want = STILL;
    }
    const d = min(dt, 11 / 120);
    own.dt = d / max(1, ceil(d * 120 - 0.02));
    moves.tick(dt, want);
    return L.me;
  };
  L.land = (floor, y) => land(s, s.hero, floor, y);
  L.pressInto = (pad) => pressInto(s, s.hero, pad);
  L.bounce = (height, power, at) => bounce(s, s.hero, height, power, at);
  return L;
}
