import test from 'node:test';
import assert from 'node:assert/strict';
import { APART, PRESS, roomOf, shapeOf } from '../../src/core/space.js';
import { nameLines, pickerPlan } from '../../src/ui/pages/pickerPlan.js';
import { resultsPlan } from '../../src/ui/pages/resultsPlan.js';
import { BULLIES } from '../../src/game/foes/lineup.js';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
const WINDOWS = [
  [667, 375], [844, 390, { ...NONE, left: 47, right: 47, bottom: 21 }], [375, 667], [390, 844, { ...NONE, top: 47, bottom: 34 }],
  [820, 1180], [1180, 820], [1280, 720], [2560, 1080],
];
const each = (name, check) => WINDOWS.forEach(([w, h, safe = NONE]) => test(`${name}, ${w} x ${h}`, () => check(w, h, safe)));

const EPS = 0.01;
const inside = (b, room, name) => assert.ok(b.x >= room.left - EPS && b.y >= room.top - EPS && b.x + b.w <= room.right + EPS && b.y + b.h <= room.bottom + EPS, `${name} is inside`);
const apart = (a, b) => Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h);

each('the staff wall: everything can be pressed and nothing touches', (w, h, safe) => {
  const S = pickerPlan(w, h, safe, BULLIES.length);
  const { size, x, y, at } = S.grid;
  const buttons = [S.back, S.go];
  for (let i = 0; i < 3; i++) buttons.push({ x: S.tiers.x + i * S.tiers.step, y: S.tiers.y, w: S.tiers.size, h: S.tiers.size });
  BULLIES.forEach((_, i) => buttons.push({ x: x + at(i)[0], y: y + at(i)[1], w: size, h: size }));
  buttons.forEach((b, i) => {
    assert.ok(Math.min(b.w, b.h) * S.u >= PRESS - EPS, `button ${i} fits a thumb`);
    inside(b, S.room, `button ${i}`);
    buttons.slice(0, i).forEach((o, j) => assert.ok(apart(b, o) * S.u >= APART - EPS, `${i} and ${j} are apart`));
  });
  for (const { name } of BULLIES) {
    const lines = nameLines(name.toUpperCase().split(' '), S);
    lines.forEach((l) => {
      inside(l, S.room, name);
      assert.ok(l.h * S.u >= 30, `${name} is large`);
      assert.ok(apart(l, S.back) >= 0, `${name} leaves the way back free`);
      assert.ok(l.y + l.h <= S.tip.y, `${name} stands on the tip`);
    });
    if (lines[1]) assert.ok(apart(...lines) >= 0);
  }
  assert.ok(S.tip.y + S.tip.h < y);
});

const RUNS = { 'ten friends': { rows: 2, hums: 10 }, 'fourteen, five missing': { rows: 3, hums: 14, said: true }, 'the whole city': { rows: 3, hums: 24, said: true }, 'an arena': { rows: 2 } };
for (const [what, run] of Object.entries(RUNS)) {
  each(`the results, ${what}: from the word to the menu, one after the other`, (w, h, safe) => {
    const { tall, short } = shapeOf(w, h);
    const u = tall ? w / 1000 : Math.min(w / 1600, h / 1000);
    const S = { u, W: w / u, H: h / u, tall, short, room: roomOf(w, h, u, safe) };
    const p = resultsPlan(S, run);
    const parts = [p.verdict, { y: p.figures.y, h: p.figures.h + p.figures.slip }, p.friends, p.left, { y: p.menu.y, h: p.menu.height }].filter(Boolean);
    parts.forEach((b, i) => {
      inside({ x: p.x, w: p.width, ...b }, S.room, `part ${i}`);
      if (i) assert.ok(b.y > parts[i - 1].y + parts[i - 1].h, `part ${i} is below the one before`);
    });
    assert.ok(p.menu.pitch * u >= PRESS - EPS);
    if (p.friends) {
      assert.ok(p.friends.size * u >= 19, `a friend is ${p.friends.size * u} px`);
      assert.ok(p.friends.per * p.friends.size * 1.12 <= p.width + EPS);
    }
    assert.ok(p.grade.right <= S.room.right + EPS && p.grade.bottom <= S.room.bottom + EPS);
    assert.ok(tall ? p.grade.bottom < p.verdict.y : p.pip.x - p.pip.size * 0.48 > p.x + p.width, 'he keeps off the words');
  });
}
