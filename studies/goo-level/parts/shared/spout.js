// A pipe mouth in a wall that lets slime run out.
import { bolt } from '../../view/shapes/lacquer.js';

const { sin, cos, PI, hypot, min, max } = Math;

// The violet pipe with its collar on the wall, brass rings, eight bolts, and dark at its back.
function buildPipe(ctx, id, [x, y, z], r, back) {
  const K = ctx.shape;
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const darkBoard = new K.Board();
  const mouth = K.at(x, y, z, PI / 2, 0, 0);
  violetBoard.turned(
    [
      [r * 0.86, -back],
      [r, -back],
      [r, -0.3],
      [r * 1.18, -0.26, 1],
      [r * 1.2, 0, 1],
      [r * 0.9, 0.02, 1],
      [r * 0.86, -0.1],
      [r * 0.86, -back],
    ],
    36,
    { at: mouth },
  );
  violetBoard.turned(
    [
      [r * 1.0, -back + 0.02],
      [r * 1.5, -back + 0.02, 1],
      [r * 1.5, -back + 0.2, 1],
      [r, -back + 0.26],
    ],
    36,
    { at: mouth },
  );
  brassBoard.turned(
    [
      [r, -back * 0.55 - 0.08],
      [r * 1.08, -back * 0.55 - 0.06, 1],
      [r * 1.08, -back * 0.55 + 0.06, 1],
      [r, -back * 0.55 + 0.08],
    ],
    36,
    { at: mouth },
  );
  darkBoard.turned(
    [
      [0, -back + 0.3],
      [r * 0.87, -back + 0.3],
    ],
    30,
    { at: mouth },
  );
  brassBoard.turned(
    [
      [r * 0.855, -back + 0.3],
      [r * 0.85, -0.08],
    ].reverse(),
    36,
    { at: mouth },
  );
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + 0.2;
    bolt(
      K,
      brassBoard,
      0,
      0,
      0,
      r * 0.1,
      mouth.clone().multiply(K.at(r * 1.3 * cos(a), -back + 0.2, r * 1.3 * sin(a))),
    );
  }
  ctx.still(id, [violetBoard.take('violet'), brassBoard.take('brass'), darkBoard.take('dark')]);
}

// The line the slime follows out of the pipe: [forward, up in radii]. It fills the lower half up to the rim and bends over the lip as one thick tongue: only then does it fall.
const tongueLine = (r, back) => [
  [-back + 0.35, -0.34],
  [-0.55 * r, -0.34],
  [-0.1, -0.35],
  [0.24 * r, -0.4],
  [0.46 * r, -0.58],
  [0.58 * r, -0.86],
  [0.64 * r, -1.25],
  [0.68 * r, -1.75],
];

const mix = (a, b, k) => a + (b - a) * k;

function buildTongue(ctx, id, [x, y, z], r, back) {
  const path = tongueLine(r, back);
  const last = path.length - 1;
  const point = (j) => path[max(0, min(last, j))];
  const surface = (u, v) => {
    const along = v * last;
    const i = min(last - 1, Math.floor(along));
    const k = along - i;
    // smooth line through the points: 0 = forward, 1 = up
    const onLine = (axis) => {
      const [a, b, c, d] = [point(i - 1)[axis], point(i)[axis], point(i + 1)[axis], point(i + 2)[axis]];
      return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3);
    };
    const step = [point(i + 1)[0] - point(i)[0], (point(i + 1)[1] - point(i)[1]) * r];
    const next = [point(i + 2)[0] - point(i + 1)[0] || step[0], (point(i + 2)[1] - point(i + 1)[1]) * r || step[1]];
    const forward = mix(step[0], next[0], k);
    const up = mix(step[1], next[1], k);
    const length = hypot(forward, up);
    // From a half full pipe to a round tongue between 0.3 and 0.66 of the way.
    const out = max(0, min(1, (v - 0.3) / 0.36));
    const round = out * out * (3 - 2 * out);
    const a = -u * PI * 2;
    const end = v > 0.985 ? 0.5 : 1;
    const across = r * mix(0.84 * cos(a), 0.68 * cos(a), round) * end;
    const thick =
      r *
      mix(
        min(0.84 * sin(a), 0.14 + 0.03 * sin(cos(a) * 5)) + 0.34,
        0.27 * sin(a) * (1 + 0.12 * sin(cos(a) * 6 + 1)),
        round,
      ) *
      end;
    return [x + across, y + onLine(1) * r + (thick * forward) / length, z + onLine(0) - (thick * up) / length];
  };
  ctx.still(id, [ctx.shape.skin('slime', 'tongue', surface, 40, 40, true)]);
}

// [x, y, z]: the middle of the mouth, r: its radius, floor: how deep the slime falls, back: how far the wall is behind it.
export function spout(ctx, id, middle, r, floor, back = 1.4) {
  const [x, y, z] = middle;
  buildPipe(ctx, id, middle, r, back);
  buildTongue(ctx, id, middle, r, back);
  ctx.slime?.fall?.(id, {
    from: [x, y - r * 1.05, z + 0.6 * r],
    to: [x, floor, z + 0.6 * r + 0.45],
    w: r * 1.36,
    r: r * 0.28,
  });
}
