// Set dressing of part 1, the drip: rails, lanterns, the foot of the canal wall with its spillways, a glass pipe, the nook behind the start, the little island.
import { brass, dressed, lantern, pipe } from '../../view/shapes/lacquer.js';
import { lamp } from '../shared/lamp.js';
import { spout } from '../shared/spout.js';

const { PI, hypot, min } = Math;
const ID = 'p1';
const LAMP_POWER = 24;
const ASLEEP = 0.12; // how bright a lamp is that he has not come near yet

// The foot of the canal: a plinth over the slime, and pilasters with a round lamp each.
function canalFoot(ctx) {
  const K = ctx.shape;
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const amberBoard = new K.Board();
  violetBoard.box(1.5, 26.4, -28.6, 51.6, 4.4, 1.6, { bevel: 0.1 });
  violetBoard.box(1.5, 28.5, -28.2, 52, 0.5, 1.7, { bevel: 0.12 });
  brassBoard.box(1.5, 28.17, -27.62, 51.8, 0.12, 0.5, { bevel: 0.04 });
  for (const x of [-23.4, -11, -6.8, 6.8, 10.2, 17, 23.6, 26.4]) {
    violetBoard.box(x, 29.6, -27.75, 1.25, 9, 0.7, { bevel: 0.12 });
    violetBoard.box(x, 33.9, -27.6, 1.6, 0.5, 1, { bevel: 0.1 });
    brassBoard.box(x, 33.55, -27.55, 1.42, 0.12, 0.85, { bevel: 0.035 });
    const lampPlace = K.at(x, 31.4, -27.4, PI / 2, 0, 0);
    brassBoard.turned(
      [
        [0.2, 0],
        [0.3, 0.02, 1],
        [0.3, 0.12, 1],
        [0.2, 0.14],
      ],
      18,
      { at: lampPlace },
    );
    amberBoard.turned(
      [
        [0.21, 0.02],
        [0.16, 0.14],
        [0, 0.2],
      ],
      16,
      { at: lampPlace },
    );
  }
  ctx.still(ID, [violetBoard.take('violet'), brassBoard.take('brass'), amberBoard.take('amber')]);
}

// The little island on the right: loaves of foam and somebody's lunch.
function island(ctx, { x, y, z }) {
  ctx.set(ID, 'foam-chunks', { at: [x + 1.1, y, z - 1.2], yaw: 0.7, size: 0.62 });
  ctx.props?.lunch?.(ID, { at: [x - 1.2, y, z - 1.5], yaw: 0.9, size: 0.8 });
}

// A block of foam with round edges, not quite even.
const cushion = (K, name, x, y, z, w, h, d, r) =>
  K.soft(
    'foam',
    name,
    (a, b, c) => K.brick(a, b, c, x, y, z, w, h, d, r) + 0.02 * (K.noise(a * 5, b * 5, c * 5) - 0.5),
    [
      [x - w / 2 - 0.05, y - h / 2 - 0.05, z - d / 2 - 0.05],
      [x + w / 2 + 0.05, y + h / 2 + 0.05, z + d / 2 + 0.05],
    ],
    0.06,
  );

// Behind the start: an armchair of foam with a lamp, a small table, a very small carpet. Whoever sat here had the best view.
function nook(ctx, { x, y, z }) {
  const K = ctx.shape;
  const props = ctx.props ?? {};
  const chair = K.at(x - 2.5, y, z + 1.9, 0, PI - 0.25, 0);
  ctx.still(
    ID,
    [
      cushion(K, 'seat', 0, 0.42, 0, 1.3, 0.5, 1.1, 0.18),
      cushion(K, 'back', 0, 0.95, -0.52, 1.35, 1.3, 0.42, 0.2),
      cushion(K, 'arm', -0.74, 0.55, 0, 0.36, 0.75, 1.15, 0.17),
      cushion(K, 'arm', 0.74, 0.55, 0, 0.36, 0.75, 1.15, 0.17),
    ],
    chair,
  );
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const creamBoard = new K.Board();
  violetBoard.turned(
    [
      [0.36, 0],
      [0.4, 0.05, 1],
      [0.12, 0.12],
      [0.1, 0.5],
      [0.46, 0.56, 1],
      [0.46, 0.64, 1],
      [0, 0.64],
    ],
    28,
    { at: K.at(1.35, 0, 0.35) },
  );
  creamBoard.turned(
    [
      [1.05, 0],
      [1.1, 0.02, 1],
      [1.05, 0.04],
      [0, 0.045],
    ],
    40,
    { at: K.at(0.1, 0, 1.5) },
  );
  brassBoard.turned(
    [
      [0.78, 0.03],
      [0.82, 0.05, 1],
      [0.86, 0.03],
    ],
    40,
    { at: K.at(0.1, 0.004, 1.5) },
  );
  for (const side of [-0.5, 0.5])
    for (const front of [-0.4, 0.4])
      violetBoard.turned(
        [
          [0.08, 0],
          [0.1, 0.16, 1],
          [0, 0.18],
        ],
        12,
        { at: K.at(side, 0, front) },
      );
  ctx.still(ID, [violetBoard.take('violet'), brassBoard.take('brass'), creamBoard.take('cream')], chair);
  ctx.still(ID, lantern(K, 2.3, 0.7), chair.clone().multiply(K.at(1.35, 0, -0.5, 0, PI * 0.85, 0)));
  ctx.light(ID, '#ffb158', 20, [x - 2.6, y + 1.8, z + 1], 8);
  props.can?.(ID, { at: [x - 3.75, y + 0.64, z + 1.2], yaw: 0.6, size: 0.7 });
  props.wrapper?.(ID, { at: [x - 0.9, y, z + 0.6], yaw: 2 });
  props.board?.(ID, { at: [x + 2.75, y, z - 1.7], yaw: -PI / 2 - 0.35, size: 0.58 });
  ctx.set(ID, 'slime-barrel', { at: [x + 0.8, y, z + 1.9], size: 0.55, stage: 2 });
}

