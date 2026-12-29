// node studies/crew/far/lists.mjs punchy cobra ...  (or: all)      -> far/lists/<name>.js, 80 to 100 KB each, 35 zipped
// Works out the far version of a bully here instead of while the level loads. Then:  import lists from '../far/lists/punchy.js'; far(me, { lists })
// Run it again after his model.js has changed. An old list does no harm: far() sees that it is not from this model and works it out itself, only slower.
//   --check   writes nothing, says which lists are out of date (exit 1)
// Everything runs as in the game, dress() included; only the pictures of the paint are left out. All clips are played once, so that props that show up late have their short lists too.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importBundle } from '../../tools/bundle.mjs';
import { standInDocument, standInWindow } from '../../tools/stand-in.mjs';
import { CREW, everybody, noEffects, standing } from '../tools/lib/crew.mjs';

const LISTS = fileURLToPath(new URL('lists', import.meta.url));
const POSES = 10; // a second, while his clips are played

// What stands in for the files that paint: only where he has metal counts here, not how it looks.
const WITHOUT_PAINT = {
  'bake.js':
    'export const bakeMaps = (r, t, o) => ({ size: o.size, texels: 1 }); export function* baking(r, t, o) { return bakeMaps(r, t, o); }',
  'damage.js': 'export const makeDamage = () => null, makeTears = makeDamage;',
  'material.js':
    "import * as T from 'three'; export const makeMaterials = () => ({ shell: new T.MeshPhysicalMaterial(), metal: new T.MeshPhysicalMaterial(), shared: { uFlash: { value: 0 }, uHurt: { value: 0 } } });",
};
const withoutPaint = {
  name: 'without-paint',
  setup(build) {
    build.onLoad({ filter: /skin[\\/](bake|damage|material)\.js$/ }, ({ path }) => ({
      contents: WITHOUT_PAINT[basename(path)],
      resolveDir: dirname(path),
    }));
  },
};

const args = process.argv.slice(2);
const asked = args.filter((arg) => !arg.startsWith('--'));
const names = asked[0] === 'all' ? everybody() : asked;

standInWindow();
standInDocument();
const load = (name) =>
  `${name}: async () => ({ M: await import('./cast/${name}/model.js'), A: await import('./cast/${name}/acting.js'), R: REEL['${name}'] })`;
const contents = `import * as T from 'three'; export { T }; export { dress } from '../bullies-v2/rig.js'; export { far } from './far/far.js'; export { pack, packSoft } from './far/pack.js'; import { REEL } from '../bullies-v2/reel.js';
export const cast = { ${names.map(load)} };`;
const { T, dress, far, pack, packSoft, cast } = await importBundle(
  { contents, resolveDir: CREW },
  { logLevel: 'error', plugins: [withoutPaint] },
);

if (args.includes('--check')) {
  let old = 0;
  for (const name of names) {
    const fits = check(name, (await raise(name)).far.known.mark);
    if (!fits) old++;
  }
  process.exitCode = old ? 1 : 0;
} else {
  mkdirSync(LISTS, { recursive: true });
  for (const name of names) write(name, await raise(name));
}

/** A bully as the game has him, with a far version that was worked out just now. */
async function raise(name) {
  const { M, A, R } = await cast[name]();
  const model = M.makeModel();
  const paint = { size: 1024, scars: model.marks ?? [], rays: 1 };
  const me = { ...model, ...dress(null, name, model.nodes, model.parts, paint) };
  me.live ??= {};
  me.fx = noEffects();
  const scene = new T.Scene();
  scene.add(me.root);
  me.act = A.makeActing(me);
  return { me, scene, reel: A.REEL ?? R ?? {}, far: far(me, { lists: null }) };
}

function check(name, mark) {
  const file = join(LISTS, `${name}.js`);
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const list = text && JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  const same = (key) => (key === 'mark' ? Math.abs(list.mark - mark.mark) < 0.5 : list[key] === mark[key]);
  const fits = !!list && Object.keys(mark).every(same);
  const why = text ? 'OUT OF DATE' : 'no list';
  console.log(`${name}: ${fits ? 'fits' : why}`);
  return fits;
}

function write(name, { me, scene, reel, far }) {
  far.set(true);
  playAll(me, scene, reel);
  const { known, stats } = far;
  const soft = Object.fromEntries(
    [...known.soft].map(([key, list]) => [key, packSoft({ index: list.index.array, from: list.from })]),
  );
  const mark = JSON.stringify(known.mark).slice(0, -1);
  const text = `// ${name}, made by far/lists.mjs. Do not edit: run it again.\nexport default ${mark},"data":"${pack(known.plan)}","soft":${JSON.stringify(soft)}};\n`;
  writeFileSync(join(LISTS, `${name}.js`), text);
  console.log(
    `${name}: ${Math.round(stats.triangles)} triangles, ${stats.draws} draws, ${known.soft.size} soft lists, ${Math.round(text.length / 1024)} KB`,
  );
}

/** All his clips once, so that everything that shows up late has been seen. */
function playAll(me, scene, reel) {
  const camera = new T.PerspectiveCamera();
  const state = standing();
  const step = 1 / POSES;
  for (const [phase, seconds, o = {}] of Object.values(reel).flat())
    for (let i = 0; i <= seconds * POSES; i++) {
      state.time += step;
      Object.assign(state, {
        phase,
        p: Math.min(1, i / POSES / seconds),
        move: o.move ?? 0,
        mode: o.mode ?? '',
        extra: { calm: !!o.calm, from: 0.6, ...o.extra },
      });
      me.act.pose(state);
      me.act.tick?.(step, camera);
      scene.updateMatrixWorld();
    }
}
