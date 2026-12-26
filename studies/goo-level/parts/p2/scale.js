// The big balance, also the one of part 3. Two brass pans on chains that run over wheels at the ends of a beam; the needle says which side is heavier.
import * as T from 'three';
import { many } from '../../view/shapes/instanced.js';
import { box, brass, merge, pipe, ring, smooth } from '../../view/shapes/lacquer.js';

const { PI, cos, sin, min, abs, max } = Math;
const TAU = PI * 2;
const ARM = 3.4; // from the middle to a pan
const WHEEL = 0.62; // radius
const LINK = 0.215; // from one link of the chain to the next
const LINKS = 52; // at most, on each side

const circle = (r, n = 32) => Array.from({ length: n }, (_, i) => [r * cos((i * TAU) / n), r * sin((i * TAU) / n)]);

const panParts = (K) => {
  const violetBoard = new K.Board();
  const floorBoard = new K.Board();
  const brassBoard = new K.Board();
  const flat = K.at(0, 0, 0, -PI / 2, 0, 0);
  const outline = (i) => box(4 + 2 * i, 4 + 2 * i, 1.2 + i, 7);
  brassBoard.plate(outline(0.1), -0.26, 0.02, { bevel: 0.07, band: 0.05, at: flat }, [outline(-0.28)]);
  violetBoard.plate(outline(-0.27), -0.3, -0.05, { bevel: 0.02, at: flat });
  floorBoard.plate(outline(-0.36), -0.12, -0.004, { bevel: 0.03, at: flat }, [circle(0.55)]);
  brassBoard.plate(circle(0.53), -0.12, 0, { bevel: 0.03, at: flat });
  violetBoard.turned(
    [
      [0, -1.05],
      [0.35, -1.02, 1],
      [0.6, -0.86],
      [1.3, -0.66],
      [1.85, -0.26],
    ],
    40,
    {},
  );
  brassBoard.turned(
    [
      [0, -1.3],
      [0.16, -1.24],
      [0.22, -1.1],
      [0.12, -0.98],
    ],
    18,
    {},
  );
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      brassBoard.hose(
        [
          [x * 1.62, 0, z * 1.62],
          [x * 0.2, 4.3, z * 0.2],
        ],
        0.045,
        8,
        {},
      );
      brassBoard.turned(
        [
          [0.16, 0],
          [0.16, 0.08, 1],
          [0.08, 0.2],
          [0, 0.22],
        ],
        14,
        { at: K.at(x * 1.62, 0.01, z * 1.62) },
      );
    }
  violetBoard.turned(
    [
      [0, 4.12],
      [0.34, 4.14, 1],
      [0.38, 4.3],
      [0.2, 4.5, 1],
      [0, 4.52],
    ],
    24,
    {},
  );
  return merge([
    violetBoard.take('violet'),
    floorBoard.take('floor'),
    brassBoard.take('brass'),
    ring(K, 0, 0, 0, 0.22, 0.055, 'brass', K.at(0, 4.72, 0, PI / 2, 0, 0)),
  ]);
};

// The column with its rings and a crown of small lamps on the foot. high: up to the beam.
function buildColumn(ctx, t, high) {
  const K = ctx.shape;
  const { x, y, z } = t.at;
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const amberBoard = new K.Board();
  const foot = K.at(x, y, z);
  violetBoard.turned(
    [
      [0, 0],
      [1.55, 0],
      [1.6, 0.08, 1],
      [1.6, 0.3, 1],
      [1.15, 0.5],
      [0.72, 0.9],
      [0.5, 1.6],
      [0.44, 3],
      [0.5, 3.05, 1],
      [0.44, 3.4],
      [0.4, high - 1.6],
      [0.62, high - 1.2, 1],
      [0.62, high - 0.9, 1],
      [0.4, high - 0.5],
    ],
    40,
    { at: foot },
  );
  for (const [up, r] of [
    [0.34, 1.52],
    [1.62, 0.52],
    [3.2, 0.54],
    [8, 0.44],
    [high - 6, 0.44],
  ])
    brassBoard.turned(
      [
        [r - 0.04, up - 0.07],
        [r + 0.08, up - 0.05, 1],
        [r + 0.08, up + 0.05, 1],
        [r - 0.04, up + 0.07],
      ],
      36,
      { at: foot },
    );
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * TAU) / 6;
    amberBoard.turned(
      [
        [0.11, 0],
        [0.08, 0.09],
        [0, 0.11],
      ],
      12,
      { at: K.at(x + 1.34 * sin(a), y + 0.4, z + 1.34 * cos(a), 0.55 * cos(a), 0, -0.55 * sin(a)) },
    );
  }
  ctx.still(t.partId, [violetBoard.take('violet'), brassBoard.take('brass'), amberBoard.take('amber')]);
}

