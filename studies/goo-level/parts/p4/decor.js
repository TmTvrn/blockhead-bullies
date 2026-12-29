// Set dressing of p4, the slime lift and the throwing ground: decks as machines, the pipe that feeds the tap, a crane rail with hanging sponges over the pool,
// floats with lamps, and the camp of the thrower.
import { lampAt, stripes, trim } from '../../view/shapes/fittings.js';
import { HI, LO, X } from './places.js';

const { PI, abs, sin } = Math;
const id = 'p4';

// a crane rail across the pool, with sponges on hooks: this is where the thrower gets them
const RAIL_Y = 66;
const RAIL_X = 94.6;

// Decks as machines, a striped mat at every edge that matters.
function floors(ctx) {
  const { shape: K, L } = ctx;
  const deck = (x, z) =>
    L.solids.find((s) => s.partId === id && s.skin === 'deck' && abs(s.x - x) < 0.3 && abs(s.z - z) < 0.3);
  const flat = (x, y, z, yaw = 0) => K.at(x, y - 0.012, z, -PI / 2, 0, yaw);
  trim(ctx, deck(71, -83.5));
  trim(ctx, deck(77.6, -78.3), { drip: false });
  trim(ctx, deck(X, -90.1));
  trim(ctx, deck(X, -107.7));
  trim(ctx, deck(X, -125.9));
  trim(ctx, deck(89.4, -109.6));
  ctx.still(id, stripes(K, 4.4, 0.36, flat(74.6, LO, -83.5, PI / 2)));
  ctx.still(id, stripes(K, 4.4, 0.36, flat(77.4, HI, -87, 0)));
  ctx.still(id, stripes(K, 5, 0.36, flat(X, HI, -93.6, 0)));
}

// A crane rail across the pool, with sponges on hooks: this is where the thrower gets them.
function craneRail(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  b.box(RAIL_X, RAIL_Y, -107, 0.5, 0.8, 27, { bevel: 0.08 });
  b.box(RAIL_X, RAIL_Y - 0.5, -107, 1.1, 0.2, 27, { bevel: 0.05 });
  for (const z of [-94.2, -119.8]) {
    b.box(RAIL_X + 2.6, 59, z, 0.7, 15.4, 0.7, { bevel: 0.08 });
    b.box(RAIL_X + 1.2, RAIL_Y + 0.3, z, 3.4, 0.6, 0.7, { bevel: 0.08 });
    b.plate(
      [
        [0, 0],
        [2.4, 0],
        [2.4, -2.4],
      ],
      -0.12,
      0.12,
      { bevel: 0.04, at: K.at(RAIL_X + 0.2, RAIL_Y, z) },
    );
    b.box(RAIL_X + 2.6, 52.6, z, 1.5, 1.2, 1.5, { bevel: 0.1 });
  }
  ctx.still(id, [b.take('violet')]);
  const hang = [];
  for (let i = 0; i < 4; i++) {
    b.box(0, 0.05, 0, 0.7, 0.35, 0.7, { bevel: 0.06 });
    const v = b.take('violet');
    b.hose(
      [
        [0, -0.1, 0],
        [0, -2.5, 0],
      ],
      0.05,
      8,
      { steps: 1 },
    );
    b.hose(
      [
        [0, -2.4, 0],
        [0.24, -2.6, 0],
        [0.2, -2.9, 0],
        [-0.1, -2.95, 0],
        [-0.22, -2.75, 0],
      ],
      0.06,
      8,
      { steps: 14 },
    );
    const s = b.take('steel');
    const foam = K.soft(
      'foam',
      'hung',
      (x, y, z) => {
        const q = [abs(x) - 0.5, abs(y + 3.5) - 0.42, abs(z) - 0.5].map((a) => Math.max(0, a));
        return (Math.hypot(...q) - 0.18 + 0.1 * (K.noise(x * 3 + i * 7, y * 3, z * 3) - 0.5)) * 0.8;
      },
      [
        [-0.9, -4.3, -0.9],
        [0.9, -2.7, 0.9],
      ],
      0.13,
    );
    const g = ctx.moving(id, [v, s, foam]);
    g.position.set(RAIL_X, RAIL_Y - 0.75, -97 - i * 6.6);
    hang.push(g);
  }
  return hang;
}

// Marker lamps in the pool.
function poolLamps(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  for (const [x, z] of [
    [71.4, -99],
    [71, -113.6],
    [87.6, -99.4],
  ]) {
    b.turned(
      [
        [0, -2.2],
        [0.5, -2.2],
        [0.62, -1.9, 0.8],
        [0.62, -1.6, 0.8],
        [0.3, -1.45, 0.8],
        [0.16, -1.3],
        [0.12, 0, 0.6],
        [0.3, 0.06, 1],
        [0.3, 0.16, 1],
        [0, 0.18],
      ],
      24,
      { at: K.at(x, HI, z) },
    );
    ctx.still(id, [b.take('violet')]);
    lampAt(ctx, id, x, HI + 0.24, z);
  }
}

function setPieces(ctx) {
  ctx.set(id, 'pump', { at: [73.4, HI, -128.9], yaw: 0.6, size: 0.9 });
  ctx.set(id, 'slime-barrel', { at: [73.9, LO, -88.4], size: 1.1 });
  ctx.set(id, 'slime-barrel', { at: [72.6, LO, -88.7], size: 0.9 });
  ctx.light(id, '#ffb45a', 34, [X, HI + 4, -91], 13);
  ctx.light(id, '#ffb45a', 34, [X, HI + 4.5, -121], 15);
  ctx.light(id, '#c8ffb0', 26, [X, HI + 3, -106], 13);
  ctx.light(id, '#ffb45a', 14, [89.4, HI + 3, -109.6], 8);
  const P = ctx.props;
  P?.crates?.(id, { at: [80, HI, -87.6], yaw: 0.2, size: 0.85 });
  P?.sign?.(id, { at: [73.4, HI, -92.9], yaw: 0.5, size: 1 });
  P?.wrapper?.(id, { at: [72.8, HI, -121.4], yaw: 1 });
  P?.stool?.(id, { at: [79.4, 49, -77.2], yaw: 0.4, size: 0.9 });
  P?.can?.(id, { at: [75.8, 49, -77], yaw: 0.4 });
  P?.packs?.(id, { at: [90.9, HI + 0.4, -108.3], yaw: -0.6, size: 0.7 });
}

export default function (ctx) {
  floors(ctx);
  const hang = craneRail(ctx);
  poolLamps(ctx);
  setPieces(ctx);
  return {
    tick(dt, t) {
      if (!ctx.calm)
        hang.forEach((g, i) => {
          g.rotation.set(0.07 * sin(t * 1.1 + i * 1.7), i, 0.05 * sin(t * 0.9 + i));
        });
    },
  };
}
