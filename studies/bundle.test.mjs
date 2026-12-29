// node --test studies/bundle.test.mjs    needs `npm ci` in game/ (esbuild)
// Does every name resolve? Each page is put together as its own build script does it, and thrown away.
// It proves that files and exports are there, and nothing about whether anything works.
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const game = join(here, '../game');
const cast = join(here, 'crew/cast');
const { build } = createRequire(join(game, 'package.json'))('esbuild');

const finished = (dir) => existsSync(join(dir, 'model.js')) && existsSync(join(dir, 'acting.js'));
const crew = readdirSync(cast).filter((name) => !/^[_.]/.test(name) && finished(join(cast, name)));
const parts = (dir) => `export { makeModel } from '${dir}/model.js'; export { makeActing, CARD, REEL } from '${dir}/acting.js';`;

// The names that only a build script knows.
const names = {
  name: 'names',
  setup(b) {
    b.onResolve({ filter: /^hero-textures$/ }, () => ({ path: 'none', namespace: 'made' }));
    b.onResolve({ filter: /^the-crew$/ }, () => ({ path: 'the-crew', namespace: 'made' }));
    b.onResolve({ filter: /^cast:/ }, (a) => ({ path: finished(join(cast, a.path.slice(5))) ? a.path.slice(5) : 'none', namespace: 'made' }));
    b.onLoad({ filter: /.*/, namespace: 'made' }, ({ path }) => ({
      resolveDir: cast,
      contents: path === 'none' ? 'export default {}'
        : path === 'the-crew' ? `export const CREW = [${crew.map((name) => `{ id: '${name}', facts: {}, load: () => import('cast:${name}') }`)}];`
          : parts(`./${path}`),
    }));
  },
};

const pages = ['hero-v2/main.js', 'bullies-v2/main.js', 'crew/kit/stage.js', 'crew/bench/showroom.js', 'crew/arena/main.js', 'goo-level/view/main.js'];
for (const page of pages) {
  test(page, async () => {
    const { warnings } = await build({
      entryPoints: [join(here, page)], bundle: true, write: false, format: 'esm', target: 'es2022', logLevel: 'silent',
      nodePaths: [join(game, 'node_modules')], plugins: [names],
    });
    // `parts.nobody` through a star import is a warning to esbuild and undefined to us.
    const missing = warnings.filter((w) => w.id === 'import-is-undefined');
    assert.deepEqual(missing.map((w) => `${w.location?.file}:${w.location?.line} ${w.text}`), []);
  });
}
test('the crew is there', () => assert.ok(crew.length > 50, `${crew.length} found`));
