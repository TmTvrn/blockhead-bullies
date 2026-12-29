// All the slime of the level. Everybody may use it as `ctx.slime`:
//
//   stream(partId, o)         a pouring rope of goo, thin where it falls fast, with bulges and a splash where it lands
//       o = { from: [x, y, z], to: [x, y, z], r: .16, on: true, speed: 1 (downwards at the mouth), wide: 1, ring: true }
//       returns { on: bool (set it whenever you like: it runs out and starts again by itself), at(x, y, z) moves its end, mesh }
//   fall(partId, o)           a slime fall: a stream `w` metres wide along x. { from, to, w: 3, r: .2 }
//   drips(partId, spots)      drops that swell, hang and fall: spots = [[x, y, z, length .2 to 1, r?], ...]
//   loose(spots)              the same for something that moves: { mesh, flow: 0..1 }
//   edge(partId, a, b, o)     drips all along an edge from a to b, no two alike. { every: .55, long: .6, r: .07 }
//   wet(pool)                 -> name of a kind for ctx.still(...): violet plastic, lit green from below, wet as high as the slime lately stood
//   up(pool)                  -> { value }: how much green light its walls get (0 to 0.9), more the higher a breathing pool stands
//   splash(x, y, z, power, o) drops and a crown; ripples if there is a pool     ripple(x, z, power, y)     spray(x, y, z, n, o)     splat(x, y, z, size, time)
// Slime that stands still: ctx.mats.slime (kind 'slime'), good anywhere above a pool. Every pool gets a tub by itself unless it says `bare: true` (basin.js).
// Everything moves by L.time, so a picture of one moment is always the same.
//
// pools.js (survey.js, bubbles.js) · basin.js · ropes.js, streams.js, squirts.js · drips.js · drops.js · events.js · twin.js · the material: goo.js, shaders.js
import { ground } from '../engine/surfaces.js';
import { makeBasins } from './basin.js';
import { makeDrips } from './drips.js';
import { makeDrops } from './drops.js';
import { makeEvents } from './events.js';
import { makeGoo } from './goo.js';
import { makePools } from './pools.js';
import { makeRopes } from './ropes.js';
import { makeSquirts } from './squirts.js';
import { makeStreams } from './streams.js';
import { twin } from './twin.js';

export default function (ctx) {
  const { L } = ctx;
  ground(L);
  const kit = makeGoo(ctx),
    { now, low } = kit,
    pools = makePools(ctx, kit),
    { ripple, wet, up } = pools,
    newRope = makeRopes(ctx, kit),
    squirts = makeSquirts({ newRope, pools }),
    drops = makeDrops(ctx, kit, ripple),
    { splash, spray, splat } = drops,
    streams = makeStreams(ctx, { newRope, pools, drops }),
    { stream, fall } = streams,
    hanging = makeDrips(ctx, kit),
    { drips, loose, edge } = hanging,
    events = makeEvents(ctx, { now, pools, drops, squirt: squirts.squirt }),
    ape = twin(ctx, { splash, ripple, spray }),
    basin = makeBasins(ctx, { low, wet, drips });
  for (const p of L.pools) if (!p.bare) basin(p);
  return {
    stream,
    fall,
    drips,
    loose,
    edge,
    wet,
    up,
    splash,
    ripple,
    spray,
    splat,
    tick(dt, t) {
      now.value = t;
      ape.tick(dt, t);
      pools.tick(dt);
      hanging.tick();
      streams.tick(dt, t);
      squirts.tick(dt, drops);
      drops.tick(t);
      events.tick(dt, t);
    },
  };
}
