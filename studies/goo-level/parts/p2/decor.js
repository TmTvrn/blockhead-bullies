// Set dressing of part 2, the canal of the stepping sponges: rails, lanterns, buoys, pipes along the banks, the sponge hut in the grotto, the telescope on the round island, the wall behind the scale.
import { brass, column, dressed, pipe } from '../../view/shapes/lacquer.js';
import { lamp } from '../shared/lamp.js';
import { spout } from '../shared/spout.js';
import { buoys } from './buoys.js';

const { sin, cos, PI, hypot, max } = Math;
const ID = 'p2';
const WATER = 33.6; // the slime of the canal
const LAMP_POWER = 15;
const HUT_YAW = 0.75;

// Pipes along the banks: glass on the right with slime on its way to the scale, none on the left: there is the stage of the first fight.
function bankPipes(ctx) {
  const K = ctx.shape;
  ctx.still(
    ID,
    pipe(
      K,
      [
        [25.6, 31, -30],
        [25.6, 36, -30],
        [25.6, 36, -55],
        [25.6, 31, -55.5],
      ],
      0.8,
      { glass: true, every: 5.5, corner: 2 },
    ),
  );
  for (const z of [-36, -43, -50]) ctx.still(ID, column(K, 25.6, z, 0.4, 31, 35.1));
}

// Behind the scale, under the deck of part 3: a wall of machinery between two spillways.
function scaleWall(ctx) {
  const K = ctx.shape;
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  for (const x of [-6.7, -1.1, 1.1, 6.7]) {
    violetBoard.box(x, 38.9, -78.3, 0.7, 8, 0.5, { bevel: 0.09 });
    for (const y of [36, 41.6]) brassBoard.box(x, y, -78.2, 0.8, 0.12, 0.6, { bevel: 0.035 });
  }
  violetBoard.box(0, 35.35, -78.2, 14.2, 0.7, 0.7, { bevel: 0.1 });
  violetBoard.box(0, 42.4, -78.35, 14.2, 0.4, 0.5, { bevel: 0.1 });
  ctx.still(ID, [violetBoard.take('violet'), brassBoard.take('brass')]);
  ctx.set(ID, 'pipe-run', { at: [4, 36.4, -78.4], size: 0.92 });
  ctx.set(ID, 'lever-hatch', { at: [-3.9, 38.4, -78.35], size: 1.7 });
  ctx.set(ID, 'gauge', { at: [0, 37.6, -78.3], size: 1.5 });
}

// A lump of foam, hollow, with a round doorway and a chimney.
const hutParts = (K) => {
  return K.soft(
    'foam',
    'hut',
    (x, y, z) => {
      const r = hypot(x / 1.0, (y + 0.15) / 1.06, z / 1.0);
      const wob = 0.1 * (K.noise(x * 1.3 + 3, y * 1.3, z * 1.3) - 0.5);
      const n = K.noise(x * 1.9 + 9, y * 1.9 + 2, z * 1.9 + 4);
      let q = max(r - 1.95 + wob + 0.42 * max(0, n - 0.6), -y);
      q = max(q, -max(Math.abs(x) - 0.52, z < 0 ? 9 : hypot(max(0, Math.abs(x)), max(0, y - 0.95)) - 0.55));
      return K.melt(q, K.brick(x, y, z, -0.95, 2.2, -0.3, 0.46, 1.1, 0.46, 0.14), 0.25);
    },
    [
      [-2.1, -0.05, -2.1],
      [2.1, 2.9, 2.1],
    ],
    0.1,
  );
};

// The grotto: a hut of sponge, somebody is at home. Its door, a round window and the lid of the chimney.
function grotto(ctx, { x, y, z }) {
  const K = ctx.shape;
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const amberBoard = new K.Board();
  violetBoard.turned(
    [
      [0.4, 0],
      [0.5, 0.03, 1],
      [0.5, 0.12, 1],
      [0.4, 0.14],
    ],
    24,
    { at: K.at(1.12, 1.1, 0.98, 0, 0.85, 0).multiply(K.at(0, 0, 0, PI / 2 - 0.3, 0, 0)) },
  );
  amberBoard.turned(
    [
      [0, 0],
      [0.42, 0],
      [0.42, 0.04],
      [0, 0.05],
    ],
    24,
    { at: K.at(1.13, 1.1, 0.99, 0, 0.85, 0).multiply(K.at(0, 0, 0, PI / 2 - 0.3, 0, 0)) },
  );
  violetBoard.box(-0.95, 2.86, -0.3, 0.6, 0.12, 0.6, { bevel: 0.04 });
  amberBoard.box(0, 0.75, -0.2, 1, 1.4, 0.05, { bevel: 0.01 });
  violetBoard.box(0, 0.75, 0.0, 0.9, 1.45, 0.1, { bevel: 0.04 });
  brassBoard.turned(
    [
      [0.06, 0],
      [0.09, 0.05, 1],
      [0, 0.1],
    ],
    12,
    { at: K.at(0.3, 0.75, 0.05, PI / 2, 0, 0) },
  );
  ctx.still(
    ID,
    [hutParts(K), violetBoard.take('violet'), brassBoard.take('brass'), amberBoard.take('amber')],
    K.at(x - 0.9, y, z - 1.5, 0, HUT_YAW, 0),
  );
  ctx.light(ID, '#ffb158', 16, [x + 0.4, y + 1.4, z + 0.2], 8);
  ctx.set(ID, 'slime-barrel', { at: [x + 1.9, y, z - 2.2], size: 0.5, stage: 1 });
  lamp(ctx, ID, [x + 2.9, y, z + 1.2], 2.4, 2.4, LAMP_POWER);
}

