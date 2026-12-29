// Part 6, the last round: he steps on the first loose grate and the seam behind him gives way. One lid after the other pops off the wall, a jet comes out of every hole, and what he
// just stood on drops. A cork on a jet of its own lifts him over the worst of it, onto a window cleaner's basket that rolls on round the tank with him, while two lids pop AHEAD of it: jump over
// what comes out. Whoever falls starts again at the ledge with the checkpoint, and everything hangs in its place again. Ten seconds; one second of doubt on every step is allowed, two are not.
//   place on the round = p degrees from that ledge, the way he climbs (deg = -300 - p)
//   thing 'seams' { seams: [{ x, y, z, yaw, p, warn 0..1, k 0..1 how strong, t since it popped }], p how far it has burst, go }     thing 'loose' { solid, yaw, shake 0..1 }
//   thing 'gondola' { solid, a (its angle round the tank), u 0..1 how far, go }
// Events: gondola (it starts to roll), seam { n } a lid pops, sag a grate drops, hiss.
import { R, X, Z, at, rad, step, view, xz } from './places.js';

const { sin, cos, min, max, abs, hypot, atan2, PI } = Math;

// One hole in the wall: its lid shakes, pops off, and the jet hits whoever stands in it.
function squirt(k, lap, s, { h, ph, weak, dt }) {
  const { L } = k;
  const { run, basket } = lap;
  const by = s.early && basket.u > 0 && run.go ? basket.p - s.p + 13 : -99;
  const open = (run.go || run.done) && (run.p > s.p || by > 0) && !L.flags.drained;
  s.warn = open || !(run.go || run.done) ? 0 : max(0, min(1, 1 - (s.p - run.p) / 20), s.early ? 1 + by / 14 : 0);
  if (!open) {
    s.k = max(0, s.k - dt * 3);
    s.t = 0;
    return;
  }
  if (!s.t) L.emit('seam', { x: s.x + sin(s.yaw), y: s.y, z: s.z + cos(s.yaw), n: s.n });
  s.t += dt;
  const to = run.done ? 0.35 : s.t < 2.6 ? 1 : 0.6;
  s.k += (to - s.k) * min(1, dt * 12);
  if (run.done || !run.go) return;
  const dx = h.x - s.x;
  const dz = h.z - s.z;
  const d = dx * sin(s.yaw) + dz * cos(s.yaw);
  const b = dx * cos(s.yaw) - dz * sin(s.yaw);
  if (
    d > -0.5 &&
    d < 5 * weak &&
    abs(b) < (s.early ? 0.5 : 0.65) &&
    h.y - s.y > -2 &&
    h.y - s.y < (s.p > 112 ? 0.2 : 0.6)
  ) {
    const [x, z] = xz(seamDeg(ph - 9));
    k.hurt({ x, z }, { push: s.p > 112 ? 3 : 6.5 });
  }
}

export function seamDeg(p) {
  return -300 - p;
}

export function whereOnSeam(h) {
  const p = (((-300 - (atan2(h.x - X, h.z - Z) * 180) / PI) % 360) + 360) % 360;
  return p > 300 ? p - 360 : p;
}

const HIGH = [
  [-20, 81],
  [17, 81],
  [31, 82],
  [54, 83],
  [77, 83.8],
  [100, 83.8],
  [124, 84],
  [157, 84.2],
  [182, 84.2],
];
const END = 173;

function high(p) {
  let i = 0;
  while (i < HIGH.length - 2 && p > HIGH[i + 1][0]) i++;
  const [a, b] = [HIGH[i], HIGH[i + 1]];
  return a[1] + (b[1] - a[1]) * max(0, min(1, (p - a[0]) / (b[0] - a[0])));
}

// Where the basket rolls, from and to.
const FROM = 124;
const TO = 157;

function loose(k, lap, p, w = 3.2) {
  const { L } = k;
  const hero = () => L.s.hero;
  const y = high(p);
  const s = step(k, seamDeg(p), y, w, { skin: 'loose', move: true });
  const o = k.thing({
    view: 'loose',
    at: { x: s.x, y, z: s.z },
    solid: s,
    yaw: rad(seamDeg(p)),
    t: 0,
    shake: 0,
    before(_, dt) {
      const was = s.top;
      const drop = (lap.run.go || lap.run.done) && lap.run.p > p + 5;
      this.shake = drop ? 0 : lap.run.go ? max(0, min(1, 1 - (p + 5 - lap.run.p) / 22)) : 0;
      if (drop) {
        if (!this.t) L.emit('sag', { x: s.x, y, z: s.z });
        this.t += dt;
        if (this.t < 1.6) s.top -= this.t * 30 * dt;
        s.on = this.t < 0.2;
      } else {
        if (this.t) {
          s.top = max(y - 6, s.top);
          s.on = true;
          this.t = 0;
        }
        s.top += (y - (hero().floor === s ? 0.1 : 0) - s.top) * min(1, dt * 6);
      }
      k.moved(s, s.x, was, s.z, dt);
    },
  });
  k.gem(...at(seamDeg(p), 12.4, y + 0.4));
  return o.solid;
}