export default function (ctx) {
  brass(ctx);
  const K = ctx.shape;
  const S = ctx.slime;
  const P = ctx.props ?? {};
  dressed(ctx, ID);
  // Lanterns where the way goes on.
  const way = [
    lamp(ctx, ID, [-3.3, 30, -17.2], 0.4, 2.6, LAMP_POWER),
    lamp(ctx, ID, [-12.2, 30, -13], -2.6, 2.6, LAMP_POWER),
    lamp(ctx, ID, [-20.2, 34.4, -14.8], 0, 2.6, LAMP_POWER),
    lamp(ctx, ID, [-19.6, 33, -25.6], 0.5, 2.3, LAMP_POWER),
    lamp(ctx, ID, [4.9, 35.6, -26.8], PI, 2.6, LAMP_POWER),
  ];
  canalFoot(ctx);
  spout(ctx, ID, [13.6, 30.9, -26.2], 1.15, 26);
  spout(ctx, ID, [20.3, 30.5, -26.2], 0.9, 26);
  ctx.light(ID, '#b4ff14', 20, [15, 28.5, -23.5], 13);
  // A fat glass pipe that dives in and out of the slime on the right.
  ctx.still(
    ID,
    pipe(
      K,
      [
        [17.6, 23, 9.5],
        [17.6, 29.4, 6],
        [18.4, 30.2, -6],
        [19.4, 28.6, -14],
        [18.6, 23.6, -18.5],
      ],
      0.85,
      { glass: true, every: 5, corner: 3 },
    ),
  );
  // Goo that got everywhere: thick drips under some rims.
  if (S) {
    S.edge(ID, [-3.8, 29.72, -13.36], [-1.6, 29.72, -13.36], { every: 0.7, long: 0.5 });
    S.edge(ID, [-12.6, 29.72, -12.36], [-7.6, 29.72, -12.36], { every: 0.8, long: 0.6 });
    S.edge(ID, [-20.6, 34.1, -8.02], [-14.3, 34.1, -8.02], { every: 1, long: 0.7 });
    S.edge(ID, [-19.8, 32.7, -21.32], [-14.4, 32.7, -21.32], { every: 0.9, long: 0.6 });
    S.edge(ID, [-5, 35.3, -18.42], [5, 35.3, -18.42], { every: 0.8, long: 0.9, r: 0.09 });
  }
  // Machines on the way.
  ctx.set(ID, 'slime-barrel', { at: [-7.9, 30, -17.3], yaw: 0.4, size: 0.62, stage: 1 });
  ctx.set(ID, 'small-tank', { at: [-19.2, 34.4, -9.7], yaw: 0.6, size: 0.62 });
  ctx.set(ID, 'pump', { at: [-14.9, 33, -25.1], yaw: -0.4, size: 0.72 });
  P.can?.(ID, { at: [-15.3, 34.4, -9], yaw: 1.2, size: 0.8, down: true });
  P.pack?.(ID, { at: [-4.6, 35.6, -26.4], yaw: 0.7, size: 0.8 });
  for (const d of ctx.L.decor)
    if (d.partId === ID) {
      if (d.name === 'isle') {
        island(ctx, d);
        way.push(lamp(ctx, ID, [d.x + 2, d.y, d.z + 0.9], 2.4, 2.2, LAMP_POWER));
      }
      if (d.name === 'nook') nook(ctx, d);
    }
  // The way is lit for him: a lamp wakes when he comes near, and stays awake.
  for (const light of way) light.on = ASLEEP;
  ctx.on('restart', () => {
    for (const light of way) light.on = ASLEEP;
  });
  return {
    tick(dt) {
      const hero = ctx.L.me;
      for (const light of way)
        if (light.on < 1 && (light.on > 0.13 || hypot(light.at.x - hero.x, light.at.z - hero.z) < 7.5))
          light.on = min(1, light.on + dt * 2.4);
    },
  };
}
