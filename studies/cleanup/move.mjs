// node studies/cleanup/move.mjs [repo root] [--check] [--no-briefs] [--dirty]
// The one moving commit (CLEANUP.md, section 1, lists A to D). First works out everything in memory and looks for every line it expects; one missing line and it stops, nothing touched.
//   --check       only that, writes nothing            --no-briefs   leaves ROSTER.md and REDESIGN.md where they are            --dirty   run although studies/ has uncommitted work (it goes along)
// Moves with `git mv`, so everything is staged afterwards. It commits nothing. Needs game/node_modules (for espree). Run it before format.mjs.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const root = resolve(args.find((a) => !a.startsWith('--')) ?? fileURLToPath(new URL('../..', import.meta.url)));
const opts = new Set(args);
const espree = createRequire(join(root, 'game/package.json'))('espree');
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const faults = [];
const fault = (t) => faults.push(t);

// ---- what goes where
const OLD = ['clay-valley', 'hero', 'common', 'valley', 'canyon', 'fortress', 'lab'];
const TOOLS = ['arena.mjs', 'check.mjs', 'cost.mjs', 'facts.mjs', 'noise.mjs', 'showroom.mjs', 'still.mjs', 'damage.cjs', 'dress.cjs', 'fights.cjs', 'film.cjs', 'lineup.cjs', 'open.cjs', 'sheet.cjs', 'stage.cjs', 'views.cjs'];
const S = 'studies/';
const FILES = new Map([
  ['hero/solid.js', 'shared/solid.js'],
  ['hero/shade.js', 'shared/shade.js'],
  ['valley/shapes.js', 'shared/shapes.js'],
  ['canyon/place.js', 'car-canyon/draft/place.js'],
  ['canyon/track-path.js', 'car-canyon/draft/track-path.js'],
  ['BRIEF.md', 'archive/BRIEF.md'],
  ['shot.cjs', 'archive/shot.cjs'],
  ['overview.jpg', 'archive/overview.jpg'],
  ...TOOLS.map((f) => [`crew/${f}`, `crew/tools/${f}`]),
  ['crew/showroom.html', 'crew/bench/showroom.html'],
  ['crew/kit/noise.js', 'crew/noise/ear.js'],
  ...(opts.has('--no-briefs') ? [] : [['crew/ROSTER.md', 'crew/briefs/CONCEPTS.md'], ['crew/REDESIGN.md', 'crew/briefs/REDESIGN.md']]),
  ...['fights', 'nan', 'wear', 'family'].map((f) => [`crew/reviews/${f}.md`, `archive/crew/reviews/${f}.md`]),
].map(([a, b]) => [S + a, S + b])); // prettier-ignore
const STUBS = [...FILES].filter(([a]) => OLD.some((o) => a.startsWith(`${S}${o}/`))).map(([a, b]) => [a.replace(S, `${S}archive/`), b]);
const tracked = git('ls-files').split('\n').filter(Boolean);
const have = new Set(tracked);
const folderOf = (f) => OLD.find((o) => f.startsWith(`${S}${o}/`));
const to = (f) => FILES.get(f) ?? (folderOf(f) ? f.replace(S, `${S}archive/`) : f);

if (existsSync(join(root, S, 'archive'))) fault('studies/archive is there already: has it run before?');
for (const f of FILES.keys()) if (!have.has(f)) fault(`missing: ${f}`);
for (const o of OLD) if (!tracked.some((f) => f.startsWith(`${S}${o}/`))) fault(`missing: studies/${o}/`);
for (const f of ['shared/edges.js', 'shared/noise.js']) if (!have.has(S + f)) fault(`missing: ${S}${f} (P2 must be committed first)`);
for (const f of ['hero/build.mjs', 'valley/build.mjs']) if (have.has(S + f)) fault(`${S}${f} is still there (P2)`);
for (const f of tracked) if (to(f) !== f && have.has(to(f))) fault(`${to(f)} is taken`);
const dirty = git('status', '--porcelain', '--', 'studies', ':!studies/cleanup').trim();
if (dirty && !opts.has('--dirty') && !opts.has('--check')) fault(`uncommitted work in studies/:\n${dirty}`);
if (faults.length) stop();

