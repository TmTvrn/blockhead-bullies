// node studies/crew/tools/film.cjs <bully> out.jpg far,yaw,y,pitch 'Clip@from-to/fps' ...   filmstrips of whole clips, seams between phases included, in one picture.
//   far 0 = the distance of his card. Example: node studies/crew/tools/film.cjs punchy /tmp/p.jpg 0,.65,2.5,.12 'Big punch!@2-4/12' 'Knocked out/8'
//   S = size of one picture (190), COLS = pictures per row (9). Rough paint. Builds from the files as they are now. Past the end of Knocked out it films one second more.
const path = require('path');
const { tempFolder, writePage } = require('../../tools/bundle.mjs');
const { launch, openPage, run, savePicture, urlOf } = require('../../tools/browser.mjs');
const { CREW } = require('./lib/crew.mjs');
const { filmstrips } = require('./lib/page/film.mjs');

run(async () => {
  const [name, out, view, ...clips] = process.argv.slice(2);
  const size = +(process.env.S || 190);
  const contents = `import { stage } from '../bullies-v2/bench/stage.js'; import { REEL as REELS } from '../bullies-v2/reel.js';
    import { makeModel } from './cast/${name}/model.js'; import * as A from './cast/${name}/acting.js';
    stage({ name: '${name}', makeModel, makeActing: A.makeActing }); window.CAST = { REEL: A.REEL ?? REELS['${name}'], CARD: A.CARD };`;
  const file = path.join(tempFolder('film'), 'page.html');
  await writePage(file, { contents, resolveDir: CREW });
  const browser = await launch();
  const page = await openPage(browser, urlOf(file, '?still&rough'), { width: size, height: size, kinds: [] });
  savePicture(out, await page.evaluate(filmstrips, [view, clips, size, +(process.env.COLS || 9)]));
  await browser.close();
});
