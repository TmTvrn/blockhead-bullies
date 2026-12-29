// node studies/crew/tools/fights.cjs <name...> [out.jpg]     one whole fight in one page: kit/fight.js decides, kit/burst.js throws. The strip goes to dist/fights-<name>.jpg, the findings to the console and dist/fights-<name>.json.
//   Every mount is hit until its tool flies · he attacks with what is left · Surrender · reset, Helps · reset · six blows on the face, he bursts · reset, and the first picture again.
//   Reach: at every quarter second of standing and of his first two clips a fist comes from the front, the corners and the sides, between .8 and 5 units above the floor (hero of 4 units, with a jump), and
//   THE RULE (PLAN.md): every mount is open to a fist at least 30 % of that time, or once for 1.5 s without a break after his main attack (first clip, from the end of the strike). Who fails gets "hard to reach".
//   stops at the first thing it meets. What fight.js says then counts. SIZE = paint sheet (1024), ROUGH = plain paint.
//   FIRST=1 begins with the second mount (then 0).
//   TRY='{"0":{"tool":["armL","handL"]},"1":null}' tries other values for a mount (null: without it) and leaves the bully's files alone. Give it an [out.jpg] of its own.
//   Several names are played one after the other, each into its own dist/fights-<name>.jpg; [out.jpg] goes with one name only.
const fs = require('fs');
const path = require('path');
const { tempFolder, writePage } = require('../../tools/bundle.mjs');
const { launch, openPage, run, savePicture, stillQuery, urlOf } = require('../../tools/browser.mjs');
const { python } = require('../../tools/python.mjs');
const { CREW, DIST, folderOf } = require('./lib/crew.mjs');
const { fightTwice } = require('./lib/page/fights.mjs');

const PICTURE = 300;
const { FIRST, TRY, LIMIT = 170 } = process.env;
const asked = process.argv.slice(2);
const picture = /\.jpe?g$/i.test(asked.at(-1) ?? '') ? asked.pop() : null;
const isBully = (name) => fs.existsSync(path.join(folderOf(name), 'acting.js'));
if (!asked.length || !asked.every(isBully) || (picture && asked.length > 1)) {
  console.log('node studies/crew/tools/fights.cjs <name...> [out.jpg]     [out.jpg] with one name only');
  process.exit(1);
}

const sourceOf = (
  name,
) => `import { stage } from '../bullies-v2/bench/stage.js'; import { player } from '../bullies-v2/reel.js';
  import { makeFight, fallTimes } from './kit/fight.js'; import { makeBurst } from './kit/burst.js';
  import { makeModel } from './cast/${name}/model.js'; import * as A from './cast/${name}/acting.js';
  stage({ name: '${name}', makeModel, makeActing: A.makeActing });
  window.CAST = { name: '${name}', player, makeFight, fallTimes, makeBurst, REEL: A.REEL, CARD: A.CARD ?? {} };`;

const percent = (share) => Math.round(share * 100);

function reachOf(m) {
  const opening = `longest opening after the attack ${m.open.toFixed(2)} s`;
  const verdict = m.ok ? '' : ' -> HARD TO REACH (rule: 30 % in all, or 1.5 s after the attack)';
  const behind = m.any < 0.5 ? `· behind ${m.wall.map((x) => x.join(' ')).join(', ')}` : '';
  return `   ${m.mount} r ${m.r}, y ${m.y.join('–')}: standing ${percent(m.standing)} %, in all ${percent(m.any)} %, ${opening}${verdict} (front ${percent(m.front)}, side ${percent(m.side)}) ${behind}`;
}

async function fight(name, out) {
  const start = Date.now();
  const late = setTimeout(() => {
    console.log(`${name}: too slow`);
    process.exit(1);
  }, LIMIT * 1000);
  const folder = tempFolder('fights');
  const file = path.join(folder, 'page.html');
  await writePage(file, { contents: sourceOf(name), resolveDir: CREW });
  const browser = await launch();
  const errors = new Set();
  const page = await openPage(browser, urlOf(file, stillQuery(1024)), {
    width: PICTURE,
    height: PICTURE,
    tell: (text) => errors.add(text.slice(0, 200)),
    setup: async (page) => {
      if (FIRST) await page.addInitScript(`window.FIRST = ${+FIRST}`);
      if (TRY) await page.addInitScript(`window.TRY = ${JSON.stringify(JSON.parse(TRY))}`);
    },
  });
  const { cells, ...found } = await page.evaluate(fightTwice);
  await browser.close();
  clearTimeout(late);
  found.errors = [...errors];

  cells.forEach(({ url }, i) => savePicture(path.join(folder, `${i}.png`), url));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out.replace(/\.\w+$/, '.json'), JSON.stringify(found, null, 1));
  const words = JSON.stringify(cells.map(({ text }) => text));
  python(path.join(__dirname, 'lib/fights.py'), folder, out, PICTURE, words);
  const complaints = [...found.bad, ...found.errors];
  const back = `back ${found.back.toFixed(2)} / ${found.last.toFixed(2)} % (noise ${found.noise.toFixed(2)})`;
  const seconds = Math.round((Date.now() - start) / 1000);
  console.log(
    `== ${name}  ${complaints.length ? 'BROKEN' : 'works'}  ${found.pieces.length} pieces · ${back} · ${seconds} s`,
  );
  for (const complaint of complaints) console.log('  !', complaint);
  for (const note of found.notes) console.log('   ', note);
  for (const mount of found.reach) console.log(reachOf(mount));
}
run(async () => {
  for (const name of asked) await fight(name, path.resolve(picture ?? path.join(DIST, `fights-${name}.jpg`)));
});
