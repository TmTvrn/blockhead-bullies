// Welds a rig into one picture. Every part stays a joint that the animation
// moves as before, but the whole body reaches the screen in a single draw.
// A part that changes its shape in the middle of a move draws itself, and so
// does a spring, which is never the same shape twice.
import * as T from 'three';

const welded = new Map();
const inverse = new T.Matrix4();
const local = new T.Matrix4();
const KEYS = ['position', 'normal', 'color'];
const version = (g) => g.attributes.position.version;
const restless = (g) => g.attributes.position?.usage === T.DynamicDrawUsage;

// The parts one after the other, each vertex marked with its joint.
function join(parts) {
  const key = parts.map((p) => p.shape.id).join();
  if (welded.has(key)) return welded.get(key);
  let count = 0;
  for (const { shape } of parts) count += shape.index ? shape.index.count : shape.attributes.position.count;
  const out = Object.fromEntries(KEYS.map((k) => [k, new Float32Array(count * 3)]));
  const index = new Uint8Array(count * 4);
  const weight = new Uint8Array(count * 4);
  let at = 0;
  parts.forEach(({ shape }, joint) => {
    const n = shape.index ? shape.index.count : shape.attributes.position.count;
    for (let i = 0; i < n; i++, at++) {
      const v = shape.index ? shape.index.getX(i) : i;
      for (const k of KEYS) {
        const from = shape.attributes[k];
        out[k][at * 3] = from.getX(v);
        out[k][at * 3 + 1] = from.getY(v);
        out[k][at * 3 + 2] = from.getZ(v);
      }
      index[at * 4] = joint;
      weight[at * 4] = 255;
    }
  });
  const g = new T.BufferGeometry();
  for (const k of KEYS) g.setAttribute(k, new T.BufferAttribute(out[k], 3));
  g.setAttribute('skinIndex', new T.BufferAttribute(index, 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4, true));
  g.userData.shared = true;
  welded.set(key, g);
  return g;
}

class Joints extends T.Skeleton {
  constructor(root, parts) {
    super(parts.map(() => null), parts.map(() => new T.Matrix4()));
    this.root = root;
    this.parts = parts;
  }

  update() {
    const { parts, boneMatrices, boneTexture } = this;
    inverse.copy(this.root.matrixWorld).invert();
    for (let i = 0; i < parts.length; i++) {
      const { on, mesh } = parts[i];
      if (on) local.multiplyMatrices(inverse, mesh.matrixWorld).toArray(boneMatrices, i * 16);
      else boneMatrices.fill(0, i * 16, i * 16 + 16);
    }
    if (boneTexture) boneTexture.needsUpdate = true;
  }
}

// `material` is the paint most of the rig shares. Call sync() after every pose.
export function weld(root, material) {
  // Its own paint, so the two never fight over one shader. The tint is shared.
  const loose = material.clone();
  loose.color = material.color;
  loose.emissive = material.emissive;
  const parts = [];
  root.traverse((mesh) => {
    if (!mesh.isMesh || mesh.material !== material) return;
    mesh.material = loose;
    if (mesh.geometry.attributes.position?.count && !restless(mesh.geometry)) parts.push({ mesh, shape: mesh.geometry, made: version(mesh.geometry), on: true });
  });
  const body = new T.SkinnedMesh(join(parts), material);
  body.name = 'weld';
  body.matrixAutoUpdate = false;
  body.boundingSphere = new T.Sphere(new T.Vector3(0, 1.2, 0), 4);
  // The joints are already measured from the root.
  body.bindMode = T.DetachedBindMode;
  body.bind(new Joints(root, parts), new T.Matrix4());
  root.add(body);

  function sync() {
    for (const p of parts) {
      const { mesh } = p;
      const same = mesh.geometry === p.shape && version(p.shape) === p.made;
      let shown = same;
      for (let o = mesh; shown && o !== root; o = o.parent) shown = o.visible;
      p.on = shown;
      mesh.layers.mask = same ? 0 : 1;
    }
  }
  sync();
  return { body, sync };
}
