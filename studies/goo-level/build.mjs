// node studies/goo-level/build.mjs            the level as one page without outside files -> dist/level.html. Needs `npm ci` in game/ first.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)),
  game = join(here, '../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild');
const { outputFiles } = await build({
  entryPoints: [join(here, 'view/main.js')],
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
mkdirSync(join(here, 'dist'), { recursive: true });
const code = outputFiles[0].text.replaceAll('</script', '<\\/script'),
  out = join(here, `dist/${process.env.OUT ?? 'level'}.html`),
  page = readFileSync(join(here, 'view/screen/page.html'), 'utf8');
writeFileSync(
  out,
  page.replace('/*CODE*/', () => code),
);
console.log(out, Math.round(code.length / 1024), 'KB');
