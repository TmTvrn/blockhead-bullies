// node play/skips.mjs [seconds of thinking per pair = 6]     Can one walk PAST the level? From every checkpoint a crowd of simulated players tries to get to a later one
// in ways nobody planned: a search over real physics. State = where he stands; moves = jump, hand-up, in 16 directions with four lengths, over everything solid as it is then.
// Reports how fast each checkpoint and each later one can be reached beside the time the automatic player needs. Much faster, or past one in between = a shortcut.
import course from '../parts/index.js';
import { makeLevel } from '../sim/world.js';
import { makeBot } from './bot.js';
const D = 1 / 60,
  { sin, cos, PI, hypot, round, abs } = Math,
  budget = +(process.argv[2] ?? 6) * 1000,
  only = process.argv[3];
// How long the planned way takes.
const plan = {};
{
  const L = makeLevel(course),
    bot = makeBot(L, {});
  L.on('check', (e) => (plan[e.i] ??= bot.time));
  while (!bot.done && !bot.failed && bot.time < 900) L.tick(D, bot.tick(D));
}
const checks = makeLevel(course).checks.map((c, i) => ({ ...c, i })),
  end = checks.length;
// Replays a list of moves from checkpoint `from`. A move: [direction 0..15, kind]. kinds: 0 run .35 s, 1 jump, 2 jump + hand-up late, 3 jump + hand-up early
function play(from, moves) {
  const L = makeLevel(course),
    hit = [],
    path = [];
  L.restart(from);
  L.on('check', (e) => e.i > from && hit.push([e.i, L.time - t0]));
  for (let t = 0; t < 0.4; t += D) L.tick(D, { x: 0, z: 0 });
  const t0 = L.time;
  const h = () => L.s.hero;
  let fell = 0;
  L.on('fall', () => fell++);
  for (const [a, kind] of moves) {
    const w = { x: sin((a * PI) / 8), z: cos((a * PI) / 8) };
    if (kind === 0) {
      for (let t = 0; t < 0.35; t += D) L.tick(D, w);
      if (fell) break;
      continue;
    }
    L.press.jump();
    let up = 0,
      t = 0;
    for (; t < 2.6; t += D) {
      if (kind > 1 && !up && t > 0.12 && (kind === 3 || h().vy < 0.5)) {
        L.release.jump();
        L.press.jump();
        up = 1;
      }
      if (kind === 1 && t > 0.4) L.release.jump();
      L.tick(D, w);
      if (fell || (t > 0.15 && h().state === 'ground')) break;
    }
    L.release.jump();
    if (fell) break;
    path.push(`${h().x.toFixed(1)},${h().y.toFixed(1)},${h().z.toFixed(1)}`);
  }
  return {
    path,
    x: h().x,
    y: h().y,
    z: h().z,
    hit,
    time: L.time - t0,
    fell,
    ok: !fell && (h().state === 'ground' || h().state === 'press'),
  };
}
let found = 0;
for (const c of checks) {
  if (only && c.part !== only) continue;
  const t0 = performance.now(),
    seen = new Map(),
    open = [{ moves: [], x: c.x, y: c.y, z: c.z, time: 0 }],
    best = {},
    how = {};
  let tries = 0;
  const goal = checks[Math.min(end - 1, c.i + 1)];
  while (open.length && performance.now() - t0 < budget) {
    // the one that is nearest to the next checkpoint for the time it took, with some luck
    let k = 0,
      v = Infinity;
    const n = Math.min(open.length, 24);
    for (let i = 0; i < n; i++) {
      const j = i < 12 ? open.length - 1 - i : (Math.random() * open.length) | 0,
        o = open[j];
      if (!o) continue;
      const s = hypot(o.x - goal.x, (o.y - goal.y) * 1.5, o.z - goal.z) + o.time * 1.2 + Math.random() * 6;
      if (s < v) {
        v = s;
        k = j;
      }
    }
    const o = open.splice(k, 1)[0],
      way = Math.atan2(goal.x - o.x, goal.z - o.z) / (PI / 8);
    for (const kind of [2, 1, 0])
      for (const d of [0, 1, -1, 3, -3]) {
        const moves = [...o.moves, [round(way) + d, kind]];
        if (moves.length > 14) continue;
        const r = play(c.i, moves);
        tries++;
        for (const [i, t] of r.hit)
          if (!best[i] || t < best[i]) {
            best[i] = t;
            how[i] = r.path;
          }
        if (!r.ok) continue;
        const key = [r.x / 2, r.y / 2, r.z / 2].map(round).join();
        if ((seen.get(key) ?? Infinity) <= r.time) continue;
        seen.set(key, r.time);
        open.push({ moves, ...r });
        if (performance.now() - t0 > budget) break;
      }
  }
  for (const [i, t] of Object.entries(best)) {
    const need = plan[i] - (plan[c.i] ?? 0),
      past = i - c.i > 1 && best[c.i + 1] === undefined;
    if (t < need * 0.6 || past) {
      found++;
      console.log(`   over ${how[i].join(' > ')}`);
      console.log(
        `SHORT ${c.part} "${c.name}" -> "${checks[i].name}" in ${t.toFixed(1)} s, planned ${need.toFixed(1)}${past ? ', without the one between' : ''}`,
      );
    }
  }
  console.log(
    `${c.part} "${c.name}": ${tries} tries, ${seen.size} places, reached ${
      Object.keys(best)
        .map((i) => checks[i].name)
        .join(', ') || 'no other checkpoint'
    }`,
  );
  void abs;
}
console.log(found ? `${found} shortcuts` : 'no shortcut found');
