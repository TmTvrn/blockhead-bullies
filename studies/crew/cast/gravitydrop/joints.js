// Turns the pose and the springs into joints: from the boots up, then down the chain again.
import * as T from 'three';
import { clamp01, clampSym } from '../../../../game/src/core/math.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { cornersOf } from '../../kit/hull.js';
import { clock } from '../../kit/stuff.js';
import { fallsApart } from './burst.js';
import { layChain } from './chain.js';
import { putNut } from './extras.js';
import { helping } from './helps.js';
import { standUp } from './legs.js';
import { HIP, WAIST } from './model.js';
import { HALF } from './pose.js';
import { V } from './tools.js';
import { hangUp } from './trays.js';
const { PI, cos, sin } = Math;

const SKIP = new Set(['cracks', 'face', 'chain']);
// The outermost points of everything that can lie on the floor.
export function cornersOfAll(J) {
  const corners = {};
  for (const n of [
    'hips',
    'nut',
    ...HALF.flatMap((o) => [o.arm, o.wheel, o.leg, o.rod, o.boot, o.hook, o.tray, o.gem]),
  ])
    corners[n] = cornersOf(J, [n], SKIP);
  corners.body = cornersOf(J, ['body', 'key'], SKIP);
  for (let i = 0; i < 12; i++) corners.body.push(V(0.86 * cos((i * PI) / 6), 1.42 + 0.86 * sin((i * PI) / 6), -2.2)); // the key sweeps this circle
  for (let i = 0; i < 16; i++) corners.body.push(V(0.62 * cos((i * PI) / 8), -0.1, 0.62 * sin((i * PI) / 8))); // the rim of his waist, which he stands on when he lies about
  return corners;
}

const e = new T.Euler(),
  block = new T.Matrix4(),
  ONE = V(1, 1, 1); // only for the length of one call

export function apply(him) {
  const { P, J, me, springs, strands } = him,
    { t } = P,
    { body } = J,
    shaken = P.shake * P.calm,
    rx = P.rx + springs.rx.x + 0.014 * shaken * sin(t * 97),
    rz = P.rz + springs.rz.x + 0.02 * shaken * sin(t * 83),
    ry = P.ry + 0.012 * shaken * sin(t * 71);
  for (const n in J) J[n].scale.setScalar(1);
  J.all.rotation.y = P.turn;
  standUp(him, rx, ry, rz);
  // The red block on its waist.
  body.quaternion.setFromEuler(e.set(rx, ry, rz, 'YXZ'));
  body.position
    .set(0, WAIST - HIP[1], 0)
    .applyQuaternion(J.hips.quaternion)
    .add(J.hips.position);
  block.compose(body.position, body.quaternion, ONE);
  const turning = P.d + springs.d.x * (P.S.bare || P.S.off1 ? 0 : 1);
  hangUp(him, block, turning);
  me.chain.visible = true;
  layChain(me.chain, block, turning, strands, P.S.scatter);
  J.key.rotation.z = clickKey(t, { every: 1.4 }) + P.key;
  putNut(him);
  helping(him);
  const { cracks } = me.lights;
  cracks.visible = P.crack > 0.02;
  if (cracks.visible) {
    const k = P.crack * (0.8 + 0.3 * sin(t * 51));
    cracks.material.color.setRGB(2.1 * k, 0.9 * k * k, 0.05 * k);
  }
  fallsApart(him);
  him.live.dizzy = P.dizzy;
  clock.value = t;
  wear(him);
}
// The face, and the flash of a blow.
function wear({ P: { F }, me, asked }) {
  const { face } = me,
    flash = clamp01(asked.flash ?? 0),
    glow = me.paint?.shared?.uFlash;
  face.express(F.mood);
  face.look?.(clampSym(F.look, 1), clampSym(F.up, 1));
  face.brow = F.brow;
  face.glow = F.glow;
  face.flash = flash;
  face.reduce = !!asked.reduce;
  if (glow) glow.value = flash * (asked.reduce ? 0.02 : 0.1);
}
