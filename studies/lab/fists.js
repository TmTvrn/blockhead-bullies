// The two fists of the picture, sculpted for this one moment. While somebody plays, his ordinary hands take over.
// They are modelled the way one sees them: x to the right, y up, z towards the eye, 1 is 100 pixels of the picture.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE } from '../common/pbr.js';
import { ball, melt, mesh, rod } from '../hero/solid.js';
import { mist } from './mist.js';
import { SHOT, ray } from './place.js';

const { min, max, hypot, exp, PI } = Math;
const f = (x) => Number(x).toFixed(4);
// A fold: points [x, y, depth] in pixels of the picture. The skin dips along it.
const dip = (folds, x, y) => {
  let s = 0;
  for (const { line, wide } of folds) {
    let best = 1e9,
      deep = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay, ad] = line[i - 1],
        [bx, by, bd] = line[i],
        u = bx - ax,
        v = by - ay,
        t = max(0, min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v))),
        d = hypot(x - ax - u * t, y - ay - v * t);
      if (d < best) ((best = d), (deep = ad + (bd - ad) * t));
    }
    s = max(s, deep * (0.34 * exp(-best / (wide * 1.9)) + 0.3 * exp(-best / (wide * 0.55))));
  }
  return s;
};
// What bulges towards the eye looks a little larger: allow for it.
const near = ([x, y], n) => {
  const k = 1 - (n ? 0.02 : 0.085) * Math.sqrt(max(0, 1 - (x * x + y * y) * (n ? 5 : 1)));
  return [x * k, y * k];
};
const spline = (list, n) => {
  const c = new T.CatmullRomCurve3(list.map((p) => new T.Vector3(...p)));
  return Array.from({ length: n }, (_, i) => c.getPoint(i / (n - 1)).toArray());
};
const FISTS = [
  {
    // His left fist, right in front of us.
    at: [955, 331, 6.3],
    folds: [
      { wide: 0.13, pts: 9, line: [[986, 264, 0], [980, 284, 0.1], [968, 314, 0.2], [946, 342, 0.24], [921, 362, 0.26]] },
      { wide: 0.13, pts: 10, line: [[1032, 298, 0], [1026, 318, 0.1], [1015, 350, 0.2], [990, 383, 0.24], [958, 399, 0.26], [930, 400, 0.26]] },
      { wide: 0.11, pts: 13, line: [[912, 262, 0], [896, 280, 0.03], [885, 303, 0.09], [881, 322, 0.18], [888, 340, 0.23], [904, 352, 0.24], [921, 362, 0.26], [930, 380, 0.26], [930, 400, 0.27], [926, 418, 0.3]] },
    ],
    solid(P) {
      const [x, y] = P([893, 366]),
        thumb = rod([...P([882, 343]), 0.44], [...P([897, 380]), 0.46], 0.35, 0.345),
        palm = ball(...P([956, 330]), 0, 0.985, 0.985, 1.0),
        neck = rod([...P([898, 334]), -0.42], [...P([915, 333]), -0.2], 0.72, 0.78);
      return melt(0.16, palm, neck, thumb);
    },
    cuff: { at: [877, 334, -0.56], along: [0.8, -0.08, 0.59], r: 0.79, long: 0.4 },
    lo: [-1.2, -1.08, -1.1],
    hi: [1.08, 1.08, 1.08],
    grain: [0.5, 0.86],
  },
  {
    // The other one, further off, seen from the thumb's side.
    at: [483, 338, 11.2],
    folds: [
      { wide: 0.06, pts: 9, line: [[474, 335, 0], [481, 341, 0.09], [486, 343, 0.13], [490, 350, 0.13], [487, 360, 0.13], [476, 369, 0.13]] },
      { wide: 0.05, pts: 7, line: [[486, 343, 0.1], [492, 339, 0.05], [497, 337, 0]] },
      { wide: 0.05, pts: 8, line: [[440, 322, 0], [437, 340, 0.06], [444, 354, 0.09], [458, 366, 0.12], [474, 369, 0.13]] },
      { wide: 0.05, pts: 6, line: [[512, 346, 0], [517, 352, 0.07], [519, 362, 0.12]] },
    ],
    solid(P) {
      const palm = ball(...P([480, 330]), 0, 0.47, 0.31, 0.42),
        back = ball(...P([460, 340]), 0, 0.29, 0.29, 0.34),
        under = ball(...P([458, 352]), -0.02, 0.17, 0.21, 0.24),
        finger = rod([...P([470, 346]), 0.2], [...P([474, 353]), 0.2], 0.17, 0.17),
        thumb = rod([...P([505, 350]), 0.12], [...P([495, 370]), 0.14], 0.22, 0.21),
        neck = rod([...P([503, 324]), 0], [...P([514, 322]), 0], 0.28, 0.27);
      return melt(0.05, palm, back, under, finger, thumb, neck);
    },
    cuff: { at: [513, 325, 0], along: [-0.82, -0.4, 0.42], r: 0.3, long: 0.16 },
    lo: [-0.6, -0.62, -0.5],
    hi: [0.5, 0.5, 0.5],
    grain: [0.7, 0.7],
  },
];

