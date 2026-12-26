// node studies/crew/build.mjs <name>   one bully in the gray room -> dist/<name>.html. Uses the three bullies' own bench.
// node studies/crew/build.mjs bench/<name>   any other page in bench/.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)),
  name = process.argv[2],
  game = join(here, '../../game'),
  { build } = createRequire(join(game, 'package.json'))('esbuild'),
  page = name.startsWith('bench/'),
  id = basename(name);
const acting = existsSync(join(here, 'cast', id, 'acting.js'));
const source = page
  ? `import './${name}.js';`
  : `import { stage } from '../bullies-v2/bench/stage.js'; import { makeModel } from './cast/${id}/model.js'; ${acting ? `import { makeActing } from './cast/${id}/acting.js';` : 'const makeActing = undefined;'} stage({ name: '${id}', makeModel, makeActing });`;
const { outputFiles } = await build({
  stdin: { contents: source, resolveDir: here },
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
      },
    },
  ],
});
mkdirSync(join(here, 'dist'), { recursive: true });
const code = outputFiles[0].text.replaceAll('</script', '<\\/script'),
  out = join(here, `dist/${id}.html`);
writeFileSync(
  out,
  `<!doctype html><meta charset="utf-8"><title>${id}</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#7b7a79}canvas{display:block}</style><body><script>${code}</script>`,
);
console.log(out, Math.round(code.length / 1024), 'KB');
