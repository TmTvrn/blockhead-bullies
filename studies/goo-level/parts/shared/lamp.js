// A lantern on a post with its own light: arm and light point along yaw. Gives back the light.
import { lantern } from '../../view/shapes/lacquer.js';

const { sin, cos } = Math;

export function lamp(ctx, id, [x, y, z], yaw, height, power) {
  const K = ctx.shape;
  ctx.still(id, lantern(K, height), K.at(x, y, z, 0, yaw, 0));
  return ctx.light(id, '#ffb158', power, [x + 0.55 * cos(yaw), y + height - 0.7, z - 0.55 * sin(yaw)], 9);
}
