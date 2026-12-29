// The rope of the little one. One rope, ROPE pieces long, in one of three places: on his skirt, in the air on the way there, or in the tangle. Later it lies round him on the floor as a ring, and from there it is a tangle again.
import * as T from 'three';
import { PI, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { matrixIn } from '../../kit/joints.js';
import { kid } from './caught.js';
import { CORD, ROPE, STEP } from './model.js';
import { KA, LAID, TANGLE, TAU, V } from './numbers.js';
import { AGAIN, CAUGHT, SHAKE, WOUND } from './times.js';
const { acos, atan2, hypot } = Math;

// Only for the length of one call.
const M = new T.Matrix4(),
  B5 = new T.Matrix4(), // his body, without the turning of the skirt
  a0 = V(),
  a2 = V(),
  b = V();
const REACHES = 26, // so many pieces are in the air
  LOOSE = 0.52, // the first half of it stands about in loops, the rest is wound round the little one
  LOOPS = 5,
  TURNS = 4,
  HERE = atan2(-TANGLE.x, -TANGLE.z), // from the tangle to him
  RIM = 0.84, // so wide the turns are
  END = atan2(TANGLE.x + RIM * sin(HERE), TANGLE.z + RIM * cos(HERE)) + acos(LAID / (hypot(TANGLE.x, TANGLE.z) - RIM)), // where the last piece runs in
  THROW = 7.1,
  US = 0.4; // and to us: that side stays open, for the face
// How the rope lies now, only for the length of one string().
const now = { u: 0, laid: 0, f: 0, turned: 0, stir: 0 };

// ---- the tangle: piece k. First loops that stand up behind and beside the little one, each in another plane; then turns round its belly.
function standing(w, o) {
  const a = w * TAU * LOOPS,
    way = US + 1.15 + w * (TAU - 2.3) + 0.25 * sin(w * 31),
    high = 0.78 + 0.2 * sin(w * 23 + 1),
    wide = 0.72 * sin(a),
    r = 0.95 + 0.18 * sin(w * 41);
  return o.set(
    TANGLE.x + sin(way) * r + cos(way) * wide,
    CORD + high * (1 - cos(a)) + 0.03 * sin(w * 60) ** 2,
    TANGLE.z + cos(way) * r - sin(way) * wide,
  );
}
function around(w, o) {
  const a = HERE - w * TAU * TURNS + now.turned,
    r = RIM + 0.1 * sin(w * 37),
    low = 0.3 + 0.36 * sin(w * 19) ** 2;
  // Low in front, so that one sees the eyes; higher at its back.
  return o.set(TANGLE.x + sin(a) * r, low + 0.3 * (0.5 - 0.5 * cos(a - US)), TANGLE.z + cos(a) * r * 0.94);
}
function tangleAt(k, o) {
  const w = k / ROPE,
    m = ease((w - LOOSE + 0.02) / 0.04);
  if (m < 1) standing(min(1, w / LOOSE), o);
  if (m > 0) {
    if (m < 1) o.lerp(around(max(0, (w - LOOSE) / (1 - LOOSE)), b), m);
    else around((w - LOOSE) / (1 - LOOSE), o);
  }
  // It shivers when the little one pulls.
  const s = now.stir * 0.05;
  o.x += s * sin(now.u * 26 + k * 0.4);
  o.y = max(CORD, o.y + s * sin(now.u * 26 + k * 0.23));
  return o;
}
// ---- on the skirt, in the space of his body: piece k, when `laid` pieces are on it. `loose` = the coil springs open and comes off.
function onSkirt({ P, G }, k, loose, o) {
  const a = now.f + (now.laid - k) * STEP,
    c = a - P.spin - G.spin.x,
    side = (((c / (PI / 6) + 0.5) % 1) + 1) % 1,
    r = mix(LAID / cos((side - 0.5) * (PI / 6)), 3.05, loose);
  return o.set(sin(a) * r, -0.17 + (0.37 * k) / ROPE, cos(a) * r);
}
// ---- while he winds
function wound(him, k, o) {
  const d = k - now.laid;
  if (d <= 0) onSkirt(him, k, 0, o).applyMatrix4(B5);
  else if (d < REACHES) {
    const h = d / REACHES;
    o.lerpVectors(a0, a2, h);
    o.y = max(CORD, o.y - 0.9 * h * (1 - h) + 0.05 * sin(now.u * 21 + h * 9) * h * (1 - h) * 4);
  } else tangleAt(k, o);
}
// ---- he shakes it loose, the low side goes first, and it lies round him, a perfect ring
function shaken(him, k, o) {
  const { u, f, laid } = now,
    lie = CORD + 2.57 * CORD * (k / ROPE),
    side = 0.5 - 0.5 * cos(f + (laid - k) * STEP - KA),
    slack = 0.16 * ease((u - SHAKE + 0.2) / 0.07) + 0.2 * ease((u - SHAKE + 0.06) / 0.07),
    off = clamp01((u - SHAKE - 0.02 - 0.13 * side) / 0.19);
  onSkirt(him, k, max(slack, ease(off / 0.4)), o);
  const { x, z } = o;
  o.y += 0.12 * slack * (1 - off) * (1 + sin(u * 48 + k * 0.05));
  o.applyMatrix4(B5);
  const flat = ease((off - 0.5) / 0.5);
  o.set(mix(o.x, x, flat), max(lie, mix(mix(o.y, lie, off * off), lie, flat)), mix(o.z, z, flat));
  if (u > CAUGHT) dragged(k, side, o);
}
// ---- the little one has jumped in: the side where it is goes first, the rest comes after
function dragged(k, side, o) {
  const m = clamp01((now.u - CAUGHT - 0.24 * side) / (AGAIN - CAUGHT - 0.24));
  tangleAt(k, a2);
  o.lerp(a2, ease(m));
  o.y = max(CORD, o.y + 0.7 * sin(PI * m) * (0.4 + 0.6 * sin(k * 0.21) ** 2));
}

export function string(him) {
  const { P, J, me } = him,
    { cord } = me.rope,
    u = P.hu,
    end = min(ROPE, (u < AGAIN ? P.laid : 0) + REACHES);
  matrixIn(J.all, J.skirt, B5).multiply(M.makeRotationY(-him.skirtTurn));
  // The rope runs off the little one always on his side: so it is the little one that turns.
  now.u = u;
  now.laid = u < AGAIN ? P.laid : 0;
  now.turned = u > SHAKE ? 0 : max(0, (end / ROPE - LOOSE) / (1 - LOOSE)) * TAU * TURNS;
  const one = kid(u, now.turned);
  now.stir = u < WOUND[1] ? clamp01((one.y ?? 0) * 12) : 0;
  tangleAt(end, a2);
  const px = a2.x - J.body.position.x,
    pz = a2.z - J.body.position.z;
  now.f = atan2(px, pz) + acos(min(1, LAID / hypot(px, pz))); // the tangent from there to the skirt
  // Once all of it is on, it lies still, however he bows.
  if (u < AGAIN) now.f = mix(now.f, END, ease((u - WOUND[1] + 0.3) / 0.3));
  onSkirt(him, now.laid, 0, a0).applyMatrix4(B5);
  const way = u < SHAKE - 0.21 ? wound : u < AGAIN ? shaken : lies;
  cord.set((_, o, k) => way(him, k, o));
  me.kids.show(one);
}
// A tangle again; and its end flies over to him, for the next round.
function lies(him, k, o) {
  const m = ease((now.u - THROW + 0.12 * (k / REACHES)) / 0.34);
  tangleAt(k, o);
  if (!(m > 0) || k >= REACHES) return;
  const { x, y, z } = o;
  wound(him, k, o);
  o.set(mix(x, o.x, m), mix(y, o.y, m) + 1.3 * sin(PI * m) * (1 - k / REACHES), mix(z, o.z, m));
}
