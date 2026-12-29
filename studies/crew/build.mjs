// node studies/crew/build.mjs <name>           one bully in the gray room -> dist/<name>.html. Uses the three bullies' own bench.
// node studies/crew/build.mjs bench/<name>     any other page in bench/
import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { writePage } from '../tools/bundle.mjs';
import { CREW, DIST, folderOf } from './tools/lib/crew.mjs';

const name = process.argv[2];
const id = basename(name);
const acting = existsSync(join(folderOf(id), 'acting.js'))
  ? `import { makeActing } from './cast/${id}/acting.js';`
  : 'const makeActing = undefined;';
const bully = `import { stage } from '../bullies-v2/bench/stage.js'; import { makeModel } from './cast/${id}/model.js'; ${acting} stage({ name: '${id}', makeModel, makeActing });`;
const contents = name.startsWith('bench/') ? `import './${name}.js';` : bully;
const out = join(DIST, `${id}.html`);
console.log(out, await writePage(out, { contents, resolveDir: CREW }, { title: id }), 'KB');
