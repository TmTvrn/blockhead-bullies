// Set dressing of p3, the wringer hall: every deck becomes a machine (seams, screws, ribs, lit portholes), a long shaft with big gears drives it all from the north,
// pipes and gauges stand outside the way, a nozzle drips on the wet belt, and somebody here eats too much PEP.
import { dripAt, flushDrips, gearParts, gearShadow, lampAt, stripes, trim } from '../../view/shapes/fittings.js';
import { many } from '../../view/shapes/instanced.js';
import { UP, Y } from './places.js';

const { PI, abs } = Math;
const id = 'p3';

// the shaft that drives everything: north of the belts, low, with a big gear at every machine
const SHAFT_Z = -86.35;
const SHAFT_Y = Y - 0.7;
const GEARS = [9.2, 14.2, 19.2, 55.6, 60, 64.8];
// a high pipe bridge behind the machines (south), it feeds the upper wringers and looks good
const BRIDGE_Z = -68.9;
// the nozzle over the wet belt: a tube out of the north, a rose, and drops that never end
const NOZZLE_X = 62;

function bridgePipe(ctx, board, y, r, x0, x1) {
  const { shape: K } = ctx;
  board.turned(
    [
      [0, 0],
      [r, 0],
      [r, x1 - x0],
      [0, x1 - x0],
    ],
    18,
    { at: K.at(x0, y, BRIDGE_Z, 0, 0, -PI / 2) },
  );
  for (let x = x0 + 1; x < x1; x += 4)
    board.turned(
      [
        [r, -0.16],
        [r + 0.08, -0.16, 1],
        [r + 0.08, 0.16, 1],
        [r, 0.16],
      ],
      18,
      { at: K.at(x, y, BRIDGE_Z, 0, 0, -PI / 2) },
    );
}

function flat(ctx, x, y, z, yaw = 0) {
  const { shape: K } = ctx;
  return K.at(x, y, z, -PI / 2, 0, yaw);
}

// Every deck becomes a machine, with a striped mat wherever a belt or a step begins.
function floors(ctx) {
  const { L, shape: K } = ctx;
  const deck = (x, y) =>
    L.solids.find((s) => s.partId === id && s.skin === 'deck' && abs(s.x - x) < 0.3 && abs(s.top - y) < 0.1);
  trim(ctx, deck(0, Y));
  trim(ctx, deck(24.4, Y));
  trim(ctx, deck(48.6, Y), { sides: 'sew' });
  for (const [x, y] of [
    [25, UP],
    [47.6, UP],
    [39.8, Y],
    [56.4, 53.2],
  ])
    trim(ctx, deck(x, y), { drip: y === UP });
  for (const [x, z, w, yaw] of [
    [6.55, -83, 4.4, PI / 2],
    [21.35, -83, 4.4, PI / 2],
    [24.4, -77.5, 5, 0],
    [28.3, -72.4, 3, PI / 2],
    [44.9, -72.4, 4.4, PI / 2],
    [52.85, -83, 4.4, PI / 2],
  ])
    ctx.still(id, stripes(K, w, 0.36, flat(ctx, x, (z > -73 ? UP : Y) - 0.012, z, yaw)));
}

// The shaft that drives everything: north of the belts, low, with a big gear at every machine.
function driveShaft(ctx) {
  const { shape: K } = ctx;
  const board = new K.Board();
  const runs = [
    [8, 20],
    [54.4, 65.6],
  ];
  const big = many(ctx, id, gearParts(26, 1.02, 0.26, 'violet')(K), GEARS.length, {
    shadow: gearShadow(26, 1.02, 0.26)(K),
  });
  for (const [a, c] of runs) {
    const h = c - a;
    board.turned(
      [
        [0, 0],
        [0.15, 0, 0.8],
        [0.15, h, 0.8],
        [0, h],
      ],
      18,
      { at: K.at(a, SHAFT_Y, SHAFT_Z, 0, 0, -PI / 2) },
    );
  }
  ctx.still(id, [board.take('steel')]);
  for (const x of GEARS) {
    board.box(x + 0.62, SHAFT_Y - 1.6, SHAFT_Z, 0.36, 3.8, 0.7, { bevel: 0.07 });
    board.turned(
      [
        [0, -0.26],
        [0.36, -0.26, 0.7],
        [0.4, -0.2, 1],
        [0.4, 0.2, 1],
        [0.36, 0.26, 0.7],
        [0, 0.26],
      ],
      24,
      { at: K.at(x + 0.62, SHAFT_Y, SHAFT_Z, 0, 0, PI / 2) },
    );
  }
  ctx.still(id, [board.take('violet')]);
  return big;
}

// the splash guard along the wet belt: three panes in a frame, open for the eye
function splashGuard(ctx) {
  const { shape: K } = ctx;
  const board = new K.Board();
  for (const x of [57.3, 60.43, 63.56, 66.7]) board.box(x, Y + 1.7, -80.45, 0.18, 5.6, 0.24, { bevel: 0.05 });
  for (const y of [0.1, 4.4]) board.box(62, Y + y, -80.45, 9.6, 0.18, 0.28, { bevel: 0.05 });
  ctx.still(id, [board.take('violet')]);
  for (let i = 0; i < 3; i++) board.box(58.87 + i * 3.13, Y + 2.25, -80.45, 2.9, 4.1, 0.05, { bevel: 0.01 });
  ctx.still(id, [board.take('clear')]);
}

