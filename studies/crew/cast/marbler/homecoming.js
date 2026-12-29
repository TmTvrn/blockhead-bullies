// How the herd comes home: he turns the screw backwards, and they roll into the tube one after the other.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { a1, a2, head, inTube, onBody, slot, way } from './balls.js';
import { goldUp, herd } from './herd.js';
import { BALL, PITCH, RB, S0, TOP } from './model.js';
import { DIM, INTO, SLOT, SPLAY, TAU } from './numbers.js';
import { BONK, CALL, CATCH, PUT, ROLL, TOTAL } from './times.js';
const { PI, max, min, sin } = Math;

const SPIN = 2.0, // so long he turns
  IN = (TOP + 0.3 - S0) / PITCH;
/** So many turns. */
export const R4 = 4;
const HOMECOMING = SLOT.map(([k, s]) => k + INTO + R4 + (s * SPLAY) / TAU - IN);
/** The turns he has done, and when ball r is in. */
export const revs = (u) => R4 * clamp01((u - CALL) / SPIN) ** 1.15;
export const when = (r) => CALL + SPIN * (HOMECOMING[r] / R4) ** (1 / 1.15);
// Ball r of the herd: it runs away, he calls it back into the tube, and in the end it goes round again (g: how far that has come).
export function comesHome(him, u, g, r, o) {
  const { P } = him,
    { t } = P;
  if (u > PUT) {
    way(him, mix(SLOT[r][0] + INTO, r + 1 - 0.7, g), o, SLOT[r][1] * SPLAY * (1 - g));
    const still = SLOT[r][0] === 3 ? 1 - ease((u - PUT) / 0.3) : 0;
    return still > 0 ? o.lerp(slot(him, r, a1), still) : o;
  }
  const at = when(r),
    c = SLOT[r][0] + INTO + R4 - revs(u);
  if (u >= at)
    return inTube(
      him,
      min(TOP + 0.3, S0 + PITCH * (c + (SLOT[r][1] * SPLAY) / TAU) + 0.32 * P.jump * (0.6 + 0.4 * sin(r * 2.1))),
      SLOT[r][1] * SPLAY + P.rattle * 0.3 * sin(t * 47 + r),
      RB,
      o,
    );
  herd(him, r, u + TOTAL.strike, o);
  const go = max(CALL - 0.1 + 0.03 * r, at - 1.0),
    k = clamp01((u - go) / (at - go));
  if (k > 0) {
    a2.copy(o);
    inTube(him, TOP + 0.3, SLOT[r][1] * SPLAY, RB, a1);
    a1.y = max(BALL, a1.y);
    const e = k * k * (1.6 - 0.6 * k);
    o.lerpVectors(a2, a1, e);
    o.x += 0.5 * sin(PI * k) * (r % 2 ? 1 : -1);
    o.z += 0.7 * sin(PI * k);
    o.y = mix(BALL + 0.95 * hop(clamp01((k - 0.7) / 0.3)), a1.y, ease((k - 0.88) / 0.12));
  }
  return o;
}
// The gold one sits on his head, rolls off it when he bends down, hits his foot, jumps into his hand and goes back.
export function offHisHead(him, u, o) {
  const { grasp } = him;
  if (u < ROLL) {
    goldUp(him, u + TOTAL.strike, o);
    o.x += 0.13 * sin((u - 0.45) * 19) * beat(u, 0.5, 0.58, 0.68, 0.98);
    return o;
  }
  if (u < BONK) {
    const w = u - ROLL,
      off = 0.13;
    if (w < off) {
      const k = w / off;
      a2.set(-0.05, DIM.y + 0.22 * hop(k) + 0.2 * k, mix(DIM.z, 1.75, k * k));
      return onBody(him, a2, o);
    }
    const k = (w - off) / (BONK - ROLL - off);
    onBody(him, a2.set(-0.05, DIM.y + 0.2, 1.75), a1);
    o.set(mix(a1.x, -1.55, k), mix(a1.y, 1.5 + BALL, k * k), mix(a1.z, 1.35, k));
    return o;
  }
  const k = clamp01((u - BONK) / (CATCH - BONK));
  if (k < 1) {
    o.set(mix(-1.55, grasp.x, k), mix(1.5 + BALL, grasp.y, k) + 1.9 * hop(k), mix(1.35, grasp.z, k));
    return o;
  }
  if (u < PUT) return o.copy(grasp);
  head(him, o);
  const l = 1 - ease((u - PUT) / 0.12);
  return l > 0 ? o.lerp(grasp, l) : o;
}