function vinyl(folds, grain, k) {
  const m = new T.MeshPhysicalMaterial({ color: '#cdb8ca', roughness: 0.4, clearcoat: 0.9, clearcoatRoughness: 0.09, envMapIntensity: 0.9 });
  const near = `vec2 fold2(vec2 p){float s=0.,w=0.;vec2 b,d;float t,e;\n${folds
    .map(
      ({ line }) =>
        `{float n=9.,g=0.;${line
          .slice(1)
          .map((q, i) => {
            const a = line[i];
            return `b=vec2(${f(q[0] - a[0])},${f(q[1] - a[1])});d=p-vec2(${f(a[0])},${f(a[1])});t=clamp(dot(d,b)/dot(b,b),0.,1.);e=length(d-b*t);if(e<n){n=e;g=mix(${f(a[2])},${f(q[2])},t);}`;
          })
          .join('')}s=max(s,smoothstep(.0,.16,g)*exp(-n*${f(30 / k)}));w=max(w,smoothstep(.0,.2,g)*exp(-n*${f(8 / k)}));}`,
    )
    .join('\n')}return vec2(s,w);}float fold(vec2 p){return fold2(p).x;}`;
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vO,vN0;varying mat3 vTo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vN0=normal;vTo=normalMatrix;');
    s.fragmentShader = (`varying vec3 vO,vN0;varying mat3 vTo;float gFold,gSoft;${NOISE}${near}\n` + s.fragmentShader)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float front=smoothstep(-.1,.25,vN0.z);vec2 both=fold2(vO.xy)*front;gFold=both.x;gSoft=both.y;
        vec3 mp=vO*${f(3 / k)};float cloud=fbm(mp),speck=smoothstep(.80,.86,n3(vO*${f(34 / k)}))*smoothstep(.55,.7,cloud);
        diffuseColor.rgb*=.93+.14*cloud;diffuseColor.rgb*=mix(vec3(1.),vec3(.40,.24,.30),gFold*.75);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.28,.30),speck*.4);
        // Light sinks in and comes out again: the shaded side stays warm.
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.0,.94,.98),smoothstep(.2,-.6,vN0.y));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `{// Fine stretch lines, along the fingers, where the skin is tight.
        vec2 al=vec2(${f(grain[0])},${f(grain[1])}),ac=vec2(-al.y,al.x);vec2 q=vec2(dot(vO.xy,al),dot(vO.xy,ac));
        float where=smoothstep(.45,.68,n3(vec3(q*${f(2.6 / k)},3.)))*front;
        vec3 a=vec3(q.y*${f(44 / k)},q.x*${f(7 / k)},1.),c=vec3(q.y*${f(13 / k)},q.x*${f(30 / k)},5.);
        float n0=n3(a),n1=n3(c);vec2 g=vec2(n3(a+vec3(.3,0.,0.))-n0,0.)*.45+vec2(0.,n3(c+vec3(0.,.3,0.))-n1)*.10;
        vec3 t=vec3(al*g.y+ac*g.x,0.)*where;
        // The sharp heart of a fold.
        float h=${f(0.012 * k)};vec2 fg=vec2(fold(vO.xy+vec2(h,0.)),fold(vO.xy+vec2(0.,h)))-gFold/max(front,.01);t+=vec3(fg*front,0.)*1.3;
        vec3 b_=vec3((n3(vO*${f(5 / k)}+vec3(.3,0.,0.))-n3(vO*${f(5 / k)})),(n3(vO*${f(5 / k)}+vec3(0.,.3,0.))-n3(vO*${f(5 / k)})),0.)*.10;t+=b_;
        normal=normalize(normal+vTo*t);}`,
      )
      .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness+gFold*.4;')
      .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse*=(1.-gFold*.7)*(1.-gSoft*.35);reflectedLight.indirectDiffuse*=(1.-gFold*.7)*(1.-gSoft*.45);reflectedLight.indirectSpecular*=1.-gFold;clearcoatSpecularIndirect*=1.-gFold;clearcoatSpecularDirect*=1.-gFold;');
    mist(s);
  };
  m.customProgramCacheKey = () => 'fist' + JSON.stringify([folds.map((o) => o.line.length), k]) + folds[0].line[0];
  return m;
}

