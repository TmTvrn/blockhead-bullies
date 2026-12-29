// His two long things, both bent anew every frame: the clock spring he has for a tail and the cable of his winch.
import * as T from 'three';
const { sin, cos, PI, max, min, hypot, sqrt } = Math;

// A fat cast bar, painted blue, bare only on its narrow bevels, thinner towards the end. frames(i) fills point, tangent and width axis of ring i; the strip lies in the space of its parent.
export const LONG = 14.4,
  RINGS = 109,
  STEP = LONG / (RINGS - 1); // from ring to ring
export const wide = (u) => 1.0 - 0.28 * u,
  thick = (u) => 0.48 - 0.18 * u; // full width and thickness at u = 0..1 of its length
export class Strip {
  constructor() {
    const b = 0.065,
      n = RINGS,
      I = [],
      g = new T.BufferGeometry();
    this.b = b;
    this.n = n;
    // Around: eight flat faces, two points each. [side sign, thickness sign] of the corners, and how bare the metal is.
    this.pos = new Float32Array(n * 16 * 3);
    this.nor = new Float32Array(n * 16 * 3);
    const bare = new Float32Array(n * 16),
      at = new Float32Array(n * 16 * 2);
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 16; k++) {
        const f = k >> 1;
        bare[i * 16 + k] = f % 2 ? 1 : 0;
        at[(i * 16 + k) * 2] = (i / (n - 1)) * LONG;
        at[(i * 16 + k) * 2 + 1] = f % 2 ? 1 : (k % 2 ? 1 : -1) * (f > 3 ? -1 : 1);
      }
    for (let i = 0; i < n - 1; i++)
      for (let f = 0; f < 8; f++) {
        const a = i * 16 + f * 2,
          c = a + 16;
        I.push(a, c + 1, a + 1, a, c, c + 1);
      }
    for (const [r, flip] of [
      [0, 0],
      [n - 1, 1],
    ])
      for (let f = 1; f < 7; f++) {
        const o = r * 16;
        flip ? I.push(o, o + f * 2, o + f * 2 + 1) : I.push(o, o + f * 2 + 1, o + f * 2);
      }
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('normal', new T.BufferAttribute(this.nor, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('bare', new T.BufferAttribute(bare, 1));
    g.setAttribute('lay', new T.BufferAttribute(at, 2));
    g.setIndex(I);
    const m = new T.MeshPhysicalMaterial({
      color: '#1c46b4',
      roughness: 0.34,
      metalness: 0,
      clearcoat: 0.7,
      clearcoatRoughness: 0.12,
      side: T.DoubleSide,
    });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float bare;attribute vec2 lay;varying float vBare;varying vec2 vLay;',
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBare=bare;vLay=lay;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying float vBare;varying vec2 vLay;float iron;float primer;
float ha(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float na(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+1.),f.x),f.y);}`,
        )
        .replace(
          '#include <color_fragment>',
          `float rim=abs(vLay.y);float nn=.6*na(vLay*vec2(5.,9.))+.4*na(vLay*vec2(17.,31.));float e=smoothstep(.86,1.,rim)*.62+nn*.62-.62;iron=vBare>.5?1.:smoothstep(.0,.02,e);primer=vBare>.5?0.:smoothstep(-.05,-.03,e)*(1.-iron);
float gr=na(vec2(vLay.x*2.,vLay.y*60.));diffuseColor.rgb=mix(diffuseColor.rgb*(.9+.2*na(vLay*vec2(.9,1.3))),vec3(.62,.58,.5),primer);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.66,.68)*(.75+.35*gr),iron);`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.33,iron)+primer*.4;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=iron;');
    };
    const x = (this.mesh = new T.Mesh(g, m));
    x.castShadow = x.receiveShadow = true;
    x.frustumCulled = false;
    x.name = 'mainspring';
  }
  // P, D, W: arrays of Vector3, one per ring: middle, direction, width axis (unit, square to D).
  set(P, D, W) {
    const { pos, nor, b, n } = this,
      C = (this.cut ??= bars(n, b));
    let o = 0,
      m = 0;
    for (let i = 0; i < n; i++) {
      const p = P[i],
        d = D[i],
        w = W[i],
        px = p.x,
        py = p.y,
        pz = p.z,
        wx = w.x,
        wy = w.y,
        wz = w.z,
        ax = d.y * wz - d.z * wy,
        ay = d.z * wx - d.x * wz,
        az = d.x * wy - d.y * wx;
      for (let k = 0; k < 16; k++, o += 3, m += 4) {
        const x = C[m],
          y = C[m + 1],
          u = C[m + 2],
          v = C[m + 3];
        pos[o] = px + wx * x + ax * y;
        pos[o + 1] = py + wy * x + ay * y;
        pos[o + 2] = pz + wz * x + az * y;
        nor[o] = wx * u + ax * v;
        nor[o + 1] = wy * u + ay * v;
        nor[o + 2] = wz * u + az * v;
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
}
// The cut through the bar at every ring, once and for all: 16 points of [across, through, normal across, normal through].
function bars(n, b) {
  const C = new Float64Array(n * 64);
  let m = 0;
  for (let i = 0; i < n; i++) {
    const h = wide(i / (n - 1)) / 2,
      t = thick(i / (n - 1)) / 2,
      c = [
        [-h + b, t],
        [h - b, t],
        [h, t - b],
        [h, b - t],
        [h - b, -t],
        [b - h, -t],
        [-h, b - t],
        [-h, t - b],
      ];
    for (let f = 0; f < 8; f++) {
      const a = c[f],
        e = c[(f + 1) % 8],
        dx = e[0] - a[0],
        dy = e[1] - a[1],
        l = hypot(dx, dy);
      for (const q of [a, e]) {
        C[m] = q[0];
        C[m + 1] = q[1];
        C[m + 2] = -dy / l;
        C[m + 3] = dx / l;
        m += 4;
      }
    }
  }
  return C;
}

const steel = () => new T.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, metalness: 1, roughness: 0.36 });
export const WIRE = 0.085,
  REEL_R = 0.4,
  PITCH = 0.172,
  TURNS = 8.6; // the drum: radius of its core, one wrap beside the other
export const WRAP = REEL_R + WIRE; // the cable's middle runs on this radius
const TWIST = 8.5; // radians of lay per unit of cable, the same on the drum and off it
const twist = (i, k) => 0.2 + 0.5 * Math.sqrt(max(0, cos(((k * 2 * PI) / 3) * 2 + i)));
// The free cable: `n` rings; set(points) with that many Vector3.
export class Rope {
  constructor(n = 90, sides = 6) {
    this.n = n;
    this.s = sides;
    const g = new T.BufferGeometry(),
      I = [],
      C = new Float32Array(n * (sides + 1) * 3);
    this.pos = new Float32Array(n * (sides + 1) * 3);
    this.nor = new Float32Array(n * (sides + 1) * 3);
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < sides; k++) {
        const a = i * (sides + 1) + k,
          c = a + sides + 1;
        I.push(a, a + 1, c + 1, a, c + 1, c);
      }
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('normal', new T.BufferAttribute(this.nor, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color', new T.BufferAttribute((this.col = C), 3).setUsage(T.DynamicDrawUsage));
    g.setIndex(I);
    const x = (this.mesh = new T.Mesh(g, steel()));
    x.castShadow = x.receiveShadow = true;
    x.frustumCulled = false;
    x.name = 'cable';
    this.D = new T.Vector3();
    this.X = new T.Vector3();
    this.Y = new T.Vector3();
    this.ring = Array.from({ length: sides + 1 }, (_, k) => {
      const a = (k / sides) * 2 * PI;
      return [cos(a), sin(a), cos((k * 4 * PI) / 3), sin((k * 4 * PI) / 3)];
    });
  }
  set(P) {
    const { n, s, pos, nor, col } = this;
    let run = 0;
    const D = this.D,
      X = this.X.set(1, 0, 0),
      Y = this.Y,
      ring = this.ring;
    for (let i = 0; i < n; i++) {
      if (i) run += P[i].distanceTo(P[i - 1]);
      D.subVectors(P[min(n - 1, i + 1)], P[max(0, i - 1)]);
      if (D.lengthSq() < 1e-10) D.set(0, 0, 1);
      D.normalize();
      X.addScaledVector(D, -X.dot(D));
      if (X.lengthSq() < 1e-6) X.set(D.y, D.z, D.x).addScaledVector(D, -(D.y * D.x + D.z * D.y + D.x * D.z));
      X.normalize();
      Y.crossVectors(D, X);
      const ca = cos(run * TWIST),
        sa = sin(run * TWIST);
      for (let k = 0; k <= s; k++) {
        const c = ring[k][0],
          q = ring[k][1],
          o = (i * (s + 1) + k) * 3,
          p = P[i],
          h = 0.2 + 0.5 * sqrt(max(0, ring[k][2] * ca - ring[k][3] * sa));
        col[o] = col[o + 1] = h;
        col[o + 2] = h * 1.02;
        nor[o] = X.x * c + Y.x * q;
        nor[o + 1] = X.y * c + Y.y * q;
        nor[o + 2] = X.z * c + Y.z * q;
        pos[o] = p.x + nor[o] * WIRE;
        pos[o + 1] = p.y + nor[o + 1] * WIRE;
        pos[o + 2] = p.z + nor[o + 2] * WIRE;
      }
    }
    for (const a of ['position', 'normal', 'color']) this.mesh.geometry.attributes[a].needsUpdate = true;
  }
}
// The cable still on the drum, axle along x: wraps from the left end on. keep(turns) shows that many. Wrap angle a: y = cos a, z = sin a.
export const wrapX = (turns) => -((TURNS * PITCH) / 2) + turns * PITCH;
export function wraps() {
  const per = 16,
    sides = 6,
    n = Math.round(TURNS * per) + 1,
    P = [],
    N = [],
    C = [],
    I = [];
  for (let i = 0; i < n; i++) {
    const a = (i / per) * 2 * PI,
      x = wrapX(i / per);
    for (let k = 0; k <= sides; k++) {
      const q = (k / sides) * 2 * PI,
        r = cos(q),
        s = sin(q),
        R = WRAP + r * WIRE,
        c = twist((i / per) * 2 * PI * WRAP * TWIST, k) * (0.3 + 0.7 * max(0, r));
      P.push(x + s * WIRE, cos(a) * R, sin(a) * R);
      N.push(s, cos(a) * r, sin(a) * r);
      C.push(c, c, c * 1.02);
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < sides; k++) {
      const a = i * (sides + 1) + k,
        c = a + sides + 1;
      I.push(a, c + 1, a + 1, a, c, c + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  const mesh = new T.Mesh(g, steel());
  mesh.material.side = T.DoubleSide;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = 'wraps';
  return {
    mesh,
    keep(turns) {
      g.setDrawRange(0, max(0, Math.floor(min(TURNS, turns) * per)) * sides * 6);
    },
  };
}
