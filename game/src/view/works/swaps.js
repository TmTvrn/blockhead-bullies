// Blocks that are only there every other clap. Pink inside the colour: these
// answer to Pip's hands.
import * as T from 'three';
import { clamp01, dist } from '../../core/math.js';
import { pink } from '../../core/palette.js';
import { blocks, crew, inset, lay, outline, PLATE, tiles } from './decks.js';
import { meshOf } from './forge.js';

const { max, min } = Math;
const SEEN = 70;
const FLASH = 0.3;

function block(f, s) {
  const p = outline(s.poly);
  const y = () => 0;
  const [main, deep] = crew[s.skin];
  const D = max(0.4, s.depth || 1);
  const a = inset(p, 0.42);
  lay(f, main, p, y);
  lay(f, pink, inset(p, 0.34), y, 0.004);
  tiles(f, a, () => 0.008, PLATE, 2, 2);
  // Two mitts about to meet.
  for (const k of [-1, 1]) f.drum(pink, k * 0.36, 0.02, 0, 0.27, 0.27, 0.03, 12);
  f.box(pink, 0, 0.02, 0, 0.08, 0.03, 0.8);
  blocks(f, p, y, D, 0.06, main, deep);
}

// What is left of it while it is away: the outline, where it will be.
function ghost(f, s) {
  const p = outline(s.poly);
  const [main] = crew[s.skin];
  const ring = (e0, e1, h, d, col) => {
    const o = inset(p, e0);
    const q = inset(p, e1);
    if (o.length !== q.length) return;
    o.forEach((a, i) => {
      const n = (i + 1) % o.length;
      const b = o[n];
      f.quad(col, [b[0], h, b[1]], [a[0], h, a[1]], [q[i][0], h, q[i][1]], [q[n][0], h, q[n][1]]);
      f.quad(col, [a[0], h, a[1]], [b[0], h, b[1]], [b[0], h - d, b[1]], [a[0], h - d, a[1]]);
      f.quad(col, [q[n][0], h, q[n][1]], [q[i][0], h, q[i][1]], [q[i][0], h - d, q[i][1]], [q[n][0], h - d, q[n][1]]);
    });
  };
  ring(0, 0.13, 0, 0.16, main);
  ring(0.13, 0.2, 0.002, 0.1, pink);
}

export function makeSwaps(course) {
  const root = new T.Group();
  const all = course.solids.filter((s) => s.swap !== undefined).map((s) => {
    const paint = new T.MeshLambertMaterial({ vertexColors: true, emissive: pink, emissiveIntensity: 0 });
    const spot = new T.Group();
    const solid = meshOf((f) => block(f, s), paint);
    const left = meshOf((f) => ghost(f, s), paint, { cast: false });
    spot.position.set(s.x, s.top, s.z);
    spot.add(solid, left);
    root.add(spot);
    return { spot, solid, left, paint, on: s.swap === 0 ? 1 : 0 };
  });
  return {
    root,
    bind(stage) {
      stage.swaps.forEach((s, i) => { all[i].on = s.on ? 1 : 0; });
    },
    update(stage, t, dt) {
      const h = stage.hero;
      const age = stage.time - (stage.flipped ?? -9);
      stage.swaps.forEach((s, i) => {
        const o = all[i];
        o.spot.visible = dist(s, h) < SEEN;
        o.on += ((s.on ? 1 : 0) - o.on) * min(1, dt * 26);
        if (o.spot.visible) flip(o, s.on && age < FLASH ? 1 - age / FLASH : 0);
      });
    },
  };
}

// `lit` 0 to 1 is how hot the pink burns.
function flip({ solid, left, paint, on }, lit) {
  const a = clamp01(on);
  solid.visible = a > 0.02;
  // It grows down out of its own outline, so the top never lies about its height.
  const k = a >= 1 ? 1 : max(0.02, 1 - (1 - a) ** 2 * (1 - 1.4 * a));
  const wide = 0.86 + 0.14 * min(1, k);
  solid.scale.set(wide, max(0.02, min(1.06, k)), wide);
  left.visible = a < 1;
  left.scale.setScalar(1 + 0.05 * lit);
  paint.emissiveIntensity = 0.5 * lit;
}
