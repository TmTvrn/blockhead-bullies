// The bumpy path of Helps: a bed of loose earth he rolls flat and prints with his own wheels. A grid in the frame of the path: s along it, l across it, both in units.
//   path() -> { mesh, S0, S1, W, BUMPS, plan(car, T), set(u, squash) }
//   plan: runs the car once through the whole clip and notes for every point when drum and wheels touch it. car(u) -> [s, l of the rear axle, heading against the path, drum on the floor?]
//   set:  the path at second u. squash[i] = how flat bump i is, 0..1. Everything on the floor is what drum and wheels really did there.
import * as T from 'three';
import { gridNormals } from './grid.js';
const { sin, cos, PI, max, min, abs, hypot } = Math;
export const S0 = -2.9,
  S1 = 4.9,
  HALF = 2.66,
  TRACK = 2.06,
  NOSE = 4; // ends, half its width, wheel from his middle, drum from the rear axle
// Where, how far across, height, half length, half width.
export const BUMPS = [
  [-1.25, 0.2, 0.5, 0.62, 1.15],
  [0.3, -0.25, 0.66, 0.66, 1.1],
  [1.85, 0.2, 0.55, 0.6, 1.2],
  [3.55, 0, 1.05, 0.85, 1.35],
];
const soft = (x) => {
  const k = min(1, max(0, x));
  return k * k * (3 - 2 * k);
};
export function path() {
  const NS = 58,
    NL = 22,
    n = (NS + 1) * (NL + 1),
    P = new Float32Array(n * 3),
    rest = new Float32Array(n * 3),
    st = new Float32Array(n * 2),
    I = [],
    bump = BUMPS.map(() => new Float32Array(n)),
    clod = new Float32Array(n),
    edge = new Float32Array(n);
  for (let i = 0; i <= NS; i++)
    for (let j = 0; j <= NL; j++) {
      const k = i * (NL + 1) + j,
        a = i / NS,
        b = (j / NL) * 2 - 1,
        rim = i === 0 || i === NS || j === 0 || j === NL,
        w = 0.07 * sin(a * 17 + b * 2) + 0.05 * sin(a * 41),
        s = S0 + (S1 - S0) * a + (i === 0 || i === NS ? 0.08 * sin(b * 9) : 0),
        l = b * (HALF + w - ((0.28 * max(0, abs(a - 0.5) * 2 - 0.94)) / 0.06) * abs(b));
      rest.set([s, 0, l], k * 3);
      edge[k] = rim ? 0 : 1;
      clod[k] = 0.05 * sin(s * 5.3 + l * 2.1) * sin(l * 4.7 - s) + 0.035 * sin(s * 11 + l * 7);
      BUMPS.forEach(([c, d, h, L, B], m) => {
        const r = hypot((s - c) / L, (l - d) / B);
        bump[m][k] = r < 1.25 ? h * (0.5 + 0.5 * cos(PI * min(1, r / 1.25))) ** 0.8 : 0;
      });
      if (i < NS && j < NL) I.push(k, k + 1, k + NL + 1, k + 1, k + NL + 2, k + NL + 1);
    }
  const g = new T.BufferGeometry();
  g.setIndex(I);
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('rest', new T.BufferAttribute(rest, 3));
  g.setAttribute('st', new T.BufferAttribute(st, 2));
  const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, envMapIntensity: 0.4 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 rest;attribute vec2 st;varying vec4 vS;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=vec4(rest.xz,st);');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vS;float ph(vec2 p){p=fract(p*vec2(.3183,.3678)+.13);p*=17.;return fract(p.x*p.y*(p.x+p.y)*3.1);}float pn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+vec2(1,1)),f.x),f.y);}',
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{ float loose=1.-vS.z,a=pn(vS.xy*2.2),b=pn(vS.xy*7.);vec3 raw=mix(vec3(.17,.082,.03),vec3(.30,.155,.062),.6*a+.4*b),flatc=vec3(.40,.262,.135)*(.93+.1*pn(vS.xy*vec2(.8,6.)));
  vec3 c=mix(flatc,raw,smoothstep(.3,.7,loose+.35*(b-.5)));
  float d=abs(vS.y)-${TRACK.toFixed(2)},in_=smoothstep(.44,.38,abs(d))*smoothstep(.35,.6,vS.w),sd=d>0.?1.:-1.,q=mod(vS.x+abs(d)*.35+(sd>0.?0.:.327),.655)-.327,lug=smoothstep(.17,.11,abs(q))*smoothstep(.03,.07,abs(d));
  c=mix(c,mix(vec3(.27,.145,.06),vec3(.085,.038,.014),lug),in_);c+=vec3(.12,.08,.04)*smoothstep(.06,.0,abs(abs(d)-.46))*smoothstep(.35,.6,vS.w);
  diffuseColor.rgb=c; }`,
      );
  };
  m.customProgramCacheKey = () => 'roller-path';
  const mesh = new T.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  mesh.visible = false;
  const tFlat = new Float32Array(n).fill(1e9),
    tPrint = new Float32Array(n).fill(1e9),
    tMop = new Float32Array(n).fill(1e9);
  let left = 0;
  const W = NL + 1,
    row = (S1 - S0) / NS,
    low = (s) => max(0, Math.floor((s - 0.08 - S0) / row)),
    high = (s) => min(NS, Math.ceil((s + 0.08 - S0) / row));
  const plan = (car, total) => {
    for (let u = 0; u <= total; u += 1 / 120) {
      const [s, l, th, down] = car(u),
        c = cos(th),
        e = sin(th),
        across0 = 3 * abs(e) + 0.45,
        a1 = high(s + across0); // only the rows under the wheels, then those under the drum
      for (let i = low(s - across0), drum = false; ; i++) {
        if (!drum && i > a1) {
          drum = true;
          i = max(i, low(s + NOSE * c - across0));
        }
        if (i > (drum ? high(s + NOSE * c + across0) : a1)) {
          if (drum) break;
          continue;
        }
        for (let k = i * W; k < i * W + W; k++) {
          const ds = rest[k * 3] - s,
            dl = rest[k * 3 + 2] - l,
            along = ds * c - dl * e,
            across = -ds * e - dl * c;
          if (abs(along) < 0.3 && abs(abs(across) - TRACK) < 0.5) {
            if (tPrint[k] > 1e8) tPrint[k] = u;
            tMop[k] = 1e9;
          } else if (down && abs(along - NOSE) < 0.42 && abs(across) < 1.6) {
            if (tFlat[k] > 1e8) tFlat[k] = u;
            if (tPrint[k] < 1e8 && tMop[k] > 1e8) tMop[k] = u;
          }
        }
      }
    }
    // A handful of points between two strokes: they go with the stroke that passes nearest.
    const back = [];
    for (let u = total; u > 0; u -= 1 / 60) {
      const [s, l, th, down] = car(u);
      if (!down) break;
      back.push(u, s + NOSE * cos(th), l - NOSE * sin(th));
    }
    left = 0;
    for (let k = 0; k < n; k++)
      if (tPrint[k] < 1e8 && tMop[k] > 1e8) {
        left++;
        let best = 1e9;
        for (let i = 0; i < back.length && back[i] > tPrint[k] + 0.4; i += 3) {
          const d = hypot(back[i + 1] - rest[k * 3], back[i + 2] - rest[k * 3 + 2]);
          if (d < best) {
            best = d;
            tMop[k] = back[i];
          }
        }
      }
    return left;
  };
  const was = new Float64Array(BUMPS.length + 1).fill(NaN),
    at = g.attributes.position,
    nor = g.attributes.normal,
    zone = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    P[k * 3] = rest[k * 3];
    P[k * 3 + 2] = rest[k * 3 + 2];
    const l = abs(rest[k * 3 + 2]);
    zone[k] = (l > 1.6 ? 1 : 0) + (abs(l - TRACK) < 0.46 ? 2 : 0);
  }
  const set = (u, squash) => {
    let same = was[0] === u;
    was[0] = u;
    for (let i = 0; i < squash.length; i++) {
      if (was[i + 1] !== squash[i]) same = false;
      was[i + 1] = squash[i];
    }
    if (same) return;
    for (let k = 0; k < n; k++) {
      const side = zone[k] & 1,
        f = soft((u - tFlat[k]) / 0.08),
        pr = u > tPrint[k] ? soft((u - tPrint[k]) / 0.06) * (1 - soft((u - tMop[k]) / 0.08)) : 0;
      let y = 0.07 + (side ? 0.3 : 1 - f) * max(-0.03, clod[k]),
        loose = side ? 0.12 : 1 - f;
      for (let i = 0; i < bump.length; i++) {
        const b = bump[i][k];
        if (b > 0) {
          y += b * (1 - squash[i]);
          if (b > 0.05) loose = min(1, max(loose, 1.4 * (1 - squash[i])));
        }
      }
      if (zone[k] & 2) y -= 0.045 * pr;
      P[k * 3 + 1] = edge[k] ? y : 0.004;
      st[k * 2] = 1 - loose;
      st[k * 2 + 1] = pr;
    }
    gridNormals(P, nor.array, W, 1, NS + 1, W, false);
    at.needsUpdate = nor.needsUpdate = g.attributes.st.needsUpdate = true;
  };
  set(
    0,
    BUMPS.map(() => 0),
  );
  return { mesh, plan, set };
}
