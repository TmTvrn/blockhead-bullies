// The fight without a picture: the original game's hero (hero-v2/moves.js, untouched) against one or two of the crew on a round floor with a low wall. Runs in the page and under node (play.mjs).
//   const A = makeArena({ calm });
//   A.enter([body, body?])               bodies of body.js. Everything begins anew
//   A.tick(dt, { x, z })                 stick in the WORLD. The bodies are posed in here: what touches whom is asked of their real shells
//   A.press / A.release / A.me / A.camera / A.on(name, fn)     as in moves.js
//   A.foes [Fighter]   A.crates   A.shots   A.over -> null | { how: 'friend' | 'burst', time }     A.time   A.falls (how often he went down)
// Events besides those of moves.js: strike { foe, clip } · toolOff · tough · surrender · helps · crack · ko · crate · lost (he is down) · up · shut (a fist rang on him)
//
// A round: he walks up, begins one of his attacks (his own clip with its own tell), locks his aim at two thirds of the wind-up, strikes, stands open, starts again.
//   Shut (standing, walking, winding up, striking): the first fist of a round counts, the others only ring. Open (recover, dizzy, laughing): every fist counts, three at most, then he hops back.
//   A big fist counts as two of them.
//   A clap at the right moment stops the blow: he is dizzy. From the second clap on his nearest tool sits loose as well, and both hands (the hands button close to it) or the next fist take it off at once.
//   From the floor his fists go for the brass, out of a jump for the face.
import { Solid, rect, floorAt, wallAt } from '../../../game/src/game/course/solids.js';
import { makePipState } from '../../../game/src/game/hero/body.js';
import { caughtBlow, clapping, hurt } from '../../../game/src/game/hero/blows.js';
import { pickUp } from '../../../game/src/game/hero/carry.js';
import { sendHome } from '../../../game/src/game/hero/mitts.js';
import { boom, launch, tickMissiles, tickWaves } from '../../../game/src/game/systems/missiles.js';
import { makeMoves } from '../../hero-v2/moves.js';
import { FIST_Y, Fighter } from './fighter.js';
import { ROOM } from './mover.js';
const { sin, cos, atan2, hypot, min, PI } = Math,
  FAR = 1e5;
const CRATES = [
  [-6.6, -4.6, 0.3],
  [7.2, -2.4, -0.5],
  [6.4, -3.7, 0.2],
  [-7.6, 2.8, 0.9],
  [4.9, 7.2, 0.15],
  [-3.6, 7.9, -0.35],
];
// `lifted` hears where the hero has picked it up
function crateAt(x, z, yaw, lifted) {
  const c = { x, z, yaw, top: 0.92, gone: false };
  const a = cos(yaw),
    b = sin(yaw),
    h = 0.46;
  c.solid = new Solid({
    id: 'crate',
    skin: 'crate',
    x,
    z,
    top: 0.92,
    depth: 1.5,
    poly: rect(h * 2, h * 2, 0.06).map(([u, v]) => [u * a + v * b, v * a - u * b]),
  });
  c.hold = {
    kind: 'crate',
    x,
    y: 0.5,
    z,
    range: 1.75,
    cone: 0.8,
    off: false,
    take(stage) {
      c.gone = true;
      c.solid.on = false;
      c.hold.off = true;
      pickUp(stage, { kind: 'cube', wide: 0.46, foe: {}, yaw }, { x, y: 0.46, z });
      lifted({ x, y: 0.5, z });
    },
  };
  return c;
}
const found = {}; // what the last fist touched

