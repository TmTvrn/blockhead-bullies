// Somebody's own press. What goes in comes out flat, and does not mind much.
import * as T from 'three';
import { gear, small, stripes } from '../../view/shapes/fittings.js';
import { pose } from '../../view/shapes/instanced.js';
import { HUB, LEN, R, cheeks, drum } from './roller.js';

const { PI, sin, max, min } = Math;

function pressTable(ctx, t) {
  const K = ctx.shape;
  const id = t.partId;
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  const steelBoard = new K.Board();
  cheeks(ctx, id, x, y, z, half, { high: 2, deep: 0.02, lamps: false });
  t.always = true;
  steelBoard.box(x + 1.15, y + 0.06, z, 1.7, 0.12, t.wide, { bevel: 0.03 });
  steelBoard.block(
    [
      [-1.55, 0],
      [-0.45, 0],
      [-0.45, 0.1],
      [-1.55, 0.02],
    ].flatMap(([u, v]) => [-half, half].map((e) => [x + u, y + v, z + e])),
    { bevel: 0.01 },
  );
  ctx.still(id, [steelBoard.take('steel')]);
  ctx.still(id, stripes(K, t.wide - 0.2, 0.3, K.at(x - 1.85, y + 0.015, z, -PI / 2, 0, PI / 2)));
}

// Makes the body of a bully as thin as he is just now, and gives him his own size back afterwards.
function flattener(ctx) {
  let last = null;
  let base = 1;
  const release = () => {
    if (!last) return;
    last.root.scale.setScalar(base);
    last.root.rotation.order = 'XYZ';
    last = null;
  };
  const press = (foe, thick, lie, bend, squash) => {
    const body = ctx.crew?.bodyFor?.(foe);
    if (last !== body) release();
    if (!body) return;
    const { root } = body;
    if (!last) {
      last = body;
      base = root.scale.x;
    }
    root.rotation.order = 'YXZ';
    root.rotation.set(-lie * 1.5 + bend, foe.yaw, bend * 0.5);
    root.scale.set(base * (1 + 0.16 * (1 - thick)), base * (1 + 0.22 * (1 - thick)) * squash, base * thick);
    root.position.y += 0.12 * lie;
  };
  return { press, release };
}

// The same fellow later on, as a survivor in another part: still flat.
function flatMate(ctx) {
  let mate = null;
  let helper = null;
  return (time) => {
    helper ??= ctx.L.foes.find((f) => f.id === 'helper-punchy3') ?? false;
    const flat = helper && helper.here && ctx.L.flags.survivors?.punchy3?.flat;
    const body = flat ? ctx.crew?.bodyFor?.(helper) : null;
    if (mate && mate.body !== body) {
      mate.body.root.scale.setScalar(mate.size);
      mate = null;
    }
    if (!body) return;
    mate ??= { body, size: body.root.scale.x };
    body.root.scale.set(mate.size * 1.14, mate.size * 1.2, mate.size * 0.08);
    body.root.rotation.z = 0.09 * sin(time * 2.3);
  };
}

export const flatpress = (real, t) => {
  // turned: the whole machine a quarter round, so that things go through it to +z
  const id = t.partId;
  const W = t.turned
    ? new T.Matrix4()
        .makeTranslation(t.at.x, t.at.y, t.at.z)
        .multiply(new T.Matrix4().makeRotationY(-PI / 2))
        .multiply(new T.Matrix4().makeTranslation(-t.at.x, -t.at.y, -t.at.z))
    : new T.Matrix4();
  const at = (m) => m.premultiply(W);
  const ctx = Object.create(real, { still: { value: (i, parts) => real.still(i, parts, W) } });
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  const D = drum(real, id);
  const d = D.take();
  const G = gear(real, id);
  const g = G.take();
  const H = small(real, id);
  const h = H.take();
  pressTable(ctx, t);
  const flatten = flattener(ctx);
  const mate = flatMate(ctx);
  return {
    tick(dt, time) {
      const a = ((t.busy ? 5 : t.speed) * time) / R;
      const sh = (t.ouch + t.busy * 0.6) * 0.06 * sin(time * 70);
      const sc = t.wide / LEN;
      D.m.put(d, at(pose(x, y + HUB + sh + t.busy * 0.1, z, 0, 0, a, 1, 1, sc - 0.04)));
      D.m.done();
      G.m.put(g, at(pose(x, y + HUB, z + half + 0.72, 0, 0, a)));
      G.m.done();
      H.m.put(h, at(pose(x + 0.42, y + HUB - 0.33, z + half + 0.72, 0, 0, (-a * 14) / 9, 0.6)));
      H.m.done();
      if (t.foe) {
        const v = t.through;
        const up = max(0, min(1, (t.t - 1.5) / 0.5));
        const spring = up < 1 ? up * up * (3 - 2 * up) : 1;
        const thin = 0.075 + (1 - 0.075) * (1 - min(1, max(0, v * 1.6)));
        flatten.press(t.foe, thin, min(1, v * 2.2) * (1 - spring), t.sway, 1 + 0.08 * sin(time * 9) * (1 - spring));
      } else flatten.release();
      mate(time);
    },
  };
};
