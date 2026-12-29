// Plunger, cable and drum. The plunger sits in its dock, pokes out, dangles, sticks to the floor or to his own face; the cable runs to it from the drum through the eye in his chin.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
import { DEEP, DRUM, EYE, FACE, RIM, STEM } from './model.js';
import { inHead } from './spaces.js';
import { PITCH, TURNS, WIRE, WRAP, wrapX } from './tail.js';
const { PI, cos, max, min, sin, sqrt } = Math,
  V = () => new T.Vector3();
// Only for the length of one call; placeCable uses the cable eye that placePlunger has found.
const e = new T.Euler(0, 0, 0, 'YXZ'),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  eye = V(),
  at = V(),
  a = V(),
  b = V(),
  u = V(),
  v = V(),
  end = V(), // where the cable begins at the plunger. Its own: mess() needs a, b, u and v for itself
  AHEAD = new T.Vector3(0, 0, 1),
  UP = new T.Vector3(0, 1, 0),
  ACROSS = new T.Vector3(1, 0, 0);
// The lip and the wall of the cup, for the floor: [radius, how far up the cup].
const CUP = [
  [RIM, 0.15],
  [RIM, 0.38],
  [0.71, 0.41],
  [0.6, DEEP],
];

export function placePlunger(him) {
  const { P, G, J, me, headQ } = him,
    squash = 1 + G.cup.x * P.calm + P.sq,
    Q = q.setFromAxisAngle(ACROSS, G.swing.x * 0.12).premultiply(headQ);
  inHead(him, eye, EYE[0], EYE[1], EYE[2]);
  at.set(0, 0, 0.1 + P.poke)
    .applyQuaternion(headQ)
    .add(eye);
  if (P.hang > 0.001) {
    const l = 0.25 + P.hangL;
    b.set(sin(G.sway.x + P.swx) * l, -cos(G.sway.x) * l, 0.18 + sin(G.swing.x + P.swz) * l).add(eye);
    q2.setFromUnitVectors(AHEAD, v.subVectors(b, eye).normalize());
    at.lerp(b, P.hang);
    Q.slerp(q2, P.hang);
  }
  if (P.out > 0) {
    q2.setFromEuler(e.set(P.pa, P.pb, 0));
    at.lerp(b.set(P.px, P.py, P.pz), P.out);
    Q.slerp(q2, P.out);
  }
  if (P.stuck > 0) {
    inHead(him, b, P.fx, P.fy, FACE[2] + STEM + DEEP * squash - 0.01);
    q2.setFromEuler(e.set(PI + P.fa, P.fb, 0)).premultiply(headQ);
    at.lerp(b, P.stuck);
    Q.slerp(q2, P.stuck);
  }
  const wide = min(1.16, 1 / sqrt(max(0.3, squash)));
  me.cup.scale.set(wide, wide, max(0.35, squash));
  at.y = max(at.y, -lowest(Q, me.cup.scale) - P.hop + 0.01);
  J.plug.quaternion.copy(Q);
  J.plug.position.copy(at);
}
// Never through the floor: the lip of the cup, squashed as it is, and the stem.
function lowest(turn, { x: wide, z: long }) {
  const up = v.copy(AHEAD).applyQuaternion(turn).y,
    tilt = sqrt(max(0, 1 - up * up));
  let l = min(-0.18 * tilt - 0.06 * max(0, up), up * STEM - 0.4 * tilt);
  for (const [r, h] of CUP) l = min(l, up * (STEM + h * long) - r * wide * tilt);
  return l;
}

// ---- the drum in his chin. Without its pin it hangs in the other bearing alone (P.droop, radians).
function inDrum(him, out, x, y, z) {
  const c = cos(him.P.droop),
    s = sin(him.P.droop);
  return inHead(him, out, DRUM[0] - 1.1 + (x + 1.1) * c + y * s, DRUM[1] - (x + 1.1) * s + y * c, DRUM[2] + z);
}
export function placeDrum(him) {
  const { P, J, me, headQ } = him,
    { drum } = J;
  inDrum(him, drum.position, 0, 0, 0);
  drum.quaternion.copy(headQ);
  if (P.droop) drum.quaternion.multiply(q2.setFromAxisAngle(AHEAD, -P.droop));
  if (!P.off) {
    const turns = wind(him);
    me.wrap.keep(turns);
    drum.quaternion.multiply(q2.setFromAxisAngle(ACROSS, OFF - 2 * PI * turns + P.dspin));
  } else if (P.off > 1) rollAway(him);
}
// ---- the cable while the drum is in its place: the first rings lie on the drum, then it leaves on a tangent, goes through the eye along its bore, and from there to the plunger.
const OFF = 0.74, // the angle at which it leaves the drum
  ON = 7, // rings on the drum
  FREE = 16, // the first ring beyond the eye
  sinOff = sin(OFF),
  cosOff = cos(OFF);
