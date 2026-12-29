// node test/save.mjs     Keeps and loads the game at every checkpoint of a whole run; from the last few the player must still reach the goal.
// Then both bosses, beaten and spared, kept at once and after 15 s: they and their rooms stay done, and nothing is paid twice.
import course from '../parts/index.js';
import { makeLevel } from '../sim/world.js';
import { PIT } from '../parts/drain/places.js';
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
  const same =
    ok &&
    n.beads === o.beads &&
    `${n.foes}` === `${o.foes}` &&
    n.gems.length === o.gems.length &&
    n.friends.length === o.friends.length;
  if (i && !same) bad++;
  console.log(ok ? (same ? 'ok   ' : 'WRONG') : 'start', c.name, end);
});

// The end of a boss without the fight. => what was kept after so many seconds, and what he had in the end.
function finish(id, how, seconds) {
  const A = makeLevel(course),
    boss = A.foes.find((f) => f.id === id),
    wait = (s) => {
      for (let t = 0; t < s; t += D) A.tick(D, { x: 0, z: 0 });
    };
  A.restart(3);
  wait(0.1);
  if (how === 'friend') boss.disarm(A.s);
  else {
    boss.beaten = true;
    if (id === 'guzzler') A.flags.guzzler = 'burst';
    boss.die(A.s, { yaw: 0, dmg: 9, fell: true });
  }
  wait(seconds);
  const text = JSON.stringify(A.save());
  wait(3);
  return { text, beads: A.beads };
}
for (const id of ['guzzler', 'squeezer'])
  for (const how of ['burst', 'friend'])
    for (const seconds of [0.05, 15]) {
      const { text, beads } = finish(id, how, seconds),
        M = makeLevel(course);
      M.load(JSON.parse(text));
      for (let t = 0; t < 3; t += D) M.tick(D, { x: 0, z: 0 });
      const boss = M.foes.find((f) => f.id === id),
        pool = M.pools.find((p) => p.partId === (id === 'guzzler' ? 'pit' : 'pump')),
        inside = id === 'guzzler' ? ['nap'] : ['worker1', 'worker2', 'worker3'],
        wrong = Object.entries({
          'he is back': !boss.dead || !boss.beaten,
          'flag lost': M.flags[id] !== how,
          'beads differ': M.beads !== beads,
          'slime is back': pool.y !== (id === 'guzzler' ? PIT.y - 3.4 : 47.2),
          'still locked in': M.friends.some((f) => inside.includes(f.id) && f.jar),
          'no helper': id === 'guzzler' && how === 'friend' && !M.foes.some((f) => f.id === 'helper-guzzler' && f.here),
          'not kept again': M.save().foes.length !== 1,
        }).flatMap(([what, is]) => (is ? [what] : []));
      if (wrong.length) bad++;
      console.log(wrong.length ? 'WRONG' : 'ok   ', id, how, `kept after ${seconds} s`, wrong.join(', '));
    }
console.log(bad ? `${bad} wrong` : 'all kept');
process.exit(bad ? 1 : 0);
