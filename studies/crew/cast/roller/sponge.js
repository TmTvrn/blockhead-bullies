// The sponge on his drum: a barrel round x that flattens on the floor, wrings like a towel, soaks from below.
//   sponge()  -> { mesh, set({ spin, floor, swell, twist, wet, t, shiver, slope }) }     a pure function of what it is told
import * as T from 'three';
import { sponge as spongeSkin } from '../../kit/stuff.js';
import { gridNormals } from './grid.js';
const { PI, abs, cos, hypot, max, min, round, sin } = Math;
export const DRUM = { r: 1.15, half: 1.5 };
const R = DRUM.r,
  H = DRUM.half,
  N = 60, // corners round
  // [x, radius] of its rings from one end to the other.
  RINGS = [
    [-H, 0.6],
    [-H, 0.97],
    [-H + 0.04, 1.08],
    [-H + 0.13, R],
    ...Array.from({ length: 15 }, (_, i) => [-H + 0.13 + ((2 * H - 0.26) * (i + 1)) / 16, R]),
    [H - 0.13, R],
    [H - 0.04, 1.08],
    [H, 0.97],
    [H, 0.6],
  ],
  M = RINGS.length;
const rnd = (n) => {
  const v = sin(n * 127.1 + 11.3) * 43758.5453;
  return v - Math.floor(v);
};

