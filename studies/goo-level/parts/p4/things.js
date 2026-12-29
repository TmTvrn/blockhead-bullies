// Pictures of what moves in part 4, by view name: (ctx, thing) => ({ tick?(dt, time) }), and what its solids look like, by skin: (shape, solid, ctx) => parts.
import { liftFloor } from './liftfloor.js';

export { edgeroll } from './edgeroll.js';
export { liftdoor } from './liftdoor.js';
export { liftgrate } from './liftgrate.js';
export { pulley } from './pulley.js';
export { spare } from './spare.js';
export { spoon } from './spoon.js';
export { slinger } from './thrower.js';
export { valve } from './valve.js';

export const skins = { lift: liftFloor };
