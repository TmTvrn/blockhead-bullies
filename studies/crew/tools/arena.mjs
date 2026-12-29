// node studies/crew/tools/arena.mjs [names]     the arena on one page without outside files -> dist/arena.html. Needs `npm ci` in game/ first.
//   Without names: everybody in cast/ who is finished. Numbers come from crew.json. The game itself: arena/sim.js, its player: arena/play.mjs
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { factsOf, slim } from '../arena/facts.mjs';
const CREW = fileURLToPath(new URL('..', import.meta.url)),
  game = join(CREW, '../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild'),
  asked = process.argv.slice(2).filter((a) => !a.startsWith('--')),
  first = ['saw', 'bomb', 'walker'];
const names = (
  asked.length
    ? asked
    : [
        ...first,
        ...readdirSync(join(CREW, 'cast'))
          .filter((n) => !/^[_.]/.test(n) && !first.includes(n))
          .sort(),
      ]
).filter((n) => existsSync(join(CREW, 'cast', n, 'model.js')) && existsSync(join(CREW, 'cast', n, 'acting.js')));
const list = `export const CREW=[${names.map((n) => `{id:${JSON.stringify(n)},facts:${JSON.stringify(slim(factsOf(n)))},load:async()=>({...await import(${JSON.stringify(join(CREW, 'cast', n, 'model.js'))}),...await import(${JSON.stringify(join(CREW, 'cast', n, 'acting.js'))})})}`).join(',\n')}];`;
const { outputFiles } = await build({
  entryPoints: [join(CREW, 'arena/main.js')],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
  nodePaths: [join(game, 'node_modules')],
  logLevel: 'error',
  plugins: [
    {
      name: 'crew',
      setup(b) {
        b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'x', namespace: 'none' }));
        b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }));
        b.onResolve({ filter: /^the-crew$/ }, () => ({ path: 'crew', namespace: 'crew' }));
        b.onLoad({ filter: /.*/, namespace: 'crew' }, () => ({ contents: list, resolveDir: CREW }));
      },
    },
  ],
});
const code = outputFiles[0].text.replaceAll('</script', '<\\/script'),
  out = join(CREW, 'dist/arena.html');
mkdirSync(join(CREW, 'dist'), { recursive: true });
writeFileSync(
  out,
  readFileSync(join(CREW, 'arena/page.html'), 'utf8').replace('/*CODE*/', () => code),
);
console.log(out, Math.round(code.length / 1024), 'KB,', names.length, 'bullies');
