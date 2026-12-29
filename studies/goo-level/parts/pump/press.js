// The press: behind glass three little ones stand in the way of a plate that never quite comes. A machine: no face on it.

const { sin, min } = Math;

export const press = (ctx, t) => {
  const K = ctx.shape;
  const id = t.partId;
  const { x, y, z } = t.at;
  const b = new K.Board();
  const plate = [];
  b.box(0, 0, 0, 5.2, 0.5, 2.6, { bevel: 0.09 });
  plate.push(b.take('steel'));
  b.box(0, -0.3, 0, 4.8, 0.16, 2.3, { bevel: 0.06 });
  plate.push(b.take('black'));
  for (const s of [-1, 1])
    b.turned(
      [
        [0.34, 0.2],
        [0.34, 6],
      ],
      24,
      { at: K.at(s * 1.6, 0, 0) },
    );
  plate.push(b.take('steel'));
  b.box(0, 0.5, 1.1, 5.2, 0.4, 0.2, { bevel: 0.05 });
  plate.push(b.take('amber'));
  const top = ctx.moving(id, plate);
  const gate = ctx.moving(
    id,
    (() => {
      b.box(0, 1.45, 0, 5.6, 2.9, 0.08, { bevel: 0.03 });
      const g = b.take('clear');
      for (const s of [-1, 1]) b.box(0, 1.45 + s * 1.45, 0, 5.8, 0.18, 0.2, { bevel: 0.05 });
      return [g, b.take('steel')];
    })(),
  );
  const flow = ctx.slime.stream(id, {
    from: [x + 4.4, y + 8, z + 2.2],
    to: [x + 4.4, y + 2.2, z + 2.2],
    r: 0.2,
    on: true,
    ring: false,
  });
  const flow2 = ctx.slime.stream(id, {
    from: [x - 4.4, y + 8, z + 2.2],
    to: [x - 4.4, y + 2.2, z + 2.2],
    r: 0.2,
    on: true,
    ring: false,
  });
  let rise = 0;
  return {
    tick(dt, time) {
      const off = ctx.L.flags.press === 'off';
      flow.on = flow2.on = !off;
      rise += ((off ? 1 : 0) - rise) * min(1, dt * 2);
      top.position.set(
        x,
        y + 4.0 - 0.75 * t.push * (1 - rise) + 1.4 * rise + (t.push > 0.97 && !off ? 0.03 * sin(time * 60) : 0),
        z + 0.2,
      );
      gate.position.set(x, y + 0.15 + 3.4 * rise, z + 1.7);
      gate.visible = rise < 0.97;
    },
  };
};
