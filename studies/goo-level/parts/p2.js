// 2. Stepping sponges. One idea after the other on the canal: floats that sink under him · a soaked sponge squirts its neighbour full, and that opens a sluice · floats that drift · a calm island
// with somebody on it · a raft one squirts along with a sponge (every punch pushes, a full sponge most), and two bars: hop them or be tossed, and they wring the sponge · a hook · the scale. Every set piece finds back to its beginning by itself, or stays open for good.
//   secrets: a lone float ferries from the sluice island out to a grotto in the west (a little one); the round island in the middle (beads, telescope, cable back to the sluice).
import { saw } from '../sim/foes/index.js';
export default function (k) {
  const { L } = k,
    Y = 33.6,
    { max, min, hypot, abs } = Math;
  k.part('p2', 'Stepping sponges');
  k.deck([0, 35.6, -23], 11, 9, {
    depth: 2.4,
    skin: 'toy',
    feet: [
      [-3, 0, 1.4],
      [3, 0, 1.4],
    ],
    down: 24.5,
  });
  k.solid('hidden', [0, 35.58, -18.6], k.rect(11.2, 0.7), 2.3, { slick: true }); // its front edge drips: no hold for the hands, or part 1 could be skipped with one great jump
  k.check('Stepping sponges', [0, 35.6, -23], k.N, 5);
  const pool = k.pool({
    poly: [
      [-24, -27.8],
      [27, -27.8],
      [27, -79],
      [-16, -79],
      [-16, -71.6],
      [-40, -71.6],
      [-40, -31.5],
      [-24, -31.5],
    ],
    y: Y,
    deep: 5,
    over: 60,
  });
  const f = (x, z, r = 1.45, o = {}) => k.sponge([x, Y, z], [r], { kind: 'float', pool, ...o });
  // ---- 1. they drink and go down
  k.zone([0, 35, -27], 7, { look: k.N, pitch: 0.36, dist: 14, lift: 1 });
  f(0, -30.6, 1.75, { drink: 3 });
  f(2.8, -34.5, 1.6, { drink: 2.6 });
  f(-0.8, -37.6, 1.45, { drink: 2.2 });
  f(-5.2, -38.8, 1.45);
  k.gem(0, 34.6, -30.6);
  k.gem(2.8, 34.6, -34.5);
  k.gem(-0.8, 34.6, -37.6);
  k.gem(-5.2, 34.6, -38.8);
  // ---- 2. what leaves one lands in the other. The glass pot is a jack: its sponge lifts the shutter
  const [X, W] = [-12.5, -43];
  k.deck([X, 35, -39.55], 8, 8.1, { depth: 2, skin: 'toy', feet: [[0, 1, 1.3]] });
  k.deck([X, 35, -45.6], 5.6, 4, { depth: 2, skin: 'toy', feet: [[0, 0, 1.2]] });
  k.zone([X + 1, 35, -38], 3, { look: k.N + 0.12, pitch: 0.32, dist: 13.5, lift: 1.4 });
  k.zone([X, 35, -47.4], 4, { look: k.N + 1.2, pitch: 0.32, dist: 12, lift: 0.8 }); // behind the gate from the side: the gate is never between him and the camera
  k.wall([X - 2.9, 35, W], 2.2, 5.8, 0.9, { skin: 'sluice', side: -1 });
  k.wall([X + 2.9, 35, W], 2.2, 5.8, 0.9, { skin: 'sluice', side: 1 });
  const jack = k.sponge([X + 2.7, 35.1, W + 1.55], [0.78], { dry: 0.8, full: 3.1, punch: false, on: true }),
    pot = k.solid('hidden', [X + 2.7, 41, W + 1.55], k.disc(1, 20), 6, { slick: true });
  const giver = k.sponge([X - 2.4, 35, W + 3.4], [1.15], { dry: 0.9, full: 2.2, w: 1, spring: 3.6, aim: jack }),
    feed = k.tap([X - 2.4, 41.5, W + 3.4], giver, { rate: 0.34 });
  const shutter = k.solid('shutter', [X, 40.2, W], k.rect(3.7, 0.4), 4.4, { move: true, slick: true });
  k.thing({
    view: 'sluice',
    at: { x: X, y: 35, z: W },
    jack,
    giver,
    shutter,
    pot,
    open: 0,
    before(_, dt) {
      const y = shutter.top;
      feed.on = giver.w < 0.98;
      shutter.top = 35 + jack.h + 0.1 + 4.4;
      k.moved(shutter, shutter.x, y, shutter.z, dt);
      if (!this.open && jack.w > 0.4) {
        this.open = 1;
        L.emit('sluice', { x: X, y: 37, z: W });
      }
    },
    marks: null,
  });
  k.trail([X, 35, W + 1.4], [X, 35, W - 3.2], 4);
  // ---- a lone float goes west
  k.sponge([-19, Y, -38.4], [1.6], {
    kind: 'float',
    pool,
    drink: 16,
    dryIn: 2,
    path: [
      [-18.9, -38.4],
      [-29.6, -39.4],
    ],
    leg: 6.5,
    tint: 'pale',
  });
  k.trail([-20.6, 34.7, -38.5], [-28.4, 34.7, -39.3], 4, 0.4);
  k.round([-35, 35.2, -39.4], 3.7, { depth: 1.6, skin: 'toy', feet: [[0, 0, 1.2]] });
  k.zone([-34, 35, -39.4], 5, { look: k.W - 0.85, pitch: 0.6, dist: 12.5, lift: 0.8 });
  k.decor('grotto', [-35, 35.2, -39.4]);
  k.friend('sud', [-36.4, 35.2, -37.6], { yaw: 1.3, jar: true });
  k.ring([-34.6, 35.2, -39.8], 1.7, 8);
  // ---- 3. they drift
  k.zone([-20, 35, -52.5], 4.5, { look: k.N + 0.75, pitch: 0.4, dist: 14 });
  f(-15, -50.8, 1.6, {
    path: [
      [-13, -50.8],
      [-17.6, -51],
    ],
    leg: 2.8,
    drink: 5.6,
  });
  f(-21, -54.2, 1.6, {
    path: [
      [-19, -54.6],
      [-23, -54],
    ],
    leg: 2.8,
    offset: 2.8,
    drink: 5.6,
  }); // one comes while the other goes: they meet every 5.6 s
  // ---- a calm island, and whoever sits on it. His stage: nothing on it, a fat sponge bumper all round with two gaps: where the float comes by and where the raft docks
  const I = [-31, 35.4, -62],
    RIM = 6.05;
  k.round(I, 6.4, { depth: 2, skin: 'toy', medal: true, feet: [[0, 0, 2]] });
  k.check('The calm island', [-26.6, 35.4, -57.6], k.N + 0.6, 3.2);
  k.zone([-30, 35.4, -61], 6.4, { look: k.N + 0.42, pitch: 0.34, dist: 15, lift: 1.4 });
  for (const [from, to, n] of [
    [1.56, 2 * Math.PI + 0.5, 15],
    [0.94, 1.13, 1],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * (i + 0.5)) / n;
      k.solid(
        'hidden',
        [I[0] + RIM * Math.sin(a), I[1] + 0.5, I[2] + RIM * Math.cos(a)],
        k.turned(k.rect(((to - from) / n) * RIM + 0.06, 0.6), a),
        0.5,
        {},
      );
    }
    k.thing({ view: 'bumper', at: { x: I[0], y: I[1], z: I[2] }, r: RIM, from, to });
  }
  const sawyer = k.add(saw(k, [-33, 35.4, -65], { yaw: 0.6, sight: 10.5, id: 'saw2' }));
  // He begins it himself, as soon as somebody lands. But whoever has just come back here and does not move is left alone. And he takes his time at the rim: long enough to run there and hit him first.
  {
    let back = null;
    k.on('restart', () => {
      const h = L.s.hero;
      back = { x: h.x, z: h.z };
    });
    k.on('respawn', () => {
      const h = L.s.hero;
      back = { x: h.x, z: h.z };
    });
    const tick = sawyer.tick,
      go = sawyer.go;
    sawyer.tick = function (s, dt) {
      if (back) {
        const h = s.hero;
        if (hypot(h.x - back.x, h.z - back.z) > 1.4 || s.buffer.hand > 0) back = null;
        else this.peace = max(this.peace, 0.6);
      }
      return tick.call(this, s, dt);
    };
    sawyer.go = function (phase, time, ...a) {
      return go.call(this, phase, phase === 'recover' ? 3 : time, ...a);
    };
  }
  k.ring(I, 5.1, 7);
  // First fight, first lesson: his blow never throws anybody off the island.
  k.on('hurt', () => {
    const h = L.s.hero,
      dx = h.x - I[0],
      dz = h.z - I[2],
      d = hypot(dx, dz);
    if (sawyer.over || sawyer.dead || d > 6.4 || abs(h.y - I[1]) > 1.5) return;
    const out = (h.vx * dx + h.vz * dz) / (d || 1),
      most = max(0, 5 - d) * 1.6;
    if (out > most) {
      h.vx -= ((out - most) * dx) / d;
      h.vz -= ((out - most) * dz) / d;
    }
  });
  // ---- 4. the raft. A sponge sits at its stern and drinks out of the canal: wring it, and it squirts the raft ahead. It comes to the island when he is there, and home again when he is gone
  const P = [
      [-22.3, -60.6],
      [-15.5, -56.2],
      [-7, -53.4],
      [2, -52.8],
      [11, -55.6],
      [18.6, -63.2],
    ],
    C = [];
  for (let i = 0; i < P.length - 1; i++) {
    const q = (j) => P[max(0, min(P.length - 1, j))];
    for (let n = 0; n < 10; n++) {
      const u = n / 10,
        c = (a) => {
          const [p, b, e, d] = [q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a]];
          return (
            0.5 * (2 * b + (e - p) * u + (2 * p - 5 * b + 4 * e - d) * u * u + (3 * b - p - 3 * e + d) * u * u * u)
          );
        };
      C.push([c(0), c(1)]);
    }
  }
  C.push(P.at(-1));
  const far = [0];
  for (let i = 1; i < C.length; i++) far.push(far[i - 1] + hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]));
  const LONG = far.at(-1),
    AWAY = 8,
    isle = L.checks.at(-1);
  const raft = k.deck([P[0][0], 34.9, P[0][1]], 5, 4.4, { skin: 'raft', move: true, depth: 0.8, cut: 0.7 });
  const bars = [],
    wake = { x: 0, y: Y, z: 0 },
    motor = k.sponge([P[0][0] - 1.7, 34.9, P[0][1]], [0.72], {
      dry: 0.7,
      full: 1.45,
      spring: 1.6,
      w: 1,
      aim: wake,
      onWring: (n) => {
        if (ride.idle > 1.5) return;
        ride.v = min(9.5, max(ride.v, 0) + 1 + 7 * n ** 1.5);
        L.emit('jet', { x: motor.x, y: 34.9, z: motor.z, n });
      },
      onPunch: (n) => {
        if (n < 0.12 && ride.idle < 1.5) ride.v = min(9.5, max(ride.v, 0) + 0.8);
      },
    });
  // On the raft one looks along the way it goes, from low enough that the sluice stays behind the camera and the next bar lies across the picture.
  const eye = k.zone([0, 35, -56], -999, { look: k.N - 0.8, pitch: 0.46, dist: 12.5, lift: 0.8 });
  const ride = k.thing({
    view: 'raft',
    at: { x: 0, y: 34.9, z: -56 },
    always: true,
    solid: raft,
    motor,
    bars,
    s: AWAY,
    v: 0,
    idle: 9,
    seen: 0,
    full: false,
    kin: false,
    along: false,
    dip: 0,
    dv: 0,
    line: C,
    before(_, dt) {
      const h = L.s.hero,
        on = h.state !== 'air' && (h.floor === raft || h.floor === motor.solid),
        air = !on && hypot(h.x - raft.x, h.z - raft.z) < 4.6 && h.state === 'air',
        px = raft.x,
        py = raft.top,
        pz = raft.z;
      this.idle = on || air ? 0 : this.idle + dt;
      // Who jumps up on it comes down on it, however fast it glides: near the raft he flies along with it, and off it with its speed.
      const by = !on && h.state === 'air' && abs(h.x - raft.x) < 3.4 && abs(h.z - raft.z) < 3.2 && h.y > raft.top - 0.3;
      if (on) {
        this.kin = true;
        this.along = false;
      } else if (h.state !== 'air') this.kin = this.along = false;
      else if (this.kin && by !== this.along) {
        this.along = by;
        const q = by ? -1 : 1;
        h.vx += raft.vx * q;
        h.vz += raft.vz * q;
        if (!by) this.kin = false;
      }
      if (isle.rung) this.seen += dt;
      eye.x = raft.x;
      eye.z = raft.z;
      eye.r = (on || this.along) && this.s > 1.5 ? 99 : -999;
      // With him on it: glides on what the sponge gave, and never quite stands still. Without him: home, once he has seen the island.
      if (this.idle < 1.6) {
        this.v += (max(on ? 0.7 : 0, this.v * 0.0) - this.v) * min(1, 0.62 * dt);
        this.v = min(this.v, Math.sqrt(12 * max(0, LONG - this.s)) + 0.02);
      } else {
        const to = this.seen > 4 || sawyer.beaten ? 0 : AWAY,
          d = to - this.s;
        this.v += max(-7 * dt, min(7 * dt, Math.sign(d) * min(7, Math.sqrt(7 * Math.abs(d))) - this.v));
      }
      this.s = max(0, min(LONG, this.s + this.v * dt));
      if ((this.s === 0 && this.v < 0) || (this.s === LONG && this.v > 0)) this.v = 0;
      let i = 0;
      while (i < far.length - 2 && far[i + 1] < this.s) i++;
      const u = (this.s - far[i]) / (far[i + 1] - far[i]),
        dx = (C[i + 1][0] - C[i][0]) / (far[i + 1] - far[i]),
        dz = (C[i + 1][1] - C[i][1]) / (far[i + 1] - far[i]);
      raft.x = C[i][0] + (C[i + 1][0] - C[i][0]) * u;
      raft.z = C[i][1] + (C[i + 1][1] - C[i][1]) * u;
      this.dv += ((on ? -0.1 : 0) - this.dip) * 60 * dt - this.dv * 5 * dt;
      this.dip += this.dv * dt;
      raft.top = 34.9 + this.dip + 0.03 * Math.sin(L.time * 1.7);
      k.moved(raft, px, py, pz, dt);
      if (this.along) {
        h.x += raft.x - px;
        h.z += raft.z - pz;
        if (this.v > 2.5) {
          h.x = max(raft.x - 2.1, min(raft.x + 2, h.x));
          h.z = max(raft.z - 1.8, min(raft.z + 1.8, h.z));
        }
      }
      motor.x = motor.solid.x = raft.x - 1.75;
      motor.z = motor.solid.z = raft.z;
      motor.y = raft.top;
      motor.solid.vx = raft.vx;
      motor.solid.vz = raft.vz;
      motor.soak(dt * 0.95);
      if (motor.w > 0.85 !== this.full) {
        this.full = !this.full;
        if (this.full) {
          motor.hv += 5;
          motor.pv -= 3;
          if (on) L.emit('glug', { x: motor.x, y: motor.solid.top, z: motor.z, w: 1, sponge: motor });
        }
      } // full: one hiccup
      // The bars wring the motor, and that is one more jet for nothing. Whoever stands there and does not hop is tossed over, and the raft slips away under him.
      for (const b of bars) {
        if (abs(motor.x - b.x) < 1.05) {
          if (!b.on) {
            b.on = true;
            motor.wring(1);
            if (on || air) ride.v = max(ride.v, 6.5);
          }
          motor.press = 0.85;
          motor.pv = 0;
          motor.h = min(motor.h, 0.62);
          motor.hv = min(0, motor.hv);
          motor.w = min(motor.w, 0.1);
        } else b.on = false;
        const u = b.x - h.x;
        b.bend += b.bv * dt;
        b.bv += (-b.bend * 240 - b.bv * 7) * dt;
        if (on && u > -0.2 && u < 0.98 && abs(h.z - b.z) < 3 && h.state === 'ground') {
          this.v = max(this.v, 5);
          L.bounce(1.7, 1.01);
          h.vx = h.vz = 0;
          this.kin = this.along = true;
          b.bv = 5;
          L.emit('boing', { x: b.x, y: 35.9, z: h.z, power: 0.6 });
        }
      }
      wake.x = motor.x - dx * 5;
      wake.z = motor.z - dz * 5;
    },
  });
  k.on('land', (e) => {
    if (L.s.hero.floor === raft) ride.dv -= min(1.4, e.power * 0.09);
  });
  for (const x of [-10.6, 8])
    bars.push(Object.assign(k.solid('bar', [x, 35.85, -54.4], k.rect(0.7, 5.6), 0.7, { d: 5.6 }), { bend: 0, bv: 0 }));
  for (const [x, z, look] of [
    [-19, -59, -0.5],
    [-9, -54.5, -0.62],
    [3, -54, -0.62],
    [13, -57.5, -0.62],
  ])
    k.zone([x, 35, z], 5, { look: k.N + look, pitch: 0.36, dist: 14.5, lift: 1 });
  k.gem(-10.6, 36.6, -54.4);
  k.gem(8, 36.6, -54.4);
  k.trail([-6.4, 35.2, -53.2], [3, 35.2, -52.8], 4);
  k.trail([12, 35.2, -56.2], [16, 35.2, -60], 3, 0.8);
  // ---- the round island in the middle: one long jump from the second float. Its cable comes down before the sluice, so it leads back into the way and never past it
  k.round([4, 35.85, -43.2], 3.3, { depth: 1.6, skin: 'toy', feet: [[0, 0, 1.1]] });
  k.zone([4, 35.85, -44], 2.4, { look: k.N - 0.2, pitch: 0.26, dist: 13, lift: 1.4 });
  k.decor('pod', [4, 35.85, -43.2]);
  k.ring([4, 35.85, -43.2], 1.9, 8);
  const gum = k.thing({
    view: 'gum',
    at: { x: 2.4, y: 35.85, z: -41.9 },
    left: 5,
    stash: k.stash(5),
    shake: 0,
    tick(_, dt) {
      this.shake = max(0, this.shake - dt * 2);
    },
  });
  k.round([2.4, 37.6, -41.9], 0.62, { skin: 'hidden', depth: 1.75, slick: true });
  gum.target = k.target({
    x: 2.4,
    y: 35.85,
    z: -41.9,
    r: 0.6,
    h: 1.9,
    kind: 'gum',
    hit() {
      gum.shake = 1;
      if (gum.left > 0) {
        const i = gum.left--,
          a = 0.2 + i * 0.5;
        Object.assign(gum.stash[i - 1], {
          x: 2.4 + 1.7 * Math.sin(a),
          y: 36.57,
          z: -41.9 - 1.7 * Math.cos(a),
          wait: false,
        });
        L.emit('gum', { x: 2.4, y: 36.6, z: -41.9, n: i });
      }
    },
  });
  k.cable(
    [
      [2.6, 40.3, -42.6],
      [-2.5, 39.5, -41],
      [-7.6, 38.6, -39.6],
      [-11.2, 38, -38.6],
    ],
    { speed: 13 },
  );
  // ---- 5. the hook
  k.deck([20, 35.4, -69.6], 6.4, 7.4, { depth: 1.8, skin: 'toy', feet: [[0, 0, 1.3]] });
  k.zone([19, 35.4, -69.6], 5, { look: k.W - 0.55, pitch: 0.22, dist: 14, lift: 2 });
  k.hook(11.9, 40.7, -70.8, { view: 'crane', mast: [21.6, 35.4, -72.2] });
  k.round([21.6, 41.6, -72.2], 0.6, { skin: 'hidden', depth: 6.2, slick: true });
  k.trail([15.4, 36.2, -70.3], [8.6, 36.2, -71.2], 5, -1);
  // ---- 6. the scale. Left: a sponge under a tap. Punch it, and all of it lands in the right one: that pan sinks, his own rises
  k.deck([0, 35, -72.7], 12.6, 9.4, {
    depth: 2,
    skin: 'toy',
    feet: [
      [-4, 0, 1.4],
      [4, 0, 1.4],
    ],
  });
  k.check('The scale', [4.4, 35, -70.2], k.N, 6);
  k.round([0, 37, -74], 0.95, { skin: 'hidden', depth: 2, slick: true });
  k.zone([0, 35, -73], 7, { look: k.N, pitch: 0.24, dist: 16, lift: 3 });
  k.zone([-3.4, 43, -75], 3, { look: k.N - 0.1, pitch: 0.3, dist: 15, lift: 1.4 });
  const [LO, HI] = [35.3, 43],
    left = k.deck([-3.4, LO, -74], 4, 4, { skin: 'dish', move: true, depth: 0.5, cut: 1.1 }),
    right = k.deck([3.4, HI, -74], 4, 4, { skin: 'dish', move: true, depth: 0.5, cut: 1.1 });
  const B = k.sponge([3.4, HI, -74], [1.15], { dry: 0.8, full: 1.9, spring: 3 }),
    A = k.sponge([-3.4, LO, -75], [0.85], { dry: 0.8, full: 1.8, w: 1, spring: 3 });
  A.aim = B;
  const tap = k.tap([-3.4, 51.6, -75], A, { rate: 0.5 });
  k.thing({
    view: 'scale',
    at: { x: 0, y: 35, z: -74 },
    left,
    right,
    u: 0,
    v: 0,
    sway: 0,
    sv: 0,
    LO,
    HI,
    danger: (h) => Math.abs(h.z + 74) < 3 && Math.abs(h.x) < 6 && h.y > 35.1,
    before(_, dt) {
      const h = L.s.hero,
        on = h.floor === left || h.floor === A.solid,
        py = left.top,
        qy = right.top;
      tap.on = this.u < 0.05 && A.w < 0.98;
      B.leak = on ? 0 : 0.26;
      // A little in it already shows: the pan twitches. Enough in it, and it goes all the way.
      const to = B.w > 0.34 ? 1 : B.w * 0.25,
        was = this.u;
      this.v += (max(-0.42, min(0.42, (to - this.u) * 2.2)) - this.v) * min(1, dt * 5);
      this.u = max(0, min(1, this.u + this.v * dt));
      if (this.u > 0.995 && to === 1) {
        this.u = 1;
        this.v = 0;
      }
      if (was < 1 && this.u === 1) L.emit('scale', { x: -3.4, y: HI, z: -74, up: true });
      this.sv += (-this.sway * 40 - this.sv * 2.4 + ((this.v - (this.last ?? 0)) / dt) * 0.5) * dt;
      this.sway += this.sv * dt;
      this.last = this.v;
      left.top = LO + (HI - LO) * this.u;
      right.top = HI - (HI - LO) * this.u;
      A.y = left.top;
      B.y = right.top;
      k.moved(left, left.x, py, left.z, dt);
      k.moved(right, right.x, qy, right.z, dt);
    },
  });
  k.trail([-3.4, 39, -73.4], [-3.4, 42, -73.4], 3);
  k.trail([-3.4, 43.2, -76.2], [-3.2, 43.2, -79.4], 3, 0.9);
  const at = (z) => () => L.sponges.find((s) => s.path && s.path[0][1] === z),
    aboard = {
      *[Symbol.iterator]() {
        yield raft.x + 0.4;
        yield raft.z;
      },
    },
    hop = { jump: () => [raft.x + 1, raft.z], ty: 34.9, now: true, when: () => L.s.hero.age > 0.06 };
  k.found({ 'the grotto': [-35, 35.2, -39.4], 'the round island': [4, 35.85, -43.2] }, { 'the grotto': true });
  k.route(
    { run: [0, -26.5] },
    { jump: [0, -30.6] },
    { jump: [2.8, -34.5] },
    { jump: [-0.8, -37.6] },
    { jump: [-5.2, -38.8] },
    { jump: [-10, -38.6] },
    { run: [X - 0.7, W + 4.4] },
    { punch: () => giver, until: () => jack.w > 0.5 },
    { wait: () => shutter.top > 41.4 },
    { run: [X, W + 1.8] },
    { run: [X, W - 3.6] },
    { chase: at(-50.8) },
    { chase: at(-54.6) },
    { jump: [-26.8, -57.8] },
    { fight: 40, max: 40 },
    { run: [-26.6, -60.6] },
    { run: [-25.5, -60.4], max: 9 },
    { wait: () => ride.s < 0.1 },
    { jump: () => [raft.x + 0.2, raft.z], ty: 34.9 },
    { punch: () => motor, until: () => raft.x > -14.4 },
    { run: aboard, until: () => raft.x > -12.7 },
    hop,
    { punch: () => motor, until: () => raft.x > 3.4 },
    { run: aboard, until: () => raft.x > 5.9 },
    hop,
    { punch: () => motor, until: () => raft.x > 17 },
    { run: aboard, until: () => raft.x > 18.2 },
    { jump: [19, -68] },
    { hook: [11.9, 40.7, -70.8], to: [3.4, -70.6] },
    { run: [-3.2, -70.6] },
    { run: [-3.4, -73] },
    { wait: () => A.w > 0.9 },
    { punch: () => A, until: () => B.w > 0.34 },
    { wait: () => left.top > 42.6 },
    { jump: [-3.4, -80.5] },
  );
}
