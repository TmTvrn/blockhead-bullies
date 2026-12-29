// The bubble. Whoever has been up there and stands down here again: it comes to him, takes him in and puts him down where he was.
import { X, Z, at } from './places.js';

const { sin, cos, PI, min, max, hypot, abs, atan2 } = Math;

// Where it brings him, from the bottom up, and how near he must have stood to have been there.
const HOMES = [
  [at(-160, 12.4, 78.2), 5],
  [at(-300, 12.4, 81), 4.4],
  [at(-482, 12.4, 84.2), 3],
  [at(-116, 8.9, 87), 11],
];

export function liftBubble(k) {
  const { L } = k;
  const trip = { best: -1, wait: 0 };
  k.thing({
    view: 'liftbubble',
    at: { x: X, y: 70, z: Z },
    always: true,
    x: X,
    y: 0,
    z: Z,
    size: 0,
    inside: false,
    t: 0,
    from: [0, 0, 0],
    before(_, dt) {
      const h = L.s.hero;
      if (L.flags.drained) burst(this);
      else if (this.inside) carry(L, this, h, trip, dt);
      else if (isLost(h, trip, dt)) fetch(L, this, h, dt);
      else this.size = max(0, this.size - dt * 3);
    },
  });
  k.on('restart', () => {
    if (L.checks[L.check].part !== 'p6') trip.best = -1;
  });
}

function burst(bubble) {
  bubble.inside = false;
  bubble.size = 0;
}

// Up and round the tank, in an arc that stays clear of the ledges.
function carry(L, bubble, h, trip, dt) {
  const [to] = HOMES[trip.best];
  const from = bubble.from;
  const time = 1.1 + (to[1] - from[1]) / 16;
  bubble.t += dt;
  const u = min(1, bubble.t / time);
  const e = u * u * (3 - 2 * u);
  const a0 = atan2(from[0] - X, from[2] - Z);
  const a1 = atan2(to[0] - X, to[2] - Z);
  const turn = atan2(sin(a1 - a0), cos(a1 - a0));
  const r0 = hypot(from[0] - X, from[2] - Z);
  const r1 = hypot(to[0] - X, to[2] - Z);
  const a = a0 + turn * e;
  const r = r0 + (r1 - r0) * e + 6 * sin(PI * e) ** 0.8;
  if (h.state === 'dead' || h.state === 'fall') {
    burst(bubble);
    return;
  }
  Object.assign(h, {
    x: X + r * sin(a),
    z: Z + r * cos(a),
    y: from[1] + (to[1] + 0.9 - from[1]) * e,
    vx: 0,
    vz: 0,
    vy: 0,
    inv: 0.6,
  });
  bubble.x = h.x;
  bubble.y = h.y + 0.75;
  bubble.z = h.z;
  if (u >= 1) {
    burst(bubble);
    trip.wait = 0;
    L.emit('pop', { x: h.x, y: h.y + 0.8, z: h.z });
  }
}

// Has he stood at one of those places, and is he far below it now, for a moment already?
function isLost(h, trip, dt) {
  if (h.state === 'ground')
    HOMES.forEach(([q, r], i) => {
      if (i > trip.best && hypot(h.x - q[0], h.z - q[2]) < r && abs(h.y - q[1]) < 0.6) trip.best = i;
    });
  const low =
    trip.best >= 0 &&
    h.y < HOMES[trip.best][0][1] - 5 &&
    h.y > 61 &&
    hypot(h.x - X, h.z - Z) < 19 &&
    h.state !== 'fall' &&
    h.state !== 'dead';
  trip.wait = low ? trip.wait + dt : 0;
  return low && trip.wait >= 0.35;
}

function fetch(L, bubble, h, dt) {
  if (bubble.size <= 0) {
    const a = atan2(h.x - X, h.z - Z);
    bubble.x = X + 18 * sin(a);
    bubble.y = h.y - 1;
    bubble.z = Z + 18 * cos(a);
    L.emit('blub', { x: bubble.x, y: bubble.y, z: bubble.z });
  }
  bubble.size = min(1, bubble.size + dt * 3);
  h.inv = max(h.inv, 0.2);
  const dx = h.x - bubble.x;
  const dy = h.y + 0.75 - bubble.y;
  const dz = h.z - bubble.z;
  const l = hypot(dx, dy, dz);
  if (l < 0.7 && bubble.size > 0.9 && (h.state === 'ground' || h.state === 'air')) {
    bubble.inside = true;
    bubble.t = 0;
    bubble.from = [h.x, h.y, h.z];
    if (h.state === 'ground') L.bounce(0.3, 0.5);
    return;
  }
  const v = min(l, 6.5 * dt) / l;
  bubble.x += dx * v;
  bubble.y += dy * v;
  bubble.z += dz * v;
}
