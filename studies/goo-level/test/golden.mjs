// node play/golden.mjs [--write]   Fingerprints of whole runs: every step of the hero, every event, every bully. For changes that must not change the game.
// It compares with play/golden.json; --write takes the present state as the right one (only after a change that was meant).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const FILE = new URL('./golden.json', import.meta.url);
const RUNS = [
  { name: 'way at 60 Hz', hz: 60 },
  { name: 'way at 144 Hz', hz: 144 },
  { name: 'clumsy way', hz: 60, clumsy: 0.4, seed: 7 },
];

// The clumsy player throws dice; here always the same ones.
const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const plain = (e) =>
  JSON.stringify(e, (key, v) =>
    v && typeof v === 'object' && key && !Array.isArray(v) ? (v.id ?? '·') : typeof v === 'number' ? +v.toFixed(6) : v,
  );

async function run({ hz, clumsy = 0, seed = 1 }) {
  Math.random = dice(seed); // before the modules are read: some keep `random` for themselves
  const { default: course } = await import('../parts/index.js');
  const { makeLevel } = await import('../sim/world.js');
  const { makeBot } = await import('./bot.js');
  const hash = createHash('sha256');
  const L = makeLevel(course);
  const bot = makeBot(L, { clumsy, log() {} });
  const emit = L.emit;
  let events = 0;
  L.emit = (name, e) => {
    events++;
    hash.update(name + plain(e ?? null));
    return emit(name, e);
  };
  let steps = 0;
  while (!bot.done && !bot.failed && bot.time < 900) {
    L.tick(1 / hz, bot.tick(1 / hz));
    const h = L.s.hero;
    hash.update([h.x, h.y, h.z, h.yaw, L.camera.x, L.camera.y, L.camera.z].map((v) => v.toFixed(9)).join());
    if (++steps % 30 === 0)
      hash.update(
        L.foes.map((f) => [f.x, f.y, f.z, f.phase, f.hp].join()).join('|') +
          L.solids.map((q) => [q.x, q.y, q.z, q.on].join()).join('|'),
      );
  }
  return {
    arrived: !!L.won,
    seconds: +bot.time.toFixed(3),
    falls: L.falls,
    hits: L.hits,
    beads: L.beads,
    steps,
    events,
    print: hash.digest('hex').slice(0, 24),
  };
}

// Each run in a thread of its own.
async function main() {
  const inThread = (r) =>
    new Promise((resolve, reject) => {
      new Worker(new URL(import.meta.url), { workerData: r }).on('message', resolve).on('error', reject);
    });
  const results = await Promise.all(RUNS.map(inThread));
  const now = Object.fromEntries(RUNS.map((r, i) => [r.name, results[i]]));
  const before = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
  let changed = 0;
  for (const [name, r] of Object.entries(now)) {
    const same = before[name]?.print === r.print;
    if (!same) changed++;
    console.log(same ? 'same   ' : 'CHANGED', name, JSON.stringify(r));
  }
  if (process.argv.includes('--write')) writeFileSync(FILE, JSON.stringify(now, null, 2) + '\n');
  else process.exitCode = changed ? 1 : 0;
}

if (isMainThread) await main();
else parentPort.postMessage(await run(workerData));
