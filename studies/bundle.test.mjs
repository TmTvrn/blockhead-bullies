// node --test studies/bundle.test.mjs    needs `npm ci` in game/ (esbuild)
// Does every name resolve? Each page is put together as its own build script does it, and thrown away.
// It proves that files and exports are there, and nothing about whether anything works.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import test from 'node:test';
import { CREW, crewPlugin, everybody, folderOf } from './crew/tools/lib/crew.mjs';
import { bundle, STUDIES } from './tools/bundle.mjs';

const crew = everybody();

// The level's build script calls a bully `cast:<name>`.
const castNames = {
  name: 'cast-names',
  setup(build) {
    build.onResolve({ filter: /^cast:/ }, ({ path }) => ({ path: path.slice(5), namespace: 'cast' }));
    build.onLoad({ filter: /.*/, namespace: 'cast' }, ({ path }) => ({
      resolveDir: join(CREW, 'cast'),
      contents: crew.includes(path)
        ? `export { makeModel } from './${path}/model.js'; export { makeActing, CARD, REEL } from './${path}/acting.js';`
        : 'export default {}',
    }));
  },
};

const pages = [
  'hero-v2/main.js',
  'bullies-v2/main.js',
  'crew/kit/stage.js',
  'crew/bench/showroom.js',
  'crew/arena/main.js',
  'goo-level/view/main.js',
];
for (const page of pages) {
  test(page, async () => {
    const { warnings } = await bundle(join(STUDIES, page), {
      format: 'esm',
      logLevel: 'silent',
      plugins: [castNames, crewPlugin(crew.map(folderOf), () => ({}))],
    });
    // `parts.nobody` through a star import is a warning to esbuild and undefined to us.
    const missing = warnings.filter((warning) => warning.id === 'import-is-undefined');
    assert.deepEqual(
      missing.map(({ location, text }) => `${location?.file}:${location?.line} ${text}`),
      [],
    );
  });
}
test('the crew is there', () => assert.ok(crew.length > 50, `${crew.length} found`));
