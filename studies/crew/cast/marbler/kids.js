// The little ones on his slide. Every 1.8 s he lifts the next one; one round takes as long as the clip: up on the hand, down the gutter with its arms up, off the end, round to the front, wait.
// There are four of them. The careful one stops at the end of the slide and does not dare to jump. The heavy one comes behind it and takes it along. The brave one makes a somersault into the gutter. The smallest goes down on its belly.
import * as T from 'three';
import { ease, hop as arc, mix } from '../../../../game/src/core/math.js';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { blend, fall, hop, walk } from '../../kit/little.js';
import { brow, long } from './balls.js';
import { BUMP, DOWN, LANDED, STEP, TOTAL, UP } from './times.js';
const { PI, abs, atan2, exp, floor, max, min, round, sin } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  WALKWAY = new T.CatmullRomCurve3([
    V(2.55, 0, -2.9),
    V(2.75, 0, -1.4),
    V(2.8, 0, 1.4),
    V(1.9, 0, 3.7),
    V(-0.6, 0, 4.3),
    V(-2.35, 0, 3.4),
  ]),
  WAY = WALKWAY.getLength(),
  FROM = WALKWAY.getPoint(0),
  BEHIND = V(2.5, 0, -4.4), // there the heavy one lands
  TO = WALKWAY.getPoint(1);
const CAREFUL = 0,
  HEAVY = 1,
  BRAVE = 2,
  SMALL = 3,
  SIZE = [1.32, 1.62, 1.45, 1.15],
  ROUND = TOTAL.helps,
  SETS_OFF = [0, 3.6, LANDED, LANDED], // when it runs off, and when it stands before his hand
  ARRIVES = [0, 6.3, 5.75, 5.75],
  TINT = ['#ffb24e', '#fb8440', '#ff9b38', '#ffa63c'].map((c) => new T.Color(c)),
  SEAT = -0.1, // so far under the middle of a ball it sits in the gutter
  EDGE = long - 0.28,
  FALLS = 0.62; // so long the careful one is in the air, and as long on its nose

// Only for the length of one call.
const at = V(),
  a = V(),
  b = V(),
  wheel = new T.Matrix4(),
  turn = new T.Matrix4();
const onPalm = ({ arm }, o) => o.set(0, 0.8, -0.28).applyQuaternion(arm.q).add(arm.at);
const joy = (t) => ({
  mood: 'squeezed',
  mouth: 1,
  arms: [2.6 + 0.25 * sin(t * 23), 0.2, 2.6 - 0.25 * sin(t * 23 + 1), 0.2],
});

// ---- on the gutter
// How far it has come after `s` seconds.
function gone(kind, s) {
  const k = max(0, (s - UP) / (DOWN - UP)),
    d = 1.95 + (long - 1.95) * (0.35 * k + 0.65 * k * k);
  if (kind !== CAREFUL || d < EDGE - 0.6) return d;
  return EDGE - 0.6 * exp(-(d - EDGE + 0.6) / 0.6); // it brakes with both boots
}
function onSlide(him, d) {
  brow(him, min(long, d), at);
  brow(him, min(long, d + 0.2), a);
  brow(him, min(long - 0.05, d) - 0.2, b);
  a.sub(b);
  at.y += SEAT;
  return atan2(a.x, a.z);
}
function slides(him, kind, s) {
  const yaw = onSlide(him, gone(kind, s)),
    size = SIZE[kind],
    from = 1 - ease((s - UP) / 0.16),
    stuck = kind === CAREFUL ? ease((s - DOWN + 0.35) / 0.25) : 0,
    comes = kind === CAREFUL ? ease((s - BUMP + 0.38) / 0.12) : 0;
  if (from > 0) {
    at.lerp(onPalm(him, b), from);
    at.y += 0.35 * arc(from);
  }
  const p = {
    x: at.x,
    y: at.y - 0.1 * size,
    z: at.z,
    yaw: mix(yaw, 0.2, from),
    rx: -0.3 * (1 - stuck),
    size,
    sit: 1 - from,
    ...joy(s),
  };
  if (kind === SMALL) return onBelly(p, 1 - from, s);
  if (!(stuck > 0)) return p;
  // Oh. That is high. It looks over the edge, draws back, looks again; then it hears somebody.
  const peep = sin((s - DOWN) * 5.5);
  return blend(
    p,
    {
      ...p,
      yaw: yaw - 0.55 * (1 - comes) - 1.5 * comes, // half to us, or one would not see its face; then to who comes
      rx: 0.12 * peep,
      sq: 0.08 * peep + 0.1 * comes,
      mood: 'wide',
      look: [0.5 - 0.4 * comes, -0.8 * (1 - comes)],
      mouth: -1 + 1.8 * comes,
      arms: [1.35 + 0.12 * sin(s * 40), 0.5, 1.35 - 0.12 * sin(s * 40), 0.5],
    },
    stuck,
  );
}
// Head first, arms ahead.
function onBelly(p, k, s) {
  return {
    ...p,
    y: p.y + 0.12 * k,
    rx: 1.25 * k,
    sit: 0,
    step: s * 3,
    amp: 0.1 * k,
    arms: [0.4, 2.7 * k, 0.4, 2.7 * k],
    mood: 'open',
    look: [0, 0.8],
  };
}

