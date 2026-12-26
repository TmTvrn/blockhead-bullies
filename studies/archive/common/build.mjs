// node studies/archive/common/build.mjs lab : bundles a stage into one page, <stage>/dist/<stage>.html.
// Needs `npm ci` in game/ first. `stage-textures` is the stage's own textures/ folder.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const stage = process.argv[2],
  here = fileURLToPath(new URL(`../${stage}/`, import.meta.url)),
  game = join(here, '../../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild'),
  TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const pictures = (dir) => {
  const all = {};
  for (const f of readdirSync(dir)) {
    const type = TYPES[extname(f).toLowerCase()];
    if (type) all[f.slice(0, -extname(f).length)] = `data:${type};base64,${readFileSync(join(dir, f)).toString('base64')}`;
  }
  return JSON.stringify(all);
};
const DIRS = { 'hero-textures': join(here, '../hero/textures'), 'valley-textures': join(here, '../valley/textures'), 'stage-textures': join(here, 'textures') };
const { outputFiles } = await build({
  entryPoints: [join(here, 'main.js')],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
  nodePaths: [join(game, 'node_modules')],
  plugins: [
    {
      name: 'textures',
      setup(b) {
        b.onResolve({ filter: /^(hero|valley|stage)-textures$/ }, (a) => ({ path: a.path, namespace: 'pictures' }));
        b.onLoad({ filter: /.*/, namespace: 'pictures' }, (a) => ({ contents: pictures(DIRS[a.path]), loader: 'json' }));
      },
    },
  ],
});
mkdirSync(join(here, 'dist'), { recursive: true });
const code = outputFiles[0].text.replaceAll('</script', '<\\/script'),
  out = join(here, `dist/${stage}.html`);
writeFileSync(out, readFileSync(join(here, 'page.html'), 'utf8').replace('/*CODE*/', () => code));
console.log(out, (statSync(out).size / 1e6).toFixed(2), 'MB');
