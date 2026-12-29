// node studies/bullies-v2/build.mjs [bench name] : one page without outside files. Needs `npm ci` in game/ first.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)),
  name = process.argv[2],
  game = join(here, '../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild');
const { outputFiles } = await build({
  entryPoints: [join(here, name ? `bench/${name}.js` : 'main.js')],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
  nodePaths: [join(game, 'node_modules')],
  // v1's surface.js asks for its pictures; v2 has none.
  plugins: [
    {
      name: 'no-pictures',
      setup(b) {
        b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
        b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
        if (!existsSync(join(here, 'fx/fx.js'))) {
          b.onResolve({ filter: /fx\/fx\.js$/ }, () => ({ path: 'fx', namespace: 'nofx' }));
          b.onLoad({ filter: /.*/, namespace: 'nofx' }, () => ({
            contents: 'export const makeFx = () => ({ emit() {}, attach: () => ({}), tick() {}, size() {} })',
          }));
        }
      },
    },
  ],
});
mkdirSync(join(here, 'dist'), { recursive: true });
const code = outputFiles[0].text.replaceAll('</script', '<\\/script'),
  out = join(here, `dist/${process.env.OUT ?? name ?? 'bullies'}.html`),
  page = name
    ? '<!doctype html><meta charset="utf-8"><title>bench</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#7b7a79}canvas{display:block}</style><body><script>/*CODE*/</script>'
    : readFileSync(join(here, 'page.html'), 'utf8');
writeFileSync(
  out,
  page.replace('/*CODE*/', () => code),
);
console.log(out, Math.round(code.length / 1024), 'KB');
