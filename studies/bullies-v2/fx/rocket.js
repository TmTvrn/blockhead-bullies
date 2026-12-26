// The walker's rocket: a small cast toy in the bullies' colors with an angry face, a cut-out jet and puffs of smoke behind it.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board } from '../kit/solid.js';
import {
  NOISE,
  OUT,
  OVER,
  Pool,
  Seat,
  TAU,
  abs,
  clamp01,
  cos,
  min,
  paint,
  put4,
  random,
  rnd,
  sin,
  square,
} from './pool.js';
const u = new T.Vector3(),
  v = new T.Vector3(),
  w = new T.Vector3(),
  m = new T.Matrix4(),
  s = new T.Vector3(),
  t = new T.Vector3(),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  Z = new T.Vector3(0, 0, 1);
function shape() {
  const b = new Board(),
    out = [],
    add = (color, metal = 0, wear = 1) => {
      const g = b.take('x', 'red').geometry,
        n = g.attributes.position.count,
        c = paint(color),
        l = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) l.set([c.r, c.g, c.b, metal], i * 4);
      for (let i = 0; i < n; i++) g.attributes.edge.array[i] *= wear;
      g.setAttribute('coat', new T.BufferAttribute(l, 4));
      out.push(g);
    },
    prism = (z0, r0, z1, r1, bevel, n = 8) =>
      b.block(
        [...Array(n * 2)].map((_, i) => {
          const a = ((i % n) + 0.5) * (TAU / n),
            k = i < n ? r0 : r1;
          return [cos(a) * k, sin(a) * k, i < n ? z0 : z1];
        }),
        { bevel },
      );
  prism(-1.02, 1, 1.05, 1, 0.07);
  add('red');
  prism(1.02, 1.08, 1.4, 1.08, 0.06);
  add('yellow');
  // A long black nose, broken once, with a steel cap that has hit things before.
  prism(1.38, 0.96, 1.95, 0.72, 0.05);
  prism(1.93, 0.71, 2.3, 0.36, 0.04);
  prism(-1.36, 1.07, -1.0, 1.07, 0.06);
  add('black');
  prism(2.28, 0.37, 2.5, 0.2, 0.05);
  add('steel', 1);
  prism(-1.86, 0.62, -1.34, 0.9, 0.05);
  add('blue');
  b.plate(
    [...Array(8)].map((_, i) => [cos(((i + 0.5) * TAU) / 8) * 0.5, sin(((i + 0.5) * TAU) / 8) * 0.5]),
    -1.89,
    -1.84,
    { bevel: 0.01 },
  );
  add('ink');
  for (let i = 0; i < 4; i++) {
    const at = new T.Matrix4().makeRotationZ((i * TAU) / 4 + TAU / 8),
      fin = (l, h, o) =>
        b.block(
          l.flatMap(([x, z]) => [
            [x, -h, z],
            [x, h, z],
          ]),
          { bevel: o, at },
        );
    fin(
      [
        [0.86, 0.15],
        [0.86, -1.3],
        [1.72, -1.72],
        [1.72, -0.95],
      ],
      0.115,
      0.045,
    );
    add('yellow');
    fin(
      [
        [1.7, -0.86],
        [1.7, -1.8],
        [1.95, -1.86],
        [1.95, -1.02],
      ],
      0.16,
      0.05,
    );
    add('black');
  }
  // Eyes on both sides, as he rolls while he flies: seen by whoever he flies at, brows down, pupils squeezed under them.
  for (const f of [0, 1]) {
    const at = new T.Matrix4().makeRotationZ((f * TAU) / 2);
    for (const e of [-1, 1]) {
      const flat = (l, y0, y1, o) =>
        b.block(
          l.flatMap(([x, z]) => [
            [x * e, y0, z],
            [x * e, y1, z],
          ]),
          { bevel: o, at },
        );
      flat(
        [
          [0.04, 0.0],
          [0.38, -0.5],
          [0.38, 0.52],
          [0.1, 0.62],
        ],
        0.88,
        0.965,
        0.022,
      );
      add('#efe6d2', 0, 0.3);
      flat(
        [
          [0.09, 0.0],
          [0.25, -0.2],
          [0.25, 0.24],
          [0.09, 0.27],
        ],
        0.9,
        0.99,
        0.018,
      );
      flat(
        [
          [0.0, 0.1],
          [0.0, -0.14],
          [0.42, -0.74],
          [0.42, -0.44],
        ],
        0.88,
        1.04,
        0.025,
      );
      add('ink', 0, 0.4);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    b.turned(
      [
        [0, -0.03],
        [0.1, -0.03, 1],
        [0.1, 0.03, 1],
        [0.05, 0.065, 1],
        [0, 0.07],
      ],
      12,
      { at: new T.Matrix4().makeRotationZ(a - TAU / 4).multiply(new T.Matrix4().makeTranslation(0, 1.0, 1.21)) },
    );
  }
  add('steel', 1);
  return mergeGeometries(out);
}
// Cast lacquer in one pass: chipped edges, bare metal below, scuffs, brushed film. The same idea as the bullies' skin, cheap enough for something that small and fast.
function lacquer() {
  const m = new T.MeshPhysicalMaterial({ roughness: 0.36, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.16 });
  m.onBeforeCompile = (k) => {
    k.vertexShader = k.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 coat;attribute float edge;varying vec4 vCoat;varying vec4 vAt;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoat=coat;vAt=vec4(position,edge);');
    k.fragmentShader = k.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec4 vCoat;varying vec4 vAt;float wearBare,wearRub;${NOISE}float n3(vec3 p){float i=floor(p.z),f=fract(p.z);return mix(n2(p.xy+i*17.3),n2(p.xy+(i+1.)*17.3),f*f*(3.-2.*f));}`,
      )
      .replace(
        '#include <color_fragment>',
        `vec3 c=vCoat.rgb;float g1=n3(vAt.xyz*4.3),g2=n3(vAt.xyz*13.+5.),g3=n3(vAt.xyz*37.);float bite=vAt.w*(.16+.62*g1)+g2*.36+g3*.16-.83;wearBare=max(smoothstep(.0,.03,bite),vCoat.a);float primer=smoothstep(-.05,-.025,bite)*(1.-vCoat.a);
        wearRub=smoothstep(.5,.8,n3(vAt.xyz*vec3(9.,9.,1.4)+3.))*.6+g3*.3;c*=.90+.16*g1-.07*wearRub;c=mix(c,c*1.15+vec3(.10),primer*(1.-wearBare)*.8);c=mix(c,vec3(.50,.475,.45)*(.75+.4*g3),wearBare);diffuseColor.rgb=c;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor=mix(roughness+.22*wearRub,.36+.2*g2,wearBare);',
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=wearBare*.92;')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n')
      .replace('material.clearcoat = clearcoat;', 'material.clearcoat = clearcoat*(1.-wearBare)*(1.-.5*wearRub);');
  };
  return m;
}
export function makeRockets(n = 10) {
  const o = new T.InstancedMesh(shape(), lacquer(), n);
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  o.count = 0;
  o.visible = false;
  return o;
}
// The jet: bands of white, yellow and orange with torn tongues, a cut-out shape that is round all the same.
export function makeFlames(n = 10) {
  const prof = [];
  for (let i = 0; i <= 14; i++) {
    const k = i / 14;
    prof.push(new T.Vector2(Math.max(0.001, Math.pow(sin(Math.PI * Math.pow(k * 0.94 + 0.03, 0.55)), 0.8)), k));
  }
  const uniforms = { uTime: { value: 0 } };
  return Object.assign(
    new Pool(
      new T.LatheGeometry(prof, 24),
      n,
      { mid: 4, uu: 4, vv: 4 },
      new T.ShaderMaterial({
        ...OVER,
        side: T.DoubleSide,
        uniforms,
        vertexShader: `attribute vec4 mid,uu,vv;uniform float uTime;varying float t,a,f,sd;${NOISE}void main(){t=position.y;a=atan(position.z,position.x);sd=vv.w;vec3 n=normalize(cross(vv.xyz,uu.xyz));float s=length(uu.xyz),wag=t*t*.22*s;
      vec3 p=mid.xyz+(uu.xyz*position.x+vv.xyz*position.z)*(1.+.12*sin(uTime*41.+t*9.+sd))+n*t*uu.w+(uu.xyz*sin(uTime*23.+sd-t*5.)+vv.xyz*cos(uTime*19.+sd-t*4.))/s*wag;
      vec3 q=normalize((uu.xyz*position.x+vv.xyz*position.z)/s+n*(t-.35)*.5);f=abs(dot(q,normalize(cameraPosition-p)));sd+=mid.w*0.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying float t,a,f,sd;uniform float uTime;${NOISE}${OUT}void main(){float n=n2(vec2(a*1.6+sd,t*5.-uTime*11.))*.6+n2(vec2(a*3.2,t*9.-uTime*17.))*.4,x=t*1.15+(1.-f)*.42+(n-.5)*.42;
      float px=fwidth(x)+.01,A=1.-smoothstep(1.-px,1.+px,x);if(A<.01)discard;vec3 c=mix(vec3(1.,.97,.80),vec3(1.,.72,.12),smoothstep(.40-px,.40+px,x));c=mix(c,vec3(1.,.27,.02),smoothstep(.70-px,.70+px,x));c=mix(c,vec3(.50,.05,.01),smoothstep(.93-px,.93+px,x));gl_FragColor=show(c,1.,A);}`,
      }),
      6,
    ),
    { uniforms },
  );
}
const hot = new T.Color('#ff8a2a');
export class Rocket {
  constructor(fx, object, o) {
    Object.assign(this, { fx, power: 0, spin: 0, r: 0.5, ...o });
    this.object = object;
    this.seat = new Seat(object, o);
    this.turn = 0;
    this.k = 0;
    this.was = new T.Vector3();
    this.far = 0;
    this.set = false;
    this.seed = random() * 30;
  }
  tick(dt) {
    const { fx, seat, object } = this;
    seat.read();
    const R = this.r * seat.k,
      P = seat.p,
      o = fx.rockets;
    this.turn += this.spin * dt;
    this.k += (clamp01(this.power) - this.k) * min(1, dt * 18);
    object.matrixWorld.decompose(t, q, s);
    q.multiply(q2.setFromAxisAngle(Z, this.turn));
    if (o.count < o.instanceMatrix.count) {
      o.setMatrixAt(o.count++, m.compose(P, q, s.setScalar(R)));
    }
    w.copy(Z).applyQuaternion(q);
    if (!this.set) {
      this.was.copy(P);
      this.set = true;
    }
    if (this.k > 0.02) {
      square(w, u, v);
      const f = this.k * (0.85 + 0.3 * abs(sin(fx.time * 31 + this.seed))),
        i = fx.flames.next(),
        A = fx.flames.a,
        r = R * 0.62 * (0.7 + 0.3 * this.k);
      if (i >= 0) {
        put4(A.mid, i, P.x - w.x * R * 1.8, P.y - w.y * R * 1.8, P.z - w.z * R * 1.8, 0);
        put4(A.uu, i, u.x * r, u.y * r, u.z * r, R * 3.4 * f);
        put4(A.vv, i, v.x * r, v.y * r, v.z * r, this.seed);
      }
      fx.sprites.glow(P.x - w.x * R * 2.4, P.y - w.y * R * 2.4, P.z - w.z * R * 2.4, R * 2.6, hot, 0.22 * f, 0, 0);
      // Smoke by the way he flew, not by the clock.
      const way = P.distanceTo(this.was);
      this.far += min(way, 2);
      const step = R * (fx.reduce ? 2.6 : 1.25);
      let guard = 4;
      while (this.far > step && guard-- > 0) {
        this.far -= step;
        const b = R * 4.2 + this.far,
          p = fx.puffs.add(
            P.x - w.x * b + rnd(R * 0.25),
            P.y - w.y * b + rnd(R * 0.25),
            P.z - w.z * b + rnd(R * 0.25),
            -w.x * 0.7 + rnd(0.2),
            -w.y * 0.7 + rnd(0.2),
            -w.z * 0.7 + rnd(0.2),
            R * (0.75 + 0.35 * random()),
            0.55 + 0.35 * random(),
            'smoke',
            0.75,
          );
        p.grow = 0.8;
      }
      if (this.far > step) this.far = 0;
    }
    this.was.copy(P);
  }
}
