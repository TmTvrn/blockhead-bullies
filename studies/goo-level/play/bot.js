// Plays the level by itself with the same stick and buttons a player has. Follows what the parts wrote with k.route(...).
//   run [x, z]          go there on foot                jump [x, z] | () => [x, z]    get onto whatever is there, with the hand-up if it takes one. when: cond() before the take-off, double: always both jumps
//   fly [x, z]          steer there, already in the air  chase () => sponge            as jump, onto something that drifts past
//   wait cond, max      stand and wait, again: cond() goes `back` steps                   punch () => target, until     fight seconds       until nobody near is left
//   hook [x, y, z], to  swing across                     tug thing, until              ride [[x, y, z]..], until
// const bot = makeBot(L, { from: 'p1', clumsy: 0..1 }); bot.tick(dt) gives the stick; bot.done, bot.log, bot.failed
import { floorAt } from '../../../game/src/game/course/solids.js';
const { hypot, sin, cos, atan2, sqrt, max, min, random } = Math;
export function makeBot(L, { from = null, clumsy = 0, log = () => {}, only = null, limit = 40 } = {}) {
  const steps = [];
  let on = !from;
  for (const r of L.routes) {
    if (r.part === from) on = true;
    if (on && (!only || r.part === only)) r.steps.forEach((s, i) => steps.push({ ...s, part: r.part, n: i }));
  }
  const bot = { i: 0, t: 0, time: 0, done: false, failed: null, steps, falls: 0, tries: 0, log: [] },
    h = () => L.s.hero,
    want = { x: 0, z: 0 },
    un = {};
  let held = 0,
    gap = 0,
    was = 'ground',
    jumped = false,
    doubled = false,
    lag = 0,
    bounced = false,
    hooked = false;
  const floor = (x, z, y = 300, foot = 0.1) => floorAt(L.solids, x, z, y, foot, 0, un)?.y ?? -99;
  const tap = (n, time = 0.05) => {
    if (gap > 0) return false;
    L.press[n]();
    held = time;
    gap = 0.12;
    held_ = n;
    return true;
  };
  let held_ = null;
  const go = (x, z, m = 1) => {
    const a = h(),
      dx = x - a.x,
      dz = z - a.z,
      d = hypot(dx, dz) || 1,
      w = clumsy ? (random() - 0.5) * clumsy * 0.6 : 0,
      k = min(m, max(0.12, d * 1.6));
    want.x = ((dx * cos(w) - dz * sin(w)) / d) * k;
    want.z = ((dz * cos(w) + dx * sin(w)) / d) * k;
    return d;
  };
  const next = () => {
    const s = steps[bot.i];
    bot.log.push({ part: s.part, n: s.n, t: +bot.t.toFixed(2) });
    bot.i++;
    bot.t = 0;
    jumped = doubled = bounced = hooked = false;
    bot.tries = 0;
    lag = clumsy * random() * 0.35;
    if (bot.i >= steps.length) bot.done = true;
  };
  const aimOf = (s) => {
    const v =
      s.jump ??
      s.fly ??
      s.run ??
      (s.chase &&
        (() => {
          const p = s.chase();
          return [p.x + p.solid.vx * 0.35, p.z + p.solid.vz * 0.35];
        }));
    return typeof v === 'function' ? v() : v;
  };
  L.on('bounce', () => (bounced = true));
  L.on('hook', () => (hooked = true));
  L.on('respawn', () => rewind());
  L.on('restart', () => rewind());
  function rewind() {
    if (bot.done || !steps.length) return;
    bot.falls++;
    log(`  fell at ${steps[bot.i].part}.${steps[bot.i].n}`);
    const a = h();
    for (let i = bot.i; i >= 0; i--) {
      const v = steps[i].run ?? (typeof steps[i].jump === 'function' ? null : steps[i].jump);
      if (v && hypot(v[0] - a.x, v[1] - a.z) < 5 && Math.abs(floor(v[0], v[1], a.y + 2) - a.y) < 1.5) {
        bot.i = steps[i].run ? i : i + 1;
        break;
      }
      if (i && steps[i].part !== steps[i - 1].part) {
        bot.i = i;
        break;
      }
    }
    bot.t = 0;
    jumped = doubled = bounced = hooked = false;
  }
  function leap(s, x, z) {
    const a = h(),
      d = go(x, z),
      ty = s.ty ?? floor(x, z);
    if (a.state === 'press') {
      if (d < 2.2) return next();
      return;
    }
    if (a.state === 'ground') {
      if ((jumped || bounced || s.fly) && a.age > 0.02 && d < 2.6 && Math.abs(a.y - ty) < 1.2) return next();
      if (jumped && a.age > 0.05) {
        jumped = doubled = false;
        if (++bot.tries > 6) bot.failed ??= 'jumped six times';
      }
      if (!jumped && d < 1.2 && Math.abs(a.y - ty) < 0.5) return next();
      if (s.when && !s.when()) {
        want.x = want.z = 0;
        if (hypot(a.vx, a.vz) > 1) return;
        return;
      }
      if (s.chase && d > 5.6 && bot.t < 9) {
        want.x = want.z = 0;
        const e = floor(a.x, a.z - 0.9, a.y + 0.3);
        if (e > a.y - 0.5) want.z = -0.5;
        return;
      }
      const l = hypot(x - a.x, z - a.z) || 1,
        ux = (x - a.x) / l,
        uz = (z - a.z) / l,
        f = floor(a.x + ux * 0.55, a.z + uz * 0.55, a.y + 0.38),
        wall = floor(a.x + ux * 1.3, a.z + uz * 1.3, a.y + 5) > a.y + 0.45,
        clear = f < a.y - 0.5;
      if ((clear && (lag -= 1 / 60) <= 0) || wall || s.now) {
        if (tap('jump', 0.45)) jumped = true;
      }
    } else if (a.state === 'air') {
      const fall = a.vy,
        top = a.y,
        tt = (fall + sqrt(max(0, fall * fall + 2 * 36 * max(0.01, top - ty)))) / 36,
        reach = 7.4 * tt,
        low = top < ty - (fall > 0 ? 0 : 0.0);
      if (
        !doubled &&
        jumped !== null &&
        fall < 1.2 &&
        !a.spent &&
        a.air > 0.1 &&
        (s.double || low || reach < d - 1.1)
      ) {
        if (tap('jump', 0.4)) doubled = true;
      }
      if (d < 0.6) ((want.x *= 0.4), (want.z *= 0.4));
    } else if (a.state === 'hang') go(x, z);
  }
  const foes = (r) =>
    L.foes
      .filter((f) => !f.dead && !f.doomed && hypot(f.x - h().x, f.z - h().z) < r && Math.abs(f.y - h().y) < 3)
      .sort((p, q) => hypot(p.x - h().x, p.z - h().z) - hypot(q.x - h().x, q.z - h().z));
  bot.tick = (dt) => {
    want.x = want.z = 0;
    if (bot.done || bot.failed) {
      L.release.all();
      return want;
    }
    bot.time += dt;
    bot.t += dt;
    gap = max(0, gap - dt);
    if (held > 0 && (held -= dt) <= 0 && held_) {
      L.release[held_]();
      held_ = null;
    }
    const s = steps[bot.i],
      a = h();
    if (a.state === 'dead' || a.state === 'fall') return want;
    if (bot.t > (s.max ?? limit) + 5) {
      bot.failed = 'too long';
      return want;
    }
    if (s.wait) {
      if (s.wait()) next();
      else if (s.again && bot.t > 1 && s.again()) {
        bot.i -= s.back ?? 1;
        bot.t = 0;
      }
    } else if (s.run) {
      const d = go(...s.run);
      if (s.until ? s.until() : d < 0.55 && a.state === 'ground') next();
    } else if (s.jump || s.fly || s.chase) leap(s, ...aimOf(s));
    else if (s.punch) {
      if (s.until?.()) next();
      else {
        const t = s.punch(),
          d = hypot(t.x - a.x, t.z - a.z);
        if (d > 3.6) go(t.x, t.z);
        else {
          go(t.x, t.z, 0.05);
          if (bot.t % 0.5 < dt) {
            a.yaw = atan2(t.x - a.x, t.z - a.z);
            tap('hands');
          }
        }
      }
    } else if (s.fight) {
      const f = foes(11)[0];
      if (!f || bot.t > s.fight) next();
      else {
        const d = hypot(f.x - a.x, f.z - a.z);
        if (d > 4.4) go(f.x, f.z, 0.7);
        else if (d < 2.2 && floor(a.x * 2 - f.x, a.z * 2 - f.z, a.y + 0.4) > a.y - 0.5)
          go(a.x * 2 - f.x, a.z * 2 - f.z);
        if (d < 5.5 && bot.t % 0.24 < dt) {
          a.yaw = atan2(f.x - a.x, f.z - a.z);
          tap('hands');
        }
      }
    } else if (s.hook) {
      const [x, , z] = s.hook;
      if (!hooked) {
        const d = go(x, z);
        if (a.state === 'ground' && ((jumped = false), true)) {
          const f = floor(a.x + want.x * 0.6, a.z + want.z * 0.6, a.y + 0.38);
          if (f < a.y - 0.5 || d < 6) tap('jump', 0.3);
        } else if (a.state === 'air' && a.vy < 6 && L.s.focus?.kind === 'hook') tap('hands');
      } else {
        s.ty ??= floor(s.to[0], s.to[2] ?? s.to[1]);
        if (a.state === 'swing') go(s.to[0], s.to[2] ?? s.to[1]);
        else {
          jumped = true;
          bounced = true;
          leap(s, s.to[0], s.to[2] ?? s.to[1]);
        }
      }
    } else if (s.tug) {
      if (s.until()) next();
      else {
        const g = s.tug.hold,
          d = hypot(g.x - a.x, g.z - a.z);
        if (a.state !== 'tug') {
          if (d > 2.6) go(g.x, g.z);
          else {
            a.yaw = atan2(g.x - a.x, g.z - a.z);
            if (bot.t % 0.3 < dt) tap('hands');
          }
        }
      }
    } else if (s.ride) {
      if (s.until()) next();
      else {
        let b = 0,
          best = 1e9;
        s.ride.forEach(([x, y, z], i) => {
          const d = hypot(x - a.x, z - a.z);
          if (d < best && Math.abs(y - a.y) < 8) {
            best = d;
            b = i;
          }
        });
        const p = s.ride[min(s.ride.length - 1, b + 2)];
        go(p[0], p[2], 0.7);
      }
    }
    void was;
    return want;
  };
  bot.where = () => {
    const s = steps[bot.i],
      a = h();
    return `${s?.part}.${s?.n} ${JSON.stringify(s, (k, v) => (typeof v === 'object' && v && !Array.isArray(v) && k ? 'thing' : typeof v === 'function' ? 'fn' : v))?.slice(0, 120)} t=${bot.t.toFixed(1)} at ${a.x.toFixed(1)}, ${a.y.toFixed(1)}, ${a.z.toFixed(1)} ${a.state} hp ${a.hp}`;
  };
  return bot;
}
