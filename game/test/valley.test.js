import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../src/core/valley.js';

// CIELAB, D65. L is how light a colour looks, C how colourful.
function lab(hex) {
  const lin = [16, 8, 0].map((k) => {
    const c = ((hex >> k) & 255) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const [r, g, b] = lin;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  const a = 500 * (x - y);
  const q = 200 * (y - z);
  return { L: 116 * y - 16, a, b: q, C: Math.hypot(a, q), h: (Math.atan2(q, a) * 180 / Math.PI + 360) % 360 };
}
const apart = (p, q) => Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b);
const all = Object.entries(V.valley).flatMap(([name, v]) => (Array.isArray(v) ? v.map((c, i) => [`${name}${i}`, lab(c)]) : [[name, lab(v)]]));
const tops = ['lawn', 'stone', 'plank', 'path'].flatMap((k) => V.valley[k].map((c) => [k, lab(c)]));
const cast = { red: lab(V.red), blue: lab(V.blue), gold: lab(V.gold), ink: lab(V.ink), ivory: lab(V.ivory), mint: lab(V.mint) };

test('everything you can stand on is a middle grey', () => {
  for (const [name, c] of tops) assert.ok(c.L > 56 && c.L < 72, `${name} is L ${c.L.toFixed(0)}`);
});

test('heads, bodies and Pip all separate from the ground by value alone', () => {
  for (const [name, c] of tops) {
    for (const who of ['blue', 'gold', 'ink', 'ivory']) {
      const gap = Math.abs(cast[who].L - c.L);
      assert.ok(gap > 16, `${who} on ${name}: only ${gap.toFixed(0)} L apart`);
    }
    assert.ok(apart(cast.red, c) > 60, `red on ${name}`);
  }
});

test('only bullies and helpers are loud', () => {
  const loudest = Math.max(...all.map(([, c]) => c.C));
  for (const [name, c] of all) assert.ok(c.C < 38, `${name} has chroma ${c.C.toFixed(0)}`);
  for (const who of ['red', 'blue', 'gold']) assert.ok(cast[who].C > loudest * 2, `${who} should be at least twice as loud as the world`);
  assert.ok(cast.mint.C > loudest, 'mint stands out too');
});

test('there is no purple in Spring Valley', () => {
  for (const [name, c] of [...all, ...Object.entries(V.keep).map(([k, v]) => [`keep ${k}`, lab(v)])]) {
    assert.ok(c.C < 6 || c.h < 275 || c.h > 345, `${name} is purple: hue ${c.h.toFixed(0)}, chroma ${c.C.toFixed(0)}`);
  }
});

test('cliffs are darker than tops and the drop is darker still', () => {
  const lightest = (names) => Math.max(...names.map((k) => lab(V.valley[k]).L));
  const darkest = Math.min(...tops.map(([, c]) => c.L));
  assert.ok(lightest(['clay', 'clayBand', 'clayDeep']) < darkest);
  assert.ok(lightest(['pit', 'pitDeep']) < lab(V.valley.clay).L + 2);
});