// A high pipe bridge behind the machines (south): it feeds the upper wringers and looks good.
function pipeBridge(ctx) {
  const { shape: K } = ctx;
  const board = new K.Board();
  bridgePipe(ctx, board, 57.2, 0.34, 28.5, 37.2);
  bridgePipe(ctx, board, 56.2, 0.2, 28.5, 37.2);
  /* no further east: there the camera hangs at the press room's checkpoint */ for (const x of [34.4])
    board.hose(
      [
        [x, 57.2, BRIDGE_Z],
        [x, 57.2, BRIDGE_Z - 0.9],
        [x, 56.9, -71.4],
        [x, 55.6, -71.7],
        [x, 54.4, -71.8],
      ],
      0.2,
      14,
      { steps: 22 },
    );
  for (const x of [29.4, 36.6]) {
    board.box(x, 48, BRIDGE_Z + 0.1, 0.55, 19.4, 0.55, { bevel: 0.07 });
    board.box(x, 57.9, BRIDGE_Z, 0.9, 0.5, 1.1, { bevel: 0.08 });
  }
  ctx.still(id, [board.take('violet')]);
}

// The nozzle over the wet belt: a tube out of the north, a rose, and drops that never end.
function nozzle(ctx) {
  const { shape: K } = ctx;
  const board = new K.Board();
  board.hose(
    [
      [NOZZLE_X, 38, -87],
      [NOZZLE_X, 44.6, -87],
      [NOZZLE_X, 46, -86.9],
      [NOZZLE_X, 46.6, -86.3],
      [NOZZLE_X, 46.5, -85.8],
      [NOZZLE_X, 45.9, -85.5],
    ],
    0.24,
    16,
    { steps: 40 },
  );
  board.turned(
    [
      [0.24, 0.9],
      [0.3, 0.86, 0.7],
      [0.34, 0.5, 0.8],
      [0.95, 0.12, 0.8],
      [1, 0, 1],
      [0.9, -0.05, 0.8],
      [0, -0.02],
    ].reverse(),
    32,
    { at: K.at(NOZZLE_X, 45.2, -85.4, -0.25) },
  );
  ctx.still(id, [board.take('violet')]);
  for (const y of [40, 42.6, 44.6])
    board.turned(
      [
        [0.24, -0.12],
        [0.33, -0.12, 1],
        [0.33, 0.12, 1],
        [0.24, 0.12],
      ],
      18,
      { at: K.at(NOZZLE_X, y, -87) },
    );
  ctx.still(id, [board.take('steel')]);
  dripAt(
    ctx,
    id,
    [
      [0, 0],
      [0.55, 0.2],
      [-0.5, 0.35],
      [0.2, -0.6],
      [-0.35, -0.45],
      [0.7, -0.3],
    ].map(([x, z], i) => [NOZZLE_X + x, 45.14, -85.4 + z, 0.5 + 0.12 * (i % 3), 0.12]),
  );
}

// gauges, lamps, tanks that stand outside
function gaugesAndLamps(ctx) {
  for (const [x, y, z, yaw, size] of [
    [29.1, Y, -84.6, -PI / 2, 1.5],
    [52.9, Y, -86.9, -0.6, 1.4],
  ])
    ctx.set(id, 'gauge', { at: [x - (x === 29.1 ? 1.6 : 0), y, z], yaw, size });
  ctx.set(id, 'pump', { at: [22.2, Y, -86.2], yaw: 0.5, size: 1.1 });
  ctx.set(id, 'small-tank', { at: [-5, Y, -80.2], yaw: 0.4, size: 0.9 });
  for (const s of [
    [-6.4, -88],
    [6.3, -88],
  ])
    lampAt(ctx, id, s[0], Y + 0.1, s[1]);
  ctx.light(id, '#ffb45a', 30, [14, Y + 3.2, -86], 13);
  ctx.light(id, '#ffb45a', 30, [24.4, Y + 5, -77.5], 11);
  ctx.light(id, '#b9a6ff', 34, [48.5, UP + 4.6, -80], 15);
  ctx.light(id, '#ffb45a', 24, [61, Y + 4, -85.6], 12);
  ctx.light(id, '#ffb45a', 10, [40.2, Y + 2, -73.4], 6);
}

// who works here
function people(ctx) {
  const P = ctx.props;
  P?.wet?.(id, { at: [51.2, Y, -86.6], yaw: -0.5 });
  P?.lunch?.(id, { at: [38.2, Y, -71.5], yaw: PI - 0.3, size: 0.9 });
  P?.can?.(id, { at: [26.9, Y, -86], down: true, yaw: 1 });
  P?.cans?.(id, { at: [45, Y, -86.4], yaw: 0.4 });
  P?.mark?.(id, { at: [35.6, Y + 4.2, -79.75], yaw: PI, size: 1.4 });
  P?.bucket?.(id, { at: [27.2, Y, -74.4] });
  P?.packs?.(id, { at: [55.4, 53.2, -71.5], yaw: PI - 0.4, size: 0.7 });
}

export default function (ctx) {
  const { shape: K, T } = ctx;
  floors(ctx);
  const big = driveShaft(ctx);
  splashGuard(ctx);
  pipeBridge(ctx);
  nozzle(ctx);
  gaugesAndLamps(ctx);
  people(ctx);
  flushDrips(ctx);
  const M = new T.Matrix4();
  return {
    tick(dt, t) {
      GEARS.forEach((x, i) =>
        big.put(i, M.copy(K.at(x, SHAFT_Y, SHAFT_Z, 0, PI / 2, 0)).multiply(K.at(0, 0, 0, 0, 0, t * 1.4 + i))),
      );
    },
  };
}
