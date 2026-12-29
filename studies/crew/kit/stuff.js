// What the crew carries besides painted metal: glass, liquids, lava, crystal, sponge, sand, blue rubber, and things that bend.
// Everything returns finished meshes for `parts.push({ node, mesh, name })`. Units are rig units. All by formula, no pictures.
//   glass(geometry, { tint, strength })          clear shell, bright at its rim. Draws after the liquid in it
//   liquid(geometry, { color, deep, glow, foam }) fills the INSIDE shape of a vessel up to a level that stays flat in the world:
//        l.set(level 0..1, tiltX, tiltZ)  call in tick(); tilt in radians comes from a spring. l.time(t)
//   crystal(geometry, { color, glow })   lava(geometry, { heat })   sponge(geometry, { color })   grains(geometry, { color })
//   rubber(geometry, { color })          tires, treads, soles, bellows. BLUE by default: the owner's rule
//   new Tube(n, r, material, sides)      cable, rope, hose or stream of slime: tube.set((u, out) => out.set(x, y, z), (u) => radius)
//   new Coil({ r, wire, turns, h })      steel spring from y 0 to y h: coil.set(h, leanX, leanZ) keeps the wire round
//   new Tread({ wheels: [[z, y, r], ...], width, link, x })   belt of blue links round wheels: tread.roll(distance)
//   tire({ r, width, lugs })             geometry of a blue tire with lugs, axle along x
// Animated materials read `clock.value` (seconds): set it once per tick.
import * as T from 'three';
export const clock = { value: 0 };
const NOISE = `float h3(vec3 p){p=fract(p*.3183+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.5+n3(p*2.03)*.3+n3(p*4.1)*.2;}
vec2 cell(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 o=vec3(h3(i+g),h3(i+g+7.3),h3(i+g+3.9));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
vec3 lift(vec3 n,vec3 v,float h,float k){vec3 X=dFdx(v),Y=dFdy(v),a=cross(Y,n),b=cross(n,X);float d=dot(X,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*n-k*g);}`;
// A physical material with a formula: `body` may change diffuseColor.rgb, gRough, gGlow (added light), gHigh (height for relief), using p (own space), w (world), t.
function make(o, body, uniforms = {}, relief = 0.05, head = '') {
  const m = new T.MeshPhysicalMaterial(o);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: clock }, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vW;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvP=position;vW=(modelMatrix*vec4(position,1.)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vP;varying vec3 vW;uniform float uT;${Object.keys(uniforms)
          .map((k) => {
            const v = uniforms[k].value;
            return `uniform ${typeof v === 'number' ? 'float' : v.isVector4 ? 'vec4' : v.isVector2 ? 'vec2' : 'vec3'} ${k};`;
          })
          .join('')}\n${NOISE}\nfloat gRough,gHigh,gA;vec3 gGlow;${head}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>\n{vec3 p=vP,w=vW;float t=uT;gRough=roughness;gHigh=0.;gGlow=vec3(0.);gA=diffuseColor.a;${body}\ndiffuseColor.a=gA;}`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.03,1.);')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>\nnormal=lift(normal,-vViewPosition,gHigh,${relief.toFixed(4)});`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;');
  };
  m.customProgramCacheKey = () => body + relief + head;
  return m;
}
const col = (c) => new T.Color(c),
  v3 = (c) => {
    const k = col(c);
    return new T.Vector3(k.r, k.g, k.b);
  },
  mesh = (g, m, shadow = true) => {
    const x = new T.Mesh(g, m);
    x.castShadow = shadow;
    x.receiveShadow = true;
    x.frustumCulled = false;
    return x;
  };
