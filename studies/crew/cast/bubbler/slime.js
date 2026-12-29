// All the slime but the big bubble: the skin in his throat, small bubbles, drops, and what sticks to him.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { BLOBS, DOTS } from './drops.js';
import { MOUTH, NOZZLE } from './model.js';
import { frac, rnd } from './numbers.js';
import { inOf, loose } from './places.js';
import { ringless } from './pose.js';
const { PI, abs, cos, max, min, sin } = Math;

// Only for the length of one call.
const V = () => new T.Vector3(),
  m = new T.Matrix4(),
  spot = new T.Matrix4(),
  q = new T.Quaternion(),
  v = V(),
  w = V();
const UP = new T.Vector3(0, 1, 0);

// A skin that bulges and sinks. While the ring comes off it goes back into the bare thread.
export function throat(him) {
  const { J, P, at, me } = him,
    { slime } = J,
    gone = ringless(him),
    comes = P.ringOff > 0,
    back = gone ? 1 : comes ? tween(P.ringOff, 0, 0.16) : 0,
    y = comes ? mix(NOZZLE + 0.36 + MOUTH - 0.16, 0.9, back) : gone ? 0.9 : MOUTH - 0.16,
    wide = comes || gone ? mix(0.62, 0.455, back) : 0.7,
    lid = P.ball?.up ? 0.02 : P.goo + loose(him, 'goo');
  inOf(m, comes || gone ? at.crown : at.nozzle, 0, y, 0);
  m.decompose(slime.position, slime.quaternion, slime.scale);
  me.slime.visible = P.burst < 0;
  if (lid < 0) {
    slime.scale.set(wide, 0.05, wide);
    slime.position.addScaledVector(him.upwards, lid * 0.5);
  } else slime.scale.set(wide, max(0.03, lid), wide);
}

// ---- small bubbles
const TURNS = Array.from({ length: DOTS }, (_, i) => new T.Quaternion().setFromAxisAngle(UP, i * 1.7)),
  INSIDE = Array.from({ length: 7 }, (_, j) => ({
    quick: 0.07 + 0.05 * rnd(j),
    first: rnd(j, 3),
    out: 0.35 + 0.5 * rnd(j, 5),
    size: 0.04 + 0.045 * rnd(j, 1),
  }));
function layDots({ P, at, me: { small, skin }, skin: { on, r } }) {
  const { t, calm, dots, ball } = P;
  let n = 0;
  const lay = (size) => {
    const j = 0.07 * sin(t * 17 + n * 2.1) * calm;
    small.setMatrixAt(n, m.compose(w, TURNS[n], v.set(size * (1 - j), size * (1 + j), size * (1 - j))));
    n++;
  };
  for (const d of dots) {
    w.set(d.x, d.y, d.z);
    if (d.on) w.applyMatrix4(at[d.on]);
    lay(d.r);
  }
  // Little ones ride inside the big one, up along the skin and down through the middle.
  if (on && r > 0.9 && !P.bath) {
    const middle = skin.mesh.position;
    INSIDE.forEach(({ quick, first, out, size }, j) => {
      const u = frac(t * quick + first),
        a = j * 2.4 + t * 0.25,
        R = r * out,
        s = r * size * min(1, u * 8, (1 - u) * 8);
      if (!(s > 0.012 && n < DOTS)) return;
      w.set(
        middle.x + cos(a) * R * sin(PI * u),
        middle.y + (u * 1.6 - 0.8) * r * 0.95 * (1 + 0.7 * min(0, ball.a ?? 0)),
        middle.z + sin(a) * R * sin(PI * u),
      );
      lay(s);
    });
  }
  small.count = n;
  small.visible = n > 0;
  small.instanceMatrix.needsUpdate = true;
}

// ---- drops
// Where slime sticks to him: part, place on its skin, width, and how that skin leans (about x, about z).
const SPOTS = [
  ['crown', -0.55, 0.3, 1.0, 0.27, -0.62, 0],
  ['crown', 0.74, 0.31, 1.0, 0.2, -0.62, 0],
  ['crown', 1.29, 0.31, 0.3, 0.24, 0, 0.97],
  ['hood', 1.42, 1.82, 1.03, 0.2, 0, 0],
  ['hood', -1.34, 1.84, 1.1, 0.24, 0, 0],
  ['hood', -1.64, 1.82, 0.45, 0.2, 0, 0],
  ['hood', 0.3, 2.1, 1.5, 0.12, 0, 0],
  ['body', 0.95, 0.52, 1.24, 0.16, 0, 0],
].map(([on, x, y, z, a, rx, rz], i) => ({
  on,
  x,
  y,
  z,
  a,
  rx,
  rz,
  side: rz || abs(x) > 1.6, // it lies on his side: wide along z
  runs: 0.35 + 0.5 * rnd(i),
}));
// Three to a spot: the patch, and two that run down from it.
function layCoat({ P: { coat, wet }, at, me: { drops } }, n) {
  for (const { on, x, y, z, a, rx, rz, side, runs } of SPOTS) {
    const r = a * coat,
      run = (0.1 + 0.3 * ease(wet * runs)) * coat;
    inOf(spot, at[on], x, y, z, rx, 0, rz);
    q.setFromRotationMatrix(spot);
    const lay = (across, down, wide, high) => {
      if (n >= BLOBS) return;
      w.set(side ? 0 : across, down - 0.5 * (1 - coat), side ? across : 0).applyMatrix4(spot);
      drops.setMatrixAt(n++, m.compose(w, q, side ? v.set(0.06, high, wide) : v.set(wide, high, 0.06)));
    };
    lay(0, 0, r, r * 0.42);
    lay(r * 0.25, -run * 0.75, r * 0.42, run * 0.95);
    lay(-r * 0.5, -run * 0.3, r * 0.3, run * 0.55);
  }
  return n;
}
function layDrops(him) {
  const { P, at } = him,
    { drops } = him.me;
  let n = 0;
  const lay = (x, y, z, sx, sy, sz, on) => {
    if (on) {
      w.set(x, y, z).applyMatrix4(at[on]);
      q.setFromRotationMatrix(at[on]);
    } else {
      w.set(x, max(y, sy), z); // on the floor, not in it
      q.identity();
    }
    drops.setMatrixAt(n++, m.compose(w, q, v.set(sx, sy, sz)));
  };
  for (const b of P.blobs) lay(b.x, b.y, b.z, b.sx, b.sy, b.sz, b.on);
  if (P.burst < 0) {
    if (P.coat > 0) n = layCoat(him, n);
    else if (P.wet > 0 && n < BLOBS) lay(0.5, 0.44, 0.75, 0.24, 0.09, 0.22, 'crown');
  }
  drops.count = n;
  drops.visible = n > 0;
  drops.instanceMatrix.needsUpdate = true;
}
export function laySlime(him) {
  layDots(him);
  layDrops(him);
}
