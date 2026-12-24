import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const USAGE = 'Usage: node scripts/build.mjs [output-file]';

// Which build a tester is holding: the commit and its date, with a + when the
// tree had changes of its own. A copy without git says the day it was built.
export function stampOf(root) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    // A copy unpacked inside somebody else's repository is not a commit of it.
    git('ls-files', '--error-unmatch', 'package.json');
    const [commit, date] = git('log', '-1', '--abbrev=7', '--format=%h %cs').split(' ');
    return `${commit}${git('status', '--porcelain') ? '+' : ''} ${date}`;
  } catch {
    return `no-git ${new Date().toISOString().slice(0, 10)}`;
  }
}

export async function bundleGame({
  root = DEFAULT_ROOT,
  entry = 'src/main.js',
  cssEntry = 'src/ui/style.css',
  templatePath = join(root, 'index.html'),
  licensePath = join(root, 'node_modules/three/LICENSE'),
  stamp = stampOf(root),
} = {}) {
  const template = await readFile(templatePath, 'utf8');
  for (const marker of ['<!--STYLE-->', '<!--SCRIPT-->']) {
    if (template.split(marker).length !== 2) {
      throw new Error(`Expected exactly one ${marker} in index.html`);
    }
  }

  async function bundle(targetEntry) {
    const result = await build({
      absWorkingDir: root,
      entryPoints: [targetEntry],
      bundle: true,
      minify: true,
      target: 'es2022',
      write: false,
      legalComments: 'inline',
      define: { __BUILD__: JSON.stringify(stamp) },
    });
    for (const warning of result.warnings) {
      const loc = warning.location
        ? `${warning.location.file}:${warning.location.line}:${warning.location.column}`
        : targetEntry;
      console.warn(`Warning (${loc}): ${warning.text}`);
    }
    if (result.outputFiles.length !== 1) {
      throw new Error(`Unexpected extra files for ${targetEntry}`);
    }
    return result.outputFiles[0].text;
  }

  const [css, js, license] = await Promise.all([
    bundle(cssEntry),
    bundle(entry),
    readFile(licensePath, 'utf8'),
  ]);
  // Use callbacks so dollar signs in the generated code are copied literally.
  const html = template
    .replace('<!--STYLE-->', () => `<style>${css}</style>`)
    .replace('<!--SCRIPT-->', () => `<script>/*!\n${license}*/\n${js}</script>`);
  return {
    html,
    stamp,
    bytes: Buffer.byteLength(html),
    gzipBytes: gzipSync(html).length,
  };
}

async function main() {
  const args = process.argv.slice(2);
  let outputArg = null;
  for (const arg of args) {
    if (arg === '--help' || arg === '-h') {
      console.log(USAGE);
      return;
    }
    if (arg.startsWith('--') || arg.startsWith('-')) {
      throw new Error(`Unknown flag: ${arg}\n${USAGE}`);
    }
    if (outputArg !== null) {
      throw new Error(`Unexpected extra argument: ${arg}\n${USAGE}`);
    }
    outputArg = arg;
  }
  const output = outputArg ? resolve(outputArg) : join(DEFAULT_ROOT, 'dist/index.html');
  const { html, stamp, bytes, gzipBytes } = await bundleGame();
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, html);
  console.log(`Built ${output}, version ${stamp} (${bytes} bytes raw, ${gzipBytes} bytes gzip)`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
