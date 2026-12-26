// node studies/crew/arena/play.mjs [names] [--two] [--still] [--reach] [--runs=3] [--clumsy=.4] [--log]     fights them both ways without a picture and says how it went
//   Good: nobody stuck, no error, nobody leaves the floor, 8 to 40 s for each fight, 60 with two at once. Bodies are the undressed ones (rough), they move and are hit exactly alike.
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { factsOf } from './facts.mjs';
const here = fileURLToPath(new URL('.', import.meta.url)),
  crew = join(here, '..'),
  game = join(crew, '../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild');
const args = process.argv.slice(2),
  opt = (n, d) => +(args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d),
  log = args.includes('--log'),
  two = args.includes('--two'),
  runs = opt('runs', 1),
  clumsy = opt('clumsy', 0.3);
let names = args.filter((a) => !a.startsWith('--'));
if (!names.length) names = readdirSync(join(crew, 'cast')).filter((n) => !n.startsWith('_'));
const paint = new Proxy(function () {}, {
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
const none = {
    name: 'no-pictures',
    setup(b) {
      b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
      b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
    },
  },
  q = (...p) => JSON.stringify(join(crew, ...p));
const src = `export * as T from 'three'; export { rough } from ${q('../bullies-v2/rig.js')}; export { makeArena } from ${q('arena/sim.js')}; export { makeBody } from ${q('arena/body.js')}; export { makeBot } from ${q('arena/bot.js')}; export { makeView } from ${q('arena/camera.js')}; ${names.map((n, i) => `import * as M${i} from ${q('cast', n, 'model.js')}; import * as A${i} from ${q('cast', n, 'acting.js')};`).join('')} export const CAST = {${names.map((n, i) => `${JSON.stringify(n)}: { ...M${i}, ...A${i} }`).join(',')}};`;
const { outputFiles } = await build({
    stdin: { contents: src, resolveDir: crew },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'neutral',
    mainFields: ['module', 'main'],
    target: 'es2022',
    nodePaths: [join(game, 'node_modules')],
    plugins: [none],
    logLevel: 'error',
    sourcemap: 'inline',
  }),
  dir = mkdtempSync(join(tmpdir(), 'arena-'));
writeFileSync(join(dir, 'x.mjs'), outputFiles[0].text);
const X = await import(join(dir, 'x.mjs'));
rmSync(dir, { recursive: true });
let bad = 0;
const { hypot, abs } = Math,
  seeded = (a) => () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
const body = (n) => {
  const scene = new X.T.Group(),
    m = X.CAST[n].makeModel(),
    me = Object.assign({}, m, X.rough(n, m.nodes, m.parts));
  scene.add(me.root);
  return X.makeBody(n, X.CAST[n], me, factsOf(n), { into: scene });
};
// How the picture holds: is anything of him or the hero outside the inner 85 %? Once for a wide screen, once for a phone held upright.
const watch = (A) => {
  for (const v of A.views) {
    const y = v.yaw,
      e = { ...v.eye };
    v.tick(1 / 60, A);
    const o = v.outside(A) > 0.002,
      f = A.foes.some((x) => !x.dead && !x.ghost && (x.open || (x.attack && /wind|strike/.test(x.phase))));
    v.n++;
    if (o) {
      v.out++;
      v.run++;
      v.worst = Math.max(v.worst, v.run);
      if (f) v.bad++;
    } else v.run = 0;
    v.turned = Math.max(v.turned, abs(v.yaw - y) * 60);
    {
      const m = hypot(v.eye.x - e.x, v.eye.y - e.y, v.eye.z - e.z) * 60;
      v.moves.push(m);
      v.moved = Math.max(v.moved, m);
    }
    if (v.radius > 24) v.low = Math.min(v.low, v.eye.y);
    v.far = Math.max(v.far, v.radius);
    if (A.foes.some((x) => !x.dead)) v.shares.push(v.share(A));
  }
};
const seen = (v) => {
  v.shares.sort((a, b) => a - b);
  v.moves.sort((a, b) => a - b);
  return {
    fast: v.moves[Math.floor(v.moves.length * 0.98)] ?? 0,
    low: v.low,
    out: v.out / Math.max(1, v.n),
    worst: v.worst / 60,
    bad: v.bad / 60,
    share: v.shares[v.shares.length >> 1] ?? 0,
    turned: v.turned,
    moved: v.moved,
    far: v.far,
  };
};
// --reach: every attack against somebody who stands at all distances and leans. What gets him most surely goes into reach.json. Do it again when a bully's clips have changed.
if (args.includes('--reach')) {
  const file = join(here, 'reach.json'),
    table = JSON.parse(readFileSync(file, 'utf8')),
    bears = [0, 0.35, -0.35, 0.7, -0.7];
  for (const n of names) {
    const b = body(n),
      out = {},
      say = [];
    const A = X.makeArena({});
    for (const a of b.attacks) {
      if (a.rule.dash || a.rule.shots) continue;
      const stop = Math.max(a.strike[1], ...a.hits) + 0.1;
      const gets = (d, bear, spill = false) => {
        A.enter([b]);
        const f = A.foes[0],
          h = A.stage.hero,
          X0 = f.x,
          Z0 = f.z + d;
        f.yaw = -bear;
        const t = { ...a, bear, spill: spill || undefined, rule: a.rule };
        f.begin(t);
        while (f.attack === t && f.ct < stop) {
          h.hp = 9;
          h.x = X0;
          h.z = Z0;
          A.tick(1 / 60, { x: 0, z: 0 });
          if (h.state === 'hurt') return f.ct;
        }
        return 0;
      };
      let best = null;
      for (const bear of bears) {
        const hit = [];
        for (let d = 1; d <= Math.max(3, a.far + 1.2); d += 0.3) hit.push([d, gets(d, bear)]);
        let run = [];
        const runs = [run];
        for (const x of hit) {
          if (x[1]) run.push(x[0]);
          else if (run.length) {
            run = [];
            runs.push(run);
          }
        }
        const r = runs.sort((p, q) => q.length - p.length)[0];
        if (r.length && (!best || r.length > best.r.length + 1)) best = { bear, r };
        if (best && best.r.length >= 5) break;
      }
      if (best) {
        const lo = best.r[0],
          hi = best.r.at(-1);
        out[a.name] = {
          from: +Math.max(lo, hi - Math.max(0.3, (hi - lo) * 0.3)).toFixed(2),
          lo: +lo.toFixed(2),
          hi: +hi.toFixed(2),
          bear: best.bear,
        };
      } else {
        const f = factsOf(n).attacks.find((x) => x.name === a.name),
          t = (f.hits.find((h) => h.by.startsWith('reach')) ?? { at: f.full.at }).at,
          d = hypot(t[0], t[2]);
        if (d > 0.9)
          out[a.name] = {
            from: +d.toFixed(2),
            lo: +Math.max(1, d - 0.7).toFixed(2),
            hi: +(d + 0.7).toFixed(2),
            bear: +Math.max(-0.7, Math.min(0.7, Math.atan2(t[0], t[2]))).toFixed(2),
            spill: true,
          };
      }
      say.push(`${a.name} ${JSON.stringify(out[a.name] ?? 'NOTHING')}`);
    }
    table[n] = out;
    const now = JSON.parse(readFileSync(file, 'utf8'));
    now[n] = out;
    writeFileSync(
      file,
      `{\n${Object.keys(now)
        .sort()
        .map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(now[k])}`)
        .join(',\n')}\n}\n`,
    );
    console.log(n.padEnd(12), say.join(' · '));
  }
  process.exit(0);
}
// --still: somebody who just stands there. Every attack has to get him, or it is only a dance.
if (args.includes('--still')) {
  for (const n of names) {
    const A = X.makeArena({}),
      b = body(n),
      was = new Map(),
      l = b.attacks.length;
    A.enter([b]);
    const f = A.foes[0];
    let steps = 0;
    A.on('up', () => {});
    while (steps++ < 60 * 90 && f.turns < l) {
      const h = A.stage.hero,
        a = f.attack?.name;
      h.hp = Math.max(h.hp, 9);
      const hit = h.state === 'hurt';
      A.tick(1 / 60, { x: 0, z: 0 });
      if (a && h.state === 'hurt' && !hit) was.set(a, `${f.ct.toFixed(1)} s`);
    }
    const miss = b.attacks.filter((a) => !was.has(a.name));
    bad += +!!miss.length;
    console.log(
      n.padEnd(12),
      miss.length ? 'LOOK' : 'good',
      b.attacks.map((a) => `${a.name} ${was.get(a.name) ?? 'NEVER'}`).join(' · '),
    );
  }
  console.log(bad ? `${bad} to look at` : 'all good');
  process.exit(bad ? 1 : 0);
}
for (let i = 0; i < names.length; i++) {
  const list = two ? [names[i], names[(i + 1) % names.length]] : [names[i]];
  let bodies;
  try {
    bodies = list.map(body);
  } catch (e) {
    console.log(`${list}: BROKEN ${e.stack.split('\n').slice(0, 3).join(' ')}`);
    bad++;
    continue;
  }
  for (const way of ['friend', 'burst'])
    for (let run = 0; run < runs; run++) {
      const A = X.makeArena(),
        n = {},
        random = seeded(11 + run * 97),
        why = [];
      let out = 0,
        jump = 0,
        cost = 0,
        steps = 0;
      const T0 = performance.now();
      A.on('*', (e) => {
        n[e.type] = (n[e.type] ?? 0) + 1;
        if (log && !/step|mittBack|throwFist|skid|land/.test(e.type))
          console.log(
            A.time.toFixed(2).padStart(6),
            e.type,
            e.clip ?? e.part ?? e.kind ?? '',
            e.foe ? `${e.foe.doing} ${e.foe.phase}` : '',
          );
      });
      try {
        A.enter(bodies);
        const views = [1.6, 0.5].map((aspect) =>
          Object.assign(X.makeView(), {
            aspect,
            out: 0,
            run: 0,
            worst: 0,
            bad: 0,
            turned: 0,
            moved: 0,
            far: 0,
            shares: [],
            moves: [],
            low: 99,
            n: 0,
            was: null,
          }),
        );
        A.views = views;
        for (const v of views) v.tick(0, A);
        const bot = X.makeBot(A, { way, clumsy, random }),
          was = A.foes.map((f) => [f.x, f.z]);
        while (
          A.time < 90 &&
          !(A.over && (way === 'friend' || A.over.how === 'burst') && (cost += 1 / 60) > 3) &&
          steps < 9000
        ) {
          steps++;
          A.tick(1 / 60, bot.tick(1 / 60));
          watch(A);
          A.foes.forEach((f, k) => {
            if (f.dead) return;
            out = Math.max(out, hypot(f.x, f.z));
            const d = hypot(f.x - was[k][0], f.z - was[k][1]);
            if (d > jump && steps > 2 && !(f.phase === 'ouch' && d < 1.5)) {
              jump = d;
              f.jumpAt = `${f.clip} ${f.phase} ${A.time.toFixed(2)}`;
            }
            was[k] = [f.x, f.z];
            if (![f.x, f.z, f.rx, f.yaw].every(Number.isFinite)) throw new Error(`not a number in ${f.clip}`);
          });
          if (hypot(A.stage.hero.x, A.stage.hero.z) > A.ROOM + 0.1) why.push('hero left the floor');
          if (why.length) break;
        }
      } catch (e) {
        why.push(e.stack.split('\n').slice(0, 4).join(' '));
      }
      const ms = (performance.now() - T0) / Math.max(1, steps),
        t = A.over?.time;
      if (!A.over)
        why.push(
          `stuck: ${A.foes.map((f) => `${f.doing} ${f.clip} ${f.phase} mounts ${f.fight.record.mounts} core ${f.fight.record.core}`)}`,
        );
      else if (t < 8 || t > (two ? 60 : 40)) why.push('length');
      if (out > A.ROOM) why.push(`out at ${out.toFixed(1)} m`);
      if (jump > 1) why.push(`jumps ${jump.toFixed(1)} m (${A.foes.map((f) => f.jumpAt)})`);
      bad += +!!why.length;
      console.log(
        `${list.join('+').padEnd(12)} ${way.padEnd(6)} ${why.length ? 'LOOK' : 'good'} ${t?.toFixed(1).padStart(5) ?? '  -  '} s ${A.over?.how ?? ''} · attacks ${n.begin ?? 0}, hurt ${n.hurt ?? 0}, falls ${A.falls}, hits ${n.hit ?? 0}, rang ${n.clink ?? 0}, stuns ${n.stun ?? 0}, tools ${n.toolOff ?? 0} · ${ms.toFixed(2)} ms · ${A.views
          ?.map((v) => {
            const c = seen(v);
            return `out ${(c.out * 100).toFixed(1)} % (${c.worst.toFixed(2)} s, open ${c.bad.toFixed(2)}) tall ${(c.share * 100).toFixed(0)} % move ${c.fast.toFixed(0)}/${c.moved.toFixed(0)} turn ${c.turned.toFixed(1)} far ${c.far.toFixed(0)}${c.low < 90 ? ` at ${c.low.toFixed(1)}` : ''}`;
          })
          .join(' | ')}${why.length ? ' · ' + [...new Set(why)].join('; ') : ''}`,
      );
    }
}
console.log(bad ? `${bad} to look at` : 'all good');
process.exit(+!!bad);
