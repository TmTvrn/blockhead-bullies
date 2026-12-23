import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { MODES } from '../src/modes/index.js';
import { buildCourse } from '../src/stage/course.js';
import { disc as round, rect } from '../src/stage/solids.js';
import { OURS, layGround } from '../src/render/stage/land.js';
import { makeAir } from '../src/render/stage/land/air.js';
import { cutChunk, cutPlank } from '../src/render/stage/land/chunk.js';
import { makeDrop } from '../src/render/stage/land/drop.js';
import { lieOfLand } from '../src/render/stage/land/lie.js';
import { dyeAt, inkFor } from '../src/render/stage/land/script.js';
import { Sheet, inset, reach, sides, without } from '../src/render/stage/land/shape.js';
import { makeLights } from '../src/render/stage/light.js';

const solid = (skin, poly, o = {}) => ({ id: skin, skin, poly, x: 10, z: -20, top: 3, depth: 4, gx: 0, gz: 0, held: 'chain', ...o });
const outside = (poly, x, z) => Math.max(...sides(poly).map(([nx, nz, d]) => nx * x + nz * z - d));
const paper = new T.MeshBasicMaterial();
const shapes = { square: rect(4, 4), long: rect(3, 9), wide: rect(28, 7, 2), cut: rect(18, 15, 3), swap: rect(1.6, 1.6) };
const cutOf = (s, o) => {
  const body = new Sheet();
  const lace = new Sheet();
  if (s.skin === 'plank') cutPlank(body, s);
  else cutChunk({ body, lace }, s, o);
  return { body, lace };
};
const area = (poly) => Math.abs(poly.reduce((sum, a, i) => {
  const b = poly[(i + 1) % poly.length];
  return sum + a[0] * b[1] - a[1] * b[0];
}, 0)) / 2;

const every = [];
for (const skin of OURS) for (const [name, poly] of Object.entries(shapes)) for (const gx of [0, 0.2]) every.push([`${skin} ${name} ${gx}`, solid(skin, poly, { gx })]);
for (const r of [2.3, 6, 14]) every.push([`round ${r}`, solid('lawn', round(r, 20), { round: true })]);

test('what you see is what you stand on', () => {
  const ray = new T.Raycaster();
  const down = new T.Vector3(0, -1, 0);
  for (const [name, s] of every) {
    const mesh = cutOf(s).body.mesh(paper);
    let seen = 0;
    let off = 0;
    for (let i = 0; i < 60; i++) {
      const x = (((i * 0.618) % 1) - 0.5) * 2 * reach(s.poly);
      const z = (((i * 0.377) % 1) - 0.5) * 2 * reach(s.poly);
      if (outside(s.poly, x, z) > -0.05) continue;
      seen++;
      ray.set(new T.Vector3(s.x + x, 40, s.z + z), down);
      const hit = ray.intersectObject(mesh)[0];
      if (!hit || Math.abs(hit.point.y - s.top - s.gx * x) > 0.02) off++;
    }
    // Boards leave a finger-wide gap.
    assert.ok(seen && off <= (s.skin === 'plank' ? seen * 0.25 : 0), `${name}: ${off} of ${seen}`);
  }
});

test('nothing sticks out more than 15 cm past the real edge', () => {
  for (const [name, s] of every) {
    const { body, lace } = cutOf(s);
    for (const at of [body.at, lace.at]) for (let i = 0; i < at.length; i += 3) {
      const e = outside(s.poly, at[i] - s.x, at[i + 2] - s.z);
      assert.ok(e <= 0.15, `${name} by ${e.toFixed(2)}`);
    }
  }
});

test('tops face up and cloth faces out', () => {
  const s = solid('lawn', rect(18, 15, 3));
  const { body, lace } = cutOf(s);
  let up = 0;
  for (let i = 0; i < body.normal.length; i += 9) if (body.at[i + 1] === s.top && body.at[i + 4] === s.top && body.at[i + 7] === s.top) {
    assert.ok(body.normal[i + 1] > 0.99);
    const [a, b, c] = [0, 3, 6].map((k) => [body.at[i + k], body.at[i + k + 2]]);
    up += area([a, b, c]);
  }
  assert.ok(Math.abs(up - area(s.poly)) < 0.5, 'the top is whole and never covered twice');
  for (let i = 0; i < lace.at.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => new T.Vector3(...lace.at.slice(i + k, i + k + 3)));
    const n = b.sub(a).cross(c.sub(a)).normalize();
    assert.ok(n.dot(new T.Vector3(...lace.normal.slice(i, i + 3))) > 0.5);
  }
});

test('every colour is paint', () => {
  for (const [name, s] of every) for (const o of [undefined, { foot: -40 }, { slab: true }]) {
    const { body, lace } = cutOf(s, o);
    for (const sheet of [body, lace]) {
      assert.equal(sheet.color.length, sheet.at.length, name);
      assert.ok([...sheet.color, ...sheet.at, ...sheet.normal].every(Number.isFinite), name);
    }
  }
});

