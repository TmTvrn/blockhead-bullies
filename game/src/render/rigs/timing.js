// The beats a rig and its bully agree on. `p` runs 0..1 through each phase.
import { ease } from '../../core/math.js';

const { min, sin, cos } = Math;

export { KO } from '../../core/math.js';

// The Bruiser's two arms.
export const JAB = { start: 0.16, end: 0.48 };
export const HOOK = { reach: 1.07, r: 1.98, start: 0.25, end: 0.74 };

// Four stamps, then four rockets.
export const PARADE = { wind: 1.48, stamps: [0.08, 0.28, 0.48, 0.68], duration: 1.72, interval: 0.27 };

// Local knuckle positions. The jab snaps onto the centre line by its first
// live frame. The right arm winds in from a wider radius, then sweeps.
export function punchPath(out, jab, p) {
  if (jab) {
    const t = ease(p / JAB.start);
    return out.set(-1.72 * (1 - t), 2.76 - 0.99 * t, -0.58 + 2.71 * t);
  }
  const t = ease(p / HOOK.start);
  const angle = 2.5 - 3.7 * min(1, p / HOOK.end);
  const radius = HOOK.r - 0.51 + 1.83 * (1 - t);
  return out.set(radius * sin(angle), 2.07 - 0.52 * t, HOOK.reach + radius * cos(angle));
}

// Release most of the quarter turn on the first few live frames.
export const uncoil = (p) => 0.68 * ease(p / 0.043) + 0.32 * ease(p / 0.18);

