// Many of the same that move. Each one is asked on its own whether it is in the picture, how fine it must be, and whether its shadow falls into the picture:
// so a hall full of rollers costs the two he stands before, and not all of them.
//   const f = new Flock(geometry, material, n, { name, cast, receive, order }).addTo(ctx, group);   f.count, f.setMatrixAt(i, matrix) like an InstancedMesh
// view/engine/kit.js calls gather() once a picture. Two draws: the near ones, and a lighter shape for the far ones and for every shadow.
import * as T from 'three';
import { lighter, reachOf } from './chunks.js';

const { hypot, max, min, sqrt } = Math;
export const FAR = 24; // metres on the highest quality, as in a herd: from here on the lighter shape, and from DISTANT on an even lighter one
const DISTANT = 55;
const ERRORS = [0.003, 0.012, 0.04]; // metres
const flocks = new WeakMap();
// All flocks of a level.
export function flocksOf({ scene }) {
  if (!flocks.has(scene)) flocks.set(scene, []);
  return flocks.get(scene);
}

// The surfaces give every instance marks of its own, by its number in the list. Here the list holds only what is in the picture, so that number changes
// when the camera turns, and the marks would jump: this copy of the material asks for the number in the flock instead. Uniforms stay shared.
const copies = new WeakMap();
function numbered(m) {
  if (copies.has(m)) return copies.get(m);
  const { userData } = m;
  m.userData = {}; // clone() would write it out as text
  const c = m.clone();
  c.userData = m.userData = userData;
  c.name = m.name;
  c.defines = { ...m.defines };
  c.customProgramCacheKey = () => m.customProgramCacheKey() + '|flock';
  c.onBeforeCompile = (s, r) => {
    m.onBeforeCompile(s, r);
    if (s.vertexShader.includes('gl_InstanceID'))
      s.vertexShader = 'attribute float aNumber;\n' + s.vertexShader.replaceAll('gl_InstanceID', 'int(aNumber)');
  };
  c.onBeforeRender = (...all) => {
    m.onBeforeRender(...all);
    c.uniformsNeedUpdate ||= m.uniformsNeedUpdate;
  };
  copies.set(m, c);
  return c;
}
// The same shape, with the numbers of those that m draws.
function withNumbers(g, m) {
  const o = new T.BufferGeometry();
  for (const name in g.attributes) o.setAttribute(name, g.attributes[name]);
  o.setAttribute('aNumber', m.userData.numbers);
  o.setIndex(g.index);
  o.boundingSphere = g.boundingSphere;
  return o;
}

function draw(geometry, material, n, { name, receive, order }) {
  const m = new T.InstancedMesh(geometry, numbered(material), n);
  m.name = name ?? material.name;
  m.receiveShadow = !!receive;
  m.renderOrder = order ?? 0;
  m.frustumCulled = m.matrixAutoUpdate = m.visible = false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.userData.numbers = new T.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(T.DynamicDrawUsage);
  m.geometry = withNumbers(geometry, m);
  m.userData.always = true; // view/engine/light.js: nothing to measure here
  return m;
}
function send(m, n) {
  for (const a of [m.instanceMatrix, m.userData.numbers]) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * a.itemSize);
    a.needsUpdate = n > 0;
  }
}