test('a hole is really a hole', () => {
  const field = rect(20, 20);
  const hole = rect(6, 4, 1);
  const left = without(field, hole);
  assert.ok(Math.abs(left.reduce((sum, p) => sum + area(p), 0) - area(field) + area(hole)) < 1e-6);
  assert.deepEqual(inset(hole, 3), []);
});

for (const [name, mode] of Object.entries(MODES)) test(`${name}: the drop keeps its distance and its budget`, () => {
  const course = mode.build();
  const drop = makeDrop({ course });
  const lie = lieOfLand(course);
  let triangles = 0;
  for (const s of drop.books.sheets.values()) {
    triangles += s.triangles;
    for (const list of [s.at, s.color, s.uv]) assert.ok(list.every(Number.isFinite));
  }
  assert.ok(triangles < 60000, `${triangles} triangles`);
  for (const s of course.solids) {
    if (s.skin === 'none') continue;
    const low = s.top - s.depth;
    assert.ok(low - lie(s.x, s.z) > 18, `${s.id} is ${(low - lie(s.x, s.z)).toFixed(0)} m up`);
    for (const h of drop.hills) {
      if (Math.hypot(s.x - h.x, s.z - h.z) < reach(s.poly) + h.r) assert.ok(lie(h.x, h.z) + h.tall < low - 4, `a hill under ${s.id}`);
    }
  }
});

test('Old Oom has a bed, and nothing stands in front of his face', () => {
  const course = buildCourse();
  const { oom } = course;
  const drop = makeDrop({ course });
  for (const [x, z] of [[0, 0], [160, 0], [-110, 110], [0, 160]]) assert.ok(Math.abs(drop.lie(oom.x + x, oom.z + z) - oom.y) < 0.5);
  assert.ok(drop.lie(oom.x, oom.z + 310) > oom.y + 15);
  for (const o of [...drop.hills, ...drop.pits]) assert.ok(Math.abs(o.x - oom.x) > 130 || o.z > oom.z + 400, `something at ${o.x.toFixed(0)}, ${o.z.toFixed(0)}`);
});

test('the whole stage is laid in few pieces', () => {
  const course = buildCourse();
  const still = course.solids.filter((s) => OURS.has(s.skin) && !s.path && s.swap === undefined);
  const { bodies, laces } = layGround(still, lieOfLand(course), paper);
  assert.ok(bodies.length + laces.length <= 70, `${bodies.length} and ${laces.length}`);
});

test('light glides from act to act and settles', () => {
  const scene = new T.Scene();
  const lights = makeLights(scene, { shadows: false });
  const acts = [{ at: 0 }, { at: 1 }, { at: 2 }];
  const route = [{}, {}, {}];
  const air = makeAir({ scene, course: { acts, route }, lights });
  const stage = { act: 0, rail: { at: [0, 100, 200] }, camera: { spot: { s: 0 } } };
  air.bind(stage);
  const before = lights.now.mist.getHex();
  let last = lights.now.mist.clone();
  let jump = 0;
  for (let i = 0; i < 1500; i++) {
    stage.camera.spot.s = Math.min(120, i * 0.1);
    stage.act = stage.camera.spot.s >= 100 ? 1 : 0;
    air.update(stage, 1 / 60);
    const { mist } = lights.now;
    jump = Math.max(jump, Math.abs(mist.r - last.r), Math.abs(mist.g - last.g), Math.abs(mist.b - last.b));
    last = mist.clone();
  }
  assert.notEqual(before, last.getHex());
  assert.ok(jump < 0.02, `jumps by ${jump}`);
  assert.equal(lights.now.look, 'row');
  // Back to the start, and to a place with no road through it.
  air.bind({ act: 0, camera: { spot: { s: 0 } } });
  assert.equal(lights.now.mist.getHex(), before);
  for (let i = 0; i < 600; i++) air.update({ act: 2, camera: {} }, 1 / 60);
  assert.equal(lights.now.look, 'works');
});

test('no country shows its night by day, or its day by night', () => {
  const valley = buildCourse();
  const ink = inkFor(valley);
  assert.equal(ink('keep'), ink('haul'), 'act 5 lies on the same paper as act 4');
  assert.deepEqual(dyeAt(valley)(0), [1, 1, 1]);
  assert.ok(dyeAt(valley)(1).every((k) => k < 0.4), 'the dusk dyes it dark');
  const city = MODES.city.build();
  assert.notEqual(inkFor(city)('keep'), inkFor(city)('haul'));
  assert.deepEqual(dyeAt(city)(1).map((k) => +k.toFixed(6)), [1, 1, 1]);
  assert.ok(dyeAt(city)(0).every((k) => k > 1), 'the morning dyes it light');
});

test('every place gets a floor it can afford', () => {
  for (const [id, mode] of Object.entries(MODES)) {
    const drop = makeDrop({ course: mode.build() });
    const n = [...drop.books.sheets.values()].reduce((sum, s) => sum + s.triangles, 0);
    assert.ok(n > 1000 && n < 56000, `${id}: ${n} triangles`);
  }
});
