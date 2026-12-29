// node studies/archive/clay-valley/build.mjs : models the clay and writes dist/look.html.
// Needs `npm ci` in game/ first. Open the page with ?look=day, night or cave.
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const here = fileURLToPath(new URL('.', import.meta.url));
const game = join(here, '../../../game');
const out = join(here, 'dist');
const { build } = createRequire(join(game, 'package.json'))('esbuild');
// Each part, and how fine its clay is: the size of one cell.
const FINE = { near: 0.25, giant: 0.2, cave: 0.25, hum: 0.2, peeker: 0.25 };
const PARTS = Object.keys(FINE);

mkdirSync(out, { recursive: true });
await Promise.all(PARTS.map((part) => promisify(execFile)(process.execPath, [join(here, 'sculpt.mjs'), part, String(FINE[part])], { cwd: out })));
const { outputFiles } = await build({ entryPoints: [join(here, 'page.js')], bundle: true, write: false, target: 'es2022', nodePaths: [join(game, 'node_modules')] });
const data = PARTS.map((part) => `window.${part.toUpperCase()}="${readFileSync(join(out, `${part}.bin`)).toString('base64')}"`).join(';');
const code = outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync(join(out, 'look.html'), `<!doctype html><meta charset=utf8><title>Clay valley</title><style>body{margin:0;background:#000}canvas{display:block}</style><body><script>${data}</script><script>${code}</script>`);
console.log(join(out, 'look.html'));
