// The pose onto the joints: numbers and springs in, places and angles out. World = the space of `all`. Called twice a picture, once with the new pose and once more when the springs have moved.
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { broken, pins } from './broken.js';
import { light, rings } from './glow.js';
import { arm, blockLow, hang, lowest, reach, setHub, shoe, shoeLow, show } from './limbs.js';
import { thing } from './loot.js';
import { ANKLE, SHOULDER, THINGS } from './model.js';
import { E, FAR, NAMES, Q, V, sides } from './numbers.js';
import { shards } from './shards.js';
const { PI, max, min, round, sin } = Math;

// Only for the length of one call.
const e = E(),
  v = V(),
  w = V(),
  q = Q(),
  q2 = Q(),
  goal = [V(), V()], // where the ankles want to be, and how the shoes stand there
  feet = [Q(), Q()];

export function apply(him) {
  const { P, J, me } = him;
  placeHub(him);
  for (let round = 0; round < 4 && holdBack(him); round++) lift(him);
  hold(him);
  J.hub.position.copy(him.hub);
  J.hub.quaternion.copy(him.hubQ);
  turnKey(him);
  J.lever.rotation.x = P.lever + him.loose * him.G.lever.x;
  for (let i = 0; i < 2; i++) if (!i || !P.free) placeArm(him, i);
  if (P.free) broken(him);
  pins(him);
  if (P.burst !== null) shards(him, P.burst);
  for (let i = 0; i < THINGS.length; i++) thing(him, i, P.loot[i]);
  light(him, P.t);
  show(him, 'crate', P.crate);
  if (P.crate) J.crate.position.set(P.crate[0], 0, P.crate[1]);
  me.grass.visible = !!P.grass;
  if (P.grass) me.grass.position.set(P.grass[0], 0, P.grass[1]);
  rings(him, P.t);
  him.live.dizzy = P.dizzy;
  showFace(him);
}

// The block never sinks below the floor.
function lift(him) {
  setHub(him);
  hang(him);
  const under = blockLow(him);
  if (under >= 0) return;
  him.hub.y -= under;
  setHub(him);
  hang(him);
}
function placeHub(him) {
  const { P, G, loose: k } = him,
    { t } = P,
    trembles = P.buzz * P.calm;
  him.hub.set(P.hx + 0.012 * trembles * sin(t * 97), P.hy + k * G.hy.x + 0.014 * trembles * sin(t * 83), P.hz);
  him.hubQ.setFromEuler(e.set(P.rx + k * G.rx.x, P.ry, P.rz + k * G.rz.x + 0.006 * trembles * sin(t * 89)));
  lift(him);
}
// Where the ankles want to be; planted ones pull him down when he asks too much. True: he was moved, look again.
function holdBack(him) {
  const { P, hub } = him;
  let moved = false;
  for (let i = 0; i < 2; i++) {
    if (i && P.free) continue;
    const s = sides[i],
      loose = P['l' + i],
      y = P['y' + i],
      air = clamp01(P['air' + i]),
      to = goal[i];
    q.setFromEuler(e.set(P['p' + i], P['q' + i], P['r' + i]));
    to.set(0, ANKLE, 0).applyQuaternion(q);
    to.x = to.x * (1 - air) + s * P['w' + i];
    to.z = to.z * (1 - air) + P['z' + i];
    to.y = mix(to.y - lowest(q) + y, y + ANKLE, max(loose, air));
    feet[i].copy(q);
    if (loose > 0.5) continue;
    const give = max(0, y - 0.02) * 2.5 + loose * 4; // the higher the sole, the less it holds him
    w.set(s * SHOULDER, 0, 0).applyMatrix4(him.fromHub);
    const d = w.distanceTo(to),
      o = d - FAR + 0.01 - give;
    if (o > 0) {
      v.subVectors(to, w).multiplyScalar(o / d);
      hub.x += v.x * 0.5;
      hub.z += v.z * 0.5;
      hub.y += v.y * 1.05;
      moved = true;
    }
  }
  return moved;
}
// A shoe that the floor holds does not give way: at the end of the arm the body stops, not the shoe.
function hold(him) {
  const { P, hub, nail } = him;
  if (!(P.nail0 > 0) && !(P.nail1 > 0)) return;
  for (let round = 0; round < 3; round++)
    for (let i = 0; i < 2; i++)
      if (P['nail' + i] > 0) {
        w.set(sides[i] * SHOULDER, 0, 0).applyMatrix4(him.fromHub);
        v.subVectors(nail[i].at, w);
        const o = v.length() - FAR + 0.01;
        if (o > 0) {
          v.y = 0;
          hub.addScaledVector(v.normalize(), o * 1.1 * P['nail' + i]);
          setHub(him);
          hang(him);
        }
      }
}
// The key on his back clicks faster while he hums. When the beat changes it goes on from where it is.
function turnKey({ P, J, key, loose }) {
  const every = P.hum > 0.4 ? 0.3 : 0.7,
    turn = clickKey(P.t, { every });
  if (loose && every !== key.beat) {
    const o = key.was - turn;
    key.off = o - 2 * PI * round(o / (2 * PI));
    key.beat = every;
  }
  J.key.rotation.z = key.was = turn + loose * key.off;
}
// The arm reaches for the ankle; a shoe that would stick into the floor lifts it, three times at most.
function placeArm(him, i) {
  const { P, J } = him,
    loose = P['l' + i],
    nail = P['nail' + i],
    to = goal[i],
    own = J['lower' + NAMES[i]].quaternion;
  if (nail > 0) {
    to.lerp(him.nail[i].at, nail);
    to.y += 0.6 * sin(PI * nail);
  }
  for (let round = 0; round < 3; round++) {
    arm(him, i, reach(him, i, to));
    q.copy(feet[i]);
    if (loose > 0) {
      q2.setFromEuler(e.set(P['p' + i] * 0.6, 0, 0));
      q.slerp(q2.premultiply(own), loose);
    }
    // The ball lets go no further.
    const bent = q.angleTo(own),
      bow = 1.15 + 0.3 * P.loosen;
    if (bent > bow && !P.fix) q.slerp(own, (1 - bow / bent) * max(clamp01(P['y' + i] / 0.3), clamp01(loose * 2)));
    if (nail > 0) {
      q.slerp(him.nail[i].q, nail);
      if (nail > 0.99) break;
    }
    const low = shoeLow(him, i, q);
    if (low < 0 && loose + (P['air' + i] ? 1 : 0) > 0) to.y -= low;
    else break;
  }
  shoe(him, i, q);
}
function showFace({ me, P: { F }, asked }) {
  const { face } = me,
    flash = clamp01(asked.flash ?? 0),
    lit = me.paint?.shared?.uFlash;
  if (face) {
    face.express(F.mood);
    face.look?.(max(-1, min(1, F.x)), max(-1, min(1, F.y)));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = flash;
    face.reduce = !!asked.reduce;
  }
  if (lit) lit.value = flash * (asked.reduce ? 0.02 : 0.1);
}
