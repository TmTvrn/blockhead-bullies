// The pose onto the joints: numbers and springs in, places and angles out. Called twice a picture, once with the new pose and once more when the springs have moved.
// The body hangs on one axle between the legs: P.rx may go all the way round.
import * as T from 'three';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { Farthest, cube, lowPoint } from '../../kit/hull.js';
import { placeLeg, pullDown } from './legs.js';
import { HIP, LAMP, OUT, PAD, THIGH } from './model.js';
import { TAU, sideOf } from './numbers.js';
const { abs, cos, exp, max, min, sin, sqrt } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();

const EY = V(0, 1, 0),
  EZ = V(0, 0, 1),
  ONE = V(1, 1, 1),
  LID = 1.44, // the pad sits so high over his middle
  FACE = 1.22; // and the face plate so far in front of it
// Only for the length of one call.
const v = V(),
  w = V(),
  q = Q(),
  qs = Q(),
  e = new T.Euler(0, 0, 0, 'YXZ'),
  M = new T.Matrix4();

export function apply(him) {
  const { P, J, at, names, me } = him;
  placeBody(him);
  for (const i of [0, 1]) placeLeg(him, i);
  for (const [t, piece] of P.fl) fly(him, t, piece);
  if (P.fly) sideOf.forEach((n, i) => at['axle' + n].copy(at.body).multiply(M.makeTranslation(sides[i] * HIP, 0, 0)));
  placeProps(him);
  for (const n of names) at[n].decompose(J[n].position, J[n].quaternion, J[n].scale);
  light(him);
  me.root.updateMatrixWorld(true);
  showFace(him);
}

// He trembles between his hips, which stay calm: a folded leg would make a big thrash of it.
function placeBody(him) {
  const { P, springs, hips, turn, across, ground, middle, corners, at } = him,
    { t } = P,
    wob = P.shake * P.calm,
    on = P.fly ? 0 : 1;
  hips.setFromAxisAngle(EY, P.ry).multiply(q.setFromAxisAngle(EZ, P.rz + springs.rz.x * on));
  q.setFromEuler(
    e.set(
      P.rx + springs.rx.x * on + 0.018 * wob * sin(t * 97),
      0.01 * wob * sin(t * 71),
      P.tz + 0.014 * wob * sin(t * 83),
    ),
  );
  turn.copy(hips).multiply(q);
  across.set(1, 0, 0).applyQuaternion(hips);
  const pad = max(-0.3, min(0.95, P.pad + springs.pad.x)),
    high = 1 - 0.5 * max(0, pad) + 0.3 * max(0, -pad) + 1.6 * P.swell,
    wide = 1 + 0.12 * pad + 0.5 * P.swell;
  ground.makeRotationY(P.gw).setPosition(P.gx, P.gy, P.gz);
  middle.set(P.x, P.h + (P.fly ? 0 : springs.h.x), P.z);
  // The floor holds up belly, face and pad.
  let low = lowPoint(corners.face, turn, lowPoint(corners.body, turn, 9));
  for (const p of corners.pad) low = min(low, v.set(p.x * wide, LID + p.y * high, p.z * wide).applyQuaternion(turn).y);
  middle.y = max(middle.y, -low - P.gy);
  for (const i of [0, 1]) pullDown(him, i);
  at.body.compose(middle, turn, ONE).premultiply(ground);
  const rat = P.rat * P.calm;
  M.compose(
    v.set(0, 0, FACE + 0.05 * abs(sin(t * 61)) * rat + max(0, springs.rat.x)),
    q.setFromEuler(e.set(0.03 * sin(t * 53) * rat, 0.03 * sin(t * 67) * rat, 0.02 * sin(t * 47) * rat)),
    ONE,
  );
  at.plate.multiplyMatrices(at.body, M);
  M.makeScale(wide, high, wide).setPosition(0, LID, 0);
  at.pad.multiplyMatrices(at.body, M);
  at.halo.makeTranslation(middle.x, middle.y + (cos(P.rx) < 0 ? 1.75 : 2.25), middle.z).premultiply(ground);
  him.lid = LID + PAD * high - 0.01;
}

