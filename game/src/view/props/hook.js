// A hook on a chain. Dark iron and red steel are theirs. Where his hands go it
// is round, white and pink.
import * as T from 'three';
import { dist } from '../../core/math.js';
import { meshOf } from '../works/forge.js';
import { hook as hookShape, links, rope } from '../works/iron.js';
import { ironPaint } from '../works/ironPaint.js';

const { sin, exp, min, atan2 } = Math;
const SIZE = 1.15;
const LIFT = 8;

// `ctx.rigs` knows how high the crane is that it hangs from (see works/rigs.js).
export function hookView(data, ctx) {
  const root = new T.Group();
  const top = ctx.rigs?.get(data) ?? 9;
  const steel = ironPaint();
  const swing = new T.Group();
  swing.position.y = top;
  const chain = meshOf((f) => {
    if (top > 12) for (const k of [-0.2, 0.2]) rope(f, [k, -top + 12, 0], [k, 0, 0], 0.1);
    links(f, [0, -top + 2.6 * SIZE, 0], [0, min(0, -top + 12), 0], 0.62);
  }, steel);
  const block = meshOf((f) => hookShape(f, 0, 1.2 * SIZE, 0, SIZE, 0, { grip: true }), steel);
  block.position.y = -top;
  swing.add(chain, block);
  root.add(swing);
  let up = data.after ? LIFT : 0;
  let nod = 0;
  return {
    root,
    far: 90,
    update(thing, t, dt, stage) {
      const { hold } = thing;
      const h = stage.hero;
      root.position.set(thing.x, thing.y, thing.z);
      // Nothing may fill the lens as it goes by.
      swing.visible = dist(ctx.eye, thing) > 3.4;
      const mine = h.state === 'swing' && h.swing.hook === hold;
      const yaw = mine ? atan2(h.swing.dx, h.swing.dz) : root.rotation.y;
      root.rotation.y = yaw;
      nod += ((mine ? -h.swing.a * 0.55 : 0) - nod) * min(1, dt * 18);
      block.rotation.x = nod;
      const age = thing.age ?? 9;
      const still = ctx.reduce ? 0.3 : 1;
      swing.rotation.x = mine ? 0 : still * (0.012 * sin(t * 1.1 + data.x) + 0.1 * exp(-1.3 * age) * sin(age * 4.4));
      up += ((hold.off && data.after ? LIFT : 0) - up) * min(1, dt * 2.6);
      swing.position.y = top + up;
    },
  };
}