// Big pores, really pressed into the skin: [x, angle, radius].
const HOLES = Array.from({ length: 46 }, (_, i) => [
  (((i * 0.618034) % 1) * 2 - 1) * (H - 0.1),
  i * 2.39996 + rnd(i) * 0.7,
  0.12 + 0.13 * rnd(i + 50),
]);
// How deep the big pores are at this place, 0..1.
function pitted(x, a) {
  let d = 0;
  for (const [hx, ha, hr] of HOLES) {
    let q = a - (ha % (2 * PI));
    q -= round(q / (2 * PI)) * 2 * PI;
    const e = hypot(x - hx, q * R) / hr;
    if (e < 1.25) d = max(d, 1 - max(0, (e - 0.45) / 0.8));
  }
  return d;
}
/** The barrel at rest, and how far each corner is from the axle. */
function barrel() {
  const n = N * M,
    P = new Float32Array(n * 3),
    rest = new Float32Array(n * 3),
    far = new Float32Array(n),
    I = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const k = i * M + j,
        a = (i / N) * 2 * PI,
        [x, r] = RINGS[j];
      far[k] = r * (1 + 0.012 * (rnd(k) - 0.5)) - 0.13 * (r > 1 ? pitted(x, a) : 0);
      rest.set([x, cos(a) * r, sin(a) * r], k * 3);
      const c = ((i + 1) % N) * M + j;
      if (j < M - 1) I.push(k, c, k + 1, c, c + 1, k + 1);
    }
  const g = new T.BufferGeometry();
  g.setIndex(I);
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('rest', new T.BufferAttribute(rest, 3));
  return { g, far };
}
const swap = (text, a, b) => {
  if (!text.includes(a)) throw Error('roller sponge: the kit has changed near ' + a.slice(0, 40));
  return text.replace(a, b);
};
// The skin: the kit's sponge with soft pores. Their relief comes from the direction to the middle of each pore, not from differences between pixels (those end in square steps),
// and looks at 8 cells instead of 27: a pore is narrower than half a cell. The big pores are measured per pixel too, the grid of corners is too coarse for a round border.
function soaking(g) {
  const mesh = spongeSkin(g),
    m = mesh.material,
    old = m.onBeforeCompile,
    U = {
      uWet: { value: -1.2 },
      uHole: { value: HOLES.map(([x, a, r]) => new T.Vector4(x, cos(a) * R, sin(a) * R, r)) },
    };
  m.onBeforeCompile = (s) => {
    old(s);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 rest;varying float vH;')
      .replace('vP=position;', `vP=rest;vH=position.y/${R.toFixed(2)};`);
    let f = s.fragmentShader.replace(
      '#include <common>',
      '#include <common>\nvarying float vH;uniform float uWet;uniform vec4 uHole[46];',
    );
    const from = f.indexOf('float a=cell(p*3.1)'),
      to = f.indexOf('gRough=.9;', from);
    if (from < 0 || to < 0) throw Error('roller sponge: the kit has changed');
    f =
      f.slice(0, from) +
      `float px=length(fwidth(p)),f=fb(p*24.);vec4 A=pore(p*3.1),B=pore(p*7.3+4.);vec2 hi=min(vec2(.40,.41)+px*vec2(1.5,3.6),.49),lo=vec2(.19,.13);
      vec2 k=clamp((hi-vec2(A.w,B.w))/(hi-lo),0.,1.),so=k*k*(3.-2.*k)*vec2(1.,.62*(1.-smoothstep(.02,.09,px)));vec2 sl=6.*k*(1.-k)/(hi-lo);float ho=max(so.x,so.y);
      gG=so.x>so.y?A.xyz*sl.x*3.1:B.xyz*sl.y*7.3*.45;float pit=0.;for(int i=0;i<46;i++)pit=max(pit,1.36-distance(p,uHole[i].xyz)/uHole[i].w);pit=smoothstep(.0,.95,pit+.16*(f-.5));diffuseColor.rgb*=mix(1.05+.3*f-.15,.3,ho);` +
      f.slice(to);
    f = swap(
      f,
      'float gRough,gHigh,gA;',
      `vec3 gG;vec4 pore(vec3 p){vec3 i=floor(p),f=fract(p),s=step(.5,f)-1.,n=vec3(0.);float a=9.;for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){vec3 g=vec3(x,y,z)+s,o=f-g-vec3(h3(i+g),h3(i+g+7.3),h3(i+g+3.9));float d=dot(o,o);if(d<a){a=d;n=o;}}a=sqrt(a);return vec4(n/max(a,1e-4),a);}
      vec3 rise(vec3 n,vec3 v,float hx,float hy,float k){vec3 X=dFdx(v),Y=dFdy(v),a=cross(Y,n),b=cross(n,X);float d=dot(X,a);vec3 g=sign(d)*(hx*a+hy*b);return normalize(abs(d)*n-k*g);}\nfloat gRough,gHigh,gA;`,
    );
    f = swap(
      f,
      'normal=lift(normal,-vViewPosition,gHigh,0.0900);',
      'normal=rise(normal,-vViewPosition,dot(gG,dFdx(vP)),dot(gG,dFdy(vP)),.05);',
    );
    s.fragmentShader = swap(
      f,
      'diffuseColor.a=gA;}',
      `diffuseColor.rgb*=1.-.6*pit;float wl=uWet+.34*(fb(p*2.3)-.5)+.12*sin(p.x*7.);float wet=smoothstep(.07,-.07,vH-wl),rimw=smoothstep(.16,.0,abs(vH-wl))*.5*(1.-wet);float lum=dot(diffuseColor.rgb,vec3(.5,.45,.1));
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*rimw),vec3(.085,.36,.006)*(.35+1.5*lum),wet);gRough=mix(gRough,.42,wet);gG*=1.-.55*wet;gGlow+=vec3(.05,.17,.0)*wet*.35*lum;diffuseColor.a=gA;}`,
    );
  };
  m.customProgramCacheKey = () => 'roller-sponge';
  return { mesh, uWet: U.uWet };
}
export function sponge() {
  const { g, far } = barrel(),
    { mesh, uWet } = soaking(g);
  // `floor`: how far below its axle the floor is. What does not fit under there goes out at the front and the back.
  // pose() and tick() both ask, mostly for the same shape: then nothing is done. Angles come from tables, only the 22 rings of the drum need a sine of their own.
  const ring = (k) => Float64Array.from({ length: N }, (_, i) => k((i / N) * 2 * PI)),
    C1 = ring(cos),
    S1 = ring(sin),
    S7 = ring((a) => sin(a * 7)),
    C3 = ring((a) => cos(a * 3)),
    S3 = ring((a) => sin(a * 3)),
    was = new Float64Array(7).fill(NaN),
    now = new Float64Array(7),
    at = g.attributes.position,
    nor = g.attributes.normal,
    P = at.array;
  let drawn = -1; // the version of its corners then: another one means that somebody else has moved them (stage/clothes.js)
  const set = ({ spin = 0, floor = 9, swell = 0, twist = 0, wet = -1.2, t = 0, shiver = 0, slope = 0 }) => {
    uWet.value = wet;
    now[0] = spin;
    now[1] = floor;
    now[2] = swell;
    now[3] = twist;
    now[4] = shiver;
    now[5] = slope;
    now[6] = shiver ? t : 0;
    if (drawn === at.version && now.every((x, i) => x === was[i])) return;
    was.set(now);
    const tw = min(1, abs(twist) / 2.4),
      fold = tw * 0.07,
      bulge = 0.35 * max(0, 1.15 - floor / R);
    for (let j = 0; j < M; j++) {
      const u = RINGS[j][0] / H,
        waist = 1 - 0.34 * tw * (1 - u * u) ** 0.7,
        fat = 1 + swell * (0.55 + 0.45 * (1 - u * u)),
        x = RINGS[j][0] * (1 + swell * 0.04 - 0.05 * tw),
        k0 = waist * fat,
        b = spin + twist * u * 0.5,
        cb = cos(b),
        sb = sin(b),
        h = shiver * 0.02,
        w = t * 60 + u * 4,
        cw = h ? h * cos(w) : 0,
        sw = h ? h * sin(w) : 0,
        fl = -floor - x * slope;
      for (let i = 0, k = j, n = j * 3; i < N; i++, k += M, n += M * 3) {
        const r = far[k] * k0 * (1 + fold * S7[i] + S3[i] * cw + C3[i] * sw);
        let y = (C1[i] * cb - S1[i] * sb) * r,
          z = (S1[i] * cb + C1[i] * sb) * r;
        const d = fl - y;
        if (d > 0) {
          y = fl;
          z += (z >= 0 ? 0.5 : -0.5) * d * min(1, abs(z) * 3);
        } else if (bulge) z *= 1 + bulge * max(0, 1 - (y - fl) / 0.8);
        P[n] = x;
        P[n + 1] = y;
        P[n + 2] = z;
      }
    }
    gridNormals(P, nor.array, N, M, M, 1, true);
    at.needsUpdate = nor.needsUpdate = true;
    drawn = at.version;
  };
  set({});
  g.computeBoundingSphere();
  return { mesh, set };
}