export function glass(g, { tint = '#dff4ff', strength = 0.16 } = {}) {
  const m = make(
    {
      color: tint,
      roughness: 0.06,
      metalness: 0,
      transparent: true,
      opacity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      depthWrite: false,
      side: T.FrontSide,
      envMapIntensity: 1.5,
    },
    `float f=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.2);float s=smoothstep(.62,.75,fb(p*vec3(3.,1.2,3.)))*.05;gA=clamp(${strength.toFixed(3)}*.55+f*.62+s,0.,.92);gRough=.05+s*2.;`,
    {},
    0,
  );
  const x = mesh(g, m, false);
  x.renderOrder = 6;
  return x;
}
export function liquid(
  g,
  { color = '#7be314', deep = '#1f7a06', glow = 0.12, foam = 1, bubbles = 1, level = 0.6 } = {},
) {
  g.computeBoundingBox();
  const b = g.boundingBox,
    U = { uLevel: { value: new T.Vector4(0, 0, 0, 0) }, uDeep: { value: v3(deep) }, uTop: { value: v3(color) } };
  const m = make(
    { color, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, side: T.DoubleSide },
    `float s=uLevel.x+dot(w.xz-uMid,uLevel.yz)+sin(w.x*19.+t*4.)*.004*uLevel.w+sin(w.z*23.-t*5.)*.004*uLevel.w;float d=s-w.y;if(d<0.)discard;
     float sw=fb(p*2.6+vec3(0.,-t*.35,t*.1));vec3 q=p*4.2-vec3(0.,t*.9,0.);vec2 c=cell(q);float bub=smoothstep(.20,.16,c.x)*${bubbles.toFixed(2)};float ring=smoothstep(.05,.0,abs(c.x-.18))*${bubbles.toFixed(2)};
     float line=smoothstep(.035,.0,d);vec3 a=mix(uDeep,uTop,clamp(.35+.8*sw-d*.35,0.,1.));a=mix(a,uTop*1.35+.05,ring*.6+bub*.25);a=mix(a,mix(uTop,vec3(1.),.55),line*${foam.toFixed(2)});
     if(!gl_FrontFacing){a=mix(uTop,vec3(1.),.18+.25*sw*${foam.toFixed(2)});}
     diffuseColor.rgb=a;gGlow=a*${glow.toFixed(3)}*(1.+ring);gHigh=ring*.5+sw*.4;`,
    { ...U, uMid: { value: new T.Vector2() } },
    0.03,
  );
  const x = mesh(g, m),
    box = new T.Vector3(),
    mid = new T.Vector3();
  let want = level,
    lx = 0,
    lz = 0,
    stir = 1;
  x.renderOrder = 2;
  // The level is measured between the lowest and the highest corner of the vessel as it stands in the world right now.
  x.onBeforeRender = () => {
    let lo = 1e9,
      hi = -1e9;
    for (let i = 0; i < 8; i++) {
      box
        .set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)
        .applyMatrix4(x.matrixWorld);
      lo = Math.min(lo, box.y);
      hi = Math.max(hi, box.y);
    }
    b.getCenter(mid).applyMatrix4(x.matrixWorld);
    U.uLevel.value.set(lo + (hi - lo) * want, Math.tan(lx), Math.tan(lz), stir);
    m.userData.mid.set(mid.x, mid.z);
    m.uniformsNeedUpdate = true;
  };
  const old = m.onBeforeCompile;
  m.userData.mid = new T.Vector2();
  m.onBeforeCompile = (s) => {
    old(s);
    s.uniforms.uMid = { value: m.userData.mid };
  };
  x.set = (k, ax = 0, az = 0, s = 1) => {
    want = k;
    lx = Math.max(-0.7, Math.min(0.7, ax));
    lz = Math.max(-0.7, Math.min(0.7, az));
    stir = s;
  };
  return x;
}
export function crystal(g, { color = '#8a2be8', glow = 0.25 } = {}) {
  const power = { value: glow },
    x = mesh(
      g,
      make(
        {
          color,
          roughness: 0.08,
          metalness: 0,
          clearcoat: 1,
          clearcoatRoughness: 0.03,
          flatShading: true,
          envMapIntensity: 1.6,
        },
        `vec3 V=normalize(vViewPosition);float f=1.-abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),V));float a=fb(p*2.2+V*1.4),c=smoothstep(.05,.0,abs(fb(p*3.1+V*.8)-.5));vec3 b=diffuseColor.rgb;diffuseColor.rgb=mix(b*.28,b*1.5+.04,a)+c*.22;gGlow=b*(uPow*(.35+a*1.1+f*.8+c*1.4));gRough=.05+a*.1;`,
        { uPow: power },
        0,
      ),
    );
  x.power = power;
  return x;
}
export function lava(g, { heat = 1 } = {}) {
  const power = { value: heat },
    x = mesh(
      g,
      make(
        { color: '#1b0f0c', roughness: 0.75 },
        `vec3 q=p*2.4+vec3(0.,-t*.22,t*.08);q+=.5*fb(q*1.3);vec2 c=cell(q);float e=c.y-c.x,k=smoothstep(.30,.02,e);float r=fb(p*9.);
    diffuseColor.rgb=mix(vec3(.05,.028,.022)*(.6+r),vec3(.9,.25,.02),k);gGlow=(vec3(2.6,.50,.03)*k+vec3(2.2,1.5,.35)*k*k*k)*uPow+vec3(.35,.04,0.)*uPow*.35;gHigh=-k*.8+r*.25;gRough=mix(.85,.35,k);`,
        { uPow: power },
        0.06,
      ),
    );
  x.power = power;
  return x;
}
export const sponge = (g, { color = '#f08a12' } = {}) =>
  mesh(
    g,
    make(
      { color, roughness: 0.92, sheen: 0.4, sheenColor: '#ffc56a' },
      `float a=cell(p*3.1).x,b=cell(p*7.3+4.).x,f=fb(p*24.);float ho=max(smoothstep(.36,.24,a),smoothstep(.34,.24,b)*.8);diffuseColor.rgb*=mix(1.05+.2*f-.1,.26,ho);gHigh=-ho+f*.18;gRough=.9;`,
      {},
      0.09,
    ),
  );