function eyes(k, p, y, r = 5, o = {}) {
  return k.zone(at(seamDeg(p), 12.4, y), r, {
    look: rad(seamDeg(p) - 9) + PI,
    pitch: 0.24,
    dist: 16.5,
    hold: 1.6,
    ...o,
  });
}

const LOW = 83.8;

// The lids on the wall, from the ledge with the checkpoint on.
function seamsOnTheWall() {
  const seams = [];
  for (const p of [
    13, 22.3, 31.6, 40.9, 50.2, 59.5, 68.8, 78.1, 87.4, 96.7, 106, 115.3, 124.6, 132, 140, 147.5, 155, 163, 171,
  ]) {
    const [x, z] = xz(seamDeg(p), R);
    seams.push({
      p,
      x,
      y: high(p) + (p > 112 ? 0.42 : 0.9),
      z,
      yaw: rad(seamDeg(p)),
      warn: 0,
      k: 0,
      t: 0,
      n: seams.length,
      early: p === 140 || p === 155,
    });
  }
  return seams;
}

function burstingSeam(k, lap, seams) {
  const { L } = k;
  const hero = () => L.s.hero;
  lap.run = k.thing({
    view: 'seams',
    at: { x: X, y: 83, z: Z },
    always: true,
    seams,
    p: 0,
    go: false,
    done: false,
    tick(_, dt) {
      const h = hero();
      const ph = whereOnSeam(h);
      const up = h.y > 79.5 && hypot(h.x - X, h.z - Z) < 17;
      const weak = L.flags.guzzler ? 0.7 : 1; // Guzzler has drunk half of it: it comes slower
      if (h.state === 'ground' && (h.floor === lap.first || !up)) {
        this.go = this.done = false;
        this.p = 0;
      }
      if (!this.go && !this.done && !L.flags.drained && up && h.state === 'ground' && ph > 20 && ph < 165) {
        this.go = true;
        this.p = 12;
        L.emit('gurgle', { x: h.x, y: h.y, z: h.z, n: 4 });
      }
      if (this.go && (h.floor === lap.last || (h.y > 86.9 && ph > 110 && h.state === 'ground'))) {
        this.go = false;
        this.done = true;
      }
      // Never far behind, never quite there: the nearer it comes the slower it is. Only who stands still is caught.
      if (this.go || this.done)
        this.p = min(END, this.p + ((this.done ? 5 : weak * max(2.6, min(5.4, (ph - this.p) * 0.18))) / 0.2164) * dt);
      if (this.go && lap.basket.go && lap.basket.u < 1) this.p = min(this.p, lap.basket.p - 10); // the basket is just as quick as the seam bursts
      for (const s of seams) squirt(k, lap, s, { h, ph, weak, dt });
    },
    danger: (h) => lap.run.go && h.y > 79.5 && h.y < 88 && whereOnSeam(h) > 20 && whereOnSeam(h) < 170,
  });
}

// Cork and basket hang low until he has rung the last round: nobody swings up here past the cable.
// The cork waits low, and shoots up as soon as he is on it.
function risingCork(k, lap) {
  const { L } = k;
  const hero = () => L.s.hero;
  const [cx, cz] = xz(seamDeg(100), 12.8);
  const cork = k.round([cx, LOW, cz], 1.7, { skin: 'cork', move: true, depth: 0.8 });
  let on = 0;
  let idle = 9;
  let u = 0;
  k.thing({
    view: 'spout',
    at: { x: cx, y: 80.7, z: cz },
    solid: cork,
    foot: 79.9,
    before(_, dt) {
      const h = hero();
      const was = cork.top;
      const stood = h.floor === cork;
      const over = h.state === 'air' && hypot(h.x - cx, h.z - cz) < 2.4 && h.y > cork.top;
      on = stood ? on + dt : 0;
      idle = stood || (over && u > 0.2) ? 0 : idle + dt;
      const go = on > 0.18 || (u > 0.05 && idle < 0.5);
      if (go && !this.up) L.emit('hiss', { x: cx, y: cork.top, z: cz });
      this.up = go;
      u = max(0, min(1, u + (go ? dt / 0.75 : -dt / 1.5)));
      cork.top +=
        ((L.flags.drained || !lap.check.rung ? 80.7 : LOW + 2.6 * k.ease(u) + 0.07 * sin(L.time * 9)) - was) *
        min(1, dt * 14);
      k.moved(cork, cx, was, cz, dt);
    },
  });
  return cork;
}

