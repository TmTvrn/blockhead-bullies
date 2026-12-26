// node studies/bullies-v2/arena.test.mjs : a minute of the fight, hero standing, running round and punching. Every bully attacks, nobody breaks.
import assert from 'node:assert/strict';
import test from 'node:test';
import { makeArena } from './arena.js';
for (const [name, want] of [
  ['standing', () => ({ x: 0, z: 0 })],
  ['running round', (t) => ({ x: Math.cos(t), z: -Math.sin(t) })],
])
  test(name, () => {
    const a = makeArena(),
      seen = new Set(),
      heard = new Set();
    a.events.on('*', (e) => heard.add(e.type));
    for (let i = 0; i < 60 * 60; i++) {
      if (name !== 'standing' && i % 25 === 0) a.press.hands();
      if (i % 25 === 5) a.release.hands();
      a.tick(1 / 60, want(i / 60));
      for (const f of a.foes) {
        seen.add(`${f.kind} ${f.phase}`);
        assert.ok(Number.isFinite(f.x + f.y + f.z + f.p), f.kind);
      }
    }
    console.log(name, [...seen].join(', '), '|', [...heard].join(' '));
    for (const k of name === 'standing' ? ['saw strike'] : ['saw strike', 'bomb wind', 'walker strike'])
      assert.ok(seen.has(k), k);
  });
