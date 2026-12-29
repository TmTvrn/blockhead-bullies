// The things one finds: beads, the little sponge fellows, and the checkpoints. Everything is instanced.
import { makeChecks } from '../../parts/shared/checks.js';
import { makeBeads } from './beads.js';
import { makeFellows } from './fellows.js';

export default function (ctx) {
  const beads = makeBeads(ctx),
    folk = makeFellows(ctx),
    checks = makeChecks(ctx);
  return {
    folk,
    get gold() {
      return folk.gold;
    },
    tick(dt, t) {
      beads.tick(dt, t);
      folk.tick(dt, t);
      checks.tick(dt, t);
    },
  };
}
