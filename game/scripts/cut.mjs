// Plays every run the trailer is cut from and writes down when the moment of
// each clip comes. Run it whenever the way through a place has changed: the
// test in test/modes/trailer.test.js says when.
//   npm run cut
import { writeFile } from 'node:fs/promises';
import { MODES } from '../src/modes/index.js';
import { trailer } from '../src/modes/trailer/script.js';
import { seek } from '../src/modes/trailer/reel.js';

const { clips } = trailer();
const courses = {};
for (const { mode = 'valley' } of clips) courses[mode] ||= MODES[mode].build();
const found = seek(courses, clips);
clips.forEach((c, i) => {
  if (c.on && found[i] === null) console.log(`Clip ${i} never finds ${c.on} from ${c.from}.`);
});
const rows = [];
for (let i = 0; i < found.length; i += 11) rows.push(`  ${found.slice(i, i + 11).map(String).join(', ')},`);
await writeFile(new URL('../src/modes/trailer/marks.js', import.meta.url), `// Written by scripts/cut.mjs: how many ticks after its bell the moment of each
// clip of the trailer comes.
export const FOUND = [
${rows.join('\n')}
];
`);
