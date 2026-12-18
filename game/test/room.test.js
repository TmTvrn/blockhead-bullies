import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRoom } from '../src/render/room.js';

const DISTRICT_NAMES = [
  'Alarm Alley',
  'Copper Line',
  'Glass Gardens',
  'Spindle Mill',
  'Hush Harbor',
  'Crown Court',
];

function checkRoom(room, expectedName) {
  assert.equal(room.name, expectedName);
  assert.equal(room.children.length, 2);

  const lit = room.getObjectByName('Court and stands');
  const lamps = room.getObjectByName('Marquee lamps');
  assert.ok(lit?.isMesh);
  assert.ok(lamps?.isMesh);
  assert.ok(lit.material.isMeshLambertMaterial);
  assert.ok(lamps.material.isMeshBasicMaterial);
  assert.equal(lamps.material.toneMapped, false);

  for (const mesh of [lit, lamps]) {
    const pos = mesh.geometry.attributes.position;
    const col = mesh.geometry.attributes.color;
    assert.ok(pos && pos.count > 0 && pos.count % 3 === 0);
    assert.equal(col.count, pos.count);
    assert.ok(pos.array.every(Number.isFinite), `${expectedName} ${mesh.name} position`);
    assert.ok(col.array.every(Number.isFinite), `${expectedName} ${mesh.name} color`);
  }
  const normals = lit.geometry.attributes.normal;
  assert.equal(normals.count, lit.geometry.attributes.position.count);
  assert.ok(normals.array.every(Number.isFinite), `${expectedName} normals`);
}

test('makeRoom builds valid finite geometry for default, all six districts, and out-of-range fallback', () => {
  checkRoom(makeRoom(), 'Crown Court');
  for (const [district, name] of DISTRICT_NAMES.entries()) {
    checkRoom(makeRoom(district), name);
  }
  checkRoom(makeRoom(-1), 'Crown Court');
  checkRoom(makeRoom(99), 'Crown Court');
});
