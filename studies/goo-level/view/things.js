// Who draws what: { [view name of a thing]: (ctx, thing) => ({ tick?(dt, t) }) }. Every part brings its own things; `skins` in a module draws solids.
import * as p1 from '../parts/p1/things.js';
import * as p2 from '../parts/p2/things.js';
import * as p3 from '../parts/p3/things.js';
import * as p4 from '../parts/p4/things.js';
import * as p5 from '../parts/p5/things.js';
import * as p6 from '../parts/p6/things.js';
import * as home from '../parts/home/things.js';
import * as drain from '../parts/drain/things.js';
import * as pump from '../parts/pump/things.js';
import * as cable from '../parts/shared/cable.js';
import * as jar from '../parts/shared/jar.js';
import * as knob from '../parts/shared/knob.js';
import * as tap from '../parts/shared/tap.js';
import * as lids from './shapes/lids.js';

const MODULES = [p1, p2, p3, p4, p5, p6, home, drain, pump, cable, jar, knob, tap, lids];
const MAKERS = Object.assign({}, ...MODULES);
export const MORE_SKINS = Object.assign({}, ...MODULES.map((f) => f.skins));
export default function (ctx) {
  const all = [];
  for (const t of ctx.L.things)
    if (t.view) {
      const make = MAKERS[t.view];
      const v = make ? make(ctx, t) : null;
      if (v?.tick) all.push([t, v]);
    }
  return {
    tick(dt, time) {
      for (const [t, v] of all) {
        const g = ctx.groups[t.partId];
        if (!g || g.visible || t.always) v.tick(dt, time);
      }
    },
  };
}
