// The bumpy path of Helps: a bed of loose earth he rolls flat and prints with his own wheels. A grid in the frame of the path: s along it, l across it, both in units.
//   path() -> { mesh, S0, S1, W, BUMPS, plan(car, T), set(u, squash, loose) }
//   plan: runs the car once through the whole clip and notes for every point when drum and wheels touch it. car(u) -> [s, l of the rear axle, heading against the path, drum on the floor?]
//   set:  the path at second u. squash[i] = how flat bump i is, 0..1; loose: 0..1, all that was rolled is loose again. Everything on the floor is what drum and wheels really did there.
import * as T from 'three';
import { ease } from '../../../../game/src/core/math.js';
import { gridNormals } from './grid.js';
const { PI, abs, ceil, cos, floor, hypot, max, min, sin } = Math;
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
const NS = 58, // squares along and across
  NL = 22,
  W = NL + 1, // corners across
  N = (NS + 1) * W,
  NEVER = 1e9,
  ROW = (S1 - S0) / NS;
const low = (s) => max(0, floor((s - 0.08 - S0) / ROW)),
  high = (s) => min(NS, ceil((s + 0.08 - S0) / ROW));

/** The bed as it lies there: where each corner is, how far each bump and the clods lift it, and which ones are its rim. */
function bed() {
  const rest = new Float32Array(N * 3),
    index = [],
    bump = BUMPS.map(() => new Float32Array(N)),
    clod = new Float32Array(N),
    rim = new Uint8Array(N);
  for (let i = 0; i <= NS; i++)
    for (let j = 0; j <= NL; j++) {
      const k = i * W + j,
        a = i / NS,
        b = (j / NL) * 2 - 1,
        w = 0.07 * sin(a * 17 + b * 2) + 0.05 * sin(a * 41),
        s = S0 + (S1 - S0) * a + (i === 0 || i === NS ? 0.08 * sin(b * 9) : 0),
        l = b * (HALF + w - ((0.28 * max(0, abs(a - 0.5) * 2 - 0.94)) / 0.06) * abs(b));
      rest.set([s, 0, l], k * 3);
      rim[k] = i === 0 || i === NS || j === 0 || j === NL ? 1 : 0;
      clod[k] = 0.05 * sin(s * 5.3 + l * 2.1) * sin(l * 4.7 - s) + 0.035 * sin(s * 11 + l * 7);
      BUMPS.forEach(([c, d, h, L, B], m) => {
        const r = hypot((s - c) / L, (l - d) / B);
        bump[m][k] = r < 1.25 ? h * (0.5 + 0.5 * cos(PI * min(1, r / 1.25))) ** 0.8 : 0;
      });
      if (i < NS && j < NL) index.push(k, k + 1, k + W, k + 1, k + W + 1, k + W);
    }
  return { rest, index, bump, clod, rim };
}
// Loose earth, rolled earth and the prints of his tires.
function earth() {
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
  return m;
}
/** When drum and wheels touch each corner: rolled flat, printed, and the print wiped out again. */
function plan(car, total, { rest, flat, print, mop }) {
  for (let u = 0; u <= total; u += 1 / 120) {
    const [s, l, th, down] = car(u),
      c = cos(th),
      e = sin(th),
      wide = 3 * abs(e) + 0.45,
      under = (k) => {
        const ds = rest[k * 3] - s,
          dl = rest[k * 3 + 2] - l,
          along = ds * c - dl * e,
          across = -ds * e - dl * c;
        if (abs(along) < 0.3 && abs(abs(across) - TRACK) < 0.5) {
          if (print[k] > 1e8) print[k] = u;
          mop[k] = NEVER;
        } else if (down && abs(along - NOSE) < 0.42 && abs(across) < 1.6) {
          if (flat[k] > 1e8) flat[k] = u;
          if (print[k] < 1e8 && mop[k] > 1e8) mop[k] = u;
        }
      };
    // Only the rows under the wheels, then those under the drum.
    const last = (high(s + wide) + 1) * W,
      nose = s + NOSE * c;
    for (let k = low(s - wide) * W; k < last; k++) under(k);
    for (let k = max(last, low(nose - wide) * W); k < (high(nose + wide) + 1) * W; k++) under(k);
  }
  mopTheRest(car, total, rest, print, mop);
}
// A handful of points between two strokes: they go with the stroke that passes nearest.
function mopTheRest(car, total, rest, print, mop) {
  const back = [];
  for (let u = total; u > 0; u -= 1 / 60) {
    const [s, l, th, down] = car(u);
    if (!down) break;
    back.push(u, s + NOSE * cos(th), l - NOSE * sin(th));
  }
  for (let k = 0; k < N; k++) {
    if (print[k] > 1e8 || mop[k] < 1e8) continue;
    let best = 1e9;
    for (let i = 0; i < back.length && back[i] > print[k] + 0.4; i += 3) {
      const d = hypot(back[i + 1] - rest[k * 3], back[i + 2] - rest[k * 3 + 2]);
      if (d < best) {
        best = d;
        mop[k] = back[i];
      }
    }
  }
}

export function path() {
  const { rest, index, bump, clod, rim } = bed(),
    P = rest.slice(),
    st = new Float32Array(N * 2), // how firm, how deep the print
    times = () => new Float32Array(N).fill(NEVER),
    flat = times(),
    print = times(),
    mop = times(),
    // Beside the drum, and under the wheels.
    aside = Uint8Array.from(rim, (_, k) => (abs(rest[k * 3 + 2]) > 1.6 ? 1 : 0)),
    trodden = Uint8Array.from(rim, (_, k) => (abs(abs(rest[k * 3 + 2]) - TRACK) < 0.46 ? 1 : 0)),
    g = new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('rest', new T.BufferAttribute(rest, 3));
  g.setAttribute('st', new T.BufferAttribute(st, 2));
  const mesh = new T.Mesh(g, earth());
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  mesh.visible = false;
  const was = new Float64Array(BUMPS.length + 2).fill(NaN),
    { position, normal } = g.attributes;
  const set = (u, squash, again = 0) => {
    if (was[0] === u && was.at(-1) === again && squash.every((x, i) => x === was[i + 1])) return;
    was[0] = u;
    was.set(squash, 1);
    was[BUMPS.length + 1] = again;
    for (let k = 0; k < N; k++) {
      const rolled = ease((u - flat[k]) / 0.08) * (1 - again),
        deep = u > print[k] ? ease((u - print[k]) / 0.06) * (1 - ease((u - mop[k]) / 0.08)) : 0;
      let y = 0.07 + (aside[k] ? 0.3 : 1 - rolled) * max(-0.03, clod[k]),
        loose = aside[k] ? 0.12 : 1 - rolled;
      for (let i = 0; i < bump.length; i++) {
        const b = bump[i][k];
        if (b > 0) {
          y += b * (1 - squash[i]);
          if (b > 0.05) loose = min(1, max(loose, 1.4 * (1 - squash[i])));
        }
      }
      if (trodden[k]) y -= 0.045 * deep;
      P[k * 3 + 1] = rim[k] ? 0.004 : y;
      st[k * 2] = 1 - loose;
      st[k * 2 + 1] = deep;
    }
    gridNormals(P, normal.array, W, 1, NS + 1, W, false);
    position.needsUpdate = normal.needsUpdate = g.attributes.st.needsUpdate = true;
  };
  set(
    0,
    BUMPS.map(() => 0),
  );
  return { mesh, plan: (car, total) => plan(car, total, { rest, flat, print, mop }), set };
}
