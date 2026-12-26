// node studies/crew/arena/play.mjs [names] [--two] [--runs=3] [--clumsy=.4] [--log]     fights them both ways without a picture and says how it went
//   Good: nobody stuck, no error, nobody leaves the floor, 8 to 40 s for each fight. Bodies are the undressed ones (rough), they move and are hit exactly alike.
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { factsOf } from './facts.mjs';
const here = fileURLToPath(new URL('.', import.meta.url)), crew = join(here, '..'), game = join(crew, '../../game'), { build } = createRequire(join(game, 'package.json'))('esbuild');
const args = process.argv.slice(2), opt = (n, d) => +(args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d), log = args.includes('--log'), two = args.includes('--two'), runs = opt('runs', 1), clumsy = opt('clumsy', 0.3);
let names = args.filter((a) => !a.startsWith('--')); if (!names.length) names = readdirSync(join(crew, 'cast')).filter((n) => !n.startsWith('_'));
const paint = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : paint), apply: () => paint, set: () => true }), node = () => ({ style: {}, width: 1, height: 1, getContext: () => paint, append() {}, addEventListener() {}, setAttribute() {} });
globalThis.location ??= { search: '' }; globalThis.matchMedia ??= () => ({ matches: false }); globalThis.devicePixelRatio ??= 1; globalThis.document ??= { createElement: node, createElementNS: node, body: node(), addEventListener() {} };
const none = { name: 'no-pictures', setup(b) { b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' })); } }, q = (...p) => JSON.stringify(join(crew, ...p));
const src = `export * as T from 'three'; export { rough } from ${q('../bullies-v2/rig.js')}; export { makeArena } from ${q('arena/sim.js')}; export { makeBody } from ${q('arena/body.js')}; export { makeBot } from ${q('arena/_bot.js')}; ${names.map((n, i) => `import * as M${i} from ${q('cast', n, 'model.js')}; import * as A${i} from ${q('cast', n, 'acting.js')};`).join('')} export const CAST = {${names.map((n, i) => `${JSON.stringify(n)}: { ...M${i}, ...A${i} }`).join(',')}};`;
const { outputFiles } = await build({ stdin: { contents: src, resolveDir: crew }, bundle: true, write: false, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], target: 'es2022', nodePaths: [join(game, 'node_modules')], plugins: [none], logLevel: 'error', sourcemap: 'inline' }), dir = mkdtempSync(join(tmpdir(), 'arena-')); writeFileSync(join(dir, 'x.mjs'), outputFiles[0].text);
const X = await import(join(dir, 'x.mjs')); rmSync(dir, { recursive: true }); let bad = 0; const { hypot, abs } = Math, seeded = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
const body = (n) => { const scene = new X.T.Group(), m = X.CAST[n].makeModel(), me = Object.assign({}, m, X.rough(n, m.nodes, m.parts)); scene.add(me.root); return X.makeBody(n, X.CAST[n], me, factsOf(n), { into: scene }); };
for (let i = 0; i < names.length; i++) {
  const list = two ? [names[i], names[(i + 1) % names.length]] : [names[i]]; let bodies; try { bodies = list.map(body); } catch (e) { console.log(`${list}: BROKEN ${e.stack.split('\n').slice(0, 3).join(' ')}`); bad++; continue; }
  for (const way of ['friend', 'burst']) for (let run = 0; run < runs; run++) {
    const A = X.makeArena(), n = {}, random = seeded(11 + run * 97), why = []; let out = 0, jump = 0, cost = 0, steps = 0; const T0 = performance.now(); A.on('*', (e) => { n[e.type] = (n[e.type] ?? 0) + 1; if (log && !/step|mittBack|throwFist|skid|land/.test(e.type)) console.log(A.time.toFixed(2).padStart(6), e.type, e.clip ?? e.part ?? e.kind ?? '', e.foe ? `${e.foe.doing} ${e.foe.phase}` : ''); });
    try { A.enter(bodies); const bot = X.makeBot(A, { way, clumsy, random }), was = A.foes.map((f) => [f.x, f.z]);
      while (A.time < 90 && !(A.over && (way === 'friend' || A.over.how === 'burst') && (cost += 1 / 60) > 3) && steps < 9000) { steps++; A.tick(1 / 60, bot.tick(1 / 60)); A.foes.forEach((f, k) => { if (f.dead) return; out = Math.max(out, hypot(f.x, f.z)); const d = hypot(f.x - was[k][0], f.z - was[k][1]); if (d > jump && steps > 2) { jump = d; f.jumpAt = `${f.clip} ${f.phase} ${A.time.toFixed(2)}`; } was[k] = [f.x, f.z]; if (![f.x, f.z, f.rx, f.yaw].every(Number.isFinite)) throw new Error(`not a number in ${f.clip}`); }); if (hypot(A.stage.hero.x, A.stage.hero.z) > A.ROOM + 0.1) why.push('hero left the floor'); if (why.length) break; }
    } catch (e) { why.push(e.stack.split('\n').slice(0, 4).join(' ')); }
    const ms = (performance.now() - T0) / Math.max(1, steps), t = A.over?.time; if (!A.over) why.push(`stuck: ${A.foes.map((f) => `${f.doing} ${f.clip} ${f.phase} mounts ${f.fight.record.mounts} core ${f.fight.record.core}`)}`); else if (t < 8 || t > 40) why.push('length'); if (out > A.ROOM) why.push(`out at ${out.toFixed(1)} m`); if (jump > 1) why.push(`jumps ${jump.toFixed(1)} m (${A.foes.map((f) => f.jumpAt)})`); bad += +!!why.length;
    console.log(`${list.join('+').padEnd(12)} ${way.padEnd(6)} ${why.length ? 'LOOK' : 'good'} ${t?.toFixed(1).padStart(5) ?? '  -  '} s ${A.over?.how ?? ''} · attacks ${n.begin ?? 0}, hurt ${n.hurt ?? 0}, falls ${A.falls}, hits ${n.hit ?? 0}, rang ${n.clink ?? 0}, stuns ${n.stun ?? 0}, tools ${n.toolOff ?? 0} · ${ms.toFixed(2)} ms${why.length ? ' · ' + [...new Set(why)].join('; ') : ''}`);
  }
}
console.log(bad ? `${bad} to look at` : 'all good'); process.exit(+!!bad);
