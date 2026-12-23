import assert from 'node:assert/strict';
import test from 'node:test';
import { buildValley } from '../../src/modes/valley/course.js';
import { makeFlora } from '../../src/view/nature/flora.js';
import { leave } from '../../src/game/hums/company.js';
import { GAGS, SKITS } from '../../src/game/hums/gags.js';
import { Stage } from '../../src/game/stage.js';
import { NONE, block, lab, named, run } from '../lab.js';

const hum = (more = {}) => ({ id: 'a', kind: 'hum', x: 0, y: 0, z: -4, held: 'box', secret: false, ...more });
const boing = (more = {}) => ({ kind: 'boing', x: 0, y: 0, z: -12, yaw: 0, ...more });
const walk = () => ({ z: -1 });

test('a Hum in a cage whimpers until somebody comes, and then he hops', () => {
  const s = lab({ hums: [hum({ z: -11 })] });
  const heard = named(run(s, 8), 'whimper');
  assert.ok(heard.length >= 2);
  assert.equal(typeof heard[0].note, 'number');
  assert.equal(s.hums.list[0].mood, 'whimper');
  run(s, 1, walk);
  assert.notEqual(s.hums.list[0].mood, 'whimper');
});

test('ripping a cage in passing frees him and costs no speed', () => {
  const s = lab({ hums: [hum({ x: 0.9, z: -5 })] });
  let pressed = false;
  const events = run(s, 1.4, (stage) => {
    const hand = !pressed && stage.focus?.kind === 'cage';
    pressed ||= hand;
    return { z: -1, hand };
  });
  assert.equal(named(events, 'cageGrab').length, 1);
  assert.equal(named(events, 'cageBreak')[0].kind, 'box');
  assert.equal(named(events, 'humFree').length, 1);
  assert.equal(s.freed, 1);
  assert.ok(s.hero.z < -8);
});

test('one punch opens a cage, a big one takes three', () => {
  const s = lab({ hums: [hum(), hum({ id: 'b', kind: 'large', x: 30 })] });
  const [small, large] = s.hums.list;
  small.target.hit(s, { dmg: 1, yaw: 0 });
  assert.ok(small.free);
  large.target.hit(s, { dmg: 1, yaw: 0 });
  large.target.hit(s, { dmg: 1, yaw: 0 });
  assert.ok(!large.free);
  large.target.hit(s, { dmg: 1, yaw: 0 });
  assert.ok(large.free);
});

test('company never stands between Pip and the lens, and keeps its side', () => {
  const s = lab({ hums: [-2, 0, 2].map((x, i) => hum({ id: `h${i}`, x })) });
  const { list } = s.hums;
  for (const h of list) s.hums.release(h);
  run(s, 2.6);
  const slots = list.map((h) => h.slot);
  assert.equal(new Set(slots).size, 3);
  let hidden = 0;
  const from = s.time;
  run(s, 6, ({ hero, time }) => {
    // The play camera is due south and 34 degrees up.
    for (const h of list) {
      const y = h.y - hero.y;
      const z = h.z - hero.z;
      if (Math.abs(h.x - hero.x) < 0.9 && Math.abs(y * 0.83 - z * 0.56) < 1 && y * 0.56 + z * 0.83 > 0.3) hidden++;
    }
    return { x: Math.sin((time - from) * 2.2) > 0 ? 1 : -1, z: -1 };
  });
  assert.ok(hidden < 12, `${hidden} ticks`);
  leave(s.hums, list[0]);
  run(s, 0.1);
  assert.deepEqual([list[1].slot, list[2].slot], slots.slice(1));
});

test('freed between Pip and the lens, he steps out of the picture', () => {
  const s = lab({ hums: [hum({ z: 2 })] });
  const [h] = s.hums.list;
  s.hums.release(h);
  run(s, 1);
  assert.equal(h.state, 'cheer');
  assert.ok(Math.abs(h.x - s.hero.x) > 1.3);
});

test('free, he cheers, keeps Pip company and flies home', () => {
  const s = lab({ hums: [hum()] });
  const [h] = s.hums.list;
  s.hums.release(h);
  run(s, 3);
  assert.equal(h.state, 'follow');
  run(s, 1, walk);
  assert.ok(Math.hypot(h.x - s.hero.x, h.z - s.hero.z) < 4);
  run(s, 17);
  assert.equal(h.state, 'gone');
  for (const k of ['x', 'y', 'z', 'yaw', 'spin']) assert.ok(Number.isFinite(h[k]));
});

test('no more than three keep him company at a time', () => {
  const s = lab({ hums: [0, 1, 2, 3, 4].map((i) => hum({ id: `h${i}`, x: i * 2 - 4 })) });
  for (const h of s.hums.list) s.hums.release(h);
  run(s, 3);
  assert.equal(s.hums.list.filter((h) => h.state === 'follow').length, 3);
});

test('a hidden Hum without a cage hums and is found by walking up to him', () => {
  const s = lab({ hums: [hum({ held: null, secret: true, kind: 'hider', z: -10 })] });
  assert.ok(named(run(s, 4), 'humCheer').length >= 1);
  assert.equal(s.freed, 0);
  const events = run(s, 2, walk);
  assert.equal(named(events, 'humFree').length, 1);
  assert.equal(named(events, 'cageBreak').length, 0);
});

