// The first round up the tank: jets out of the wall, the cork that dances, the diver behind his hatch, and the sponge that lifts him.

import { R, X, Z, at, rad, step, xz } from './places.js';

const { sin, cos, PI, min, max, hypot, abs, atan2 } = Math;

const BEAT = 3.4;

// The diver. He bobs on the slime inside, always beside our hero. From the cork at its highest one jumps BACK, up to a small ledge with a hatch: both hands on it, and out he comes in a gush.
const DIVER = -2;

const HATCH = 75.9;

// Is that jet surely shut now and for the next step?
export function quiet(L, off) {
  const t = (L.time + off) % BEAT;
  return t > 3.1 || t < 0.75;
}

// How the tank can get on his nerves: nozzles in the wall. Plain: 1.1 s quiet, 0.8 s of warning, 1.2 s of slime.
// `swing`: never stops, sweeps to and fro. `into` a sponge: harmless, it drinks all of it.
function jet(k, deg, y, off, o = {}) {
  const { L } = k;
  const [x, z] = xz(deg, R);
  const a = rad(deg);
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
      const half = L.flags.guzzler;
      const h = L.s.hero;
      const was = this.on;
      let t = (L.time + off) % BEAT;
      let dead = L.flags.drained;
      this.weak = !!half && !this.into;
      if (this.swing) {
        this.turn = this.swing * sin((L.time * 2 * PI) / 4.8 + off);
        t = 2;
      } else if (this.into) {
        t = (L.time + off) % 5.2;
        if (this.into.w > 0.97 && !was) dead = true;
      } else dead ||= half && (L.time + off) % (2 * BEAT) > BEAT;
      this.warn = !dead && t > 1.1 && t < 1.9 ? (t - 1.1) / 0.8 : 0;
      this.on = !dead && t >= 1.9 && t < 3.3;
      if (this.on && !was) L.emit('hiss', { x, y: y + 0.9, z });
      if (!this.on) return;
      if (this.into) {
        this.into.soak(0.8 * dt);
        return;
      }
      const q = a + this.turn;
      const d = (h.x - x) * sin(q) + (h.z - z) * cos(q);
      const b = (h.x - x) * cos(q) - (h.z - z) * sin(q);
      if (d > -1 && d < (half ? 3 : 6) && abs(b) < 0.62 && h.y < y + 1.15 && h.y > y - 1.2)
        k.hurt({ x, z }, { push: this.swing ? 5 : 7 });
    },
    danger: (h) => !o.into && hypot(h.x - x, h.z - z) < 7 && abs(h.y - y) < 2,
  });
}

export function firstLedges(k) {
  step(k, 64, 63.4);
  k.trail(at(62, 12.4, 63.4), at(36, 12.4, 66), 4, 0.6);
  step(k, 34, 65);
  step(k, 5, 66.6, 5.8);
  jet(k, 5, 66.6, 0);
  k.gem(...at(14, 12.4, 66.6));
  k.gem(...at(-4, 12.4, 66.6));
}

// A cork that dances on a jet from below. It goes up, he goes up.
export function dancingCork(k) {
  const { L } = k;
  const [ox, oz] = xz(-26, 12.8);
  const dance = k.round([ox, 66.6, oz], 1.7, { skin: 'cork', move: true, depth: 0.8 });
  k.thing({
    view: 'spout',
    at: { x: ox, y: 62, z: oz },
    solid: dance,
    foot: 61.5,
    before(_, dt) {
      const was = dance.top;
      const t = L.time % 6.4;
      const u = t < 1.6 ? 0 : t < 3.2 ? k.ease((t - 1.6) / 1.6) : t < 4.8 ? 1 : 1 - k.ease((t - 4.8) / 1.6);
      const to = L.flags.drained ? 62.6 : 66.4 + 5.2 * u + 0.1 * sin(L.time * 9);
      dance.top += (to - was) * min(1, dt * 12);
      k.moved(dance, ox, was, oz, dt);
    },
  });
  k.trail(at(-26, 12.8, 68), at(-26, 12.8, 72.6), 4);
  return dance;
}

