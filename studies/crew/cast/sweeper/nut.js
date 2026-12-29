// The speck on his floor is a nut that fell out from under his own lid. F.nut says where it lies.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { Q, V, lowest, part, toss } from './clockwork.js';
import { NUT, STAND, TOP } from './model.js';
import { flatNut, spot } from './numbers.js';
const { max, min } = Math;

export const nut = (F, at = spot, q = flatNut) => {
  F.nut = { at: at.clone(), q };
};
// It falls out from under his own lid, beside his face, tinks and settles. He knows nothing of it.
export const nutIn = ({ F, hull }, s) => {
  if (s < 0.06) return;
  if (s > 1.6) return nut(F);
  const d = s - 0.06,
    o = toss(d, V(1.2, STAND + TOP - 0.1, 0.9), spot, 2.6, 0.9, hull('nut'), flatNut, 15),
    l = 1 - (1 - part(d, 0.56, 1.05)) ** 2;
  o.at.x = mix(mix(1.1, 2.1, ease(d / 0.3)), NUT[0], l);
  o.at.z = mix(0.9 + 2.5 * min(1, d / 0.56), NUT[2], l);
  nut(F, o.at, o.q);
};
// And when he does not look, it rolls home on its edge: round his boots, under him, and in with a hop. u 0..1
export function nutHome({ F, hull }, from, u) {
  if (u >= 1) {
    F.nut = null;
    return;
  }
  const sd = from.x < 0 ? -1 : 1,
    way = [from, V(sd * 2.5, 0, 2.6), V(sd * 1.95, 0, -0.5), V(0, 0, -1.02)],
    e = clamp01(u / 0.88) ** 1.5 * 0.999,
    B = (k) => {
      const a = 1 - k;
      return V()
        .addScaledVector(way[0], a * a * a)
        .addScaledVector(way[1], 3 * a * a * k)
        .addScaledVector(way[2], 3 * a * k * k)
        .addScaledVector(way[3], k * k * k);
    };
  const p = B(e),
    d = B(min(1, e + 0.01))
      .sub(B(max(0, e - 0.01)))
      .normalize(),
    up = ease(u / 0.2);
  let q0 = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(d.z, 0, -d.x)),
    roll = 0;
  for (let i = 0; i < 24; i++) roll += B((e * (i + 1)) / 24).distanceTo(B((e * i) / 24));
  q0 = Q().slerp(new T.Quaternion().setFromAxisAngle(V(d.z, 0, -d.x), roll / 0.4).multiply(q0), up);
  if (up < 1) q0.copy(flatNut.clone().slerp(q0, up));
  p.y = 0.004 - lowest(hull('nut'), q0) + 1.5 * ease((u - 0.88) / 0.12);
  nut(F, p, q0);
}
