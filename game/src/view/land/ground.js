// The ground: all the land that stays where it is in one draw, all its
// trimmings in another.
import { batch, show, within } from './batch.js';
import { cutChunk, cutPlank } from './chunk.js';
import { Sheet } from './shape.js';

const { hypot } = Math;
// Farther off than this a scallop is a few pixels wide.
const COUNTABLE = 100;
// And from here on the rings of round land run into one colour.
const RINGS = 90;

export const OURS = new Set(['lawn', 'stone', 'clay', 'plank']);

export function layGround(solids, lie, paper) {
  const bodies = [];
  const laces = [];
  const round = [];
  for (const s of solids) {
    const body = new Sheet();
    bodies.push(body);
    if (s.skin === 'plank') {
      cutPlank(body, s);
      continue;
    }
    // Somebody lives under this one. Its walls and roof hang on nothing.
    const slab = s.role === 'roof' || (s.role === 'cave' && s.skin === 'stone');
    const how = { slab, foot: s.held === 'root' && !slab ? lie(s.x, s.z) - 1 : null };
    const lace = new Sheet();
    laces.push(lace);
    cutChunk({ body, lace }, s, how);
    if (!s.round) continue;
    round.push({ x: s.x, y: s.top, z: s.z, fine: bodies.length - 1, plain: bodies.length });
    const plain = new Sheet();
    bodies.push(plain);
    cutChunk({ body: plain, lace: new Sheet() }, s, { ...how, plain: true });
  }
  const land = batch(bodies, paper, 'ground');
  const trims = laces.length ? [batch(laces, paper, 'lace')] : [];
  for (const { plain } of round) show(land, plain, false);
  return {
    bodies: [land],
    laces: trims,
    look(eye) {
      for (const { x, y, z, fine, plain } of round) {
        const near = hypot(x - eye.x, y - eye.y, z - eye.z) < RINGS;
        show(land, fine, near);
        show(land, plain, !near);
      }
      for (const m of trims) within(m, eye, COUNTABLE);
    },
  };
}
