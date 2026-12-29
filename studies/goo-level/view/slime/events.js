// What the slime does when something happens in the level.
import { floorAt } from '../../../../game/src/game/course/solids.js';
import { TAU } from './goo.js';

const { sin, cos, abs, ceil } = Math;

export function makeEvents(ctx, { now, pools, drops, squirt }) {
  const { L } = ctx,
    { rnd, spray, splash } = drops,
    { ripple } = pools,
    under = {},
    wet = { t: 9, next: 0 }, // the hero after a fall. t: seconds since he came back, below 0 while he is gone
    burp = { x: 0, y: 0, z: 0, at: -1 }; // the bubble that comes up after him

  // Out of the sponge to where the slime goes: one thick jet and a thin one beside it.
  function toATarget({ from: f, to, n, time }, r, wide) {
    squirt(f, to, time, r, 0.16 + 0.2 * n);
    squirt(
      { x: f.x + 0.2, y: f.y - 0.1, z: f.z + 0.2 },
      { x: to.x + 0.35, y: to.y, z: to.z - 0.3 },
      time * 1.06,
      r * 0.4,
      0.14,
    );
    spray(f.x, f.y, f.z, ceil(10 * n), { up: 3.4, out: 3.4, size: 0.075, r: wide * 0.9 });
  }
  // Three jets, away from the fist.
  function allRound({ from: f, n, yaw = 0 }, r, wide) {
    for (let i = -1; i <= 1; i++) {
      const a = yaw + i * 0.42,
        far = wide + 2.6 - abs(i) * 0.7,
        x = f.x + sin(a) * far,
        z = f.z + cos(a) * far,
        floor = floorAt(L.solids, x, z, f.y + 0.4, 0, 0.3, under) ?? L.poolAt(x, f.y, z);
      squirt(
        { x: f.x + sin(a) * wide * 0.8, y: f.y, z: f.z + cos(a) * wide * 0.8 },
        { x, y: floor ? floor.y : f.y - 3, z },
        0.36,
        r * (i ? 0.45 : 0.75),
        0.2,
      );
    }
    const dir = [sin(yaw), cos(yaw)];
    spray(f.x, f.y, f.z, ceil(16 * n), { up: 3.8, out: 3.2, size: 0.08, r: wide * 0.9, dir, push: 1.8 });
  }

  ctx.on('plop', (e) => splash(e.x, e.y, e.z, e.power ?? 1.25, { r: e.r ?? 0.9 }));
  ctx.on('splash', (e) => splash(e.x, e.y, e.z, e.power ?? 1));
  // He is gone: a hole, a high crown, then after a moment one fat bubble comes up.
  ctx.on('fall', (e) => {
    const o = pools.at(e.x, e.y + 0.4, e.z);
    if (!o) return;
    splash(e.x, o.p.y, e.z, 1.9, { r: 0.55, n: 22 });
    Object.assign(burp, { x: e.x, y: o.p.y, z: e.z, at: now.value + 0.42 });
    wet.t = -1;
  });
  ctx.on('respawn', () => {
    if (wet.t < 0) wet.t = 0;
  });
  ctx.on('squirt', (e) => (e.to ? toATarget : allRound)(e, 0.12 + 0.16 * e.n, e.sponge?.r ?? 1));
  ctx.on('squish', (e) => {
    const s = e.sponge;
    if (s?.kind !== 'float') return;
    ripple(s.x, s.z, 0.5 + 0.5 * e.power, s.pool?.y ?? null);
    spray(e.x, s.pool ? s.pool.y + 0.1 : e.y, e.z, 5, { up: 2.4, out: 1.6, size: 0.05, r: s.r });
  });
  ctx.on('glug', (e) => {
    const s = e.sponge,
      o = { up: 1.6 + e.w * 1.4, out: 0.5, size: 0.05, r: 0.05, marks: false };
    ripple(e.x, e.z, 0.35 + 0.3 * e.w, e.pool?.y ?? null);
    for (let i = 0; i < 3; i++) {
      const a = rnd() * TAU,
        far = s.r + 0.1;
      spray(s.x + sin(a) * far, (e.pool?.y ?? s.y) + 0.05, s.z + cos(a) * far, 2, o);
    }
  });

  return {
    tick(dt, t) {
      if (burp.at > 0 && t > burp.at) {
        burp.at = -1;
        ripple(burp.x, burp.z, 1.1, burp.y);
        spray(burp.x, burp.y + 0.1, burp.z, 7, { up: 5.5, out: 0.6, size: 0.11 });
      }
      // Back on dry ground he still drips for a while.
      if (wet.t < 0 || wet.t >= 1.6) return;
      wet.t += dt;
      if ((wet.next -= dt) >= 0) return;
      wet.next = 0.07 + wet.t * 0.1;
      const h = L.s.hero;
      spray(h.x, h.y + 0.5 + 0.7 * rnd(), h.z, 1, { up: 0.6, out: 0.7, size: 0.075, r: 0.28 });
    },
  };
}
