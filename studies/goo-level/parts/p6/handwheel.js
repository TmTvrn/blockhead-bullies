// The wheel that opens the tap: a yellow hand wheel on a stout post.
import * as T from 'three';
import { bolts, brass, face } from '../../view/shapes/melted.js';

const { PI, cos, sin, max } = Math;

function wheelPost(ctx, t, at) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const q = PI / 2;
  const id = t.partId;
  b.turned(
    [
      [0, 0],
      [0.66, 0, 0.6],
      [0.66, 0.12, 1],
      [0.4, 0.26, 0.6],
      [0.3, 0.5],
      [0.3, 0.86],
      [0.42, 0.95, 0.8],
      [0.44, 1.35, 0.8],
      [0.3, 1.5, 0.6],
      [0, 1.54],
    ],
    32,
    {},
  );
  b.turned(
    [
      [0, 0.3],
      [0.3, 0.3],
      [0.34, 0.42, 1],
      [0.34, 0.52, 1],
      [0.16, 0.56],
      [0, 0.56],
    ],
    26,
    { at: K.at(0, 1.14, 0, q, 0, 0) },
  );
  ctx.still(
    id,
    [
      b.take('violet'),
      ...bolts(
        K,
        Array.from({ length: 6 }, (_, i) => K.at(0.52 * sin((i * PI) / 3), 0.13, 0.52 * cos((i * PI) / 3))),
        0.07,
      ),
    ],
    at,
  );
}

function rimOf(ctx, kind, R, r, h) {
  const { shape: K } = ctx;
  return face(
    K.skin(
      kind,
      'rim',
      (u, v) => {
        const a = u * 2 * PI;
        const p = v * 2 * PI;
        const w = r * (1 + 0.08 * cos(a * 14));
        return [(R + w * cos(p)) * sin(a), (R + w * cos(p)) * cos(a), h * sin(p)];
      },
      56,
      10,
      true,
    ),
    0,
    [0, 1, 0],
  );
}

// The wheel that opens it: a yellow hand wheel on a stout post, turned at whoever comes from the middle. While it is wanted its rim glows and it wags a little. A glass pipe over the floor leads to the tap.
export const handwheel = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx;
  const id = t.partId;
  const b = new K.Board();
  const { x, y, z } = t.at;
  const at = K.at(x, y, z, 0, t.yaw, 0);
  const q = PI / 2;
  wheelPost(ctx, t, at);
  const out = [rimOf(ctx, 'brass', 0.62, 0.12, 0.13)];
  for (let i = 0; i < 4; i++)
    b.hose(
      [
        [0, 0.1, 0],
        [0, 0.34, 0.03],
        [0, 0.6, 0],
      ],
      0.07,
      10,
      { at: K.at(0, 0, 0, 0, 0, (i * PI) / 2), steps: 6 },
    );
  b.turned(
    [
      [0, -0.12],
      [0.2, -0.1, 0.8],
      [0.2, 0.1, 0.9],
      [0.1, 0.18, 0.7],
      [0, 0.19],
    ],
    20,
    { at: K.at(0, 0, 0, q, 0, 0) },
  );
  out.push(b.take('brass'));
  const g = ctx.moving(id, out);
  const lit = ctx.moving(id, [rimOf(ctx, 'amber', 0.62, 0.135, 0.145)]);
  for (const o of [g, lit]) {
    at.decompose(o.position, o.quaternion, o.scale);
    o.translateY(1.14);
    o.translateZ(0.68);
    o.userData.rest = o.quaternion.clone();
  }
  const Q = new T.Quaternion();
  const ax = new T.Vector3(0, 0, 1);
  const l = ctx.light(id, '#ffc021', 14, [x + sin(t.yaw) * 1.1, y + 1.5, z + cos(t.yaw) * 1.1], 7);
  return {
    tick(dt, time) {
      const wag = 0.16 * t.call * max(0, sin(time * 2.6)) * sin(time * 21);
      const a = t.a + wag;
      for (const o of [g, lit]) o.quaternion.copy(o.userData.rest).multiply(Q.setFromAxisAngle(ax, -a));
      const p = 0.5 + 0.5 * sin(time * 5.2);
      lit.visible = t.call > 0.1 && p > 0.35;
      const s = 1 + 0.09 * t.call * p;
      g.scale.setScalar(s);
      lit.scale.setScalar(s);
      l.on = 0.2 + t.call * (0.4 + p);
    },
  };
};
