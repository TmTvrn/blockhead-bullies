// Her face: cut into the yellow plate by the same knife as saw's, bomb's and walker's (bullies-v2/kit/face.js draws the holes), but her own outlines: a heavy lid, three lashes, a crooked zigzag.
// The kit knows only the three; this drives its panel by the uniforms it hands out. Same calls as there: express(mood, k), look(x, y), glow, brow, flash, tick(dt), settle().
import { makeFace, pair } from '../../../bullies-v2/kit/face.js';
const { min, max, abs, exp, sin, cos, sqrt } = Math,
  START = [0, 34, 68, 108, 112];
// One eye, the right one in the picture; the other is its mirror. Hundredths of the plate's width.
const EYE = {
  haughty: [4, 4, 17, 9, 27, 13, 28, 26, 32.5, 15, 39, 24, 38.5, 12.5, 47, 15, 41, 6, 31, -1, 16, -2],
  sly: [4, 3, 17, 7, 27, 9, 29, 21, 33, 11, 40, 19, 39, 9, 47, 11, 41, 3, 30, -1, 16, -1.5],
  shut: [5, 12, 18, 4.5, 31, 5, 42, 14, 40, 5, 48, 5, 39, -1, 43, -8, 32, -3.5, 28, -12, 24, -4, 12, -1],
  joy: [4, 4, 12, 19, 22, 25, 24, 35, 29, 25, 37, 32, 36, 21, 46, 23, 42, 13, 45, 3, 35, 10, 24, 15, 13, 11],
  wide: [7, 6, 9, 24, 22, 30, 32, 28, 37, 35, 38, 24, 46, 27, 41, 16, 40, 5, 27, -3, 13, -2],
  rage: [4, -2, 6, 9, 20, 18, 33, 24, 35, 33, 38, 25, 45, 30, 42, 19, 47, 18, 38, 5, 27, -3, 13, -5],
};
const MOUTH = {
  smirk: [
    [-24, -23, -14, -19, -5, -24, 6, -18, 17, -21, 35, -8, 27, -28, 16, -26, 7, -35, -4, -29, -13, -33, -19, -25],
  ],
  beam: [
    [
      -39, -8, -28, -14, -19, -9.5, -9, -16, 0, -10.5, 9, -16, 19, -9.5, 28, -14, 39, -8, 33, -29, 25, -26, 17, -39, 9,
      -31, 0, -43, -9, -31, -17, -39, -25, -26, -33, -29,
    ],
    [
      [-9, -12, 0, -9, 0, -23, -8, -23],
      [2, -9, 9, -12, 9, -23, 2, -23],
    ],
  ],
  ho: [
    [-18, -7, -8, -10, 0, -7, 8, -10, 18, -7, 34, -36, 22, -44, 11, -39, 0, -44, -11, -39, -22, -44, -34, -36],
    [
      [-10, -8, 0, -6, 0, -18, -11, -18],
      [2, -6, 10, -8, 11, -18, 2, -18],
    ],
  ],
  hoo: [
    [-13, -9, 0, -12, 13, -9, 22, -31, 11, -37, 0, -33, -11, -37, -22, -31],
    [
      [-8, -10, 0, -9, 0, -19, -8, -19],
      [2, -9, 8, -10, 8, -19, 2, -19],
    ],
  ],
  o: [[-8, -14, 0, -11, 8, -14, 11, -29, 0, -35, -11, -29]],
  pout: [[-15, -31, -8, -22, 0, -26, 8, -22, 15, -31, 8, -28, 0, -33, -8, -28]],
  grit: [
    [
      -30, -13, -18, -16, -8, -12, 2, -16, 12, -12, 21, -16, 31, -12, 27, -34, 17, -30, 8, -35, -2, -30, -11, -35, -20,
      -30, -27, -34,
    ],
    [
      [-12, -14, -3, -13, -3, -22, -11, -22],
      [1, -14, 9, -13, 9, -22, 1, -22],
    ],
  ],
};
const MOODS = {
  idle: ['haughty', 'smirk'],
  sly: ['sly', 'smirk'],
  beam: ['joy', 'beam'],
  proud: ['haughty', 'beam'],
  ho: ['joy', 'ho'],
  hoo: ['joy', 'hoo'],
  gasp: ['shut', 'o'],
  shock: ['wide', 'o'],
  rage: ['rage', 'grit'],
  pout: ['shut', 'pout'],
  blink: ['shut', ''],
};
const points = (l, s = 1) => {
  const out = [];
  for (let i = 0; i < l.length; i += 2) out.push([(l[i] * s) / 100, l[i + 1] / 100]);
  let a = 0;
  out.forEach((p, i) => {
    const q = out[(i + 1) % out.length];
    a += p[0] * q[1] - q[0] * p[1];
  });
  return a < 0 ? out.reverse() : out;
};
const CUT = Object.fromEntries(
  Object.entries(MOODS).map(([n, [e, m]]) => [
    n,
    {
      eyes: [points(EYE[e], -1), points(EYE[e])],
      mouth: m && points(MOUTH[m][0]),
      teeth: m ? (MOUTH[m][1] ?? []).map((t) => points(t)) : [],
    },
  ]),
);
export function makeQueenFace(o) {
  const kit = makeFace('walker', o),
    u = kit.uniforms,
    P = u.uP.value,
    L = u.uL.value,
    B = u.uB.value,
    lines = [0, 1, 2].map(() => ({ p: [], v: [], to: [], goal: null }));
  let mood = '',
    kept = 'idle',
    teeth = [],
    grow = 0,
    lx = 0,
    ly = 0,
    gx = 0,
    gy = 0,
    warm = 0,
    brow = 0,
    much = 1,
    time = 0;
  const put = (l, goal) => {
      l.goal = l.to = goal;
      l.p = goal.map((p) => [...p]);
      l.v = goal.map(() => [0, 0]);
    },
    tidy = (l) => {
      const on = l.p.map((p, i) => {
        const q = l.p[(i + 1) % l.p.length];
        return abs(p[0] - q[0]) + abs(p[1] - q[1]) > 0.0012;
      });
      if (on.filter(Boolean).length > 2) {
        l.p = l.p.filter((_, i) => on[i]);
        l.v = l.v.filter((_, i) => on[i]);
      }
    };
  function aim(snap) {
    const E = CUT[mood],
      M = CUT[kept],
      goals = [E.eyes[0], E.eyes[1], M.mouth];
    lines.forEach((l, i) => {
      const g = goals[i];
      if (l.goal === g && !snap) return;
      if (snap || !l.goal) return put(l, g);
      tidy(l);
      const cap = (i < 2 ? 34 : 40) - g.length;
      if (l.p.length > cap) l.p.length = l.v.length = cap;
      const w = pair(l.p, g);
      l.to = w.map(([, j]) => g[j]);
      const p = w.map(([k]) => [...l.p[k]]),
        v = w.map(([k]) => [...l.v[k]]);
      Object.assign(l, { p, v, goal: g });
    });
    if (M.teeth.length) teeth = M.teeth;
    if (snap) grow = +!!M.teeth.length;
  }
  function write() {
    lines.forEach((l, k) => {
      const b = [9, 9, -9, -9];
      l.p.forEach(([a, c], i) => {
        if (k < 2) {
          const top = max(0, min(1, (c - 0.02) / 0.2)),
            inner = 1 - min(1, abs(a) / 0.44);
          c += brow * top * (0.055 * inner - 0.014 * (1 - inner)) + ly * 0.02;
          a += lx * 0.022;
        }
        P[START[k] + i].set(a, c);
        b[0] = min(b[0], a);
        b[1] = min(b[1], c);
        b[2] = max(b[2], a);
        b[3] = max(b[3], c);
      });
      L[k].y = l.p.length;
      B[k].set(...b);
    });
    for (let i = 0; i < 2; i++) {
      const t = teeth[i],
        on = t && grow > 0.02;
      L[3 + i].y = on ? 4 : 0;
      if (on) {
        const top = max(...t.map((p) => p[1]));
        t.forEach(([a, c], j) => P[START[3 + i] + j].set(a, top - (top - c) * grow));
      }
    }
    u.uHotK.value = 0;
  }
  const face = {
    parts: kit.parts,
    mesh: kit.mesh,
    uniforms: u,
    glow: 0,
    brow: 0,
    flash: 0,
    flinch: 0,
    reduce: false,
    moods: Object.keys(MOODS),
    get mood() {
      return mood;
    },
    express(next) {
      if (!CUT[next]) next = 'idle';
      if (next === mood) return;
      const first = !mood;
      mood = next;
      if (next !== 'blink') kept = next;
      aim(first);
    },
    look(a = 0, b = 0) {
      gx = max(-1, min(1, a));
      gy = max(-1, min(1, b));
    },
    tick(dt = 0) {
      dt = min(dt, 0.25);
      time += dt;
      const w = 52,
        z = face.reduce ? 0.97 : 0.68,
        e = exp(-z * w * dt),
        W = w * sqrt(1 - z * z),
        c = cos(W * dt),
        s = sin(W * dt),
        soft = (r) => 1 - exp(-dt * r);
      for (const l of lines)
        l.p.forEach((p, i) => {
          const v = l.v[i],
            t = l.to[i];
          for (let k = 0; k < 2; k++) {
            const x = p[k] - t[k],
              b = (v[k] + z * w * x) / W;
            p[k] = t[k] + e * (x * c + b * s);
            v[k] = e * (v[k] * c - (x * W + z * w * b) * s);
          }
        });
      grow += (+!!CUT[kept].teeth.length * much - grow) * soft(38);
      lx += (gx - lx) * soft(22);
      ly += (gy - ly) * soft(22);
      brow += (max(-1.5, min(1.5, face.brow)) - brow) * soft(26);
      warm += (face.glow - warm) * soft(20);
      u.uGlow.value = warm * (1 + (face.reduce ? 0 : 0.05 * sin(time * 31)));
      u.uFlashK.value = face.flash;
      u.uLook.value.set(lx, ly);
      write();
    },
    settle() {
      aim(true);
      brow = face.brow;
      lx = gx;
      ly = gy;
      warm = face.glow;
      face.tick(0);
    },
  };
  face.express('idle');
  face.tick(0);
  return face;
}