export function makeFists() {
  const root = new T.Group(),
    steel = new T.MeshStandardMaterial({ color: '#b7adb4', metalness: 1, roughness: 0.17, envMapIntensity: 1.25 }),
    pink = new T.MeshPhysicalMaterial({ color: '#e8086e', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
  for (const m of [steel, pink]) m.onBeforeCompile = (s) => mist(s);
  steel.customProgramCacheKey = () => 'cuff-steel';
  pink.customProgramCacheKey = () => 'cuff-pink';
  const all = FISTS.map((o, n) => {
    const g = new T.Group(),
      k = n ? 0.42 : 1,
      P = ([x, y]) => [(x - o.at[0]) / 100, (o.at[1] - y) / 100],
      folds = o.folds.map((q) => ({ wide: q.wide, line: spline(q.line.map(([x, y, d]) => [...near(P([x, y]), n), d]), q.pts) })),
      body = o.solid(P),
      skin = (p) => {
        const d = body(p);
        if (d > 0.35 || d < -0.45) return d;
        return d + dip(folds, p[0], p[1]) * max(0, min(1, p[2] * (2 / k) + 0.55));
      };
    const fist = new T.Mesh(mesh(skin, o.lo, o.hi, 0.05 * (n ? 0.5 : 1)), vinyl(folds, o.grain, k));
    // The cuff: a polished band and a pink roll, both short.
    const { r, long, along } = o.cuff,
      turn = new T.Matrix4().compose(new T.Vector3(...P(o.cuff.at), o.cuff.at[2]), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...along).normalize()), new T.Vector3(1, 1, 1)),
      band = new T.LatheGeometry([[0.0, -0.5], [0.8, -0.5], [0.86, -0.97], [0.93, -1.02], [0.985, -1], [1.01, -0.93], [1.02, -0.6], [1.02, -0.4], [1.01, -0.1], [0.985, -0.03], [0.9, 0]].map(([x, y]) => new T.Vector2(x * r, y * long)), 56),
      roll = new T.TorusGeometry(r * 0.94, r * 0.085, 10, 56).rotateX(PI / 2).translate(0, r * 0.03, 0);
    const parts = [fist, new T.Mesh(band.applyMatrix4(turn), steel), new T.Mesh(roll.applyMatrix4(turn), pink)];
    for (const p of parts) p.receiveShadow = false;
    g.add(...parts);
    root.add(g);
    return { g, o };
  });
  const eye = new T.Vector3(0, SHOT.eye, 0),
    c = Math.cos(SHOT.pitch),
    s = Math.sin(SHOT.pitch);
  return {
    root,
    all,
    // Puts them on their pixels, or away.
    place(on, time, calm) {
      root.visible = on;
      if (!on) return;
      all.forEach(({ g, o }, i) => {
        const p = ray(...o.at);
        g.up.set(0, 1, 0);
        g.position.copy(p);
        g.lookAt(eye);
        g.scale.setScalar((((eye.y - p.y) * s - p.z * c) * 100) / SHOT.f);
        g.position.y += calm ? 0 : 0.07 * min(1, time) * Math.sin(time * 1.5 - 0.6 - (1 - i) * 0.3);
      });
    },
  };
}