export function makeArena({ calm = false } = {}) {
  const solids = [new Solid({ id: 'floor', skin: 'stone', x: 0, z: 0, top: 0, depth: 6, poly: rect(120, 120) })],
    foes = [],
    crates = [],
    timers = [],
    S = () => moves.stage,
    eye = { x: 0, z: 0, awake: true, dead: false, view: { dist: 0.6, lift: 0.35 } };
  let moves = null,
    press = 0,
    last = 0,
    over = null,
    falls = 0,
    bodies = [],
    clock = 0;
  const place = {
    rim: ROOM - 0.55,
    start: { x: 0, y: 0, z: 5.2, yaw: PI },
    blocks: [],
    solids,
    hits: [],
    dummies: [],
    gate: { x: FAR, y: 0, z: FAR, yaw: 0, dx: 0, dz: 1, posts: [], off: true },
    hook: { tug() {}, hold: {} },
    floorAt: (x, z, y = 50) => floorAt(solids, x, z, y, 0, 0.05, {})?.y ?? 0,
    wallAt: (x, y, z) => wallAt(solids, x, y, z),
    mark() {},
    tick() {},
    reset() {},
  };
  const stage = {
    springs: [],
    gates: [],
    waves: [],
    crates: [],
    walls: [],
    freed: 0,
    later(time, run) {
      timers.push({ time, run });
    },
    revive() {},
    blow(from, o = {}) {
      const s = S(),
        h = s.hero;
      if (h.hp <= 0 || s.status !== 'live' || over) return 'miss';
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
      const c = h.carry;
      h.carry = null;
      if (c) S().emit({ type: 'crate', kind: c.kind, x: h.x, y: h.y + 1.8, z: h.z });
    },
    boom(x, y, z, r, own) {
      boom(S(), x, y, z, r, own);
    },
    wave(x, y, z, limit, speed, from) {
      S().waves.push({ x, y, z, r: 0.6, limit, speed, from });
    },
    strike,
  };
  moves = makeMoves(place, calm, { stage, lift: (kind) => (kind === 'rocket' ? 2.02 : 2.14), gather, after });
  const s = moves.stage,
    on = moves.events.on.bind(moves.events),
    emit = (type, o) => s.emit({ type, x: s.hero.x, y: s.hero.y, z: s.hero.z, ...o });
  // One press of the button is one blow, however many fists fly.
  for (const n of ['punch', 'double'])
    on(n, () => {
      press++;
      for (const m of s.mitts)
        if (m.phase === 'out' && m.age === 0) {
          m.press = press;
          m.pressAt = s.time;
        }
      for (const f of foes) f.aim = f.spot.on ? f.spot.which : 0;
    });

  // ---- the hero's fists
  function strike(m, r) {
    const h = s.hero,
      close = m.dist < 0.5,
      back = close ? hypot(m.x - h.x, m.y - h.y - FIST_Y, m.z - h.z) : 0.3,
      ox = close ? h.x : m.x - m.dx * 0.3,
      oy = close ? h.y + FIST_Y : m.y - m.dy * 0.3,
      oz = close ? h.z : m.z - m.dz * 0.3,
      tip = m.big ? 0.42 : 0.18;
    for (const c of crates)
      if (!c.gone && !m.struck.includes(c) && m.y < 1.15 && hypot(c.x - m.x, c.z - m.z) < 0.5 + r * 0.5) {
        m.struck.push(c);
        smash(c, atan2(m.dx, m.dz));
        return 'hit';
      }
    for (const f of foes) {
      if (f.dead || f.waiting || m.struck.includes(f) || hypot(f.x - m.x, f.z - m.z) > f.reach + 1.2) continue;
      let dx = m.dx,
        dy = m.dy,
        dz = m.dz;
      if (close && back > 0.05) {
        dx = (m.x - ox) / back;
        dy = (m.y - oy) / back;
        dz = (m.z - oz) / back;
      }
      const shell = f.body.skin.cast(ox, oy, oz, dx, dy, dz, back + tip, found),
        at = shell ? { x: found.x, y: found.y, z: found.z } : f.brush(m, tip);
      if (!at) continue;
      m.struck.push(f);
      return f.blow({
        point: at,
        dir: { x: m.dx, y: m.dy, z: m.dz },
        shell,
        kind: 'fist',
        big: m.big > 0,
        dmg: m.dmg,
        press: m.press,
        at: m.pressAt,
        yaw: atan2(m.dx, m.dz),
      });
    }
    return null;
  }
  function smash(c, yaw) {
    if (c.gone) return;
    c.gone = true;
    c.solid.on = false;
    c.hold.off = true;
    emit('crate', { kind: 'cube', x: c.x, y: 0.5, z: c.z, yaw });
    const h = s.hero;
    if (h.hp > 0 && h.hp < h.max) {
      h.hp++;
      emit('heal', {});
    }
  }

  // ---- before and after every step of his
  function gather() {
    const h = s.hero;
    if (h.carry && !h.carry.foe) h.carry.foe = {};
    s.targets = foes.filter((f) => f.spot.on && !f.dead).map((f) => f.spot);
    const near = foes.some((f) => !f.dead && !f.ghost && hypot(f.x - h.x, f.z - h.z) < f.r + 2.6);
    for (const c of crates) {
      c.hold.off = c.gone || near || !!h.carry;
      if (!c.hold.off) s.holds.push(c.hold);
    }
    for (const f of foes) for (const g of f.holds) if (!g.off) s.holds.push(g);
  }
  function after(_, dt) {
    const h = s.hero,
      d = hypot(h.x, h.z),
      rim = ROOM - 0.42;
    if (d > rim) {
      h.x *= rim / d;
      h.z *= rim / d;
    }
    tickMissiles(s, dt);
    tickWaves(s, dt);
    for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].time -= dt) <= 0) timers.splice(i, 1)[0].run();
    // He is never out. A moment on his back, then he stands up with all his beads, and the fight goes on where it was.
    if (h.state === 'dead' && h.age > 1.5) {
      const { x, z, yaw } = h;
      Object.assign(h, makePipState({ x, y: 0, z, yaw }), { inv: 2.2, vy: 5 });
      h.state = 'air';
      s.status = 'live';
      sendHome(s, true);
      emit('up', {});
    }
  }
  on('dead', () => {
    falls++;
    emit('lost', {});
  });

  // What a Fighter knows of all this
  const world = {
    calm,
    s,
    moves,
    foes,
    crates,
    timers,
    emit,
    smash,
    done,
    nextPress: () => ++press,
    get bodies() {
      return bodies;
    },
    get over() {
      return over;
    },
    // the camera he is seen by, if there is one
    get lens() {
      return A.lens;
    },
  };
  function done() {
    if (foes.every((f) => f.dead || f.ghost)) {
      over = { how: foes.every((f) => f.dead) ? 'burst' : foes.some((f) => f.dead) ? 'both' : 'friend', time: clock };
      emit('over', over);
    }
  }

  // ---- beginning
  function enter(list) {
    for (const b of bodies) {
      b.burst?.reset();
      b.me.damage?.clear?.();
      b.me.root.visible = false;
    }
    bodies = list;
    foes.length = crates.length = timers.length = 0;
    solids.length = 1;
    over = null;
    falls = 0;
    clock = 0;
    moves.reset();
    Object.assign(s, { shots: [], waves: [], status: 'live', freeze: 0, boss: eye });
    last = 0;
    list.forEach((b, i) => {
      b.burst?.reset();
      b.me.damage?.clear?.();
      b.me.root.visible = true;
      const x = list.length > 1 ? (i ? 3.4 : -3.4) : 0;
      const f = new Fighter(world, b, x, -3.6 - (list.length > 1 ? 0.6 : 0), 0);
      f.rest = 0.9 + i * 1.4;
      f.turns = i;
      f.waiting = !!b.waiting;
      foes.push(f);
    });
    for (const [x, z, yaw] of CRATES) {
      const c = crateAt(x, z, yaw, (at) => emit('lift', at));
      solids.push(c.solid);
      crates.push(c);
    }
    frame(0);
    moves.camera.find(s.hero);
  }
  function frame(dt) {
    let x = 0,
      z = 0,
      n = 0;
    for (const f of foes) {
      f.frame(dt);
      if (!f.dead) {
        x += f.x;
        z += f.z;
        n++;
      }
    }
    if (n) {
      eye.x = x / n;
      eye.z = z / n;
    }
    eye.dead = !n;
    eye.awake = n > 0;
  }
  const A = {
    lens: null,
    foes,
    crates,
    on,
    emit,
    enter,
    ROOM,
    me: moves.me,
    stage: s,
    camera: moves.camera,
    press: moves.press,
    release: moves.release,
    get shots() {
      return s.shots;
    },
    get waves() {
      return s.waves;
    },
    get over() {
      return over;
    },
    get falls() {
      return falls;
    },
    get time() {
      return clock;
    },
    tick(dt, want) {
      const d = min(dt, 11 / 120);
      if (!over) clock += d;
      moves.tick(d, want);
      const t = s.time - last;
      last = s.time;
      frame(min(0.1, t));
      return moves.me;
    },
  };
  return A;
}
