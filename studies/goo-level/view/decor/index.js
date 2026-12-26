// Set dressing by part. One file each, one owner each. `hall` is the great room around everything.
import p1 from './p1.js';
import p2 from './p2.js';
import p3 from './p3.js';
import p4 from './p4.js';
import p5 from './p5.js';
import p6 from './p6.js';
import slide from './slide.js';
import drain from './drain.js';
import pump from './pump.js';
import hall from './hall.js';
export default function (ctx) {
  const all = Object.entries({ hall, p1, p2, p3, p4, p5, p6, slide, drain, pump })
    .map(([id, f]) => [id, f(ctx)])
    .filter(([, d]) => d?.tick);
  return {
    tick(dt, t) {
      for (const [id, d] of all) if (!ctx.groups[id] || ctx.groups[id].visible) d.tick(dt, t);
    },
  };
}
