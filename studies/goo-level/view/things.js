// Who draws what: { [view name of a thing]: (ctx, thing) => ({ tick?(dt, t) }) }. Every part brings its own things; `skins` in a module draws solids.
import * as p1 from '../parts/p1/things.js';
import * as p2 from '../parts/p2/things.js';
import * as p3 from '../parts/p3/machines.js';
import * as lift from '../parts/p4/lift.js';
import * as thrower from '../parts/p4/thrower.js';
import * as lungs from '../parts/p5/lungs.js';
import * as tower from '../parts/p5/tower.js';
import * as tank from '../parts/p6/tank.js';
import * as climb from '../parts/p6/climb.js';
import * as exam from '../parts/p6/exam.js';
import * as goal from '../parts/home/goal.js';
import * as bubble from '../parts/home/bubble.js';
import * as drain from '../parts/drain/things.js';
import * as door from '../parts/pump/door.js';
import * as press from '../parts/pump/press.js';
import * as ropes from '../parts/shared/ropes.js';
import * as knob from '../parts/shared/knob.js';
import * as tap from '../parts/shared/tap.js';
import * as jar from '../parts/shared/jar.js';
import * as lids from './shapes/lids.js';

const MODULES = [
  tap,
  p1,
  p2,
  p3,
  lift,
  thrower,
  lungs,
  tower,
  tank,
  climb,
  exam,
  goal,
  bubble,
  drain,
  door,
  press,
  ropes,
  knob,
  jar,
  lids,
];

export const MAKERS = Object.assign({}, ...MODULES),
  MORE_SKINS = Object.assign({}, ...MODULES.map((f) => f.skins));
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
