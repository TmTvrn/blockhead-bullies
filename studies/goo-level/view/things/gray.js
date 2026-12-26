// Plain stand-ins, so that everything can be played before it is beautiful.
const post = (ctx, t, kind, r, h, dy = 0) => {
  const K = ctx.shape,
    b = new K.Board();
  b.turned(
    [
      [0, 0],
      [r, 0],
      [r, h],
      [0, h],
    ],
    20,
    {},
  );
  const g = ctx.moving(t.partId, [b.take(kind)]);
  g.position.set(t.at.x, t.at.y + dy, t.at.z);
  return g;
};
export const tap = (ctx, t) => {
  post(ctx, t, 'violet', 0.3, 0.6);
  const s = post(ctx, t, 'slime', 0.16, 1);
  return {
    tick() {
      s.visible = t.on;
      const l = t.at.y - (t.onto?.solid.top ?? t.at.y - 3);
      s.scale.y = l;
      s.position.y = t.at.y - l;
    },
  };
};
export const valve = (ctx, t) => {
  const v = ctx.bring(t.partId, 'valve');
  v.root.position.set(t.at.x, t.at.y, t.at.z);
  return {
    tick(dt) {
      if (t.spun !== undefined && (t.spun += dt) < 1) v.nodes.wheel && (v.nodes.wheel.rotation.z += dt * 6);
    },
  };
};
export const greatvalve = (ctx, t) => {
  const v = ctx.bring(t.partId, 'valve');
  v.root.position.set(t.at.x, t.at.y + 0.8, t.at.z);
  v.root.scale.setScalar(2.4);
  v.root.rotation.x = -Math.PI / 2;
  return {
    tick() {
      v.root.rotation.z = -t.turn * 2.1;
    },
  };
};
export const hook = (ctx, t) => {
  const g = post(ctx, t, 'amber', 0.25, 0.5, -0.25);
  post(ctx, t, 'steel', 0.05, 12, 0.2);
  return {
    tick() {
      g.visible = true;
    },
  };
};
export const jet = (ctx, t) => {
  const K = ctx.shape,
    b = new K.Board();
  b.turned(
    [
      [0, 0],
      [0.5, 0],
      [0.7, 5],
      [0, 5],
    ],
    16,
    { at: K.at(0, 0, 0, Math.PI / 2, 0, 0) },
  );
  const g = ctx.moving(t.partId, [b.take('slime')]);
  g.position.set(t.at.x, t.at.y, t.at.z);
  g.rotation.y = t.yaw;
  return {
    tick() {
      g.visible = t.on || t.warn > 0;
      g.scale.set(1, 1, t.on ? 1 : 0.06 + 0.05 * Math.sin(t.warn * 40));
    },
  };
};
export const slinger = (ctx, t) => {
  const list = Array.from({ length: 4 }, () => post(ctx, t, 'foam', 0.8, 1));
  return {
    tick() {
      list.forEach((g, i) => {
        const o = t.shots[i];
        g.visible = !!o;
        if (!o) return;
        const u = Math.min(1, o.t / o.time);
        g.position.set(
          o.from[0] + (o.to[0] - o.from[0]) * u,
          o.from[1] + (o.to[1] - o.from[1]) * u + 14 * u * (1 - u),
          o.from[2] + (o.to[2] - o.from[2]) * u,
        );
      });
    },
  };
};
export const goal = (ctx, t) => {
  const g = post(ctx, t, 'amber', 1.5, 0.3);
  return {
    tick(dt) {
      g.rotation.y += dt;
    },
  };
};
export const jar = (ctx, t) => {
  const g = post(ctx, t, 'clear', 0.7, 1.6);
  return {
    tick() {
      g.visible = !t.target.dead;
    },
  };
};
export const knob = (ctx, t) => {
  const g = post(ctx, t, 'amber', 0.3, 0.4);
  return {
    tick() {
      g.visible = true;
    },
  };
};
