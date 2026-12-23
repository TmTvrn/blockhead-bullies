import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { buildCity } from '../src/stage/courses/city.js';
import { buildValley } from '../src/stage/courses/valley.js';
import { FINALE } from '../src/stage/beats.js';
import { Stage } from '../src/stage/stage.js';
import { makeFortress } from '../src/render/stage/fortress.js';
import { Forge } from '../src/render/stage/forge.js';
import { hat } from '../src/render/stage/oom.js';
import { FIST, overhang, shopping } from '../src/render/stage/overhang.js';
import { makeWorks } from '../src/render/stage/works.js';

const ctx = (course) => ({ course, scene: new Scene(), lights: { now: { dusk: 1 } }, reduce: false });
const triangles = (root) => {
  let n = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const { position } = o.geometry.attributes;
    assert.ok(position.array.every(Number.isFinite), `${o.name} has a hole in it`);
    n += position.count / 3;
  });
  return n;
};

for (const [name, build, most] of [['valley', buildValley, 170000], ['city', buildCity, 130000]]) {
  test(`The iron of the ${name} is whole, and light enough`, () => {
    const course = build();
    const works = makeWorks(ctx(course));
    const n = triangles(works.root);
    assert.ok(n < most, `${n} triangles`);
    const stage = new Stage(course);
    works.update(stage, 1, 1 / 60);
    let town = 0;
    works.root.traverse((o) => { if (o.name === 'town') town = o.geometry.attributes.position.count / 3; });
    assert.ok(town < 14000, `${town} triangles of town`);
    works.dispose?.();
  });
}

test('Seen from another act the Overhang is a sketch', () => {
  for (let grown = 1; grown <= 5; grown++) {
    const f = new Forge();
    overhang(f, { grown, far: true });
    assert.ok(f.n < 5200, `${f.n} triangles in act ${grown}`);
  }
  const f = new Forge();
  for (const o of FIST) shopping(f, o, true);
  assert.ok(f.n < 3500, `${f.n} triangles of shopping`);
});

test('The hat follows his head, and is gone when they are', () => {
  const course = buildValley();
  const stage = new Stage(course, { from: course.bells.length - 1 });
  const fort = makeFortress(ctx(course));
  fort.bind(stage);
  const castle = fort.root.children[0];
  const lid = castle.children[0];
  fort.update(stage, 0, 1 / 60);
  const rest = lid.position.y;
  hat.y = 3;
  fort.update(stage, 0, 1 / 60);
  assert.ok(Math.abs(lid.position.y - rest - 3) < 1e-6);
  hat.y = 0;
  stage.finale = { from: stage.time - FINALE.sneeze - 1 };
  fort.update(stage, 0, 1 / 60);
  assert.ok(castle.visible && lid.position.z < -20);
  stage.finale.from = stage.time - FINALE.off - 0.1;
  fort.update(stage, 0, 1 / 60);
  assert.equal(castle.visible, false);
});
