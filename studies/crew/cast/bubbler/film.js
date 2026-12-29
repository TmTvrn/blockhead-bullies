// What he blows: a thin skin of green slime. Bright rim, streaks that slide down, a thick pool with little rings at the bottom.
//   film({ r })            material; uniforms in `.live`: uR its radius, uThin 0..1 how far it is stretched
//   new Skin(rows, cols)   the big bubble: a closed skin round its middle. skin.shape({ r, d, re, pinch, a, b, c, e, s }) see below
//   new Bellows()          one cheek: an accordion of red rubber from its seat (y 0) outwards. bellows.set(long, wide, fold)
import * as T from 'three';
import { clock, rubberSkin, goo } from '../../kit/stuff.js';
const { sin, cos, PI, max, min, exp, floor } = Math;
const NOISE = `float h3(vec3 p){p=fract(p*.3183+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.03)*.3+n3(p*4.1)*.15;}
float cell(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 o=.2+.6*vec3(h3(i+g),h3(i+g+7.3),h3(i+g+3.9));a=min(a,length(g+o-f));}return a;}`;
// Without slime: soap and water. Nearly nothing in the middle, a pale rim with a rainbow in it.
const CLEAR = `green=mix(vec3(.50,.66,.70),vec3(.86,.97,1.),rim);a=clamp(.03+.03*smoothstep(.45,.75,flow)+rim*.42+lip*.04,0.,.7);shine=shine*.55+hue*vec3(.26,.20,.30)*(rim*.8+.03);`;
export function film({ tiny = false, clear = false } = {}) {
  const live = { uR: { value: 1 }, uThin: { value: 0 }, uT: clock };
  const m = new T.MeshPhysicalMaterial({
    color: '#6fe010',
    roughness: 0.05,
    metalness: 0,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    envMapIntensity: 1.35,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.OneFactor,
    blendDstAlpha: T.OneMinusSrcAlphaFactor,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, live);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP;uniform float uR,uThin,uT;\n${NOISE}`)
      // Light on a skin adds to what is seen through it; its green covers.
      .replace(
        '#include <opaque_fragment>',
        `
        vec3 p=vP/uR;float nv=abs(dot(normalize(normal),normalize(vViewPosition))),rim=pow(1.-nv,${tiny ? '2.6' : '2.7'}),thick=1.-.62*uThin;
        float flow=fb(vec3(p.x*2.7,p.y*1.25+uT*.22,p.z*2.7)),fine=fb(vec3(p.x*7.,p.y*2.6+uT*.5,p.z*7.)),wave=fb(vec3(p.x*1.9,uT*.16,p.z*1.9)),drop=p.y+(wave-.5)*.95+(fine-.5)*.05;
        float pool=smoothstep(-.42,-.60,drop),lip=smoothstep(.05,.0,abs(drop+.48)),ring=0.,dot_=0.;
        ${tiny ? '' : 'float c=cell(p*4.6+vec3(0.,uT*-.35,0.));ring=smoothstep(.055,.0,abs(c-.20))*smoothstep(.15,-.5,p.y);dot_=smoothstep(.2,.1,c)*pool;'}
        vec3 green=mix(vec3(.018,.27,.006),vec3(.10,.62,.008),clamp(flow*1.5-.2,0.,1.));green=mix(green,vec3(.012,.22,.004),pool*.6);green=mix(green,vec3(.40,.95,.07),clamp(rim*1.15+lip*.55+ring*.7,0.,1.));
        float a=clamp((${tiny ? '.10' : '.13'}+.17*smoothstep(.45,.75,flow))*thick+pool*.50*thick+rim*.78+lip*.30*thick+ring*.35*thick+dot_*.10,0.,.94);
        float lit=.50+.75*clamp(dot(totalDiffuse,vec3(.4,1.,.2)),0.,1.2);vec3 shine=totalSpecular*(gl_FrontFacing?1.25:.55);
        vec3 hue=.5+.5*cos(6.283*(vec3(0.,.33,.67)+nv*1.7+flow*.8));shine+=hue*vec3(.10,.16,.12)*rim;
        ${clear ? CLEAR : ''}gl_FragColor=vec4(green*lit*a*(gl_FrontFacing?1.:.8)+shine,a);`,
      );
  };
  m.customProgramCacheKey = () => 'bubbler' + tiny + (clear ? 'clear' : '');
  m.live = live;
  m.forceSinglePass = false;
  return m;
}
// Rows of a surface round the y axis; normals from its neighbours.
class Round {
  constructor(rows, cols, material) {
    Object.assign(this, { rows, cols });
    const n = (rows + 1) * cols,
      I = [];
    this.P = new Float32Array(n * 3);
    this.N = new Float32Array(n * 3);
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const a = i * cols + j,
          b = i * cols + ((j + 1) % cols);
        I.push(a, b, b + cols, a, b + cols, a + cols);
      }
    const g = (this.g = new T.BufferGeometry());
    g.setIndex(I);
    g.setAttribute('position', new T.BufferAttribute(this.P, 3));
    g.setAttribute('normal', new T.BufferAttribute(this.N, 3));
    this.mesh = new T.Mesh(g, material);
    this.mesh.frustumCulled = false;
    // Of each column its x and z.
    this.X = Float64Array.from({ length: cols }, (_, j) => sin((j / cols) * 2 * PI));
    this.Z = Float64Array.from({ length: cols }, (_, j) => cos((j / cols) * 2 * PI));
  }
  smooth() {
    const { P, N, rows, cols } = this,
      row = cols * 3;
    let k = 0;
    for (let i = 0; i <= rows; i++) {
      const up = i > 0 ? -row : 0,
        down = i < rows ? row : 0;
      for (let j = 0; j < cols; j++, k += 3) {
        const a = k + up,
          b = k + down,
          c = j > 0 ? k - 3 : k + row - 3,
          d = j < cols - 1 ? k + 3 : k - row + 3,
          ux = P[d] - P[c],
          uy = P[d + 1] - P[c + 1],
          uz = P[d + 2] - P[c + 2],
          vx = P[b] - P[a],
          vy = P[b + 1] - P[a + 1],
          vz = P[b + 2] - P[a + 2];
        let x = uy * vz - uz * vy,
          y = uz * vx - ux * vz,
          z = ux * vy - uy * vx,
          l = Math.sqrt(x * x + y * y + z * z);
        if (l < 1e-9) {
          x = 0;
          y = i ? 1 : -1;
          z = 0;
          l = 1;
        }
        N[k] = x / l;
        N[k + 1] = y / l;
        N[k + 2] = z / l;
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}
export class Skin extends Round {
  constructor(rows = 42, cols = 30, look) {
    super(rows, cols, film(look));
    this.mesh.renderOrder = 6;
    this.twice = Float64Array.from({ length: cols }, (_, j) => cos((j / cols) * 4 * PI));
    // What of each row never changes: q its angle from the bottom, `neck` how much it belongs to the neck, `closed` and `shut` how much it narrows when that closes, the skin and the opening.
    this.R = Array.from({ length: rows + 1 }, (_, i) => {
      const q = i < 13 ? 0.62 * (i / 13) ** 1.35 : 0.62 + (PI - 0.62) * ((i - 13) / (rows - 13)),
        y = -cos(q),
        neck = max(0, 1 - q / 0.95);
      return {
        out: sin(q),
        y,
        neck,
        pull: neck ** 2.6,
        width: neck ** 1.4,
        long: 1.5 * y * y - 0.5,
        egg: 5 * y * y * y - 3 * y,
        closed: exp(-(((q - 0.17) / 0.17) ** 2)),
        shut: exp(-(((q - 0.17) / 0.15) ** 2)),
      };
    });
    this.shape({});
  }
  // r radius; its lowest point hangs `d` under the middle and ends in a ring of radius `re` (0 = closed: a drop's tail); `pinch` 0..1 closes the neck.
  // Its wobble: a long or flat, b oval seen from above, c and s leaning to z and x, e egg.
  shape({ r = 1, d = r, re = 0, pinch = 0, a = 0, b = 0, c = 0, s = 0, e = 0, thin = 0 }) {
    const { P, X, Z, twice, R, cols, rows } = this,
      { live } = this.mesh.material;
    live.uR.value = r;
    live.uThin.value = thin;
    for (let i = 0, k = 0; i <= rows; i++) {
      const row = R[i],
        { out, y } = row,
        free = 1 - row.neck * (re > 0 ? 1 : 0.4),
        z = 1 + free * (a * row.long + e * 0.5 * row.egg),
        wide = r * out * z * (1 - pinch * 0.985 * row.closed),
        neck = re * row.width * (1 - pinch * 0.97 * row.shut),
        high = r * y * z - (d - r) * row.pull,
        oval = b * out * out;
      for (let j = 0; j < cols; j++, k += 3) {
        const side = (c * Z[j] + s * X[j]) * out * y,
          w = wide * (1 + free * (oval * twice[j] + side)),
          h = Math.sqrt(w * w + neck * neck);
        P[k] = X[j] * h;
        P[k + 1] = high * (1 + free * side * 0.6);
        P[k + 2] = Z[j] * h;
      }
    }
    this.smooth();
  }
}
// Thick red rubber, moulded with eight flat sides like everything else on him.
const moulded = () => {
  const m = rubberSkin('#b0100d');
  m.flatShading = true;
  m.clearcoat = 0.2;
  m.customProgramCacheKey = () => 'bubbler-bellows';
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    old(s);
    s.fragmentShader = s.fragmentShader.replace('gHigh=g*.25+f*.3;', 'gHigh=f*.05;');
  };
  return m;
};
// His slime in the thick: the kit's goo with a calm surface, or small drops look like scales.
export const slimeSkin = (glow) => {
  const m = goo({ color: '#4fd010', glow }),
    old = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    old(s);
    s.fragmentShader = s.fragmentShader.replace('gHigh=a;', 'gHigh=a*.12;');
  };
  m.customProgramCacheKey = () => 'bubbler-slime';
  return m;
};
const FOLD = [0.07, 0.27, 0.73, 0.93, 1.0],
  HIGH = [0, 1, 1, 0, 0];
export class Bellows extends Round {
  constructor() {
    super(12, 8, moulded());
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.X = Float64Array.from({ length: 8 }, (_, j) => sin(((j + 0.5) * PI) / 4) * 1.06);
    this.Z = Float64Array.from({ length: 8 }, (_, j) => cos(((j + 0.5) * PI) / 4) * 1.06);
    this.set(0.2, 0.66, 0.13);
  }
  // A neck that stays inside the brass seat, then two thick soft folds up to the cap. Without air all of it lies in the seat, under the cap; the more he is pumped up, the wider they open.
  set(long, wide, fold) {
    const { version } = this.g.attributes.position; // another one than ours: somebody else has moved the corners (stage/clothes.js)
    if (version === this.drawn && long === this.long && wide === this.wide && fold === this.fold) return; // most of the time he holds no air
    Object.assign(this, { long, wide, fold });
    const { P, X: across, Z: ahead, cols, rows } = this,
      neck = min(0.12, long * 0.5);
    for (let i = 0; i <= rows; i++) {
      const step = max(0, min(10, i - 1)),
        f = floor(step / 5),
        q = step - f * 5;
      const x = (f + FOLD[q]) / 2,
        X = i === 0 ? 0 : i === rows ? 1 : min(1, x),
        high = i === 0 || i === rows ? 0 : HIGH[q],
        bulge = max(0, sin(PI * X)) ** 0.42,
        r = 0.5 - 0.05 * X + (wide - 0.47) * bulge + fold * (high - 0.55) * min(1, min(X, 1 - X) * 9);
      for (let j = 0; j < cols; j++) {
        const o = (i * cols + j) * 3;
        P[o] = across[j] * r;
        P[o + 1] = i ? neck + X * (long - neck) : 0;
        P[o + 2] = ahead[j] * r;
      }
    }
    this.smooth();
    this.drawn = this.g.attributes.position.version;
  }
}
