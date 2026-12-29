// His loot, piece by piece: pulled in, stuck to him, shot back, held up, or found in the grass.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { bounce } from './flight.js';
import { boxLow, show } from './limbs.js';
import { WIDE } from './model.js';
import { E, G, M4, Q, V, ring, up } from './numbers.js';
import { BONK, CRASH, D, FLY, HEAVES, HOP, JUMP, LOOT } from './times.js';
const { PI, abs, cos, exp, hypot, max, min, sin, sqrt } = Math;
// Only for the length of one call.
const e = E(),
  w = V(),
  one = V(1, 1, 1),
  q = Q(),
  q2 = Q(),
  A = M4(),
  B = M4(),
  pos = V(),
  quat = Q(),
  at0 = V(),
  q0 = Q(),
  size = V(),
  X = V(1, 0, 0),
  Y = V(0, 1, 0);

// The pieces from the grass hang from the sole by one edge.
const HANG = [
  [
    [-0.32, -WIDE[0] * 0.85, 0.15],
    [0, 0, 1],
  ],
  [
    [0.42, -WIDE[2] * 2.4, 0.2],
    [1, 0, 0],
  ],
  [
    [0.1, -WIDE[4] * 0.85, -0.45],
    [0, 0, 1],
  ],
];

// ---- pieces
function spotOf([n, at, out, spin = 0]) {
  q.setFromUnitVectors(Y, w.set(...out).normalize());
  return { n, m: M4().compose(V(...at), q.clone().multiply(Q().setFromAxisAngle(Y, spin)), one) };
}
const SPOT = LOOT.map((l) => spotOf(l.on)),
  EDGE = spotOf(['block', [0.35, 1.3, 1.15], [0, 1, 0], 0.5]),
  HUNG = HANG.map((h) => spotOf(['footL', ...h, 0]));
function stick({ J }, s, more = 0) {
  const j = J[s.n];
  A.compose(j.position, j.quaternion, one).multiply(s.m);
  if (more) A.multiply(B.makeRotationY(more));
  A.decompose(pos, quat, size);
}
function place(him, i, p, qq, k = 1) {
  const j = him.J['p' + i];
  j.visible = k > 0.02;
  j.position.copy(p);
  j.quaternion.copy(qq);
  j.scale.setScalar(max(0.02, k));
  if (j.visible && p.y < 1.2) {
    const l = boxLow(him, 'p' + i);
    if (l < 0) j.position.y -= l;
  }
}

function jingle(P, i) {
  const j = P.jingle * P.calm;
  if (j > 0) {
    quat.multiply(q2.setFromAxisAngle(Y, 0.25 * j * sin(P.t * 41 + i * 2)));
    w.set(0, 0.05 * j * abs(sin(P.t * 39 + i * 1.7)), 0).applyQuaternion(quat);
    pos.add(w);
  }
}

