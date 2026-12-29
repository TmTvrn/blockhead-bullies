// node studies/crew/far/lists.mjs punchy cobra ...  (all = everybody who has a list)      -> far/lists/<name>.js, 13 to 41 KB each, 6 to 17 zipped
// Works out the far version of a bully here instead of while the level loads. Then:  import lists from '../far/lists/punchy.js'; far(me, { lists })
// Run it again after his model.js has changed. An old list does no harm: far() sees that it is not from this model and works it out itself, only slower.
//   --check   writes nothing, says which lists are out of date (exit 1)
// It works in Chromium and not in node, because a list only fits the browser that cuts flat faces the same way: a last digit of a sine decides, and node cuts 14 of the 53
// another way. A browser that differs works those out itself. Needs playwright.
// Everything runs as in the game, dress() included; only the pictures of the paint are left out. All clips are played once, so that props that show up late have their short lists too.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { launch, openPage, run, urlOf } from '../../tools/browser.mjs';
import { tempFolder, writePage } from '../../tools/bundle.mjs';
import { CREW, everybody, noEffects, standing } from '../tools/lib/crew.mjs';
import { farList } from './lists-page.mjs';
import { fits } from './pack.js';

const LISTS = fileURLToPath(new URL('lists', import.meta.url));
const fileOf = (name) => join(LISTS, `${name}.js`);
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
const checks = args.includes('--check');
const asked = args.filter((arg) => !arg.startsWith('--'));
const names = asked[0] === 'all' ? everybody().filter((name) => existsSync(fileOf(name))) : asked;

const load = (name) =>
  `${name}: async () => ({ M: await import('./cast/${name}/model.js'), A: await import('./cast/${name}/acting.js'), R: REEL['${name}'] })`;
const contents = `import * as T from 'three'; import { dress } from '../bullies-v2/rig.js'; import { REEL } from '../bullies-v2/reel.js';
import { far } from './far/far.js'; import { pack, packSoft } from './far/pack.js';
window.X = { T, dress, far, pack, packSoft, standing: ${standing}, noEffects: ${noEffects}, cast: { ${names.map(load)} } };`;

run(async () => {
  const file = join(tempFolder('lists'), 'page.html');
  await writePage(file, { contents, resolveDir: CREW }, { logLevel: 'error', plugins: [withoutPaint] });
  const browser = await launch();
  const page = await openPage(browser, urlOf(file), { width: 100, height: 100, ready: 'window.X' });
  mkdirSync(LISTS, { recursive: true });
  for (const name of names) {
    const made = await page.evaluate(farList, { name, onlyMark: checks, poses: POSES });
    if (!checks) write(name, made);
    else if (!check(name, made.mark)) process.exitCode = 1;
  }
  await browser.close();
});

function check(name, mark) {
  const file = fileOf(name);
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const list = text && JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  const same = !!list && fits(list, mark);
  const why = text ? 'OUT OF DATE' : 'no list';
  console.log(`${name}: ${same ? 'fits' : why}`);
  return same;
}

function write(name, { mark, data, soft, stats }) {
  const text = `// ${name}, made by far/lists.mjs. Do not edit: run it again.\nexport default ${JSON.stringify({ ...mark, data, soft })};\n`;
  writeFileSync(fileOf(name), text);
  const { triangles, draws } = stats;
  console.log(
    `${name}: ${Math.round(triangles)} triangles, ${draws} draws, ${Object.keys(soft).length} soft lists, ${Math.round(text.length / 1024)} KB, ${Math.round(gzipSync(text).length / 1024)} zipped`,
  );
}
