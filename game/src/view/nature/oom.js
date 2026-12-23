// Old Oom. A hill on the horizon that breathes, with a fortress for a hat. He
// sleeps through the whole valley, better and better the more of his small ones
// are free, and at the very end he sneezes.
import * as T from 'three';
import { clamp01, ease, mix } from '../../core/math.js';
import { FINALE as F } from '../../game/beats.js';
import { SNORE } from '../../game/hums/hums.js';
import { Soup } from '../../actors/natives/bake.js';
import { BACK, SHAPE, TIP, arm, bubble, cheeks, eye, hill, moss, mouth, mouthAt, puff, skin, sprout, tip } from '../../actors/natives/oom.js';

const { sin, cos, PI, min, max, hypot, exp, floor } = Math;
// The middle of the fortress. Everything here is measured from it.
export const HEAD = { x: 0, y: 80, z: -727 };
// Farther than this he is drawn nearer and smaller, together with his hat.
const LANDMARK = 235;
// While somebody climbs on him he holds his breath.
const STILL = { from: 125, to: 165 };
// From the valley floor up to where the hat sits.
const TALL = -SHAPE.floor - 38;

// He is already smiling when the picture cuts to him.
const GLAD = F.smile - F.sneeze - 0.15;

// How far the hat has moved with his head, and how it leans.
export const hat = { x: 0, y: 0, z: 0, rx: 0, rz: 0 };
// Where the strap runs, under his mouth.
export const chin = [[-26, -39, 26], ...[[-0.52, 0.6], [-0.7, 0.36], [-0.68, 0.02], [0, -0.13], [0.68, 0.02], [0.7, 0.36], [0.52, 0.6]].map(([x, y]) => skin(x / 0.9, y, 1.045)), [26, -39, 26]];

// The right ear, root to tip.
const EAR = {
  asleep: [[76, -76, -52], [116, -34, -60], [158, -34, -56], [178, -96, -40]],
  droop: [[76, -76, -52], [112, -48, -60], [142, -72, -52], [148, -128, -36]],
  perk: [[76, -76, -52], [112, -16, -62], [138, 40, -62], [168, 84, -56]],
  out: [[76, -76, -52], [124, -44, -62], [176, -34, -60], [224, -42, -52]],
  joy: [[76, -76, -52], [112, -14, -62], [158, 26, -60], [196, -8, -48]],
};
// x, y and z of his hand and how far the arm is raised.
const NAP = [98, -124, 20, 0.2];
const LIE = { asleep: NAP, droop: NAP, perk: [116, -112, 18, 0.7], out: [124, -96, 6, 1.2], joy: [128, -84, 8, 2.3] };

