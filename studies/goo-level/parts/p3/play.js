// 3. The wringer hall. Long sponge belts run through rollers.
//   first belt   slow, two rollers, a dry drip pan under it: nothing can happen
//   log pile     three rollers one above the other to climb while they turn
//   upper belt   runs AGAINST him, through a wringer that opens and closes
//   scale        the machine of part 2 once more, now he is the weight himself: a slow ride down with a view of what waits
//   press room   a deck to fight on, and somebody's own roller, which also takes the somebody (things 'press')
//   wet belt     soaked cushions ride along; every one that goes through a roller squirts. Stamp them flat first, or time the hop
// Below the upper belt the return belt brings back whoever fell. Under there: a friend. High up behind the press room: a rail home.

import { helper } from '../../foes/index.js';
import { CYCLE, belt, gate, roller } from './belts-play.js';
import { UP, Y } from './places.js';
import { pressRoom } from './press-play.js';

const { abs, min, max, hypot } = Math;

const LONG = 22; // from one cushion to the next but one
const WET = 62; // here a cushion is soaked again

function drum(k, i, y, z, v, wide = 5) {
  const s = k.solid('hidden', [24.4, y, z], k.rect(wide, 1.15), 1.45, { vz: v, move: true, role: 'roller' });
  return k.thing({ view: 'log', at: { x: 24.4, y, z }, solid: s, wide, v, i });
}

function firstBelt(k) {
  k.check('The wringer hall', [-1, Y, -83], k.E, 5);
  k.zone([10, Y, -83], 9, { look: k.E, pitch: 0.4, dist: 13.5 });

  // 1. One slow roller, then another
  k.deck([14, 41.4, -83], 11.2, 6.6, { skin: 'pan', depth: 0.5 });
  const a = belt(k, 8, 20.2, Y, -83, 2.6);
  roller(k, a, 14.2, { soft: true });
  roller(k, a, 19.6);
  k.gem(9.6, Y, -83);
  k.gem(11, Y, -83);
  k.gem(14.2, Y + 2, -83);
  k.gem(16, Y, -83);
  k.gem(17.4, Y, -83);
  k.gem(19.6, Y + 2, -83);
}

// 2. The log pile. Under it is only deck.
function logPile(k) {
  k.deck([24.4, Y, -80.4], 7, 14.2, { depth: 5 });
  k.zone([24.4, Y + 1, -79], 4.4, { look: k.S + 0.75, pitch: 0.42, dist: 14, lift: 1 });
  drum(k, 0, Y + 1.45, -76.1, -1.5);
  drum(k, 1, Y + 2.9, -74.85, 1.5);
  drum(k, 2, Y + 4.35, -73.6, -1.5);
  k.gem(24.4, Y + 1.5, -76.1);
  k.gem(24.4, Y + 2.95, -74.85);
  k.gem(24.4, Y + 4.4, -73.6);
}

// 3. Against him, and through a wringer that breathes
function upperBelt(k) {
  k.deck([25, UP, -71.4], 7.4, 3.5, { depth: 0.9, cut: 0.3 });
  // From the side: here one must see both nips and himself between them.
  k.zone([26, UP, -71.6], 3, { look: 0.8, pitch: 0.46, dist: 13 });
  k.zone([36, UP, -72.4], 8, { look: 0.16, pitch: 0.42, dist: 14, lift: 0.6 });
  const c = belt(k, 29.2, 43.6, UP, -72.4, -3);
  roller(k, c, 30);
  const g1 = gate(k, c, 34.4, 0);
  const g2 = gate(k, c, 39.8, CYCLE / 2);
  k.trail([31.4, UP, -72.4], [33, UP, -72.4], 2);
  k.trail([36, UP, -72.4], [38.4, UP, -72.4], 3);
  k.trail([41.4, UP, -72.4], [43, UP, -72.4], 2);
  k.deck([47.6, UP, -72.4], 6.4, 4.8, { depth: 1.2 });
  k.zone([47.4, UP, -72.6], 3.4, { look: k.E + 0.35, pitch: 0.78, dist: 10.5, lift: 0.4 });
  return { g1, g2 };
}

