// Many sheets of land in one draw call. Each piece is still left out by itself
// when it is behind the camera or cannot throw a shadow into the picture.
import * as T from 'three';
import { Sheet } from './shape.js';

const { floor } = Math;
const ball = new T.Sphere();

export function batch(sheets, material, name) {
  const mesh = new T.BatchedMesh(sheets.length, sheets.reduce((n, s) => n + s.at.length / 3, 0), 0, material);
  for (const s of sheets) {
    const shape = s.shape();
    mesh.addInstance(mesh.addGeometry(shape));
    shape.dispose();
  }
  mesh.name = name;
  mesh.userData.under = sheets.map((s) => s.under);
  return mesh;
}

export function show(mesh, i, seen) {
  if (seen !== mesh.getVisibleAt(i)) mesh.setVisibleAt(i, seen);
}
// Only what begins less than `far` metres away.
export function within(mesh, eye, far) {
  const { under } = mesh.userData;
  for (let i = 0; i < mesh.instanceCount; i++) {
    const { center, radius } = mesh.getBoundingSphereAt(i, ball);
    show(mesh, i, under[i] || eye.distanceTo(center) - radius < far);
  }
}

// Sheets by place, so that whatever is behind the camera is never drawn.
export class Atlas {
  constructor(span) {
    this.span = span;
    this.sheets = new Map();
  }

  // What lies `under` everything else stays when the mist takes the rest, or
  // the sky would show through.
  at(x, z, under = false) {
    const key = `${floor(x / this.span)},${floor(z / this.span)}${under ? ' under' : ''}`;
    if (!this.sheets.has(key)) this.sheets.set(key, Object.assign(new Sheet(), { under }));
    return this.sheets.get(key);
  }

  meshes(material, name) {
    return [batch([...this.sheets.values()].filter((s) => s.at.length), material, name)];
  }
}
