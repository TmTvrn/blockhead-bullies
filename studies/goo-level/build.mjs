// node studies/goo-level/build.mjs            the level as one page without outside files -> dist/level.html. Needs `npm ci` in game/ first.
// node studies/goo-level/build.mjs bench/<x>  any page in bench/
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)),
  name = process.argv[2],
  game = join(here, '../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild');
const { outputFiles } = await build({
  entryPoints: [join(here, name ? `${name}.js` : 'view/main.js')],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
  nodePaths: [join(game, 'node_modules')],
  plugins: [
    {
      name: 'no-pictures',
      setup(b) {
        b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
        b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
        // `cast:<name>` is a finished bully of the crew if his folder is there, and nothing otherwise.
        b.onResolve({ filter: /^cast:/ }, (a) => {
          const f = join(here, '../crew/cast', a.path.slice(5));
          return existsSync(join(f, 'model.js')) && existsSync(join(f, 'acting.js'))
            ? { path: f, namespace: 'cast' }
            : { path: 'nobody', namespace: 'none' };
        });
        b.onLoad({ filter: /.*/, namespace: 'cast' }, (a) => ({
          contents: `export * from ${JSON.stringify(join(a.path, 'model.js'))}; export * from ${JSON.stringify(join(a.path, 'acting.js'))};`,
          resolveDir: here,
        }));
      },
    },
  ],
});
mkdirSync(join(here, 'dist'), { recursive: true });
const code = outputFiles[0].text.replaceAll('</script', '<\\/script'),
  out = join(here, `dist/${process.env.OUT ?? (name ? basename(name) : 'level')}.html`),
  page = name
    ? '<!doctype html><meta charset="utf-8"><title>bench</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#23273a}canvas{display:block}</style><body><script>/*CODE*/</script>'
    : readFileSync(join(here, 'view/screen/page.html'), 'utf8');
writeFileSync(
  out,
  page.replace('/*CODE*/', () => code),
);
console.log(out, Math.round(code.length / 1024), 'KB');
