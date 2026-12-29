// Pictures of what moves in part 3, by view name: (ctx, thing) => ({ tick?(dt, time) }), and what its solids look like, by skin: (shape, solid, ctx) => parts.
import { pan } from './pan.js';

export { belt } from './belt.js';
export { dial } from './dial.js';
export { flatpress } from './flatpress.js';
export { gatewringer } from './gatewringer.js';
export { log } from './log.js';
export { tunnel } from './tunnel.js';
export { wringer } from './wringer.js';

export const skins = { pan };
