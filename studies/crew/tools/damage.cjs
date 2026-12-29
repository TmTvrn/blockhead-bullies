// How each bully looks beaten up: the real blows of kit/fight.js with the dents bench/fight-mode.js makes, and the pieces of kit/burst.js. Five pictures of each:
//   fresh · three blows (body, body, face) · one tool lost · all tools lost, given up · his face one blow before he bursts
//   node studies/crew/tools/damage.cjs shoot <name> ...    -> $SHOTS (default <tmp>/crew-damage)/<name>-0.png ... -4.png, -face.png (the last face from the front), -gone0.png ... (his broken places, close) + .json. SIZE=1024 paint sheet, YAW=.55, BURST=1 also -burst.png, .6 s after the last blow, COST=1 time it, OLD=1 the gray dents of before
//   node studies/crew/tools/damage.cjs paste <out.jpg> <name> ...    one row each    (small: SMALL=1, 40 pixels a metre, as far as the play camera)
const fs = require('fs');
const os = require('os');
const path = require('path');
const { tempFolder, writePage } = require('../../tools/bundle.mjs');
const { launch, openPage, run, savePicture, urlOf } = require('../../tools/browser.mjs');
const { python } = require('../../tools/python.mjs');
const { CREW } = require('./lib/crew.mjs');
const { beatUp } = require('./lib/page/damage.mjs');

const { SHOTS = path.join(os.tmpdir(), 'crew-damage'), SIZE = 1024, SMALL = '0' } = process.env;
const YAW = +(process.env.YAW ?? 0.55);
const BURST = !!process.env.BURST;
const COST = !!process.env.COST;
const PICTURE = 640;

async function shoot(names) {
  const browser = await launch();
  for (const name of names) {
    try {
      await shootOne(browser, name);
    } catch (e) {
      console.log(name, 'no picture:', e.message.slice(0, 300));
    }
  }
  await browser.close();
}

async function shootOne(browser, name) {
  const start = Date.now();
  const contents = `import { stage } from '../bullies-v2/bench/stage.js'; import { makeModel } from './cast/${name}/model.js'; import { makeActing, REEL } from './cast/${name}/acting.js';
    import { makeFight } from './kit/fight.js'; import { TEARS } from './kit/tears.js'; import { makeBurst } from './kit/burst.js';
    Object.assign(window, { REEL, makeFight, makeBurst });
    stage({ name: '${name}', makeModel, makeActing, tears: ${!process.env.OLD} && TEARS });`;
  const file = path.join(tempFolder('damage'), 'page.html');
  await writePage(file, { contents, resolveDir: CREW });
  const page = await openPage(browser, urlOf(file, `?still&size=${SIZE}`), {
    width: PICTURE,
    height: PICTURE,
    kinds: [],
    tell: (text) => console.log(name, 'ERR', text),
  });
  const { shots, px, log } = await page.evaluate(beatUp, [YAW, PICTURE, BURST, COST]);
  await page.close();
  shots.forEach((shot, i) => savePicture(path.join(SHOTS, `${name}-${called(i, shots.length)}.png`), shot));
  fs.writeFileSync(path.join(SHOTS, `${name}.json`), JSON.stringify({ px, log }));
  console.log(name, log.join(' · '), `${Math.round((Date.now() - start) / 1000)} s`);
}

function called(i, count) {
  if (i < 5) return i;
  if (i === 5) return 'face';
  return BURST && i === count - 1 ? 'burst' : `gone${i - 6}`;
}

const [job, ...names] = process.argv.slice(2);
fs.mkdirSync(SHOTS, { recursive: true });
if (job === 'shoot') run(() => shoot(names));
else if (job === 'paste') console.log(python(path.join(__dirname, 'lib/damage.py'), SHOTS, SMALL, ...names));
else console.log('node studies/crew/tools/damage.cjs shoot <name> ... | paste <out.jpg> <name> ...');
