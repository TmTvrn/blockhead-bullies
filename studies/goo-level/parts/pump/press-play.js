// The acid press with three little workers behind its glass. When it is off, its acid runs away and they hop out one after the other.
import { ROOM as R } from './places.js';

const { sin, min, max } = Math;
const Y = R.y;

// Where the i-th little worker lands.
const landing = (i) => [89 + i * 3, Y, -149.6 + (i % 2)];

export function acidPress(k, boss, acid) {
  const { L } = k;
  const press = k.thing({
    view: 'press',
    at: { x: 92, y: Y + 2, z: -158.5 },
    boss,
    open: 0,
    push: 0,
    crew: [],
    tick(_, dt) {
      this.open += ((L.flags.press === 'off' ? 1 : 0) - this.open) * min(1, dt * 2);
      this.push = L.flags.press === 'off' ? max(0, this.push - dt) : 0.5 + 0.5 * sin(L.time * 1.7);
    },
  });
  k.thing({
    view: 'spray',
    at: boss,
    boss,
    range: 45,
    danger: (h) => !boss.beaten && h.x > R.x0 + 3 && h.z < -138 && h.x < R.x1 && h.y < Y + 4 && h.y > Y - 1,
  });
  // The little ones in the press. `jar` keeps them from being picked up through the glass.
  for (let i = 0; i < 3; i++) {
    const f = k.friend(`worker${i + 1}`, [90.6 + i * 1.4, Y + 2.2, -158.0], { yaw: 0 });
    f.jar = true;
    f.captive = true;
    press.crew.push(f);
  }
  k.on('press', () => {
    acid.to(47.2, 5);
    press.crew.forEach((f, i) =>
      L.later(1.8 + i * 0.6, () => {
        const [tx, ty, tz] = landing(i);
        f.hop = { x: f.x, y: f.y, z: f.z, tx, ty, tz, t: 0 };
      }),
    );
    L.emit('workers', { x: 92, y: Y + 1, z: -156, n: 3 });
  });
  // Kept as done: no show, the acid is gone and whoever had not hopped out yet is out.
  k.on('loaded', () => {
    if (L.flags.press !== 'off') return;
    acid.to(47.2, 0.01);
    for (const l of boss.locks) l.open = l.done = true;
    press.open = 1;
    press.crew.forEach((f, i) => {
      if (f.free) return;
      [f.x, f.y, f.z] = landing(i);
      f.captive = f.jar = false;
      L.free(f);
    });
  });
  k.thing({
    at: { x: 92, z: -150 },
    tick(_, dt) {
      for (const f of press.crew) if (f.hop && f.hop.t < 1) hop(L, f, dt);
    },
  });
}

function hop(L, f, dt) {
  const o = f.hop;
  o.t = min(1, o.t + dt / 0.8);
  f.x = o.x + (o.tx - o.x) * o.t;
  f.z = o.z + (o.tz - o.z) * o.t;
  f.y = o.y + (o.ty - o.y) * o.t + 6 * o.t * (1 - o.t);
  if (o.t >= 1) {
    f.captive = f.jar = false;
    L.free(f);
  }
}