// ---- on his hand
function rides(him, kind, s) {
  onPalm(him, at);
  const size = SIZE[kind],
    ready = ease((s - 0.55) / 0.2),
    p = {
      x: at.x,
      y: at.y,
      z: at.z,
      yaw: 0.25,
      size,
      sq: 0.05 * sin(s * 30) + (kind === HEAVY ? 0.14 * beat(s, 0.46, 0.56, 0.62, 0.78) : 0),
      look: [0.3, mix(-0.2, 0.6, ready)],
      mood: kind === HEAVY && s > 0.44 && s < 0.74 ? 'wide' : 'open',
      mouth: kind === CAREFUL ? mix(0.2, -0.5, ready) : 0.7,
      arms: [0.9 + 1.5 * ready, 0.3, 0.9 + 1.5 * ready, 0.3],
    };
  if (kind !== BRAVE || s < TOSS) return p;
  // Up it goes, once head over heels.
  const k = (s - TOSS) / (UP + 0.16 - TOSS),
    yaw = onSlide(him, gone(kind, UP + 0.16)),
    half = 0.49 * size;
  at.lerpVectors(onPalm(him, b), at, ease(k));
  wheel
    .makeTranslation(at.x, at.y + half + 1.15 * arc(k), at.z)
    .multiply(turn.makeRotationY(mix(0.25, yaw, k)))
    .multiply(turn.makeRotationX(-2 * PI * ease(k) - 0.3 * k))
    .multiply(turn.makeTranslation(0, -half, 0));
  return { m: wheel, size, sit: k, ...joy(s) };
}
const TOSS = 0.74;

// ---- off the end, and round to the front
function flies(him, kind, s, start, to, long_, high) {
  const k = (s - start) / long_,
    yaw = onSlide(him, kind === CAREFUL ? EDGE : long);
  a.copy(at);
  at.lerpVectors(a, to, k);
  return {
    x: at.x,
    y: a.y * (1 - k * k) + high * arc(k),
    z: at.z,
    yaw,
    rx: kind === CAREFUL ? 0.5 * k : -0.15 * (1 - k),
    size: SIZE[kind],
    ...joy(s),
    mood: kind === CAREFUL && k < 0.7 ? 'wide' : 'squeezed',
  };
}
function runs(kind, k, land) {
  const far = min(1, k * 1.06);
  WALKWAY.getPointAt(far, at);
  WALKWAY.getPointAt(min(1, far + 0.02), a);
  const size = SIZE[kind],
    there = ease((k - 0.9) / 0.08),
    yaw = far < 0.98 ? atan2(a.x - at.x, a.z - at.z) : -PI / 2 - 0.2,
    jump = hop(k * 9, 0.35);
  return {
    x: at.x,
    z: at.z,
    yaw: mix(yaw, 0.35 - 2 * PI * (yaw > PI ? 1 : 0), there),
    size,
    ...walk(far * WAY, size, 0.16),
    ...(there < 1 ? { y: jump.y } : {}),
    sq: 0.25 * max(0, 1 - land / 0.2),
    arms: [1.9, 0.3, 1.9, 0.3],
    look: [-0.2, 0.1],
    mouth: 0.9,
  };
}
// It waits for his hand, and cannot wait.
function waits(kind, s) {
  const u = (s - ROUND) / 0.42,
    p = {
      x: TO.x,
      z: TO.z,
      yaw: 0.35,
      size: SIZE[kind],
      look: [-0.3, 0.8],
      mouth: 0.6,
      ...hop(u, 0.32),
    };
  p.mood = 'open';
  return p;
}
function steps(him, kind, s) {
  const k = s / 0.2,
    p = waits(kind, ROUND);
  onPalm(him, at);
  return {
    ...p,
    x: mix(TO.x, at.x, k),
    y: at.y * k + 0.5 * arc(k),
    z: mix(TO.z, at.z, k),
    arms: [1.6, 0.2, 1.6, 0.2],
  };
}

