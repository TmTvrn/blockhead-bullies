// node play/run.mjs [from part] [only]    the automatic player walks the way in node, a hundred times faster than life. CLUMSY=.5 RUNS=5 SHOW=1 HZ=144 (any screen)
import course from '../parts/index.js';
import { makeLevel } from '../sim/world.js';
import { makeBot } from './bot.js';
const [from = null, only] = process.argv.slice(2),
  clumsy = +(process.env.CLUMSY ?? 0),
  runs = +(process.env.RUNS ?? 1);
let bad = 0;
const D = 1 / +(process.env.HZ ?? 60);
for (let r = 0; r < runs; r++) {
  const L = makeLevel(course),
    log = (...a) => process.env.SHOW && console.log(...a);
  if (from)
    L.restart(
      Math.max(
        0,
        L.checks.findIndex((c) => c.part === from),
      ),
    );
  const bot = makeBot(L, { from, only: only ? from : null, clumsy, log }),
    marks = [];
  L.on('check', (e) => marks.push(`${e.name} ${bot.time.toFixed(0)}s`));
  let last = -1;
  while (!bot.done && !bot.failed && bot.time < 1200) {
    L.tick(D, bot.tick(D));
    const h = L.s.hero;
    if (![h.x, h.y, h.z].every(Number.isFinite)) {
      bot.failed = 'not a number';
      break;
    }
    if (process.env.SHOW && bot.i !== last) {
      console.log(bot.where());
      last = bot.i;
    }
    if (process.env.SHOW > 1 && Math.floor(bot.time * 5) !== Math.floor((bot.time - D) * 5))
      console.log('   ', h.x.toFixed(2), h.y.toFixed(2), h.z.toFixed(2), h.state, h.vy.toFixed(1));
  }
  if (!bot.done) bot.failed ||= 'time is up';
  if (bot.failed) bad++;
  console.log(
    bot.failed ? `STOPPED: ${bot.failed} | ${bot.where()}` : `ARRIVED${L.won ? ' at the goal' : ''}`,
    `${bot.time.toFixed(0)} s, falls ${L.falls}, hits ${L.hits}, beads ${L.beads}/${L.gems.length} | ${marks.join(' · ')}`,
  );
}
process.exit(bad ? 1 : 0);
