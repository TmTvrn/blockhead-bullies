// node studies/bullies-v2/build.mjs [bench name]     one page without outside files -> dist/. OUT=<name> calls it something else.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writePage } from '../tools/bundle.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const bench = process.argv[2];
const out = join(here, `dist/${process.env.OUT ?? bench ?? 'bullies'}.html`);
const size = bench
  ? await writePage(out, join(here, `bench/${bench}.js`))
  : await writePage(out, join(here, 'main.js'), { template: join(here, 'page.html') });
console.log(out, size, 'KB');
