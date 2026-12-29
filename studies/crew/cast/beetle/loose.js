// What broke off flies, bounces and lies, exact at any time.
import * as T from 'three';
import { max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { lowest } from './hulls.js';
import { GRAVITY, V, place } from './numbers.js';
const { exp, sqrt } = Math;

// Only for the length of one call.
const w = V(),
  pos = V(),
  rot = new T.Quaternion(),
  q2 = new T.Quaternion(),
  M = new T.Matrix4(),
  e = new T.Euler(0, 0, 0, 'YXZ'),
  ONE = V(1, 1, 1),
  bodyInv = new T.Matrix4();

// A part that has come off: from where it was to where it will lie. h = height of its lowest point, so it never goes through the floor.
function toss(him, n, { s, v: vy = 6, spin = [0, 0, 0], to: [xz, rest], dull = 1 }, parent) {
  const { placed, J } = him,
    A = him.started[n],
    h0 = max(0, A.low),
    T1 = (vy + sqrt(vy * vy + 2 * GRAVITY * h0)) / GRAVITY,
    vb = min(9, GRAVITY * T1 - vy) * 0.36 * dull,
    T2 = (2 * vb) / GRAVITY,
    T3 = T2 * 0.45,
    end = T1 + T2 + T3;
  let h = 0;
  if (s < T1) h = h0 + vy * s - (GRAVITY * s * s) / 2;
  else if (s < T1 + T2) {
    const a = s - T1;
    h = vb * a - (GRAVITY * a * a) / 2;
  } else if (s < end) {
    const a = s - T1 - T2;
    h = vb * 0.45 * a - (GRAVITY * a * a) / 2;
  }
  const k = clamp01(s / end),
    far = 1 - (1 - k) ** 1.7,
    turn = clamp01(s / (T1 + T2 * 0.6));
  rot.copy(A.q).slerp(rest, ease(turn));
  const left = 1 - turn;
  if (left > 0)
    rot.premultiply(
      q2.setFromEuler(e.set(spin[0] * turn * left * 2, spin[1] * turn * left * 2, spin[2] * turn * left * 2)),
    );
  if (s >= T1 && s < end + 0.6) {
    const a = s - T1;
    rot.premultiply(q2.setFromEuler(e.set(0.14 * exp(-a * 5) * sin(a * 19), 0, 0.12 * exp(-a * 5) * sin(a * 16))));
  }
  M.compose(pos.set(0, 0, 0), rot, ONE);
  pos.set(mix(A.p.x, xz[0], far), max(0, h) - lowest(him, n === 'hood' ? 'capped' : n, M), mix(A.p.z, xz[1], far));
  M.compose(pos, rot, ONE);
  placed[n].copy(M);
  if (parent) M.premultiply(bodyInv.copy(placed[parent]).invert());
  M.decompose(J[n].position, J[n].quaternion, w);
}
// Where a part is now, for its flight.
export function takenFrom(him, n) {
  const p = V(),
    q = new T.Quaternion(),
    matrix = him.placed[n];
  matrix.decompose(p, q, w);
  return { p, q, low: lowest(him, n, matrix) };
}
const LEG = /thigh|shin|foot/;
export const ofLeg = (n) => LEG.test(n);
export function tossAll(him) {
  const { P } = him;
  if (him.started.key !== P.clip) him.started = { key: P.clip };
  for (const n in P.loose) {
    him.started[n] ??= takenFrom(him, n);
    toss(him, n, P.loose[n], n.startsWith('horn') ? 'yoke' : ofLeg(n) ? null : 'body');
    if (n === 'yoke') place(him, 'yoke', 'body');
  }
}
