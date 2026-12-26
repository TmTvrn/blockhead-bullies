// Package A1: lanes A and C use the helpers in crew/kit instead of their own copies. Works on the syntax tree, so line
// breaks do not matter; a file whose code is not what is expected is named and left alone. Delete it when A1 is done.
//   node studies/cleanup/helpers.mjs            only says what it would do
//   node studies/cleanup/helpers.mjs --write    does it; run the formatter afterwards
//   --root <folder>   another checkout          --only a,b   only these bullies
import { createRequire } from 'node:module';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = join(dirname(fileURLToPath(import.meta.url)), '../..');
const { parse } = createRequire(join(here, 'game/package.json'))('acorn');
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const root = arg('--root') ?? here;
const only = arg('--only')?.split(',');
const write = process.argv.includes('--write');
const crew = join(root, 'studies/crew');

// Which file of a bully each shared file replaces, and for whom.
const FAMILIES = [
  { old: 'moves.js', kit: ['floor'], who: 'carousel croc piledriver potter skate squeezer' },
  { old: 'loose.js', kit: ['loose'], who: 'charger magma mantis scissor snapper tunnel' },
  { old: 'frame.js', kit: ['frame'], who: 'charger mantis scissor snapper' },
  { old: 'limbs.js', kit: ['limbs'], who: 'dredger jugglers pincers slinger', run: 'settle' },
  { old: 'slime.js', kit: ['drips'], who: 'dredger slinger' },
  { old: 'tools.js', kit: ['pieces'], who: 'digger domino foldfrost shellroll' },
  { old: 'tools.js', kit: ['pieces', 'plates'], who: 'geyser guzzler' },
];
const LOCAL = [
  { who: 'boxer punchy', spring: 'springOf', run: 'run' },
  { who: 'bridge cobra ribcage siphon swingball', spring: 'free', run: 'swing' },
];
const RUBS = 'boxer charger dredger jugglers magma mantis potter punchy scissor skate slinger snapper squeezer';
// Differences that are known and harmless: a longer pieces(), a number that became an argument, RAD without PI.
const KNOWN = new Set(['pieces', 'Drops', 'RAD']);