test('a scene ends when somebody spots Pip, and pays when the last one is down', () => {
  const s = lab({
    foes: [boing({ id: 'p', x: -2 }), boing({ id: 'q', x: 2 })], hums: [hum({ held: 'scene', z: -12 })],
    scenes: [{ kind: 'pass', x: 0, y: 0, z: -12, yaw: 0, r: 8, foes: ['p', 'q'], hums: ['a'] }],
  });
  const [h] = s.hums.list;
  run(s, 1);
  assert.ok(s.foes.every((f) => !f.awake));
  assert.ok(h.target.dead);
  run(s, 1.2, (stage) => ({ z: stage.hero.z > -5 ? -1 : 0 }));
  assert.ok(s.foes.every((f) => f.awake));
  assert.ok(!h.free);
  for (const f of s.foes) f.hit(s, { dmg: 9, yaw: 0, x: f.x, y: 1, z: f.z, kind: 'punch' });
  run(s, 0.6);
  assert.ok(h.free);
});

test('freed Hums stay free after a bell and come to the last ring', () => {
  const s = lab({ hums: [hum(), hum({ id: 'b', x: 5 })] });
  s.hums.release(s.hums.list[0]);
  s.hums.load(s.hums.save());
  assert.equal(s.hums.list[0].state, 'gone');
  assert.equal(s.freed, 1);
  s.course.ring = { x: 0, y: 0, z: 0, r: 12, gap: 1 };
  s.boss = { kind: 'king' };
  s.hums.tick(1 / 120);
  assert.deepEqual(s.hums.list.map((h) => h.state), ['seat', 'held']);
  for (let i = 0; i < 400; i++) s.hums.tick(1 / 120);
  const { x, y, z } = s.hums.list[0];
  assert.ok(Math.abs(Math.hypot(x, z) - 12.15) < 0.1);
  assert.ok(y > 0.5 && y < 2);
});

test('the same second twice gives the same Hums', () => {
  const go = () => {
    const s = lab({ hums: [hum(), hum({ id: 'b', x: 3, held: 'jar' })], solids: [block(9, 1, 0)] });
    s.hums.release(s.hums.list[0]);
    run(s, 4, (_, i) => ({ ...NONE, x: Math.sin(i / 50), z: -0.4 }));
    return s.hums.list.map((h) => [h.x, h.y, h.z, h.mood]);
  };
  assert.deepEqual(go(), go());
});

test('the course only asks for scenes and parts that exist', () => {
  const course = buildValley();
  const { scenes } = new Stage(course).hums;
  assert.ok(scenes.length >= 7);
  for (const { data, gag, foes, hums } of scenes) {
    assert.deepEqual(foes.map((f) => f.kind).sort(), [...gag.foes].sort(), data.kind);
    assert.equal(hums.length, gag.hums, data.kind);
    assert.equal(hums[0].large, !!gag.large, data.kind);
  }
});

test('every gag runs its loop without a hole in it', () => {
  for (const [kind, gag] of Object.entries({ ...GAGS, ...SKITS })) {
    const n = gag.hums || 0;
    const s = lab({
      start: { z: 30 }, foes: gag.foes.map((k, i) => boing({ id: `f${i}`, kind: k, z: 0 })), hums: Array.from({ length: n }, (_, i) => hum({ id: `h${i}`, held: 'scene', z: 0 })),
      scenes: [{ kind, x: 0, y: 0, z: 0, yaw: 0, foes: gag.foes.map((_, i) => `f${i}`), hums: Array.from({ length: n }, (_, i) => `h${i}`) }],
    });
    run(s, gag.time + 0.5, () => NONE, (stage) => {
      for (const o of [...stage.foes, ...stage.hums.list]) for (const k of ['x', 'y', 'z', 'yaw']) assert.ok(Number.isFinite(o[k]), `${kind} ${k}`);
    });
    assert.ok(s.foes.every((f) => !f.awake && !f.dead), kind);
  }
});

test('the hill breathes, and stirs when the first one comes home', () => {
  const s = lab({ hums: [hum({ x: 30 })], oom: { x: 0, y: -70, z: -790 } });
  const before = run(s, 8);
  assert.equal(named(before, 'oomBreath').length, 1);
  assert.equal(named(before, 'oomStir').length, 0);
  s.hums.release(s.hums.list[0]);
  assert.equal(named(run(s, 3), 'oomStir').length, 1);
});

test('plants keep off the way, off the scenes and off the captives', () => {
  const course = buildValley();
  const { plants } = makeFlora({ course, shade() {} });
  assert.ok(plants.length > 200);
  const near = (list, room) => plants.filter((p) => list.some((o) => Math.abs(o.y - p.y) < 2 && Math.hypot(o.x - p.x, o.z - p.z) < room));
  assert.deepEqual(near(course.scenes, 4), []);
  assert.deepEqual(near(course.hums, 1.2), []);
  assert.deepEqual(near([course.start], 2), []);
});
