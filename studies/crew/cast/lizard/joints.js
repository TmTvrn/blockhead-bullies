// The pose onto the joints: numbers and springs in, places and angles out. Called twice a picture, once with the new pose and once more when the springs have moved.
// Every part hangs straight on `all`: nothing carries anything, so everything is placed here. bodyQ/bodyAt and headQ/headAt say how his body and his head stand.
import * as T from 'three';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { Farthest, WAYS, lowPoint } from '../../kit/hull.js';
import { placeCable, placeDrum, placePlunger } from './plunger.js';
import { fly } from './burst.js';
import { placeTail } from './coil.js';
import { placeFeet, placeLegs, staysOnFeet } from './legs.js';
import { BODY, DRUM, EYE, HIP, LEG, NECK } from './model.js';
import { inHead } from './spaces.js';
const { max, min, sin } = Math,
  V = () => new T.Vector3();
// Only for the length of one call.
const e = new T.Euler(0, 0, 0, 'YXZ'),
  neck = V(),
  eye = V(),
  v = V(),
  M = new T.Matrix4();

/** The corners of every piece, for the floor: the outermost points in 386 directions. */
export function cornersOf(me) {
  const J = me.joints,
    corners = {};
  for (const n in J) {
    if (n === 'all') continue;
    const far = new Farthest(WAYS, true);
    for (const m of [...J[n].children, ...(n === 'plug' ? me.cup.children : [])]) {
      if (!m.isMesh || m.name === 'face' || m.name === 'wraps') continue;
      m.updateMatrix();
      far.addMesh(m, m.parent === me.cup ? M.multiplyMatrices(me.cup.matrix, m.matrix) : m.matrix);
    }
    corners[n] = far.corners();
  }
  return corners;
}

export function apply(him) {
  const { P, J, me } = him;
  J.all.position.y = P.hop;
  J.all.rotation.y = P.turn;
  placeBody(him);
  placePlunger(him);
  placeDrum(him);
  placeKid(him);
  for (const f of P.fl) {
    if (f.n === 'plug') me.cup.scale.set(1, 1, 1);
    fly(him, f);
  }
  placeCable(him);
  glow(me.seams, P.seam);
  placeTail(him);
}

function placeBody(him) {
  const { P, G, J, corners, bodyQ, headQ, bodyAt, headAt } = him,
    { t } = P,
    s = P.shake * P.calm;
  bodyQ.setFromEuler(
    e.set(
      P.rx + G.rx.x + 0.014 * s * sin(t * 97),
      P.ry + 0.014 * s * sin(t * 71),
      P.rz + G.rz.x + 0.02 * s * sin(t * 83),
    ),
  );
  headQ
    .setFromEuler(
      e.set(P.hx + G.hx.x + 0.012 * s * sin(t * 113), P.hy + G.hy.x, P.hz + G.hz.x + 0.014 * s * sin(t * 89)),
    )
    .premultiply(bodyQ);
  bodyAt.set(P.x, BODY[1] + P.y + G.y.x, BODY[2] + P.z);
  neck.set(...NECK).applyQuaternion(bodyQ);
  // How high he has to be for the floor.
  let low = min(lowPoint(corners.body, bodyQ, 0), lowPoint(corners.head, headQ) + neck.y);
  for (const side of [-1, 1])
    low = min(low, v.set(side * (HIP[0] + 0.12), HIP[1], HIP[2]).applyQuaternion(bodyQ).y - 0.36 * LEG); // the hinges of his legs lie on the floor before he does
  const ground = -P.hop - low + 0.005;
  bodyAt.y = mix(max(bodyAt.y, ground), ground + max(0, P.y), P.sit);
  headAt.copy(neck).add(bodyAt);
  // Hung on his own plunger: the cable eye goes where the plunger is, and all of him with it.
  if (P.hook > 0) {
    inHead(him, eye, ...EYE);
    bodyAt.add(v.set(P.px, P.py, P.pz).sub(eye).multiplyScalar(P.hook));
    bodyAt.y += max(0, ground - bodyAt.y);
  }
  placeFeet(him);
  staysOnFeet(him);
  bodyAt.y = max(bodyAt.y, ground);
  headAt.copy(neck).add(bodyAt);
  placeLegs(him);
  J.body.position.copy(bodyAt);
  J.body.quaternion.copy(bodyQ);
  J.head.position.copy(headAt);
  J.head.quaternion.copy(headQ);
  inHead(him, J.pin.position, 1.26, DRUM[1], DRUM[2]);
  J.pin.quaternion.copy(headQ);
}
// The little one and its well, only in Helps.
function placeKid({ P, J: { well, kid } }) {
  well.visible = kid.visible = !!P.well;
  if (!P.well) return;
  well.position.set(P.wx, 0, P.wz);
  kid.position.set(P.kx, P.ky, P.kz);
  kid.quaternion.setFromEuler(e.set(P.ka, P.kb, P.kc));
}
// Light through his seams.
function glow(seams, bright) {
  for (const m of seams) {
    m.visible = bright > 0.02;
    m.material.color.setRGB(1.7 * bright, 0.62 * bright * bright, 0.06 * bright);
  }
}
export function showFace({ me, P, live, asked }) {
  const { face } = me,
    { F } = P,
    flash = clamp01(asked.flash ?? 0),
    lit = me.paint?.shared?.uFlash;
  face.express(F.mood, F.k ?? 1);
  face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
  face.brow = F.brow;
  face.glow = F.glow;
  face.flash = flash;
  face.reduce = !!asked.reduce;
  if (lit) lit.value = flash * (asked.reduce ? 0.02 : 0.1);
  live.dizzy = P.dizzy;
}
