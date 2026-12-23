// His face: two eyes, a grin, and the bandana whose top edge is his brow.
import * as T from 'three';
import { clamp01, ease, mix } from '../../core/math.js';
import { sides } from '../kit/builder.js';
import { look, tones } from './parts.js';
import { FACES } from './pose.js';

const { PI, sin, cos, abs, max, min, hypot, sqrt, floor } = Math,
  R = look.head;

// An eye is one brush stroke with a left and a right edge. Every mood is the
// same stroke in another shape, so any mood can flow into any other.
const STROKE = 18,
  EYE = { x: 0.172, y: 0.066, w: 0.142, h: 0.19 };
const make = (fn) => Float32Array.from({ length: (STROKE + 1) * 4 }, (_, i) => fn(floor(i / 4) / STROKE)[i % 4]);
const oval = (a, b) => (s) => {
  const t = s * PI,
    w = a * sin(t) ** 0.62;
  return [-w, b * cos(t), w, b * cos(t)];
};
const line = (path, thick) => (s) => {
  const e = 1e-3,
    [x, y] = path(s),
    [x0, y0] = path(max(0, s - e)),
    [x1, y1] = path(min(1, s + e));
  const l = hypot(x1 - x0, y1 - y0) || 1,
    cap = thick * sqrt(max(0, 1 - max(0, abs(2 * s - 1) - 0.82) ** 2 / 0.0324));
  const nx = ((y1 - y0) / l) * cap,
    ny = (-(x1 - x0) / l) * cap;
  return [x + nx, y + ny, x - nx, y - ny];
};
const strokes = {
  open: make(oval(EYE.w, EYE.h)),
  shock: make(oval(EYE.w * 1.12, EYE.h * 1.12)),
  blink: make(line((s) => [0.095 * (2 * s - 1), -0.022 * (1 - (2 * s - 1) ** 2)], 0.02)),
  happy: make(line((s) => [0.1 * (2 * s - 1), -0.02 + 0.1 * (1 - (2 * s - 1) ** 2)], 0.03)),
  strain: make(line((s) => [0.085 - 0.18 * abs(2 * s - 1), 0.095 * (1 - 2 * s) + 0.02], 0.029)),
  dizzy: make(
    line((s) => {
      const r = 0.014 + 0.1 * s,
        t = s * 4.1 * PI;
      return [r * cos(t), r * 1.1 * sin(t) + 0.02];
    }, 0.016),
  ),
};
// These two have a direction, so the other eye gets a mirror image.
const LAYERS = ['open', ...FACES].map((id) => ({ id, stroke: strokes[id], mirror: id === 'strain' || id === 'dizzy', w: 0 }));

// The bandana runs round the skull, then hangs free in one point.
const SMILE = 12,
  AROUND = 36,
  DROP = 5;
const COLUMNS = Array.from({ length: AROUND }, (_, j) => {
  const u = (j / AROUND - 0.5) * 2 * PI,
    t = abs(u),
    front = max(0, 1 - t / 1.25);
  return {
    sin: sin(u),
    cos: cos(u),
    front,
    rise: mix(0.0, -0.06, ease(1 - t / 2.4)),
    length: mix(0.2, 0.36, ease(1 - t / 2.2)) + 0.26 * front,
    // How the brow bends the edge: a V, a flat line or an arch.
    bend: t < 0.85 ? mix(-0.19, 0.14, t / 0.85) : 0.14 * max(0, 1 - (t - 0.85) / 0.7),
  };
});

