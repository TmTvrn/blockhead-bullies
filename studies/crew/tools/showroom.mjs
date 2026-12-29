// node studies/crew/tools/showroom.mjs [names...] [--check]   every finished bully on one offline page -> dist/showroom.html
//   Finished = cast/<name>/ with model.js and acting.js that bundle and export makeModel, makeActing, CARD and REEL. The rest is skipped and listed.
//   No names: all of cast/. A name with a slash is a folder anywhere (test bullies). saw, bomb and walker always stay in the page and stand first.
//   --check opens the page without a window and tries it: lib/visit.mjs. LOOPS=30 adds that many switches from one bully to the next.
import { existsSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { bundle, writePage } from '../../tools/bundle.mjs';
import { crewPlugin, CREW, DIST, everybody, folderOf, ORIGINALS } from './lib/crew.mjs';
import { visit } from './lib/visit.mjs';

const args = process.argv.slice(2);
const names = args.filter((arg) => !arg.startsWith('--'));
const folders = [...new Set([...ORIGINALS, ...(names.length ? names : everybody([]))])].map((name) =>
  name.includes('/') ? resolve(name) : folderOf(name),
);

/** What is missing for the page, or nothing. */
async function lacks(folder) {
  const files = ['model.js', 'acting.js'].map((file) => join(folder, file));
  const gone = files.filter((file) => !existsSync(file)).map((file) => basename(file));
  if (gone.length) return `no ${gone.join(', no ')}`;
  try {
    const { metafile } = await bundle(files, {
      outdir: DIST,
      format: 'esm',
      metafile: true,
      logLevel: 'silent',
    });
    const has = Object.values(metafile.outputs).flatMap((output) => output.exports);
    const missing = ['makeModel', 'makeActing', 'CARD', 'REEL'].filter((name) => !has.includes(name));
    return missing.length && `no export ${missing.join(', ')}`;
  } catch (e) {
    const first = e.errors?.[0];
    if (!first) return e.message;
    return `${first.text} (${basename(first.location?.file ?? '')}:${first.location?.line ?? ''})`;
  }
}

const ready = [];
const skipped = [];
for (const folder of folders) {
  const why = await lacks(folder);
  if (why) skipped.push([basename(folder), why]);
  else ready.push(folder);
}
const out = join(DIST, 'showroom.html');
const size = await writePage(out, join(CREW, 'bench/showroom.js'), {
  template: join(CREW, 'bench/showroom.html'),
  plugins: [crewPlugin(ready)],
});
console.log(out, size, 'KB');
console.log(`In the page: ${ready.map((folder) => basename(folder)).join(', ')}`);
for (const [name, why] of skipped) console.log(`Skipped ${name}: ${why}`);
if (args.includes('--check')) process.exitCode = (await visit(out, +(process.env.LOOPS ?? 0))) ? 0 : 1;
