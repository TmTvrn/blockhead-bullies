// The chute itself: ramps that run under him, a rim on both sides, and a railing round the lid that leaves one way down.
import { ALL, PATH, RUNS, WIDE, clamp, heightAt, pathAt, rampsOf } from './path.js';

const { sin, cos, PI, hypot, abs, floor } = Math;

export function layRamps(k) {
  return RUNS.flatMap((r, n) =>
    Array.from({ length: rampsOf(r) }, (_, i) => [ramp(k, r, n, i), ...rims(k, r, n, i)]).flat(),
  );
}

export function openChute(k, solids, props) {
  const { L } = k;
  L.chute = {
    runs: RUNS,
    props,
    wide: WIDE,
    line: Array.from({ length: floor(ALL / 2) }, (_, i) => {
      const p = pathAt(i * 2);
      return [p.x, heightAt(i * 2), p.z];
    }),
    s: 0,
    on: false,
    wait: 2.7,
    spin: 0,
  };
  railing(k);
  // It comes soon after the slime has begun to go.
  k.on('drain', () =>
    L.later(L.chute.wait, () => {
      for (const p of solids) p.on = true;
      L.flags.chute = true;
      L.emit('chute', { x: PATH[0][0], y: PATH[0][2], z: PATH[0][1] });
    }),
  );
}

// From where to where the i-th ramp of a piece goes.
function rampEnds(r, i) {
  const count = rampsOf(r);
  const step = (r.to - r.from) / count;
  const s0 = r.from + i * step;
  const s1 = s0 + step;
  return { s0, s1, ya: pathAt(s0).y + r.lift(s0), yb: pathAt(s1).y + r.lift(s1), isLast: i === count - 1 };
}

// The steeper, the faster.
function ramp(k, r, n, i) {
  const { s0, s1, ya, yb, isLast } = rampEnds(r, i);
  const a = pathAt(s0);
  const b = pathAt(s1);
  const l = hypot(b.x - a.x, b.z - a.z);
  const dx = (b.x - a.x) / l;
  const dz = (b.z - a.z) / l;
  const slope = (yb - ya) / l;
  const before = i ? 0.3 : 0;
  const after = isLast ? 0 : 0.6;
  const v = clamp(9.8 + 26 * -slope, 9.4, 16);
  return k.ramp(
    [a.x - dx * before, ya - slope * before, a.z - dz * before],
    [b.x + dx * after, yb + slope * after, b.z + dz * after],
    WIDE,
    { skin: 'chute', on: false, move: true, vx: dx * v, vz: dz * v, s: s0, dx, dz, v, run: n },
  );
}

// Higher where he gets on: there he comes running.
function rims(k, r, n, i) {
  const { s0, s1, ya, yb } = rampEnds(r, i);
  return [-1, 1].map((side) => {
    const more = s0 < 14 ? 2.4 : 0;
    const a = pathAt(s0, side * (WIDE / 2 + 0.2));
    const b = pathAt(s1, side * (WIDE / 2 + 0.2));
    if (!s0 && side < 0) {
      a.x -= a.dx * 1.6;
      a.z -= a.dz * 1.6;
    }
    return k.ramp([a.x, ya + 4.4 + more, a.z], [b.x, yb + 4.4 + more, b.z], 0.5, {
      skin: 'hidden',
      on: false,
      slick: true,
      depth: (r.upper || n === 2 ? 4.6 : 5) + more,
    });
  });
}

// As soon as the valve is off a railing comes up round the lid: there is one way down now, and nobody falls into the crack beside it.
function railing(k) {
  const { L } = k;
  const rail = (L.chute.rail = []);
  const bars = [];
  for (let i = 0; i < 40; i++) {
    const a = ((i + 0.5) / 40) * 2 * PI;
    const x = 10.35 * sin(a);
    const z = -130 + 10.35 * cos(a);
    const open = isWayDown(x, z);
    rail.push({ a, open });
    bars.push(k.solid('hidden', [x, 92.5, z], k.turned(k.rect(1.75, 0.5), a), 6, { on: false, slick: true, open }));
  }
  k.on('drain', () => {
    for (const s of bars) s.on = true;
  });
  k.on('chute', () => {
    for (const s of bars) if (s.open) s.on = false;
  });
}

function isWayDown(x, z) {
  for (let s = 0; s < 10; s++) {
    const p = pathAt(s);
    const dx = x - p.x;
    const dz = z - p.z;
    const on = dx * p.dx + dz * p.dz;
    if (on > -0.4 && on < 1.2 && abs(dx * p.dz - dz * p.dx) < 2.4) return true;
  }
  return false;
}
