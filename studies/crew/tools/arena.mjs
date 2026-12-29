// node studies/crew/tools/arena.mjs [names]     the arena on one page without outside files -> dist/arena.html. Needs `npm ci` in game/ first.
//   Without names: everybody in cast/ who is finished. Numbers come from crew.json. The game itself: arena/sim.js, its player: arena/play.mjs
import { join } from 'node:path';
import { writePage } from '../../tools/bundle.mjs';
import { factsOf, slim } from '../arena/facts.mjs';
import { crewPlugin, CREW, DIST, everybody, folderOf, ORIGINALS } from './lib/crew.mjs';

const finished = everybody();
const asked = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const names = asked.length
  ? asked.filter((name) => finished.includes(name))
  : [...ORIGINALS, ...finished.filter((name) => !ORIGINALS.includes(name))];
const out = join(DIST, 'arena.html');
const size = await writePage(out, join(CREW, 'arena/main.js'), {
  template: join(CREW, 'arena/page.html'),
  plugins: [crewPlugin(names.map(folderOf), (name) => slim(factsOf(name)))],
});
console.log(out, size, 'KB,', names.length, 'bullies');