// The scale again, the other way round: now HE is the weight. The pan carries him down into the press room, slowly enough to look round; the sponge on the other pan goes up. Off it, it comes back up.
function wayDown(k) {
  const { L } = k;
  const hero = () => L.s.hero;
  const X = 51;
  const Z = -76.9;
  const LO = 43.42;
  const left = k.deck([X - 3.4, UP, Z], 4, 4, { skin: 'dish', move: true, depth: 0.5, cut: 1.1 });
  const right = k.deck([X + 3.4, LO, Z], 4, 4, { skin: 'dish', move: true, depth: 0.5, cut: 1.1 });
  const fat = k.sponge([X + 3.4, LO, Z], [1.2], { dry: 0.9, full: 1.9, w: 0.95, leak: 0, spring: 3 });
  fat.splash = true;
  k.round([X, 58, Z], 0.55, { skin: 'hidden', depth: 19, slick: true });
  k.thing({
    view: 'scale',
    at: { x: X, y: 41.2, z: Z },
    top: 16.4,
    left,
    right,
    u: 1,
    v: 0,
    sway: 0,
    sv: 0,
    idle: 9,
    LO,
    HI: UP,
    before(_, dt) {
      const h = hero();
      const on = h.floor === left;
      const py = left.top;
      const qy = right.top;
      this.idle = on ? 0 : this.idle + dt;
      const to = on ? 0 : this.idle > 1.6 ? 1 : this.u;
      if (on && this.u > 0.98 && this.v > -0.02) L.emit('pan', { x: left.x, y: left.top, z: Z });
      this.v += (max(-0.36, min(0.36, (to - this.u) * 2.4)) - this.v) * min(1, dt * 4);
      this.u = max(0, min(1, this.u + this.v * dt));
      if (this.u === 0 || this.u === 1) this.v = 0;
      this.sv += (-this.sway * 40 - this.sv * 2.4 + ((this.v - (this.last ?? 0)) / dt) * 0.5) * dt;
      this.sway += this.sv * dt;
      this.last = this.v;
      if (fat.squeezed > 3 && fat.w < 0.95) fat.w += dt * 0.2;
      left.top = LO + (UP - LO) * this.u;
      right.top = UP - (UP - LO) * this.u;
      fat.y = right.top;
      k.moved(left, left.x, py, left.z, dt);
      k.moved(right, right.x, qy, right.z, dt);
    },
    danger: (q) => abs(q.x - X) < 6 && abs(q.z - Z) < 2.4,
  });

  // The brave way: from the edge of the deck five metres down onto the fat sponge on the other pan. All of it lands on whoever waits below, and while he shakes himself one is over on the wet belt. Beads show it.
  k.trail([50.6, 49.6, -73.6], [54.2, 46.4, -76.6], 4, 0.5);
  k.trail([54.6, 44, -78.6], [55.6, 43.3, -81.6], 3, 0.5);
  k.zone([47.6, UP - 0.6, -77], 2.2, { look: k.E - 0.35, pitch: 0.52, dist: 14.5 });
  k.zone([47.6, 45, -77.2], 2.4, { look: k.E - 0.3, pitch: 0.5, dist: 14.5 });
}

// The way back below it. The low tunnel lets nobody jump upstream.
function wayBack(k) {
  const back = belt(k, 28.2, 43.7, Y, -77.2, -8.6, 4.2, { cargo: true });
  k.solid('hidden', [35.6, Y + 5, -77.2], k.rect(2.4, 5), 3.35, { slick: true });
  k.thing({ view: 'tunnel', at: { x: 35.6, y: Y, z: -77.2 }, belt: back });
}

// Secret: the shelf under the upper belt.
function hiddenShelf(k) {
  k.deck([39.8, Y, -72.6], 4.4, 3.4, { depth: 0.8, cut: 0.4 });
  k.friend('wringer-shelf', [40.6, Y, -72], { yaw: Math.PI });
  k.ring([39.6, Y, -72.8], 1.2, 5);
  k.zone([41, Y, -76.6], 5, { look: k.S - 0.55, pitch: 0.45, dist: 11.5 });
}

