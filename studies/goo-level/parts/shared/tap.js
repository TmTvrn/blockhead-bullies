// tap: hangs under a small header tank on a rod from the roof, in the drain at the end of a long pipe. It pours as long as thing.on; slow: true lets single fat drops fall.
import * as T from 'three';

const { sin, cos, PI, min, max, sqrt, floor } = Math;
// How wide its mouth is, inside and with its wall.
const r = 0.17;
const R = r + 0.17;

export const tap = (ctx, t) => {
  const { x, y, z } = t.at;
  const isHung = t.partId !== 'drain';
  // How long its pipe is, from 1.3 m over the mouth.
  const up = isHung ? 1.5 : 9;
  const K = ctx.shape;
  const board = new K.Board();
  const parts = mouth(K, board, K.at(x, y, z));
  pipe(board, K.at(x, y + 1.3, z), up);
  if (isHung) parts.push(...headerTank(K, board, K.at(x, y + 1.3 + up, z), 101.2 - (y + 1.3 + up)));
  parts.push(board.take('violet', 'pipe'));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    K.screw(parts, x + (R + 0.05) * cos(a), y + 0.93, z + (R + 0.05) * sin(a), 0.045, 0, 0, 0);
  }
  ctx.still(t.partId, parts);
  const wheel = crossWheel(ctx, t);
  // It sticks a little to the mouth even when it is shut.
  const stuck = [
    [x + r * 0.5, y - 0.02, z, 0.24, 0.05],
    [x - r * 0.6, y - 0.02, z + r * 0.4, 0.16, 0.04],
  ];
  ctx.slime.drips(t.partId, t.slow ? [] : stuck);
  return t.slow ? slowDrop(ctx, t) : pouring(ctx, t, wheel);
};

// How high the thing is that it pours on.
function under(t) {
  const { solid } = t.onto;
  return solid.on ? solid.top : t.at.y - 3;
}

function pouring(ctx, t, wheel) {
  const { x, y, z } = t.at;
  let low = under(t);
  let turn = 0;
  let open = t.on ? 1 : 0;
  const s = ctx.slime.stream(t.partId, { from: [x, y + 0.02, z], to: [x, low, z], r: r * 0.92, on: t.on });
  return {
    tick(dt) {
      s.on = t.on;
      low += (under(t) - low) * min(1, dt * 14 + (dt ? 0 : 1));
      s.at(x, low + 0.02, z);
      open += ((t.on ? 1 : 0) - open) * min(1, dt * 7);
      turn += dt * open * 2.2;
      wheel.rotation.z = turn + open * 1.6;
    },
  };
}

// One drop: it swells at the mouth, lets go, falls, and says plop. All from the time of the level.
function slowDrop(ctx, t) {
  const { x, y, z } = t.at;
  const every = max(1.2, sqrt(max(0.3, y - under(t)) / 11) + 0.35);
  const hang = every * 0.86;
  const size = r * 0.85;
  const d = ctx.moving(t.partId, [dropShape(ctx.shape)]);
  let last = -1;
  let splashed = -1;
  return {
    tick(dt, time) {
      const low = under(t);
      const fall = sqrt((2 * max(0.3, y - low)) / 22);
      const round = floor(time / every);
      const age = (time / every - round) * every;
      d.visible = t.on;
      if (!t.on) return;
      if (age < fall && round > 0) {
        d.position.set(x, y - 0.12 - 11 * age * age, z);
        const s = 1 + min(0.5, age * 0.9);
        d.scale.set(size / sqrt(s), size * s, size / sqrt(s));
      } else {
        const q = min(1, max(0, (age - fall) / max(0.1, hang - fall)));
        d.position.set(x, y + 0.06 - 0.18 * q * q, z);
        d.scale.set(size * q, size * q * (0.7 + 0.45 * q), size * q);
      }
      if (last >= 0 && age >= fall && splashed !== round) {
        splashed = round;
        if (dt) ctx.slime.splash(x, low + 0.02, z, 0.42, { r: 0.1, n: 5 });
      }
      last = round;
    },
  };
}

function dropShape(K) {
  return K.skin(
    'slime',
    'drop',
    (u, v) => {
      const a = u * 2 * PI;
      const q = v * PI;
      const k = sin(q) * (1 - 0.34 * cos(q));
      return [cos(a) * k, cos(q) * 1.25 + (v < 0.5 ? 0.35 * cos(q) ** 6 : 0), sin(a) * k];
    },
    20,
    14,
    true,
  );
}