// ---- texts, by their old names
const texts = new Map();
const text = (f) => {
  if (!texts.has(f)) texts.set(f, readFileSync(join(root, f), 'utf8'));
  return texts.get(f);
};
// `n` times exactly, or it is a fault.
function swap(f, a, b, n = 1) {
  f = S + f;
  if (!have.has(f)) return fault(`missing: ${f}`);
  const t = text(f);
  const found = t.split(a).length - 1;
  if (found !== n) return fault(`${f}: expected ${n} times, found ${found}: ${a.slice(0, 100)}`);
  texts.set(f, t.replaceAll(a, () => b));
}
function each(f, re, b, atLeast = 1) {
  const t = text(f);
  const found = [...t.matchAll(re)].length;
  if (found < atLeast) return fault(`${f}: expected at least ${atLeast} times, found ${found}: ${re}`);
  if (found) texts.set(f, t.replace(re, b));
}
const living = tracked.filter((f) => existsSync(join(root, f)) && !f.startsWith(`${S}cleanup/`));
const CODE = living.filter((f) => f.startsWith(S) && /\.(js|mjs|cjs)$/.test(f));
const DOCS = living.filter((f) => f.endsWith('.md') && !/^(prompts|kits)\//.test(f) && f !== `${S}CLEANUP.md`);

// ---- names in code (tokens, not words in comments): the crew tools get CREW, the crew folder
const parse = (f, t, extra) => espree.parse(t, { ecmaVersion: 'latest', sourceType: f.endsWith('.cjs') ? 'commonjs' : 'module', range: true, ...extra });
function name(f, from, too) {
  const l = parse(f, text(f), { tokens: true }).tokens.filter((k) => k.type === 'Identifier' && k.value === from);
  let t = text(f);
  for (const k of l.reverse()) t = t.slice(0, k.range[0]) + too + t.slice(k.range[1]);
  texts.set(f, t);
  return l.length;
}

// ---- 1. imports. A file in the archive goes on asking at the old place, where a one-line file hands it on
const relative = (f, target) => {
  const r = posix.relative(posix.dirname(f), target);
  return r.startsWith('.') ? r : `./${r}`;
};
function imports(f, t) {
  const l = [];
  const see = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(see);
    const s = /^(Import|ExportNamed|ExportAll)/.test(n.type) ? n.source : n.type === 'CallExpression' && n.callee.name === 'require' ? n.arguments[0] : null;
    if (s?.type === 'Literal' && /^\.\.?\//.test(s.value)) l.push(s);
    for (const k in n) if (k !== 'range' && typeof n[k] === 'object') see(n[k]);
  };
  see(parse(f, t));
  return l;
}
let redirected = 0;
for (const f of CODE) {
  let l;
  try { l = imports(f, text(f)); } catch (e) { fault(`${f}: cannot be read: ${e.message}`); continue; } // prettier-ignore
  let t = text(f);
  for (const s of l.sort((a, b) => b.range[0] - a.range[0])) {
    const old = posix.join(posix.dirname(f), s.value);
    if (!existsSync(join(root, old))) { console.log(`note: ${f} asks for ${s.value}, which is not there today either`); continue; } // prettier-ignore
    const stub = folderOf(f) && !FILES.has(f) && STUBS.some(([a]) => a === old.replace(S, `${S}archive/`));
    const want = relative(to(f), stub ? old.replace(S, `${S}archive/`) : to(old));
    if (want === s.value || posix.join(posix.dirname(to(f)), s.value) === posix.join(posix.dirname(to(f)), want)) continue;
    t = `${t.slice(0, s.range[0])}'${want}'${t.slice(s.range[1])}`;
    redirected++;
  }
  texts.set(f, t);
}

// ---- 2. links in documents
let links = 0;
for (const f of DOCS) {
  const t = text(f).replace(/\]\(([^)\s#]+)(#[^)]*)?\)/g, (all, link, hash = '') => {
    if (/^[a-z]+:|^\//i.test(link)) return all;
    const old = posix.join(posix.dirname(f), link).replace(/\/$/, '');
    if (!existsSync(join(root, old))) return all;
    const moved = OLD.includes(old.replace(S, '')) ? old.replace(S, `${S}archive/`) : to(old);
    if (moved === old && to(f) === f) return all;
    const want = posix.relative(posix.dirname(to(f)), moved);
    if (want === link) return all;
    links++;
    return `](${want}${hash})`;
  });
  texts.set(f, t);
}

// ---- 3. list A: the archive
swap('common/build.mjs', "game = join(here, '../../game')", "game = join(here, '../../../game')");
swap('clay-valley/build.mjs', "const game = join(here, '../../game');", "const game = join(here, '../../../game');");
swap('hero/prepare.py', "SRC = HERE.parent.parent / 'assets", "SRC = HERE.parent.parent.parent / 'assets");
swap('valley/prepare.py', "SRC = HERE.parent.parent / 'assets", "SRC = HERE.parent.parent.parent / 'assets");
swap('valley/compare.py', "(HERE.parent.parent / 'assets", "(HERE.parent.parent.parent / 'assets");
const OLDNAMES = new RegExp(`studies/(${OLD.join('|')})\\b(?!-)`, 'g');
for (const f of living.filter((f) => (folderOf(f) || f === `${S}BRIEF.md`) && /\.(js|mjs|cjs|py|md|html)$/.test(f))) each(f, OLDNAMES, 'studies/archive/$1', 0);
for (const f of ['shot.cjs', 'BRIEF.md', 'lab/README.md']) each(S + f, /studies\/shot\.cjs/g, 'studies/archive/shot.cjs');
swap('wind-up/layout.js', '(../valley/place.js)', '(../archive/valley/place.js)');
swap('car-canyon/layout.js', '(../canyon/place.js, ../canyon/track-path.js)', '(draft/place.js, draft/track-path.js)');
swap('car-canyon/README.md', 'the rough draft in `studies/canyon/`', 'the rough draft in `studies/archive/canyon/` (its camera and its road are in `draft/`)');
swap('bullies-v2/kit/solid.js', 'after studies/valley/shapes.js', 'after studies/shared/shapes.js');

// ---- list B: documents (links are done above)
swap('PIPELINE.md', 'node studies/common/build.mjs <stage>', 'node studies/archive/common/build.mjs <stage>');
swap('PIPELINE.md', 'node studies/shot.cjs <stage>', 'node studies/archive/shot.cjs <stage>');
swap('PIPELINE.md', 'belongs in `studies/common`', 'belongs in `studies/shared`');
each('assets/requests/pbr-8k/HANDOFF-LOCAL.md', /`studies\/overview\.jpg`/g, '`studies/archive/overview.jpg`');
for (const n of ['saw', 'bomb', 'walker']) {
  const f = `${S}bullies-v2/audit/${n}.md`;
  each(f, /^(# .*\n)/g, '$1\nOld studies are now under `studies/archive/`.\n');
}

// ---- list C: crew tools
const HERE = "here = fileURLToPath(new URL('.', import.meta.url))";
for (const n of TOOLS) {
  const f = `${S}crew/${n}`;
  if (n === 'film.cjs') { swap('crew/film.cjs', "R=path.join(__dirname,'../..')", "R=path.join(__dirname,'../../..')"); continue; } // prettier-ignore
  if (n.endsWith('.mjs')) {
    swap(`crew/${n}`, HERE, "here = fileURLToPath(new URL('..', import.meta.url))");
    if (name(f, 'here', 'CREW') < 2) fault(`${f}: \`here\` is not used as expected`);
  } else {
    if (name(f, '__dirname', 'CREW') < 1) fault(`${f}: no __dirname`);
    swap(`crew/${n}`, "path = require('path')", "path = require('path'), CREW = path.join(__dirname, '..')");
  }
}
swap('crew/facts.mjs', "[join(CREW, 'check.mjs'), n]", "[join(CREW, 'tools/check.mjs'), n]");
swap('crew/arena/facts.mjs', "[join(crew, 'facts.mjs'), n]", "[join(crew, 'tools/facts.mjs'), n]");
swap('crew/arena/facts.mjs', 'measured now by ../facts.mjs', 'measured now by ../tools/facts.mjs');
swap('crew/showroom.mjs', "readFileSync(join(CREW, 'showroom.html')", "readFileSync(join(CREW, 'bench/showroom.html')");
const COMMAND = new RegExp(`studies/crew/(${TOOLS.join('|').replaceAll('.', '\\.')})`, 'g');
const archived = (f) => to(f).startsWith(`${S}archive/`);
for (const f of living.filter((f) => f.startsWith(`${S}crew/`) && /\.(js|mjs|cjs|md|json|html)$/.test(f) && !archived(f))) each(f, COMMAND, 'studies/crew/tools/$1', 0);
for (const [f, n] of [['CREW.md', 1], ['crew.json', 1], ['facts.mjs', 5], ['reviews/still.md', 1], ['still.mjs', 3], ['PLAN.md', 2]]) {
  const found = text(`${S}crew/${f}`).split('studies/crew/tools/').length - 1;
  if (found < n) fault(`${S}crew/${f}: only ${found} command names of ${n}`);
}
swap('crew/PLAN.md', 'with `film.cjs`', 'with `tools/film.cjs`');
swap('crew/PLAN.md', 'Run it with `check.mjs`', 'Run it with `tools/check.mjs`');
swap('crew/PLAN.md', 'ROUGH=1 node views.cjs', 'ROUGH=1 node tools/views.cjs');
swap('crew/reviews/cost.md', '`node cost.mjs', '`node ../tools/cost.mjs', 2);
swap('crew/reviews/damage.md', '`node ../damage.cjs`', '`node ../tools/damage.cjs`');
swap('crew/reviews/family-2.md', '`../lineup.cjs`', '`../tools/lineup.cjs`');
swap('crew/reviews/family-2.md', 'is in `wear.md`', 'is in `studies/archive/crew/reviews/wear.md`');
swap('crew/bench/dress.js', 'Opened by dress.cjs', 'Opened by tools/dress.cjs');
swap('crew/bench/showroom.js', 'Built by showroom.mjs', 'Built by tools/showroom.mjs');
swap('crew/bench/stage.js', 'Opened by stage.cjs', 'Opened by tools/stage.cjs');
swap('crew/kit/weld.js', 'Under node (check.mjs, tests)', 'Under node (tools/check.mjs, tests)');
swap('crew/arena/rules.js', '(made by facts.mjs)', '(made by tools/facts.mjs)');
swap('crew/arena/shot.cjs', 'run arena.mjs first', 'run tools/arena.mjs first');

// ---- list D: the noises
swap('crew/noise.mjs', "from './kit/noise.js'", "from './noise/ear.js'");
swap('crew/noise.mjs', 'the ear of kit/noise.js', 'noise/ear.js');
swap('crew/noise/board.mjs', "from './kit/noise.js'", "from './noise/ear.js'");
swap('crew/noise/board.mjs', '`node noise.mjs --board`', '`node tools/noise.mjs --board`');
swap('crew/noise/board.mjs', 'run showroom.mjs first', 'run tools/showroom.mjs first');
swap('crew/noise/voices.js', 'common rules of kit/noise.js', 'common rules of ear.js');
swap('crew/noise/bake.js', 'stands in kit/noise.js', 'stands in ear.js');
if (!opts.has('--no-briefs')) swap('crew/LANES.md', '[ROSTER.md](', '[CONCEPTS.md](');

// ---- the checkout for others
swap('goo-room/tool.mjs', "'studies/shared', ", "'studies/shared', 'studies/tools', ");

const stubs = STUBS.map(([at, target]) => {
  const old = [...FILES].find(([, b]) => b === target)[0];
  if (/^export default/m.test(text(old))) fault(`${old} has a default export: \`export *\` does not hand it on`);
  return [at, `export * from '${relative(at, target)}';\n`];
});

// ---- does every import find its file where it will be?
const after = new Set([...living.map(to), ...stubs.map(([a]) => a)]);
const broken = [];
for (const f of CODE) for (const s of imports(f, text(f))) { const t = posix.join(posix.dirname(to(f)), s.value); if (!after.has(t) && !existsSync(join(root, t))) broken.push(`${to(f)} -> ${s.value}`); } // prettier-ignore
const notes = broken.filter((b) => !/goo-room\/parts|wind-up\/parts/.test(b));
for (const b of notes) fault(`import finds nothing: ${b}`);
if (faults.length) stop();
function stop() {
  console.error(`STOPPED, nothing touched. ${faults.length} ${faults.length === 1 ? 'thing is' : 'things are'} not as expected:\n${faults.map((f) => `  ${f}`).join('\n')}`);
  process.exit(1);
}

// ---- what still says an old name (told, not changed)
const left = [];
const RESTS = new RegExp(`studies/(${OLD.join('|')})\\b(?!-)|studies/crew/(${TOOLS.join('|').replaceAll('.', '\\.')})|kit/noise\\.js|crew/ROSTER|studies/(shot\\.cjs|overview\\.jpg|BRIEF\\.md)`);
for (const f of living.filter((f) => /\.(js|mjs|cjs|md|json|yml|py|html)$/.test(f) && !/^(prompts|kits)\//.test(f) && f !== `${S}CLEANUP.md` && !archived(f))) text(f).split('\n').forEach((l, i) => { const m = l.match(RESTS); if (m) left.push(`${to(f)}:${i + 1}: ${m[0]}`); }); // prettier-ignore

const changed = [...texts].filter(([f, t]) => readFileSync(join(root, f), 'utf8') !== t);
console.log(`${living.filter((f) => to(f) !== f).length} files move, ${changed.length} change, ${redirected} imports and ${links} links redirected, ${stubs.length} one-line files stay behind in the archive`);
for (const l of left) console.log(`still says: ${l}`);
if (opts.has('--check')) process.exit(0);

// ---- do it
const move = (a, b) => {
  mkdirSync(join(root, dirname(b)), { recursive: true });
  git('mv', a, b);
};
for (const [a, b] of FILES) move(a, b);
for (const o of OLD) move(S + o, `${S}archive/${o}`);
for (const [f, t] of changed) writeFileSync(join(root, to(f)), t);
for (const [f, t] of stubs) writeFileSync(join(root, f), t);
git('add', '--', ...changed.map(([f]) => to(f)), ...stubs.map(([f]) => f));
console.log('moved and staged. Now: format.mjs in a second commit');