// Secret: a dry sponge, a perch, and a rail home over the wet belt.
function perch(k) {
  k.sponge([49.4, UP, -71.4], [0.95], { kind: 'bale', dry: 0.9, spring: 4.9 });
  k.deck([56.4, 53.2, -72.6], 3.6, 3.6, { depth: 0.8 });
  k.ring([56.4, 53.2, -72.6], 1.1, 6);
  k.zone([56.4, 53.2, -72.6], 2.6, { look: k.N + 0.39, pitch: 0.3, dist: 11, lift: 0.6 });
  k.friend('perch', [57.4, 53.2, -71.6], { yaw: Math.PI - 0.6 });
  k.trail([50.2, 52.6, -71.6], [54.6, 54.2, -72.4], 4, 0.6);
  k.cable([
    [55, 55.7, -71.2],
    [57.2, 55.6, -72.7],
    [59.5, 54.9, -74.4],
    [64, 51, -78],
    [69, 46.4, -79.2],
  ]);
  k.trail([58.2, 52.9, -73.4], [67, 46.2, -78.8], 8, 0.35);
}

// A cushion comes round again soaked. At a roller it squirts, unless somebody stamped it flat.
function turnBumps(k, e, dt, r1, r2) {
  const { L } = k;
  for (const b of e.bumps) {
    const was = b.x;
    b.x = e.x0 - 1 + ((e.v * L.time + b.i * (LONG / 2)) % LONG);
    if (b.x < was) {
      b.flat = false;
      b.w = 1;
    }
    if (was < WET && b.x >= WET) {
      b.w = 1;
      b.flat = false;
    }
    for (const r of [r1, r2])
      if (was < r.at.x - 0.35 && b.x >= r.at.x - 0.35) {
        if (b.w > 0.5 && !b.flat) {
          r.squirt = 0.62;
          L.emit('squirt', {
            x: r.at.x,
            y: Y + 1.4,
            z: -83,
            from: { x: r.at.x, y: Y + 1.4, z: -83 },
            to: null,
            yaw: -Math.PI / 2,
            n: 1,
            time: 0.5,
          });
        }
        b.w = 0;
      }
    b.h += ((b.flat || b.w < 0.5 ? 0.15 : 1) - b.h) * min(1, dt * 14);
  }
}

// 5. The wet belt
function wetBelt(k) {
  const { L } = k;
  const hero = () => L.s.hero;
  const e = belt(k, 54.3, 66.4, Y, -83, 4);
  const r1 = roller(k, e, 58.8);
  const r2 = roller(k, e, 65.4);
  e.wetAt = WET;
  for (const i of [0, 1]) e.bumps.push({ x: 0, w: 1, h: 1, i, flat: false });
  const plain = e.tick;
  e.tick = (l, dt) => {
    plain?.call(e, l, dt);
    turnBumps(k, e, dt, r1, r2);
  };
  k.on('land', (ev) => {
    if (hero().floor !== e.solid) return;
    for (const b of e.bumps)
      if (abs(b.x - ev.x) < 1.05 && b.w > 0.5 && !b.flat) {
        b.flat = true;
        b.w = 0;
        L.emit('squirt', {
          x: b.x,
          y: Y + 0.3,
          z: -83,
          from: { x: b.x, y: Y + 0.3, z: -83 },
          to: null,
          yaw: 0,
          n: 0.6,
          time: 0.4,
        });
        L.emit('squish', { x: b.x, y: Y, z: ev.z, power: 1, n: 0.6 });
      }
  });
  k.gem(56.6, Y, -83);
  k.gem(58.8, Y + 2.1, -83);
  k.gem(62, Y, -83);
  k.gem(65.4, Y + 2.1, -83);
  // A splash guard of glass (decor.js): the belt is wet, and nobody flies in from the scale.
  k.solid('hidden', [62, Y + 4.4, -80.45], k.rect(9.4, 0.3), 5, { slick: true });
  return { r1, r2, e };
}