export function makeFace({ take, quad, store }) {
  const eyes = sides.map(() => take((STROKE + 1) * 3, tones.glow));
  for (const o of eyes)
    for (let i = 0; i < STROKE; i++) for (let j = 0; j < 2; j++) quad(o + i * 3 + j, o + i * 3 + j + 1, o + i * 3 + j + 3, o + i * 3 + j + 4);
  const mouth = take((SMILE + 1) * 2, tones.glow);
  for (let i = 0; i < SMILE; i++) quad(mouth + i * 2, mouth + i * 2 + 1, mouth + i * 2 + 2, mouth + i * 2 + 3);
  const cloth = take((DROP + 1) * AROUND, tones.pink);
  for (let i = 0; i < DROP; i++)
    for (let j = 0; j < AROUND; j++) {
      const a = cloth + i * AROUND + j,
        b = cloth + i * AROUND + ((j + 1) % AROUND);
      quad(a, b, a + AROUND, b + AROUND);
    }

  const a = new T.Vector3();
  // A point on his face, in metres across and up from dead ahead.
  const stamp = (k, m, x, y, lift) => {
    const u = x / R,
      v = y / R,
      r = R + lift;
    store(k, a.set(r * sin(u) * cos(v), r * sin(v), r * cos(u) * cos(v)).applyMatrix4(m));
  };

  function eye(m, P, o, s, rest) {
    const big = 1 + 0.2 * P.pupil,
      lid = (0.26 + 0.62 * P.lid) * (1 - P.shock),
      slope = P.slope < 0 ? 0.44 - 0.16 * P.slope : 0.44 - 0.56 * P.slope;
    // Without the cloth over them his eyes still end above the grin.
    const sill = mix(-1, -0.055 - EYE.y, ease(P.mask * 4)),
      cx = s * EYE.x + P.gx,
      cy = EYE.y + P.gy;
    // A wink is a happy face with one eye open.
    const wide = s < 0 ? P.wink * P.happy : 0,
      open = rest + wide;
    for (const l of LAYERS) l.w = l.id === 'open' ? open * big : l.id === 'happy' ? P.happy - wide : P[l.id];
    // The lid is one straight cut, and its slope is his eyebrow. One can sit
    // lower than the other. It lifts out of the way while another mood takes
    // over, but a blink closes under it: his eyes never go round on the way.
    const top = EYE.h * big * (1 - 2 * lid) - 0.09 * max(0, s * P.smirk),
      up = 0.5 * (1 - min(1, (open + P.blink) * 1.4));
    for (let i = 0; i <= STROKE; i++) {
      const n = i * 4;
      let ax = 0,
        ay = 0,
        bx = 0,
        by = 0;
      for (const { stroke: S, mirror, w } of LAYERS) {
        if (!w) continue;
        if (mirror && s > 0) {
          ax -= w * S[n + 2];
          ay += w * S[n + 3];
          bx -= w * S[n];
          by += w * S[n + 1];
        } else {
          ax += w * S[n];
          ay += w * S[n + 1];
          bx += w * S[n + 2];
          by += w * S[n + 3];
        }
      }
      ay = max(sill, min(ay, top + slope * ax * s + up));
      by = max(sill, min(by, top + slope * bx * s + up));
      // The middle point keeps the white on top of the curve of the skull.
      stamp(o + i * 3, m, cx + ax, cy + ay, 0.007);
      stamp(o + i * 3 + 1, m, cx + (ax + bx) / 2, cy + (ay + by) / 2, 0.009);
      stamp(o + i * 3 + 2, m, cx + bx, cy + by, 0.007);
    }
  }

  // Crooked, higher on one side.
  function grin(m, P) {
    const w = clamp01(P.mask * 1.6 - 0.5);
    for (let i = 0; i <= SMILE; i++) {
      const u = (i / SMILE) * 2 - 1,
        x = u * 0.18 * w + 0.012,
        y = -0.135 + 0.035 * u * u + 0.022 * u;
      stamp(mouth + i * 2, m, x, y, 0.006);
      stamp(mouth + i * 2 + 1, m, x, y - 0.082 * w * sqrt(max(0, 1 - u * u)) * (1 + 0.15 * u), 0.006);
    }
  }

  function bandana(m, P, sway) {
    const brow = (P.brow < 0 ? 0.72 : 1) * P.brow,
      chin = -0.62;
    for (let j = 0; j < AROUND; j++) {
      const c = COLUMNS[j],
        edge = c.rise + c.bend * brow - P.mask * (0.35 + 0.65 * c.front) * 0.78;
      for (let i = 0; i <= DROP; i++) {
        const v = i / DROP,
          q = edge - (v * c.length) / R,
          r = R + 0.034 + 0.055 * c.front * c.front * (1 - 0.5 * abs(2 * v - 1)),
          on = max(q, chin);
        let rr = r * cos(on),
          y = r * sin(on),
          x = 0;
        if (q < chin) {
          const e = (chin - q) * R;
          y -= e * 0.93;
          rr -= e * 0.16;
          x = sway * e;
          rr += abs(sway) * e * 0.3;
        }
        store(cloth + i * AROUND + j, a.set(rr * c.sin + x, y, rr * c.cos).applyMatrix4(m));
      }
    }
  }

  // `m` is where his head is, `sway` how far the point of the bandana swings.
  return function draw(m, P, sway) {
    let rest = 1;
    for (const k of FACES) rest -= P[k];
    for (let i = 0; i < 2; i++) eye(m, P, eyes[i], sides[i], max(0, rest));
    grin(m, P);
    bandana(m, P, sway);
  };
}
