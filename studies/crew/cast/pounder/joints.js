// From the numbers of the pose to where every part of him stands. Legs, big arm and little arm are chains of two bones.
import { clamp01, ease } from '../../../../game/src/core/math.js';
import { bigArm } from './big-arm.js';
import { body } from './body.js';
import { burst } from './burst.js';
import { littleArm } from './little-arm.js';
import { PEG } from './model.js';
import { FX, HOLE } from './numbers.js';
const { max, min } = Math;
function props({ J, P }) {
  J.bench.visible = J.peg.visible = !!P.bench;
  J.bench.position.set(PEG[0] + P.jx, P.jy, PEG[2] + P.jz);
  J.bench.rotation.set(0, P.ja, 0);
  J.peg.position.set(PEG[0] + P.jx, 1.1 - P.peg + P.jy, PEG[2] + P.jz);
  J.peg.rotation.set(0, P.ja, 0);
}
// The hole he has made: broken floor stands up round the fist as long as it is stuck, and settles when it is out.
function hole({ J, P }) {
  const h = P.name === 'strike' ? ease((P.s - 0.23) / 0.07) : P.name === 'recover' ? 1 - ease((P.s - 5.28) / 1.1) : 0;
  J.hole.visible = h > 0.01;
  J.hole.position.set(FX, 0, HOLE);
  J.hole.scale.set(0.75 + 0.25 * h, max(0.01, h), 0.75 + 0.25 * h);
  J.hole.rotation.set(0, 0, 0);
}
export function look(F, P) {
  F.look?.(max(-1, min(1, P.look)), max(-1, min(1, P.up)));
  F.brow = P.brow;
  F.glow = P.glow;
}
function face({ me, P, asked }) {
  const { face: F } = me,
    flash = clamp01(asked.flash ?? 0),
    paint = me.paint?.shared?.uFlash;
  if (F) {
    F.express(P.mood);
    look(F, P);
    F.flash = flash;
    F.reduce = !!asked.reduce;
  }
  if (paint) paint.value = flash * (asked.reduce ? 0.02 : 0.1);
}
// What swings on from this picture to the next: elbows, knees, and how far the hand is pushed aside.
function keep(him) {
  const { bent, shove } = him;
  for (const n in bent) {
    const h = bent[n];
    h.now.copy(h.next);
    h.v = h.nv;
  }
  shove.now.copy(shove.next);
  if (!Number.isFinite(shove.now.lengthSq())) shove.now.set(0, 0, 0);
  him.cut = false;
}

// dt = how long after the last picture.
export function apply(him, dt = 0) {
  const { J, G, P, live } = him;
  him.past = dt;
  J.key.rotation.z = him.turn + G.key.x;
  body(him);
  bigArm(him);
  littleArm(him);
  props(him);
  if (P.br >= 0) burst(him, P.br);
  hole(him);
  J.all.rotation.set(0, 0, 0);
  J.all.position.set(0, 0, 0);
  live.dizzy = P.dizzy;
  face(him);
  keep(him);
}
