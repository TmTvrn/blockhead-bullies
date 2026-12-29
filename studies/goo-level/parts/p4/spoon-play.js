// The topper: the thrower's spare spoon. It needs somebody sitting in it, so it is the hero's turn once the thrower is beaten.

import { HI } from './places.js';

const { min, max, sqrt } = Math;

const GOAL = [65.2, HI, -126.4];

function fallen(v, d) {
  const t = max(0, (23 - v) / 39);
  const e = v * t + 19.5 * t * t;
  return d <= e ? (sqrt(v * v + 78 * max(0, d)) - v) / 39 : t + (d - e) / 23;
}

function timeLeft(vy, y) {
  return vy > 0 ? vy / 27 + fallen(0, y + (vy * vy) / 54 - HI) : fallen(-vy, y - HI);
}

// the topper: his spare spoon. It needs somebody sitting in it, so it is his turn now.
export function addSpoon(k, S) {
  const { L } = k;
  const hero = () => L.s.hero;
  const seat = k.round([77.4, HI + 0.34, -128.2], 1.15, { skin: 'hidden', move: true, depth: 0.3 });
  const cam = k.zone([0, -999, 0], -999, { look: k.N + 0.5, pitch: 0.5, dist: 17 });
  const spoon = k.thing({
    view: 'spoon',
    at: { x: seat.x, y: HI, z: seat.z },
    seat,
    to: GOAL,
    live: false,
    load: 0,
    shot: 9,
    fly: false,
    tick(_, dt) {
      const h = hero();
      const on = h.floor === seat && h.state === 'ground';
      const was = seat.top;
      this.shot += dt;
      if (S.over && !this.live) {
        this.live = true;
        L.later(2.2, () => L.emit('lock', { x: seat.x, y: HI + 1, z: seat.z }));
      }
      const go = this.live && !L.flags.drained;
      this.load = max(0, min(1, this.load + (go && on ? dt / 0.62 : -dt * 3)));
      if (go && on && this.load < 0.1 && was > HI + 0.33) L.emit('creak', { x: seat.x, y: HI, z: seat.z });
      seat.top = HI + 0.34 - 0.2 * k.ease(this.load);
      k.moved(seat, seat.x, was, seat.z, dt);
      if (this.load >= 1 && on) {
        this.load = 0;
        this.shot = 0;
        this.fly = true;
        L.bounce(13, 2);
        L.emit('sling', { x: seat.x, y: HI + 1, z: seat.z });
        L.emit('whee', { x: h.x, y: h.y, z: h.z });
      }
      cam.r = this.fly ? 99 : -999;
      if (!this.fly) return;
      if (h.state !== 'air') {
        this.fly = false;
        if (h.state === 'ground') {
          h.vx *= 0.2;
          h.vz *= 0.2;
        }
        cam.r = -999;
        return;
      }
      const t = max(0.06, timeLeft(h.vy, h.y));
      h.vx = (GOAL[0] - h.x) / t;
      h.vz = (GOAL[2] - h.z) / t;
      cam.x = h.x;
      cam.y = h.y;
      cam.z = h.z;
    },
  });
  return { spoon, seat };
}

// Beads along the way he will fly.
export function arcOfBeads(k, seat) {
  let vy = sqrt(54 * 13);
  let y = HI + 0.3;
  let n = 1;
  const T = timeLeft(vy, y);
  for (let t = 0; t < T; t += 1 / 240) {
    y += vy / 240;
    vy = max(-23, vy - (vy > 0 ? 27 : 39) / 240);
    if (t > (n * T) / 12 && n < 12) {
      const u = t / T;
      k.gem(seat.x + (GOAL[0] - seat.x) * u, y, seat.z + (GOAL[2] - seat.z) * u);
      n++;
    }
  }
}
