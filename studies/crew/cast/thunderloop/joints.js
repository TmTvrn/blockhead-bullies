// The numbers of the pose and what the springs add, put onto every part, solved from positions: the hoop stands on its pads whatever its lean
// (and drops a finger's width between two of them: that is the clack), the pinion turns as the teeth tell it, legs and spring arms reach by two bones.
// Every joint hangs straight on `all`, so each part gets a matrix of its own first (him.at) and the joints take it over at the end.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { clock } from '../../kit/stuff.js';
import { placeArm } from './arms.js';
import { props } from './boards.js';
import { inside } from './inside.js';
import { placeLeg } from './legs.js';
import { BACK, NP, NR, PAD0, PADH, PADS, PIN, R } from './model.js';
import { MUD, RAD, TAU, frac } from './numbers.js';
import { burst, lowest, toss } from './pieces.js';
import { height } from './rolling.js';
const { PI, abs, cos, max, min, sin, sqrt } = Math;
const ONE = new T.Vector3(1, 1, 1),
  AXLE = new T.Vector3(0, 0, 1);
// Only for the length of one call.
const e = new T.Euler(),
  q = new T.Quaternion(),
  v = new T.Vector3(),
  size = new T.Vector3(),
  M = new T.Matrix4(),
  N = new T.Matrix4();

export function apply(him) {
  const { J, P, G, at, names } = him,
    flat = ease((abs(P.a) - 0.5) / 0.4), // the hoop lies down
    loose = P.burst >= 0 ? 0 : 1 - flat, // how much the springs count
    lean = P.a + loose * G.a.x * (P.free ? 0.3 : 1),
    turn = P.r + loose * G.r.x, // of the hub in the hoop
    ahead = P.f - turn; // how far the hoop has turned past the hub
  clock.value = P.t;
  placeHoop(him, flat, lean);
  if (P.free) placeHubAlone(him);
  else placeHub(him, flat, turn);
  // 40 teeth outside, 8 inside: five turns for one. The rubber wheels run on the tips of the teeth.
  inside(at.cap, at.hub, 0, -PIN, 1.02);
  inside(at.pin, at.hub, 0, -PIN, 0, 0, 0, P.free ? P.whirr : (ahead * NR) / NP);
  for (const i of [0, 1]) {
    placeLeg(him, i, flat, loose);
    placeArm(him, i, ahead);
  }
  if (P.capoff >= 0) {
    if (him.fell) at.cap.copy(him.capWas);
    toss(him, 'cap', P.capoff, [2.1, 4.4, 0, -PI / 2, 0], 12, 3);
  }
  if (P.pop >= 0) toss(him, 'pin', P.pop, [-0.1, 3.9, 0, PI / 2, 0], 8, 2);
  if (P.burst >= 0) burst(him, P.burst);
  for (const n of names) at[n].decompose(J[n].position, J[n].quaternion, J[n].scale);
  placeMud(him);
  props(him);
  // The stars go round over his head.
  const m = at.hub.elements;
  if (P.free) J.star.position.set(P.bx, m[13] + 2.2, P.bz);
  else J.star.position.set(m[12], m[13] + mix(3.6, 2.1, abs(sin(lean))), m[14]);
  him.live.dizzy = P.dizzy;
  showFace(him);
}

// The hoop on its pads, whatever way it leans.
function placeHoop({ P, at, centre, disk, ring }, flat, lean) {
  const k = P.shake * P.calm,
    { t } = P,
    step = TAU / PADS,
    past = frac((-PI / 2 - PAD0 - P.f) / step), // from one pad to the next
    d = min(past, 1 - past) * step,
    gap = R * (1 - cos(min(d, abs(d - PADH)))) * (1 - flat) * cos(lean) ** 4;
  centre.set(P.x, height(lean) - gap * (P.free ? 0 : 1) + P.lift + 0.012 * k * abs(sin(t * 83)), P.z);
  if (P.gape > 0) {
    let low = 0;
    for (let i = 0; i < 3; i++) low = max(low, -sin((60 + 120 * i) * RAD + P.f));
    centre.y += (0.34 * low + 0.05) * P.gape;
  }
  e.set(-lean + 0.006 * k * sin(t * 91), P.w + 0.006 * k * sin(t * 71), 0, 'YXZ');
  disk.compose(centre, q.setFromEuler(e), ONE);
  inside(ring, disk, 0, 0, P.slip, 0, 0, P.f);
  for (let i = 0; i < 3; i++) {
    const g = (60 + 120 * i) * RAD;
    inside(
      at['ring' + i],
      ring,
      cos(g) * 0.34 * P.gape,
      sin(g) * 0.34 * P.gape,
      0.12 * P.gape * (i - 1),
      0,
      0,
      0.03 * P.gape * (i - 1),
    );
  }
}
// The hub out of the hoop, on his own legs or on his bottom.
function placeHubAlone(him) {
  const { P, G, at } = him,
    { t } = P,
    k = P.shake * P.calm,
    own = P.burst >= 0 ? 0 : 1;
  e.set(
    P.brx + own * G.rx.x + 0.012 * k * sin(t * 97),
    P.bry + 0.012 * k * sin(t * 71),
    P.brz + own * G.rz.x + 0.016 * k * sin(t * 83),
    'YXZ',
  );
  q.setFromEuler(e);
  const y = P.by < 2.6 ? max(P.by, -lowest(him, 'hub', q) + 0.005) : P.by;
  at.hub.compose(v.set(P.bx, y, P.bz), q, ONE);
}
// The hub inside it. Slid forward; and leaning: turned about the lower edge of its back, which moves up to where the upper half of the back rests on the hoop's rim.
function placeHub(him, flat, turn) {
  const { P, at, disk } = him,
    { hub } = at,
    k = P.shake * P.calm,
    g = 0.53 * P.prop + P.nod,
    qy = -1.45,
    qz = -BACK;
  inside(M, disk, 0, 0, 0, 0, 0, turn + 0.012 * k * sin(P.t * 83));
  inside(
    hub,
    M,
    0,
    qy + 1.87 * P.prop - (qy * cos(g) - qz * sin(g)) - P.sag,
    P.slide + qz - (qy * sin(g) + qz * cos(g)) + P.bump + 1.2 * abs(P.tilt),
    g,
    P.tilt,
  );
  if (flat <= 0) return;
  hub.decompose(v, q, size);
  const y = v.y + lowest(him, 'hub', q);
  if (y < 0.01) hub.elements[13] += 0.01 - y;
}
// The dirt sticks to its pad.
function placeMud({ J: { mud }, P, ring }) {
  mud.visible = P.mud > 0;
  if (!mud.visible) return;
  const g = PAD0 + (MUD * TAU) / PADS;
  N.compose(v.set(cos(g) * 2.8, sin(g) * 2.8, 0.55), q.setFromAxisAngle(AXLE, g), size.setScalar(1.15 * sqrt(P.mud)));
  M.multiplyMatrices(ring, N).decompose(mud.position, mud.quaternion, mud.scale);
}
function showFace(him) {
  const { me, asked } = him,
    { F } = him.P,
    { face } = me,
    flash = clamp01(asked.flash ?? 0),
    glare = me.paint?.shared?.uFlash;
  if (face) {
    // 'soft': the eyes of a fright, shut.
    const isSoft = F.mood === 'soft';
    if (isSoft && !him.isSoft) face.express('shock');
    face.express(isSoft ? 'blink' : F.mood);
    him.isSoft = isSoft;
    face.look(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = flash;
    face.reduce = !!asked.reduce;
  }
  if (glare) glare.value = flash * (asked.reduce ? 0.02 : 0.1);
}
