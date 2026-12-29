// What the one behind the lamp sucks in, and what he burps.
import * as T from 'three';
import { many } from '../../view/shapes/rooms.js';
import { PIT } from './places.js';

const { sin, cos, min, floor } = Math;
const M = new T.Matrix4();
const Q = new T.Quaternion();
const P = new T.Vector3();
const S = new T.Vector3();
const E = new T.Euler();
const id = 'pit';

function rnd(n) {
  const v = sin(n * 91.7) * 4375.5;
  return v - floor(v);
}

export function breath(ctx, G) {
  const bits = many(ctx, id, [{ kind: 'cream', geometry: new T.SphereGeometry(1, 8, 6) }], 40);
  const blobs = many(ctx, id, [{ kind: 'slime', geometry: new T.SphereGeometry(1, 20, 14) }], 9);
  return (time) => {
    bits.show(suckIn(bits, G, time));
    blobs.show(burp(blobs, G, time));
  };
}

function suckIn(bits, G, time) {
  const k = G.extra.suck;
  if (k <= 0.05) return 0;
  const m = G.mouth;
  for (let i = 0; i < 40; i++) {
    const u = (time * (0.9 + 0.5 * rnd(i)) + rnd(i + 50)) % 1;
    const v = u * u;
    const a = G.yaw + (rnd(i + 9) - 0.5) * 1.1 * (1 - v);
    const d = (1 - v) * 11 + 0.3;
    const y = PIT.y + 0.3 + rnd(i + 20) * 2.2 * (1 - v) + 1.1 * v;
    const s = 0.045 * k * min(1, u * 6);
    bits.put(
      i,
      M.compose(
        P.set(m.x + sin(a) * d, y, m.z + cos(a) * d),
        Q.setFromEuler(E.set(0, a, 0)),
        S.set(s, s, s * (4 + 12 * v)),
      ),
    );
  }
  return 40;
}

function burp(blobs, G, time) {
  let n = 0;
  for (const b of G.extra.blobs) {
    if (b.t >= b.time) continue;
    const u = b.t / b.time;
    const w = 1 + 0.15 * sin(time * 30);
    blobs.put(
      n++,
      M.compose(
        P.set(
          b.from.x + (b.to.x - b.from.x) * u,
          b.from.y + (b.to.y - b.from.y) * u + 10 * u * (1 - u),
          b.from.z + (b.to.z - b.from.z) * u,
        ),
        Q.identity(),
        S.set(0.55 * w, 0.55 / w, 0.55 * w),
      ),
    );
  }
  return n;
}
