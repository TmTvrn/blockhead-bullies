// What every effect is made of: one instanced mesh per kind, filled anew each frame from fixed arrays, so one draw call each and no garbage.
import * as T from 'three';
export const { sin, cos, abs, min, max, floor, sqrt, random, exp, hypot, sign, PI } = Math;
export const TAU = 2 * PI,
  clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x),
  smooth = (a, b, x) => ((x = clamp01((x - a) / (b - a))), x * x * (3 - 2 * x)),
  rnd = (a = 1) => (random() * 2 - 1) * a,
  hash = (n) => ((n = sin(n * 91.713 + 7.31) * 43758.5453), n - floor(n));
export const COLORS = {
  red: '#b3110f',
  blue: '#1f47a6',
  yellow: '#f2b31c',
  black: '#1b1a1e',
  steel: '#b9b4ae',
  brass: '#c79a4c',
  gold: '#ffc63a',
  cream: '#fff3d6',
  white: '#ffffff',
  ink: '#171014',
};
const known = new Map();
export const paint = (name) => {
  let c = known.get(name);
  if (!c) known.set(name, (c = new T.Color(COLORS[name] ?? name)));
  return c;
};
export const NOISE = `float h1(float n){return fract(sin(n*91.713)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n1(float x){float i=floor(x),f=fract(x);return mix(h1(i),h1(i+1.),f*f*(3.-2.*f));}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
  float fb(vec2 p){return n2(p)*.5+n2(p*2.03+7.)*.3+n2(p*4.1+3.)*.2;}`;
// Colors go out multiplied by their cover: cover 0 adds light, cover 1 hides what is behind. Light and ink share one draw this way.
export const OVER = {
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendEquation: T.AddEquation,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
};
// Colors are worked out as light and written for the screen, past the tone curve.
export const OUT = `vec4 show(vec3 c,float cover,float a){return vec4(pow(max(c,0.),vec3(1./2.2))*a,cover*a);}`;
export class Pool {
  constructor(base, n, fields, material, order = 6) {
    const g = new T.InstancedBufferGeometry();
    g.index = base.index;
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    this.n = n;
    this.count = 0;
    this.a = {};
    this.list = [];
    for (const k in fields) {
      const a = new T.InstancedBufferAttribute(new Float32Array(n * fields[k]), fields[k]);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute(k, a);
      this.a[k] = a.array;
      this.list.push(a);
    }
    this.mesh = new T.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.mesh.visible = false;
    this.g = g;
  }
  clear() {
    this.count = 0;
  }
  // Index of a free place, or -1.
  next() {
    return this.count < this.n ? this.count++ : -1;
  }
  flush() {
    const c = this.count;
    this.g.instanceCount = c;
    this.mesh.visible = c > 0;
    if (c)
      for (let i = 0; i < this.list.length; i++) {
        const a = this.list[i];
        a.clearUpdateRanges();
        a.addUpdateRange(0, c * a.itemSize);
        a.needsUpdate = true;
      }
  }
}
export const put4 = (a, i, x, y, z, w) => {
  i *= 4;
  a[i] = x;
  a[i + 1] = y;
  a[i + 2] = z;
  a[i + 3] = w;
};
// The place, way and scale of an attached effect, worked out from its object without making anything.
const q = new T.Quaternion(),
  s = new T.Vector3(),
  t = new T.Vector3();
export class Seat {
  constructor(object, o) {
    this.object = object;
    this.at = new T.Vector3(...(o.at ?? [0, 0, 0]));
    this.way = new T.Vector3(...(o.axis ?? o.dir ?? [0, 0, 1])).normalize();
    this.p = new T.Vector3();
    this.d = new T.Vector3();
    this.k = 1;
  }
  read() {
    const o = this.object;
    o.updateWorldMatrix(true, false);
    o.matrixWorld.decompose(t, q, s);
    this.k = (abs(s.x) + abs(s.y) + abs(s.z)) / 3;
    this.p.copy(this.at).applyMatrix4(o.matrixWorld);
    this.d.copy(this.way).applyQuaternion(q);
    return this;
  }
}
// Two directions square to `d`.
export function square(d, a, b) {
  if (abs(d.y) < 0.9) a.set(0, 1, 0);
  else a.set(1, 0, 0);
  a.cross(d).normalize();
  b.crossVectors(d, a);
}
