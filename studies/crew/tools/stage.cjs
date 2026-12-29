// node studies/crew/tools/stage.cjs         eight bullies come into a level one after another (kit/stage.js): how long does the page stand still? bench/stage.js explains the numbers
//   READY=1   their bodies were built behind the loading picture        READY=paint   painted too        SIZE=1024 BUDGET=160 SLICE=4 EVERY=20        SHOTS=<dir>   pictures        STRIP=slinger:<joint>   one from plain to painted, who loses that tool first (needs SHOTS)        SAME=1   each against one who was dressed the old way        ONLY=cobra,saw        LISTS=<dir>   far lists from elsewhere
const fs = require('fs');
const path = require('path');
const { tempFolder, writePage } = require('../../tools/bundle.mjs');
const { launch, openPage, run, savePicture, urlOf } = require('../../tools/browser.mjs');
const { CREW } = require('./lib/crew.mjs');

const { READY, SIZE = 1024, BUDGET = 160, SLICE = 4, EVERY = 20, SHOTS, STRIP, SAME, ONLY, PLAIN } = process.env;
const names = ONLY?.split(',') ?? ['cobra', 'slinger', 'saw', 'squeezer', 'guzzler', 'walker', 'punchy', 'bomb'];
const lists = path.resolve(process.env.LISTS ?? path.join(CREW, 'far/lists'));

function source() {
  const list = (name, i) => {
    const file = path.join(lists, `${name}.js`);
    return fs.existsSync(file) ? `import L${i} from ${JSON.stringify(file)};` : `const L${i} = undefined;`;
  };
  const imports = names.map(
    (name, i) =>
      `import * as M${i} from './cast/${name}/model.js'; import * as A${i} from './cast/${name}/acting.js'; ${list(name, i)}`,
  );
  return `import { bench } from './bench/stage.js'; import { makeStage } from './kit/stage.js'; import { dress } from '../bullies-v2/rig.js'; import { makeFx } from '../bullies-v2/fx/fx.js';
    ${imports.join('\n')}
    bench({ makeStage, dress, makeFx, size: ${+SIZE}, budget: ${+BUDGET}, slice: ${+SLICE},
      crew: { ${names.map((name, i) => `${name}: { ...M${i}, ...A${i} }`)} }, lists: { ${names.map((name, i) => `${name}: L${i}`)} } });`;
}

const saveAs = (name, picture) => savePicture(path.join(SHOTS, `${name}.png`), picture);

async function arrive(page) {
  const seen = await page.evaluate((how) => go.arrive(how), {
    every: +EVERY,
    ready: READY === 'paint' ? 'paint' : !!READY,
  });
  if (SHOTS) saveAs('all', await page.evaluate(() => go.shot()));
  console.log(
    `longest work on one picture ${Math.round(seen.work)} ms (${seen.who})   longest wait for the chip ${Math.round(seen.wait)} ms   longest from picture to picture ${Math.round(seen.gap)} ms   ${seen.frames} pictures in ${seen.seconds.toFixed(1)} s`,
  );
  console.log('the longest ones:', seen.stages.join(' '), `  over 16 ms: ${seen.over16}`);
  const arrivals = Object.entries(seen.each).map(([name, when]) => `${name} ${when}`);
  console.log('arrival:', arrivals.join('  '));
  console.log('longest bit of each work:', seen.times);
  console.log(seen.looks.join('\n'));
  const { broken, ...report } = seen.report;
  console.log(
    JSON.stringify(report),
    `counted on the card: textures ${seen.textures.toFixed(0)} MB, corners ${seen.corners.toFixed(0)} MB`,
  );
  for (const x of broken) console.log('! broken:', x.join(': '));
}

/** Each against one who was dressed the old way, whole and after three blows. */
async function compare(page) {
  await page.evaluate(async () => {
    for (const body of go.cast.bodies) body.near = true;
    for (let i = 0; i < 3000 && go.cast.bodies.some((body) => body.look !== 'painted'); i++) {
      go.shot();
      await new Promise((done) => setTimeout(done));
    }
  });
  for (const name of names)
    for (const hits of [0, 3]) {
      const d = await page.evaluate(([name, hits]) => go.same(name, hits), [name, hits]);
      console.log(
        `${name} ${hits ? 'hit ' : ''}against the old way: mean ${d.mean.toFixed(3)}, over 8: ${(d.over * 100).toFixed(2)} %, most ${d.most}`,
      );
      if (!SHOTS) continue;
      saveAs(`${name}-${hits}-old`, d.u1);
      saveAs(`${name}-${hits}-new`, d.u2);
    }
}

run(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const file = path.join(tempFolder('stage'), 'page.html');
  await writePage(file, { contents: source(), resolveDir: CREW }, { minify: !PLAIN });
  const browser = await launch('--ignore-gpu-blocklist');
  const bad = new Set();
  const page = await openPage(browser, urlOf(file), {
    width: 500,
    height: 320,
    tell: (text) => bad.add(text),
    ready: 'window.go',
    wait: 560000,
  });
  const { ms } = await page.evaluate(() => go.start());
  console.log(`all programs built in ${Math.round(ms)} ms`);
  await arrive(page);
  if (STRIP) {
    const [name, tool] = STRIP.split(':');
    const strip = await page.evaluate(([name, tool]) => go.strip(name, tool), [name, tool]);
    for (const [look, picture] of strip) saveAs(`strip-${name}-${look}`, picture);
  }
  if (SAME) await compare(page);
  for (const x of bad) console.log('!', x);
  await browser.close();
});