// Two dials to slap. They do nothing at all.
function dials(k) {
  const { L } = k;
  for (const [x, y, z, yaw] of [
    [3.4, Y, -87.9, 0],
    [27.2, Y, -86.8, -0.5],
  ]) {
    const d = k.thing({
      view: 'dial',
      at: { x, y, z },
      yaw,
      v: 0,
      a: 0,
      tick(_, dt) {
        this.v += (-this.a * 30 - this.v * 1.1) * dt;
        this.a += this.v * dt;
      },
      target: k.target({
        x,
        y,
        z,
        r: 0.45,
        h: 1.3,
        kind: 'dial',
        hit() {
          d.v += 14;
          L.emit('dial', { x, y: y + 0.9, z });
        },
      }),
    });
  }
}

// Whoever finds a hidden place hears it, once.
function secrets(k) {
  const { L } = k;
  const hero = () => L.s.hero;
  const left = new Map([
    ['wringer shelf', [39.8, Y, -72.6]],
    ['wringer perch', [56.4, 53.2, -72.6]],
  ]);
  k.thing({
    at: { x: 48, z: -72 },
    range: 40,
    tick() {
      const h = hero();
      for (const [id, [x, y, z]] of left)
        if (hypot(h.x - x, h.z - z) < 2.4 && abs(h.y - y) < 1.2 && h.state !== 'air') {
          left.delete(id);
          L.emit('secret', { id, x, y, z });
        }
    },
  });
}

function theWay(k, { r1, r2, e, g1, g2 }) {
  const { L } = k;
  const hero = () => L.s.hero;
  const gap = (r, front) => () => {
    const hot = r.squirt > -0.05 && r.squirt > 0;
    return !hot && !e.bumps.some((b) => b.w > 0.5 && !b.flat && b.x < r.at.x && b.x > r.at.x - front);
  };
  const hop = (jump) => ({ jump, now: true, when: () => hero().age > 0.05 });
  const go = (g) => g.time() > 0.2 && g.time() < 0.8;
  k.route(
    { run: [6.2, -83] },
    { jump: [9.6, -83] },
    { run: [12, -83] },
    hop([16.4, -83]),
    { run: [17.3, -83] },
    hop([22.6, -83]),
    { run: [24.4, -78.6] },
    hop([24.4, -76.1]),
    hop([24.4, -74.85]),
    hop([24.4, -73.6]),
    hop([24.8, -71.4]),
    { run: [27.8, -72.2] },
    { jump: [31.9, -72.4] },
    { run: [33, -72.4], until: () => hero().x > 32.4 && go(g1) },
    { run: [37.4, -72.4], until: () => hero().x > 36.4 && go(g2) },
    { run: [42.9, -72.4] },
    { jump: [46.6, -72.4] },
    { run: [47.6, -73.6] },
    { run: [47.6, -76.9] },
    { wait: () => hero().y < 43.7 },
    { run: [47.6, -80.6] },
    { fight: 40, max: 40 },
    { run: [52.2, -83.6] },
    { jump: [56.3, -83] },
    { run: [56.2, -83], until: gap(r1, 2.4) },
    hop([61, -83]),
    { run: [62.6, -83], until: gap(r2, 2.4) },
    hop([68.6, -83.4]),
  );
}

export default function (k) {
  k.part('p3', 'The wringer hall');
  // Two corners are cut out: part 2 has its hook and its scale down there, and the breathing room its walk in the north.
  k.pool({
    x: 35,
    z: -78.6,
    w: 62,
    d: 17.2,
    y: 39,
    deep: 4,
    over: 60,
    poly: [
      [4, -87.2],
      [66, -87.2],
      [66, -70],
      [28.6, -70],
      [28.6, -79.2],
      [4, -79.2],
    ],
  });
  k.deck([0, Y, -83.5], 14, 10, { depth: 8 });
  firstBelt(k);
  logPile(k);
  const { g1, g2 } = upperBelt(k);
  wayDown(k);
  wayBack(k);
  hiddenShelf(k);
  perch(k);
  const { press, foe } = pressRoom(k);
  const { r1, r2, e } = wetBelt(k);
  // Spared, the saw of the calm island works here: his blades are two little Ferris wheels now.
  k.add(helper(k, 'saw2', [-3.9, Y, -86.6], { body: 'saw', yaw: 0.25 }));
  dials(k);
  secrets(k);
  k.L.wring = { press, foe };
  theWay(k, { r1, r2, e, g1, g2 });
}