/** Gives back how many turns are left on the drum. */
function wind(him) {
  const { P, headQ, cable } = him,
    n = cable.length;
  // What hangs out is no longer on the drum. The part beyond the eye does not depend on the turns, so it comes first.
  let out = 0;
  for (let i = FREE; i < n; i++) {
    const c = cable[i],
      k = (i - FREE + 1) / (n - FREE),
      f = 4 * k * (1 - k);
    c.lerpVectors(eye, at, k);
    c.y -= P.sag * f;
    if (P.wave) {
      const g = P.wave * sin(k * P.waves * 2 * PI - P.wavep) * sin(PI * min(1, k * 1.0));
      c.y += g;
      c.x += 0.6 * g * cos(k * 9 - P.wavep);
    }
    if (P.loop) c.add(v.set(0.15 * f * P.loop, -0.75 * f * P.loop, 1.0 * f * P.loop).applyQuaternion(headQ));
    c.y = max(c.y, P.well ? 0.2 : WIRE - P.hop);
    out += c.distanceTo(i === FREE ? eye : cable[i - 1]);
  }
  const turns = TURNS - 0.05 - out / (2 * PI * WRAP),
    x = wrapX(turns);
  for (let i = 0; i < ON; i++) {
    const h = 0.7 * (1 - i / 6),
      A = OFF - h;
    inDrum(him, cable[i], x - (h / 2 / PI) * PITCH, cos(A) * (WRAP + 0.012), sin(A) * (WRAP + 0.012));
  }
  inDrum(him, a, x, cosOff * WRAP, sinOff * WRAP);
  inDrum(him, u, x, cosOff * WRAP - sinOff * 0.26, sinOff * WRAP + cosOff * 0.26);
  inHead(him, v, EYE[0], EYE[1], EYE[2] - 0.34);
  for (let i = ON; i < FREE; i++) {
    const k = (i - 6) / (FREE - 7),
      f = 1 - k;
    cable[i]
      .copy(a)
      .multiplyScalar(f * f * f)
      .addScaledVector(eye, k * k * k)
      .addScaledVector(u, 3 * f * f * k)
      .addScaledVector(v, 3 * f * k * k);
  }
  return turns;
}
// ---- the way the drum rolls when it has fallen out, and the mess of cable it leaves.
const TRACK = new T.CatmullRomCurve3(
    [
      [0.0, 2.6],
      [-0.5, 3.6],
      [-1.9, 3.9],
      [-3.1, 3.0],
      [-3.5, 1.7],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  ),
  FAR = TRACK.getLength();
function rollAway({ P, J: { drum }, me }) {
  const k = P.run;
  TRACK.getPointAt(min(1, k), a);
  TRACK.getTangentAt(min(1, k), u);
  q2.setFromUnitVectors(AHEAD, u).multiply(q.setFromAxisAngle(ACROSS, (k * FAR) / 0.6));
  drum.position.lerp(v.set(a.x, 0.6 + P.dropY, a.z), P.fall);
  drum.quaternion.slerp(q2, P.fall);
  me.wrap.keep(max(0, TURNS * (1 - k * 1.05)));
}
/** The cable once the drum has gone; and when he has gone on, what lies on the floor stays where it fell. */
export function placeCable({ P, J, me, cable }) {
  if (P.off > 1) {
    end.set(0, 0, 0.05).applyQuaternion(J.plug.quaternion).add(J.plug.position);
    mess(P, cable, end, b.copy(J.drum.position).setY(max(WIRE, J.drum.position.y - 0.5)));
  }
  if (P.away) {
    const { x, z, yaw } = P.away,
      put = (o) => {
        o.applyAxisAngle(UP, yaw);
        o.x += x;
        o.z += z;
      };
    q.setFromAxisAngle(UP, yaw);
    for (const joint of [J.drum, J.plug]) {
      put(joint.position);
      joint.quaternion.premultiply(q);
    }
    cable.forEach(put);
  }
  me.rope.set(cable);
}
// From the plunger in loops along the way the drum rolled, to where it lies.
function mess(P, cable, from, to) {
  const n = cable.length,
    k = P.run;
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1),
      g = s * k * 2 * PI * 6.3,
      m = 0.5 * min(1, s * 8) * min(1, (1 - s) * 8);
    TRACK.getPointAt(min(1, s * max(0.001, k)), a);
    a.lerp(from, 1 - ease(s / 0.14));
    a.x += m * sin(g);
    a.z += m * (1 - cos(g)) * 0.9;
    a.y = max(WIRE, mix(a.y, 0, ease(s * 20))) + 0.07 * (0.5 + 0.5 * sin(g * 1.61)) * m * 2;
    if (s > 0.93) a.lerp(to, ease((s - 0.93) / 0.07));
    if (P.fly > 0) {
      u.lerpVectors(from, to, s);
      u.y -= 1.2 * (1 - P.fly) * sin(PI * s);
      a.lerp(u, P.fly);
    }
    a.y = max(WIRE, a.y);
    cable[i].copy(a);
  }
}