export const grains = (g, { color = '#d9a441', size = 60 } = {}) =>
  mesh(
    g,
    make(
      { color, roughness: 0.85 },
      `float a=h3(floor(p*${size.toFixed(1)})),f=fb(p*5.);diffuseColor.rgb*=.62+.6*a+.25*f;gHigh=a*.6+f*.4;gRough=.6+.4*a;`,
      {},
      0.02,
    ),
  );
export const rubberSkin = (color = '#1746b4') =>
  make(
    { color, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5 },
    `float f=fb(p*7.),g=n3(p*90.),d=smoothstep(.50,.72,fb(p*2.3+5.));diffuseColor.rgb*=.80+.3*f;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.31,.34),d*.16);gRough=.56+.2*f+.16*d;gHigh=g*.25+f*.3;`,
    {},
    0.012,
  );
export const rubber = (g, { color } = {}) => mesh(g, rubberSkin(color));
export const goo = ({ color = '#7be314', glow = 0.14 } = {}) =>
  make(
    { color, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.4 },
    `float a=fb(p*3.+vec3(0.,t*1.6,0.));diffuseColor.rgb*=.55+.8*a;gGlow=diffuseColor.rgb*${glow.toFixed(3)};gHigh=a;`,
    {},
    0.03,
  );
export const rope = ({ color = '#c79a4c' } = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8 });
// cos and sin round a tube of so many sides, made once.
const RINGS = new Map(),
  rings = (sides) => {
    let l = RINGS.get(sides);
    if (!l) {
      l = new Float64Array(sides * 2);
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * 6.28318;
        l[j * 2] = Math.cos(a);
        l[j * 2 + 1] = Math.sin(a);
      }
      RINGS.set(sides, l);
    }
    return l;
  };
