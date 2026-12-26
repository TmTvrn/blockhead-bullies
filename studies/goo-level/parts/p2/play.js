// 2. Stepping sponges. One idea after the other on the canal: floats that sink under him · a soaked sponge squirts its neighbour full, and that opens a sluice · floats that drift · a calm island
// with somebody on it · a raft (raft-play.js) one squirts along with a sponge (every punch pushes, a full sponge most), and two bars: hop them or be tossed, and they wring the sponge · a hook · the scale. Every set piece finds back to its beginning by itself, or stays open for good.
//   secrets: a lone float ferries from the sluice island out to a grotto in the west (a little one); the round island in the middle (beads, telescope, cable back to the sluice).
import { saw } from '../../foes/index.js';
import { raftRide } from './raft-play.js';

const { max, min, hypot, abs } = Math;
const WATER = 33.6; // the slime of the canal
const [SLUICE_X, SLUICE_Z] = [-12.5, -43];
const ISLE = [-31, 35.4, -62];
const RIM = 6.05; // where the bumper of the island lies

const float = (k, pool, x, z, r, o = {}) => k.sponge([x, WATER, z], [r], { kind: 'float', pool, ...o });

// The canal in its bends.
const canal = (k) =>
  k.pool({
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
    y: WATER,
    deep: 5,
    over: 60,
  });

// 1. They drink and go down.
function thirstyFloats(k, pool) {
  k.zone([0, 35, -27], 7, { look: k.N, pitch: 0.36, dist: 14, lift: 1 });
  float(k, pool, 0, -30.6, 1.75, { drink: 3 });
  float(k, pool, 2.8, -34.5, 1.6, { drink: 2.6 });
  float(k, pool, -0.8, -37.6, 1.45, { drink: 2.2 });
  float(k, pool, -5.2, -38.8, 1.45);
  k.gem(0, 34.6, -30.6);
  k.gem(2.8, 34.6, -34.5);
  k.gem(-0.8, 34.6, -37.6);
  k.gem(-5.2, 34.6, -38.8);
}

// 2. What leaves one lands in the other. The glass pot is a jack: its sponge lifts the shutter.
function sluice(k) {
  const { L } = k;
  k.deck([SLUICE_X, 35, -39.55], 8, 8.1, { depth: 2, skin: 'toy', feet: [[0, 1, 1.3]] });
  k.deck([SLUICE_X, 35, -45.6], 5.6, 4, { depth: 2, skin: 'toy', feet: [[0, 0, 1.2]] });
  k.zone([SLUICE_X + 1, 35, -38], 3, { look: k.N + 0.12, pitch: 0.32, dist: 13.5, lift: 1.4 });
  k.zone([SLUICE_X, 35, -47.4], 4, { look: k.N + 1.2, pitch: 0.32, dist: 12, lift: 0.8 }); // behind the gate from the side: the gate is never between him and the camera
  k.wall([SLUICE_X - 2.9, 35, SLUICE_Z], 2.2, 5.8, 0.9, { skin: 'sluice' });
  k.wall([SLUICE_X + 2.9, 35, SLUICE_Z], 2.2, 5.8, 0.9, { skin: 'sluice' });
  const jack = k.sponge([SLUICE_X + 2.7, 35.1, SLUICE_Z + 1.55], [0.78], {
    dry: 0.8,
    full: 3.1,
    punch: false,
    on: true,
  });
  const pot = k.solid('hidden', [SLUICE_X + 2.7, 41, SLUICE_Z + 1.55], k.disc(1, 20), 6, { slick: true });
  const giver = k.sponge([SLUICE_X - 2.4, 35, SLUICE_Z + 3.4], [1.15], {
    dry: 0.9,
    full: 2.2,
    w: 1,
    spring: 3.6,
    aim: jack,
  });
  const feed = k.tap([SLUICE_X - 2.4, 41.5, SLUICE_Z + 3.4], giver, { rate: 0.34 });
  const shutter = k.solid('shutter', [SLUICE_X, 40.2, SLUICE_Z], k.rect(3.7, 0.4), 4.4, { move: true, slick: true });
  k.thing({
    view: 'sluice',
    at: { x: SLUICE_X, y: 35, z: SLUICE_Z },
    pot,
    open: 0,
    before(_, dt) {
      const was = shutter.top;
      feed.on = giver.w < 0.98;
      shutter.top = 35 + jack.h + 0.1 + 4.4;
      k.moved(shutter, shutter.x, was, shutter.z, dt);
      if (!this.open && jack.w > 0.4) {
        this.open = 1;
        L.emit('sluice', { x: SLUICE_X, y: 37, z: SLUICE_Z });
      }
    },
  });
  k.trail([SLUICE_X, 35, SLUICE_Z + 1.4], [SLUICE_X, 35, SLUICE_Z - 3.2], 4);
  return { giver, jack, shutter };
}

