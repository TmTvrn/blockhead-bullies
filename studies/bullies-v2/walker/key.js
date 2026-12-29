// His wind-up key: a riveted boss on the back plate, a bow that stands well off it, and the T stem that hangs in front of the bow.
// The key is its own node; its z is the axis.
import { Board, at, circle } from '../kit/solid.js';
const { sin, cos, atan2, PI } = Math,
  RND = at(0, 0, 0, PI / 2, 0, 0),
  Z = [
    [0, 0, 0],
    [0, 0, 1],
  ];
// Two loops of radius R round (+-d, 0), joined over a waist of half height w with curves that run tangent into them.
function bow(d, R, w, n = 12, k = 4) {
  const f = (w * w + d * d - R * R) / (2 * (R - w)),
    h = w + f,
    a = atan2(h, -d),
    c = atan2(-h, d),
    P = [];
  const arc = (x, y, r, a0, a1, m, from = 0) => {
    for (let i = from; i <= m - from; i++) {
      const t = a0 + ((a1 - a0) * i) / m;
      P.push([x + r * cos(t), y + r * sin(t)]);
    }
  };
  arc(d, 0, R, -a, a, n);
  arc(0, h, f, c, -PI - c, k + 1, 1);
  arc(-d, 0, R, PI - a, PI + a, n);
  arc(0, -h, f, PI + c, -c, k + 1, 1);
  return P;
}
export function windKey(at0) {
  const b = new Board(),
    parts = [],
    take = (...a) => parts.push(b.take(...a)),
    m = at(...at0, 0, PI, 0),
    seat = m.clone().multiply(RND),
    axis = { axis: [at0, [0, 0, 1]] };
  b.turned(
    [
      [0.56, 0],
      [0.56, 0.07, 1],
      [0.52, 0.11, 1],
      [0.36, 0.11, 0.5],
      [0.33, 0.2, 1],
      [0.24, 0.2, 1],
      [0.24, 0.02],
    ],
    24,
    { at: seat },
  );
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * PI) / 3;
    b.turned(
      [
        [0.055, 0.1],
        [0.05, 0.135, 1],
        [0, 0.15],
      ],
      7,
      { at: m.clone().multiply(at(0.44 * cos(a), 0.44 * sin(a), 0, PI / 2, 0, 0)) },
    );
  }
  take('head', 'brass', 'key boss', axis);
  b.turned(
    [
      [0.25, 0.04],
      [0, 0.04],
    ].map(([r, y]) => [r, y]),
    14,
    { at: seat },
  );
  take('head', 'dark', 'key socket');
  // Shaft, collar and the round shoulder of the T.
  b.turned(
    [
      [0.15, 0.03],
      [0.15, 0.4, 0.4],
      [0.22, 0.44, 1],
      [0.22, 0.52, 0.6],
    ],
    14,
    { at: RND },
  );
  b.turned(
    [
      [0.22, 0.68],
      [0.22, 0.76, 1],
      [0.17, 0.8, 0.4],
      [0.17, 0.86],
      [0.2, 0.94, 0.5],
      [0.17, 1.03, 1],
      [0.09, 1.08],
      [0, 1.09],
    ],
    14,
    { at: RND },
  );
  take('key', 'brass', 'key stem', { axis: Z });
  b.turned(
    [
      [0, -0.6],
      [0.1, -0.59, 1],
      [0.125, -0.55, 1],
      [0.125, -0.47, 1],
      [0.095, -0.43, 0.6],
      [0.085, -0.22],
      [0.13, -0.17, 0.8],
      [0.13, -0.06, 0.6],
      [0.1, 0],
    ],
    12,
    { at: at(0, 0, 0.93) },
  );
  take('key', 'brass', 'key T', {
    axis: [
      [0, 0, 0.93],
      [0, 1, 0],
    ],
  });
  b.plate(
    bow(0.72, 0.46, 0.25),
    0.5,
    0.69,
    { bevel: 0.035, band: 0.05 },
    [-1, 1].map((s) => circle(0.235, 14, s * 0.72)),
  );
  take('key', 'brass', 'key bow');
  return { node: { name: 'key', parent: 'head', at: at0, turn: [0, PI, 0] }, parts };
}
