import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const output = process.argv[2] ? resolve(process.argv[2]) : join(root, 'dist/index.html');
const template = await readFile(join(root, 'index.html'), 'utf8');
for (const marker of ['<!--STYLE-->', '<!--SCRIPT-->']) {
  if (template.split(marker).length !== 2) {
    throw new Error(`Expected exactly one ${marker} in index.html`);
  }
}

async function bundle(entry) {
  const result = await build({
    absWorkingDir: root,
    entryPoints: [entry],
    bundle: true,
    minify: true,
    write: false,
    legalComments: 'inline',
  });
  if (result.outputFiles.length !== 1) throw new Error(`Unexpected extra files for ${entry}`);
  return result.outputFiles[0].text;
}

const [css, js, license] = await Promise.all([
  bundle('style.css'),
  bundle('main.js'),
  readFile(join(root, 'node_modules/three/LICENSE'), 'utf8'),
]);
// Use callbacks so dollar signs in the generated code are copied literally.
const html = template
  .replace('<!--STYLE-->', () => `<style>${css}</style>`)
  .replace('<!--SCRIPT-->', () => `<script>/*!\n${license}*/\n${js}</script>`);
await mkdir(dirname(output), { recursive: true });
await writeFile(output, html);
console.log(`Built ${output} (${Buffer.byteLength(html)} bytes)`);
