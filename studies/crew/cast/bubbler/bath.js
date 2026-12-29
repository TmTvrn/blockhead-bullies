// What the bath of Helps needs: a muddy little one, its mud, a clear bubble and suds. The clip writes P.bath, layBath puts everything there; without it nothing of this is drawn.
//   P.bath = { kid, mud: seconds of the clip, wash: 0..1 how clean the little one is, at: middle of the bubble, r, suds }
// Each spot of mud goes round once: from the little one into the water, with the pop onto him, and with the hug back.
import * as T from 'three';
import { mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { SUDS } from './bath-things.js';
import { frac, rnd } from './numbers.js';
import { BATH } from './times.js';
const { PI, cos, max, min, sin } = Math;

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const AHEAD = V(0, 0, 1);
// Where it sticks: on the little one [x, y, z], how its skin leans there, width and height; on his face plate [x, y] and how much bigger it is there. Never on an eye.
const FACE = 1.56;
const SPOTS = [
  [[-0.1, 0.86, 0.1], [0, 1, 0.25], 0.25, 0.19, [-0.98, 1.84], 0.75],
  [[0.27, 0.8, 0.22], [0.3, 0.8, 0.6], 0.14, 0.13, [1.05, 1.5], 1.1],
  [[-0.31, 0.27, 0.3], [-0.2, 0, 1], 0.12, 0.11, [0.1, 1.98], 1.2],
  [[0.27, 0.23, 0.3], [0.2, -0.1, 1], 0.14, 0.1, [1.02, 0.6], 1.15],
  [[0.45, 0.5, 0.05], [1, 0, 0], 0.17, 0.2, [-1.04, 0.62], 0.85],
  [[-0.45, 0.58, 0], [-1, 0, 0], 0.18, 0.15, [0.8, 0.02], 0.6],
  [[0.02, 0.76, 0.3], [0, 0.3, 1], 0.09, 0.07, [0.0, 1.32], 0.9],
  [[0.1, 0.5, -0.31], [0, 0, -1], 0.24, 0.2, [-0.7, 0.0], 0.55],
  [[-0.03, 0.17, 0.3], [0, -0.2, 1], 0.1, 0.06, [-1.06, 1.2], 1.0],
].map(([on, lean, wide, high, face, big], i) => ({
  on: V(...on),
  turn: new T.Quaternion().setFromUnitVectors(AHEAD, V(...lean).normalize()),
  wide,
  high,
  face: V(face[0], face[1], FACE),
  big,
  off: BATH.wash + 0.14 * i,
  hit: BATH.pop + 0.1 + 0.02 * (i % 4),
  back: BATH.hug + 0.03 + 0.045 * i,
}));
// Only for the length of one call.
const m = new T.Matrix4(),
  body = new T.Matrix4(),
  bodyTurn = new T.Quaternion(),
  hoodTurn = new T.Quaternion(),
  q = new T.Quaternion(),
  scale = V(),
  here = V(),
  there = V(),
  size = V();
const CLEAN = new T.Color('#ff9136'),
  DIRTY = new T.Color('#6d4120'),
  tint = new T.Color();

function layMud({ me: { bath }, at }, { mud: u, at: c, r, small }) {
  bath.kids.getMatrixAt(0, body);
  body.decompose(here, bodyTurn, scale);
  hoodTurn.setFromRotationMatrix(at.hood);
  SPOTS.forEach((s, i) => {
    const off = tween(u, s.off, s.off + 0.45),
      hit = min(1, max(0, (u - BATH.pop) / (s.hit - BATH.pop))),
      back = tween(u, s.back, s.back + 0.12),
      ball = off * (1 - hit),
      k = small;
    here.copy(s.on).applyMatrix4(body);
    q.copy(bodyTurn).multiply(s.turn);
    if (off > 0 && back < 1) {
      // In the water it swims round, the heavy spots lower.
      const a = i * 2.4 + u * 2.6,
        y = 0.75 * cos(i * 1.7 + u * 1.3),
        out = r * 0.72 * Math.sqrt(1 - 0.75 * y * y);
      there.set(c[0] + cos(a) * out, c[1] + y * r * 0.72, c[2] + sin(a) * out);
      here.lerp(there, off);
      there.copy(s.face).applyMatrix4(at.hood);
      if (hit > 0) here.lerp(there, hit).y += 0.5 * sin(PI * hit);
      here.lerp(there.copy(s.on).applyMatrix4(body), back);
      if (hit > 0) q.slerp(hoodTurn, hit * (1 - back));
    }
    const wide = k * mix(s.wide, s.wide * s.big, hit * (1 - back)),
      high = k * mix(s.high, s.high * s.big, hit * (1 - back)),
      round = 0.7 * k * s.wide;
    size.set(mix(wide, round, ball), mix(high, round, ball), mix(0.055 * k, round, ball));
    bath.mud.setMatrixAt(i, m.compose(here, q, size));
  });
  bath.mud.instanceMatrix.needsUpdate = true;
}
// A few small bubbles swim with it; with the pop all of them spray out and go one after the other.
function laySuds({ me: { bath } }, { mud: u, at: c, r }) {
  const t = u - BATH.pop,
    shown = tween(u, BATH.over[1], BATH.over[1] + 0.4);
  q.identity();
  for (let i = 0; i < SUDS; i++) {
    const a = i * 2.4 + u * 1.1,
      f = frac(u * (0.3 + 0.2 * rnd(i)) + rnd(i, 3)),
      last = 0.35 + 0.75 * rnd(i, 4),
      out = t < 0 ? r * 0.8 * sin(PI * f) * (0.5 + 0.5 * rnd(i, 2)) : r * (0.8 + 1.1 * (1 - Math.exp(-3 * t))),
      b = i * 2.4 + BATH.pop * 1.1,
      big = (0.07 + 0.09 * rnd(i, 1)) * (t < 0 ? shown * min(1, f * 6, (1 - f) * 6) : t < last ? 1.25 : 0);
    if (t < 0) here.set(c[0] + cos(a) * out, c[1] + (1.5 * f - 0.75) * r, c[2] + sin(a) * out);
    else here.set(c[0] + cos(b) * out * 0.8, c[1] + (rnd(i, 5) - 0.4) * out + 0.9 * t, c[2] + sin(b) * out * 0.8);
    bath.suds.setMatrixAt(i, m.compose(here, q, size.setScalar(max(1e-4, big))));
  }
  bath.suds.visible = u > BATH.over[1] && t < 1.1;
  bath.suds.instanceMatrix.needsUpdate = true;
}
export function layBath(him) {
  const { P, me } = him,
    { kids, mud, suds } = me.bath,
    { bath } = P,
    on = !!bath && P.burst < 0;
  if (on !== him.bathing) {
    him.bathing = on;
    me.slime.material.color.set(on ? '#cfeaf2' : '#4fd010'); // in his throat too it has become clear
  }
  mud.visible = on;
  if (!on) {
    kids.visible = suds.visible = false;
    return;
  }
  tint.copy(DIRTY).lerp(CLEAN, bath.wash);
  kids.geometry.attributes.aTint.setXYZ(0, tint.r, tint.g, tint.b);
  kids.geometry.attributes.aTint.needsUpdate = true;
  kids.show(bath.kid);
  layMud(him, bath);
  laySuds(him, bath);
}