function brings(him, kind, s) {
  if (s < 0.2) return steps(him, kind, s);
  if (s < UP || (kind === BRAVE && s < UP + 0.16)) return rides(him, kind, s);
  if (kind === CAREFUL) return pushed(him, s);
  if (s < DOWN) return slides(him, kind, s);
  if (s < LANDED) return flies(him, kind, s, DOWN, kind === HEAVY ? BEHIND : FROM, LANDED - DOWN, 0.9);
  if (s < SETS_OFF[kind]) return sits(s - LANDED);
  if (s >= ARRIVES[kind]) return waits(kind, s);
  const k = (s - SETS_OFF[kind]) / (ARRIVES[kind] - SETS_OFF[kind]),
    p = runs(kind, k, s - LANDED);
  return kind === HEAVY ? fromAside(p, BEHIND, k) : p;
}
// From where it landed to the way the others run.
function fromAside(p, { x, z }, k) {
  const l = 1 - ease(k / 0.16);
  p.x = mix(p.x, x, l);
  p.z = mix(p.z, z, l);
  return p;
}
// Plump, on its bottom. It has to laugh first.
function sits(u) {
  const up = ease((u - 0.45) / 0.2);
  return {
    x: BEHIND.x,
    y: 0.25 * abs(sin(min(PI, u * 14))) * (1 - up),
    z: BEHIND.z,
    yaw: mix(PI / 2, 0.3, ease(u / 0.2)),
    size: SIZE[HEAVY],
    sit: 1 - up,
    sq: 0.28 * max(0, 1 - u / 0.2) + 0.05 * sin(u * 30) * (1 - up),
    ...joy(u),
  };
}
// Bump! Off it goes, lands on its nose, and wants to do it again.
function pushed(him, s) {
  if (s < BUMP) return slides(him, CAREFUL, s);
  const land = BUMP + FALLS,
    up = land + FALLS,
    there = ROUND - 0.12;
  if (s < land) return flies(him, CAREFUL, s, BUMP, FROM, FALLS, 1.5);
  if (s < up) {
    const p = { x: FROM.x, z: FROM.z, yaw: PI / 2, size: SIZE[CAREFUL], ...fall(0.35 + ((s - land) / FALLS) * 0.65) };
    return { ...p, rx: max(p.rx, 0.5 * (1 - (s - land) / 0.08)) };
  }
  return runs(CAREFUL, min(1, (s - up) / (there - up)), 1);
}
// Where one piece of its way ends and the next begins it needs a moment to turn over or round.
const SEAMS = [
    [BUMP, BUMP + FALLS, BUMP + 2 * FALLS],
    [DOWN, LANDED],
    [DOWN, LANDED],
    [DOWN, LANDED],
  ],
  SOFT = 0.13;
function smooth(him, kind, s) {
  const t = SEAMS[kind].find((x) => s >= x && s < x + SOFT);
  if (t === undefined) return brings(him, kind, s);
  const was = brings(him, kind, t - 1e-4),
    is = brings(him, kind, t),
    p = brings(him, kind, s),
    k = 1 - ease((s - t) / SOFT),
    turn = was.yaw - is.yaw;
  p.yaw += k * (turn - 2 * PI * round(turn / (2 * PI)));
  p.rx = (p.rx ?? 0) + k * ((was.rx ?? 0) - (is.rx ?? 0));
  return p;
}
const poses = [null, null, null, null];
export function placeKids(him) {
  const { P, me } = him,
    { kids } = me;
  // The spring in the foot of the tube is out of sight now; without it the four of them cost no more than he does in a fight.
  me.coil.mesh.visible = !(P.kids >= 0);
  if (!(P.kids >= 0)) {
    kids.visible = false;
    return;
  }
  const tint = kids.geometry.attributes.aTint,
    last = floor(P.kids / STEP);
  for (let i = 0; i < 4; i++) {
    const lift = last - i,
      kind = (lift + 4) % 4;
    poses[kind] = smooth(him, kind, P.kids - lift * STEP);
    tint.setXYZ(kind, TINT[kind].r, TINT[kind].g, TINT[kind].b);
  }
  tint.needsUpdate = true;
  kids.show(...poses);
}
