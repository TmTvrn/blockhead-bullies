import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../../src/core/palette.js';
import { AIR, QUILT } from '../../src/view/land/script.js';
import { NOTE } from '../../src/ui/pages/results.js';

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
  return { L: 116 * y - 16, C: Math.hypot(a, q), h: (Math.atan2(q, a) * 180 / Math.PI + 360) % 360 };
}
const flat = (o, path = '') => Object.entries(o).flatMap(([k, v]) => {
  // Strengths and distances are numbers too.
  if (k === 'haze' || k === 'sunI' || k === 'skyI') return [];
  if (typeof v === 'number') return [[path + k, lab(v)]];
  return v && typeof v === 'object' ? flat(v, `${path + k}.`) : [];
});
const tops = ['lawn', 'stone', 'plank', 'path'].flatMap((k) => V.valley[k].map((c) => [k, lab(c)]));

test('everything you can stand on is light, and its print stays quiet', () => {
  for (const [name, c] of tops) assert.ok(c.L >= 62 && c.L <= 82, `${name} is L ${c.L.toFixed(0)}`);
  for (const k of ['lawn', 'stone', 'plank', 'path']) {
    const [a, b] = V.valley[k].map(lab);
    assert.ok(Math.abs(a.L - b.L) <= 7, `${k} print`);
  }
});

test('a black head stands out on every floor, and every rim is lighter than its floor', () => {
  for (const [name, c] of tops) assert.ok(c.L - lab(V.ink).L > 50, name);
  for (const [lip, top] of [['lawnLip', 'lawn'], ['stoneLip', 'stone']]) {
    assert.ok(lab(V.valley[lip]).L > lab(V.valley[top][0]).L + 8, lip);
  }
});

test('pink is Pip\'s and nothing in the valley is purple', () => {
  const world = [...flat(V.valley, 'valley.'), ...flat(AIR, 'air.'), ...flat(QUILT, 'quilt.')];
  assert.ok(world.length > 120);
  for (const [name, c] of world) {
    const say = `${name}: L ${c.L.toFixed(0)}, hue ${c.h.toFixed(0)}, chroma ${c.C.toFixed(0)}`;
    if (c.C < 9) continue;
    assert.ok(c.h < 275 || c.h > 345, say);
    // Between purple and red lies maroon while it is dark, and pink once it is not.
    assert.ok((c.h > 25 && c.h < 275) || c.L < 45, say);
  }
});

test('the drop is darker than the floors, except up above the clouds', () => {
  const darkest = Math.min(...tops.map(([, c]) => c.L));
  for (const [look, q] of Object.entries(QUILT)) {
    const Ls = q.field.map((c) => lab(c).L);
    if (q.cloud) assert.ok(Math.min(...Ls) > 80, look);
    else assert.ok(Math.max(...Ls) < darkest - 3, `${look}: ${Math.max(...Ls).toFixed(0)} against ${darkest.toFixed(0)}`);
  }
});

// How light a printed colour is, and how far two are apart, as WCAG counts it.
const light = (css) => [16, 8, 0].reduce((sum, k, i) => {
  const c = ((parseInt(css.slice(1), 16) >> k) & 255) / 255;
  return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
}, 0);

test('the small lettering on the results reads at 4.5 to 1', () => {
  const [hi, lo] = [light(NOTE.ink), light(NOTE.fill)].sort((a, b) => b - a);
  assert.ok((hi + 0.05) / (lo + 0.05) >= 4.5, `${((hi + 0.05) / (lo + 0.05)).toFixed(2)} to 1`);
});

// Acts one to three and the Isles. The last act's river is a glow in the night,
// and act four is up above the clouds.
test('no river, hill or rare district in the drop is lighter than a floor', () => {
  const darkest = Math.min(...tops.map(([, c]) => c.L));
  for (const look of ['meadow', 'row', 'works']) {
    for (const k of ['river', 'hill', 'warm', 'light']) {
      for (const c of [QUILT[look][k]].flat()) assert.ok(lab(c).L <= darkest, `${look} ${k} is L ${lab(c).L.toFixed(0)} against ${darkest.toFixed(0)}`);
    }
  }
});