// A lattice of two curved bars, a round dial with seven marks in the middle.
const beamParts = (K) => {
  const violetBoard = new K.Board();
  const brassBoard = new K.Board();
  const creamBoard = new K.Board();
  for (const side of [-1, 1]) {
    violetBoard.hose(
      smooth(
        [
          [0, 0.55, side * 0.24],
          [1.7, 0.36, side * 0.24],
          [ARM, 0.02, side * 0.24],
        ],
        0.4,
      ),
      0.13,
      12,
      {},
    );
    violetBoard.hose(
      smooth(
        [
          [0, 0.55, side * 0.24],
          [-1.7, 0.36, side * 0.24],
          [-ARM, 0.02, side * 0.24],
        ],
        0.4,
      ),
      0.13,
      12,
      {},
    );
    brassBoard.hose(
      [
        [-ARM, -0.02, side * 0.24],
        [ARM, -0.02, side * 0.24],
      ],
      0.07,
      10,
      {},
    );
    for (const x of [-2.4, -1.3, 1.3, 2.4])
      brassBoard.hose(
        [
          [x, 0, side * 0.24],
          [x, 0.42 - 0.08 * abs(x) + 0.03, side * 0.24],
        ],
        0.045,
        8,
        {},
      );
    for (const x of [-ARM, ARM])
      brassBoard.turned(
        [
          [0, 0.14],
          [0.22, 0.12, 1],
          [0.24, 0.2],
          [0.1, 0.26, 1],
          [0, 0.27],
        ],
        20,
        { at: K.at(x, 0, side * 0.14, (side * PI) / 2, 0, 0) },
      );
  }
  const dial = K.at(0, 0.1, 0.34, PI / 2, 0, 0);
  violetBoard.turned(
    [
      [0, -0.6],
      [0.98, -0.6, 1],
      [1.02, -0.5],
      [1.02, 0],
      [0.92, 0.1, 1],
      [0.84, 0.06],
    ],
    44,
    { at: dial },
  );
  brassBoard.turned(
    [
      [0.82, 0.04],
      [0.92, 0.09, 1],
      [0.94, 0.13, 1],
      [0.84, 0.13, 1],
    ],
    44,
    { at: dial },
  );
  creamBoard.turned(
    [
      [0.84, 0.02],
      [0.84, 0.05],
      [0, 0.05],
    ],
    44,
    { at: dial },
  );
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    brassBoard.box(0.68 * sin(a), 0.1 + 0.68 * cos(a), 0.4, i % 3 ? 0.035 : 0.06, i % 3 ? 0.12 : 0.18, 0.02, {
      bevel: 0.006,
      at: null,
    });
  }
  return [violetBoard.take('violet'), brassBoard.take('brass'), creamBoard.take('cream')];
};

const needleParts = (K) => {
  const blackBoard = new K.Board();
  blackBoard.block(
    [
      [-0.07, -0.2, 0],
      [0.07, -0.2, 0],
      [0.02, 0.62, 0],
      [-0.02, 0.62, 0],
      [-0.07, -0.2, 0.04],
      [0.07, -0.2, 0.04],
      [0.02, 0.62, 0.04],
      [-0.02, 0.62, 0.04],
    ],
    { bevel: 0.01 },
  );
  blackBoard.turned(
    [
      [0.13, 0],
      [0.13, 0.08, 1],
      [0, 0.12],
    ],
    18,
    { at: K.at(0, 0, 0, PI / 2, 0, 0) },
  );
  return [blackBoard.take('black')];
};

