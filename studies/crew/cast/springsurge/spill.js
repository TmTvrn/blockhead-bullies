// The clamp has been knocked off in a fight: the spring runs out of him and stays a heap on the floor.
import { abs, cos, max, min, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { LONG } from './band.js';
import { OUT, SPEED } from './numbers.js';
import { cue } from './pose.js';
const { exp, hypot } = Math;

// s = seconds since then. What P says of the ribbon does not count any more.
const STEEL = ['twang', 'reach', 'knock1', 'knock2', 'slap', 'nose', 'toot1', 'toot2', 'toot3', 'sproing', 'gulp'];
export function spill({ G, P }, s) {
  const k = ease(s / 0.2),
    q = ease((s - 0.05) / 0.3),
    run = clamp01((s - 0.12) / 1.6);
  P.out = mix(P.out, mix(OUT, LONG, 0.25 * run + 0.75 * ease(run)), k);
  P.q = mix(P.q, 2.5, q);
  P.zf = mix(P.zf, 1.75, q);
  P.pile = ease(s / 0.36);
  P.fall = s;
  P.free = ease((s - 1.75) / 0.35);
  P.ring = 0.2 * sin((s - 2.3) * 8.5) * exp(-max(0, s - 2.3) * 1.1) * ease((s - 2.1) / 0.3) + 0.07 * G.wave.x;
  P.spin -= 4 * (1 - (1 - clamp01((s - 0.12) / 2.5)) ** 2);
  P.tight *= 1 - k;
  P.air = P.up = P.wa = P.ha = P.hold = P.raise = 0;
}

// Whatever he does without his spring: no steel in the slot, and a key that holds nothing and swings with him.
export function bare(him) {
  const { P } = him,
    { age } = him.spilled,
    k = ease(age / 0.3);
  spill(him, age);
  P.wind = mix(P.wind, 0.04 * sin(P.t * 2.6) + 0.5 * P.rz, k);
  P.shake *= 1 - 0.7 * k;
  P.sigh = max(P.sigh, span(age, 0.2, 1.5, 0.2));
  for (const n of STEEL) delete P.on[n];
  cue(P, 'flop', age > 1.95 && age < 2.3);
}
// The heap stays where it fell. If it lies in his way, his first step shoves it aside. `at` = where he stands now.
export function leave(him, at, dt) {
  const { me, placeWas, heap } = him;
  const a = me.root.rotation.y,
    dx = placeWas.x - at.x,
    dz = placeWas.z - at.z,
    [x, z, q] = heap,
    m = him.asked.move ?? 0;
  let X = x * cos(him.yawWas) + z * sin(him.yawWas),
    Z = z * cos(him.yawWas) - x * sin(him.yawWas);
  if (him.seen) {
    X += dx;
    Z += dz;
  }
  heap[0] = X * cos(a) - Z * sin(a);
  heap[1] = Z * cos(a) + X * sin(a);
  heap[2] = q + him.yawWas - a;
  if (him.asked.phase === 'act') return;
  if (hypot(dx, dz) < 1e-4) heap[1] -= SPEED * m * dt;
  if (m > 0.05) {
    const c = cos(heap[2]),
      s = sin(heap[2]);
    let near = 9;
    for (let d = 1.4; d < 7.2; d += 0.8) if (abs(heap[1] + d * c) < 3) near = min(near, abs(heap[0] + d * s));
    if (near < 3.2) heap[0] += min(3.2 - near, 13 * dt) * (heap[0] + 4 * s < 0 ? -1 : 1);
  }
}