export class Flock {
  constructor(geometry, material, n, options = {}) {
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const near = draw(geometry, material, n, options),
      far = draw(geometry, material, n, options);
    Object.assign(this, {
      count: n,
      geometry,
      near,
      far,
      at: new Float32Array(n * 16),
      balls: new Float32Array(n * 4), // middle and radius of each, as they stand now; radius 0: not there
      shapes: null, // of the far ones: light, lighter
      size: 0, // what the shapes are made for: how many metres a unit of theirs is
      known: false, // whether one has ever stood there: until then the size is a guess
      reach: 0,
      casts: !!options.cast,
      group: null,
    });
    // The far ones stand first in their list, then those that only throw a shadow.
    let shown = 0;
    far.onBeforeShadow = () => {
      shown = far.count;
      far.count = far.userData.shadows;
    };
    far.onAfterShadow = () => (far.count = shown);
  }
  addTo(ctx, group) {
    this.group = group;
    group.add(this.near, this.far);
    flocksOf(ctx).push(this);
    return this;
  }
  setMatrixAt(i, m) {
    m.toArray(this.at, i * 16);
  }
  shape(size) {
    this.size = size;
    let last = this.geometry;
    const [fine, ...light] = ERRORS.map((e) => (last = lighter(this.geometry, e, size) ?? last));
    this.near.geometry = withNumbers(fine, this.near);
    this.shapes = light.map((g) => withNumbers(g, this.far));
    this.reach = min(105, reachOf(this.geometry.boundingSphere.radius * 1.5));
  }
  // Where they stand. => how far the whole flock is from `eye`
  measure(eye) {
    const { at, balls, count } = this,
      { center: c, radius } = this.geometry.boundingSphere,
      low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity];
    let size = 0;
    for (let i = 0; i < count; i++) {
      const o = i * 16,
        b = i * 4,
        s = sqrt(
          max(
            at[o] ** 2 + at[o + 1] ** 2 + at[o + 2] ** 2,
            at[o + 4] ** 2 + at[o + 5] ** 2 + at[o + 6] ** 2,
            at[o + 8] ** 2 + at[o + 9] ** 2 + at[o + 10] ** 2,
          ),
        );
      balls[b + 3] = s > 1e-3 ? s * radius : 0;
      if (!balls[b + 3]) continue;
      size = max(size, s);
      for (let k = 0; k < 3; k++) {
        const v = at[o + k] * c.x + at[o + 4 + k] * c.y + at[o + 8 + k] * c.z + at[o + 12 + k];
        balls[b + k] = v;
        low[k] = min(low[k], v);
        high[k] = max(high[k], v);
      }
    }
    if (!size) return Infinity;
    if (size > this.size * 1.5 || (!this.known && size < this.size / 2)) this.shape(size);
    this.known = true;
    const [x, y, z] = low.map((v, k) => (v + high[k]) / 2);
    return hypot(eye.x - x, eye.y - y, eye.z - z) - hypot(high[0] - x, high[1] - y, high[2] - z) - radius * size - 4;
  }
  // light: { at, way, wide } the beam that throws shadows, z: ctx.detail
  gather(eye, seen, light, z) {
    const { near, far, at, balls, count } = this,
      d = this.measure(eye),
      shown = d < this.reach * z,
      casts = this.casts && d < (this.reach < 40 ? 16 : 28) * (0.4 + 0.6 * z);
    let a = 0,
      b = 0,
      closest = Infinity;
    const put = (m, n, i) => {
      const to = m.instanceMatrix.array;
      m.userData.numbers.array[n] = i;
      for (let k = 0; k < 16; k++) to[n * 16 + k] = at[i * 16 + k];
    };
    for (let i = 0; shown && i < count; i++) {
      const [x, y, w, r] = [balls[i * 4], balls[i * 4 + 1], balls[i * 4 + 2], balls[i * 4 + 3]];
      if (!r) continue;
      const e = hypot(eye.x - x, eye.y - y, eye.z - w) - r,
        isNear = e < FAR * z;
      if (!isNear) closest = min(closest, e); // also of those behind him: turning the camera changes no shape
      if (seen.ball(x, y, w, r)) isNear ? put(near, a++, i) : put(far, b++, i);
    }
    far.count = b;
    for (let i = 0; casts && i < count; i++) {
      const [x, y, w, r] = [balls[i * 4], balls[i * 4 + 1], balls[i * 4 + 2], balls[i * 4 + 3]];
      if (!r || !light.hits(x, y, w, r) || !seen.shade(x, y, w, r)) continue;
      const isIn = seen.ball(x, y, w, r) && hypot(eye.x - x, eye.y - y, eye.z - w) - r >= FAR * z;
      if (!isIn) put(far, b++, i);
    }
    near.count = a;
    near.visible = a > 0;
    far.visible = b > 0;
    far.castShadow = casts;
    far.userData.shadows = b;
    // While they throw shadows always the same shape, whatever the camera looks at: a shadow that changes on what stands in it is seen.
    if (b) far.geometry = this.shapes[!casts && closest > DISTANT * z ? 1 : 0];
    if (a) send(near, a);
    if (b) send(far, b);
  }
}
