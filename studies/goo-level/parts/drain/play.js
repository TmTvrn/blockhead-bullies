// The drain, off part 3. A sponge on a grate, a tap above it, a warm light below. Wrung three times the grate gives way: down he goes,
// 29 metres, through a string of beads, onto something soft. A half dry pit, a lamp that swings in the dark, and somebody behind the lamp.
// The way back up is a bubble. It is there from the first moment and leaves him beside the hole he fell into.
//   L.flags.drainOpen, L.flags.guzzler = 'burst' | 'friend'
// Blocks: loose sponges to carry (hands), soak (under a running tap, or in his hands under it) and throw.
//   { x, y, z, w 0..1 wet, mine: he had it in his hands   mode: 'loose' 'held' 'flown' 'throat' 'eaten' 'air', yaw, squash, hold }
import { guzzler } from '../../foes/index.js';
import { floorAt } from '../../../../game/src/game/course/solids.js';
import { pickUp } from '../../../../game/src/game/hero/carry.js';
const { sin, cos, hypot, min, max, PI, abs } = Math;
export const PIT = { x: 48, z: -98, y: 14, r: 12.4, floor: 10.4, top: 34 },
  HOLE = { x: 47.5, y: 43, z: -92.5, r: 2.1 },
  BUBBLE = [
    [56.2, 14.05, -93.6],
    [54, 21, -93.2],
    [47.5, 32, -92.5],
    [47.5, 44.3, -92.5],
    [51.4, 43.03, -92.5],
  ];
