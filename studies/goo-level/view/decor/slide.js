// Set dressing of the way home: a string of lamps over the goal door that lights up bulb by bulb when it opens, and what people left there. Also moves the shared slime spray.
import { spray, many, lathe, tube, box, rnd } from '../things/p56-kit.js';
export default function (ctx) {
  const { L, shape: K } = ctx, { sin, cos, PI, floor, min } = Math, id = 'slide', S = spray(ctx), door = L.things.find((t) => t.view === 'goal'), p = [], n = 19, a = [-18.8, 32, 5.7], b = [-18.8, 32, -1.7];
  for (const [y, side] of [[34.6, 0], [33, 1]]) { const line = []; for (let i = 0; i <= 18; i++) { const u = i / 18, x = -18.6 + 1.2 * side, z = 8 - 14 * u; line.push([x, y + 1.6 * (2 * u - 1) ** 2 + 0.12 * sin(u * 9), z]); } ctx.still(id, [tube(K, 'black', line, 0.035, 6)]); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; p.push([-18.6 + 1.2 * side, y + 1.6 * (2 * u - 1) ** 2 + 0.12 * sin(u * 9) - 0.2, 8 - 14 * u]); } }
  for (const z of [8, -6]) for (const x of [-18.6, -17.4]) ctx.still(id, [lathe(K, 'violet', [[0, 0], [0.3, 0, 1], [0.3, 0.12, 1], [0.09, 0.3], [0.07, x < -18 ? 7.8 : 6.2], [0.16, x < -18 ? 7.9 : 6.3, 1], [0, x < -18 ? 8.05 : 6.45]], 16)], K.at(x, 28.4, z < 0 ? -4.7 : 6.7));
  const bulbs = many(ctx, id, [lathe(K, 'amber', [[0, -0.17], [0.09, -0.15], [0.14, -0.05], [0.1, 0.07], [0.05, 0.1], [0, 0.1]], 10)], p.length); p.forEach((q, i) => bulbs.put(i, K.at(...q)));
  ctx.props?.bins?.(id, { at: [-11.6, 28.6, 6.2], yaw: PI * 1.15 }); ctx.props?.stool?.(id, { at: [-19.2, 28.6, 5.4], yaw: 0.4 }); ctx.props?.cans?.(id, { at: [-19.4, 28.6, -3.4], yaw: 1.2 }); void a; void b; void cos; void box; void rnd;
  return { tick(dt) { S.tick(dt); bulbs.show(min(p.length, floor((door?.open ?? 0) * 1.05 * p.length))); } };
}
