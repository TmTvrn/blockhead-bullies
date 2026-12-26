// The words the level is written in. A part file is `export default (k) => { ... }` and calls these. Every word returns the live object.
// Places are [x, y, z] with y = the height one stands on. Angles: 0 looks to +z, PI/2 to +x, PI to -z.
import { Solid, disc, rect, turned } from '../../../game/src/game/course/solids.js';
import { makeFoe } from '../../../game/src/game/foes/roster.js';
import { cable as runCable } from '../../../game/src/game/course/things/cable.js';
import { Sponge } from './sponge.js';
import { Pool } from './slime.js';
import { ease } from '../../../game/src/core/math.js';
const { sin, cos, hypot, abs, min, max, PI, atan2, floor } = Math;
export const N = PI,
  S = 0,
  E = PI / 2,
  W = -PI / 2;
export { disc, rect, turned, ease };

export function makeKit(L) {
  let ids = 0,
    part = { id: 'start' };
  const k = { L, on: (name, fn) => L.offs.push(L.on(name, fn)), N, S, E, W, disc, rect, turned, ease };
  // ---- order: every word after this belongs to that part (view/ shows and hides by part)
  k.part = (id, title) => {
    part = { id, title };
    L.parts.push(part);
    return part;
  };
  // ---- ground
  // skin: 'deck' floor plates, 'round' round deck, 'pipe' big pipe top, 'wall', 'glass', 'cork' floats, 'roller', 'chute', 'mat', 'stone', 'hidden' = no picture made by itself
  const solid = (skin, [x, y, z], poly, depth = 1.2, more = {}) => {
    const s = new Solid({ id: `${skin}${ids++}`, skin, x, z, top: y, depth, poly });
    Object.assign(s, more, { partId: part.id });
    L.solids.push(s);
    return s;
  };
  k.solid = solid;
  k.deck = (at, w, d, more = {}) =>
    solid('deck', at, turned(rect(w, d, more.cut ?? 0.5), more.yaw ?? 0), more.depth ?? 1.2, { w, d, yaw: 0, ...more });
  k.round = (at, r, more = {}) => solid('round', at, disc(r, 28), more.depth ?? 1.4, { r, ...more });
  k.wall = ([x, y, z], w, h, d, more = {}) =>
    solid('wall', [x, y + h, z], turned(rect(w, d), more.yaw ?? 0), h, { w, d, yaw: 0, slick: true, ...more });
  // A slope: from a to b (both [x, y, z], the middle of its short ends), w wide.
  k.ramp = (a, b, w, more = {}) => {
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      l = hypot(dx, dz),
      yaw = atan2(dx, dz),
      up = (b[1] - a[1]) / l;
    return solid(
      more.skin ?? 'ramp',
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      turned(rect(w, l + 0.1), yaw),
      more.depth ?? 0.6,
      { gx: (up * dx) / l, gz: (up * dz) / l, w, d: l, yaw, a, b, ...more },
    );
  };
  // Rides through points, `period` seconds a leg, with a stop at each. loop: round and round. wake: waits for him.
  k.mover = (at, w, d, path, period, more = {}) => {
    const s = k.deck(at, w, d, { skin: 'lift', move: true, ...more });
    let ride = 0,
      idle = 9;
    return k.thing({
      at: { x: at[0], y: at[1], z: at[2] },
      solid: s,
      before(L_, dt) {
        const n = path.length - 1,
          px = s.x,
          py = s.top,
          pz = s.z;
        let i, u;
        if (more.wake) {
          const on = L.s.hero.floor === s;
          idle = on ? 0 : idle + dt;
          ride = max(0, min(1, ride + ((on ? 1 : idle > 2.2 ? -1 : 0) * dt) / period));
          const v = ease(ride) * n;
          i = min(n - 1, floor(v));
          u = v - i;
        } else {
          const leg = more.loop ? path.length : 2 * n,
            t = ((((L.time + (more.offset ?? 0)) / period) % leg) + leg) % leg;
          i = floor(t);
          u = ease(max(0, min(1, (t - i - 0.12) / 0.76)));
          if (!more.loop && i >= n) {
            i = 2 * n - i - 1;
            u = 1 - u;
          }
        }
        const a = path[i],
          b = path[(i + 1) % path.length];
        s.x = a[0] + (b[0] - a[0]) * u;
        s.top = a[1] + (b[1] - a[1]) * u;
        s.z = a[2] + (b[2] - a[2]) * u;
        k.moved(s, px, py, pz, dt);
      },
    }).solid;
  };
  // Call after moving a solid by hand, with where it was: whoever stands on it goes along.
  k.moved = (s, px, py, pz, dt) => {
    s.vx = (s.x - px) / dt;
    s.vy = (s.top - py) / dt;
    s.vz = (s.z - pz) / dt;
  };
  // ---- things: { at, before?(L, dt), tick?(L, dt), hold?, target?, danger?(h), always?, range?, view: 'name for the picture', ...anything }
  k.thing = (t) => {
    t.partId = part.id;
    L.things.push(t);
    return t;
  };
  // Something a fist can hit. hit(blow) is called; return 'clink' to bounce him off.
  k.target = (o) => ({
    minor: true,
    dead: false,
    r: 0.6,
    h: 1.2,
    vx: 0,
    vz: 0,
    kind: 'thing',
    ...o,
    hit(s, b) {
      s.freeze = max(s.freeze, 0.03);
      const out = o.hit(b) ?? 'hit';
      s.emit({
        type: out === 'clink' ? 'clink' : 'hit',
        kind: o.kind ?? 'thing',
        x: b.x,
        y: b.y,
        z: b.z,
        yaw: b.yaw,
        power: b.dmg,
      });
      return out;
    },
  });
  // ---- sponge and slime
  k.sponge = (at, size, o = {}) => {
    const s = new Sponge(L, at, size, { id: `sponge${ids++}`, partId: part.id, ...o });
    L.sponges.push(s);
    L.solids.push(s.solid);
    return s;
  };
  k.pool = (o) => {
    const p = new Pool({ id: `pool${ids++}`, partId: part.id, ...o });
    L.pools.push(p);
    return p;
  };
  // A tap that pours on something: { on: true } or opened by a punch for `time` seconds.
  k.tap = ([x, y, z], onto, o = {}) =>
    k.thing({
      view: 'tap',
      at: { x, y, z },
      onto,
      on: false,
      rate: 0.16,
      ...o,
      before(_, dt) {
        if (this.time && this.on && (this.left -= dt) <= 0) this.on = false;
        if (this.on) onto?.soak(this.rate * dt, this);
      },
      open(time) {
        this.on = true;
        if (time) {
          this.time = time;
          this.left = time;
        }
        L.emit('tap', { x, y, z });
      },
    });
  // ---- hands
  k.grip = (x, y, z, o = {}) => {
    const g = { kind: 'grip', range: 11, age: 9, held: false, x, y, z, partId: part.id, ...o };
    L.s.grips.push(g);
    return g;
  };
  k.hook = (x, y, z, o = {}) =>
    k.thing({
      view: 'hook',
      at: { x, y, z },
      lean: { x: 0, z: 0, vx: 0, vz: 0 },
      ...o,
      hold: {
        kind: 'hook',
        range: 12,
        held: false,
        off: false,
        x,
        y,
        z,
        vx: 0,
        vz: 0,
        tug(a, b) {
          this.l.vx += a * 0.12;
          this.l.vz += b * 0.12;
        },
        l: null,
      },
      tick(_, dt) {
        const l = (this.hold.l = this.lean),
          g = L.s.hero.state === 'swing' && L.s.hero.swing.hook === this.hold ? L.s.hero.swing : null;
        for (const [a, v, w] of [
          ['x', 'vx', g?.dx ?? 0],
          ['z', 'vz', g?.dz ?? 0],
        ]) {
          l[v] += (((g ? 0.3 * g.a : 0) * w - l[a]) * (g ? 160 : 26) - l[v] * (g ? 16 : 1.5)) * dt;
          l[a] += l[v] * dt;
        }
      },
    });
  k.cable = (points, o = {}) => {
    const c = runCable(L.s, { points: points.map(([x, y, z]) => ({ x, y, z })), ...o });
    return k.thing({
      view: 'cable',
      at: { x: c.x, y: c.y, z: c.z },
      always: true,
      cable: c,
      hold: c.hold,
      before() {
        const all = L.s.cables,
          i = all.indexOf(c);
        if (this.off) {
          if (i >= 0) all.splice(i, 1);
          c.hold.off = true;
          return;
        }
        if (i < 0) all.push(c);
        c.tick(L.s);
      },
    });
  };
  // Tug it with both hands: pull(p) while he pulls, done() when it is out.
  k.knob = (x, y, z, o) =>
    k.thing({
      view: 'knob',
      at: { x, y, z },
      yaw: 0,
      ...o,
      hold: { kind: 'knob', range: 6.6, cone: 1.25, x, y, z, off: false, pull: o.pull ?? (() => {}), done: o.done },
    });
  k.gate = (x, y, z, yaw, to, o = {}) => {
    const dx = sin(yaw),
      dz = cos(yaw),
      g = {
        arc: 9,
        time: 2,
        x,
        y,
        z,
        yaw,
        dx,
        dz,
        to: { x: to[0], y: to[1], z: to[2] },
        posts: [-1, 1].map((d) => ({ x: x + dz * d * 1.6, y: y + 1.25, z: z - dx * d * 1.6 })),
        partId: part.id,
        ...o,
      };
    L.s.gates.push(g);
    return g;
  };
  // ---- finds
  k.gem = (x, y, z) => {
    const g = { x, y: y + 0.72, z, taken: false, partId: part.id };
    L.gems.push(g);
    return g;
  };
  k.trail = (a, b, n, arc = 0) => {
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0;
      k.gem(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 4 * arc * u * (1 - u), a[2] + (b[2] - a[2]) * u);
    }
  };
  k.ring = ([x, y, z], r, n) => {
    for (let i = 0; i < n; i++) k.gem(x + r * sin((i * 2 * PI) / n), y, z + r * cos((i * 2 * PI) / n));
  };
  // A little sponge fellow. With `jar` he has to be punched out of a glass first.
  k.friend = (id, [x, y, z], o = {}) => {
    const f = { id, x, y, z, yaw: 0, free: false, jar: false, partId: part.id, ...o };
    L.friends.push(f);
    if (f.jar)
      k.thing({
        view: 'jar',
        friend: f,
        at: { x, y, z },
        target: k.target({
          x,
          y,
          z,
          r: 0.75,
          h: 1.6,
          kind: 'jar',
          hit() {
            this.dead = true;
            f.jar = false;
            L.emit('jar', { x, y: y + 0.8, z });
            L.free(f);
          },
        }),
      });
    return f;
  };
  // ---- people. kind: saw bomb walker ... of game/src/game/foes; more: { sight, tier, patrol: [a, b] }
  k.foe = (kind, [x, y, z], o = {}) => {
    const f = makeFoe({ kind, x, y, z, yaw: 0, sight: 12, ...o });
    f.partId = part.id;
    L.foes.push(f);
    return f;
  };
  k.add = (foe) => {
    foe.partId = part.id;
    L.foes.push(foe);
    return foe;
  };
  // ---- the way
  k.check = (name, [x, y, z], yaw, r = 3) => {
    const c = { name, x, y, z, yaw, r, rung: false, part: part.id };
    L.checks.push(c);
    return c;
  };
  // Where the camera looks from while he is nearest to this: yaw is the way it LOOKS, so N = away to -z.
  k.zone = ([x, y, z], r, o = {}) => {
    const v = { x, y, z, r, pitch: 0.42, dist: 13, ...o };
    v.yaw = (o.look ?? N) + PI;
    v.home = v.yaw;
    L.zones.push(v);
    return v;
  };
  // A place that calls: enter(L) once (or every time with again: true) when he is within r and about as high.
  k.trigger = ([x, y, z], r, enter, o = {}) =>
    k.thing({
      at: { x, y, z },
      tick() {
        const h = L.s.hero,
          inside = hypot(h.x - x, h.z - z) < r && abs(h.y - y) < (o.tall ?? 2.5);
        if (inside && !this.was && !(this.done && !o.again)) {
          this.done = true;
          enter(L);
        }
        this.was = inside;
      },
    });
  // Set dressing without any say in the game: view/ makes it. { name, at, yaw, size, ...}
  k.decor = (name, [x, y, z], o = {}) => {
    const d = { name, x, y, z, yaw: 0, size: 1, partId: part.id, ...o };
    L.decor.push(d);
    return d;
  };
  // What the automatic player does here, in order: see play/bot.js.
  k.route = (...steps) => L.routes.push({ part: part.id, steps: steps.flat() });
  // A moment to look at something, see L.film in sim/world.js.
  k.film = (...shots) => L.film(shots.flat());
  k.hurt = (from, o) => L.s.blow(from, { clap: false, ...o });
  return k;
}