export class Tube {
  constructor(n, r, material, sides = 10) {
    const g = (this.g = new T.BufferGeometry()),
      I = [];
    Object.assign(this, { n, r, sides });
    this.P = new Float32Array((n + 1) * sides * 3);
    this.N = new Float32Array(this.P.length);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < sides; j++) {
        const a = i * sides + j,
          b = i * sides + ((j + 1) % sides);
        I.push(a, b, a + sides, b, b + sides, a + sides);
      }
    for (const e of [0, n])
      for (let j = 1; j < sides - 1; j++) {
        const o = e * sides;
        e ? I.push(o, o + j, o + j + 1) : I.push(o, o + j + 1, o + j);
      }
    g.setIndex(I);
    g.setAttribute('position', new T.BufferAttribute(this.P, 3));
    g.setAttribute('normal', new T.BufferAttribute(this.N, 3));
    this.mesh = mesh(g, material);
    this.c = Array.from({ length: n + 1 }, () => new T.Vector3());
    this.laid = new Float64Array((n + 1) * 4).fill(NaN); // middle and radius of each ring as it is drawn now
    this.drawn = -1; // the version of its corners then: another one means that somebody else has moved them (stage/clothes.js)
  }
  // It has just been asked to lie where it lies already. Mostly the first ring tells.
  liesStill(radius) {
    const { g, n, r, c, laid } = this;
    if (this.drawn !== g.attributes.position.version) return false;
    for (let i = 0; i <= n; i++) {
      const o = c[i];
      if (laid[i * 4] !== o.x || laid[i * 4 + 1] !== o.y || laid[i * 4 + 2] !== o.z) return false;
    }
    for (let i = 0; i <= n; i++) if (laid[i * 4 + 3] !== r * (radius ? radius(i / n, i) : 1)) return false;
    return true;
  }
  // Runs every frame for every hose, rope and spring: plain numbers, nothing new made, and nothing at all if it lies as it lay.
  set(at, radius) {
    const { n, sides, P, N, c, laid } = this,
      ring = rings(sides);
    for (let i = 0; i <= n; i++) at(i / n, c[i], i);
    if (this.liesStill(radius)) return;
    let ux = 0.31,
      uy = 0.17,
      uz = 0.93,
      w = 0;
    for (let i = 0; i <= n; i++) {
      const a = c[i < n ? i + 1 : n],
        b = c[i > 0 ? i - 1 : 0],
        o = c[i];
      let x = a.x - b.x,
        y = a.y - b.y,
        z = a.z - b.z,
        k = x * x + y * y + z * z;
      if (k < 1e-12) {
        x = 0;
        y = 1;
        z = 0;
        k = 1;
      }
      k = 1 / (Math.sqrt(k) || 1);
      x *= k;
      y *= k;
      z *= k;
      k = -(ux * x + uy * y + uz * z);
      ux += x * k;
      uy += y * k;
      uz += z * k;
      if (ux * ux + uy * uy + uz * uz < 1e-6) {
        k = -(y * x + z * y + x * z);
        ux = y + x * k;
        uy = z + y * k;
        uz = x + z * k;
      }
      k = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1);
      ux *= k;
      uy *= k;
      uz *= k;
      const vx = y * uz - z * uy,
        vy = z * ux - x * uz,
        vz = x * uy - y * ux,
        r = this.r * (radius ? radius(i / n, i) : 1);
      laid[i * 4] = o.x;
      laid[i * 4 + 1] = o.y;
      laid[i * 4 + 2] = o.z;
      laid[i * 4 + 3] = r;
      for (let j = 0; j < sides; j++, w += 3) {
        const p = ring[j * 2],
          q = ring[j * 2 + 1];
        N[w] = ux * p + vx * q;
        N[w + 1] = uy * p + vy * q;
        N[w + 2] = uz * p + vz * q;
        P[w] = o.x + N[w] * r;
        P[w + 1] = o.y + N[w + 1] * r;
        P[w + 2] = o.z + N[w + 2] * r;
      }
    }
    const { position, normal } = this.g.attributes;
    position.needsUpdate = normal.needsUpdate = true;
    this.drawn = position.version;
  }
}
export const steelSkin = () =>
  new T.MeshPhysicalMaterial({ color: '#c9c4bd', metalness: 1, roughness: 0.22, envMapIntensity: 1.2 });
