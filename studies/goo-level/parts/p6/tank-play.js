// The slime in the big tank: it rises while he climbs, and runs out when he has turned the great valve.

import { X, Z } from './places.js';

const { min, max, hypot, floor } = Math;

// It fills as he climbs, and it is always a little ahead of him.
export function filling(k) {
  const { L } = k;
  L.tank = { y: 59, shock: 0, out: 0 };
  k.thing({
    view: 'bigtank',
    at: { x: X, y: 64, z: Z },
    always: true,
    top: 62,
    step: 0,
    tick(_, dt) {
      const t = L.tank;
      const h = L.s.hero;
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
}

// All of it runs out: first the tank from outside, then the whole hall, in which every pool sinks and the way home comes up out of the slime.
export function runOut(k) {
  const { L } = k;
  L.drain = () => {
    if (L.flags.drained) return;
    L.flags.drained = true;
    L.flags.drainedAt = L.time;
    L.emit('drain', { x: X, y: 87, z: Z });
    for (const p of L.pools) L.later(0.8, () => p.to(p.y - 5, 4.4));
    // first the wheel from where the camera is anyway, then two real cuts: never through the lid
    const cam = L.camera;
    const e = cam.eye({});
    const still = L.calm;
    const zero = { eye: [e.x, e.y, e.z], at: [cam.x, cam.y, cam.z], time: 0.9 };
    const one = { eye: [27, 76, -98], at: [0, 76, Z], time: 2.2 };
    const two = { eye: [32, 96, -150], at: [3, 77, -114], time: 3.2 };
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
}
