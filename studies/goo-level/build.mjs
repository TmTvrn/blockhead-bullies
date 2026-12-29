// node studies/goo-level/build.mjs            the level as one page without outside files -> dist/level.html. Needs `npm ci` in game/ first.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deflateRawSync } from 'node:zlib';
const here = fileURLToPath(new URL('.', import.meta.url)),
  game = join(here, '../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild');
const bundle = async (entry, options) => {
  const { outputFiles } = await build({
    entryPoints: [join(here, entry)],
    bundle: true,
    write: false,
    target: 'es2022',
    nodePaths: [join(game, 'node_modules')],
    ...options,
  });
  return outputFiles[0].text;
};
const inPage = (code) => code.replaceAll('</script', '<\\/script');

const level = await bundle('view/main.js', {
  minify: true,
  plugins: [
    {
      name: 'no-pictures',
      setup(b) {
        b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
        b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
        // `cast:<name>` is a finished bully of the crew. A missing one stops the build: he would vanish without a word.
        b.onResolve({ filter: /^cast:/ }, (a) => {
          const f = join(here, '../crew/cast', a.path.slice(5));
          for (const file of ['model.js', 'acting.js'])
            if (!existsSync(join(f, file)))
              return { errors: [{ text: `no ${join(f, file)}: the level needs this bully` }] };
          return { path: f, namespace: 'cast' };
        });
        b.onLoad({ filter: /.*/, namespace: 'cast' }, (a) => ({
          contents: `export * from ${JSON.stringify(join(a.path, 'model.js'))}; export * from ${JSON.stringify(join(a.path, 'acting.js'))};`,
          resolveDir: here,
        }));
      },
    },
  ],
});
// What is the same on every load is worked out here, from the very same files, and goes into the page (view/engine/baked.js).
const once = mkdtempSync(join(tmpdir(), 'goo-level-'));
writeFileSync(join(once, 'bake.mjs'), await bundle('bake.js', { format: 'esm', platform: 'node' }));
const { bake } = await import(pathToFileURL(join(once, 'bake.mjs')));
const baked = await bake();
rmSync(once, { recursive: true });

const parts = {
    BAKED: deflateRawSync(baked, { level: 9 }).toString('base64'),
    HELPER: inPage(await bundle('view/engine/helper.js', { minify: true })), // view/engine/cut.js
    CODE: inPage(level),
  },
  scripts =
    '<script type="text/plain" id="baked">/*BAKED*/</script>\n<script type="text/plain" id="helper">/*HELPER*/</script>\n<script>/*CODE*/</script>',
  out = join(here, `dist/${process.env.OUT ?? 'level'}.html`);
let page = readFileSync(join(here, 'view/screen/page.html'), 'utf8').replace('<script>/*CODE*/</script>', scripts);
for (const [name, text] of Object.entries(parts)) page = page.replace(`/*${name}*/`, () => text);
mkdirSync(join(here, 'dist'), { recursive: true });
writeFileSync(out, page);
console.log(out, ...Object.entries(parts).map(([name, text]) => `${name} ${Math.round(text.length / 1024)} KB`));
