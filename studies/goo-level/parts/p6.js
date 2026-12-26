import { helper } from '../sim/foes/index.js';
import { chase } from './p6-chase.js';
import { lid } from './p6-lid.js';
// 6. The big tank. Up the outside, once and a half round, while it fills.
//   first round: a jet with a beat, a cork that dances on a jet, a jet that sweeps to and fro (jump it), and one that hits a sponge: that makes the sponge grow, and it lifts him.
//   then a hook and a cable, the chase along the bursting seam (p6-chase.js), and on the lid the exam and the great valve (p6-lid.js). Then all of it runs out, and one sees it.
//   Somebody floats in the tank in a diving glass and comes along behind the pane, all the way up: his hatch is on a ledge only the dancing cork reaches.
//   Whoever drops down inside finds a bubble that brings him back up to where he last stood safely.
// L.tank = { y how high the slime stands inside, shock 0..1 after a turn of the valve, out 0..1 how far it has run out }: view/things/p56.js draws it.
// Events: valve { n }, drain, hiss { x, y, z } a jet starts, sag a loose ledge gives way, gurgle { n } every 5 m the tank fills, seam, stuck, swivel, free, blub / pop (the bubble).
export default function (k) {
  const { L } = k,
    X = 0,
    Z = -130,
    R = 10,
    { sin, cos, PI, min, max, hypot, abs, floor, atan2 } = Math,
    A = (d) => (d * PI) / 180;
  k.part('p6', 'The big tank');
  const at = (deg, r, y) => [X + r * sin(A(deg)), y, Z + r * cos(A(deg))],
    xz = (deg, r = 12.4) => [X + r * sin(A(deg)), Z + r * cos(A(deg))];
  k.solid('tank', [X, 86, Z], k.disc(R, 32), 46, { slick: true, round: true, r: R });
  k.pool({ x: X, z: Z, r: 40, y: 40, deep: 20, over: 80 });
  // It fills as he climbs, and it is always a little ahead of him.
  L.tank = { y: 59, shock: 0, out: 0 };
  k.thing({
    view: 'bigtank',
    at: { x: X, y: 64, z: Z },
    always: true,
    top: 62,
    step: 0,
    tick(_, dt) {
      const t = L.tank,
        h = L.s.hero;
      t.shock = max(0, t.shock - dt * 0.7);
      if (L.flags.drained) {
        t.out = max(0, min(1, (L.time - L.flags.drainedAt - 0.8) / 7));
        t.y += (45.4 - t.y) * min(1, dt * 0.62 * max(0, min(1, (L.time - L.flags.drainedAt - 0.8) * 1.5)));
        return;
      }
      if (hypot(h.x - X, h.z - Z) < 32 && h.state !== 'fall') this.top = max(this.top, min(85, h.y));
      const to = min(85.2, this.top + 1.2) - 3.2 * (L.wheel?.thirds ?? 0) - (L.flags.guzzler ? 9 : 0);
      t.y += max(-1, min(1.6, (to - t.y) * 0.8)) * dt;
      const n = floor((t.y - 60) / 5);
      if (n > this.step) {
        this.step = n;
        L.emit('gurgle', { x: X, y: t.y, z: Z, n });
      }
    },
  });
  (L.hidden ??= []).push(['p6', 'balcony']); // hidden places without a little one of their own, for the map
  const secret = (id, p, r) => k.trigger(p, r, () => L.emit('secret', { id, x: p[0], y: p[1], z: p[2] }));
  const step = (deg, y, w = 4.4, o = {}) =>
    k.deck(at(deg, 12.4, y), w, 4.2, { yaw: A(deg), depth: 0.8, skin: 'ledge', ...o });
  // ---- how it can get on his nerves: nozzles in the wall. `beat`: 1.1 s quiet, 0.8 s of warning, 1.2 s of slime. `swing`: never stops, sweeps to and fro. `into` a sponge: harmless, it drinks all of it.
  const T = 3.4,
    quiet = (off) => {
      const t = (L.time + off) % T;
      return t > 3.1 || t < 0.75;
    };
  const jet = (deg, y, off, o = {}) => {
    const [x, z] = xz(deg, R),
      a = A(deg);
    return k.thing({
      view: 'jet',
      at: { x, y: y + 0.9, z },
      yaw: a,
      turn: 0,
      long: 1,
      off,
      on: false,
      warn: 0,
      ...o,
      tick(_, dt) {
        const half = L.flags.guzzler,
          h = L.s.hero,
          was = this.on;
        let t = (L.time + off) % T,
          dead = L.flags.drained;
        this.weak = !!half && !this.into;
        if (this.swing) {
          this.turn = this.swing * sin((L.time * 2 * PI) / 4.8 + off);
          t = 2;
        } else if (this.into) {
          t = (L.time + off) % 5.2;
          if (this.into.w > 0.97 && !was) dead = true;
        } else dead ||= half && (L.time + off) % (2 * T) > T;
        this.warn = !dead && t > 1.1 && t < 1.9 ? (t - 1.1) / 0.8 : 0;
        this.on = !dead && t >= 1.9 && t < 3.3;
        if (this.on && !was) L.emit('hiss', { x, y: y + 0.9, z });
        if (!this.on) return;
        if (this.into) {
          this.into.soak(0.8 * dt);
          return;
        }
        const q = a + this.turn,
          d = (h.x - x) * sin(q) + (h.z - z) * cos(q),
          b = (h.x - x) * cos(q) - (h.z - z) * sin(q);
        if (d > -1 && d < (half ? 3 : 6) && abs(b) < 0.62 && h.y < y + 1.15 && h.y > y - 1.2)
          k.hurt({ x, z }, { push: this.swing ? 5 : 7 });
      },
      danger: (h) => !o.into && hypot(h.x - x, h.z - z) < 7 && abs(h.y - y) < 2,
    });
  };
  // ---- the bridge from the breathing room
  k.deck([22, 62, -138], 18, 4, { depth: 1 });
  k.deck([13.4, 62, -134], 6, 9, { depth: 1 });
  k.check('The big tank', [14, 62, -136], k.W, 4);
  k.trail([30, 62, -138], [18, 62, -138], 5);
  // Spared, he sits on a deck of his own beside the bridge and drinks from the tank through a straw: the slime stays low and the jets are tired.
  k.round([18.5, 60.6, -147.4], 3.9, { depth: 1 });
  k.decor('straw', [18.5, 60.6, -147.4]);
  k.add(helper(k, 'guzzler', [18.5, 60.6, -147.4], { body: 'guzzler', stand: 'bomb', job: 'wave', yaw: 0.15 })).size =
    1.7;
  // Spared Cobra stands at the bridge, a polite shower: he wrings his sponges over whoever comes by. Clean, and all beads of life back, once.
  const count = k.add(
    helper(k, 'cobra5', [14.9, 62, -130.9], { body: 'cobra', stand: 'walker', job: 'wave', yaw: -2.75, look: false }),
  );
  count.act = 'waves';
  const shower = k.thing({
    view: 'shower',
    at: { x: 13.9, y: 62, z: -133.2 },
    foe: count,
    on: false,
    t: 0,
    done: false,
    tick(_, dt) {
      const h = L.s.hero;
      this.on = count.here && !L.flags.drained && hypot(h.x - this.at.x, h.z - this.at.z) < 1.9 && abs(h.y - 62) < 3;
      if (!this.on) return;
      this.t += dt;
      if (this.done || this.t < 0.7) return;
      this.done = true;
      if (h.hp < h.max) {
        h.hp = h.max;
        L.emit('heal', {});
      }
      L.emit('helper', { foe: count, x: h.x, y: h.y + 2, z: h.z });
    },
  });
  void shower;
  // ---- first round: east, south, west
  step(64, 63.4);
  k.trail(at(62, 12.4, 63.4), at(36, 12.4, 66), 4, 0.6);
  step(34, 65);
  step(5, 66.6, 5.8);
  jet(5, 66.6, 0);
  k.gem(...at(14, 12.4, 66.6));
  k.gem(...at(-4, 12.4, 66.6));
  // A cork that dances on a jet from below. It goes up, he goes up.
  const [ox, oz] = xz(-26, 12.8),
    dance = k.round([ox, 66.6, oz], 1.7, { skin: 'cork', move: true, depth: 0.8 });
  k.thing({
    view: 'spout',
    at: { x: ox, y: 62, z: oz },
    solid: dance,
    foot: 61.5,
    before(_, dt) {
      const was = dance.top,
        t = L.time % 6.4,
        u = t < 1.6 ? 0 : t < 3.2 ? k.ease((t - 1.6) / 1.6) : t < 4.8 ? 1 : 1 - k.ease((t - 4.8) / 1.6),
        to = L.flags.drained ? 62.6 : 66.4 + 5.2 * u + 0.1 * sin(L.time * 9);
      dance.top += (to - was) * min(1, dt * 12);
      k.moved(dance, ox, was, oz, dt);
    },
  });
  k.trail(at(-26, 12.8, 68), at(-26, 12.8, 72.6), 4);
  // The diver. He bobs on the slime inside, always beside our hero. From the cork at its highest one jumps BACK, up to a small ledge with a hatch: both hands on it, and out he comes in a gush.
  const HD = -2,
    HY = 75.9,
    nook = step(HD, 74.7, 3.6),
    diver = k.friend('diver', at(HD, 8.7, 63), { yaw: A(HD) }),
    [hx, , hz] = at(HD, 10.3, 0);
  diver.jar = true;
  k.trail(at(HD - 9, 12.4, 75.6), at(HD, 12.4, 74.7), 2);
  const hatch = k.knob(hx, HY, hz, {
    view: 'diverhatch',
    yaw: A(HD),
    always: true,
    friend: diver,
    open: 0,
    t: -1,
    pull(p) {
      hatch.pull_ = p;
    },
    pull_: 0,
    bell: { x: hx, y: 63, z: hz, a: A(60) },
    done() {
      hatch.t = 0;
      hatch.pull_ = 0;
      hatch.hold.off = true;
      L.tank.shock = 0.6;
      L.emit('hatch', { x: hx, y: HY, z: hz, id: 'diver' });
      L.emit('gurgle', { x: hx, y: HY, z: hz, n: 2 });
    },
    tick(_, dt) {
      const h = L.s.hero,
        b = this.bell,
        near = h.floor === nook;
      if (this.t < 0) {
        this.hold.off = !near || h.y < 74;
        const to =
            near || L.flags.drained
              ? A(HD)
              : hypot(h.x - X, h.z - Z) < 32 && h.y > 60
                ? atan2(h.x - X, h.z - Z) - 0.13
                : b.a,
          d = atan2(sin(to - b.a), cos(to - b.a));
        b.a += max(-0.75 * dt, min(0.75 * dt, d));
        this.open += ((h.state === 'tug' ? this.pull_ : 0) * 0.4 - this.open) * min(1, dt * 8);
        const y = max(L.flags.drained ? HY - 0.5 : 0, L.tank.y + 0.3);
        b.x = X + 8.75 * sin(b.a);
        b.z = Z + 8.75 * cos(b.a);
        b.y = y + 0.07 * sin(L.time * 1.9);
        Object.assign(diver, { x: b.x, y: b.y - 0.62, z: b.z, yaw: b.a });
        return;
      }
      this.t += dt;
      this.open += (1 - this.open) * min(1, dt * 9);
      const u = min(1, this.t / 0.75),
        [ex, , ez] = at(HD + 5, 12.7, 0),
        r = 1 - u;
      Object.assign(diver, {
        x: hx * r + ex * u,
        y: HY - 0.7 + (74.7 - HY + 0.7) * u + 1.7 * 4 * u * r * 0.7,
        z: hz * r + ez * u,
      });
      if (u === 1 && !diver.free) {
        diver.jar = false;
        L.free(diver);
      }
    },
  });
  // One that sweeps to and fro: over it. The next one is stupid enough to fill a sponge, and the sponge carries him up.
  step(-54, 71.4, 6.8);
  const sweep = jet(-55, 71.4, 0, { swing: 0.6 });
  step(-82, 72.6, 5.4);
  const tower = k.sponge(at(-88, 12.5, 72.6), [1.35], { dry: 0.8, full: 3.7, spring: 1.6, leak: 0.36 });
  tower.lift = true;
  jet(-88, 72.4, 1.4, { into: tower, long: 0.24 });
  k.trail(at(-88, 12.4, 74.4), at(-88, 12.4, 77.6), 3);
  step(-108, 77.4, 5.2);
  k.hook(...at(-136, 13.8, 83));
  k.trail(at(-122, 13.8, 79.6), at(-150, 13.8, 79.6), 4, -0.5);
  step(-166, 78.2, 6.4);
  k.check('The cable', at(-160, 12.4, 78.2), k.N, 3);
  for (const [d, r, y] of [
    [-164, 12.4, 78.2],
    [-167, 12.6, 79],
    [-169.5, 12.9, 79.9],
  ])
    k.gem(...at(d, r, y)); // up to where the cable starts
  // ---- the cable: away from the tank, over the little sister, and back to the east side
  const line = [
      [-170, 13, 81.4],
      [-184, 16, 81.2],
      [-200, 23, 81.4],
      [-213, 27.8, 81.8],
      [-228, 27.4, 82.4],
      [-242, 21.4, 83],
      [-250, 17, 83.4],
    ].map(([d, r, y]) => at(d, r, y)),
    ride = k.cable(line);
  k.thing({
    at: { x: X, y: 80, z: Z },
    tick() {
      ride.off = !!L.flags.chute;
    },
  });
  for (const u of [0.24, 0.32, 0.4, 0.6, 0.68, 0.76]) {
    const p = ride.cable.at(ride.cable.length * u);
    k.gem(p.x, p.y - 2, p.z);
  }
  // The little sister. She stands outside the bend. Whoever jumps off the cable to the left in time finds a ring of beads, somebody in a glass, and a sponge that throws him back up to the cable.
  const sis = [10, 75.2, -160.6];
  k.solid('sister', sis, k.disc(4, 32), 16, { r: 4, slick: true });
  k.ring(sis, 2.9, 8);
  k.sponge(sis, [1.1], { kind: 'bale', dry: 0.8, spring: 8.4, tint: 'pale' });
  k.friend('drummer', [sis[0] + 1.6, sis[1], sis[2] - 2.3], { jar: true, yaw: 0.4 });
  secret('sister', sis, 3.6);
  // ---- behind the bridge, to the north: the way nobody looks. A drip, a lamp, a balcony.
  step(138, 62.8, 3.4);
  step(166, 63.6, 5);
  k.ring(at(166, 12.4, 63.6), 1.3, 6);
  k.decor('balcony', at(166, 12.4, 63.6), { yaw: A(166) });
  k.trail(at(136, 12.4, 62.8), at(140, 12.4, 62.8), 2);
  secret('balcony', at(166, 12.4, 63.6), 3);
  // ---- all of it runs out: first the tank from outside, then the whole hall, in which every pool sinks and the way home comes up out of the slime.
  L.drain = () => {
    if (L.flags.drained) return;
    L.flags.drained = true;
    L.flags.drainedAt = L.time;
    L.emit('drain', { x: X, y: 87, z: Z });
    for (const p of L.pools) L.later(0.8, () => p.to(p.y - 5, 4.4));
    // first the wheel from where the camera is anyway, then two real cuts: never through the lid
    const cam = L.camera,
      e = cam.eye({}),
      still = L.calm,
      zero = { eye: [e.x, e.y, e.z], at: [cam.x, cam.y, cam.z], time: 0.9 },
      one = { eye: [27, 76, -98], at: [0, 76, Z], time: 2.2 },
      two = { eye: [32, 96, -150], at: [3, 77, -114], time: 3.2 };
    if (!still) {
      zero.eyeTo = [e.x * 0.6, 88.3 + (e.y - 88.3) * 0.62, Z + (e.z - Z) * 0.6];
      zero.atTo = [0, 88.6, Z];
      one.eyeTo = [24, 69, -101];
      one.atTo = [0, 65, Z];
      two.eyeTo = [35, 94, -143];
      two.atTo = [3, 70, -106];
    }
    L.film([zero, one, two]);
  };
  // ---- where it is looked at from: always from outside, a little ahead of him, never through the tank
  const view = (deg, y, r = 5, o = {}) =>
    k.zone(at(deg, 12.4, y), r, { look: A(deg - 14) + PI, pitch: 0.24, dist: 15, ...o });
  k.zone([22, 62, -138], 7, { look: k.W, pitch: 0.2, dist: 15, lift: 1.5 });
  view(98, 62, 4, { look: k.W + 0.3, dist: 16 });
  view(64, 63.4);
  view(34, 65);
  view(5, 66.6);
  view(-26, 69, 4);
  view(-54, 71.4);
  view(-82, 73);
  view(-108, 77);
  view(-136, 79, 4, { dist: 17 });
  view(-166, 78.2);
  view(152, 63, 6);
  k.zone(at(-205, 25, 80), 8, { look: A(-213) + PI, pitch: 0.4, dist: 17 });
  k.zone([10, 75.2, -160.6], 5, { look: k.S + 0.5, pitch: 0.34, dist: 14 });
  const run = chase(k, { X, Z, R, A, at, xz, step, view }),
    top = lid(k, { X, Z, R }),
    over = k.zone([X, 87, Z], 7.5, { look: k.S, pitch: 0.44, dist: 17 });
  k.on('drain', () => {
    over.yaw = over.home = A(48) + PI;
    over.pitch = 0.34;
    over.dist = 14;
  });
  // ---- the bubble. Whoever has been up there and stands down here again: it comes to him, takes him in and puts him down where he was.
  const homes = [
    [at(-160, 12.4, 78.2), 5],
    [at(-300, 12.4, 81), 4.4],
    [at(-482, 12.4, 84.2), 3],
    [at(-116, 8.9, 87), 11],
  ];
  let best = -1,
    wait = 0;
  k.thing({
    view: 'liftbubble',
    at: { x: X, y: 70, z: Z },
    always: true,
    x: X,
    y: 0,
    z: Z,
    size: 0,
    inside: false,
    t: 0,
    from: [0, 0, 0],
    before(_, dt) {
      const h = L.s.hero;
      if (L.flags.drained) {
        this.inside = false;
        this.size = 0;
        return;
      }
      if (this.inside) {
        const [q] = homes[best],
          f = this.from,
          time = 1.1 + (q[1] - f[1]) / 16;
        this.t += dt;
        const u = min(1, this.t / time),
          e = u * u * (3 - 2 * u),
          a0 = atan2(f[0] - X, f[2] - Z),
          a1 = atan2(q[0] - X, q[2] - Z),
          d = atan2(sin(a1 - a0), cos(a1 - a0)),
          r0 = hypot(f[0] - X, f[2] - Z),
          r1 = hypot(q[0] - X, q[2] - Z),
          a = a0 + d * e,
          r = r0 + (r1 - r0) * e + 6 * sin(PI * e) ** 0.8;
        if (h.state === 'dead' || h.state === 'fall') {
          this.inside = false;
          this.size = 0;
          return;
        }
        Object.assign(h, {
          x: X + r * sin(a),
          z: Z + r * cos(a),
          y: f[1] + (q[1] + 0.9 - f[1]) * e,
          vx: 0,
          vz: 0,
          vy: 0,
          inv: 0.6,
        });
        this.x = h.x;
        this.y = h.y + 0.75;
        this.z = h.z;
        if (u >= 1) {
          this.inside = false;
          this.size = 0;
          wait = 0;
          L.emit('pop', { x: h.x, y: h.y + 0.8, z: h.z });
        }
        return;
      }
      if (h.state === 'ground') {
        homes.forEach(([q, r], i) => {
          if (i > best && hypot(h.x - q[0], h.z - q[2]) < r && abs(h.y - q[1]) < 0.6) best = i;
        });
      }
      const low =
        best >= 0 &&
        h.y < homes[best][0][1] - 5 &&
        h.y > 61 &&
        hypot(h.x - X, h.z - Z) < 19 &&
        h.state !== 'fall' &&
        h.state !== 'dead';
      wait = low ? wait + dt : 0;
      if (!low || wait < 0.35) {
        this.size = max(0, this.size - dt * 3);
        return;
      }
      if (this.size <= 0) {
        const a = atan2(h.x - X, h.z - Z);
        this.x = X + 18 * sin(a);
        this.y = h.y - 1;
        this.z = Z + 18 * cos(a);
        L.emit('blub', { x: this.x, y: this.y, z: this.z });
      }
      this.size = min(1, this.size + dt * 3);
      h.inv = max(h.inv, 0.2);
      const dx = h.x - this.x,
        dy = h.y + 0.75 - this.y,
        dz = h.z - this.z,
        l = hypot(dx, dy, dz);
      if (l < 0.7 && this.size > 0.9 && (h.state === 'ground' || h.state === 'air')) {
        this.inside = true;
        this.t = 0;
        this.from = [h.x, h.y, h.z];
        h.state === 'ground' && L.bounce(0.3, 0.5);
        return;
      }
      const v = min(l, 6.5 * dt) / l;
      this.x += dx * v;
      this.y += dy * v;
      this.z += dz * v;
    },
  });
  k.on('restart', () => {
    best = L.checks[L.check].part !== 'p6' ? -1 : best;
  });
  const J = (deg, ty, o = {}) => {
    const p = xz(deg),
      h = () => L.s.hero;
    return {
      jump: p,
      ty,
      ...o,
      when: () =>
        (h().age > 0.4 || !(hypot(h().x - p[0], h().z - p[1]) < 2.4 && abs(h().y - ty) < 1)) && (o.when?.() ?? true),
    };
  }; // (the second half: there are ledges right above him, which the player would take for a wall)
  const swing = () => sin((L.time * 2 * PI) / 4.8) * 0.6,
    hero = () => L.s.hero,
    P = (p, ty, o = {}) => J(-300 - p, ty, o);
  // On the basket: stand in its middle, and over whatever jet is next.
  let hop = 0;
  const ahead = [0, 0],
    over_ = () => {
      if (hop && --hop === 0) L.release.jump();
      const h = hero(),
        p = run.where(h),
        s = run.run.seams.find((q) => q.early && q.p > p - 7 && q.p < p + 6.5),
        up = h.state === 'air' && s,
        a = up ? A(run.D(s.p + 7)) : run.basket.a - 0.03;
      ahead[0] = X + 12.7 * sin(a);
      ahead[1] = Z + 12.7 * cos(a);
      if (s && s.p > p && !hop && h.state === 'ground') {
        L.press.jump();
        hop = 22;
      }
    };
  let press = 0;
  const climb = () => {
    if (press && --press === 0) L.release.jump();
    if (!press && hero().state === 'ground' && hero().floor !== tower.solid && tower.w < 0.4) {
      L.press.jump();
      press = 12;
    }
  };
  k.route(
    { run: [15, -137.4] },
    { run: [13.8, -131] },
    J(64, 63.4),
    J(34, 65),
    J(9, 66.6, { when: () => quiet(0) }),
    { run: xz(-3) },
    { wait: () => L.time % 6.4 < 1.3, max: 9 },
    { jump: xz(-26, 12.8), ty: 66.9, when: () => hero().floor !== dance },
    { wait: () => dance.top > 71.2, max: 9 },
    J(-43, 71.4, { when: () => swing() < 0 }),
    { wait: () => swing() > 0.02 && swing() < 0.2 && cos((L.time * 2 * PI) / 4.8) > 0, max: 6 },
    { jump: xz(-62.5, 12), ty: 71.4, now: true, double: true, when: () => hero().x > -9.6 },
    J(-78, 72.6),
    { wait: () => tower.w < 0.5, max: 12 },
    { run: xz(-88, 12.5), until: () => (climb(), tower.solid.top > 75.7 && hero().floor === tower.solid), max: 24 },
    J(-106, 77.4),
    { hook: at(-136, 13.8, 83), to: [...at(-164, 12.4, 0)] },
    { run: xz(-166, 12.8) },
    {
      jump: () => {
        const h = L.s.hero;
        return h.state === 'cable' || h.x > 11 || (h.y > 80.6 && h.state === 'ground') ? xz(-300) : xz(-186, 17);
      },
      now: true,
      ty: 81,
      when: () => L.s.hero.y < 79,
    },
    P(31, 82),
    P(54, 83),
    P(77, 83.6),
    P(100, 83.9),
    { wait: () => run.cork.top > 86.1, max: 6 },
    { jump: xz(-424, 12.7), ty: 84, when: () => hero().floor !== run.basket.solid, now: false },
    { run: ahead, until: () => (over_(), run.basket.u > 0.93), max: 8 },
    P(180, 84.2),
    { jump: xz(-483), ty: 85.1 },
    { jump: xz(-118, 8), ty: 87, from: 'bounce' },
    ...top.steps,
  );
}
