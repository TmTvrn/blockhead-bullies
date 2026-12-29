// node test/check.mjs            everything that must be right before a hand-off, side by side: style, whole runs, fights, saving, page.
// JOBS=2 node test/check.mjs     on a machine that has other work: at most so many at once (else 4).
// node test/check.mjs lint runs  only these. After a change that was meant to change the game: node test/golden.mjs --write
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

const HOME = fileURLToPath(new URL('..', import.meta.url));
const node = (name, args, env) => ({ name, command: process.execPath, args, env });
const CHECKS = {
  lint: [node('style', ['../../game/node_modules/eslint/bin/eslint.js', '--quiet', '.'])],
  runs: [
    node('way at 30 Hz', ['test/run.mjs'], { HZ: '30' }),
    node('way at 144 Hz', ['test/run.mjs'], { HZ: '144' }),
    node('clumsy players', ['test/run.mjs'], { CLUMSY: '.4', RUNS: '2' }),
  ],
  golden: [node('same as before', ['test/golden.mjs'])],
  fights: [node('fights and hidden rooms', ['test/deep.mjs'])],
  save: [node('saving', ['test/save.mjs'])],
  page: [node('page', ['build.mjs'], { OUT: 'check' })],
};

const start = ({ name, command, args, env }) =>
  new Promise((done) => {
    const from = Date.now();
    let text = '';
    const child = spawn(command, args, { cwd: HOME, env: { ...process.env, ...env } });
    child.stdout.on('data', (d) => (text += d));
    child.stderr.on('data', (d) => (text += d));
    child.on('close', (code) => {
      console.log(`${code ? 'WRONG' : 'ok   '} ${name}  ${Math.round((Date.now() - from) / 1000)} s`);
      if (code) console.log(text.trim().split('\n').slice(-25).join('\n'));
      done(code === 0);
    });
  });

const asked = process.argv.slice(2);
const unknown = asked.filter((n) => !CHECKS[n]);
if (unknown.length) throw new Error(`no check ${unknown.join(', ')}; there are ${Object.keys(CHECKS).join(', ')}`);
const waiting = (asked.length ? asked : Object.keys(CHECKS)).flatMap((n) => CHECKS[n]);
let good = true;
const worker = async () => {
  while (waiting.length) good = (await start(waiting.shift())) && good;
};
await Promise.all(
  Array.from({ length: Math.max(1, +(process.env.JOBS ?? Math.min(4, availableParallelism()))) }, worker),
);
process.exitCode = good ? 0 : 1;
