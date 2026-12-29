// Set dressing by part. One file each, one owner each. `hall` is the great room around everything.
import p1 from '../parts/p1/decor.js';
import p2 from '../parts/p2/decor.js';
import p3 from '../parts/p3/decor.js';
import p4 from '../parts/p4/decor.js';
import p5 from '../parts/p5/decor.js';
import p6 from '../parts/p6/decor.js';
import slide from '../parts/home/decor.js';
import drain from '../parts/drain/decor.js';
import pump from '../parts/pump/decor.js';
import hall from '../parts/hall/hall.js';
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
