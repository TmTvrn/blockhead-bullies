import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

// An event is only a name, so a listener with a slip in it would wait for ever
// without a word. This reads the source: what the game can say, and what a show
// waits to hear.
const read = (folder) => {
  const dir = new URL(`../../src/${folder}/`, import.meta.url);
  return readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
};
const found = (text, pattern) => [...text.matchAll(pattern)].flatMap((m) => m.slice(1));

const game = read('game');
const said = new Set([
  ...found(game, /type: '(\w+)'/g),
  ...found(game, /type: [^,\n]*\? '(\w+)' : '(\w+)'/g),
  // The Queen, the Hums, Oom and the winch have a short way of saying it.
  ...found(game, /\bsay(?:Oom)?\((?:s, )?'(\w+)'/g),
]);

test('everything a show listens for is something the game says', () => {
  const app = read('app');
  // Compared one by one, or looked up in a set.
  const sets = found(app, /(\w+)\.has\(e\.type\)/g).flatMap((name) => {
    const list = app.match(new RegExp(`const ${name} = new Set\\(\\[([^\\]]*)\\]`));
    assert.ok(list, `cannot read the set ${name}`);
    return found(list[1], /'(\w+)'/g);
  });
  // A camera that waits for an event names it in src/modes: 'hit' or 'hit/boing'.
  const cameras = found(read('modes'), /\bon: '(\w+)(?:\/\w+)?'/g);
  const heard = [...found(app, /e\.type [!=]== '(\w+)'/g), ...sets, ...cameras];
  assert.ok(sets.length && cameras.length && heard.length > sets.length + cameras.length, 'the listeners were not found');
  assert.deepEqual([...new Set(heard)].filter((name) => !said.has(name)), []);
});