export class Coil extends Tube {
  constructor({ r = 0.5, wire = 0.08, turns = 5, h = 1, material = steelSkin(), fine = 20 } = {}) {
    super(Math.round(turns * fine), wire, material, 10);
    Object.assign(this, { R: r, turns, h });
    this.stretch(h);
  }
  stretch(h, lx = 0, lz = 0) {
    const { turns, n, r } = this,
      C = (this.C ??= Float64Array.from(
        { length: (n + 1) * 2 },
        (_, i) => (i & 1 ? Math.sin : Math.cos)(((i >> 1) / n) * turns * 6.28318) * this.R,
      ));
    this.set((u, o, i) => {
      const k = Math.max(0, Math.min(1, (u * turns - 0.75) / (turns - 1.5))),
        b = k * k * (3 - 2 * k);
      o.set(C[i * 2] + lx * b, r + k * (h - 2 * r), C[i * 2 + 1] + lz * b);
    });
  }
}
export function tire({ r = 0.6, width = 0.4, lugs = 18, rim = 0.62 } = {}) {
  const P = [],
    I = [],
    w = width / 2,
    prof = [
      [r * rim, -w * 0.8],
      [r * 0.78, -w],
      [r * 0.9, -w],
      [r * 0.965, -w * 0.82],
      [r * 0.985, 0],
      [r * 0.965, w * 0.82],
      [r * 0.9, w],
      [r * 0.78, w],
      [r * rim, w * 0.8],
    ];
  const L = lugs * 6,
    m = prof.length;
  for (let i = 0; i <= L; i++)
    for (const [q, x] of prof) {
      const out = q > r * 0.88,
        s = i % 6,
        k = out && (x <= 0 ? s : (s + 3) % 6) % 6 < 3 ? 1.045 : out ? 0.95 : 1,
        a = (i / L) * 6.28318;
      P.push(x, Math.cos(a) * q * k, Math.sin(a) * q * k);
    }
  for (let i = 0; i < L; i++)
    for (let j = 0; j < m - 1; j++) {
      const a = i * m + j;
      I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1);
    }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  return g;
}
export class Tread {
  constructor({ wheels, width = 0.5, link = 0.2, thick = 0.09, x = 0, color } = {}) {
    // The belt: the convex line round circles in (z, y), sampled by angle.
    const S = [];
    for (let i = 0; i < 720; i++) {
      const a = (-i / 720) * 6.28318,
        c = Math.cos(a),
        s = Math.sin(a);
      let best = null,
        k = -1e9;
      for (const [z, y, r] of wheels) {
        const d = z * c + y * s + r;
        if (d > k) {
          k = d;
          best = [z + c * r, y + s * r];
        }
      }
      S.push(best);
    }
    const L = [0];
    for (let i = 0; i < 720; i++) {
      const a = S[i],
        b = S[(i + 1) % 720];
      L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    this.S = S;
    this.L = L;
    this.long = L[720];
    this.n = Math.round(this.long / link);
    this.step = this.long / this.n;
    this.x = x;
    this.near = 0; // the last stretch of the belt somebody asked for
    this.thick = thick;
    const s = this.step * 0.86,
      g = new T.BoxGeometry(width, thick, s, 1, 1, 1),
      lug = new T.BoxGeometry(width * 1.04, thick * 0.75, s * 0.42);
    lug.translate(0, thick * 0.75, 0);
    const P = [...g.toNonIndexed().attributes.position.array, ...lug.toNonIndexed().attributes.position.array],
      all = new T.BufferGeometry();
    all.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    all.computeVertexNormals();
    this.mesh = new T.InstancedMesh(all, rubberSkin(color), this.n);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.m = new T.Matrix4();
    this.roll(0);
  }
  // The point `d` along the belt. It is looked for from the last one on: one link follows the other.
  at(d, out = [0, 0]) {
    const { S, L } = this;
    d = ((d % this.long) + this.long) % this.long;
    let lo = L[this.near] <= d ? this.near : 0;
    while (lo < 719 && L[lo + 1] <= d) lo++;
    this.near = lo;
    const a = S[lo],
      b = S[(lo + 1) % 720],
      k = (d - L[lo]) / Math.max(1e-6, L[lo + 1] - L[lo]);
    out[0] = a[0] + (b[0] - a[0]) * k;
    out[1] = a[1] + (b[1] - a[1]) * k;
    return out;
  }
  // `distance` he has gone forward (+z), in rig units: the lower run stands still on the floor.
  roll(distance) {
    if (distance === this.far) return;
    this.far = distance;
    const M = this.mesh.instanceMatrix.array,
      a = (this.A ??= [0, 0]),
      b = (this.B ??= [0, 0]);
    for (let i = 0, w = 0; i < this.n; i++, w += 16) {
      const d = i * this.step + distance;
      this.at(d - this.step * 0.4, a);
      this.at(d + this.step * 0.4, b);
      const z = b[0] - a[0],
        y = b[1] - a[1],
        l = Math.hypot(z, y) || 1,
        c = z / l,
        s = y / l;
      M[w] = 1;
      M[w + 5] = c;
      M[w + 6] = -s;
      M[w + 9] = s;
      M[w + 10] = c;
      M[w + 12] = this.x;
      M[w + 13] = (a[1] + b[1]) / 2;
      M[w + 14] = (a[0] + b[0]) / 2;
      M[w + 15] = 1;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
