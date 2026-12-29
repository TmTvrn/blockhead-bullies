// node studies/crew/tools/noise.mjs [names...]       does every bully make the right noise at the right moment? All his clips, under node, without a loudspeaker: what noise/ear.js would play.
//   For every blow of crew.json (time and kind of effect) there must be a noise within 90 ms; every clip needs noises; no gap longer than 1.6 s inside an attack; no more than 14 starts in any second, without ticks and beds (20 when he falls apart).
//   --list     prints the noises of each clip with their times          --cost     time of the ear per frame, eight bullies in their attacks together
// node studies/crew/tools/noise.mjs --board [out.jpg]   renders every noise through the real desk into an OfflineAudioContext (Chromium), measures it against what the real thing should have, and draws a picture of its spectrum;
//   then ten bullies in their attack and in a whole fight, and a line-up, as the page plays them: peak and loudness. The board -> reviews/noise.jpg, the numbers -> the console (--all: of every noise, --quick: only one bully)
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const CREW = fileURLToPath(new URL('..', import.meta.url)),
  game = join(CREW, '../../game'),
  args = process.argv.slice(2),
  { build } = createRequire(join(game, 'package.json'))('esbuild'),
  str = JSON.stringify,
  { max, min, abs, round } = Math;
const everybody = readdirSync(join(CREW, 'cast'))
    .filter((n) => !n.startsWith('_') && existsSync(join(CREW, 'cast', n, 'acting.js')))
    .sort(),
  named = args.filter((a) => !a.startsWith('--') && everybody.includes(a)),
  names = named.length ? named : everybody,
  DT = 1 / 60;

