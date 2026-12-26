// The numbers of one bully for the arena: crew.json if he is in it, else measured now by ../tools/facts.mjs and kept in dist/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const crew = fileURLToPath(new URL('..', import.meta.url)),
  file = join(crew, 'crew.json'),
  all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).bullies : {};
export function factsOf(n) {
  if (all[n]) return all[n];
  const kept = join(crew, 'dist', `facts-${n}.json`);
  if (existsSync(kept)) return JSON.parse(readFileSync(kept, 'utf8'));
  const line = execFileSync(process.execPath, [join(crew, 'tools/facts.mjs'), n], {
    env: { ...process.env, FACTS_CHILD: '1' },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
    .split('\n')
    .find((l) => l.startsWith('{"id"'));
  mkdirSync(join(crew, 'dist'), { recursive: true });
  writeFileSync(kept, line);
  return JSON.parse(line);
}
// What the page takes along: only what the fight reads.
export const slim = ({ name, line, height, r, reach, speed, room, needs, attacks, windows, clips }) => ({
  name,
  line,
  height,
  r,
  reach,
  speed,
  room,
  needs,
  attacks,
  windows,
  clips: clips?.map((c) => ({ name: c.name, seconds: c.seconds })),
});
