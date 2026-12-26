// node play/save.mjs     Keeps and loads the game at every checkpoint of a whole run; from the last few the player must still reach the goal.
import course from '../parts/index.js';
import { makeLevel } from '../sim/world.js';
import { makeBot } from './bot.js';
const D = 1 / 60,
  L = makeLevel(course),
  bot = makeBot(L),
  kept = [];
L.on('check', () => kept.push(JSON.stringify(L.save())));
while (!bot.done && !bot.failed && bot.time < 900) L.tick(D, bot.tick(D));
let bad = 0;
kept.forEach((k, i) => {
  const o = JSON.parse(k),
    M = makeLevel(course),
    ok = M.load(o),
    c = M.checks[M.check];
  const n = M.save();
  let end = '';
  if (ok && M.checks.findIndex((q) => q.part === c.part) === M.check) {
    const b = makeBot(M, { from: c.part });
    while (!b.done && !b.failed && b.time < 600) M.tick(D, b.tick(D));
    end = M.won ? 'then the goal' : 'NOT the goal: ' + (b.failed ?? 'time') + ' ' + b.where();
    if (!M.won) bad++;
  }
  const same = ok && n.beads === o.beads && n.gems.length === o.gems.length && n.friends.length === o.friends.length;
  if (i && !same) bad++;
  console.log(ok ? (same ? 'ok   ' : 'WRONG') : 'start', c.name, end);
});
console.log(bad ? `${bad} wrong` : 'all kept');
process.exit(bad ? 1 : 0);