export async function load(list) {
  const tmp = mkdtempSync(join(tmpdir(), 'crew-noise-')),
    paint = new Proxy(function () {}, {
      get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : paint),
      apply: () => paint,
      set: () => true,
    }),
    node = () => ({
      style: {},
      width: 1,
      height: 1,
      getContext: () => paint,
      append() {},
      addEventListener() {},
      setAttribute() {},
    });
  globalThis.location ??= { search: '' };
  globalThis.matchMedia ??= () => ({ matches: false });
  globalThis.devicePixelRatio ??= 1;
  globalThis.document ??= { createElement: node, createElementNS: node, body: node(), addEventListener() {} };
  const files = {
    name: 'files',
    setup(b) {
      b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
      b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
    },
  };
  const contents =
    `export * as T from 'three'; export { rough } from '../bullies-v2/rig.js'; export { REEL as REELS, player } from '../bullies-v2/reel.js'; export { makeNoise, MIX } from './noise/ear.js'; export * as V from './noise/voices.js'; export { makeBurst } from './kit/burst.js';` +
    list
      .map((n) => `export * as M_${n} from './cast/${n}/model.js'; export * as A_${n} from './cast/${n}/acting.js';`)
      .join('');
  try {
    const { outputFiles } = await build({
        stdin: { contents, resolveDir: CREW },
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'neutral',
        mainFields: ['module', 'main'],
        target: 'es2022',
        logLevel: 'silent',
        nodePaths: [join(game, 'node_modules')],
        plugins: [files],
      }),
      f = join(tmp, 'all.mjs');
    writeFileSync(f, outputFiles[0].text);
    return await import(pathToFileURL(f));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
const seeded = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export function raise(X, name, noise, fx) {
  const M = X[`M_${name}`],
    A = X[`A_${name}`],
    model = M.makeModel(),
    rig = X.rough(name, model.nodes, model.parts),
    me = Object.assign({}, model, rig);
  X.REELS[name] = A.REEL;
  me.live ??= {};
  me.fx = fx;
  new X.T.Scene().add(me.root);
  const state = {
      time: 0,
      phase: 'idle',
      p: 0,
      move: 0,
      flash: 0,
      mode: '',
      yaw: 0,
      enraged: false,
      locked: false,
      reduce: false,
      extra: { calm: true },
    },
    act = A.makeActing(me),
    b = { id: name, me, state, CARD: A.CARD ?? M.CARD, REEL: A.REEL, player: X.player(name, state), act };
  b.step = (dt, cam) => {
    state.time += dt;
    state.flash = max(0, state.flash - dt * 7);
    const said = b.player.tick(dt);
    act.pose(state);
    act.tick?.(dt, cam);
    me.root.updateMatrixWorld(true);
    return said;
  };
  act.pose(state);
  me.root.updateMatrixWorld(true);
  noise.watch(b);
  return b;
}
export const camera = (T) => {
  const c = new T.PerspectiveCamera(24, 1, 0.05, 100);
  c.position.set(3.4, 1.8, 6.1);
  c.lookAt(0, 1, 0);
  c.updateMatrixWorld();
  return c;
};

const BEDS = new Set(['hiss', 'rocket', 'sizzle', 'grind', 'whir', 'rush', 'rubble', 'marbles', 'slosh', 'unwind']);
async function ears() {
  const X = await load(names),
    facts = JSON.parse(readFileSync(join(CREW, 'crew.json'), 'utf8')).bullies,
    cam = camera(X.T);
  let wrong = 0,
    blows = 0,
    met = 0;
  const used = new Map(),
    rows = [];
  if (args.includes('--cost')) return cost(X, cam);
  for (const l of [X.V.COMMON, ...Object.values(X.V.LINES)])
    for (const [k, s] of Object.entries(l))
      if (typeof s === 'string')
        for (const w of s.split('|')) {
          const n = w
            .trim()
            .split(/\s+/)
            .find((x) => /^[a-z]/.test(x));
          if (n && !X.MIX[n]) {
            console.log(`voices.js: no noise called "${n}" (${k})`);
            wrong++;
          }
        }
  for (const id of Object.keys(X.V.LINES))
    if (!everybody.includes(id)) {
      console.log(`voices.js: nobody is called ${id}`);
      wrong++;
    }
  for (const name of names) {
    Math.random = seeded(5);
    const noise = X.makeNoise(),
      fx = { emit() {}, attach: () => ({ free() {}, turn: () => 0 }) };
    let t = 0,
      heard = [];
    noise.hear(fx);
    noise.log = (n, g, p, x, y, z, w) => {
      heard.push([t + (w || 0), n, g * X.MIX[n][0], p]);
      used.set(n, (used.get(n) ?? new Set()).add(name));
    };
    const b = raise(X, name, noise, fx),
      said = [],
      line = X.V.LINES[name] ?? {},
      first = Object.keys(b.REEL)[0];
    let total = 0;
    for (const [k, s] of Object.entries(line))
      if (
        /^(wind|strike|recover|notice|act:|gasp$)/.test(k) &&
        k !== 'gasp' &&
        !Object.values(b.REEL)
          .flat()
          .some(([ph, , o = {}]) =>
            [
              ph,
              ph + (o.mode ? '/' + o.mode : '') + (o.extra?.act ? ':' + o.extra.act : ''),
              'act:' + o.extra?.act,
            ].includes(k),
          )
      )
        said.push(`his line has "${k}", his clips have not`);
    for (const clip of Object.keys(b.REEL)) {
      b.player = X.player(name, b.state);
      b.state.time = 0;
      t = 0;
      for (let i = 0; i < 20; i++) {
        b.step(DT, cam);
        noise.tick(DT, cam);
      }
      heard = [];
      t = 0;
      b.player.play(clip);
      const long = b.REEL[clip].reduce((s, x) => s + x[1], 0);
      while (t < long + 0.05) {
        t += DT;
        const w = b.step(DT, cam);
        if (w === 'boom' || w === 'gone') fx.emit('blast', { x: 0, y: 1, z: 0, r: 2 });
        if (w) break;
        noise.tick(DT, cam);
      }
      heard.sort((a, c) => a[0] - c[0]);
      total += heard.length;
      if (args.includes('--list'))
        console.log(
          `${name} ${clip} (${long.toFixed(1)} s)\n   ${b.REEL[clip].map((s) => `${s[0]}${s[2]?.mode ? '/' + s[2].mode : ''}${s[2]?.extra?.act ? ':' + s[2].extra.act : ''} ${s[1]}`).join(', ')}\n   ${heard.map(([u, n, g]) => `${u.toFixed(2)} ${n}${g < 0.2 ? '-' : g > 0.8 ? '!' : ''}`).join('  ')}`,
        );
      const loud = heard.filter((h) => h[2] > 0.12),
        a = facts[name]?.attacks.find((x) => x.name === clip);
      if (a)
        for (const h of a.hits) {
          blows++;
          if (loud.some((x) => abs(x[0] - h.t) < 0.09 && x[2] > 0.2)) met++;
          else said.push(`${clip}: silent blow at ${h.t} (${h.by})`);
        }
      if (clip === first) {
        let was = 0,
          gap = 0,
          where = 0;
        for (const h of [...loud.map((x) => x[0]), min(long, a?.strike[1] ?? long)]) {
          if (h - was > gap) {
            gap = h - was;
            where = was;
          }
          was = max(was, h);
        }
        if (gap > 1.6) said.push(`${clip}: nothing for ${gap.toFixed(1)} s from ${where.toFixed(1)}`);
      }
      if (!/fidget/i.test(clip) && loud.length === 0) said.push(`${clip}: no noise at all`);
      const own = loud.filter((h) => h[2] > 0.2 && !BEDS.has(h[1]) && !/^(tick|tock)$/.test(h[1]));
      for (let i = 0; i < own.length; i++)
        if (own.filter((h) => h[0] >= own[i][0] && h[0] < own[i][0] + 1).length > (/knocked/i.test(clip) ? 20 : 14)) {
          said.push(`${clip}: more than 14 in the second after ${own[i][0].toFixed(1)}`);
          break;
        }
    }
    rows.push([name, total, said]);
    wrong += said.length;
    console.log(`${name.padEnd(12)} ${String(total).padStart(4)} noises  ${said.length ? said.join('; ') : 'good'}`);
  }
  console.log(
    `\nblows with their noise: ${met} of ${blows}. Points: ${wrong}. Used by how many: ${[...used]
      .sort((a, b) => b[1].size - a[1].size)
      .map(([n, s]) => `${n} ${s.size}`)
      .join('  ')}`,
  );
  const never = Object.keys(X.MIX).filter((n) => !used.has(n));
  if (names === everybody) console.log('not in any clip: ' + never.join(' '));
  process.exit(+!!wrong);
}

async function cost(X, cam) {
  const fx = { emit() {}, attach: () => ({ free() {}, turn: () => 0 }) },
    noise = X.makeNoise();
  let n = 0;
  noise.hear(fx);
  noise.log = () => {
    n++;
  };
  const all = names.slice(0, 8).map((k) => raise(X, k, noise, fx));
  for (const b of all) b.player.play(Object.keys(b.REEL)[0]);
  const F = 720,
    best = new Float64Array(F).fill(1e9);
  // The same frame counts with its quickest pass: another program on this machine does not count.
  for (let pass = 0; pass < 9; pass++) {
    for (const b of all) {
      b.player.stop();
      b.state.time = 0;
      b.player.play(Object.keys(b.REEL)[0]);
    }
    for (let i = 0; i < F; i++) {
      for (const b of all) {
        b.step(DT, cam);
        if (!b.player.name) b.player.play(Object.keys(b.REEL)[0]);
      }
      const t = performance.now();
      noise.tick(DT, cam);
      const d = performance.now() - t;
      if (d < best[i]) best[i] = d;
    }
  }
  best.sort();
  console.log(
    `the ear for ${all.length} bullies in their attacks: ${best[F >> 1].toFixed(4)} ms in the middle, ${best[F - 1].toFixed(4)} ms in the worst frame`,
  );
}
if (args.includes('--board')) await (await import('../noise/board.mjs')).board(CREW, args);
else await ears();
