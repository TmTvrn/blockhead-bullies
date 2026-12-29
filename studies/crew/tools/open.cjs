// node studies/crew/tools/open.cjs out.png [names...]      shut beside open, as his mounts look in the game: the arena's lens (42 degrees), a 1080 picture, FAR metres away (14). Each row: shut, the flash as it opens, open, the glint half way.
//   It also says for every mount how many points of that picture change by 40 of 255 or more in brightness between shut and open, from the front and from the best of seven sides: under 250 is hard to see.
//   CUT = size of the piece cut out of that picture, in its own pixels (300); ZOOM = how much bigger it is shown (1); SIZE = his paint (1024); AT = where in his longest opening, 0..1 (.5); PLAN=1 pictures of the glint only, eight in a row
const fs = require('fs');
const path = require('path');
const { tempFolder, writePage } = require('../../tools/bundle.mjs');
const { launch, openPage, run, savePicture, urlOf } = require('../../tools/browser.mjs');
const { CREW } = require('./lib/crew.mjs');
const { shutAndOpen } = require('./lib/page/open.mjs');

const { FAR = 14, CUT = 300, ZOOM = 1, SIZE = 1024, PLAN, AT = 0.5 } = process.env;
const [out, ...asked] = process.argv.slice(2);
const names = asked.length ? asked : ['saw', 'bomb', 'walker', 'punchy', 'cobra', 'tuba'];
const facts = JSON.parse(fs.readFileSync(path.join(CREW, 'crew.json'), 'utf8')).bullies;

const source = `import * as T from 'three'; import { makeRoom } from '../hero-v2/room.js'; import { dress } from '../bullies-v2/rig.js';
  import { player } from '../bullies-v2/reel.js'; import { makeFx } from '../bullies-v2/fx/fx.js';
  import { makeFight } from './kit/fight.js'; import { TEARS } from './kit/tears.js'; import { makeShut } from './kit/open.js';
  ${names.map((name, i) => `import { makeModel as m${i} } from './cast/${name}/model.js'; import * as a${i} from './cast/${name}/acting.js';`).join('')}
  window.X = { T, makeRoom, dress, player, makeFx, makeFight, makeShut, TEARS,
    crew: { ${names.map((name, i) => `${JSON.stringify(name)}: { makeModel: m${i}, ...a${i} }`).join(',')} } };`;

run(async () => {
  const file = path.join(tempFolder('open'), 'page.html');
  await writePage(file, { contents: source, resolveDir: CREW });
  const browser = await launch('--ignore-gpu-blocklist');
  const page = await openPage(browser, urlOf(file), { width: 400, height: 300, kinds: ['error'], ready: 'window.X' });
  const [picture, said] = await page.evaluate(shutAndOpen, [names, facts, +FAR, +CUT, +ZOOM, +SIZE, !!PLAN, +AT]);
  savePicture(out, picture);
  console.log(said);
  await browser.close();
});
