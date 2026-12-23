// Lifts and shuttles: a floor with its motor underneath, and the rails it runs
// on, so that the way it goes is there to be seen.
import { dist } from '../../core/math.js';
import { primer as P } from '../../core/palette.js';
import { Swarm } from './batch.js';
import { crew, deck } from './decks.js';
import { shapeOf } from './forge.js';

const { abs, hypot, max, min } = Math;
const SEEN = 130;

function lift(f, s) {
  f.solid = true;
  deck(f, crew[s.skin] ? s : { ...s, skin: 'lift' }, { belly: false });
  const r = min(...s.poly.map((p) => max(abs(p[0]), abs(p[1]))));
  const D = max(0.35, min(0.42, s.depth || 1));
  f.box(P.red, 0, -D - 0.16, 0, r * 1.5, 0.4, r * 1.5);
  f.box(P.blue, 0, -D - 0.62, 0, r * 0.9, 0.56, r * 0.9);
  f.box(P.amber, 0, -D - 0.62, r * 0.46, r * 0.4, 0.2, 0.08);
}

function rails(f, s) {
  f.next();
  const wide = max(...s.poly.map((p) => abs(p[0])));
  const deep = max(...s.poly.map((p) => abs(p[1])));
  for (let i = 1; i < s.path.length; i++) {
    const a = s.path[i - 1];
    const b = s.path[i];
    if (abs(b.top - a.top) > hypot(b.x - a.x, b.z - a.z)) {
      const low = min(a.top, b.top) - 2;
      const high = max(a.top, b.top) + 1.6;
      const z = a.z - deep - 0.5;
      for (const k of [-1, 1]) f.truss(P.iron, [a.x + k * (wide + 0.6), low, z], [a.x + k * (wide + 0.6), high, z], 0.7, { bar: 0.12, bay: 1.3, top: P.ironLight });
      f.box(P.red, a.x, high + 0.3, z, wide * 2 + 2.4, 0.7, 1.1);
      f.hazard([a.x - wide - 1.2, high - 0.15, z], [a.x + wide + 1.2, high - 0.15, z], 1.12, 0.3);
    } else {
      const drop = 1.7;
      f.girder(P.iron, [a.x, a.top - drop, a.z], [b.x, b.top - drop, b.z], 0.5, 0.5, { pace: 1.4, top: P.ironLight });
    }
  }
}

// What is `part` of their castle is drawn over there.
export function makeMovers(course, stand, paint) {
  const all = course.solids.filter((s) => s.path);
  if (!all.length) return null;
  for (const s of all) if (!s.part) rails(stand, s);
  const root = new Swarm(all.map((s) => shapeOf((f) => lift(f, s))), all.length, paint);
  return {
    root,
    update({ hero: h, movers }) {
      root.begin();
      movers.forEach((s, i) => {
        if (!s.part && dist(s, h) < SEEN) root.put(s.x, s.top, s.z, 1, 0, 0, 0, i);
      });
      root.end();
    },
  };
}
