// node studies/crew/tools/dress.cjs [names...]      what it costs to dress each of them: a table in milliseconds. bench/dress.js explains the columns.
//   SIZE=1024 RAYS=48     as in the level        OUT=a.json   keep the numbers and fingerprints        SAME=a.json   compare: every map and two pictures of everybody must be the same to the last bit
//   MB = what the card holds for him in textures, hit MB = after his first blow, corners = MB in lists of corners (counted where it is ordered, not reckoned)
//   WHOLE=1   every map apart and fine, as it was at first        TEARS=1   the crew's way of being hurt        SHOTS=<dir>   pictures of each, near, far and hit
//   KIT=<another studies/>   the same bullies with that hero-v2, bullies-v2 and crew        SLICE=6   dress in bits        BUSY=1   (with SAME) all at once, in bits, while the page draws        TWIN=1   a second one of each, `like` the first        DROP=1   clears each away before the next, as the showroom does
const fs = require('fs');
const path = require('path');
const { tempFolder, writePage } = require('../../tools/bundle.mjs');
const { launch, openPage, run, savePicture, urlOf } = require('../../tools/browser.mjs');
const { CREW } = require('./lib/crew.mjs');

const { SIZE = 1024, RAYS = 48, OUT, SAME, WHOLE, TEARS, SHOTS, KIT, SLICE, BUSY, TWIN, DROP } = process.env;
const studies = path.resolve(KIT ?? path.join(CREW, '..'));
const asked = process.argv.slice(2);
const names = asked.length ? asked : ['saw', 'cobra', 'slinger', 'squeezer', 'guzzler', 'tunnel'];
const before = SAME ? JSON.parse(fs.readFileSync(SAME, 'utf8')) : null;

function source() {
  const from = (...file) => JSON.stringify(path.join(studies, ...file));
  const folderOf = (name) =>
    ['crew/cast', 'bullies-v2'].find((place) => fs.existsSync(path.join(studies, place, name, 'acting.js')));
  const imports = names.map((name, i) => {
    const folder = folderOf(name);
    return `import * as M${i} from ${from(folder, name, 'model.js')}; import * as A${i} from ${from(folder, name, 'acting.js')};`;
  });
  return `import { bench } from './bench/dress.js'; import { dress, rough } from ${from('bullies-v2/rig.js')}; import { freeBake } from ${from('bullies-v2/skin/bake.js')}; import { makeFx } from ${from('bullies-v2/fx/fx.js')};
    ${imports.join('\n')}
    bench({ dress, rough, makeFx, freeBake, whole: ${!!WHOLE}, tears: ${!!TEARS}, size: ${+SIZE}, rays: ${+RAYS},
      crew: { ${names.map((name, i) => `${JSON.stringify(name)}: { ...M${i}, ...A${i} }`).join(', ')} } });`;
}

// ---- the table: heading, field
const COLUMNS = [
  ['model', 'model'],
  ['unfold', 'unfold'],
  ['paint', 'paint'],
  ['acting', 'acting'],
  ['first', 'first'],
  ['= own', 'own'],
  ['wait', 'wait'],
  ['chip', 'chip'],
  ['links', 'links'],
  ['draws', 'draws'],
  ['MB', 'megabytes'],
  ['hit MB', 'hurt'],
  ['corners', 'corners'],
];
if (SLICE) COLUMNS.push(['longest', 'longest']);
const printLine = (first, cells) => console.log(first.padEnd(13), ...cells.map((cell) => String(cell).padStart(7)));
const printRow = (row) =>
  printLine(
    row.name,
    COLUMNS.map(([, field]) => Math.round(row[field])),
  );

function sumOf(rows) {
  const all = { name: 'all' };
  for (const field of Object.keys(rows[0])) {
    if (typeof rows[0][field] !== 'number') continue;
    const values = rows.map((row) => row[field]);
    all[field] = field === 'longest' ? Math.max(...values) : values.reduce((sum, x) => sum + x, 0);
  }
  return all;
}

/** Which of his maps and pictures are not those of the file SAME. undefined: he is not in it. */
function changes(name, look) {
  const old = before?.find((row) => row.name === name)?.look;
  return old && Object.keys(old).filter((key) => old[key] !== look[key]);
}

async function allAtOnce(page) {
  const { frames, longest } = await page.evaluate(([names, slice]) => go.busy(names, slice), [names, +(SLICE ?? 6)]);
  console.log('drawn', frames, 'times meanwhile, longest gap', Math.round(longest), 'ms');
  for (const name of names) {
    const look = await page.evaluate((name) => go.look(name), name);
    const changed = changes(name, look) ?? ['nothing to compare'];
    console.log(name, changed.length ? '! not the same: ' + changed.join(', ') : 'the same to the last bit');
  }
}

const VIEWS = {
  far: { far: 9 },
  play: { far: 16, size: 500 },
  near: { far: 3.2, high: 1.75 },
  nose: { far: 1.7, high: 1.6, yaw: 0.25 },
  side: { far: 2.4, high: 1.1, yaw: 1.9 },
  blow: { sore: 2 },
  blow2: { sore: 4.5 },
};
async function shoot(page, name) {
  for (const hit of ['', 'hit-']) {
    if (hit) await page.evaluate((name) => go.blows(name), name);
    for (const [view, how] of Object.entries(VIEWS)) {
      const picture = await page.evaluate(([name, how]) => go.shot(name, how), [name, how]);
      savePicture(path.join(SHOTS, `${name}-${hit}${view}.png`), picture);
    }
  }
  await page.evaluate((name) => go.all[name].damage.clear(), name);
}

async function oneByOne(page) {
  const rows = [];
  let different = 0;
  for (const name of names)
    for (const twin of TWIN ? [false, true] : [false]) {
      const how = { slice: +(SLICE ?? 0) || undefined, ...(twin && { like: name, as: `${name} 2` }) };
      const row = await page.evaluate(([name, how]) => go.one(name, how), [name, how]);
      printRow(row);
      if (OUT || before) {
        row.look = await page.evaluate((name) => go.look(name), row.name);
        const changed = changes(row.name, row.look) ?? [];
        if (changed.length) {
          different++;
          console.log('  ! not the same:', changed.join(', '));
        }
      }
      if (SHOTS) await shoot(page, row.name);
      rows.push(row);
      if (DROP && !twin) await page.evaluate((name) => go.drop(name), name);
    }
  printRow(sumOf(rows));
  if (before) console.log(different ? `${different} differ from ${SAME}` : `all the same as ${SAME}, to the last bit`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
}

run(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const file = path.join(tempFolder('dress'), 'page.html');
  await writePage(file, { contents: source(), resolveDir: CREW });
  const browser = await launch('--ignore-gpu-blocklist');
  const bad = new Set();
  const page = await openPage(browser, urlOf(file), {
    width: 420,
    height: 420,
    tell: (text) => bad.add(text),
    ready: 'window.go',
    wait: 300000,
  });
  printLine(
    'ms',
    COLUMNS.map(([heading]) => heading),
  );
  if (BUSY) await allAtOnce(page);
  else await oneByOne(page);
  for (const x of bad) console.log('!', x);
  await browser.close();
});
