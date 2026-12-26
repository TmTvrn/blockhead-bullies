// node studies/cleanup/pages.mjs <repo root> <out dir>     every living page: `min` = as it is built, `plain` = the same without shortened names and without esbuild's "// path" lines. Prints both hashes.
// Runs each build.mjs as a copy beside itself. For private copies only: it writes into dist/.
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path';
const [root, out, only] = process.argv.slice(2), S = join(root, 'studies'), sha = (t) => createHash('sha256').update(t).digest('hex').slice(0, 16); mkdirSync(out, { recursive: true });
const COMMON = existsSync(join(S, 'common/build.mjs')) ? 'common/build.mjs' : 'archive/common/build.mjs', A = COMMON.replace('common/build.mjs', '');
const P = [['hero', 'hero-v2/build.mjs', [], 'hero-v2/dist/hero.html'], ['hero-skin', 'hero-v2/build.mjs', ['skin'], 'hero-v2/dist/skin.html'], ['bullies', 'bullies-v2/build.mjs', [], 'bullies-v2/dist/bullies.html'], ['bullies-stage', 'bullies-v2/build.mjs', ['stage'], 'bullies-v2/dist/stage.html'], ['crew-saw', 'crew/build.mjs', ['saw'], 'crew/dist/saw.html'], ['level', 'goo-level/build.mjs', [], 'goo-level/dist/level.html'],
  ...['hero', 'valley', 'lab', 'canyon', 'fortress'].map((s) => ['old-' + s, COMMON, [s], `${A}${s}/dist/${s}.html`])];
for (const [name, tool, args, page] of P) {
  if (only && !name.includes(only)) continue; const line = [name.padEnd(14)];
  for (const kind of ['min', 'plain']) { let t = readFileSync(join(S, tool), 'utf8'), f = join(S, tool); if (kind === 'plain') { const n = t.replace(/minify: true/, 'minify: false'); if (n === t) throw new Error(tool + ' has no minify: true'); f = join(dirname(f), 'tmp-plain.mjs'); writeFileSync(f, n); }
    try { execFileSync('node', [f, ...args], { stdio: ['ignore', 'ignore', 'pipe'], cwd: root }); let h = readFileSync(join(S, page), 'utf8'); if (kind === 'plain') { h = h.replace(/^\s*\/\/ .*\n/gm, ''); rmSync(f); } writeFileSync(join(out, `${name}.${kind}`), h); line.push(kind, sha(h)); } catch (e) { line.push(kind, 'FAILED', String(e.stderr ?? e.message).split('\n').find((l) => /rror/.test(l))?.slice(0, 160)); if (kind === 'plain') rmSync(f, { force: true }); } }
  console.log(line.join(' '));
}
