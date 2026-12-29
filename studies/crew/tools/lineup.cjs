// The family line-up: every finished bully beside saw, bomb and walker, at rest, at TRUE relative scale: one light, one camera, one picture each, pasted together.
//   node studies/crew/tools/lineup.cjs shoot <name> ...    one picture per bully -> $SHOTS (default: <tmp>/crew-lineup)/<name>.png + .json. One browser. SIZE=512 paint sheet, YAW=.55, PITCH=.1 (.47 = from as high as the play camera), ROUGH=1 plain paint
//   node studies/crew/tools/lineup.cjs paste               -> reviews/lineup-1.jpg ... (8 a row, names and height), lineup-black.jpg (outlines), lineup-small.jpg (as big as in the game)
//   ORDER=a,b,c node ... paste                       in this order; without it: saw, bomb, walker, then by name. LATE=d,e: those check.mjs does not pass yet go on a board of their own, lineup-not-passing.jpg, and last on the other two
//   ONLY=lineup-high.jpg node ... paste              only the small board, under that name (for SHOTS made with PITCH=.47: what the play camera sees)
// The camera is square on and far away with a long lens, so that a bully at the edge is as big as one in the middle. Nothing of anybody else is touched.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { tempFolder, writePage } = require('../../tools/bundle.mjs');
const { launch, openPage, run, savePicture, stillQuery, urlOf } = require('../../tools/browser.mjs');
const { python } = require('../../tools/python.mjs');
const { CREW, ORIGINALS } = require('./lib/crew.mjs');
const { portrait } = require('./lib/page/lineup.mjs');

const SHOTS = process.env.SHOTS ?? path.join(os.tmpdir(), 'crew-lineup');
const WIDTH = 780;
const HEIGHT = 720;
const PIXELS_PER_METRE = 110;
const FOOT = 90; // pixels from the lower edge to the floor
const YAW = +(process.env.YAW ?? 0.55);
const PITCH = +(process.env.PITCH ?? 0.1);

async function shoot(names) {
  const browser = await launch();
  for (const name of names) {
    try {
      await shootOne(browser, name);
    } catch (e) {
      console.log(name, 'no picture:', e.message.slice(0, 200));
    }
  }
  await browser.close();
}

async function shootOne(browser, name) {
  const start = Date.now();
  const contents = `import { stage } from '../bullies-v2/bench/stage.js'; import { makeModel } from './cast/${name}/model.js'; import { makeActing } from './cast/${name}/acting.js'; stage({ name: '${name}', makeModel, makeActing });`;
  const file = path.join(tempFolder('lineup'), 'page.html');
  await writePage(file, { contents, resolveDir: CREW });
  const page = await openPage(browser, urlOf(file, stillQuery(512)), {
    width: WIDTH,
    height: HEIGHT,
    kinds: [],
    tell: (text) => console.log(name, 'ERR', text),
  });
  const { color, outline, high, wide, deep } = await page.evaluate(portrait, [
    YAW,
    HEIGHT,
    PIXELS_PER_METRE,
    FOOT,
    PITCH,
  ]);
  await page.close();
  savePicture(path.join(SHOTS, `${name}.png`), color);
  savePicture(path.join(SHOTS, `${name}-black.png`), outline);
  fs.writeFileSync(path.join(SHOTS, `${name}.json`), JSON.stringify({ high, wide, deep }));
  const seconds = Math.round((Date.now() - start) / 1000);
  console.log(name, high.toFixed(2), 'm high', wide.toFixed(2), 'wide', seconds, 's');
}

function paste() {
  const have = fs
    .readdirSync(SHOTS)
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -5));
  const { ORDER, LATE = '' } = process.env;
  const order = ORDER ?? [...ORIGINALS, ...have.filter((name) => !ORIGINALS.includes(name)).sort()].join();
  const out = path.join(CREW, 'reviews');
  console.log(python(path.join(__dirname, 'lib/lineup.py'), SHOTS, out, order, PIXELS_PER_METRE, FOOT, LATE));
}

const [job, ...names] = process.argv.slice(2);
fs.mkdirSync(SHOTS, { recursive: true });
if (job === 'shoot') run(() => shoot(names));
else if (job === 'paste') paste();
else console.log('node studies/crew/tools/lineup.cjs shoot <name> ... | paste');
