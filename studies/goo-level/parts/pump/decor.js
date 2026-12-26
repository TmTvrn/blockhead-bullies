// The old pump room. Three groups: 'pump' the room itself (only while he is in it, all walls with an inside only), 'pumpout' door and hatch,
// 'pumpshell' the iron house as one sees it from the breathing room and from the far deck.
// Acid is bright green everywhere and wears one sign: on the press, over the channel, on both tanks.
import * as T from 'three';
import { panel } from '../../view/engine/surfaces.js';
import { lathe, brass, face } from '../../view/shapes/melted.js';
import { acidSign, inner } from '../../view/shapes/rooms.js';
import { ROOM, DOOR } from './play.js';
const { sin, cos, PI, max, min } = Math,
  TAU = PI * 2;
export default function (ctx) {
  const { L, shape: K } = ctx,
    R = ROOM,
    Y = R.y,
    id = 'pump',
    flat = -PI / 2,
    top = 67,
    foe = L.foes.find((f) => f.id === 'squeezer'),
    acid = L.pools.find((p) => p.partId === id);
  const plates = (m, w, h, kind = 'wall', step = 3.4, hole) => {
    const b = new K.Board(),
      nx = Math.round(w / step),
      ny = Math.round(h / 3.6),
      a = w / nx,
      c = h / ny,
      nuts = [];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const x0 = -w / 2 + i * a,
          y0 = j * c,
          x = x0 + a / 2,
          y = y0 + c / 2;
        if (hole && x0 + a > hole[0] && x0 < hole[1] && y0 < hole[2]) continue;
        b.box(x, y, -0.1, a - 0.05, c - 0.05, 0.2, { bevel: 0.05 });
        for (const s of [-1, 1]) K.screw(nuts, x + s * (a / 2 - 0.28), y + c / 2 - 0.3, 0, 0.09, PI / 2, 0, 0);
      }
    ctx.still(id, [b.take(kind), ...nuts], m);
  };
  const cx = (R.x0 + R.x1) / 2,
    cz = (R.z0 + R.z1) / 2,
    W = R.x1 - R.x0,
    D = R.z1 - R.z0;
  // ---- floor in big plates, worn lane marks where the spray goes, black joints
  {
    const b = new K.Board(),
      nx = 8,
      nz = 7,
      a = W / nx,
      c = 22 / nz;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++)
        b.box(R.x0 + (i + 0.5) * a, Y - 0.15, -156 + (j + 0.5) * c, a - 0.05, 0.3, c - 0.05, { bevel: 0.045 });
    ctx.still(id, [b.take('floor')]);
    b.box(cx, Y - 0.6, -145, W, 0.8, 22, { bevel: 0.02 });
    ctx.still(id, [b.take('dark')]);
    b.box(cx, Y - 1.8, -133.95, W, 3.4, 0.3, { bevel: 0.05 });
    b.box(cx, Y - 0.12, -134.0, W, 0.36, 0.5, { bevel: 0.1 });
    ctx.still(id, [b.take('violet')]);
    // channel: bottom, ends, a line as high as the acid used to stand
    b.box(cx, 48.15, -132, W + 1, 0.3, 4.2, { bevel: 0.03 });
    b.box(cx, 48.45, -129.8, W + 1, 0.6, 0.36, { bevel: 0.12 });
    ctx.still(id, [b.take('violet')]);
    for (const [x, z, y] of [
      [87, -132.6, 0.4],
      [97.5, -131.4, 1.2],
    ])
      ctx.set(id, 'slime-puddle', { at: [x, 48.31, z], yaw: y, size: 0.7 });
    for (let i = 0; i < 9; i++) b.box(R.x0 + 2 + i * 3, 48.33, -132, 0.16, 0.1, 3.8, { bevel: 0.03 });
    ctx.still(id, [b.take('black')]);
  }
  // ---- what the ways of the spray have worn into the floor: a line of steel from post to post, and a cream disc under every shield
  {
    const b = new K.Board();
    for (const x of [86, 92, 98]) b.box(x, Y + 0.004, -145.4, 0.09, 0.03, 11.6, { bevel: 0.01 });
    for (const z of [-147, -141]) b.box(93.6, Y + 0.004, z, 21, 0.03, 0.09, { bevel: 0.01 });
    ctx.still(id, [b.take('steel')]);
    for (const [x, z] of [
      [98, -147],
      [92, -147],
      [92, -141],
      [86, -141],
      [98, -141],
      [86, -147],
    ])
      b.turned(
        [
          [1.2, 0],
          [1.2, 0.022, 0.5],
          [1.05, 0.024],
          [1.05, 0],
        ],
        48,
        { at: K.at(x, Y, z) },
      );
    ctx.still(id, [b.take('cream')]);
  }
  // ---- the long wall on the left: a wainscot, a shelf of barrels, a window with acid behind it; on the right pipes that run into each other
  {
    const b = new K.Board(),
      x = R.x0;
    b.box(x + 0.12, Y + 0.9, -149, 0.24, 1.8, 11, { bevel: 0.08 });
    b.box(x + 0.2, Y + 1.85, -149, 0.42, 0.16, 11.2, { bevel: 0.05 });
    b.box(R.x1 - 0.12, Y + 0.9, -140, 0.24, 1.8, 11, { bevel: 0.08 });
    b.box(R.x1 - 0.2, Y + 1.85, -140, 0.42, 0.16, 11.2, { bevel: 0.05 });
    b.box(x + 0.5, Y + 4.4, -146.8, 1.0, 0.14, 4.6, { bevel: 0.04 });
    for (const z of [-148.6, -145]) b.box(x + 0.4, Y + 4.1, z, 0.8, 0.5, 0.14, { bevel: 0.04 });
    ctx.still(id, [b.take('lilac')]);
    for (let i = 0; i < 9; i++)
      for (const X of [x + 0.26, R.x1 - 0.26])
        b.box(X, Y + 0.9, (X < 90 ? -153.8 : -144.8) + i * 1.2, 0.06, 1.3, 0.8, { bevel: 0.03 });
    ctx.still(id, [b.take('violet')]);
    for (let i = 0; i < 4; i++)
      ctx.set(id, 'slime-barrel', { at: [x + 0.55, Y + 4.47, -148.4 + i * 1.05], yaw: i * 1.3, size: 0.4 });
  }
  // ---- walls
  const hole = [-4.6 + 92 - cx, 4.6 + 92 - cx, 8];
  plates(K.at(cx, Y, R.z0), W, top - Y, 'wall', 3.6, [92 - cx - 4.6, 92 - cx + 4.6, 9]);
  void hole;
  plates(K.at(R.x0, Y, cz - 6.4, 0, PI / 2, 0), D - 13.6, top - Y);
  plates(K.at(R.x0, Y + 4.4, cz + 5.0, 0, PI / 2, 0), 13.6, top - Y - 4.4);
  plates(K.at(R.x1, Y, cz, 0, -PI / 2, 0), D, top - Y);
  {
    const b = new K.Board();
    for (const [x, z] of [
      [R.x0 + 0.3, R.z0 + 0.3],
      [R.x1 - 0.3, R.z0 + 0.3],
    ]) {
      b.box(x, Y + 8, z, 1.0, 16, 1.0, { bevel: 0.12 });
    }
    for (const x of [87.0, 97.0]) b.box(x, Y + 5, R.z0 + 0.15, 0.9, 10, 1.1, { bevel: 0.14 });
    b.box(92, Y + 9.6, R.z0 + 0.2, 11.4, 1.3, 1.4, { bevel: 0.18 });
    b.box(cx, Y + 0.35, R.z0 + 0.12, W, 0.7, 0.35, { bevel: 0.08 });
    b.box(R.x1 - 0.15, Y + 0.35, cz, 0.35, 0.7, D, { bevel: 0.08 });
    ctx.still(id, [b.take('violet')]);
    // the recess with the press: base, back, cheeks
    b.box(92, Y + 1, -157.6, 9.2, 2, 4, { bevel: 0.12 });
    ctx.still(id, [b.take('violet')]);
    b.box(92, Y + 2.08, -157.8, 6, 0.2, 3.2, { bevel: 0.05 });
    ctx.still(id, [b.take('steel')]);
    b.box(92, Y + 5, -160.4, 10, 10, 0.4, { bevel: 0.05 });
    for (const s of [-1, 1]) b.box(92 + s * 4.8, Y + 5, -158, 0.5, 10, 5, { bevel: 0.05 });
    ctx.still(id, [b.take('black')]);
    for (const s of [-1, 1]) {
      b.turned(
        [
          [0.62, 0],
          [0.62, 6.6],
          [0.74, 6.6, 1],
          [0.74, 7, 1],
          [0, 7],
        ],
        28,
        { at: K.at(92 + s * 3.7, Y + 2, -157.4) },
      );
    }
    ctx.still(id, [b.take('lilac')]);
    // rail he rolls on, with stops
    for (const dz of [-0.75, 0.75]) b.box(92, Y + 0.05, -152.3 + dz, 15.6, 0.1, 0.16, { bevel: 0.03 });
    for (const x of [84.1, 99.9]) b.box(x, Y + 0.3, -152.3, 0.35, 0.6, 2.1, { bevel: 0.08 });
    ctx.still(id, [b.take('steel')]);
    for (let i = 0; i < 13; i++) b.box(84.8 + i * 1.2, Y + 0.02, -152.3, 0.3, 0.05, 2.2, { bevel: 0.01 });
    ctx.still(id, [b.take('black')]);
    // beams under the roof, seen from below against the dark
    for (let i = 0; i < 4; i++) b.box(cx, Y + 14.2, R.z0 + 2.5 + i * 4.2, W, 0.7, 0.5, { bevel: 0.08 });
    ctx.still(id, [b.take('black')]);
  }
  // ---- acid: two tanks, pipes to the press, one sign
  const tank = (x, z, r, h) => {
    const b = new K.Board(),
      m = K.at(x, Y, z);
    b.turned(
      [
        [r + 0.22, 0],
        [r + 0.22, 0.7, 1],
        [r + 0.05, 0.85, 0.7],
        [0, 0.85],
      ],
      48,
      {},
    );
    b.turned(
      [
        [0, h],
        [r + 0.2, h],
        [r + 0.24, h + 0.12, 1],
        [r + 0.24, h + 0.5, 1],
        [r * 0.6, h + 1.0, 0.8],
        [0, h + 1.1],
      ],
      48,
      {},
    );
    const v = b.take('violet');
    b.turned(
      [
        [r - 0.1, 0.8],
        [r - 0.1, h * 0.78],
        [0, h * 0.78],
      ],
      40,
      {},
    );
    const s = b.take('slime');
    b.turned(
      [
        [r, 0.8],
        [r, h],
      ],
      48,
      {},
    );
    const c = b.take('clear');
    for (const y of [0.34, 0.66])
      b.turned(
        [
          [r, -0.14],
          [r + 0.14, -0.1, 1],
          [r + 0.14, 0.1, 1],
          [r, 0.14],
        ],
        48,
        { at: K.at(0, h * y, 0) },
      );
    ctx.still(id, [v, s, c, b.take('black')], m);
    return h;
  };
  tank(102.6, -152.8, 1.7, 7.4);
  tank(82.2, -152.6, 1.5, 6);
  acidSign(ctx, id, K.at(101.96, Y + 3.4, -150.8, 0, -0.3, 0), 0.62);
  acidSign(ctx, id, K.at(82.6, Y + 2.9, -151.0, 0, 0.3, 0), 0.55);
  acidSign(ctx, id, K.at(92, Y + 9.6, R.z0 + 0.95), 0.95);
  {
    const b = new K.Board();
    b.hose(
      [
        [102.6, Y + 8, -152.8],
        [102.6, Y + 10.8, -152.8],
        [101.6, Y + 11.8, -153.4],
        [97.2, Y + 11.8, -154.4],
        [96.4, Y + 11.2, -154.8],
        [96.4, Y + 10, -156],
      ],
      0.42,
      20,
      {},
    );
    b.hose(
      [
        [82.2, Y + 6.8, -152.6],
        [82.2, Y + 9.8, -152.6],
        [83, Y + 10.8, -153.2],
        [86.6, Y + 10.8, -154.4],
        [87.6, Y + 10.4, -154.8],
        [87.6, Y + 10, -156],
      ],
      0.36,
      20,
      {},
    );
    b.hose(
      [
        [R.x1 - 0.7, Y + 4.4, -136],
        [R.x1 - 0.7, Y + 4.4, -144],
        [R.x1 - 0.7, Y + 5.2, -145],
        [R.x1 - 0.7, Y + 12, -145],
      ],
      0.3,
      18,
      {},
    );
    ctx.still(id, [b.take('violet')]);
    b.hose(
      [
        [R.x0 + 0.5, Y + 6.2, -143],
        [R.x0 + 0.5, Y + 6.2, -150],
      ],
      0.16,
      14,
      {},
    );
    b.hose(
      [
        [R.x0 + 0.5, Y + 6.8, -143],
        [R.x0 + 0.5, Y + 6.8, -150],
      ],
      0.16,
      14,
      {},
    );
    ctx.still(id, [b.take('amber')]);
  }
  // low plates that warn at the channel, lying on the lip
  for (const x of [84.6, 98.5]) {
    const b = new K.Board();
    b.box(0, 0.45, 0, 0.12, 0.9, 0.12, { bevel: 0.03 });
    ctx.still(id, [b.take('steel')], K.at(x, Y, -134.5));
    acidSign(ctx, id, K.at(x, Y + 1.15, -134.45, -0.25, 0, 0), 0.4);
  }
  ctx.set(id, 'gauge', { at: [98.2, Y + 5.2, R.z0 + 0.3], size: 1.4 });
  ctx.set(id, 'gauge', { at: [85.6, Y + 5.6, R.z0 + 0.3], size: 1.1 });
  ctx.set(id, 'pump', { at: [103.2, Y, -137.2], yaw: -PI / 2 + 0.2, size: 0.9 });
  ctx.set(id, 'slime-barrel', { at: [82.0, Y, -146], yaw: 1, size: 0.8 });
  ctx.set(id, 'broken-nozzle', { at: [R.x0 + 0.3, Y + 9, -147.5], yaw: PI / 2, size: 1.1 });
  // his mirror: he has polished one plate of the wall so long that it shines, and set two lamps beside it
  {
    const b = new K.Board();
    b.plate(
      Array.from({ length: 44 }, (_, i) => [cos((i / 44) * TAU) * 1.5, sin((i / 44) * TAU) * 2.1]),
      0,
      0.12,
      { bevel: 0.05 },
    );
    ctx.still(id, [b.take('amber')], K.at(83.0, Y + 4.9, R.z0 + 0.05));
    b.plate(
      Array.from({ length: 44 }, (_, i) => [cos((i / 44) * TAU) * 1.3, sin((i / 44) * TAU) * 1.88]),
      0.1,
      0.16,
      { bevel: 0.02 },
    );
    ctx.still(id, [b.take('steel')], K.at(83.0, Y + 4.9, R.z0 + 0.05));
  }
  // the soft thing by the exit, the ledge above it
  {
    const b = new K.Board();
    b.box(85.6, 54.85, -128.6, 6, 0.3, 4.4, { bevel: 0.06 });
    ctx.still(id, [b.take('floor')]);
    b.box(85.6, 54.3, -128.7, 5.8, 0.8, 4.1, { bevel: 0.1 });
    ctx.still(id, [b.take('violet')]);
  }
  // corridor behind the round door
  {
    const id = 'pumpout',
      b = new K.Board();
    b.box(77.7, DOOR.y - 0.15, DOOR.z, 4.6, 0.3, 3.8, { bevel: 0.05 });
    ctx.still(id, [b.take('floor')]);
    for (const s of [-1, 1]) b.box(77.9, DOOR.y + 1.8, DOOR.z + s * 2.15, 3.9, 3.7, 0.3, { bevel: 0.05 });
    b.box(77.9, DOOR.y - 0.9, DOOR.z, 4.2, 1.2, 4.6, { bevel: 0.1 });
    ctx.still(id, [b.take('violet')]);
  }
  // ---- from outside: a big toy boiler house. Paneled walls, a round gutter with brackets, and on the roof three long glass vaults with slime simmering under them,
  // two riveted tank domes at the back and the lab's amber lanterns on the corners. Nothing at the near edges is higher than y 58.7: part 6 looks over it.
  {
    const id = 'pumpshell',
      b = new K.Board(),
      P = panel(ctx),
      BR = (brass(ctx), 'brass'),
      side = K.at(78.6, 44, -143, 0, -PI / 2, 0),
      wall = (m, w, h) => {
        const nx = Math.round(w / 4.4),
          a = w / nx;
        for (let i = 0; i < nx; i++)
          for (const [y0, y1] of [
            [0, 8.2],
            [8.2, h],
          ]) {
            b.box(-w / 2 + (i + 0.5) * a, (y0 + y1) / 2, 0, a - 0.07, y1 - y0 - 0.07, 0.3, { bevel: 0.08, at: m });
            b.box(-w / 2 + (i + 0.5) * a, (y0 + y1) / 2, 0.12, a - 1.1, y1 - y0 - 1.1, 0.3, { bevel: 0.12, at: m });
          }
      };
    wall(side, 27, 13.2);
    wall(K.at(93, 44, -126.2, 0, 0, 0), 20.6, 13.2);
    ctx.still(id, [b.take(P)]);
    for (const s of [-1, 1])
      b.turned(
        [
          [0, 0],
          [0.62, 0],
          [0.62, 13.3, 0.6],
          [0.78, 13.35, 1],
          [0.78, 13.7, 1],
          [0.5, 13.95, 0.8],
          [0, 14.05],
        ],
        28,
        { at: K.at(78.4, 44, -143 + s * 13.4) },
      );
    b.hose(
      [
        [78.0, 57.35, -155.6],
        [78.0, 57.35, -130.6],
      ],
      0.36,
      18,
      { steps: 4 },
    );
    b.hose(
      [
        [83.5, 57.35, -125.8],
        [105.4, 57.35, -125.8],
      ],
      0.36,
      18,
      { steps: 4 },
    );
    ctx.still(id, [b.take('violet')]);
    const nuts = [],
      ring = (m) =>
        b.turned(
          [
            [0.36, -0.13],
            [0.45, -0.1, 1],
            [0.45, 0.1, 1],
            [0.36, 0.13],
          ],
          20,
          { at: m },
        );
    for (let i = 0; i < 6; i++) ring(K.at(78.0, 57.35, -153.6 + i * 4.3, PI / 2, 0, 0));
    for (let i = 0; i < 7; i++) ring(K.at(84.4 + i * 3.4, 57.35, -125.8, 0, 0, PI / 2));
    ctx.still(id, [b.take(BR)]);
    b.box(92.3, 57.27, -143.7, 27, 0.4, 26.4, { bevel: 0.14 });
    b.box(94.6, 57.27, -128.4, 22.4, 0.4, 4.4, { bevel: 0.14 });
    for (let i = 0; i < 5; i++)
      for (const [z, d] of [
        [-155.2, 3.0],
        [-146.7, 3.3],
        [-138.1, 3.3],
        [-131.7, 1.8],
      ])
        b.box(81.65 + i * 5.32, 57.42, z, 5.24, 0.24, d, { bevel: 0.07 });
    for (let i = 0; i < 4; i++) b.box(86.2 + i * 5.5, 57.42, -128.4, 5.42, 0.24, 3.9, { bevel: 0.07 });
    ctx.still(id, [b.take(P)]);
    // (its corner over the thrower's basket stays open) the vaults: kerb, ends, brass hoops, glass, and the slime inside with fat bubbles
    const arc = (r, h, n = 14) =>
        Array.from({ length: n + 1 }, (_, i) => [r * cos((i / n) * PI), h * sin((i / n) * PI)]),
      G = new K.Board();
    for (let i = 0; i < 3; i++) {
      const z = -151 + i * 8.6,
        x0 = 84.6,
        x1 = 100.4,
        l = x1 - x0;
      G.box((x0 + x1) / 2, 57.6, z, l + 0.9, 0.44, 4.9, { bevel: 0.15 });
      ctx.still(id, [G.take('lilac')]);
      for (const x of [x0, x1])
        G.plate([[2.2, 0], ...arc(2.2, 1.5), [-2.2, 0]].slice(1, -1), -0.16, 0.16, {
          bevel: 0.05,
          at: K.at(x, 57.7, z, 0, PI / 2, 0),
        });
      ctx.still(id, [G.take('violet')]);
      ctx.still(id, [
        face(
          K.skin('clear', 'vault', (u, v) => [x0 + l * u, 57.72 + 1.42 * sin(v * PI), z + 2.1 * cos(v * PI)], 4, 14),
          7 * 5 + 2,
          [0, 1, 0],
        ),
        face(
          K.skin(
            'slime',
            'bed',
            (u, v) => [x0 + l * u, 57.84 + 0.16 * K.noise(u * 9, v * 2, i * 5), z + (v - 0.5) * 4],
            34,
            8,
          ),
          4 * 35 + 17,
          [0, 1, 0],
        ),
      ]);
      for (let j = 0; j < 7; j++) {
        const r = 0.32 + (0.42 * ((j * 7 + i * 3) % 5)) / 4;
        G.turned(
          Array.from({ length: 7 }, (_, q) => [r * cos(((q / 6) * PI) / 2), r * 0.85 * sin(((q / 6) * PI) / 2)]),
          16,
          { at: K.at(x0 + 1.3 + j * 2.2, 57.86, z + (((j * 3 + i) % 4) - 1.5) * 0.75) },
        );
      }
      ctx.still(id, [G.take('slime')]);
      for (let j = 1; j < 5; j++)
        G.hose(
          arc(2.14, 1.46, 10).map(([a, c]) => [x0 + (l * j) / 5, 57.72 + c, z + a]),
          0.085,
          8,
          { steps: 12 },
        );
      ctx.still(id, [G.take(BR)]);
    }
    for (const [x, z, r] of [
      [103.2, -147, 1.5],
      [103.2, -138.4, 1.5],
    ]) {
      G.turned(
        [
          [r + 0.25, 0],
          [r + 0.25, 0.3, 1],
          [r, 0.42, 0.6],
          [r, 1.1],
          [r * 0.92, 1.6],
          [r * 0.7, 2.05],
          [r * 0.36, 2.35],
          [0, 2.45],
        ],
        36,
        { at: K.at(x, 57.5, z) },
      );
      ctx.still(id, [G.take(P)]);
      G.turned(
        [
          [r, 0.9],
          [r + 0.08, 0.93, 1],
          [r + 0.08, 1.1, 1],
          [r, 1.13],
        ],
        36,
        { at: K.at(x, 57.5, z) },
      );
      G.turned(
        [
          [0.4, 2.3],
          [0.4, 2.55, 1],
          [0.24, 2.66, 0.7],
          [0, 2.7],
        ],
        20,
        { at: K.at(x, 57.5, z) },
      );
      ctx.still(id, [G.take(BR)]);
    }
    // lanterns: a brass foot and collar, a dome of amber glass
    const spots = [
      [80.0, -153.4],
      [80.0, -133.4],
      [86.6, -127.6],
      [98.6, -127.6],
    ];
    for (const [x, z] of spots) {
      b.turned(
        [
          [0, 0],
          [0.42, 0],
          [0.42, 0.1, 1],
          [0.3, 0.17, 0.7],
          [0.3, 0.3],
          [0.36, 0.34, 1],
          [0.36, 0.42, 1],
          [0.28, 0.44],
        ],
        28,
        { at: K.at(x, 57.5, z) },
      );
      ctx.still(id, [b.take(BR)]);
      b.turned(
        [
          [0.29, 0.42],
          [0.31, 0.6],
          [0.27, 0.82],
          [0.16, 0.97],
          [0, 1.02],
        ],
        28,
        { at: K.at(x, 57.5, z) },
      );
      ctx.still(id, [b.take('amber')]);
    }
    for (const i of [1, 2]) ctx.light(id, '#ffb256', 14, [spots[i][0], 59, spots[i][1]], 9);
    acidSign(ctx, id, K.at(93, 52, -125.68), 1.3);
    for (const x of [87.2, 98.8]) {
      const m = K.at(x, 52, -125.86, PI / 2, 0, 0);
      ctx.still(id, [
        lathe(
          K,
          BR,
          [
            [1.15, 0],
            [1.55, 0, 0.6],
            [1.55, 0.2, 1],
            [1.38, 0.32, 1],
            [1.2, 0.24, 0.8],
            [1.15, 0.02],
          ],
          36,
          m,
        ),
        lathe(
          K,
          'amber',
          [
            [1.18, 0.04],
            [0, 0.04],
          ],
          28,
          m,
        ),
      ]);
      G.box(x, 52, -125.76, 0.12, 2.3, 0.1, { bevel: 0.03 });
      G.box(x, 52, -125.76, 2.3, 0.12, 0.1, { bevel: 0.03 });
      ctx.still(id, [G.take(BR)]);
    }
    const back = new K.Board();
    back.box(79.7, DOOR.y + 1.8, DOOR.z, 0.2, 3.9, 4, { bevel: 0.02 });
    ctx.still(id, [back.take('dark')]);
  }
  // ---- light
  const lamps = [
      ['#ffb765', 46, [86, Y + 7, -140], 15],
      ['#c6ff3e', 50, [102, Y + 3.4, -149.5], 11],
      ['#ffd9a0', 36, [92, Y + 5.6, -143.5], 14],
      ['#b9ff36', 34, [90, Y + 0.6, -132], 12],
      ['#c6ff3e', 26, [83.4, Y + 3, -150.5], 9],
    ].map(([c, p, at, far]) => ctx.light(id, c, p, at, far)),
    power = lamps.map((l) => l.power),
    all = ctx.lamps.filter((l) => l.id === id),
    room = inner(ctx, id),
    shell = inner(ctx, 'pumpshell'),
    out = inner(ctx, 'pumpout');
  void all;
  for (const x of [87, 97]) {
    const b = new K.Board();
    b.turned(
      [
        [0.06, 0],
        [0.06, 5.6],
      ],
      8,
      {},
    );
    ctx.still(id, [b.take('black')], K.at(x, Y + 9, -147));
    b.turned(
      [
        [0.85, 0],
        [0.9, 0.05, 1],
        [0.35, 0.7, 0.5],
        [0.16, 0.95],
        [0, 0.95],
      ],
      32,
      {},
    );
    ctx.still(id, [b.take('violet')], K.at(x, Y + 8.2, -147));
    b.turned(
      [
        [0, -0.12],
        [0.3, -0.02],
        [0.42, 0.14],
        [0, 0.2],
      ],
      20,
      {},
    );
    ctx.still(id, [b.take('lamp')], K.at(x, Y + 8.2, -147));
  }
  let off = 0,
    wide = false;
  return {
    tick(dt, time) {
      const h = L.s.hero,
        inside =
          h.x > 77.2 && h.x < 106 && h.z < -126.3 && h.z > -158 && h.y > 47 && h.y < 66 && !(h.x < 82.4 && h.z > -134);
      room.show(inside);
      out.show(Math.hypot(h.x - 78, h.z + 140) < 64);
      shell.show(!inside);
      (ctx.close ??= {}).pump = inside;
      if (inside) ctx.close.pump = h.z < -131.5;
      ctx.reach = ctx.close.pit || ctx.close.pump ? 0.5 : (ctx.far_ ??= ctx.reach); // closed rooms: nothing of the other parts can be seen
      if (!wide) {
        wide = true;
        for (const n of [id, 'pumpout']) ctx.groups[n].userData.box.expandByScalar(999);
      }
      off += ((L.flags.press === 'off' ? 1 : 0) - off) * min(1, dt * 1.5);
      {
        const q = L.foes.find((f) => f.id === 'squeezer');
        if (q && !q.dead) lamps[2].at.x += (q.x - lamps[2].at.x) * min(1, dt * 4);
      } // the warm lamp goes with him: his plate stays gold
      lamps.forEach((l, i) => {
        const green = i === 1 || i === 3 || i === 4;
        l.power = !inside
          ? 0
          : green
            ? power[i] * (i === 3 ? max(0, 1 - (50.35 - acid.y) / 3) : 1 - 0.65 * off) * (1 + 0.05 * sin(time * 3 + i))
            : power[i] * (1 + 0.45 * off);
      });
      void foe;
    },
  };
}
void T;
