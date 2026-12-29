// node studies/cleanup/format.mjs [repo root] [--check]     the one formatting commit, right after move.mjs is committed. Needs prettier in game/node_modules.
// Formats js, mjs and cjs in hero-v2, bullies-v2, crew, shared and tools, writes studies/.prettierrc.json. --check: only says what would change. Skips crew/far/lists (made by a tool).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const root = resolve(args.find((a) => !a.startsWith('--')) ?? fileURLToPath(new URL('../..', import.meta.url)));
const check = args.includes('--check');
const STYLE = { printWidth: 120, singleQuote: true, semi: true, trailingComma: 'all', arrowParens: 'always' };
if (!existsSync(join(root, 'studies/archive'))) throw new Error('move.mjs has not run yet');
const prettier = createRequire(join(root, 'game/package.json'))('prettier');
const files = execFileSync('git', ['-C', root, 'ls-files', '--', 'studies'], { encoding: 'utf8', maxBuffer: 1 << 28 })
  .split('\n')
  .filter((f) => /^studies\/(hero-v2|bullies-v2|crew|shared|tools)\/.*\.(js|mjs|cjs)$/.test(f) && !f.startsWith('studies/crew/far/lists/'));
const out = [];
for (const f of files) {
  const was = readFileSync(join(root, f), 'utf8');
  const now = await prettier.format(was, { ...STYLE, parser: 'babel' });
  if (now !== was) out.push([f, now]);
}
if (!check) {
  for (const [f, t] of out) writeFileSync(join(root, f), t);
  writeFileSync(join(root, 'studies/.prettierrc.json'), `${JSON.stringify(STYLE, null, 2)}\n`);
}
console.log(`${out.length} of ${files.length} files ${check ? 'would change' : 'formatted'}, prettier ${prettier.version}`);