// The pieces feel each heave a moment later.
const [H1, H2] = HEAVES.map((h) => h.from + 0.04);
// It works its way out of the ground, trembles, is dragged, leaps. Pulled harder the nearer it is.
function pulled(him, i, s) {
  const { P } = him,
    { t } = P,
    l = LOOT[i],
    w0 = s.w,
    born = -0.55 + 0.075 * ((i * 7) % 10),
    grow = clamp01((w0 - born) / 0.12);
  at0.set(l.at[0], 0, l.at[1]);
  q0.setFromAxisAngle(Y, l.at[2]);
  const yank = 0.36 * up(w0, H1, 0.12) + 0.6 * up(w0, H2, 0.14),
    hop0 = 0.2 * beat(w0, H1, H1 + 0.06, H1 + 0.06, H1 + 0.14) + 0.26 * beat(w0, H2, H2 + 0.06, H2 + 0.06, H2 + 0.15),
    off = hypot(l.at[0], l.at[1]);
  at0.x -= (yank * l.at[0]) / off;
  at0.z -= (yank * l.at[1]) / off;
  const near = clamp01((w0 - 0.1) / (l.go - 0.1)),
    sh = near * near,
    j = P.calm * sh;
  at0.y = bounce(0, 5, max(0, w0 - born), 0.35) + 0.1 * j * abs(sin(t * 61 + i)) + hop0;
  at0.x += 0.05 * j * sin(t * 73 + i * 2);
  at0.z += 0.05 * j * cos(t * 67 + i);
  q0.multiply(
    q2.setFromEuler(e.set(0.16 * j * sin(t * 59 + i), 0.3 * j * sin(t * 31 + i), 0.16 * j * cos(t * 63 + i))),
  );
  const u = clamp01((w0 - l.go) / FLY),
    k2 = 1 - (1 - u ** 1.7) ** 0.6,
    after = w0 - l.go - FLY;
  stick(him, SPOT[i], 0.5 * ring(after, 44, 7));
  if (after >= 0) {
    jingle(P, i);
    return place(him, i, pos, quat);
  }
  const leap = ease((k2 - 0.3) / 0.7);
  w.copy(at0).lerp(pos, k2);
  // The one for his head comes from above, past the face.
  if (i === 4) {
    const k = ease(u / 0.55);
    w.copy(at0).lerp(pos, u ** 1.7);
    w.y = mix(at0.y, pos.y + 0.6, k) - 0.6 * u ** 5;
  } else w.y = mix(at0.y, pos.y, leap ** 1.4) + 0.35 * sin(PI * leap);
  q0.slerp(quat, ease((k2 - 0.25) / 0.75));
  place(him, i, w, q0, grow);
}
// On his poles while they aim.
function stuck(him, i, s) {
  const { t, calm } = him.P,
    d = s.shake * calm;
  stick(him, SPOT[i]);
  pos.x += 0.03 * d * sin(t * 91 + i);
  pos.y += 0.03 * d * sin(t * 87 + i * 3);
  w.set(0, 0.1 * d, 0).applyQuaternion(quat);
  pos.add(w);
  place(him, i, pos, quat);
}
// Out of the poles, which stand wide: half of it crosses before him, the rest goes straight or out. One goes the wrong way. A hard shot, then it skitters out within 5 m of him.
function shot(him, i, s) {
  if (i === 4) return s.kind === 'shot' ? straightUp(him, s) : comesDown(him, s);
  const M = him.launch.shot[i],
    u = max(0, s.u - 0.004 * i);
  pos.setFromMatrixPosition(M);
  quat.setFromRotationMatrix(M);
  const a = Math.sign(pos.x) * [-0.24, -0.2, 0.08, -0.4, 0, 0.22, 0.6, 0.12][i],
    along = pos.x * sin(a) + pos.z * cos(a),
    end = 9.2 + 1.5 * ((i * 0.37) % 1),
    far = sqrt(max(0, end * end - pos.x * pos.x - pos.z * pos.z + along * along)) - along,
    fast = 0.7 * far,
    run1 = fast * (1 - exp((-u * 42) / fast)) + 0.3 * far * (1 - (1 - clamp01(u / 1.2)) ** 2.4),
    y0 = pos.y;
  pos.x += sin(a) * run1;
  pos.z += cos(a) * run1;
  pos.y = bounce(y0, i === 6 ? 9 : 3 + 3 * ((i * 0.61) % 1), u, 0.45);
  const tumble = 5 * (1 - exp(-u * 2.4));
  q0.setFromAxisAngle(Y, LOOT[i].at[2] + i);
  quat.slerp(q0, clamp01(u * 1.3));
  if (u < 0.75) quat.multiply(q2.setFromAxisAngle(X, tumble * (1 - clamp01(u / 0.75)) * 2));
  if (pos.y < 0.3 && u < 0.75) pos.y += WIDE[i] * 0.8 * (1 - u / 0.75);
  place(him, i, pos, quat, 1 - up(u, 1.9, 0.3));
}
// The nut that went straight up.
function straightUp(him, s) {
  const u = max(0, s.u - 0.004 * 4);
  pos.setFromMatrixPosition(him.launch.shot[4]);
  quat.setFromRotationMatrix(him.launch.shot[4]);
  pos.y = pos.y + 34 * u - 0.5 * G * u * u;
  quat.multiply(q2.setFromEuler(e.set(u * 13, u * 9, 0)));
  place(him, 4, pos, quat, u > 0.35 ? 0 : 1);
}
// It comes down on his lever, from there onto his head, and springs off to the other side.
function comesDown(him, s) {
  const c = s.u - BONK;
  stick(him, SPOT[4], 0.7 * ring(c, 30, 4));
  w.copy(pos);
  q0.copy(quat);
  stick(him, EDGE);
  if (c < 0) {
    const g1 = min(HOP, c + HOP),
      n = max(0, g1) / HOP;
    at0.set(0, 1.62, 0.25).applyMatrix4(him.fromHub);
    const vy = (pos.y - at0.y + 0.5 * G * HOP * HOP) / HOP;
    const out = 1 - (1 - n) ** 1.6;
    pos.x = mix(at0.x, pos.x, out);
    pos.z = mix(at0.z, pos.z, out);
    pos.y = g1 < 0 ? at0.y - g1 * (15 - 13 * g1) : at0.y + vy * g1 - 0.5 * G * g1 * g1;
    quat.copy(q0).multiply(q2.setFromEuler(e.set(c * 14, c * 5, 0)));
    return place(him, 4, pos, quat, 1);
  }
  // It springs off his head to the other side and lies there, as if nothing had happened.
  pos.setFromMatrixPosition(him.launch.bonk);
  quat.setFromRotationMatrix(him.launch.bonk);
  const out = 1 - exp(-c * 2.4);
  pos.x += 2.9 * out;
  pos.z += 2.4 * out;
  pos.y = bounce(pos.y, 7, c, 0.4);
  q0.setFromAxisAngle(Y, 1.1);
  quat.slerp(q0, clamp01(c / 1.3)).multiply(q2.setFromAxisAngle(X, 9 * c * (1 - clamp01(c / 1.3))));
  return place(him, 4, pos, quat, 1 - up(s.u, D.after - 0.25, 0.2));
}
// The nut of the second beat: a hop towards him, a moment of hope, then it turns on its edge and rolls away.
function snubbed(him, i, s) {
  const u = s.u - 1.3,
    hop1 = 0.35 * sin(PI * clamp01((u - 0.15) / 0.22)) + 0.2 * sin(PI * clamp01((u - 0.5) / 0.18)),
    k = up(u, 0.15, 0.55) * 0.5,
    tip = up(u, 0.85, 0.2),
    roll = max(0, u - 1.0),
    d = 1.5 * roll * roll + 0.6 * roll,
    r = WIDE[4] * 0.93;
  if (u < 0) {
    at0.set(1.0, 0, 5.2);
    return place(him, 4, at0, q0.setFromAxisAngle(Y, 0.4), up(s.u, 0.0, 0.1));
  }
  at0.set(1.0 + 0.85 * d, hop1 + r * tip * 1.0, 5.2 - k + 0.35 * d);
  q0.setFromAxisAngle(Y, 0.4).slerp(q2.setFromAxisAngle(Y, -0.39).multiply(quat.setFromAxisAngle(X, PI / 2)), tip);
  if (tip > 0.99) q0.multiply(q2.setFromAxisAngle(Y, (d * 0.92) / r));
  w.set(0, -0.13 * tip, 0).applyQuaternion(q0);
  at0.add(w);
  place(him, 4, at0, q0, 1 - up(u, 2.5, 0.3));
}
// A place in the crate, wherever that is just now, into at0 and q0.
const LIES = [
  [-0.25, 0.2, 0.15, 0.2],
  [0.3, 0.3, -0.25, 2],
  [0.1, 0.45, 0.3, 4],
  [-0.3, 0.24, -0.35, 1],
  [0.2, 0.2, 0.3, 5],
];
function inCrate({ J: { chest: crate } }, k) {
  const [x, y, z, turn] = LIES[k];
  at0.set(x, y, z).applyQuaternion(crate.quaternion).add(crate.position);
  q0.copy(crate.quaternion).multiply(q2.setFromEuler(e.set(0.2, turn, 0.1)));
}
// Out of the grass onto his pole, from there into the crate, and with a crash back into the grass.
function found(him, i, s) {
  const T1 = s.a,
    T2 = T1 + JUMP,
    c = (s.u - s.drop) / 0.22,
    out = (s.u - CRASH + 0.04 * (1 - s.j)) / 0.42;
  if (s.u < T1 || out >= 0) {
    // Its place in the grass. Just before it leaps it trembles.
    inCrate(him, s.j);
    const k = s.u < T1 ? 1 : clamp01(out),
      j = up(s.u, T1 - 0.3, 0.3) * (s.u < T1 ? 1 : 0);
    w.set(s.x, 0.1 + 0.14 * j * abs(sin(him.P.t * 50)), s.z);
    at0.lerp(w, k);
    at0.y += 1.5 * sin(PI * k);
    q0.slerp(q2.setFromEuler(e.set(0.25, s.j * 2, 0.1)), k).multiply(q2.setFromAxisAngle(X, 2 * PI * k));
    return place(him, i, at0, q0);
  }
  if (c >= 1) {
    inCrate(him, s.j);
    return place(him, i, at0, q0);
  }
  stick(him, HUNG[s.j], 0.5 * ring(s.u - T2, 44, 7));
  if (s.u < T2) {
    const k = 1 - (1 - clamp01((s.u - T1) / JUMP) ** 1.7) ** 0.6;
    at0.set(s.x, 0.1, s.z);
    q0.setFromEuler(e.set(0.25, s.j * 2, 0.1));
    return place(him, i, at0.lerp(pos, k), q0.slerp(quat, k), 1);
  }
  if (c > 0) {
    w.copy(pos);
    inCrate(him, s.j);
    pos.lerp(at0, c);
    pos.y = mix(w.y, at0.y, c * c);
    quat.slerp(q0, c);
  }
  place(him, i, pos, quat);
}
const KINDS = {
  pull: pulled,
  stuck,
  shot,
  bonk: shot,
  held(him, i, s) {
    stick(him, spotOf(s.on));
    place(him, i, pos, quat, s.size);
  },
  snub: snubbed,
  help: found,
  // What he found before.
  kept(him, i, s) {
    inCrate(him, s.at);
    place(him, i, at0, q0);
  },
};
export function thing(him, i, s) {
  show(him, 'p' + i, s);
  if (s) KINDS[s.kind](him, i, s);
}
