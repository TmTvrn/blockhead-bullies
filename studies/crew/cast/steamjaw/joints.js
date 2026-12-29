// Puts the pose and the springs onto his joints. Brick and jaw turn on one hinge line, the jaw stops at the floor and lifts the brick from there on.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { bendLegs, hangPistons, placeHips, pullDown, standBoots } from './legs.js';
import { BODY } from './model.js';
import { flyAll } from './pieces.js';
import { placeBolt, placeCrumb } from './snacks.js';
import { placeTug } from './tug.js';
const { abs, exp, max, min, sin } = Math;

export function apply(him) {
  const { J, P, home } = him;
  for (const { j, at } of home) {
    j.position.copy(at);
    j.quaternion.identity();
  }
  J.all.position.y = P.hop;
  J.all.rotation.y = P.turn;
  openMouth(him);
  closeOnFloor(him);
  if (P.off) J.lower.rotation.set(0, P.cx * 0.25, him.mouth.roll); // the jaw leaves him as crooked as it hung
  standBoots(him);
  placeHips(him);
  pullDown(him);
  closeOnFloor(him);
  placeHips(him); // the legs may have pulled him down
  bendLegs(him);
  hangPistons(him);
  topHim(him);
  flyAll(him);
  J.baby.visible = false; // he sleeps in there no more, see tug.js; still on the sheet with the paint
  placeBolt(him);
  placeTug(him);
  placeCrumb(him);
  blowRing(him);
  showFace(him);
}

// ---- brick and jaw. him.mouth = how far each is open now, and what of that no floor changes
// How far these corners of the brick or the jaw reach below his body's joint; never less than 0. Written out in plain numbers, because it is asked up to forty times for one picture; the sums are those of Vector3.applyQuaternion.
function lowest(points, j, body) {
  const { x: ax, y: ay, z: az, w: aw } = j.quaternion,
    { x: px, y: py, z: pz } = j.position,
    { x: bx, y: by, z: bz, w: bw } = body.quaternion;
  let low = 0;
  for (const p of points) {
    let tx = 2 * (ay * p.z - az * p.y),
      ty = 2 * (az * p.x - ax * p.z),
      tz = 2 * (ax * p.y - ay * p.x);
    const x = p.x + aw * tx + ay * tz - az * ty + px,
      y = p.y + aw * ty + az * tx - ax * tz + py,
      z = p.z + aw * tz + ax * ty - ay * tx + pz;
    tx = 2 * (by * z - bz * y);
    ty = 2 * (bz * x - bx * z);
    tz = 2 * (bx * y - by * x);
    low = min(low, y + bw * ty + bz * tx - bx * tz);
  }
  return low;
}
function jawAt({ J, P, mouth, corners }, open) {
  J.lower.rotation.set(open, P.cx * 0.25, mouth.roll);
  return lowest(corners.lower, J.lower, J.body);
}
function openMouth(him) {
  const { J, G, P, hinge, mouth, corners } = him,
    { t } = P,
    { body, upper, lower } = J,
    wob = P.shake * P.calm,
    puff = (k) => 1 + 0.06 * (1 - exp(-k / 0.05)), // cast metal: never more than 6 percent
    swell = max(0, P.press - 0.35) * (1 - P.dead);
  let up = -P.gape * (1 - P.share) + P.nod + G.nod.x,
    lo = P.gape * P.share + G.low.x;
  // They never shut further than shut.
  if (!P.off && lo - up < 0) {
    const c = (up - lo) / 2;
    up -= c;
    lo += c;
  }
  if (P.off) lo = 0;
  mouth.up = up;
  mouth.lo = lo;
  mouth.jig = 0.006 * wob * sin(t * 91);
  mouth.roll = P.cr - P.loose * (G.loose.x + 0.035 * P.rat * sin(t * 57));
  body.rotation.set(
    P.rx + G.rx.x + 0.016 * wob * sin(t * 97),
    P.ry + 0.014 * wob * sin(t * 71),
    P.rz + G.rz.x + 0.02 * wob * sin(t * 83),
  );
  upper.scale.set(puff(0.04 * swell + 0.06 * P.fat), puff(0.05 * P.fat), puff(0.02 * swell + 0.06 * P.fat));
  upper.rotation.set(up + mouth.jig, 0, 0);
  lower.position.set(hinge.x + P.cx * 0.35, hinge.y - P.cy - 1.2 * abs(P.loose) * max(-0.1, G.loose.x), hinge.z);
  // The floor holds him up: first the brick (when he sits, all of him rests on it), then the jaw (closeOnFloor).
  let floor = -P.hop - lowest(corners.upper, upper, body);
  if (!P.off) floor = max(floor, -P.hop - jawAt(him, min(lo, 0)));
  mouth.floor = floor;
  const y = BODY[1] + P.y + max(-0.1, G.y.x);
  body.position.set(P.x, mix(max(y, floor + 0.01), floor + max(0, P.y), P.sit), BODY[2] + P.z);
}
// The jaw opens only as far as the floor lets it and lifts the brick from there on.
function closeOnFloor(him) {
  const { J, P, mouth, corners } = him,
    { body, upper } = J,
    { lo } = mouth,
    room = -P.hop - body.position.y;
  if (!P.off && jawAt(him, lo) < room) {
    let a = min(lo, 0),
      b = lo;
    for (let n = 0; n < 9; n++) {
      const c = (a + b) / 2;
      if (jawAt(him, c) < room) b = c;
      else a = c;
    }
    jawAt(him, a);
    mouth.up -= min(0.5, (lo - a) * (1 - P.sit));
    mouth.lo = a;
    upper.rotation.x = mouth.up + mouth.jig;
  }
  mouth.floor = max(mouth.floor, -P.hop - lowest(corners.upper, upper, body));
  body.position.y = max(body.position.y, mouth.floor);
}