const wheelParts = (K) => {
  const brassBoard = new K.Board();
  const upright = K.at(0, 0, 0, PI / 2, 0, 0);
  brassBoard.turned(
    [
      [WHEEL - 0.16, -0.08],
      [WHEEL, -0.12, 1],
      [WHEEL + 0.06, -0.09, 1],
      [WHEEL - 0.06, 0],
      [WHEEL + 0.06, 0.09, 1],
      [WHEEL, 0.12, 1],
      [WHEEL - 0.16, 0.08],
      [WHEEL - 0.16, -0.08],
    ],
    36,
    { at: upright },
  );
  brassBoard.turned(
    [
      [0, -0.13],
      [0.17, -0.12, 1],
      [0.17, 0.12, 1],
      [0, 0.13],
    ],
    18,
    { at: upright },
  );
  for (let i = 0; i < 5; i++)
    brassBoard.box(0, WHEEL * 0.45, 0, 0.12, WHEEL * 0.75, 0.1, {
      bevel: 0.02,
      at: K.at(0, 0, 0, 0, 0, (i * TAU) / 5),
    });
  return [brassBoard.take('brass')];
};

// The links of both chains; draw(hangs) with [x, z, lower end, upper end] of each.
function makeChains(ctx, id) {
  const link = new T.TorusGeometry(0.115, 0.036, 5, 11);
  link.scale(0.72, 1.18, 1);
  link.setAttribute(
    'edge',
    new T.Float32BufferAttribute(new Float32Array(link.attributes.position.count).fill(0.35), 1),
  );
  const chain = new T.InstancedMesh(link, ctx.mats.brass, 2 * LINKS);
  chain.castShadow = false;
  chain.frustumCulled = false;
  ctx.group(id).add(chain);
  const matrix = new T.Matrix4();
  // Every other link is turned.
  const turns = [new T.Quaternion(), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI / 2)];
  const place = new T.Vector3();
  const one = new T.Vector3(1, 1, 1);
  return (hangs) => {
    let n = 0;
    for (const [x, z, low, high] of hangs) {
      const count = min(LINKS, Math.floor(max(0, high - low) / LINK));
      for (let i = 0; i < count; i++) {
        place.set(x, low + i * LINK, z);
        chain.setMatrixAt(n++, matrix.compose(place, turns[i % 2], one));
      }
    }
    chain.count = n;
    chain.instanceMatrix.needsUpdate = true;
  };
}

// thing.left, right: the solids of the pans, u: 0 the left one is down, 1 the right one, sway: how the beam rocks, top: how high the beam is.
export const scale = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape;
  const { x, y, z } = t.at;
  const id = t.partId;
  const top = t.top ?? 19;
  buildColumn(ctx, t, top);
  const beam = ctx.moving(id, beamParts(K));
  beam.position.set(x, y + top, z);
  const needle = ctx.moving(id, needleParts(K));
  beam.add(needle);
  needle.position.set(0, 0.1, 0.42);
  const wheels = many(ctx, id, wheelParts(K), 2, { shadow: false });
  const pans = many(ctx, id, panParts(K), 2, { ball: [x, y + top / 2, z, top] });
  ctx.on('scale', (e) => ctx.fx?.emit?.('puff', { x: e.x, y: e.y - 0.6, z: e.z, kind: 'steam', n: 5 }));
  const drawChains = makeChains(ctx, id);
  if (!t.top)
    ctx.still(
      id,
      pipe(
        K,
        [
          [x + 0.3, y + 15.2, z - 0.4],
          [x, y + 17.2, z - 1.3],
          [x - 3.4, y + 17.2, z - 1],
        ],
        0.2,
        { every: 9 },
      ),
    );
  const matrix = new T.Matrix4();
  const spin = new T.Matrix4();
  let drawn = -1;
  return {
    tick() {
      const { u } = t;
      const tilt = (0.5 - u) * 0.13 * -1 + t.sway * 0.05;
      beam.rotation.z = -tilt;
      needle.rotation.z = (u - 0.5) * -2 * -0.95 + t.sway * 0.2;
      beam.updateMatrix();
      [-ARM, ARM].forEach((end, i) => {
        spin.makeRotationZ((u * (t.HI - t.LO)) / WHEEL).setPosition(end, 0, 0);
        wheels.put(i, matrix.copy(beam.matrix).multiply(spin));
      });
      wheels.done();
      [t.left, t.right].forEach((pan, i) => pans.put(i, matrix.makeTranslation(pan.x, pan.top, pan.z)));
      pans.done();
      // The chains only need drawing when something has moved.
      const state = u + tilt * 9;
      if (state === drawn) return;
      drawn = state;
      drawChains(
        [
          [-1, t.left],
          [1, t.right],
        ].map(([side, pan]) => [pan.x, pan.z, pan.top + 4.9, y + top - WHEEL * 0.2 - side * ARM * sin(tilt)]),
      );
    },
  };
};
