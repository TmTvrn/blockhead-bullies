// node play/monkey.mjs [part] [runs] [seconds]     Nobody may get stuck. For every checkpoint: a monkey presses anything for a while (stick held some seconds, jumps, punches, claps),
// then (1) he must not be wedged anywhere: eight directions with jumps have to move him or let him fall, (2) from the checkpoint the automatic player still gets through the
// part, in whatever state the monkey left the set pieces, (3) L.reset() gives the same level again. SEED=n for other luck.
import course from '../parts/index.js';
import { makeLevel } from '../sim/world.js';
import { makeBot } from './bot.js';
const [only, runs = 3, secs = 45] = process.argv.slice(2);
let seed = +(process.env.SEED ?? 1),
  bad = 0;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
Math.random = rnd;
const { hypot, sin, cos, PI } = Math,
  D = 1 / 60,
  list = makeLevel(course)
    .checks.map((c, i) => ({ part: c.part, name: c.name, i }))
    .filter((c) => !only || c.part === only);
const count = (L) =>
  [
    L.solids.length,
    L.things.length,
    L.sponges.length,
    L.pools.length,
    L.gems.length,
    L.foes.length,
    L.zones.length,
    L.checks.length,
    L.s.grips.length,
    L.s.gates.length,
  ].join();
for (const c of list)
  for (let r = 0; r < runs; r++) {
    const L = makeLevel(course),
      say = (t) => {
        bad++;
        const h = L.s.hero;
        console.log(
          `BAD ${c.part} "${c.name}" run ${r}: ${t} at ${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)} ${h.state}`,
        );
      },
      was = count(L);
    L.restart(c.i);
    let air = 0,
      back = 9,
      idle = true;
    L.on('restart', () => {
      back = 0;
      idle &&= true;
    });
    L.on('respawn', () => {
      back = 0;
      idle &&= true;
    });
    L.on('hurt', () => {
      if (back < 2.5 && idle && !L.won) say(`hurt ${back.toFixed(1)} s after coming back, nothing pressed`);
    });
    let a = 0,
      m = 1,
      left = 0,
      held = {};
    const want = { x: 0, z: 0 },
      h = () => L.s.hero;
    try {
      for (let t = 0; t < secs; t += D) {
        if ((left -= D) < 0) {
          left = 0.3 + rnd() * 2.2;
          a = rnd() * 2 * PI;
          m = rnd() < 0.15 ? 0 : 1;
        }
        want.x = sin(a) * m;
        want.z = cos(a) * m;
        for (const [n, p] of [
          ['jump', 1.6],
          ['hands', 1.2],
          ['clap', 0.3],
        ]) {
          if (held[n] > 0) {
            if ((held[n] -= D) <= 0) L.release[n]?.();
          } else if (back > 2.5 && rnd() < p * D) {
            L.press[n]();
            held[n] = 0.05 + rnd() * 0.6;
          }
        }
        if (back < 2.5) {
          want.x = want.z = 0;
          L.release.all();
          for (const n in held) held[n] = 0;
        } // stand still for a moment after coming back: nobody may hit him there
        L.tick(D, want);
        back += D;
        if (h().state === 'air' && !h().below && h().vy < 0) {
          if ((air += D) > 1.7) {
            say(`falls for ${air.toFixed(1)} s through nothing`);
            air = -9;
          }
        } else air = 0;
        if (![h().x, h().y, h().z].every(Number.isFinite)) {
          say('not a number');
          break;
        }
      }
      L.release.all();
      idle = null;
      // wedged?
      const x0 = h().x,
        y0 = h().y,
        z0 = h().z;
      let far = 0;
      for (let k = 0; k < 8 && far < 1.5; k++)
        for (let t = 0; t < 1.2; t += D) {
          if (t < D || Math.abs(t - 0.5) < D / 2) L.press.jump();
          if (Math.abs(t - 0.3) < D / 2) L.release.jump();
          L.tick(D, { x: sin(k * 2.36), z: cos(k * 2.36) });
          far = Math.max(far, hypot(h().x - x0, h().z - z0), Math.abs(h().y - y0) - 2.5);
        }
      if (far < 1.5) say('wedged');
      L.release.all();
      // the part still works?
      if (!L.won) {
        const k = L.checks[c.i];
        Object.assign(h(), { x: k.x, y: k.y, z: k.z, state: 'ground', vx: 0, vy: 0, vz: 0, inv: 9 });
        L.tick(D, { x: 0, z: 0 });
        L.restart(c.i);
        const next = list.find((o) => o.i === c.i + 1),
          same = L.checks.filter((k) => k.part === c.part)[0].name === c.name;
        if (same) {
          const bot = makeBot(L, { from: c.part, only: c.part });
          while (!bot.done && !bot.failed && bot.time < 400) L.tick(D, bot.tick(D));
          if (!bot.done) say(`the bot cannot finish: ${bot.failed} | ${bot.where()}`);
        }
        void next;
      }
      L.reset();
      if (count(L) !== was) say(`reset gives ${count(L)} instead of ${was}`);
    } catch (e) {
      say(e.stack.split('\n').slice(0, 3).join(' '));
    }
  }
console.log(bad ? `${bad} problems` : 'nobody got stuck', `(${list.length} places, ${runs} runs each)`);
process.exit(bad ? 1 : 0);
