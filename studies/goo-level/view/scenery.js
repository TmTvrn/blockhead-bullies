// What the solids of the simulation look like. One maker per skin: (shape, solid) => parts around the solid's middle, y 0 = the top he stands on.
// Solids that never move are joined; the others get a Group that follows them.
import { SKINS } from './skins.js';
import { MORE_SKINS } from './things/index.js';
export default function (ctx) {
  const { L, shape } = ctx,
    live = [];
  for (const s of L.solids) {
    if (s.skin === 'hidden' || s.skin === 'sponge') continue;
    const make = MORE_SKINS[s.skin] ?? SKINS[s.skin];
    if (!make) throw new Error('no skin ' + s.skin);
    const parts = make(shape, s, ctx);
    if (!parts?.length) continue;
    if (s.move && s.skin !== 'mat' && s.skin !== 'chute') {
      const g = ctx.moving(s.partId, parts);
      live.push([s, g]);
    } else ctx.still(s.partId, parts, shape.at(s.x, s.top, s.z));
  }
  return {
    tick() {
      for (const [s, g] of live) {
        g.position.set(s.x, s.top, s.z);
        g.visible = s.on;
      }
    },
  };
}
