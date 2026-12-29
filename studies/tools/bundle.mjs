// Puts code together for a page or for a test: every build script and every tool under studies/ comes through here.
// Needs `npm ci` in game/ once, because esbuild and three live there.
//   entry = the path of a file, a list of them, or { contents, resolveDir } for a few lines that exist only in the tool
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const STUDIES = fileURLToPath(new URL('..', import.meta.url));
const GAME = join(STUDIES, '../game');
const { build } = createRequire(join(GAME, 'package.json'))('esbuild');

/** One run of esbuild, nothing written. `options` go to esbuild as they are. */
export const bundle = (entry, options) =>
  build({
    ...(entry.contents ? { stdin: entry } : { entryPoints: [entry].flat() }),
    bundle: true,
    write: false,
    target: 'es2022',
    nodePaths: [join(GAME, 'node_modules')],
    ...options,
  });

const barePage = (title) =>
  `<!doctype html><meta charset="utf-8"><title>${title}</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#7b7a79}canvas{display:block}</style><body><script>/*CODE*/</script>`;

/** Writes one page without outside files to `out` and returns the size of its code in KB. `template` is a page with a place for the code. */
export async function writePage(out, entry, { title = 'bench', template, ...options } = {}) {
  const { outputFiles } = await bundle(entry, { minify: true, ...options });
  const code = outputFiles[0].text.replaceAll('</script', '<\\/script');
  const page = template ? readFileSync(template, 'utf8') : barePage(title);
  mkdirSync(dirname(out), { recursive: true });
  // As a function, because `$&` and the like in the code would mean something to replace().
  writeFileSync(
    out,
    page.replace('/*CODE*/', () => code),
  );
  return Math.round(code.length / 1024);
}

/** A folder for things nobody needs afterwards. It goes when the program ends, however it ends. */
export function tempFolder(name) {
  const folder = mkdtempSync(join(tmpdir(), `${name}-`));
  process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
  return folder;
}

/** The same code as a module running here in node. */
export async function importBundle(entry, options) {
  const file = join(tempFolder('bundle'), 'bundle.mjs');
  const { outputFiles } = await bundle(entry, {
    format: 'esm',
    platform: 'neutral',
    mainFields: ['module', 'main'],
    outfile: file,
    ...options,
  });
  writeFileSync(file, outputFiles[0].text);
  return import(pathToFileURL(file));
}