// The diver. He bobs on the slime inside, always beside our hero. From the cork at its highest one jumps BACK, up to a small ledge with a hatch: both hands on it, and out he comes in a gush.
export function diversHatch(k) {
  const { L } = k;
  const nook = step(k, DIVER, 74.7, 3.6);
  const diver = k.friend('diver', at(DIVER, 8.7, 63), { yaw: rad(DIVER) });
  const [hx, , hz] = at(DIVER, 10.3, 0);
  diver.jar = true;
  k.trail(at(DIVER - 9, 12.4, 75.6), at(DIVER, 12.4, 74.7), 2);
  const hatch = k.knob(hx, HATCH, hz, {
    view: 'diverhatch',
    yaw: rad(DIVER),
    always: true,
    friend: diver,
    open: 0,
    t: -1,
    pull(p) {
      hatch.pulled = p;
    },
    pulled: 0,
    bell: { x: hx, y: 63, z: hz, a: rad(60) },
    done() {
      hatch.t = 0;
      hatch.pulled = 0;
      hatch.hold.off = true;
      L.tank.shock = 0.6;
      L.emit('hatch', { x: hx, y: HATCH, z: hz, id: 'diver' });
      L.emit('gurgle', { x: hx, y: HATCH, z: hz, n: 2 });
    },
    tick(_, dt) {
      const h = L.s.hero;
      const b = this.bell;
      const near = h.floor === nook;
      if (this.t < 0) {
        this.hold.off = !near || h.y < 74;
        const to =
          near || L.flags.drained
            ? rad(DIVER)
            : hypot(h.x - X, h.z - Z) < 32 && h.y > 60
              ? atan2(h.x - X, h.z - Z) - 0.13
              : b.a;
        const d = atan2(sin(to - b.a), cos(to - b.a));
        b.a += max(-0.75 * dt, min(0.75 * dt, d));
        this.open += ((h.state === 'tug' ? this.pulled : 0) * 0.4 - this.open) * min(1, dt * 8);
        const y = max(L.flags.drained ? HATCH - 0.5 : 0, L.tank.y + 0.3);
        b.x = X + 8.75 * sin(b.a);
        b.z = Z + 8.75 * cos(b.a);
        b.y = y + 0.07 * sin(L.time * 1.9);
        Object.assign(diver, { x: b.x, y: b.y - 0.62, z: b.z, yaw: b.a });
        return;
      }
      this.t += dt;
      this.open += (1 - this.open) * min(1, dt * 9);
      const u = min(1, this.t / 0.75);
      const [ex, , ez] = at(DIVER + 5, 12.7, 0);
      const r = 1 - u;
      Object.assign(diver, {
        x: hx * r + ex * u,
        y: HATCH - 0.7 + (74.7 - HATCH + 0.7) * u + 1.7 * 4 * u * r * 0.7,
        z: hz * r + ez * u,
      });
      if (u === 1 && !diver.free) {
        diver.jar = false;
        L.free(diver);
      }
    },
  });
}

// One jet that sweeps to and fro: over it. The next one is stupid enough to fill a sponge, and the sponge carries him up.
export function spongeTower(k) {
  step(k, -54, 71.4, 6.8);
  jet(k, -55, 71.4, 0, { swing: 0.6 });
  step(k, -82, 72.6, 5.4);
  const tower = k.sponge(at(-88, 12.5, 72.6), [1.35], { dry: 0.8, full: 3.7, spring: 1.6, leak: 0.36 });
  tower.lift = true;
  jet(k, -88, 72.4, 1.4, { into: tower, long: 0.24 });
  k.trail(at(-88, 12.4, 74.4), at(-88, 12.4, 77.6), 3);
  step(k, -108, 77.4, 5.2);
  return tower;
}

export function toTheCable(k) {
  k.hook(...at(-136, 13.8, 83));
  k.trail(at(-122, 13.8, 79.6), at(-150, 13.8, 79.6), 4, -0.5);
  step(k, -166, 78.2, 6.4);
  k.check('The cable', at(-160, 12.4, 78.2), k.N, 3);
  for (const [d, r, y] of [
    [-164, 12.4, 78.2],
    [-167, 12.6, 79],
    [-169.5, 12.9, 79.9],
  ])
    k.gem(...at(d, r, y)); // up to where the cable starts
}
