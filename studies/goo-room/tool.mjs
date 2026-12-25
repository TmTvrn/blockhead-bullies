// The one command of the goo room. Needs Node 22, and once: (cd game && npm ci && npm install --no-save playwright@1.63.0 && npx playwright install chromium)
//   node studies/goo-room/tool.mjs build <id|room>     one page without outside files, in studies/goo-room/dist/
//   node studies/goo-room/tool.mjs check <id>          size, triangles, broken numbers, inside-out faces
//   node studies/goo-room/tool.mjs sheet <id|room>     your part beside the picture from five sides, as parts/<id>/sheet.jpg. LOOK AT IT.
//   node studies/goo-room/tool.mjs send <id> "Gemini 1" "what changed"    checks, photographs, commits ONLY parts/<id>/ and pushes it to your team's branch
//   node studies/goo-room/tool.mjs get                 newest contract, kit, layout and pictures from the director; leaves parts/ alone
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), top = join(here, '../..'), game = join(top, 'game'), need = createRequire(join(game, 'package.json')), HOME = 'claude/magical-faraday-q0firc', [what, id, who, message] = process.argv.slice(2), stop = (s) => { console.error(s); process.exit(1); };
const names = () => readdirSync(join(here, 'parts')).filter((n) => existsSync(join(here, 'parts', n, 'part.js')));
const must = () => { if (!/^[a-z0-9-]+$/.test(id ?? '')) stop('Which part? For example: big-tank'); if (id !== 'room' && !existsSync(join(here, 'parts', id, 'part.js'))) stop(`There is no studies/goo-room/parts/${id}/part.js yet`); };
async function bundle(entry, list, one, more = {}) {
  const { build } = need('esbuild'), code = list.map((n, i) => `import * as p${i} from ${JSON.stringify(join(here, 'parts', n, 'part.js'))};`).join('') + `export const parts={${list.map((n, i) => `${JSON.stringify(n)}:p${i}`)}},one=${JSON.stringify(one)};`;
  const r = await build({ entryPoints: [join(here, entry)], bundle: true, write: false, target: 'es2022', nodePaths: [join(game, 'node_modules')], plugins: [{ name: 'parts', setup(b) { b.onResolve({ filter: /^goo:parts$/ }, () => ({ path: 'parts', namespace: 'goo' })); b.onLoad({ filter: /.*/, namespace: 'goo' }, () => ({ contents: code, resolveDir: here })); } }], ...more });
  return r.outputFiles[0].text;
}
async function page() {
  const code = await bundle('bench.js', id === 'room' ? names() : [id], id === 'room' ? null : id, { minify: true }), out = join(here, 'dist', id + '.html'); mkdirSync(join(here, 'dist'), { recursive: true });
  writeFileSync(out, `<!doctype html><meta charset="utf-8"><title>${id}</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#7b7a79}canvas{display:block}</style><body><script>${code.replaceAll('</script', '<\\/script')}</script>`); console.log(out); return out;
}
async function check() {
  const dir = mkdtempSync(join(tmpdir(), 'goo-')), file = join(dir, 'check.mjs');
  try {
    writeFileSync(join(dir, 'in.js'), ''); const { build } = need('esbuild'), r = await build({ stdin: { contents: `export {check} from ${JSON.stringify(join(here, 'check.js'))};export * as part from ${JSON.stringify(join(here, 'parts', id, 'part.js'))};`, resolveDir: here }, bundle: true, write: false, format: 'esm', platform: 'node', nodePaths: [join(game, 'node_modules')] });
    writeFileSync(file, r.outputFiles[0].text); const m = await import(pathToFileURL(file).href), { bad, note } = m.check(m.part, id); note.forEach((n) => console.log(n)); bad.forEach((b) => console.log('FIX', b)); if (!bad.length) console.log('ok'); return !bad.length;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
async function sheet() {
  const file = await page(); let pw; try { pw = need('playwright'); } catch { try { pw = createRequire(import.meta.url)('playwright'); } catch { stop('No playwright. Run: (cd game && npm install --no-save playwright@1.63.0 && npx playwright install chromium)'); } }
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  try {
    const p = await b.newPage({ viewport: { width: 640, height: 480 } }), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 600))); await p.goto(pathToFileURL(file).href + '?still'); await p.waitForSelector('body.ready', { timeout: 90000 }).catch(() => stop('The page did not start: ' + errors.join('\n')));
    const ref = join(here, 'reference', id + '.jpg'), url = await p.evaluate((r) => window.sheet(r), existsSync(ref) ? 'data:image/jpeg;base64,' + readFileSync(ref, 'base64') : null), out = id === 'room' ? join(here, 'dist/room.jpg') : join(here, 'parts', id, 'sheet.jpg');
    writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); if (errors.length) stop('Errors in the page:\n' + errors.join('\n')); console.log(out);
  } finally { await b.close(); }
}
const git = (a, env = {}) => execFileSync('git', a, { cwd: top, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
// The newest commit of a branch. Not through FETCH_HEAD, which another agent in the same folder may overwrite.
function newest(branch) { const sha = git(['ls-remote', '--heads', 'origin', branch]).split(/\s/)[0]; if (!sha) return null; const ref = `refs/goo/${process.pid}`; git(['fetch', '-q', '--no-write-fetch-head', 'origin', `+refs/heads/${branch}:${ref}`]); const got = git(['rev-parse', ref]); git(['update-ref', '-d', ref]); return got; }
// The commit is built beside the working folder, on top of the newest state of the team's branch. Nobody's files, index or branch are touched,
// so six agents can send from the same folder at the same time.
async function send() {
  const team = /^gemini/i.test(who ?? '') ? 'gemini' : /^gpt/i.test(who ?? '') ? 'gpt' : stop('Say who you are: "Gemini 1" to "Gemini 6" or "GPT 1" to "GPT 6"'); if (!message) stop('Say in a few words what changed'); if (id === 'room') stop('The room belongs to the director');
  if (!(await check())) stop('Not sent. Fix the lines above first.'); await sheet(); const branch = `${team}/goo-room`, folder = `studies/goo-room/parts/${id}`, index = join(mkdtempSync(join(tmpdir(), 'goo-')), 'index'), env = { GIT_INDEX_FILE: index }, name = { GIT_AUTHOR_NAME: who, GIT_COMMITTER_NAME: who, GIT_AUTHOR_EMAIL: 'agent@users.noreply.github.com', GIT_COMMITTER_EMAIL: 'agent@users.noreply.github.com' };
  for (let i = 0; i < 6; i++) {
    const tip = newest(branch) ?? newest(HOME);
    git(['read-tree', tip], env); git(['add', '-A', '--', folder], env); const tree = git(['write-tree'], env); if (tree === git(['rev-parse', tip + '^{tree}'])) return console.log('Nothing new to send.');
    const commit = git(['commit-tree', tree, '-p', tip, '-m', `Goo room, ${id}: ${message}\n\n${who}`], name);
    try { git(['push', '-q', 'origin', `${commit}:refs/heads/${branch}`]); console.log(`Sent ${commit.slice(0, 7)} to ${branch}. Now report it in your task issue.`); return; } catch (e) { if (!/reject|fetch first|non-fast|lock/i.test(String(e.stderr))) stop('Push failed. Nothing is lost, your files are untouched.\n' + e.stderr); await new Promise((r) => setTimeout(r, 1000 + Math.random() * 3000)); }
  }
  stop('Others kept pushing at the same moment. Run send again.');
}
function get() { const tip = newest(HOME), files = git(['ls-tree', '-r', '--name-only', tip, '--', 'studies/goo-room']).split('\n').filter((f) => !/goo-room\/parts\/(?!floor-screw)/.test(f)); git(['restore', '--source', tip, '--worktree', '--', ...files]); console.log(`Up to date with ${tip.slice(0, 7)}: ${files.length} shared files.`); }
if (what === 'get') get(); else if (what === 'build') { must(); await page(); } else if (what === 'check') { must(); if (!(await check())) process.exit(1); } else if (what === 'sheet') { must(); await sheet(); } else if (what === 'send') { must(); await send(); } else stop('build, check, sheet, send or get. See the top of this file.');
