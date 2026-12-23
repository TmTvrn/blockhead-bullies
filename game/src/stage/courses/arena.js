// The yard: one iron deck in the sky for Arcade and Practice. A brawl floor
// with a step up on either side, a spring in two corners and a grip over the
// back, so the hands have somewhere to go when the floor gets crowded.
import { rect } from '../solids.js';

const { PI } = Math;
const N = PI;

const blank = () => ({
  solids: [], foes: [], springs: [], grips: [], gates: [], drawers: [], bells: [], marbles: [], shooters: [], yarns: [], mallets: [],
  rails: [], crates: [], walls: [], signs: [], decor: [], route: [], acts: [], frames: [], things: [], hums: [], scenes: [],
});

function deck(course, { w = 23, d = 17 } = {}) {
  let id = 0;
  const solid = (skin, x, y, z, sw, sd, depth, more = {}) => course.solids.push({
    id: `${skin}${id++}`, skin, x, top: y, z, poly: rect(sw, sd, more.cut || 0), depth, seed: id, held: 'crane', ...more,
  });
  solid('stone', 0, 0, 0, w, d, 1.6, { cut: 3.4 });
  for (const side of [-1, 1]) {
    solid(side < 0 ? 'red' : 'blue', side * (w / 2 + 2.6), 1.5, -3, 4.4, 5.4, 1.2);
    course.springs.push({ x: side * (w / 2 - 2.1), y: 0, z: d / 2 - 2.3, height: 4.4 });
  }
  solid('gold', 0, 3, -d / 2 - 4.4, 6, 4, 1.1);
  course.grips.push({ x: 0, y: 5.4, z: -d / 2 - 3.4, style: 'float' });
  course.start = { x: 0, y: 0, z: 4.6, yaw: N };
  course.bells = [];
  course.roam = { yaw: 0, pitch: 0.56, dist: 15.5, kill: 9, hold: 3.2, zones: [{ x: 0, y: 0, z: -0.6, r: 30, lean: 0.55 }] };
  course.ringout = 9;
  return course;
}

const w = (kind, x, z, more) => ({ kind, x, z, ...more });

// Easy first, then two at once, then the same tricks together.
export const ROUNDS = [
  { name: 'Warm-up', waves: [[w('boing', -3, -3), w('boing', 3, -3)], [w('boing', -5, -2), w('boing', 0, -5), w('boing', 5, -2)]] },
  { name: 'Hammer Time', waves: [[w('bonk', 0, -4)], [w('bonk', -4, -3), w('boing', 4, -4), w('boing', 5, 0)]] },
  { name: 'Short Fuse', waves: [[w('bomb', -3, -4), w('boing', 4, -3)], [w('bomb', -5, -3), w('bomb', 5, -3), w('bonk', 0, -5)]] },
  { name: 'Table Saw', waves: [[w('saw', 0, -5)], [w('saw', -6, -4), w('boing', 3, -4), w('boing', 6, -1)], [w('saw', -6, -5), w('saw', 6, 2)]] },
  { name: 'Head Cold', waves: [[w('achoo', 0, -6)], [w('achoo', -6, -5), w('bonk', 3, -3)], [w('achoo', -7, -5), w('achoo', 7, -5), w('boing', 0, -3)]] },
  { name: 'Shut the Door', waves: [[w('blockade', 0, -4)], [w('blockade', -4, -4), w('blockade', 4, -4), w('bomb', 0, -6)]] },
  { name: 'Low Flying', waves: [[w('rotor', -3, -4, { y: 3 }), w('rotor', 3, -4, { y: 3 })], [w('rotor', -5, -4, { y: 3 }), w('rotor', 5, -4, { y: 3 }), w('saw', 0, -6)]] },
  { name: 'Timber', waves: [[w('timber', 0, -5)], [w('timber', -5, -5), w('timber', 5, -5), w('boing', 0, -3)]] },
  { name: 'Everybody In', keep: 2, waves: [[w('bonk', -4, -4), w('achoo', 6, -5), w('boing', 0, -3)], [w('saw', -6, -4), w('blockade', 4, -4)], [w('rotor', 0, -5, { y: 3 }), w('bomb', -5, -3), w('bomb', 5, -3), w('bonk', 0, -6)]] },
  { name: 'Heavy Walker', waves: [[w('walker', 0, -5)]] },
];

export function buildArcade() {
  const course = deck(blank());
  course.rules = { kind: 'arena', rounds: ROUNDS };
  course.acts = [{ at: 0, title: 'Arcade', sub: 'The Yard', warmth: 0, works: 0.5, sky: 0 }];
  return course;
}

export function buildPractice(foe = 'bonk') {
  const course = deck(blank());
  course.rules = { kind: 'spar', foe, at: { x: 0, y: 0, z: -4 } };
  course.acts = [{ at: 0, title: 'Practice', sub: '', warmth: 0, works: 0, sky: 0 }];
  return course;
}
