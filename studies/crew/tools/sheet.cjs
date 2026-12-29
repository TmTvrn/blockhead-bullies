// SIZE=1024 ROUGH=1 node studies/crew/tools/sheet.cjs <name> [out.jpg]   the picture for the board: cast/<name>/sheet.jpg, 1400 wide, under 400 KB.
//   Front, side, back · five moments of the first clip of REEL · Surrender. He and his effects are measured before every picture, so nothing is cut off (smoke and flying bits far away from him may be).
//   The moments are the wildest pose of the strike, one each of the wind-up and the recovery, then those that differ most from these; MOMENTS=.3,1.1,1.5,1.9,2.4 names the seconds yourself.
//   SIZE = paint sheet (1024 here unless you say more), ROUGH = plain paint, quick. The originals of saw, bomb and walker work by path (studies/bullies-v2/saw): dist/sheet-<name>-old.jpg.
//   The gray floor is only a shadow, so what is under it still shows: more than .3 m of that, unless CARD.digs names the part, gets a red line in the picture and one in the console. check.mjs says more.
// Builds its own page from the files as they are now, so nobody's dist/ is touched.
const fs = require('fs');
const path = require('path');
const { tempFolder, writePage } = require('../../tools/bundle.mjs');
const { launch, openPage, run, savePicture, stillQuery, urlOf } = require('../../tools/browser.mjs');
const { python } = require('../../tools/python.mjs');
const { CREW, DIST, folderOf } = require('./lib/crew.mjs');
const { helpers } = require('./lib/page/sheet.mjs');

const PICTURE = 466;
const LIMIT = process.env.LIMIT ?? 240; // seconds
const [asked, wanted] = process.argv.slice(2);
if (!asked) {
  console.log('node studies/crew/tools/sheet.cjs <name> [out.jpg]');
  process.exit(1);
}
const isPath = /[\\/]/.test(asked);
const folder = isPath ? path.resolve(asked) : folderOf(asked);
const original = /[\\/]bullies-v2[\\/](saw|bomb|walker)[\\/]?$/.test(path.resolve(asked));
const id = path.basename(folder);
const out = path.resolve(
  wanted ?? (original ? path.join(DIST, `sheet-${id}-old.jpg`) : path.join(folder, 'sheet.jpg')),
);
const has = (file) => fs.existsSync(path.join(folder, file));
if (!has('model.js')) {
  console.log(`no ${path.join(folder, 'model.js')} yet`);
  process.exit(1);
}

function source() {
  const from = (file) => JSON.stringify(path.join(folder, file));
  return `import { stage } from '../bullies-v2/bench/stage.js'; import { REEL as REELS, player } from '../bullies-v2/reel.js'; import { makeModel } from ${from('model.js')};
    ${has('acting.js') ? `import * as A from ${from('acting.js')};` : 'const A = {};'}
    stage({ name: '${id}', makeModel, makeActing: A.makeActing });
    window.CAST = { player, digs: A.CARD?.digs ?? [], REEL: ${original ? `REELS['${id}']` : 'A.REEL'} };`;
}

/** The page, ready for pictures. Gives up as soon as it breaks, instead of waiting for it. */
async function open(browser, file) {
  let broken = null;
  const page = await openPage(browser, urlOf(file, stillQuery(1024)), {
    width: PICTURE,
    height: PICTURE,
    kinds: ['error', 'warning', 'log'],
    tell: (text, kind) => {
      if (kind === 'ERR') broken ??= text;
      console.log(kind, text.slice(0, 300));
    },
    ready: null,
  });
  for (let i = 0; !(await page.$('body.ready')); i++) {
    if (broken) throw new Error('the page broke');
    if (i > 400) throw new Error('not ready after 100 seconds');
    await new Promise((done) => setTimeout(done, 250));
  }
  return page;
}

// Runs in the page, after `helpers`.
function pictures(moments) {
  const { sheet } = window;
  const list = [
    sheet.still(0, 0.08, 'front'),
    sheet.still(Math.PI / 2, 0.08, 'side'),
    sheet.still(Math.PI + 0.65, 0.2, 'back'),
  ];
  const [main] = sheet.clips;
  const sorry = sheet.clips.find((clip) => /surrender/i.test(clip));
  if (main) list.push(...sheet.film(main, moments ?? sheet.moments(main), 0.62, 0.12));
  if (sorry) list.push(...sheet.film(sorry, [sheet.length(sorry) * 0.3], 0.35, 0.08));
  return list;
}

run(async () => {
  const start = Date.now();
  setTimeout(() => {
    console.log(`still running after ${LIMIT} seconds: an endless loop? check.mjs names the clip`);
    process.exit(1);
  }, LIMIT * 1000).unref();
  const folder = tempFolder('sheet');
  const file = path.join(folder, 'page.html');
  await writePage(file, { contents: source(), resolveDir: CREW }, { logLevel: 'error' });
  const browser = await launch();
  const page = await open(browser, file);
  await page.evaluate(helpers);
  const pics = await page.evaluate(pictures, process.env.MOMENTS?.split(',').map(Number) ?? null);
  await browser.close();

  pics.forEach(({ url }, i) => savePicture(path.join(folder, `${i}.png`), url));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const words = JSON.stringify(pics.map(({ text, note }) => [text, note]));
  const said = python(path.join(__dirname, 'lib/sheet.py'), folder, out, PICTURE, words);
  console.log(said, `${Math.round((Date.now() - start) / 1000)} s`);
  for (const { text, note } of pics) if (note) console.log(`${text}: ${note}`);
  if (pics.length < 9) {
    const why = has('acting.js') ? 'REEL has no clips or no Surrender' : 'no acting.js yet';
    console.log(`only ${pics.length} of 9 pictures: ${why}`);
  }
});
