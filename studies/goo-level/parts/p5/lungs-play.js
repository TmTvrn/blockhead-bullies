// The two lungs: slime that rises and falls, the throats that make them breathe, and the sigh.

import { X, Z, rad } from './places.js';

const { sin, cos, PI, min, max, hypot } = Math;

const R = 21.6;

// The outline of one lung: half a circle, straight along the dam.
export function halfRound(from, to, x) {
  const p = [];
  for (let i = 0; i <= 24; i++) {
    const a = rad(from + ((to - from) * i) / 24);
    const q = R * sin(a);
    p.push([X + (x > 0 ? max(-2.4, q) : min(-3.6, q)), Z + R * cos(a)]);
  }
  return p;
}

export function lung(k, p, o) {
  const { L } = k;
  const plain = p.tick;
  p.wave = { low: o.low, high: o.high };
  p.high = o.high;
  p.y = p.y0 = p.rest = o.low;
  p.phase = 'low';
  let t = 0;
  let from = o.low;
  let to = o.low;
  let time = 1;
  let wind = 0;
  const go = (phase, y, sec) => {
    p.phase = phase;
    from = p.y;
    to = y;
    time = sec;
    t = 0;
    L.emit('tide', { x: p.x, y: p.y, z: p.z, phase, pool: p.id });
  };
  const say = (up) => {
    L.breath.up = up;
    L.emit('breath', { x: p.x, y: p.y, z: p.z, up });
  };
  p.in = () => {
    if (p.phase === 'rise' && to === o.high) return;
    if (p.phase === 'high') {
      t = 0;
      return;
    }
    wind = 0.6;
    say(true);
  };
  p.settle = (y) => {
    p.rest = y;
    if (p.phase === 'low') go('rise', y, o.half);
  };
  p.tick = function (L_, dt) {
    if (p.go) {
      plain.call(p, L_, dt);
      L.breath.p = 0;
      return;
    }
    const was = p.y;
    t += dt;
    if (wind > 0 && (wind -= dt) <= 0) go('rise', o.high, o.rise * (0.35 + (0.65 * (o.high - p.y)) / (o.high - o.low)));
    if (p.phase === 'rise' || p.phase === 'fall') {
      p.p = min(1, t / time);
      p.y = from + (to - from) * k.ease(p.p);
      if (t >= time) {
        if (to === o.high) go('high', to, o.stay);
        else {
          p.phase = 'low';
          p.p = 0;
        }
      }
    } else if (p.phase === 'high') {
      p.p = t / o.stay;
      if (t > o.stay - 1.5 && t - dt <= o.stay - 1.5) say(false);
      if (t >= o.stay) go('fall', p.rest, o.fall);
    }
    p.warn = wind > 0 ? 1 - wind / 0.6 : p.phase === 'high' ? max(0, 1 - (o.stay - t) / 1.5) : 0;
    p.vy = (p.y - was) / dt;
  };
  return p;
}

// The horn a sponge squirts into. soak() is what the squirt calls.
export function throat(k, x, y, z, pool, yaw) {
  return k.thing({
    view: 'throat',
    at: { x, y, z },
    yaw,
    pool,
    gulp: 9,
    range: 50,
    tick(_, dt) {
      this.gulp += dt;
    },
  });
}

export function mouth(k, t) {
  const { L } = k;
  return {
    ...t.at,
    soak(n) {
      if (n < 0.3 || L.flags.drained) return;
      t.gulp = 0;
      t.pool.in();
    },
  };
}

export function breathLamp(k, east, west) {
  const { L } = k;
  k.thing({
    view: 'breath',
    at: { x: X, y: 58, z: Z },
    east,
    west,
    range: 60,
    before() {
      L.breath.p = max(east.warn ?? 0, west.warn ?? 0);
    },
  });
}

// The first sponge and the horn it squirts into.
export function firstHorn(k, east) {
  const horn = throat(k, 61.2, 55.6, -132, east, 0.6);
  const B1 = k.sponge([64.2, 55, -128], [0.95], {
    kind: 'post',
    dry: 1,
    full: 2.2,
    w: 1,
    spring: 3.4,
    leak: -0.2,
    aim: mouth(k, horn),
  });
  k.decor('straw', [64.2, 55, -128], { yaw: PI });
  return { horn, B1 };
}

// All the air of the sinking lung comes out of the horn: whoever jumps over it then is held up among the beads.
export function sigh(k, horn, east) {
  const { L } = k;
  let was = 'low';
  let left = 0;
  let up = false;
  const [hx, hz] = [horn.at.x, horn.at.z];
  for (let i = 0; i < 6; i++) k.gem(hx + 0.9 * sin(i * 1.7), 58.6 + i * 1.05, hz + 0.9 * cos(i * 1.7));
  horn.sigh = 0;
  k.thing({
    at: { x: hx, y: 58, z: hz },
    range: 40,
    tick(_, dt) {
      const h = L.s.hero;
      if (east.phase === 'fall' && was !== 'fall' && !L.flags.drained) {
        left = 4;
        L.emit('hiss', { x: hx, y: 57, z: hz });
      }
      was = east.phase;
      left -= dt;
      horn.sigh = left > 0 ? min(1, left / 0.6, (4 - left) / 0.25) : 0;
      if (horn.sigh > 0 && h.state === 'air' && h.y > 54 && h.y < 67 && hypot(h.x - hx, h.z - hz) < 1.9) {
        h.vy += (min(9, (64.6 - h.y) * 2.4) - h.vy) * min(1, dt * 9) * horn.sigh;
        h.spent = false;
        if (!up && h.y > 60) {
          up = true;
          L.emit('secret', { id: 'the sigh', x: hx, y: 60, z: hz });
        }
      }
    },
  });
}
