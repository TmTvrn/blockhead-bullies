// The pose onto the joints: numbers and springs in, places and angles out. Called twice a picture, once with the new pose and once more when the springs have moved.
// Wheels turn by `drive` (how far he has gone) and the drum by `dr` (how far it has rolled); both slip only in the joke.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { matrixIn } from '../../kit/joints.js';
import { clock } from '../../kit/stuff.js';
import { fly } from './flying.js';
import { placeFork, placeLostDrum } from './fork.js';
import { RW, SHUT, WHEELX } from './model.js';
import { LOST, R } from './numbers.js';
import { paintFloor, placePath, throwDrops } from './paint.js';
const { abs, cos, max, min, sin } = Math,
  // Only for the length of one call.
  M = new T.Matrix4(),
  at = new T.Vector3();

export function apply(him) {
  const { P, G, J, homes, live } = him;
  clock.value = P.t;
  for (const n in homes) {
    J[n].position.copy(homes[n]);
    J[n].quaternion.identity();
  }
  J.car.position.set(him.carHome.x + P.x, 0, him.carHome.z + P.z);
  J.car.rotation.set(0, P.ry, 0);
  const lifted = placeWheels(him);
  placeBody(him, lifted);
  J.tray.position.z += 2.62 * P.out;
  him.me.slop.set(P.level, G.slop2.x, G.slop.x);
  const cap = max(-0.11, min(1.03, P.cap + G.cap.x * 0.5 * (1 - P.capHeld)));
  J.drum.position.copy(placeFork(him, cap));
  J.cap.rotation.set(cap * SHUT, 0, 0);
  J.stack.position.y += max(0, P.pop) * 0.55;
  J.stack.rotation.set(P.nodd + G.nod.x, 0, -P.lean + G.lean.x);
  placeDrum(him);
  paintFloor(him);
  throwDrops(him);
  placePath(him);
  showCracks(him);
  live.smoke = P.smoke;
  live.side = P.side;
  live.dizzy = P.dizzy;
  live.whirl = P.whirl;
  showFace(him);
}
// When he teeters, the whole axle tips over the wheel that stays down; a jolt throws both up. Gives back how far that lifts him.
function placeWheels({ P, gone, sides }) {
  const { tip } = P,
    lifted = WHEELX * abs(sin(tip)) + P.kick,
    a = P.splay - 1.2 * P.flop, // how far they lie outwards
    up = abs(a) > 0.001 ? RW * cos(a) + 0.45 * abs(sin(a)) : RW;
  for (const { s, wheel, slip } of sides) {
    wheel.rotation.set((gone + P.drive - s * P.ry * WHEELX * P.steer) / RW + P[slip], 0, -s * a + tip, 'ZXY');
    wheel.position.set(
      s * (WHEELX * cos(tip) + 0.42 * max(0, a) + 0.98 * P.flop),
      up + lifted + s * WHEELX * sin(tip),
      0,
    );
  }
  return lifted;
}
function placeBody({ P, G, J: { body }, homes }, lifted) {
  const { t } = P,
    { x, y, z } = homes.body,
    wob = P.shake * P.calm;
  body.position.set(x, y + P.y + lifted + max(-0.12, G.y.x), z + P.bz);
  body.rotation.set(
    P.rx + G.rx.x + 0.011 * wob * sin(t * 97),
    P.by + 0.008 * wob * sin(t * 71),
    P.rz + G.rz.x + 0.012 * wob * sin(t * 83),
  );
}
const byName = (a, b) => (a.n < 'pin' ? 0 : 1) - (b.n < 'pin' ? 0 : 1);
// The drum at the end of the fork, or on its own; what flies; and the sponge, which has to know how far below its axle the floor is.
function placeDrum(him) {
  const { P, J, gone, homes } = him,
    { drum, body } = J;
  let floorAt = drum.position.y,
    spin = (gone + P.dr) / R;
  drum.rotation.set(0, P.turn, P.tilt, 'YZX');
  if (P.dip > 0.01) floorAt = mix(9, floorAt - (body.position.y + homes.tray.y + 0.12), P.dip);
  if (P.lost) {
    const { k, dist } = P.lost;
    placeLostDrum(him, k, LOST, ease(k * 2.5));
    spin = (gone + dist) / R;
    floorAt = R - 0.03;
  }
  if (P.fl.length > 1) P.fl.sort(byName); // arms before the pins that hang on them
  for (const f of P.fl) fly(him, f);
  if (P.dead) {
    const { y } = at.setFromMatrixPosition(matrixIn(J.all, drum, M));
    floorAt = y < R + 0.1 ? y : 9;
  }
  J.discs.rotation.x = spin;
  him.me.drum.set({
    spin,
    floor: floorAt,
    swell: P.swell,
    twist: P.twist,
    wet: P.wet,
    t: P.t,
    shiver: P.shiver,
    slope: P.lost || P.dead ? 0 : sin(P.tilt),
  });
}
function showCracks({ P: { crack, t }, me: { cracks } }) {
  cracks.visible = crack > 0.02;
  if (!cracks.visible) return;
  cracks.set(crack);
  const k = (0.45 + 0.75 * crack) * (0.85 + 0.2 * sin(t * 51));
  cracks.material.color.setRGB(0.7 * k, 2.0 * k, 0.1 * k);
}
function showFace({ me, P: { F }, asked }) {
  const { face } = me,
    flash = clamp01(asked.flash ?? 0),
    lit = me.paint?.shared?.uFlash;
  face.express(F.mood, F.k);
  face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
  face.brow = F.brow;
  face.glow = F.glow;
  face.flash = flash;
  face.reduce = !!asked.reduce;
  if (lit) lit.value = flash * (asked.reduce ? 0.02 : 0.1);
}
