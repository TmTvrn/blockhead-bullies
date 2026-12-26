// Who draws what: { [view name of a thing]: (ctx, thing) => ({ tick?(dt, t) }) }. Every owner has a file; a finished one beats the gray one.
import * as gray from './gray.js';
import * as goo from './goo.js';
import * as p12 from './p12.js';
import * as p34 from './p34.js';
import * as p56 from './p56.js';
import * as deep from './deep.js';
import * as little from './little.js';
const FILES = [goo, p12, p34, p56, deep, little];
export const MAKERS = Object.assign({}, gray, ...FILES),
  MORE_SKINS = Object.assign({}, ...FILES.map((f) => f.skins));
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
