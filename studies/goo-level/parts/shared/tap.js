// Pictures of things, owner: see CONTRACT.md. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }); beats the gray one of the same name.
// tap: hangs under a small header tank on a rod from the roof (with pipe: n under n metres of pipe that go on behind something; in the drain always; or, wall: yaw, out of a wall behind it). Pours as long as thing.on; slow: true lets single fat drops fall, one every 1.2 s. pipe: metres of pipe above it, r: how much comes.
import * as T from 'three';
const { sin, cos, PI, min, max, sqrt, floor } = Math;
export const skins = {}; // { <skin>: (shape, solid, ctx) => parts }, beats view/skins.js
export const tap = (ctx, t) => {
  const { shape: K, L } = ctx;
  const id = t.partId;
  const { x, y, z } = t.at;
  const r = t.r ?? 0.17;
  const R = r + 0.17;
  const board = new K.Board();
  const parts = [];
  const hung = t.wall === undefined && t.pipe === undefined && t.partId !== 'drain';
  const up = t.pipe ?? (hung ? 1.5 : 9);
  const at = K.at(x, y, z);
  const wall = t.wall !== undefined;
  // Mouth, collar, body; then the pipe with a flange every three metres.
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
  const m = wall
    ? K.at(x, y + 1.3, z, PI / 2, 0, 0).premultiply(new T.Matrix4().makeTranslation(0, 0, 0))
    : K.at(x, y + 1.3, z);
  if (wall) {
    const s = sin(t.wall);
    const c = cos(t.wall);
    const l = t.pipe ?? 2;
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = ((i / 8) * PI) / 2;
      pts.push([x - s * 0.5 * (1 - cos(a)), y + 1.25 + 0.5 * sin(a), z - c * 0.5 * (1 - cos(a))]);
    }
    pts.push([x - s * l, y + 1.75, z - c * l]);
    board.hose(pts, R - 0.05, 20, {});
  } else {
    board.turned(
      [
        [R - 0.05, 0],
        [R - 0.05, up],
      ],
      28,
      { at: m },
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
        { at: m },
      );
  }
  // In the open hall it ends in a small header tank of its own: a round belly with a window of slime, a brass band, a lid, and a rod up to the girder under the roof.
  if (hung) {
    const q = K.at(x, y + 1.3 + up, z);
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
      { at: q },
    );
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 2 * PI + 0.4;
      board.box(0, 1.06, W - 0.03, 0.2, 0.92, 0.12, { bevel: 0.03, at: q.clone().multiply(K.at(0, 0, 0, 0, a, 0)) });
    }
    const g = new K.Board();
    g.turned(
      [
        [W - 0.05, 0.62],
        [W - 0.05, 1.5],
      ],
      32,
      { at: q },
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
        { at: q },
      );
    parts.push(g.take('amber', 'band'));
    const roof = 101.2 - (y + 1.3 + up);
    if (roof > 3) {
      g.turned(
        [
          [0.05, 2.4],
          [0.05, roof],
        ],
        6,
        { at: q },
      );
      g.turned(
        [
          [0, 2.42],
          [0.13, 2.5, 1],
          [0.13, 2.62, 1],
          [0, 2.7],
        ],
        12,
        { at: q },
      );
      parts.push(g.take('steel', 'rod'));
    }
  }
  parts.push(board.take('violet', 'pipe'));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    K.screw(parts, x + (R + 0.05) * cos(a), y + 0.93, z + (R + 0.05) * sin(a), 0.045, 0, 0, 0);
  }
  ctx.still(id, parts);
  // A small cross wheel at the side that turns while it runs.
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
  const g = ctx.moving(id, hub);
  const yaw = (t.wall ?? 0) + 0.5;
  g.position.set(x + sin(yaw) * (R + 0.08), y + 0.74, z + cos(yaw) * (R + 0.08));
  g.rotation.set(0, yaw, 0, 'YXZ');
  let turn = 0;
  let open = t.on ? 1 : 0;
  const under = () => {
    const s = t.onto?.solid;
    return s && s.on ? s.top : L.s.place?.floorAt?.(x, z, y - 0.5) || t.floor || y - 3;
  };
  const low = { y: under() };
  // It sticks a little to the mouth even when it is shut.
  const lip = ctx.slime.drips(
    id,
    t.slow
      ? []
      : [
          [x + r * 0.5, y - 0.02, z, 0.24, 0.05],
          [x - r * 0.6, y - 0.02, z + r * 0.4, 0.16, 0.04],
        ],
  );
  if (t.slow) {
    // One drop: it swells at the mouth, lets go, falls, and says plop. All from L.time.
    const every = max(t.every ?? 1.2, sqrt(max(0.3, y - under()) / 11) + 0.35);
    const ball = K.skin(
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
    const d = ctx.moving(id, [ball]);
    let last = -1;
    const size = r * 0.85;
    return {
      tick(dt, time) {
        low.y = under();
        const h = max(0.3, y - low.y);
        const fall = sqrt((2 * h) / 22);
        const c = time / every;
        const k = floor(c);
        const a = (c - k) * every;
        d.visible = t.on;
        const hang = every * 0.86;
        if (!t.on) return;
        // It falls while the next one is already growing: two in turn share one body, for the fall is shorter than a round or simply longer lived.
        const fell = a < fall ? a : -1;
        if (fell >= 0 && k > 0) {
          d.position.set(x, y - 0.12 - 11 * fell * fell, z);
          const s = 1 + min(0.5, fell * 0.9);
          d.scale.set(size / sqrt(s), size * s, size / sqrt(s));
        } else {
          const q = min(1, max(0, (a - fall) / max(0.1, hang - fall)));
          d.position.set(x, y + 0.06 - 0.18 * q * q, z);
          d.scale.set(size * q, size * q * (0.7 + 0.45 * q), size * q);
        }
        if (last >= 0 && a >= fall && this.hit !== k) {
          this.hit = k;
          if (dt) ctx.slime.splash(x, low.y + 0.02, z, 0.42, { r: 0.1, n: 5 });
        }
        last = k;
        open = 1;
        turn = 0;
      },
    };
  }
  const s = ctx.slime.stream(id, { from: [x, y + 0.02, z], to: [x, low.y, z], r: r * 0.92, on: t.on });
  return {
    tick(dt) {
      s.on = t.on;
      const f = under();
      low.y += (f - low.y) * min(1, dt * 14 + (dt ? 0 : 1));
      s.at(x, low.y + 0.02, z);
      open += ((t.on ? 1 : 0) - open) * min(1, dt * 7);
      turn += dt * open * 2.2;
      g.rotation.z = turn + open * 1.6;
      void lip;
    },
  };
};
