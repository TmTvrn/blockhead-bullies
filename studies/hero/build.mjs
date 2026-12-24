// node studies/hero/build.mjs : bundles the viewer into one page, dist/hero.html.
// Needs `npm ci` in game/ first. Pictures in textures/ replace the stand-ins.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)),
  game = join(here, '../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild'),
  TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const pictures = {};
for (const f of readdirSync(join(here, 'textures'))) {
  const type = TYPES[extname(f).toLowerCase()];
  if (type) pictures[f.slice(0, -extname(f).length)] = `data:${type};base64,${readFileSync(join(here, 'textures', f)).toString('base64')}`;
}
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
        b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'hero-textures', namespace: 'pictures' }));
        b.onLoad({ filter: /.*/, namespace: 'pictures' }, () => ({ contents: JSON.stringify(pictures), loader: 'json' }));
      },
    },
  ],
});
mkdirSync(join(here, 'dist'), { recursive: true });
const code = outputFiles[0].text.replaceAll('</script', '<\\/script'),
  out = join(here, 'dist/hero.html');
writeFileSync(out, readFileSync(join(here, 'page.html'), 'utf8').replace('/*CODE*/', () => code));
console.log(out, Object.keys(pictures).length, 'pictures');