export function makeOom({ course, reduce }) {
  const root = new T.Group();
  if (!course.oom) return { root, update() {} };
  // His shape gives a little, his feet stay where they are.
  const flesh = new T.Group();
  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const soup = new Soup(9000, paint);
  soup.mesh.name = 'oom face';
  for (const [name, g] of [['hill', hill()], ['moss', moss()]]) {
    const m = new T.Mesh(g, paint);
    m.name = `oom ${name}`;
    m.frustumCulled = false;
    flesh.add(m);
  }
  flesh.add(soup.mesh);
  root.add(flesh);

  const ear = Float32Array.from({ length: 24 }, (_, i) => EAR.asleep[floor(i / 3) % 4][i % 3] * (i > 11 && i % 3 === 0 ? -1 : 1));
  const speed = new Float32Array(24);
  const hand = [...NAP];
  const line = new Float32Array(9 * 3);
  const m = new T.Matrix4();
  const at = new T.Vector3();
  const quat = new T.Quaternion();
  const turn = new T.Euler();
  const size = new T.Vector3();
  const back = new T.Color(BACK);
  const band = new T.Color(TIP);
  let flat = 0;
  let push = 0;
  let stir = 9;
  let calm = 0;
  let near = 0;
  const view = new T.Frustum();
  const all = new T.Sphere();

  const lay = (g, x, y, z, s, rx = 0, ry = 0, rz = 0) => soup.add(g, m.compose(at.set(x, y, z), quat.setFromEuler(turn.set(rx, ry, rz)), size.setScalar(s)));
  const stick = (g) => soup.add(g, m.identity());

  // What he does `c` seconds into the end. Before that he sleeps.
  function act(c, now) {
    const o = { ears: 'asleep', eyes: ['shut', 'shut'], mouth: 'sleep', gape: 0, flat: 0, tilt: 0, x: 0, y: 0 };
    const w = c - F.sneeze;
    if (c < F.stir) {
      const good = calm > 0.45;
      if (!good) o.ears = 'droop';
      o.eyes.fill(good ? 'shut' : 'worried');
      o.mouth = calm > 0.8 ? 'smile' : good ? 'sleep' : 'sad';
      if (stir < 2) {
        // Something tickles. One eye, and it is not worth it.
        if (stir < 1.1) o.ears = 'perk';
        if (calm > 0.2 && stir > 0.35 && stir < 1.3) o.eyes[floor(calm * 10) % 2] = 'peek';
        o.tilt = 0.02 * sin(stir * 7) * (1 - stir / 2);
      }
    } else if (w < 0) {
      const u = (c - F.stir) / (F.sneeze - F.stir);
      Object.assign(o, { ears: 'perk', mouth: 'open', gape: 0.16 + 0.34 * u * u, flat: -0.1 * ease(u), tilt: 0.012 * sin(c * 24) * u });
      o.eyes.fill('squeeze');
    } else if (w < 0.55) {
      Object.assign(o, { ears: 'out', mouth: 'open', gape: 1 - 0.3 * w / 0.55, flat: 0.17 * (1 - w / 0.55) });
      o.eyes.fill('squeeze');
    } else if (w < 3.7) {
      const blink = [1.1, 1.45].some((b) => w > b && w < b + 0.13);
      Object.assign(o, { ears: 'perk', mouth: 'open', gape: 0.24, y: w > 1.7 ? 1 : 0, x: w > 2.3 ? -1 : 0 });
      o.eyes.fill(blink ? 'shut' : 'wide');
    } else if (w < 6.8) {
      // Eight hundred years is a long nap.
      const u = (w - 3.7) / 3.1;
      const g = sin(PI * clamp01(u)) ** 0.7;
      Object.assign(o, { ears: u > 0.12 && u < 0.86 ? 'out' : 'asleep', mouth: 'open', gape: 0.12 + 0.95 * g, flat: -0.075 * g, tilt: 0.03 * sin(u * PI) });
      o.eyes.fill(u > 0.16 && u < 0.84 ? 'squeeze' : 'shut');
    } else if (w < GLAD) {
      Object.assign(o, { ears: 'out', mouth: 'wavy', tilt: 0.1 * sin((w - 6.8) * 17) * (1 - (w - 6.8) / (GLAD - 6.8)) });
      o.eyes.fill('squeeze');
    } else {
      Object.assign(o, { ears: 'joy', mouth: 'smile', x: floor(now / 2.7) % 3 - 1 });
      o.eyes.fill(w < 9.5 || now % 5.2 > 3.4 ? 'glad' : now % 3.1 < 0.12 ? 'shut' : 'open');
    }
    return o;
  }

  function ears(pose, t, dt) {
    const step = min(dt, 0.04);
    for (let e = 0; e < 2; e++) for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) {
      const i = (e * 4 + j) * 3 + k;
      const sway = k === 1 && !reduce ? 2.4 * j * sin(t * 0.9 + e * 1.3 - j * 0.5) : 0;
      const want = EAR[pose][j][k] * (e && k === 0 ? -1 : 1) + sway;
      if (!j) ear[i] = want;
      else {
        speed[i] += ((want - ear[i]) * (74 - 14 * j) - (7.5 - j) * speed[i]) * step;
        ear[i] += speed[i] * step;
      }
    }
    for (let e = 0; e < 2; e++) {
      for (let i = 0; i < 9; i++) {
        const u = min(2.9999, i * 3 / 8);
        const j = floor(u);
        const f = u - j;
        for (let k = 0; k < 3; k++) {
          const p = (n) => ear[(e * 4 + max(0, min(3, n))) * 3 + k];
          const [a, b, c, d] = [p(j - 1), p(j), p(j + 1), p(j + 2)];
          line[i * 3 + k] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
        }
      }
      soup.tube(line, 5, 21, 17, () => back, 9);
      soup.tube(line.subarray(12, 18), 2, 18, 17.4, () => band, 9);
      soup.tube(line.subarray(15), 4, 16.4, 12, () => back, 9);
      const i = e * 12 + 9;
      lay(tip(), ear[i], ear[i + 1], ear[i + 2], 1);
    }
  }

  return {
    root,
    bind(stage) {
      flat = push = near = 0;
      stir = 9;
      calm = stage.freed / max(1, stage.hums.total);
    },
    update(stage, t, dt) {
      const h = stage.hero;
      const c = stage.finale ? stage.time - stage.finale.from : -1;
      const asleep = c < F.stir;
      stir += dt;
      calm += (stage.freed / max(1, stage.hums.total) - calm) * min(1, dt * 0.8);
      const far = clamp01((hypot(h.x - HEAD.x, h.y - HEAD.y, h.z - HEAD.z) - STILL.from) / (STILL.to - STILL.from));
      near += ((asleep ? far : 1) - near) * min(1, dt * 2);
      const o = act(c, t);

      // In through the nose, out through a bubble.
      const b = stage.time % SNORE.every;
      const out = ease(clamp01((b - SNORE.out) / (SNORE.end - SNORE.out)));
      const lung = b < SNORE.in ? ease(b / SNORE.in) : 1 - out;
      const want = o.flat - (asleep || c > F.sneeze + GLAD ? 0.022 * lung * near : 0);
      const step = min(dt, 0.04);
      push += ((want - flat) * (asleep ? 60 : 210) - (asleep ? 14 : 11) * push) * step;
      flat += push * step;
      if (asleep && near < 0.01) flat = push = 0;
      const wide = 1 + flat * 0.45;
      flesh.scale.set(wide, 1 - flat, wide);
      flesh.position.y = SHAPE.floor * flat;
      flesh.rotation.z = asleep ? o.tilt * near : o.tilt;
      // The hat rides on the top of his head.
      hat.y = -flat * TALL;
      hat.x = -flesh.rotation.z * TALL;
      hat.rz = flesh.rotation.z;

      soup.begin();
      ears(o.ears, t, dt);
      const lie = LIE[o.ears];
      for (let i = 0; i < 4; i++) hand[i] = mix(hand[i], lie[i], 1 - exp(-7 * dt));
      const wave = o.ears === 'joy' ? 0.3 * sin(t * 7) : 0;
      for (const s of [-1, 1]) lay(arm(), s * hand[0], hand[1], hand[2], 1, -0.2, 0, s * hand[3] + (s > 0 ? wave : 0));
      o.eyes.forEach((kind, i) => stick(eye(kind, i * 2 - 1, kind === 'wide' || kind === 'open' ? o.x : 0, kind === 'wide' ? o.y : 0)));
      stick(cheeks());
      const [mx, my, mz] = mouthAt;
      if (o.mouth !== 'open') stick(mouth(o.mouth));
      else lay(mouth('open'), mx * (1 - o.gape), my * (1 - o.gape), mz * (1 - o.gape), o.gape);
      if (asleep && b < SNORE.end + 0.9) {
        const r = 15 * near * (0.14 + 0.1 * (1 - lung) * (b < SNORE.out ? 1 : 0) + 0.86 * out);
        if (r > 0.3) lay(bubble(), 19 + r * 0.5, my + 10 + r * 0.35, mz + 4 + r, r);
      }
      if (c > F.sneeze && c < F.sneeze + 1.5) {
        const u = (c - F.sneeze) / 1.5;
        const d = 1 - (1 - u) ** 3;
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4;
          const s = (7 + 5 * (i % 3)) * sin(PI * min(1, u * 0.88 + 0.12)) ** 0.8;
          if (s > 0.2) lay(puff(), sin(a) * 74 * d * (0.4 + i % 4 * 0.2), my + cos(a) * 34 * d, mz + 12 + (70 + i % 3 * 26) * d, s, 0, a, a);
        }
      }
      if (c > F.off) {
        const u = c - F.off;
        lay(sprout(), 0, -40, -30, 1.5 * max(0.001, 1 - exp(-6 * u) * cos(u * 13)), 0, 0, 0.12 * sin(t * 1.4));
      }
      soup.end();
    },
    frame(camera) {
      const { x, y, z } = camera.position;
      const k = min(1, LANDMARK / hypot(HEAD.x - x, HEAD.y - y, HEAD.z - z));
      root.position.set(x + (HEAD.x - x) * k, y + (HEAD.y - y) * k, z + (HEAD.z - z) * k);
      root.scale.setScalar(k);
      all.center.set(0, -60, -40).multiplyScalar(k).add(root.position);
      all.radius = 245 * k;
      root.visible = view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(all);
    },
    event(e) {
      if (e.type === 'oomStir' && !e.finale) stir = 0;
    },
  };
}