// ---- cap, key and light
// Pressure shows: the cap rides up on its hot neck and hops like the lid of a pot.
function topHim({ J, G, P, lights, roofY }) {
  const { t } = P,
    heat = P.heat * (0.85 + 0.15 * sin(t * 43)),
    pot = max(0, P.press - 0.12),
    rattle = max(0, P.press - 0.55) * P.calm,
    lid = max(0, P.lid + G.lid.x);
  J.roof.position.y = roofY + max(0, min(0.34, 0.24 * pot + 0.05 * rattle * sin(t * 61) + G.roof.x)) + 0.1 * P.lift;
  J.roof.position.y += 0.26 * lid;
  J.roof.rotation.set(
    0.035 * rattle * sin(t * 53) - 0.09 * lid,
    0,
    0.04 * rattle * sin(t * 47 + 1) + 0.06 * lid * sin(t * 27 + 1),
  );
  J.key.rotation.z = clickKey(t, { every: 1.4 }) + P.key;
  glow(lights.throat, 0.05 + 0.25 * pot * (P.dead ? 0 : 1) + 0.8 * heat);
  lights.cracks.visible = P.crack > 0.02;
  if (lights.cracks.visible) glow(lights.cracks, P.crack * (0.8 + 0.3 * sin(t * 51)));
}
const glow = (mesh, k) => mesh.material.color.setRGB(2.1 * k, 0.62 * k * (0.6 + 0.6 * min(1, k)), 0.03 * k);

function blowRing({ me, P }) {
  const { mesh } = me.ring;
  me.ring.set(P.ring, P.ringR);
  mesh.position.set(P.ringX, P.ringY, P.ringZ);
  mesh.rotation.set(-0.2, -0.3 * ease(P.ring * 2), 0);
}
function showFace({ me, live, asked, P }) {
  const { face } = me,
    { F } = P,
    flash = clamp01(asked.flash ?? 0),
    white = me.paint?.shared?.uFlash;
  live.valve = P.valve;
  live.side = P.side;
  live.dizzy = P.dizzy;
  face.express(F.mood);
  face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
  face.brow = F.brow;
  face.glow = F.glow;
  face.flash = flash;
  face.reduce = !!asked.reduce;
  if (white) white.value = flash * (asked.reduce ? 0.02 : 0.1);
}
