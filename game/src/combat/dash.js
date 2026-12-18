// Dash travel, independent of aim, shot recovery and shield animation.
// Integrate the speed ramps analytically so straight taps and held dashes
// land on the same tile. Jump clearance and catch timing stay independent.
import { clampSym, ease, wrapAngle } from '../core/math.js';

export const GLIDE = 4.2;
export const RUN = 7.6;

const { sin, cos, abs, min, max, PI } = Math;
const BEND = PI * 4 / 9;
const LIFT = 0.29;
const BRAKE = 0.47;

function rampArea(t, length) {
  if (t >= length) return t - length * 0.5;
  if (t <= 0) return 0;
  const u = t / length;
  return length * u * u * u * (1 - u * 0.5);
}

function distance(u, start) {
  const { initial, peak, duration } = start;
  return duration * (initial * u + (peak - initial) * rampArea(u, LIFT) - peak * rampArea(u - BRAKE, 1 - BRAKE));
}

// Take a little speed out of the middle and give it back at toe-off.
// This displacement is zero at either end. Its final derivative is 1.
function stride(u) {
  const t = max(0, (u - 0.38) / 0.62);
  return 0.62 * t * t * t * (t - 1) * (4 - 3 * t);
}

export function launch(h, time, duration, level, strideIn = 0) {
  // Running into a dash carries some of the previous stride through takeoff.
  const initial = 15.6 + 6.1 * strideIn * max(0, cos(h.dashYaw - h.moveYaw));
  const peak = (GLIDE / duration - initial * LIFT / 2) * 2 / (1 + BRAKE - LIFT);
  h.launch = {
    x: h.x,
    z: h.z,
    time,
    duration,
    prism: h.glide,
    yaw: h.dashYaw,
    initial,
    peak,
    trail: [{ x: h.x, y: h.y + level, z: h.z, yaw: h.dashYaw }],
    braking: 0,
  };
}

export function glideStep(h, elapsed, dt, v, angle) {
  const a = h.launch;
  const t = a.duration;
  const u = elapsed / t;
  const end = min(1, (elapsed + dt) / t);
  const turn = wrapAngle(angle - a.yaw);
  const reverse = v && abs(turn) >= PI * 0.75;
  if (v && !reverse && u >= 0.05) {
    // A gentle initial bank avoids a corner in the trail. A firm push
    // across the stick can carry nearly a quarter turn before touchdown.
    const rate = 13.2 * min(1, u / 0.21) * min(1, v * 2);
    h.dashYaw += clampSym(a.yaw + clampSym(turn, BEND) - h.dashYaw, rate * dt);
  }
  // As thrust dies away, blend the remaining heading into the next
  // stride. Keep the ribbon on the same tangent as the actual travel.
  const toRun = ease((end - 0.73) / 0.27);
  const yaw = h.dashYaw + (v && !reverse ? wrapAngle(angle - h.dashYaw) * toRun : 0);
  const braking = reverse ? 1 : 1 - v;
  a.braking += clampSym(braking - a.braking, dt * 23);
  const travel = distance(end, a) - distance(u, a);
  // A deliberate reversal trades the last fraction of range for immediate
  // control. Releasing the stick instead coasts to zero on the original line.
  const easeBack = rampArea(end - 0.64, 0.36) - rampArea(u - 0.64, 0.36);
  const carry = RUN * t * (reverse ? easeBack : stride(end) - stride(u)) * v;
  const carryYaw = reverse ? angle : yaw;
  h.x += sin(yaw) * travel + sin(carryYaw) * carry;
  h.z += cos(yaw) * travel + cos(carryYaw) * carry;
  h.moveYaw = yaw;
  return end >= 1 - 1e-9;
}

export function recordTravel(h, level) {
  h.launch.trail.push({ x: h.x, y: h.y + level, z: h.z, yaw: h.moveYaw });
}
