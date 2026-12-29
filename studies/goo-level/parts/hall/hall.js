// The great hall round the whole level: riveted walls with ribs, warm windows, pipes, tanks, catwalks (shell.js), a roof with skylights (roof.js),
// a machine town in the empty middle (town.js) and a glowing pit full of dark machines (pit.js).
// Everything stands outside the way: walls run round x -55..121, z -184..32 up to y 112; the town fills x 26..104, z -68..-14.
// It is always shown (group 'hall') and is one draw; what is behind the camera costs nothing, what is far has fewer triangles (cells.js). Its light is set by view/engine/light.js.
import * as T from 'three';
import { cellsOf } from './cells.js';
import { roofCrane } from './crane.js';
import { halosOf, shaftsOf, tankShine } from './glow.js';
import { Mass } from './kit.js';
import { hallMaterial } from './materials.js';
import { glowingPit } from './pit.js';
import furnish from './props.js';
import { roofOver } from './roof.js';
import { shellBays } from './shell.js';
import { machineTown } from './town.js';
import { turningWheels } from './wheels.js';

export default function (ctx) {
  const group = ctx.group('hall');
  const material = hallMaterial();
  const { uniforms } = material;
  const hall = collect();
  shellBays(hall);
  const cones = roofOver(hall);
  machineTown(hall);
  const legs = glowingPit(hall, ctx);
  const mesh = (m, name) => Object.assign(cellsOf(ctx, m, hall.lamps, material), { name });
  group.add(mesh(hall.all, 'hall'));
  for (const [id, m] of Object.entries(legs)) ctx.group(id).add(mesh(m, 'legs'));
  const tickWheels = turningWheels(ctx, group, material);
  group.add(halosOf(hall.halos, uniforms));
  const shafts = shaftsOf(cones, uniforms);
  group.add(shafts);
  furnish(ctx);
  const tickShine = tankShine(ctx, group);
  const tickCrane = roofCrane(group, material);
  ctx.hall = { uniforms, lamps: hall.lamps, shafts };
  return {
    tick(dt, t) {
      uniforms.uTime.value = t;
      tickShine(t);
      tickWheels(t);
      tickCrane(t);
    },
  };
}

// What everybody builds into: one mass, lamps whose light is baked into it, and halos.
function collect() {
  const lamps = [];
  const halos = [];
  const push =
    (list) =>
    (x, y, z, far, color, k = 1) => {
      const c = new T.Color(color);
      list.push([x, y, z, far, c.r * k, c.g * k, c.b * k]);
    };
  return {
    all: new Mass(true),
    lamps,
    halos,
    lamp: push(lamps),
    halo: push(halos),
  };
}