// Mouth, collar, body.
function mouth(K, board, at) {
  const parts = [];
  board.turned(
    [
      [r + 0.03, -0.02],
      [R, -0.05, 1],
      [R + 0.05, 0.02, 1],
      [R + 0.05, 0.14, 1],
      [R - 0.02, 0.2],
      [R - 0.04, 0.32],
      [R + 0.1, 0.5],
      [R + 0.13, 0.62],
      [R + 0.13, 0.86],
      [R + 0.08, 0.98],
      [R - 0.05, 1.06],
      [R - 0.05, 1.3],
    ],
    32,
    { at },
  );
  board.turned(
    [
      [0, 0.12],
      [r + 0.03, 0.1],
      [r + 0.03, -0.02],
    ].reverse(),
    24,
    { at },
  );
  parts.push(board.take('violet', 'tap'));
  board.turned(
    [
      [R + 0.13, 0.66],
      [R + 0.17, 0.68, 1],
      [R + 0.17, 0.8, 1],
      [R + 0.13, 0.82],
    ],
    32,
    { at },
  );
  parts.push(board.take('steel', 'band'));
  return parts;
}

// With a flange every three metres.
function pipe(board, at, up) {
  board.turned(
    [
      [R - 0.05, 0],
      [R - 0.05, up],
    ],
    28,
    { at },
  );
  for (let h = 0.5; h < up; h += 3)
    board.turned(
      [
        [R - 0.05, h - 0.02],
        [R + 0.09, h, 1],
        [R + 0.09, h + 0.13, 1],
        [R + 0.04, h + 0.15],
        [R + 0.09, h + 0.17, 1],
        [R + 0.09, h + 0.3, 1],
        [R - 0.05, h + 0.32],
      ],
      28,
      { at },
    );
}

// In the open hall it ends in a small header tank of its own: a round belly with a window of slime, a brass band, a lid, and a rod up to the girder under the roof.
function headerTank(K, board, at, roof) {
  const parts = [];
  const W = R + 0.62;
  board.turned(
    [
      [R - 0.05, -0.1],
      [R + 0.12, -0.05, 1],
      [W * 0.72, 0.16],
      [W, 0.52],
      [W, 0.62, 0.6],
      [W - 0.06, 0.62],
      [W - 0.06, 1.5],
      [W, 1.5, 0.6],
      [W, 1.62],
      [W * 0.84, 1.92],
      [W * 0.4, 2.12],
      [0.16, 2.16],
      [0.13, 2.45, 0.6],
      [0, 2.45],
    ],
    32,
    { at },
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 2 * PI + 0.4;
    board.box(0, 1.06, W - 0.03, 0.2, 0.92, 0.12, { bevel: 0.03, at: at.clone().multiply(K.at(0, 0, 0, 0, a, 0)) });
  }
  const g = new K.Board();
  g.turned(
    [
      [W - 0.05, 0.62],
      [W - 0.05, 1.5],
    ],
    32,
    { at },
  );
  parts.push(g.take('slime', 'belly'));
  for (const h of [0.5, 1.5])
    g.turned(
      [
        [W, h],
        [W + 0.05, h + 0.03, 1],
        [W + 0.05, h + 0.12, 1],
        [W, h + 0.15],
      ],
      32,
      { at },
    );
  parts.push(g.take('amber', 'band'));
  if (roof > 3) {
    g.turned(
      [
        [0.05, 2.4],
        [0.05, roof],
      ],
      6,
      { at },
    );
    g.turned(
      [
        [0, 2.42],
        [0.13, 2.5, 1],
        [0.13, 2.62, 1],
        [0, 2.7],
      ],
      12,
      { at },
    );
    parts.push(g.take('steel', 'rod'));
  }
  return parts;
}

// A small cross wheel at the side that turns while it runs.
function crossWheel(ctx, t) {
  const K = ctx.shape;
  const { x, y, z } = t.at;
  const w = new K.Board();
  for (const a of [0, PI / 2])
    w.box(0, 0, 0.3, 0.46, 0.085, 0.07, { bevel: 0.025, at: new T.Matrix4().makeRotationZ(a) });
  for (const a of [0, 1, 2, 3])
    w.turned(
      [
        [0, -0.05],
        [0.075, -0.04, 0.5],
        [0.09, 0, 0.5],
        [0.075, 0.04, 0.5],
        [0, 0.05],
      ],
      16,
      { at: K.at(cos((a * PI) / 2) * 0.24, sin((a * PI) / 2) * 0.24, 0.3, PI / 2, 0, 0) },
    );
  const hub = [w.take('amber', 'wheel')];
  w.turned(
    [
      [0.06, 0],
      [0.06, 0.32],
      [0.1, 0.34, 1],
      [0.1, 0.39, 1],
      [0, 0.4],
    ],
    16,
    { at: K.at(0, 0, 0, PI / 2, 0, 0) },
  );
  hub.push(w.take('steel', 'axle'));
  const g = ctx.moving(t.partId, hub);
  const yaw = 0.5;
  g.position.set(x + sin(yaw) * (R + 0.08), y + 0.74, z + cos(yaw) * (R + 0.08));
  g.rotation.set(0, yaw, 0, 'YXZ');
  return g;
}
