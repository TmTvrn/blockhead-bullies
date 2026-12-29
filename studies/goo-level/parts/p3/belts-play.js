// Belts, rollers and wringers as the game knows them, and the two heights of the hall.

import { UP } from './places.js';

const { abs, min, max } = Math;

// The breathing wringers, in seconds and metres.
export const CYCLE = 4.2;

const OPEN = 2.1;
const LIFT = 3; // it goes up so high that one sees him under it from the side, down to his boots

// A belt of sponge pads from x0 to x1 that runs at v. Its rollers press the pads (picture: things 'belt').
export function belt(k, x0, x1, y, z, v, w = 4, o = {}) {
  const s = k.solid('hidden', [(x0 + x1) / 2, y, z], k.rect(x1 - x0, w), 0.7, { vx: v, move: true, belt: true });
  return k.thing({
    view: 'belt',
    at: { x: (x0 + x1) / 2, y, z },
    solid: s,
    x0,
    x1,
    w,
    v,
    rollers: [],
    bumps: [],
    ...o,
  });
}

// The nip: only the side where the sponge goes in. Leaning on it for a moment is allowed, then he is spat out the way he came. `dir`: which way the sponge runs.
// soft: a roller in a coat of sponge, the first one: it only pushes him back, with a boing. turned: the sponge runs along z.
export function nip(k, t, dt, x, y, z, wide, dir) {
  const { L } = k;
  const hero = () => L.s.hero;
  const h = hero();
  const u = (t.turned ? z - h.z : x - h.x) * dir;
  const close = abs(t.turned ? h.x - x : h.z - z) < wide / 2 + 0.2 && h.y > y - 1 && h.y < y + 0.7;
  t.near = close && u > 0 && u < 4 ? 1 - u / 4 : 0;
  if (close && u > 0.05 && u < 1.12) {
    if ((t.lean += dt) > 0.13) {
      t.lean = 0;
      t.ouch = 0.5;
      if (t.soft) {
        L.bounce(0.9, 1.01);
        h.vx = -8 * dir;
        L.emit('boing', { x: h.x, y: y + 1, z: h.z, power: 0.5 });
      } else k.hurt(t.turned ? { x: h.x, z: z + 0.5 * dir } : { x: x + 0.5 * dir, z: h.z }, { push: 8 });
    }
  } else t.lean = 0;
  t.ouch = max(0, t.ouch - dt);
}

export function roller(k, b, x, o = {}) {
  const { L } = k;
  const hero = () => L.s.hero;
  const { y, z } = b.at;
  const dir = Math.sign(b.v);
  const wide = b.w + 0.7;
  const s = k.solid('hidden', [x, y + 1.45, z], k.rect(1.1, wide), 1.45, { vx: b.v, slick: true, role: 'roller' });
  b.rollers.push(x);
  return k.thing({
    view: 'wringer',
    at: { x, y, z },
    solid: s,
    wide,
    dir,
    speed: abs(b.v),
    lean: 0,
    near: 0,
    ouch: 0,
    squirt: 0,
    ...o,
    tick(_, dt) {
      nip(k, this, dt, x, y, z, wide, dir);
      if (this.squirt > 0) {
        this.squirt -= dt;
        const h = hero();
        if (abs(h.x - x) < 1.15 && abs(h.z - z) < wide / 2 && h.y < y + 3.4 && h.y > y - 0.5 && this.squirt < 0.55)
          k.hurt({ x: x + 0.6 * dir, z: h.z }, { push: 7 });
      }
    },
    danger: (h) => abs(h.x - x) < 4 && abs(h.z - z) < 4 && abs(h.y - y) < 3,
  });
}

// seconds; it closes in the last 0.3 of OPEN and warns 0.65 before
export function gate(k, b, x, late) {
  const { L } = k;
  const hero = () => L.s.hero;
  const drum = k.solid('hidden', [x, UP + 1.45, -72.4], k.rect(1.1, 4.7), 1.45, {
    move: true,
    slick: true,
    role: 'roller',
  });
  const head = k.solid('hidden', [x, UP + 7.6, -72.4], k.rect(1.7, 5.4), 5.4, { slick: true, move: true }); // what the drum hangs in: comes down with it, nobody flies between
  b.rollers.push(x);
  return k.thing({
    view: 'gatewringer',
    at: { x, y: UP, z: -72.4 },
    solid: drum,
    wide: 4.7,
    dir: -1,
    speed: 3,
    open: 0,
    warn: 0,
    lean: 0,
    near: 0,
    ouch: 0,
    time: () => (L.time + late) % CYCLE,
    before(_, dt) {
      const t = this.time();
      const was = drum.top;
      const shut = this.open;
      this.open = t < OPEN ? k.ease(min(1, t / 0.35)) * (1 - k.ease(max(0, min(1, (t - OPEN + 0.3) / 0.3)))) : 0;
      this.warn = t > OPEN - 0.95 && t < OPEN ? 1 : 0;
      drum.top = UP + 1.45 + LIFT * this.open;
      head.depth = 7.6 - 1.45 - LIFT * this.open - 0.3;
      k.moved(drum, drum.x, was, drum.z, dt);
      if (shut > 0.02 && this.open <= 0.02) L.emit('clamp', { x, y: UP, z: -72.4 });
      const h = hero();
      if (this.open < 0.2) nip(k, this, dt, x, UP, -72.4, 4.7, -1);
      else this.ouch = max(0, this.ouch - dt);
      if (
        t > OPEN - 0.3 &&
        this.open < 0.5 &&
        this.open > 0 &&
        abs(h.x - x) < 0.95 &&
        abs(h.z + 72.4) < 2.6 &&
        h.y > UP - 0.5 &&
        h.y < UP + 1.5
      ) {
        this.ouch = 0.5;
        k.hurt({ x: x + (h.x > x ? -0.5 : 0.5), z: h.z }, { push: 8 });
      }
    },
    danger: (h) => abs(h.x - x) < 3 && abs(h.y - UP) < 3,
  });
}