// The meaning of a piece of code as text: no places, no comments, no needless braces.
function shape(n) {
  if (Array.isArray(n)) {
    return n
      .filter((x) => x?.type !== 'EmptyStatement')
      .map((x) => (x?.type === 'VariableDeclaration' ? x.declarations.map((d) => x.kind + shape(d)).join() : shape(x)))
      .join();
  }
  if (n === null || typeof n !== 'object') return String(JSON.stringify(n));
  if (n.type === 'Literal') return n.regex ? `/${n.regex.pattern}/${n.regex.flags}` : JSON.stringify(n.value);
  const body = (key) => ['body', 'consequent', 'alternate'].includes(key) && /^(If|For|While|Do)/.test(n.type);
  const parts = Object.keys(n)
    .filter((key) => !['type', 'start', 'end'].includes(key))
    .map((key) => {
      const block = body(key) && n[key] ? (n[key].type === 'BlockStatement' ? n[key].body : [n[key]]) : null;
      return `${key}:${block ? `block[${shape(block)}]` : Array.isArray(n[key]) ? `[${shape(n[key])}]` : shape(n[key])}`;
    });
  return `(${n.type} ${parts.join(' ')})`;
}
// Everything a file declares at its top: name -> { shape, statement }.
function names(tree) {
  const all = {};
  for (const statement of tree.body) {
    const d = statement.declaration ?? statement;
    for (const x of d.declarations ?? (d.id ? [d] : [])) if (x.id.name) all[x.id.name] = { shape: shape(x), statement };
  }
  return all;
}
const read = (file) => {
  const text = readFileSync(file, 'utf8');
  return { file, text, tree: parse(text, { ecmaVersion: 'latest', sourceType: 'module' }), edits: [] };
};
const springs = names(read(join(crew, 'kit/springs.js')).tree);
const wearing = names(read(join(crew, 'kit/rub.js')).tree).rub.shape;
const complain = [];
const strip = (s) => s.replace(/^\(\w+ id:\(Identifier name:"\w+"\)/, '');
const springIs = (found, name) => strip(found.shape) === strip(springs[name].shape);
// The following spring is worded in three ways, so old and new are run side by side: also NaN, nothing, and dt = 0.
const kit = await import(pathToFileURL(join(crew, 'kit/springs.js')));
function okRun(text, { statement: { declaration: d } }, name) {
  const old = new Function(`const { min, max, abs } = Math; return ${text.slice(d.start, d.end)}`)();
  const some = (n) =>
    Math.random() < 0.05 ? [NaN, undefined, 0, -0][Math.floor(Math.random() * 4)] : (Math.random() - 0.5) * n;
  for (let i = 0; i < 300; i++) {
    const numbers = [40, 1.5, 1.2, 2].map((n) => Math.random() * n);
    const [a, b] = [kit.springOf(...numbers), kit.springOf(...numbers)];
    for (let k = 0; k < 15; k++) {
      const now = [Math.random() < 0.1 ? 0 : Math.random() * 0.1, some(8), some(60)];
      if (!Object.is(old(a, ...now), kit[name](b, ...now))) return false;
      if (Object.keys(a).some((key) => !Object.is(a[key], b[key]))) return false;
    }
  }
  return true;
}

const files = new Map();
const open = (file) => files.get(file) ?? files.set(file, read(file)).get(file);
const gone = [];
const wanted = (who) => who.split(' ').filter((n) => !only || only.includes(n));

// Import lines that point at `old` are written anew, name by name, to where each name lives now.
function redirect(bully, old, home) {
  for (const name of ['acting.js', 'model.js', 'helps.js', 'marks.js', 'frame.js']) {
    const file = join(crew, 'cast', bully, name);
    if (!existsSync(file) || gone.includes(file)) continue;
    const f = open(file);
    for (const line of f.tree.body) {
      if (line.type !== 'ImportDeclaration' || line.source.value !== `./${old}`) continue;
      const by = {};
      for (const s of line.specifiers) {
        const [from, now] = home(s.imported.name);
        (by[from] ??= []).push(now === s.local.name ? now : `${now} as ${s.local.name}`);
      }
      const lines = Object.entries(by).map(([from, l]) => `import { ${l.join(', ')} } from '../../kit/${from}.js';`);
      f.edits.push([line.start, line.end, lines.join('\n')]);
    }
  }
}

for (const { old, kit, who, run = 'run' } of FAMILIES) {
  const homes = {};
  for (const k of kit)
    for (const [n, v] of Object.entries(names(read(join(crew, `kit/acting/${k}.js`)).tree)))
      homes[n] ??= [`acting/${k}`, v];
  for (const bully of wanted(who)) {
    const file = join(crew, 'cast', bully, old);
    if (!existsSync(file)) {
      complain.push(`${bully}/${old}: not there (done already?)`);
      continue;
    }
    const now = read(file);
    const wrong = [];
    for (const [n, v] of Object.entries(names(now.tree))) {
      if (
        n === 'spring'
          ? !springIs(v, 'springOf')
          : n === 'run' && old !== 'slime.js'
            ? !okRun(now.text, v, run)
            : !homes[n] || (homes[n][1].shape !== v.shape && !KNOWN.has(n))
      )
        wrong.push(n);
    }
    if (wrong.length) {
      complain.push(`${bully}/${old}: not what was expected: ${wrong.join(', ')}`);
      continue;
    }
    gone.push(file);
    redirect(bully, old, (n) =>
      n === 'spring'
        ? ['springs', 'springOf']
        : n === 'run' && old !== 'slime.js'
          ? ['springs', run]
          : [homes[n][0], n],
    );
    if (bully === 'squeezer') {
      const f = open(join(crew, 'cast/squeezer/acting.js'));
      const at = f.text.indexOf('new Drops(me.drops, 6)');
      if (at < 0)
        complain.push('squeezer/acting.js: new Drops(me.drops, 6) not found, it needs 0.25 as third argument');
      else f.edits.push([at, at + 22, 'new Drops(me.drops, 6, 0.25)']);
    }
  }
}

for (const { who, spring, run } of LOCAL) {
  for (const bully of wanted(who)) {
    const f = open(join(crew, 'cast', bully, 'acting.js'));
    const own = names(f.tree);
    if (
      !own.spring ||
      !own.run ||
      !springIs(own.spring, spring) ||
      !springIs(own.run, run) ||
      own.spring.statement.declarations.length > 1
    ) {
      complain.push(`${bully}/acting.js: spring or run is not what was expected`);
      continue;
    }
    for (const n of ['spring', 'run']) f.edits.push([own[n].statement.start, own[n].statement.end, '']);
    const last = f.tree.body.filter((n) => n.type === 'ImportDeclaration').at(-1);
    const list = `${spring} as spring, ${run === 'run' ? 'run' : `${run} as run`}`;
    f.edits.push([last.end, last.end, `\nimport { ${list} } from '../../kit/springs.js';`]);
  }
}

for (const bully of wanted(RUBS)) {
  const f = open(join(crew, 'cast', bully, 'marks.js'));
  const own = names(f.tree);
  const same =
    own.rub &&
    own.RUB &&
    own.rub.shape === wearing.replace(/(params:\[\(Identifier name:"parts"\)),\(Identifier name:"RUB"\)/, '$1');
  if (!same) {
    complain.push(`${bully}/marks.js: rub is not what was expected`);
    continue;
  }
  f.edits.push([own.rub.statement.start, own.rub.statement.end, 'export const rub = (parts) => wear(parts, RUB);']);
  const last = f.tree.body.filter((n) => n.type === 'ImportDeclaration').at(-1);
  const line = `import { rub as wear } from '../../kit/rub.js';`;
  f.edits.push(last ? [last.end, last.end, `\n${line}`] : [0, 0, `${line}\n`]);
}

for (const f of files.values()) {
  if (!f.edits.length || gone.includes(f.file)) continue;
  let { text } = f;
  for (const [a, b, now] of f.edits.sort((x, y) => y[0] - x[0])) text = text.slice(0, a) + now + text.slice(b);
  console.log('change', f.file.slice(crew.length + 1));
  if (write) writeFileSync(f.file, text);
}
for (const file of gone) {
  console.log('delete', file.slice(crew.length + 1));
  if (write) rmSync(file);
}
console.log(complain.length ? `\nLEFT ALONE, look at these by hand:\n${complain.join('\n')}` : '\nNothing unexpected.');
