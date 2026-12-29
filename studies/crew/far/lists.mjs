// node studies/crew/far/lists.mjs punchy cobra ...  (or: all)      -> far/lists/<name>.js, 80 to 100 KB each, 35 zipped
// Works out the far version of a bully here instead of while the level loads. Then:  import lists from '../far/lists/punchy.js'; far(me, { lists })
// Run it again after his model.js has changed. An old list does no harm: far() sees that it is not from this model and works it out itself, only slower.
//   --check   writes nothing, says which lists are out of date (exit 1)
// Everything runs as in the game, dress() included; only the pictures of the paint are left out. All clips are played once, so that props that show up late have their short lists too.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)),
  crew = join(here, '..'),
  game = join(crew, '../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild'),
  args = process.argv.slice(2),
  check = args.includes('--check');
let names = args.filter((a) => !a.startsWith('--'));
if (names[0] === 'all')
  names = readdirSync(join(crew, 'cast')).filter(
    (n) => !n.startsWith('_') && existsSync(join(crew, 'cast', n, 'acting.js')),
  );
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
Object.assign(globalThis, {
  location: { search: '' },
  matchMedia: () => ({ matches: false }),
  devicePixelRatio: 1,
  document: { createElement: node, createElementNS: node, body: node(), addEventListener() {} },
});
const STUB = {
  'bake.js':
    'export const bakeMaps = (r, t, o) => ({ size: o.size, texels: 1 }); export function* baking(r, t, o) { return bakeMaps(r, t, o); }',
  'damage.js': 'export const makeDamage = () => null, makeTears = makeDamage;',
  'material.js':
    "import * as T from 'three'; export const makeMaterials = () => ({ shell: new T.MeshPhysicalMaterial(), metal: new T.MeshPhysicalMaterial(), shared: { uFlash: { value: 0 }, uHurt: { value: 0 } } });",
};
const contents = `import * as T from 'three'; export { T }; export { dress } from '../bullies-v2/rig.js'; export { far } from './far/far.js'; export { pack, packSoft } from './far/pack.js'; import { REEL } from '../bullies-v2/reel.js';
export const cast = { ${names.map((n) => `${n}: async () => ({ M: await import('./cast/${n}/model.js'), A: await import('./cast/${n}/acting.js'), R: REEL['${n}'] })`)} };`;
const { outputFiles } = await build({
  logLevel: 'error',
  stdin: { contents, resolveDir: crew },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'neutral',
  mainFields: ['module', 'main'],
  target: 'es2022',
  nodePaths: [join(game, 'node_modules')],
  plugins: [
    {
      name: 'no pictures',
      setup(b) {
        b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
        b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
        b.onLoad({ filter: /skin[\\/](bake|damage|material)\.js$/ }, (f) => ({
          contents: STUB[f.path.split(/[\\/]/).pop()],
          resolveDir: dirname(f.path),
        }));
      },
    },
  ],
});
const dir = mkdtempSync(join(tmpdir(), 'far-')),
  file = join(dir, 'cast.mjs');
writeFileSync(file, outputFiles[0].text);
let old = 0;
try {
  const { T, dress, far, pack, packSoft, cast } = await import(pathToFileURL(file)),
    cam = new T.PerspectiveCamera();
  mkdirSync(join(here, 'lists'), { recursive: true });
  for (const n of names) {
    const { M, A, R } = await cast[n](),
      m = M.makeModel(),
      me = Object.assign({}, m, dress(null, n, m.nodes, m.parts, { size: 1024, scars: m.marks ?? [], rays: 1 })),
      scene = new T.Scene();
    me.live ??= {};
    me.fx = { emit() {}, attach: () => ({ free() {}, turn: () => 0 }) };
    scene.add(me.root);
    me.act = A.makeActing(me);
    const f = far(me, { lists: null }),
      { known } = f,
      out = join(here, 'lists', `${n}.js`),
      line = JSON.stringify(known.mark),
      was = existsSync(out) ? readFileSync(out, 'utf8') : '';
    if (check) {
      const o = was && JSON.parse(was.slice(was.indexOf('{'), was.lastIndexOf('}') + 1)),
        ok =
          o &&
          Object.keys(known.mark).every((k) =>
            k === 'mark' ? Math.abs(o.mark - known.mark.mark) < 0.5 : o[k] === known.mark[k],
          );
      if (!ok) old++;
      console.log(`${n}: ${ok ? 'fits' : was ? 'OUT OF DATE' : 'no list'}`);
      continue;
    }
    f.set(true);
    const s = { time: 3, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', yaw: 0, extra: { calm: true } };
    for (const l of Object.values(A.REEL ?? R ?? {}))
      for (const [phase, time, o = {}] of l)
        for (let i = 0; i <= time * 10; i++) {
          s.time += 0.1;
          Object.assign(s, {
            phase,
            p: Math.min(1, i / 10 / time),
            move: o.move ?? 0,
            mode: o.mode ?? '',
            extra: { calm: !!o.calm, from: 0.6, ...o.extra },
          });
          me.act.pose(s);
          me.act.tick?.(0.1, cam);
          scene.updateMatrixWorld();
        }
    const soft = Object.fromEntries(
        [...known.soft].map(([k, l]) => [k, packSoft({ index: l.index.array, from: l.from })]),
      ),
      text = `// ${n}, made by far/lists.mjs. Do not edit: run it again.\nexport default ${line.slice(0, -1)},"data":"${pack(known.plan)}","soft":${JSON.stringify(soft)}};\n`;
    writeFileSync(out, text);
    console.log(
      `${n}: ${Math.round(f.stats.triangles)} triangles, ${f.stats.draws} draws, ${known.soft.size} soft lists, ${Math.round(text.length / 1024)} KB`,
    );
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
process.exit(old ? 1 : 0);
