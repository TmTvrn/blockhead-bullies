// The little one of Helps: it calls out of the well, hangs from the plunger and waves both arms, is set down, says thank you, and jumps in again.
import * as T from 'three';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap, tween } from '../../kit/fall.js';
import { blend } from '../../kit/little.js';
import { HANGS, LAND, SIZE, WELL } from './props.js';
import { HELPS, TOTAL } from './times.js';
const { PI, abs, exp, max, sin } = Math,
  { grip, heave, off, jump } = HELPS,
  IN = HELPS.in,
  AT_US = 0.4,
  M = new T.Matrix4();

const both = (out, fore = 0) => [out, fore, out, fore];
// Whole waves to a round, so that the loop closes.
const waves = (u, high = 2.5) => {
  const w = 0.35 * sin((u * PI * 40) / TOTAL.helps);
  return [high + w, 0.2, high - w, 0.2];
};

// In the well: help! And help again, only that nobody believes it any more.
const calls = (u) => ({
  x: WELL.x,
  z: WELL.z,
  y: WELL.bottom + 0.16 * abs(sin((u * PI * 14) / TOTAL.helps)),
  yaw: AT_US,
  arms: waves(u),
  mood: 'open',
  mouth: 0.9,
  look: [0, 0.6],
});
// The cup is on its head: it hangs from it and swings.
function hangs(P, u) {
  const out = tween(u, heave[0], heave[2] + 0.15),
    down = tween(u, off - 0.35, off - 0.1),
    a = 0.2 * sin((u - grip) * 6.2 - 0.9) * out * (1 - down) * P.calm,
    pull = 0.4 * P.sq,
    y = max(P.pz > WELL.z - 0.1 && P.px < WELL.x + 0.3 ? WELL.bottom : 0.02, P.py - HANGS - pull);
  return {
    // Turned about the cup, not about its soles.
    m: M.makeRotationZ(a).setPosition(P.px + HANGS * sin(a), y, P.pz),
    yaw: AT_US,
    arms: out < 0.1 ? both(0.5) : waves(u, 1.9),
    step: u * 2.6,
    amp: 0.14 * out * (1 - down),
    mood: out > 0.6 ? 'open' : 'wide',
    mouth: 1,
    sq: -0.1 * out * (1 - down),
  };
}
// On its feet: a hop for joy, a bow to him, and a look at the well.
function stands(u) {
  const s = u - off,
    joy = clamp01((s - 0.12) / 0.5),
    turned = tween(u, jump - 0.42, jump - 0.22),
    bend = tween(u, jump - 0.2, jump - 0.02);
  return {
    x: LAND.x,
    z: LAND.z,
    y: 0.5 * hop((joy * 2) % 1) * (joy < 1 ? 1 : 0),
    yaw: mix(AT_US, -PI / 2, turned),
    arms: both(joy < 1 ? 2.4 : mix(0.4, 0.9, bend), -0.9 * bend),
    mood: joy < 1 ? 'squeezed' : 'open',
    mouth: 1,
    look: [0, 0.3],
    sq: 0.14 * snap(s, 0.06, 0.6) * exp(-s * 6) + 0.24 * bend,
    rx: 0.12 * bend,
  };
}
// Head over heels through the air. The turn goes about its middle.
function flies(k) {
  const y = mix(0, WELL.bottom, k) + 2.2 * hop(k),
    a = 2 * PI * ease(k),
    H = 0.5 * SIZE;
  M.makeRotationZ(a).setPosition(
    mix(LAND.x, WELL.x, k) + H * sin(a),
    y + H * (1 - Math.cos(a)),
    mix(LAND.z, WELL.z, k),
  );
  return { m: M, yaw: AT_US * k - (PI / 2) * (1 - k), arms: both(2.6), mood: 'squeezed', mouth: 1 };
}

export function guest(P, u) {
  let p;
  if (u < grip) p = calls(u);
  else if (u < off) p = hangs(P, u);
  else if (u < jump) p = stands(u);
  else if (u < IN) p = flies((u - jump) / (IN - jump));
  else p = blend({ ...calls(u), sq: 0.25, mood: 'squeezed' }, { ...calls(u), sq: 0 }, tween(u, IN, IN + 0.3));
  return { ...p, size: SIZE };
}
