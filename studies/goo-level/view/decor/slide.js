// Set dressing of slide. (ctx) => ({ tick?(dt, t) }). ctx: see view/kit.js. L.decor.filter((d) => d.partId === 'slide') if the part asked for something by name.
import { spray } from '../things/p56-kit.js';
export default function (ctx) { const S = spray(ctx); return { tick(dt) { S.tick(dt); } }; }
