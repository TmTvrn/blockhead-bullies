// Everything of theirs that goes round: propellers and the drums of winches.
import { dist } from '../../core/math.js';
import { primer as P } from '../../core/palette.js';
import { Swarm } from './batch.js';
import { shapeOf } from './forge.js';

const { PI } = Math;
// Nobody sees them turn from farther away than this.
const SEEN = 130;

// Three blades, 3 m long, stripes at the tips.
export const rotorShape = () => shapeOf((f) => {
  f.drum(P.red, 0, 0.12, 0, 0.5, 0.26, 0.5, 6);
  for (let i = 0; i < 3; i++) {
    f.push(0, 0, 0, (i * 2 * PI) / 3, 0, 0.16);
    f.beam(P.ironLight, [0, 0, 0.3], [0, 0, 2.1], 0.44, 0.1, undefined, undefined, false);
    f.hazard([0, 0, 2.03], [0, 0, 2.93], 0.5, 0.13, { pitch: 0.3, slant: 0 });
    f.pop();
  }
});
export const makeRotors = (room, paint, more) => new Swarm([rotorShape()], room, paint, { receive: false, ...more });

const drumShape = () => shapeOf((f) => {
  f.drum(P.redDeep, 0, 0, 0, 0.5, 0.5, 1.7, 8, P.redDeep, 'x');
  for (let i = 0; i < 4; i++) f.drum(i % 2 ? P.iron : P.ironLight, -0.6 + i * 0.4, 0, 0, 0.62, 0.62, 0.2, 8, P.iron, 'x');
  f.beam(P.amber, [1.35, 0, 0], [1.35, 0.7, 0.35], 0.16);
});

// `hubs` are { x, y, z, s, w }: size, and how fast. A `far` one belongs to the
// town and never stops.
export function makePropellers(hubs, paint, reduce) {
  const root = makeRotors(hubs.length, paint);
  return {
    root,
    update({ hero }, t) {
      root.begin();
      hubs.forEach((o, i) => {
        if (o.far || dist(o, hero) < SEEN) root.put(o.x, o.y, o.z, o.s, t * (reduce ? 2 : o.w) * (i % 2 ? 1 : -1) + i);
      });
      root.end();
    },
  };
}

export function makeDrums(winches, paint, reduce) {
  const root = new Swarm([drumShape()], winches.length, paint, { cast: false, receive: false });
  return {
    root,
    update({ hero }, t) {
      root.begin();
      for (const o of winches) if (dist(o, hero) < SEEN) root.put(o.x, o.y, o.z, o.s, o.ry, t * (reduce ? 0.3 : 1.6));
      root.end();
    },
  };
}