export default function (k) {
  const { L } = k,
    S = () => L.s,
    under = {};
  k.part('drain', 'The drain');
  // ---- up there: a deck with a hole in it
  const { x: X, y: Y, z: Z } = HOLE;
  for (const [x, z, w, d] of [
    [X, Z + 2.9, 11, 1.6],
    [X, Z - 2.9, 11, 1.6],
    [X - 3.8, Z, 3.4, 4.2],
    [X + 3.8, Z, 3.4, 4.2],
  ])
    k.solid('hidden', [x, Y, z], k.rect(w, d), 1.2);
  const lid = k.solid('hidden', [X, Y, Z], k.disc(HOLE.r + 0.2, 20), 0.4, { move: true });
  const bale = k.sponge([X, Y, Z], [1.35], { kind: 'bale', dry: 1.2, spring: 4.4, w: 1, tint: 'old' }),
    tap = k.tap([X, Y + 5.4, Z], bale, { on: true, rate: 0.3 });
  const grate = k.thing({
    view: 'grate',
    at: { x: X, y: Y, z: Z },
    n: 0,
    open: 0,
    shake: 0,
    range: 40,
    tick(_, dt) {
      this.shake = max(0, this.shake - dt * 1.6);
      if (L.flags.drainOpen) this.open = min(1, this.open + dt * 2.2);
    },
  });
  bale.onWring = (n) => {
    if (n < 0.4 || L.flags.drainOpen) return;
    grate.n++;
    grate.shake = 1;
    L.emit('creak', { x: X, y: Y, z: Z, n: grate.n });
    if (grate.n >= 3) {
      L.flags.drainOpen = true;
      tap.on = false;
      L.later(0.35, () => {
        bale.on = bale.solid.on = false;
        lid.on = false;
        L.emit('grate', { x: X, y: Y, z: Z });
      });
    }
  };
  k.zone([X, Y, Z], 4.5, { look: k.N, pitch: 0.6, dist: 13 });
  for (let y = 38; y > 22; y -= 2.2) k.gem(X, y, Z);
  // ---- down there
  k.part('pit', 'The pit');
  const P = PIT,
    floor = k.solid('hidden', [P.x, P.y, P.z], k.disc(P.floor, 36), 5);
  void floor;
  for (let i = 0; i < 20; i++) {
    const a = (i * 2 * PI) / 20;
    k.solid(
      'hidden',
      [P.x + sin(a) * (P.r + 0.6), P.top, P.z + cos(a) * (P.r + 0.6)],
      k.turned(k.rect(4.2, 1.2), a),
      24,
      { slick: true },
    );
  }
  const moat = k.pool({ x: P.x, z: P.z, r: P.r + 0.2, y: P.y - 0.55, deep: 6, over: 11, bare: true });
  const soft = k.sponge([X, P.y, Z], [1.9], { kind: 'bale', dry: 1.4, spring: 2.6, tint: 'old' }),
    pad = soft.target;
  k.zone([P.x, P.y, P.z - 1], P.floor, { look: k.N, pitch: 0.4, dist: 14.5, lean: 0.22, lift: 0.6 });
  for (const [x, y, z, r, dist] of [
    [X, 27, Z, 3.4, 9],
    [X, 33, Z, 3.4, 7],
    [X, 38, Z, 3.4, 7],
    [52.5, 22, -93, 4, 9],
  ])
    k.zone([x, y, z], r, { look: k.N, pitch: 1.22, dist }); // on the way up and down one looks into the shaft, not past it
  // ---- the bubble
  const ride = k.solid('hidden', BUBBLE[0], k.disc(1.35, 20), 0.35, { move: true }),
    far = [0];
  for (let i = 1; i < BUBBLE.length; i++)
    far.push(far[i - 1] + hypot(...BUBBLE[i].map((v, a) => v - BUBBLE[i - 1][a])));
  k.thing({
    view: 'bubble',
    at: { x: BUBBLE[0][0], y: BUBBLE[0][1], z: BUBBLE[0][2] },
    always: true,
    solid: ride,
    s: 0,
    v: 0,
    gone: 0,
    size: 1,
    wob: 0,
    before(_, dt) {
      const h = S().hero,
        on = h.floor === ride && h.state === 'ground',
        all = far.at(-1),
        px = ride.x,
        py = ride.top,
        pz = ride.z;
      if (this.gone > 0) {
        this.size = 0;
        if ((this.gone -= dt) <= 0) {
          ride.on = true;
          this.s = this.v = 0;
          L.emit('blub', { x: BUBBLE[0][0], y: BUBBLE[0][1], z: BUBBLE[0][2] });
        }
      } else this.size += (1 - this.size) * min(1, dt * 5);
      this.wait = on ? (this.wait ?? 0) + dt : 0;
      if (on && this.wait > 0.35) {
        this.v = min(6.2, this.v + dt * 5);
        this.s = min(all, this.s + min(this.v, 1.2 + (all - this.s) * 2.6) * dt);
      } else if (
        !on &&
        this.s > 0.3 &&
        ride.on &&
        !(h.state === 'air' && hypot(h.x - ride.x, h.z - ride.z) < 1.2 && h.y > ride.top && h.y < ride.top + 2.4)
      ) {
        ride.on = false;
        this.gone = 1.1;
        L.emit('pop', { x: ride.x, y: ride.top + 0.8, z: ride.z });
      }
      let i = 0;
      while (i < far.length - 2 && this.s > far[i + 1]) i++;
      const a = BUBBLE[i],
        b = BUBBLE[i + 1],
        u = (this.s - far[i]) / (far[i + 1] - far[i]);
      ride.x = a[0] + (b[0] - a[0]) * u;
      ride.top = a[1] + (b[1] - a[1]) * u;
      ride.z = a[2] + (b[2] - a[2]) * u;
      if (this.gone > 0 || this.s === 0) ride.vx = ride.vy = ride.vz = 0;
      else k.moved(ride, px, py, pz, dt);
    },
  });
  // ---- the toys
  const blocks = [
    [41.6, -100.2, 1],
    [45.4, -96.2, 0],
    [53.2, -96.6, 0],
    [51.6, -91.2, 0],
  ].map(([x, z, w], i) => {
    const b = {
      i,
      x,
      y: P.y,
      z,
      w,
      mode: 'loose',
      yaw: i,
      vx: 0,
      vy: 0,
      vz: 0,
      squash: 0,
      gone: 0,
      pulled: 0,
      from: { x: 0, y: 0, z: 0 },
      to: { x: 0, z: 0 },
      t: 0,
      hx: x,
      hz: z,
      hold: null,
    };
    b.hold = {
      kind: 'block',
      range: 2.5,
      cone: 1.35,
      x,
      y: P.y + 0.5,
      z,
      off: false,
      take(s) {
        b.mode = 'held';
        b.mine = true;
        b.hold.off = true;
        pickUp(s, { kind: 'block', foe: b, wide: 0.5 }, b);
        L.emit('haul', { kind: 'block', x: b.x, y: b.y, z: b.z });
      },
    };
    b.shake = (time) =>
      L.later(time, () => {
        if (b.mode === 'loose' || (b.mode === 'held' && S().hero.state !== 'air')) wring(b);
      });
    b.spit = (from, to) => {
      b.mode = 'air';
      b.t = 0;
      Object.assign(b.from, from);
      Object.assign(b.to, to);
    };
    return b;
  });
  const wring = (b) => {
    b.squash = 1;
    if (b.w < 0.15) return;
    const n = b.w;
    b.w = 0;
    L.emit('squirt', {
      x: b.x,
      y: b.y + 0.5,
      z: b.z,
      from: { x: b.x, y: b.y + 0.5, z: b.z },
      to: null,
      yaw: b.yaw,
      n,
      time: 0.45,
    });
  };
  const ground = (b) => floorAt(L.solids, b.x, b.z, b.y + 0.3, 0.1, 0.2, under)?.y ?? P.y;
  const valves = [];
  const taps = [
    [41.6, -100.2, 40.2, -101.6],
    [54.6, -101, 56.1, -102.1],
  ].map(([x, z, vx, vz], i) => {
    const on = {
      x,
      y: P.y,
      z,
      solid: { top: P.y },
      soak(n) {
        const b = this.b;
        if (b && b.w < 1) {
          b.w = min(1, b.w + n * 1.15);
          if (b.w >= 1) L.emit('soaked', { x: b.x, y: b.y + 1, z: b.z });
        }
      },
    };
    const t = k.tap([x, P.y + 4.6, z], on, { on: i === 0, rate: 0.28, deep: true, before_: null }),
      v = k.thing({
        view: 'pitvalve',
        at: { x: vx, y: P.y + 1.3, z: vz },
        yaw: i ? -0.5 : 0.5,
        target: k.target({
          x: vx,
          y: P.y + 0.5,
          z: vz,
          r: 0.55,
          h: 1.6,
          kind: 'valve',
          hit() {
            t.open(12);
            v.spun = 0;
          },
        }),
      });
    valves.push([v, v.target]);
    k.solid('hidden', [vx, P.y + 1.9, vz], k.disc(0.32, 10), 1.9, { slick: true });
    t.under = on;
    return t;
  });
  const boss = k.add(
    guzzler(k, [48, P.y, -106.4], {
      yaw: 0,
      id: 'guzzler',
      pit: { x: P.x, z: P.z, r: P.r, y: P.y },
      blocks: () => blocks,
    }),
  );
  k.thing({
    view: 'blocks',
    at: { x: P.x, y: P.y, z: P.z },
    range: 40,
    list: blocks,
    taps,
    danger: () => false,
    before(_, dt) {
      const s = S(),
        h = s.hero,
        full = !!h.carry;
      for (const [v, t] of valves) v.target = full ? null : t;
      soft.target = full ? null : pad; // with a sponge overhead he aims at the one who is hungry
      for (const t of taps) {
        const u = t.under;
        u.b = null;
        u.solid.top = P.y;
        for (const b of blocks)
          if ((b.mode === 'loose' || b.mode === 'held') && hypot(b.x - u.x, b.z - u.z) < 0.95) {
            u.b = b;
            u.solid.top = b.y + (b.mode === 'held' ? 0.5 : 0.95);
          }
      }
      for (const b of blocks) {
        b.squash = max(0, b.squash - dt * 2.5);
        b.pulled = max(0, b.pulled - dt);
        b.hold.off =
          b.mode !== 'loose' ||
          (boss.over && hypot(b.x - boss.x, b.z - boss.z) < 5); /* before somebody who has given up fists stay fists */
        if (b.mode === 'held' && h.carry?.foe !== b) {
          const f = s.shots.find((o) => o.foe === b);
          b.mode = f ? 'flown' : 'loose';
          if (!f) {
            b.vy = 2;
            b.vx = b.vz = 0;
          }
        }
        if (b.mode === 'flown') {
          const f = s.shots.find((o) => o.foe === b);
          if (!f || f.dead) {
            b.mode = 'loose';
            b.vx = (h.x - b.x) * 0.2;
            b.vz = (h.z - b.z) * 0.2;
            b.vy = 3;
          } else {
            if (!f.target) {
              f.vy -= 24 * dt;
              const y = ground(b);
              if (f.y < y + 0.5) {
                f.dead = true;
                b.y = y;
                b.vx = f.vx * 0.25;
                b.vz = f.vz * 0.25;
                b.vy = 2.5;
                b.mode = 'loose';
              }
            }
            b.yaw += dt * 9;
          }
        } else if (b.mode === 'loose') {
          b.vy -= 30 * dt;
          b.y += b.vy * dt;
          const k_ = max(0, 1 - dt * 4),
            y = ground(b);
          b.vx *= k_;
          b.vz *= k_;
          b.x += b.vx * dt;
          b.z += b.vz * dt;
          if (b.y <= y) {
            if (b.vy < -5) {
              b.squash = min(1, -b.vy / 12);
              L.emit('squish', { x: b.x, y, z: b.z, power: 0.5 });
            }
            b.y = y;
            b.vy = max(0, -b.vy * 0.25) > 1.4 ? -b.vy * 0.25 : 0;
          }
          const d = hypot(b.x - P.x, b.z - P.z);
          if (d > P.floor - 0.7) {
            b.x = P.x + ((b.x - P.x) / d) * (P.floor - 0.7);
            b.z = P.z + ((b.z - P.z) / d) * (P.floor - 0.7);
          }
        } else if (b.mode === 'air') {
          b.t += dt;
          const u = min(1, b.t / 0.95);
          b.x = b.from.x + (b.to.x - b.from.x) * u;
          b.z = b.from.z + (b.to.z - b.from.z) * u;
          b.y = b.from.y + (P.y - b.from.y) * u + 4 * 3.2 * u * (1 - u);
          b.yaw += dt * 7;
          if (hypot(h.x - b.x, h.z - b.z) < 0.9 && abs(h.y + 0.6 - b.y) < 0.9 && u > 0.3) {
            s.blow(b, { push: 6, clap: false });
          }
          if (u >= 1) {
            b.mode = 'loose';
            b.vy = 3;
            b.squash = 1;
          }
        }
        // What he has eaten comes back dry, from above: the pit is full of lost sponges.
        else if (b.mode === 'eaten' && (b.gone += dt) > (boss.beaten ? 1e9 : 3.2))
          Object.assign(b, { mode: 'loose', x: b.hx, z: b.hz, y: P.y + 9, w: 0, vx: 0, vy: 0, vz: 0 });
        b.hold.x = b.x;
        b.hold.y = b.y + 0.5;
        b.hold.z = b.z;
      }
    },
    hold: null,
    marks(m) {
      for (const b of blocks)
        if (b.mode === 'air') m.disc(b.to.x, P.y, b.to.z, 1, { p: min(1, b.t / 0.95), locked: true });
    },
  });
  for (const b of blocks) k.thing({ at: b, range: 40, hold: b.hold });
  // The stronger he gets, the thirstier: after the first meal nobody lets the tap run any more.
  k.on('gulp', (e) => {
    if (e.n === 1) taps[0].on = false;
  });
  // An old duck. She has not been squeezed for years. Three times and she remembers what a duck keeps in her tummy.
  k.thing({
    view: 'duck',
    at: { x: 43.4, y: P.y, z: -90 },
    wob: 0,
    n: 0,
    range: 40,
    target: k.target({
      x: 43.4,
      y: P.y,
      z: -90,
      r: 1.0,
      h: 2.2,
      kind: 'duck',
      hit() {
        const t = this.duck ?? {};
        t.wob = 1;
        t.n = (t.n ?? 0) + 1;
        L.emit('squeak', { x: 43.4, y: P.y + 1.4, z: -90, n: t.n });
        if (t.n === 3)
          for (let i = 0; i < 3; i++)
            L.later(0.15 * i, () => {
              L.beads++;
              L.emit('gem', { x: 43.6 + i * 0.4, y: P.y + 1.8, z: -90.8, n: L.beads, from: 'duck' });
            });
      },
    }),
    before() {
      this.target.duck = this;
    },
    tick(_, dt) {
      this.wob = max(0, this.wob - dt * 1.1);
    },
  });
  // ---- afterwards
  k.friend('drop', [39.6, P.y, -94.4], { jar: true, yaw: 1 });
  const lost = k.friend('nap', [58.6, P.y - 2.4, -104.6], { yaw: -2 });
  lost.jar = true;
  k.solid('hidden', [P.x, P.y - 2.6, P.z], k.disc(P.r, 24), 2); // the bottom of the moat
  k.on('guzzler', () => {
    for (const t of taps) t.on = false;
    moat.to(P.y - 3.4, 4);
    L.later(3.6, () => {
      lost.jar = false;
    });
  });
  for (let i = 0; i < 9; i++) {
    const a = -2.4 + i * 0.6;
    k.gem(P.x + sin(a) * 11.4, P.y - 2.6, P.z + cos(a) * 11.4).moat = true;
  }
  // Down for good in here: he wakes up in here, on the soft thing, and nobody has healed in the meantime.
  let inside = false;
  k.thing({
    at: { x: P.x, z: P.z },
    always: true,
    tick() {
      const h = S().hero,
        o = h.safe;
      if (h.state !== 'fall' && h.state !== 'dead') inside = boss.inPit;
      if (boss.inPit && h.state === 'ground' && (o.y > P.y + 6 || hypot(o.x - P.x, o.z - P.z) > P.floor))
        Object.assign(o, { x: X + 3, y: P.y, z: Z + 1, yaw: PI });
    },
  }); // into the moat costs a breath, not the way down
  k.on('restart', () => {
    if (!inside) return;
    inside = false;
    const h = S().hero;
    Object.assign(h, { x: X + 3, y: P.y, z: Z + 1, yaw: PI });
    Object.assign(h.safe, { x: h.x, y: h.y, z: h.z, yaw: PI });
    L.camera.find(h);
  });
  void cos;
}
