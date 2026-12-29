// Surrender: he hides behind the two halves of his skirt, and his boots hold them shut.
import * as T from 'three';
import { PI, abs, beat, max, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { lowPoint } from '../../kit/hull.js';
import { LIES } from './clips-bare.js';
import { ANKLE, MID, OUT } from './model.js';
import { Q, V } from './numbers.js';
import { air, cue, first, fling, lean } from './pose.js';
const { exp } = Math;

// Only for the length of one call.
const v0 = V(),
  qa = Q(),
  X = V(),
  Y = V(),
  Z = V(),
  qz = Q(),
  mh = new T.Matrix4(),
  q = Q(),
  w = V();

const FLIP = V(0, 1, 1).normalize();
const ARCH = [V(1, -1, -1).normalize(), V(1, 1, 1).normalize()];
const TILT = 0.28;
const UPPER = V(0, 0.48, 1.78);
const LOWER = V(0, -0.42, 2.27);
const HANG = V(2.0, 0.1, 0);
const GRIP = V(0.05, -0.34, 2.02);
const GRIPS = V(1.4, -0.34, -1.4);
const under = (him) =>
  (him.folded ??= [
    him.corners.halfR,
    [
      ...him.corners.halfL,
      ...him.corners.bladeC.map((p) =>
        p
          .clone()
          .applyQuaternion(Q().setFromAxisAngle(V(0, 1, 0), 1.12))
          .add(him.home.bladeC),
      ),
    ],
  ]); // all of a half that could touch the floor, its blade folded
export function surrender(him, u) {
  const { J, P } = him,
    { F, calm } = P;
  const low = under(him);
  const has = [!J.halfR.userData.off, !J.halfL.userData.off],
    bare = !has[0] && !has[1];
  P.off = 1;
  fling(P, 'bladeA', u + 0.02, ...LIES.bladeA, 11, [0.2, 1, 0], 2);
  fling(P, 'bladeB', u + 0.02, ...LIES.bladeB, 12, [0.2, 1, 0], -2);
  fling(P, 'buckle', u + 0.02, ...LIES.buckle, 8, [1, 0, 0], 2);
  const up = ease((u - 0.04) / 0.16),
    out = ease((u - 0.08) / 0.24),
    shut = u - 0.62,
    bang = shut > 0 ? exp(-shut * 9) * sin(shut * 34) : 0,
    peek = beat(u, 1.42, 1.72, 2.06, 2.14),
    again = u - 2.14,
    slam = again > 0 ? exp(-again * 11) * sin(again * 38) : 0,
    down = ease((u - 2.85) / 0.66);
  // Shivers in bouts; between them he holds his breath. The shutters answer a moment later.
  const bout =
      calm *
      (beat(u, 0.78, 0.84, 1.16, 1.28) +
        0.55 * beat(u, 1.76, 1.8, 1.92, 1.98) +
        1.1 * beat(u, 2.24, 2.3, 2.58, 2.76) +
        0.5 * beat(u, 3.44, 3.5, 3.62, 3.72) +
        0.35 * beat(u, 3.82, 3.86, 3.92, 3.98)),
    tr = 0.022 * sin(u * 62) * bout,
    late = sin(u * 62 - 2.5) * bout,
    sway = 0.035 * up * calm * (1 - down);
  first(P, 1 - up);
  P.ext = 0.86 * up;
  P.tip = ease((u - 0.02) / 0.12);
  P.y = 0.75 * hop(clamp01((u - 0.04) / 0.4));
  P.dy = -0.25 * beat(u, 0, 0.05, 0.08, 0.16) * (1 - up);
  lean(P, sway, u * 3.1 + 1);
  P.lx += tr * (1 - down) + 0.035 * peek;
  P.lz += -0.13 * beat(u, 0.02, 0.12, 0.3, 0.6) + 0.05 * bang;
  P.ext -= 0.04 * down - 0.05 * ease(shut / 0.3) * (1 - down);
  const hide = ease((u - 0.3) / 0.3) * (1 - 0.6 * down);
  P.bz = -0.1 * hide;
  P.nod = 0.03 * hide + 0.02 * bang;
  P.hy = 0.16 * peek + tr * 0.8 - 0.12 * beat(u, 0, 0.08, 0.2, 0.4);
  P.key = 0.16 * late - 1.2 * beat(u, 0.02, 0.12, 0.3, 0.7) + 0.5 * slam;
  P.drop = 0;
  P.open = 0;
  for (const i of [0, 1]) {
    const e = sides[i],
      h = him.halves[i],
      top = i === 1,
      at = top ? UPPER : LOWER,
      rat = 0.022 * sin(u * 62 - 2.5 - i * 1.3) * bout,
      k1 = ease((u - (top ? 0.14 : 0.2)) / 0.34),
      k2 = ease((u - (top ? 0.36 : 0.44)) / 0.2),
      dn = ease((u - (top ? 2.95 : 2.85)) / 0.56),
      sunk = dn * dn * (0.4 + 0.6 * dn),
      away = ease(dn / 0.6);
    // Standing up: an arch in a plane that leans out at the top. The upper one turns on the left sole when he peeks.
    qz.setFromAxisAngle(X.set(1, 0, 0), TILT * k1);
    const roll = (top ? -0.43 * peek - 0.05 * slam : 0.03 * peek) + rat;
    q.setFromAxisAngle(Z.set(0, 0, 1), roll);
    v0.copy(HANG);
    v0.x *= e;
    w.copy(v0).applyQuaternion(q);
    v0.sub(w).applyQuaternion(qz);
    h.p.set(e * 2.95 * out * (1 - k2), at.y * k1 + 0.5 * sin(PI * k1), at.z * ease((u - 0.1) / 0.26)).add(v0);
    h.p.z += (top ? 0.02 : 0.1) * abs(bang) + 0.05 * abs(slam);
    h.p.y += 0.03 * late * e * (1 - dn) - (top ? 0 : 0.2 * peek);
    h.off = has[i] ? 0 : 1;
    h.q
      .setFromAxisAngle(ARCH[i], ((2 * PI) / 3) * k1)
      .premultiply(q)
      .premultiply(qz);
    // Laid down: apart, over and onto the floor, their red side down.
    if (dn > 0) {
      qz.setFromAxisAngle(FLIP, e * PI);
      qz.premultiply(q.setFromAxisAngle(X.set(1, 0, 0), PI / 2));
      h.q.slerp(qz, dn);
      h.p.set(mix(h.p.x, e * 2.76, away), mix(h.p.y, -1.9, sunk) + 0.2 * hop(dn), mix(h.p.z, 2.6, dn));
    }
    h.p.y = max(h.p.y, OUT * (1 - P.ext) - P.y - MID - lowPoint(low[i], h.q, 9) + 0.02 + 0.17 * (1 - dn));
    v0.lerpVectors(GRIP, GRIPS, dn);
    v0.x *= e;
    v0.applyQuaternion(h.q).add(h.p);
    Y.set(0, -1, 0).applyQuaternion(h.q);
    Z.set(e * (1 - dn), 0, 0.99 * dn).applyQuaternion(h.q);
    X.crossVectors(Y, Z);
    // The boot lies along the hoop.
    qa.setFromRotationMatrix(mh.makeBasis(X, Y, Z));
    const k = ease((u - 0.06) / 0.3);
    air(P, i, k, v0.x + Y.x * ANKLE, v0.y + Y.y * ANKLE + MID, v0.z + Y.z * ANKLE, qa);
  }
  P.hold = him.halves;
  if (bare) P.hy = (PI * (1 - 0.35 * peek) * hide) / 0.999 + tr; // nothing left to hide behind: then you get only his back
  F.mood = u < 0.5 ? 'shock' : u < 1.4 ? 'sleepy' : u < 2.2 ? 'shock' : 'dazed';
  if (u > 2.3) F.mood = 'sleepy';
  P.sad = u > 2.2 ? 1 : 0;
  F.look = 0.7 * peek;
  F.up = 0.1 * peek + 0.35 * down;
  F.brow = 1;
  cue(P, 'clack', u > 0.4);
  cue(P, 'shut', shut > 0);
  cue(P, 'shut2', again > 0);
  cue(P, 'laid', u > 3.48);
}