// The basket. It rolls as soon as he stands on it, and goes on while he jumps. Empty for a moment, it comes back for him.
function rollingBasket(k, lap) {
  const { L } = k;
  const hero = () => L.s.hero;
  const deck = k.round(at(seamDeg(FROM), 12.7, high(FROM)), 2.3, { skin: 'gondola', move: true, depth: 0.7 });
  let left = 9;
  let v = 0;
  lap.basket = k.thing({
    view: 'gondola',
    at: { x: deck.x, y: deck.top, z: deck.z },
    solid: deck,
    a: rad(seamDeg(FROM)),
    p: FROM,
    from: FROM,
    to: TO,
    u: 0,
    go: false,
    before(_, dt) {
      const h = hero();
      const on = h.floor === deck && h.state === 'ground';
      const px = deck.x;
      const py = deck.top;
      const pz = deck.z;
      left = on || (h.state === 'air' && this.u > 0 && hypot(h.x - px, h.z - pz) < 3.6 && h.y > py - 1) ? 0 : left + dt;
      const go = lap.check.rung && left < 0.6 && (on || this.u > 0);
      // Who jumps on it keeps its speed as long as he does not steer back: the basket never rolls away under a hop.
      if (left === 0 && !on && this.go && v > 0) {
        const tx = -cos(this.a);
        const tz = sin(this.a);
        const V = v * 0.2217;
        const w = h.vx * tx + h.vz * tz;
        const q = L.s.stick;
        if (w < V && (q?.x ?? 0) * tx + (q?.z ?? 0) * tz > -0.3) {
          h.vx += (V - w) * tx;
          h.vz += (V - w) * tz;
        }
      }
      if (go && !this.go) L.emit('gondola', { x: px, y: py, z: pz });
      this.go = go;
      v += ((go ? 12.6 : left > 1.4 ? -30 : 0) - v) * min(1, dt * 4);
      this.p = max(FROM, min(TO, this.p + v * dt));
      if ((this.p === TO && v > 0) || (this.p === FROM && v < 0)) v = 0;
      this.u = (this.p - FROM) / (TO - FROM);
      this.a = rad(seamDeg(this.p));
      deck.x = X + 12.7 * sin(this.a);
      deck.z = Z + 12.7 * cos(this.a);
      deck.top += (high(this.p) - (on ? 0.08 : 0) - (lap.check.rung ? 0 : 3.6) - deck.top) * min(1, dt * 4);
      k.moved(deck, px, py, pz, dt);
    },
  });
}

function beads(k) {
  k.trail(at(seamDeg(100), 12.8, LOW + 1.2), at(seamDeg(100), 12.8, LOW + 4), 3);
  for (const p of [43, 66, 88]) k.gem(...at(seamDeg(p), 12.4, high(p) + 1.8));
  for (const p of [137, 151]) for (const q of [-3, 0, 3]) k.gem(...at(seamDeg(p + q), 12.7, high(p) + (q ? 1.5 : 2)));
}

function views(k) {
  view(k, seamDeg(0), 81);
  for (const p of [31, 54, 77]) eyes(k, p, high(p));
  eyes(k, 100, 85.2, 4);
  for (const p of [124, 140, 157]) eyes(k, p, high(p), 4, { pitch: 0.3 });
  eyes(k, 182, 84.6, 4, { pitch: 0.36 });
}

export function chase(k) {
  const lap = { first: null, last: null, check: null, run: null, basket: null };
  lap.first = step(k, seamDeg(0), 81, 7.6);
  lap.check = k.check('The last round', at(seamDeg(-4), 12.4, 81), k.S, 4);
  k.trail(at(seamDeg(-8), 12.4, 81), at(seamDeg(8), 12.4, 81), 3);
  lap.last = step(k, seamDeg(182), 84.2, 5);
  k.sponge(at(seamDeg(183), 12.4, 84.2), [1.2], { kind: 'bale', dry: 0.9, spring: 5.2 });
  const seams = seamsOnTheWall();
  burstingSeam(k, lap, seams);
  for (const p of [31, 54, 77]) loose(k, lap, p);
  const cork = risingCork(k, lap);
  rollingBasket(k, lap);
  beads(k);
  views(k);
  return { run: lap.run, basket: lap.basket, cork };
}