// What the lift needs, and the shadow that comes first.
function placeProps({ P, J, at, home, lid, lights, key }) {
  const { t } = P,
    help = P.help > 0.5,
    dark = P.sk > 0.01;
  J.pip.visible = J.post.visible = J.lamp.visible = J.mend.visible = J.peg.visible = help;
  J.shinR.visible = J.pinR.visible = !help;
  J.spark.visible = false;
  if (help) {
    at.mend.copy(at.shinR);
    at.peg.copy(at.shinR).multiply(M.makeRotationZ(-0.2));
    v.set(0, lid, 0).applyMatrix4(at.body);
    at.pip.makeRotationZ(P.pd + P.pt * -0.6).setPosition(v.x, v.y + P.py, v.z);
    at.post.makeTranslation(...home.post);
    at.lamp
      .makeRotationZ(0.05 * sin(t * 2.2) + 0.12 * (P.lit > 0 ? sin(t * 9) * 0.3 : 0))
      .setPosition(LAMP[0], LAMP[1] + 0.6, LAMP[2])
      .multiply(M.makeTranslation(0, -0.6, 0));
  }
  if (J.key) J.key.rotation.z = 0.35 * sin(t * 1.1) * P.calm + key.a;
  J.spot.visible = lights.spot.visible = dark;
  at.spot.makeScale(P.sr, 1, P.sr).setPosition(P.sx, 0.025, P.sz);
  lights.spot.material.uniforms.k.value = P.sk;
}
const glow = (m, k, f = 1) => m.material.color.setRGB(2.2 * k, 0.85 * k * f, 0.12 * k * f);
function light({ P, lights, live }) {
  const { t } = P;
  glow(lights.seam, P.seam * (0.85 + 0.15 * sin(t * 43)));
  glow(lights.lamp, 0.03 + 1.6 * P.lit, 1.3);
  glow(lights.wick, 0.75 + 0.25 * sin(t * 23));
  live.dizzy = P.dizzy;
  live.lamp = 0.8 * P.lit;
  live.jetL = P.jet1;
  live.jetR = P.jet0;
}
function showFace({ me, P: { F }, asked }) {
  const { face } = me,
    flash = clamp01(asked.flash ?? 0),
    lit = me.paint?.shared?.uFlash;
  face.express(F.mood);
  face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
  face.brow = F.brow;
  face.glow = F.glow;
  face.flash = flash;
  face.reduce = !!asked.reduce;
  if (lit) lit.value = flash * (asked.reduce ? 0.02 : 0.1);
}

// ---- pieces in the air
// A thing thrown up with `up` from height `h`: [height, how far along 0..1].
function thrown(t, h, up, g = 55) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g;
  if (t <= 0) return [h, 0];
  if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.82 * t) / t1];
  let v = (g * t1 - up) * 0.36,
    s = t - t1;
  const far = 0.82 + 0.18 * (1 - exp(-s * 4));
  for (let n = 1; n < 4; n++) {
    const d = (2 * v) / g;
    if (s < d) return [max(0, v * s - (g * s * s) / 2), far];
    s -= d;
    v *= 0.38;
  }
  return [0, far];
}
const from = V(),
  fromTurn = Q(),
  size = V();
function fly({ P, at, corners }, t, { n, to, lie, up, spin, turns }) {
  if (n.startsWith('pin') && !P.fly) {
    const side = n.at(-1);
    at[n].copy(at['thigh' + side]).multiply(M.makeTranslation(sides[side === 'L' ? 1 : 0] * OUT, THIGH, 0));
  }
  at[n].decompose(from, fromTurn, size);
  const [h, k] = thrown(t, max(0, from.y + lowPoint(corners[n], fromTurn)), up);
  q.setFromEuler(e.set(...lie));
  qs.copy(fromTurn).slerp(q, ease(k));
  q.setFromAxisAngle(w.set(...spin).normalize(), TAU * turns * k);
  qs.premultiply(q);
  const y = lowPoint(corners[n], qs);
  at[n].compose(v.set(mix(from.x, to[0], k), h - y, mix(from.z, to[1], k)), qs, ONE);
}

// ---- corners of each piece, for floors and falls: the outermost points in many directions
const WAYS = cube(6),
  SKIP = new Set(['seam light', 'face', 'coming shadow']),
  PIECES = 'body plate pad thighL thighR shinL shinR rodL rodR pinL pinR footL footR'.split(' ');
export function cornersOf(J) {
  const corners = {};
  for (const n of PIECES) {
    const far = new Farthest(WAYS, true);
    for (const m of J[n].children) if (m.isMesh && !SKIP.has(m.name)) far.addMesh(m);
    corners[n] = far.corners();
  }
  corners.face = corners.plate.map((p) => V(p.x, p.y, p.z + FACE)); // the plate where it sits
  return corners;
}
