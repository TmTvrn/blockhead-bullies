// The one big blade of cloth that flies from his knot. A chain that remembers
// its shape: the acting bends the shape, the wind and his own speed do the rest.
import * as T from 'three';
import { ease, mix } from '../../core/math.js';
import { look, tones } from './parts.js';

const { PI, sin, cos, max, min, hypot, sqrt, exp, floor, ceil } = Math;
const NODES = 7,
  SEG = 0.235,
  ROWS = 14;
const breeze = (t, i) => sin(t * 1.7 - i * 0.7) + 0.6 * sin(t * 2.9 - i * 1.1);
// How broad it is on the way from the knot to the tip.
const PROFILE = Array.from({ length: ROWS + 1 }, (_, i) => {
  const u = i / ROWS;
  return u < 0.3 ? mix(0.36, 1, ease(u / 0.3)) : max(0, 1 - ((u - 0.3) / 0.7) ** 1.6);
});

export function makeBlade({ take, quad, store }) {
  // Four long facets that share no edges, so the ridge and the rims stay sharp.
  const blade = take((ROWS + 1) * 8, tones.pink);
  for (let i = 0; i < ROWS; i++)
    for (let j = 0; j < 4; j++) {
      const p = blade + i * 8 + j * 2;
      quad(p, p + 1, p + 8, p + 9);
    }

  // Where the nodes are, where they were, and where they would like to be.
  const x = new Float32Array(NODES * 3),
    o = new Float32Array(NODES * 3),
    want = new Float32Array(NODES * 3);
  const root = new T.Vector3(),
    knot = new T.Vector3(...look.knot),
    aim = new T.Quaternion(),
    skull = new T.Vector3();
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    d = new T.Vector3(),
    v = new T.Vector3(),
    width = new T.Vector3(),
    back = new T.Vector3();
  const air = {};

  function shape(m, P, me, yaw, seg) {
    m.decompose(a, aim, c);
    // At speed it streams straight back. Seen along the way he goes, that would
    // point right into the lens, so there it swings out to his right.
    const sy = sin(yaw),
      cy = cos(yaw),
      along = cy * cy;
    back.set(-sy * 3 - me.vx.at, -0.7 * me.vy.at, -cy * 3 - me.vz.at).normalize();
    back.x -= cy * mix(0.25, 1.5, along);
    back.z += sy * mix(0.25, 1.5, along);
    back.y += mix(0.3, 0.85, along);
    back.normalize();
    a.copy(knot).applyMatrix4(m).toArray(want);
    for (let i = 1; i < NODES; i++) {
      const u = (i - 0.5) / (NODES - 1),
        el = P.bel + P.bhook * (u * u) + 0.5 * P.bess * cos(2 * PI * u) + P.bcoil * 4.6 * u,
        az = P.baz * (1 - 0.35 * u);
      // -x is his right, which is the right of the screen from behind.
      b.set(-sin(az) * cos(el), sin(el), -cos(az) * cos(el)).applyQuaternion(aim);
      if (P.stream > 0) b.lerp(v.copy(back).setY(back.y + 0.35 * (u - 0.4)), min(1, P.stream)).normalize();
      a.add(b.multiplyScalar(seg)).toArray(want, i * 3);
    }
  }

  // The weather for this frame.
  function weather(P, me, h, s, n) {
    const speed = hypot(h.vx, h.vy, h.vz);
    air.s = s;
    air.keep = exp(-5 * s);
    air.loose = exp(-15 * (1 - 0.8 * P.blimp) * s);
    air.x = (want[0] - root.x) / n;
    air.y = (want[1] - root.y) / n;
    air.z = (want[2] - root.z) / n;
    air.rip = (me.reduce ? 0.25 : 1) * min(15, 1.2 + speed * 1.5) * (1 - P.blimp);
    air.idle = (me.reduce ? 0.3 : 1) * 2.4;
    air.sin = sin(h.yaw);
    air.cos = cos(h.yaw);
    air.weight = mix(2, 20, P.blimp);
    air.floor = h.y >= h.groundY - 0.05 ? h.groundY + 0.03 : -1e9;
  }

  // `left` is how much of his own way this frame is still ahead of him.
  function drift(P, me, left) {
    const { s, keep, loose } = air,
      s2 = s * s,
      bx = (want[0] - root.x) * left,
      by = (want[1] - root.y) * left,
      bz = (want[2] - root.z) * left;
    const tip = 130 + (260 * max(0, P.stream - 0.92)) / 0.08,
      limp = 1 - 0.985 * P.blimp;
    for (let i = 1; i < NODES; i++) {
      const k = i * 3,
        pull = mix(620, tip, ease((i - 1) / (NODES - 2))) * limp;
      // Some drag against the air, more against his own head.
      const vx = (air.x + (x[k] - o[k] - air.x) * loose) * keep,
        vy = (air.y + (x[k + 1] - o[k + 1] - air.y) * loose) * keep,
        vz = (air.z + (x[k + 2] - o[k + 2] - air.z) * loose) * keep;
      o[k] = x[k];
      o[k + 1] = x[k + 1];
      o[k + 2] = x[k + 2];
      const wave = (air.rip * sin(me.clock * 13 - i * 0.6) + air.idle * breeze(me.clock, i)) * (i / NODES);
      x[k] += vx + ((want[k] - bx - x[k]) * pull + wave * air.cos) * s2;
      x[k + 1] += vy + ((want[k + 1] - by - x[k + 1]) * pull + wave * 0.6 - air.weight) * s2;
      x[k + 2] += vz + ((want[k + 2] - bz - x[k + 2]) * pull - wave * air.sin - me.wind) * s2;
    }
  }

  // Stiff cloth: it bows, it does not crumple.
  function stiffen(P) {
    const w = 0.3 * (1 - 0.8 * P.blimp);
    for (let k = 6; k < NODES * 3; k++) {
      const j = k - 3,
        l = k - 6;
      // Moving where it was as well keeps the stiffness from adding speed.
      const fix = w * (2 * x[j] - x[l] + want[k] - 2 * want[j] + want[l] - x[k]);
      x[k] += fix;
      o[k] += fix * 0.96;
    }
  }

  function apart(k, p, r) {
    const ex = x[k] - p.x,
      ey = x[k + 1] - p.y,
      ez = x[k + 2] - p.z,
      l = sqrt(ex * ex + ey * ey + ez * ez) || 1e-5;
    if (l < r) {
      x[k] = p.x + (ex / l) * r;
      x[k + 1] = p.y + (ey / l) * r;
      x[k + 2] = p.z + (ez / l) * r;
    }
  }

  // Every link as long as it was, tied to the knot, on him and never in him.
  function tie(left, seg, ball) {
    const u = 1 - left,
      rx = mix(root.x, want[0], u),
      ry = mix(root.y, want[1], u),
      rz = mix(root.z, want[2], u);
    for (let n = 0; n < 4; n++) {
      x[0] = rx;
      x[1] = ry;
      x[2] = rz;
      for (let k = 3; k < NODES * 3; k += 3) {
        const j = k - 3,
          ex = x[k] - x[j],
          ey = x[k + 1] - x[j + 1],
          ez = x[k + 2] - x[j + 2],
          l = sqrt(ex * ex + ey * ey + ez * ez) || 1e-5,
          q = ((l - seg) / l) * (k === 3 ? 1 : 0.5);
        x[k] -= ex * q;
        x[k + 1] -= ey * q;
        x[k + 2] -= ez * q;
        if (k > 3) {
          x[j] += ex * q;
          x[j + 1] += ey * q;
          x[j + 2] += ez * q;
        }
      }
      for (let k = 3; k < NODES * 3; k += 3) {
        apart(k, skull, look.head + 0.075);
        apart(k, ball, look.ball + 0.075);
        x[k + 1] = max(x[k + 1], air.floor);
      }
    }
  }

  function move(m, P, me, h, dt, ball) {
    const seg = SEG * (1 + P.long - 0.45 * P.bcoil);
    shape(m, P, me, h.yaw, seg);
    if (me.first) {
      x.set(want);
      o.set(want);
      root.fromArray(want);
    }
    if (me.jump) {
      for (let i = 0; i < NODES * 3; i += 3) {
        x[i] += me.dx;
        o[i] += me.dx;
        x[i + 1] += me.dy;
        o[i + 1] += me.dy;
        x[i + 2] += me.dz;
        o[i + 2] += me.dz;
      }
      root.x += me.dx;
      root.y += me.dy;
      root.z += me.dz;
    }
    if (dt <= 0) return;
    const n = max(1, min(8, ceil(dt * 120)));
    weather(P, me, h, dt / n, n);
    skull.setFromMatrixPosition(m);
    for (let i = 1; i <= n; i++) {
      const left = 1 - i / n;
      drift(P, me, left);
      stiffen(P);
      tie(left, seg, ball);
    }
    root.fromArray(want);
  }

  // Middle of the blade and the way it runs, `f` of the way from one node to the next.
  function between(s, f) {
    const i0 = max(0, s - 1) * 3,
      i1 = s * 3,
      i2 = i1 + 3,
      i3 = min(NODES - 1, s + 2) * 3;
    for (let k = 0; k < 3; k++) {
      const p1 = x[i1 + k],
        p2 = x[i2 + k],
        v0 = (p2 - x[i0 + k]) * 0.5,
        v1 = (x[i3 + k] - p1) * 0.5;
      a.setComponent(k, p1 + v0 * f + (3 * (p2 - p1) - 2 * v0 - v1) * f * f + (2 * (p1 - p2) + v0 + v1) * f * f * f);
      b.setComponent(k, (p2 - p1) * 0.7 + (v0 * (1 - f) + v1 * f) * 0.3);
    }
    b.normalize();
  }

  function skin(m, P) {
    // The broad side goes to the camera: behind and above him in the game, in
    // front of him for a print.
    back.set(mix(-0.12, 0.1, P.front), mix(0.62, 0.3, P.front), mix(-0.78, 1, P.front)).transformDirection(m);
    for (let i = 0; i <= ROWS; i++) {
      const at = (i / ROWS) * (NODES - 1),
        s = min(NODES - 2, floor(at));
      between(s, at - s);
      // The frame is carried along, so a sharp bend never twists it.
      c.crossVectors(b, back);
      const l = c.length();
      if (l > 0.001) c.divideScalar(l);
      if (!i) width.copy(c);
      else {
        if (c.dot(width) < 0) c.negate();
        width.lerp(c, min(1, l * 1.3));
        width.addScaledVector(b, -width.dot(b)).normalize();
      }
      d.crossVectors(width, b);
      const w = 0.275 * (1 + P.long * 0.6) * PROFILE[i] + 0.001,
        t = 0.085 * PROFILE[i] + 0.002,
        q = blade + i * 8;
      // left rim, ridge, right rim, belly
      for (let j = 0; j < 4; j++)
        for (let e = 0; e < 2; e++) {
          const n = (j + e) % 4;
          store(
            q + j * 2 + e,
            v
              .copy(a)
              .addScaledVector(width, n === 0 ? -w : n === 2 ? w : 0)
              .addScaledVector(d, n === 1 ? t : n === 3 ? -t : 0),
          );
        }
    }
  }

  // `m` is where his head is, `ball` the middle of his body.
  return {
    nodes: x,
    draw(m, P, me, h, dt, ball) {
      move(m, P, me, h, dt, ball);
      skin(m, P);
    },
  };
}