// The round island: a brass telescope on three legs that looks at the great tank.
function telescope(ctx, { x, y, z }) {
  const K = ctx.shape;
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const clearBoard = new K.Board();
  const tube = K.at(1.7, 1.25, -1.5, -1.25, 0, 0);
  brassBoard.turned(
    [
      [0.12, -0.75],
      [0.16, -0.72, 1],
      [0.16, -0.6, 1],
      [0.13, -0.58],
      [0.13, 0.05],
      [0.17, 0.08, 1],
      [0.17, 0.62],
      [0.21, 0.66, 1],
      [0.21, 1.15],
      [0.26, 1.18, 1],
      [0.26, 1.3, 1],
      [0.2, 1.3],
    ],
    28,
    { at: tube },
  );
  clearBoard.turned(
    [
      [0.21, 1.26],
      [0.1, 1.3],
      [0, 1.31],
    ],
    24,
    { at: tube },
  );
  for (let i = 0; i < 3; i++) {
    const a = (i * PI * 2) / 3 + 0.4;
    violetBoard.hose(
      [
        [1.7, 1.15, -1.5],
        [1.7 + 0.62 * sin(a), 0.02, -1.5 + 0.62 * cos(a)],
      ],
      0.05,
      8,
      {},
    );
  }
  violetBoard.turned(
    [
      [0.12, 1.02],
      [0.16, 1.06, 1],
      [0.12, 1.24, 1],
      [0, 1.26],
    ],
    18,
    { at: K.at(1.7, 0, -1.5) },
  );
  ctx.still(ID, [brassBoard.take('brass'), violetBoard.take('violet'), clearBoard.take('clear')], K.at(x, y, z));
  lamp(ctx, ID, [x + 2.5, y, z + 1.4], 2.4, 2.3, LAMP_POWER);
}

// A warm light goes with the bully of the island, before his face, on the side of whoever looks at him.
function faceLight(ctx) {
  const foe = ctx.L.foes.find((f) => f.id === 'saw2');
  const light = ctx.light(ID, '#ffc27a', 30, [foe.x, foe.y + 2, foe.z], 8);
  return () => {
    const eye = ctx.camera.position;
    const dx = eye.x - foe.x;
    const dz = eye.z - foe.z;
    const far = hypot(dx, dz) || 1;
    light.at.set(
      foe.x + 1.7 * sin(foe.yaw) + (1.1 * dx) / far,
      foe.y + 2.1,
      foe.z + 1.7 * cos(foe.yaw) + (1.1 * dz) / far,
    );
    light.on = foe.over ? 0.3 : 1;
  };
}

// Smoke from the chimney of the hut while he is near enough to see it.
function chimneySmoke(ctx) {
  const c = cos(HUT_YAW);
  const s = sin(HUT_YAW);
  const x = -35 - 0.9 - 0.95 * c - 0.3 * s;
  const z = -39.4 - 1.5 + 0.95 * s - 0.3 * c;
  let next = 0;
  return (time) => {
    const hero = ctx.L.me;
    if (time < next - 5) next = 0; // the clock has been set back
    if (time > next && hypot(hero.x + 35, hero.z + 39) < 26) {
      next = time + 1.6;
      ctx.fx?.emit?.('puff', { x, y: 38.3, z, kind: 'steam', n: 2 });
    }
  };
}

export default function (ctx) {
  brass(ctx);
  const K = ctx.shape;
  const S = ctx.slime;
  const P = ctx.props ?? {};
  dressed(ctx, ID);
  lamp(ctx, ID, [-15.9, 35, -36.3], 0, 2.6, LAMP_POWER);
  lamp(ctx, ID, [-14.7, 35, -47], 0.4, 2.6, LAMP_POWER);
  lamp(ctx, ID, [-37.9, 35.4, -65.4], 0.7, 2.6, LAMP_POWER);
  lamp(ctx, ID, [22.5, 35.4, -66.6], 3.6, 2.6, LAMP_POWER);
  lamp(ctx, ID, [-5.8, 35, -68.7], 0, 2.8, LAMP_POWER);
  lamp(ctx, ID, [5.8, 35, -76.8], 2.6, 2.8, LAMP_POWER);
  const rock = buoys(ctx, ID);
  bankPipes(ctx);
  // Drips under the rims.
  if (S) {
    S.edge(ID, [-16.1, 34.7, -35.42], [-8.9, 34.7, -35.42], { every: 0.8, long: 0.5 });
    S.edge(ID, [-5.8, 34.7, -67.92], [5.8, 34.7, -67.92], { every: 0.8, long: 0.5 });
    S.edge(ID, [17.2, 35.1, -65.82], [22.8, 35.1, -65.82], { every: 0.9, long: 0.6 });
  }
  scaleWall(ctx);
  spout(ctx, ID, [-11.4, 37.4, -77.6], 1.3, WATER, 1.6);
  ctx.still(ID, column(K, -11.4, -79.4, 1.1, 30, 40));
  ctx.set(ID, 'slime-barrel', { at: [5.5, 35, -68.9], yaw: 0.3, size: 0.7, stage: 0 });
  P.cans?.(ID, { at: [-5.9, 35, -76.5], yaw: 0.4, size: 0.9 });
  P.bucket?.(ID, { at: [-9.2, 35, -36.6], yaw: 0.4, size: 0.8 });
  P.stool?.(ID, { at: [21.9, 35.4, -68.4], yaw: 0.4 });
  for (const d of ctx.L.decor)
    if (d.partId === ID) {
      if (d.name === 'grotto') grotto(ctx, d);
      if (d.name === 'pod') telescope(ctx, d);
    }
  const followFace = faceLight(ctx);
  const smoke = chimneySmoke(ctx);
  return {
    tick(_, time) {
      rock(time);
      followFace();
      smoke(time);
    },
  };
}