// A lone float goes west, to a grotto with a little one.
function grotto(k, pool) {
  k.sponge([-19, WATER, -38.4], [1.6], {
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
}

// 3. They drift: one comes while the other goes, they meet every 5.6 s.
function driftingFloats(k, pool) {
  k.zone([-20, 35, -52.5], 4.5, { look: k.N + 0.75, pitch: 0.4, dist: 14 });
  float(k, pool, -15, -50.8, 1.6, {
    path: [
      [-13, -50.8],
      [-17.6, -51],
    ],
    leg: 2.8,
    drink: 5.6,
  });
  float(k, pool, -21, -54.2, 1.6, {
    path: [
      [-19, -54.6],
      [-23, -54],
    ],
    leg: 2.8,
    offset: 2.8,
    drink: 5.6,
  }); // one comes while the other goes: they meet every 5.6 s
}

// A calm island, and whoever sits on it. His stage: nothing on it, a fat sponge bumper all round with two gaps: where the float comes by and where the raft docks.
function calmIsland(k) {
  const { L } = k;
  k.round(ISLE, 6.4, { depth: 2, skin: 'toy', medal: true, feet: [[0, 0, 2]] });
  k.check('The calm island', [-26.6, 35.4, -57.6], k.N + 0.6, 3.2);
  k.zone([-30, 35.4, -61], 6.4, { look: k.N + 0.42, pitch: 0.34, dist: 15, lift: 1.4 });
  for (const [from, to, n] of [
    [1.56, 2 * Math.PI + 0.5, 15],
    [0.94, 1.13, 1],
  ]) {
    for (let i = 0; i < n; i++) {
      const angle = from + ((to - from) * (i + 0.5)) / n;
      k.solid(
        'hidden',
        [ISLE[0] + RIM * Math.sin(angle), ISLE[1] + 0.5, ISLE[2] + RIM * Math.cos(angle)],
        k.turned(k.rect(((to - from) / n) * RIM + 0.06, 0.6), angle),
        0.5,
        {},
      );
    }
    k.thing({ view: 'bumper', at: { x: ISLE[0], y: ISLE[1], z: ISLE[2] }, r: RIM, from, to });
  }
  const sawyer = k.add(saw(k, [-33, 35.4, -65], { yaw: 0.6, sight: 10.5, id: 'saw2' }));
  giveTime(k, sawyer);
  k.ring(ISLE, 5.1, 7);
  // First fight, first lesson: his blow never throws anybody off the island.
  k.on('hurt', () => {
    const hero = L.s.hero;
    const dx = hero.x - ISLE[0];
    const dz = hero.z - ISLE[2];
    const d = hypot(dx, dz);
    if (sawyer.over || sawyer.dead || d > 6.4 || abs(hero.y - ISLE[1]) > 1.5) return;
    const out = (hero.vx * dx + hero.vz * dz) / (d || 1);
    const most = max(0, 5 - d) * 1.6;
    if (out > most) {
      hero.vx -= ((out - most) * dx) / d;
      hero.vz -= ((out - most) * dz) / d;
    }
  });
  return sawyer;
}

// He begins it himself, as soon as somebody lands. But whoever has just come back here and does not move is left alone. And he takes his time at the rim: long enough to run there and hit him first.
function giveTime(k, sawyer) {
  const { L } = k;
  let back = null;
  k.on('restart', () => {
    const hero = L.s.hero;
    back = { x: hero.x, z: hero.z };
  });
  k.on('respawn', () => {
    const hero = L.s.hero;
    back = { x: hero.x, z: hero.z };
  });
  const tick = sawyer.tick;
  const go = sawyer.go;
  sawyer.tick = function (s, dt) {
    if (back) {
      const hero = s.hero;
      if (hypot(hero.x - back.x, hero.z - back.z) > 1.4 || s.buffer.hand > 0) back = null;
      else this.peace = max(this.peace, 0.6);
    }
    return tick.call(this, s, dt);
  };
  sawyer.go = function (phase, time, ...a) {
    return go.call(this, phase, phase === 'recover' ? 3 : time, ...a);
  };
}

// The round island in the middle: one long jump from the second float. Its cable comes down before the sluice, so it leads back into the way and never past it.
function roundIsland(k) {
  const { L } = k;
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
        const i = gum.left--;
        const angle = 0.2 + i * 0.5;
        Object.assign(gum.stash[i - 1], {
          x: 2.4 + 1.7 * Math.sin(angle),
          y: 36.57,
          z: -41.9 - 1.7 * Math.cos(angle),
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
}

// 5. The hook.
function hook(k) {
  k.deck([20, 35.4, -69.6], 6.4, 7.4, { depth: 1.8, skin: 'toy', feet: [[0, 0, 1.3]] });
  k.zone([19, 35.4, -69.6], 5, { look: k.W - 0.55, pitch: 0.22, dist: 14, lift: 2 });
  k.hook(11.9, 40.7, -70.8, { view: 'crane', mast: [21.6, 35.4, -72.2] });
  k.round([21.6, 41.6, -72.2], 0.6, { skin: 'hidden', depth: 6.2, slick: true });
  k.trail([15.4, 36.2, -70.3], [8.6, 36.2, -71.2], 5, -1);
}

// 6. The scale. Left: a sponge under a tap. Punch it, and all of it lands in the right one: that pan sinks, his own rises.
function scale(k) {
  const { L } = k;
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
  const [LO, HI] = [35.3, 43];
  const left = k.deck([-3.4, LO, -74], 4, 4, { skin: 'dish', move: true, depth: 0.5, cut: 1.1 });
  const right = k.deck([3.4, HI, -74], 4, 4, { skin: 'dish', move: true, depth: 0.5, cut: 1.1 });
  const taker = k.sponge([3.4, HI, -74], [1.15], { dry: 0.8, full: 1.9, spring: 3 });
  const giver = k.sponge([-3.4, LO, -75], [0.85], { dry: 0.8, full: 1.8, w: 1, spring: 3 });
  giver.aim = taker;
  const tap = k.tap([-3.4, 51.6, -75], giver, { rate: 0.5 });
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
      const hero = L.s.hero;
      const on = hero.floor === left || hero.floor === giver.solid;
      const py = left.top;
      const qy = right.top;
      tap.on = this.u < 0.05 && giver.w < 0.98;
      taker.leak = on ? 0 : 0.26;
      // giver little in it already shows: the pan twitches. Enough in it, and it goes all the way.
      const to = taker.w > 0.34 ? 1 : taker.w * 0.25;
      const was = this.u;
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
      giver.y = left.top;
      taker.y = right.top;
      k.moved(left, left.x, py, left.z, dt);
      k.moved(right, right.x, qy, right.z, dt);
    },
  });
  k.trail([-3.4, 39, -73.4], [-3.4, 42, -73.4], 3);
  k.trail([-3.4, 43.2, -76.2], [-3.2, 43.2, -79.4], 3, 0.9);
  return { giver, taker, left };
}

export default function (k) {
  const { L } = k;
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
  const pool = canal(k);
  thirstyFloats(k, pool);
  const { giver, jack, shutter } = sluice(k);
  grotto(k, pool);
  driftingFloats(k, pool);
  const sawyer = calmIsland(k);
  // 4. The raft.
  const { raft, motor, ride } = raftRide(k, WATER, L.checks.at(-1), sawyer);
  roundIsland(k);
  hook(k);
  const { giver: overTheLeftPan, taker, left } = scale(k);
  const floatFrom = (z) => () => L.sponges.find((s) => s.path && s.path[0][1] === z);
  const aboard = {
    *[Symbol.iterator]() {
      yield raft.x + 0.4;
      yield raft.z;
    },
  };
  const hop = { jump: () => [raft.x + 1, raft.z], ty: 34.9, now: true, when: () => L.s.hero.age > 0.06 };
  k.found({ 'the grotto': [-35, 35.2, -39.4], 'the round island': [4, 35.85, -43.2] }, { 'the grotto': true });
  k.route(
    { run: [0, -26.5] },
    { jump: [0, -30.6] },
    { jump: [2.8, -34.5] },
    { jump: [-0.8, -37.6] },
    { jump: [-5.2, -38.8] },
    { jump: [-10, -38.6] },
    { run: [SLUICE_X - 0.7, SLUICE_Z + 4.4] },
    { punch: () => giver, until: () => jack.w > 0.5 },
    { wait: () => shutter.top > 41.4 },
    { run: [SLUICE_X, SLUICE_Z + 1.8] },
    { run: [SLUICE_X, SLUICE_Z - 3.6] },
    { chase: floatFrom(-50.8) },
    { chase: floatFrom(-54.6) },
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
    { wait: () => overTheLeftPan.w > 0.9 },
    { punch: () => overTheLeftPan, until: () => taker.w > 0.34 },
    { wait: () => left.top > 42.6 },
    { jump: [-3.4, -80.5] },
  );
}
