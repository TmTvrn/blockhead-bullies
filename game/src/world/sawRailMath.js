// Pure kinematic rail offset shared by course simulation and saw-rail rendering.
import { clamp01, ease } from '../core/math.js';

const { min } = Math;

export const RAIL_RADIUS = 1.8;
export const RAIL_TRAVEL = 9;

// The simulation and the axle share this exact nine-metre run. Two short
// ramps keep the middle of the sweep at a predictable, constant speed.
export function railOffset(phase, p) {
  let u = 0;
  if (phase === 'strike') {
    const ramp = 0.12;
    const t = clamp01(p);
    const end = min(t, 1 - t);
    const d = (end < ramp ? (end * end) / (2 * ramp) : end - ramp / 2) / (1 - ramp);
    u = t < 0.5 ? d : 1 - d;
  } else if (phase === 'recover') {
    u = 1 - ease((p - 0.32) / 0.59);
  }
  return RAIL_TRAVEL * (u - 0.5);
}
