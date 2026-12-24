// All the green slime: the pool with its bubbles, the pour out of the big pipe, the puddles with their
// strings, the overflow under Bomb and the drips. Shading is in goo-shader.js, the melted lumps in goo-mesh.js.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bend, ellipse, melt, puddle, skin, string } from './goo-mesh.js';
import { slime, slimeClock } from './goo-shader.js';
import { HOLE, PUDDLES, SHOT, SLIME, ray, spot } from './place.js';

const { sin, cos, min, max, abs, PI, exp, hypot } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const soft = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
const luck = (i) => {
  const s = sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const inside = (list, x, z) => {
  let odd = false;
  for (let i = 0, j = list.length - 1; i < list.length; j = i++) {
    const [ax, az] = list[i],
      [bx, bz] = list[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
  }
  return odd;
};
// The point under a pixel on the upright plane through z.
const wall = (px, py, z) => {
  const a = ray(px, py, 1).sub(new T.Vector3(0, SHOT.eye, 0));
  return a.multiplyScalar(z / a.z).add(new T.Vector3(0, SHOT.eye, 0));
};
const RINGS = 6; // ripples at once, on the pool and on the puddles

// ---- the big pool
const WAVES = `uniform vec4 rings[${RINGS}];
vec3 ringing(vec2 p){vec3 o=vec3(0.);for(int i=0;i<${RINGS};i++){vec4 r=rings[i];if(r.w<=0.)continue;vec2 d=p-r.xy;float l=length(d)+1e-3,u=l-r.z*1.5,
  k=r.w*exp(-u*u*14.)*exp(-r.z*1.5)*smoothstep(0.,.12,r.z);o.x+=k*sin(u*13.)*.09;o.yz+=d/l*k*cos(u*13.)*1.1;}return o;}
`;
const SWELL = `
vec3 swell(vec2 p,float t){vec3 o=vec3(0.);vec2 w=p+vec2(sin(p.y*.7+t*.31),cos(p.x*.6-t*.27))*.7;
  vec2 k=vec2(1.3,.9);float a=dot(w,k)+t*.7;o+=vec3(sin(a),k*cos(a))*.032;
  k=vec2(-1.1,2.1);a=dot(w,k)-t*.85;o+=vec3(sin(a),k*cos(a))*.02;
  k=vec2(2.9,-1.7);a=dot(w,k)+t*1.1;o+=vec3(sin(a),k*cos(a))*.010;
  k=vec2(-3.6,-3.1);a=dot(w,k)+t*1.3;o+=vec3(sin(a),k*cos(a))*.006;return o;}
`;
function makePool(mist, rings, domes) {
  const g = new T.PlaneGeometry(13.4, 13, 42, 40).rotateX(-PI / 2).translate(4.5, SLIME, -9.6),
    n = domes.value.length,
    more = `uniform vec4 domes[${n}];`;
  const m = slime({
    mist, light: 0.20, thin: 0.10, top: 0, strip: 0.12, scale: 0.62, depth: 0.9, veins: 0.55, beads: 0.7, beadScale: 2.1, bump: 0.045, rough: 0.12, envMapIntensity: 0.5, shine: 0.45, flow: [0.07, 0, 0.12],
    uniforms: { rings, domes },
    vertexHead: WAVES + SWELL + more,
    vertex: `{vec2 p=position.xz;transformed.y+=swell(p,slimeT).x+ringing(p).x;
      for(int i=0;i<${n};i++){float d=length(p-domes[i].xy)-domes[i].z;transformed.y+=domes[i].z*.12*exp(-max(d,0.)*7.)*step(.02,domes[i].z);}}`,
    head: WAVES + SWELL + more,
    bend: `{vec4 f1=n3d(vec3(wp.x*2.6+slimeT*.15,slimeT*.35,wp.z*4.2)),f2=n3d(vec3(wp.x*5.5,slimeT*.5,wp.z*8.5+slimeT*.2));
        g+=vec3(f1.y*2.6,0.,f1.w*4.2)*.03+vec3(f2.y*5.5,0.,f2.w*8.5)*.010*(1.-smoothstep(10.,24.,length(vViewPosition)));}
      vec3 sw=swell(wp.xz,slimeT)*1.5+ringing(wp.xz);g+=vec3(sw.y,0.,sw.z);float ringLight=0.,under=0.;
      for(int i=0;i<${n};i++){vec4 b=domes[i];if(b.z<.02)continue;vec2 to=wp.xz-b.xy;float l=length(to),d=l-b.z;
        if(d>.6)continue;float out_=smoothstep(-.04,.02,d);g.xz-=to/max(l,.01)*exp(-max(d,0.)*9.)*.42*out_;
        ringLight+=exp(-d*d*500.)*.35*smoothstep(-.6,.9,to.y/max(l,.01))+exp(-max(d,0.)*6.)*.22*out_;under=max(under,1.-smoothstep(-.12,0.,d));}`,
    paint: `float crest=smoothstep(.0,.075,sw.x+(swirl-.5)*.16);
      // Bands of light that the waves gather, and slow, darker deeps.
      vec2 cp=wp.xz*1.05+vec2(a1,a2)*1.9;float c1=n3d(vec3(cp,slimeT*.16)).x,c2=n3d(vec3(cp*1.9+5.,slimeT*.22)).x;
      float lace=ridge(c1,.035)*smoothstep(.3,.65,c2)+ridge(c2,.03)*.5*smoothstep(.45,.7,a1);
      light-=(smoothstep(.2,.8,swirl)-.5)*.42;light=.20+(light-.20)*.55;light+=crest*.07+lace*.34*smoothstep(.3,.62,a2+a1*.3)+ringLight*.8+under*.05;
      light-=.34*smoothstep(-9.5,-14.,wp.z)-.10*smoothstep(-9.5,-6.5,wp.z);
      light+=.35*exp(-dot(wp.xz-vec2(3.6,-13.2),wp.xz-vec2(3.6,-13.2))*.5);`,
    key: 'pool',
  });
  return new T.Mesh(g, m);
}
// ---- glassy bubbles: one see-through skin, all in one draw
const DOMES = [
  // pixel x, pixel y of the foot, radius
  [1134, 872, 0.62], [1215, 1010, 0.80], [1074, 934, 0.49], [1288, 903, 0.42], [1345, 1016, 0.44], [1005, 984, 0.46], [1470, 950, 0.36],
  [955, 942, 0.31], [808, 948, 0.30], [1165, 930, 0.30], [1222, 906, 0.13], [1420, 905, 0.10], [1440, 985, 0.08], [1100, 975, 0.08],
];
function makeBubbles(mist, domes) {
  const n = domes.value.length + 1,
    g = new T.InstancedBufferGeometry(),
    s = new T.SphereGeometry(1, 24, 9, 0, PI * 2, 0, PI * 0.56);
  g.index = s.index;
  g.attributes.position = s.attributes.position;
  g.attributes.normal = s.attributes.normal;
  const at = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4),
    how = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  g.setAttribute('at', at);
  g.setAttribute('how', how); // wobble, seed, thinness just before it bursts
  g.instanceCount = n;
  const m = new T.MeshPhysicalMaterial({ color: '#000', roughness: 0.04, ior: 1.7, transparent: true, depthWrite: false, envMapIntensity: 1.3 });
  m.onBeforeCompile = (o) => {
    o.uniforms.slimeT = slimeClock;
    o.vertexShader =
      'attribute vec4 at;attribute vec3 how;varying vec3 vO,vHow;uniform float slimeT;\n' +
      o.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position;vO=position;vHow=how;
        {float w=how.x*sin(slimeT*9.+how.y*7.+position.y*3.),v=.035*sin(slimeT*2.1+how.y*9.+atan(position.z,position.x)*2.)*(1.-position.y);
        transformed.xz*=1.+w*.5+v;transformed.y*=(1.-w)*.94;transformed=transformed*at.w+at.xyz;}`);
    o.fragmentShader =
      'varying vec3 vO,vHow;float bubble;\n' +
      o.fragmentShader
        .replace(
          '#include <emissivemap_fragment>',
          `{float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.),f=1.-ndv;vec3 wn=normalize(vO);
          float rim=smoothstep(.55,.97,f),hair=smoothstep(.76,.88,f)*(1.-smoothstep(.93,1.,f)*.4);
          // Light that came in at the top gathers low on the far side.
          float pool_=smoothstep(.55,1.,dot(normalize(vec3(wn.x,wn.y,wn.z)),normalize(vec3(.35,.25,.9))))*.30;
          float low=smoothstep(.45,-.05,vO.y);
          float dark=smoothstep(.22,.5,f)*(1.-smoothstep(.55,.68,f));
          float swirl=sin(vO.y*9.+sin(vO.x*4.+vHow.y*5.)*1.6+vO.z*3.)*.5+.5;
          vec3 c=mix(vec3(.10,.26,.0),vec3(.5,.84,.0),clamp(rim*.5+pool_*2.+swirl*.25,0.,1.));
          c=mix(c,vec3(.66,1.,.06),hair*.7);
          c=mix(c,vec3(.58,.92,.02),low*.7);bubble=mix(.26+.12*swirl*f+pool_+low*.42+dark*.25,.85,rim*.45+hair*.4)*(1.-vHow.z*.6);
          c=mix(c,vec3(.13,.32,.0),dark*.85*(1.-low));
          totalEmissiveRadiance+=c;}`,
        )
        .replace('#include <opaque_fragment>', `{vec3 sh=reflectedLight.directSpecular+reflectedLight.indirectSpecular;float k=smoothstep(.3,.8,max(sh.g,sh.b));
          // The lamp has a cross in it, like the windows in his eyes.
          vec3 mr=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);k*=.45+.55*smoothstep(.012,.035,abs(mr.x-.08))*smoothstep(.012,.035,abs(mr.z+.2));
          bubble=clamp(bubble+k*(1.-bubble),0.,1.);outgoingLight=totalEmissiveRadiance*(1.-k)+sh*1.5*k;
          // The hall's windows in the upper left of the skin, soft and broken, and a few sparks.
          vec3 wn=normalize(vO);float q1=dot(wn,normalize(vec3(-.34,.80,.42))),q2=dot(wn,normalize(vec3(-.72,.42,.52))),q3=dot(wn,normalize(vec3(.60,.62,.45)));
          float br=.55+.45*sin(wn.x*31.+vHow.y*9.+sin(wn.y*17.)*2.),w=smoothstep(.945,.995,q1)*mix(br,1.,.45)+smoothstep(.975,.998,q2)*.8*br+smoothstep(.985,.999,q3)*.6*br;
          w+=smoothstep(.9975,.999,dot(wn,normalize(vec3(.05,.72,.66))))+smoothstep(.998,.9992,dot(wn,normalize(vec3(-.2,.45,.85))));w=min(w,1.)*(1.-vHow.z);
          outgoingLight=mix(outgoingLight,vec3(.93,1.,.88),w*.85);bubble=max(bubble,w*.9);}
          diffuseColor.a=bubble;
          #include <opaque_fragment>`);
    mist(o);
    o.fragmentShader = o.fragmentShader.replace('outgoingLight=haze(outgoingLight);', 'outgoingLight=mix(outgoingLight,haze(outgoingLight),.45);');
  };
  m.customProgramCacheKey = () => 'goo-bubbles';
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return { mesh, at, how };
}

// ---- the pour out of the big pipe
function makeFall(mist) {
  const D = 17,
    line = [[150, 48, 0.56], [205, 62, 0.62], [243, 72, 0.64], [287, 92, 0.65], [322, 122, 0.64], [342, 160, 0.63], [348, 205, 0.6], [346, 255, 0.57], [342, 310, 0.57], [343, 344, 0.55], [345, 356, 0.4], [347, 372, 0.12], [346, 470, 0.11], [347, 550, 0.12], [348, 592, 0.32]],
    c = new T.CatmullRomCurve3(line.map(([x, y]) => ray(x, y, D))),
    N = 72,
    M = 36,
    long = c.getLength(),
    pts = c.getSpacedPoints(N),
    pos = [],
    nor = [],
    uv = [],
    index = [],
    Z = new T.Vector3(0, 0, 1),
    tan = new T.Vector3(),
    // Radius by nearest listed point: read it off along the curve.
    keys = line.map(([x, y, r]) => ({ p: ray(x, y, D), r })),
    wide = (i) => {
      const p = pts[clamp(i, 0, N)];
      let a = 0;
      for (let k = 1; k < keys.length; k++) if (keys[k].p.distanceTo(p) < keys[a].p.distanceTo(p)) a = k;
      let sum = 0,
        w = 0;
      for (const k of keys) {
        const e = exp(-((k.p.distanceTo(p) / 0.36) ** 2));
        sum += e * k.r;
        w += e;
      }
      return w > 1e-4 ? sum / w : keys[a].r;
    };
  const R = Array.from({ length: N + 1 }, (_, i) => wide(i));
  const at = (i, a) => {
    const j = clamp(i, 0, N),
      p = pts[j],
      t = j / N,
      q = pts[min(N, j + 1)],
      o = pts[max(0, j - 1)];
    tan.subVectors(q, o).normalize();
    const side = new T.Vector3().crossVectors(Z, tan).normalize(),
      f = soft(0.1, 0.45, t),
      // Folds: ropes that run with the stream, twist a little and deepen as it stretches.
      r = R[j] * (1 + (0.03 + 0.05 * f) * sin(a * 5 + t * 5) + 0.045 * f * sin(a * 8 - t * 7 + 1) + 0.03 * f * sin(a * 13 + t * 9 + 2.2) + 0.03 * sin(t * 22 + a * 2));
    return new T.Vector3().copy(p).addScaledVector(side, cos(a) * r).addScaledVector(Z, sin(a) * r * mix(0.86, 0.7, f));
  };
  const n = new T.Vector3();
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * 2 * PI,
        p = at(i, a),
        u = at(min(N, i + 1), a).sub(at(max(0, i - 1), a)),
        v = at(i, a + 0.02).sub(at(i, a - 0.02));
      n.crossVectors(v, u).normalize();
      const out = p.clone().sub(pts[i]);
      if (n.dot(out) < 0) n.negate();
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      uv.push(i / N, j / M);
    }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j,
        b = a + M + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  // Which way round the triangles face, settled by looking at one.
  {
    const [a, b, d] = [index[0], index[1], index[2]].map((i) => new T.Vector3().fromBufferAttribute(g.attributes.position, i)),
      f = b.sub(a).cross(d.sub(a));
    if (f.dot(new T.Vector3().fromBufferAttribute(g.attributes.normal, 0)) < 0) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
    g.setIndex(index);
  }
  const m = slime({
    mist, tube: { r: 0.55, long }, stretch: [1.25, 0.24, 1.25], flow: 1.7, light: 0.33, thin: 0.42, top: 0.05, scale: 1.7, depth: 0.32, veins: 0.85, beads: 0.6, beadScale: 2.6, bump: 0.045, rough: 0.1, envMapIntensity: 0.8,
    vertex: `{float l=uv.x*${long.toFixed(3)},a=uv.y*6.2831853,k=smoothstep(.12,.35,uv.x);
      transformed+=normal*k*(.022*sin(l*3.1-slimeT*5.+sin(a*3.)*1.2)+.014*sin(l*5.3-slimeT*7.6+a*2.));}`,
    paint: `light-=.1*smoothstep(.35,.0,vQ.y/${long.toFixed(3)});`,
    key: 'fall',
  });
  const mesh = new T.Mesh(g, m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---- puddles, crowns, the overflow: grown once, one mesh
function rough2(x, z) {
  return sin(x * 3.1 + sin(z * 2.3) * 1.3) * 0.5 + sin(z * 4.7 + x * 1.9) * 0.3 + sin(x * 7.3 - z * 5.1) * 0.2;
}
const SAW = { rx: PUDDLES[0].rx, rz: PUDDLES[0].rz, x: PUDDLES[0].x, z: PUDDLES[0].z };
const BOMB = PUDDLES[1];
const lobes = (list) => list.map(([px, py, rx, rz, turn = 0]) => ({ ...(({ x, z }) => ({ x, z }))(spot(px, py)), rx, rz, turn }));
const sawBits = [{ ...SAW, rx: SAW.rx * 0.88, rz: SAW.rz * 0.8 }, ...lobes([[430, 690, 1.0, 0.42], [455, 695, 0.95, 0.3], [505, 685, 0.42, 0.2], [80, 712, 1.3, 0.6], [250, 717, 1.9, 0.5], [385, 705, 1.35, 0.5], [45, 655, 0.9, 0.5]])];
const bombBits = lobes([[862, 698, 1.15, 0.36], [770, 694, 0.75, 0.1], [742, 692, 0.3, 0.06], [905, 706, 0.9, 0.42, 0.1], [960, 715, 0.8, 0.5, 0.3], [960, 736, 0.9, 0.12, 0.35], [1035, 716, 0.62, 0.5]]);
const edgeOf = (list, wob) => (x, z) => {
  let d = 1e9;
  for (const e of list) d = melt(d, ellipse(x, z, e), 0.4);
  return d + rough2(x * 0.9, z * 1.1) * wob;
};
const sawEdge = edgeOf(sawBits, 0.13),
  bombEdge = edgeOf(bombBits, 0.05);
// How deep one stands in a puddle at x, z: above 0 inside.
const wet = (x, z) => max(-sawEdge(x, z), -bombEdge(x, z));

// The lip under Bomb's foot: along it, and out over the pool.
const LIP = spot(1016, 762);
function makeLumps(mist, rings, ties) {
  const zs = PUDDLES[0].z,
    // [pixel x, pixel y, nearer or farther, radius] from the foot of a string to its tip.
    S = (z, list, k) => {
      let line = list.map(([x, y, dz, r]) => {
        const p = wall(x, y, z + dz);
        return [p.x, max(p.y, 0.02), p.z, r];
      });
      if (list.at(-1)[3] < 0.03) {
        // A thin one that holds on to somebody: only its foot is grown here, the thread moves.
        const at = (t) => bend(line, 9)[Math.round(t * 8)],
          a = at(0),
          m = at(0.5),
          c = at(1);
        ties.push({ a, c, b: [0, 1, 2].map((i) => 2 * m[i] - (a[i] + c[i]) / 2), i: ties.length });
        line = [a, [...at(0.25).slice(0, 3), 0.05]];
      }
      return string(bend(line, 8), k);
    };
  const saw = [
    S(zs, [[76, 690, 0.3, 0.12], [76, 672, 0.28, 0.05], [71, 640, 0.25, 0.034], [68, 606, 0.22, 0.027]], 0.3),
    S(zs, [[106, 680, 0.1, 0.12], [102, 655, 0.1, 0.045], [98, 625, 0.1, 0.034], [97, 592, 0.1, 0.027]], 0.26),
    S(zs, [[84, 688, 0.5, 0.16], [106, 670, 0.5, 0.09], [130, 640, 0.42, 0.06], [146, 605, 0.34, 0.042], [159, 568, 0.25, 0.027]], 0.32),
    S(zs, [[150, 700, 0.75, 0.1], [147, 672, 0.72, 0.045], [152, 648, 0.66, 0.034], [160, 628, 0.55, 0.027]], 0.24),
    S(zs, [[182, 700, 0.7, 0.1], [173, 682, 0.68, 0.05], [168, 664, 0.62, 0.027]], 0.24),
    S(zs, [[122, 704, 0.7, 0.13], [116, 688, 0.7, 0.07], [112, 674, 0.66, 0.05]], 0.26),
    S(zs, [[245, 704, 0.75, 0.13], [256, 686, 0.72, 0.05], [264, 660, 0.66, 0.027]], 0.28),
    S(zs, [[280, 706, 0.75, 0.12], [274, 690, 0.75, 0.05], [270, 672, 0.7, 0.027]], 0.24),
    S(zs, [[322, 702, 0.6, 0.18], [308, 684, 0.6, 0.075], [298, 660, 0.52, 0.038], [291, 636, 0.4, 0.027]], 0.34),
    S(zs, [[306, 690, 0.0, 0.13], [314, 666, 0.0, 0.06], [326, 640, 0.0, 0.05], [336, 618, 0.05, 0.075]], 0.28),
    S(zs, [[322, 694, 0.1, 0.12], [331, 676, 0.1, 0.06], [341, 654, 0.1, 0.085]], 0.26),
    S(zs, [[334, 706, 0.5, 0.17], [350, 688, 0.5, 0.08], [361, 668, 0.45, 0.055], [369, 652, 0.4, 0.035]], 0.34),
    S(zs, [[420, 694, 0.25, 0.13], [427, 676, 0.25, 0.045], [431, 655, 0.25, 0.034], [434, 636, 0.25, 0.027]], 0.28),
    S(zs, [[400, 700, 0.4, 0.1], [402, 684, 0.4, 0.04], [404, 668, 0.4, 0.027]], 0.22),
    S(zs, [[24, 690, 0.3, 0.12], [18, 672, 0.3, 0.06], [12, 656, 0.3, 0.12]], 0.24),
    S(zs, [[52, 676, -0.4, 0.12], [48, 660, -0.4, 0.05], [44, 648, -0.4, 0.075]], 0.24),
    // In front of the boots, and up their sides.
    ...[
      [[138, 716, 0.1], [146, 694, 0.055], [150, 668, 0.04], [153, 650, 0.03]], [[176, 714, 0.13], [170, 692, 0.075], [165, 672, 0.04]], [[196, 706, 0.12], [192, 684, 0.07], [197, 662, 0.04]],
      [[232, 716, 0.13], [238, 694, 0.08], [243, 664, 0.045]], [[262, 718, 0.13], [265, 692, 0.07], [265, 662, 0.04]], [[312, 716, 0.16], [304, 692, 0.085], [296, 662, 0.05], [290, 646, 0.03]], [[100, 712, 0.13], [116, 690, 0.08], [128, 668, 0.045]],
    ].map((l) => S(zs, l.map(([x, y, r]) => [x, y, -13.45 - zs, r]), 0.26)),
    S(zs, [[212, 690, -0.5, 0.12], [216, 664, -0.5, 0.045], [222, 642, -0.5, 0.027]], 0.24),
  ];
  // Slime heaped up around the boots.
  for (const [px, py, z, r, h] of [[136, 700, -13.85, 0.6, 0.24], [262, 704, -13.65, 0.52, 0.24], [90, 672, -14.9, 0.4, 0.05], [392, 690, -14.4, 0.42, 0.06]]) {
    const o = wall(px, py, z),
      ring = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * 2 * PI + luck(i) * 0.15;
      ring.push([o.x + cos(a) * r * 1.15, 0.03 + h * (0.35 + 0.65 * abs(sin(i * 1.7 + px))), z + sin(a) * r, 0.05 + 0.035 * luck(i + px)]);
    }
    saw.push(string(ring, 0.24));
  }
  const floor = (edge, rim, deep) => (x, z) => {
    const e = edge(x, z),
      l = hypot(x - SAW.x - 2.3, z - SAW.z - 0.4),
      low = deep + 0.018 * rough2(x * 2.2, z * 2.6) + 0.012 * sin(l * 11) * exp(-l),
      out = max(e + rim * 0.4, 0);
    return (y) => (y < -0.02 ? out - 0.02 - y : puddle(e, y, rim, low));
  };
  const one = skin(floor(sawEdge, 0.075, 0.075), saw, [-12, -0.045, -16.9], [-3.1, 1.0, -12.7], 0.054);

  const zb = -14.75,
    side = spot(1085, 728).sub(spot(985, 776)).setY(0).normalize(),
    a = [side.x, side.z], // along the lip
    o = [-side.z, side.x], // out over the pool
    L = (u, v, y, r) => [LIP.x + a[0] * u + o[0] * v, y, LIP.z + a[1] * u + o[1] * v, r];
  const bomb = [
    S(zb, [[862, 696, 0, 0.14], [872, 655, 0, 0.036], [866, 622, 0, 0.028], [848, 600, 0, 0.028], [844, 576, 0, 0.065]], 0.26),
    S(zb, [[850, 696, 0.2, 0.15], [849, 662, 0.2, 0.05], [838, 632, 0.2, 0.036], [818, 607, 0.2, 0.105]], 0.28),
    S(zb, [[846, 698, 0.35, 0.13], [836, 680, 0.35, 0.045], [824, 664, 0.35, 0.032], [806, 651, 0.35, 0.085]], 0.26),
    S(zb, [[832, 698, 0.4, 0.12], [808, 690, 0.4, 0.05], [782, 674, 0.4, 0.07]], 0.24),
    S(zb, [[872, 698, 0.3, 0.12], [874, 682, 0.3, 0.05], [880, 660, 0.3, 0.027]], 0.24),
    // The string along Bomb's belly.
    S(zb, [[1036, 734, 2.6, 0.12], [1041, 706, 2.45, 0.075], [1060, 688, 2.3, 0.055], [1084, 676, 2.2, 0.042], [1103, 668, 2.15, 0.07]], 0.28),
    // Over the edge: ropes from both sides of the boot that merge into one long drip.
    string(bend([L(-0.95, -0.3, 0.02, 0.06), L(-0.62, -0.08, 0.05, 0.1), L(-0.36, 0.16, 0.0, 0.12), L(-0.2, 0.28, -0.35, 0.1), L(-0.09, 0.28, -0.75, 0.095), L(-0.02, 0.27, -1.1, 0.12)], 14), 0.2),
    string(bend([L(-0.3, -0.35, 0.03, 0.1), L(-0.1, 0.0, 0.05, 0.13), L(-0.02, 0.24, -0.12, 0.13), L(0.0, 0.29, -0.5, 0.11), L(0.0, 0.27, -1.05, 0.13)], 10), 0.2),
    string(bend([L(0.55, -0.35, 0.03, 0.09), L(0.42, 0.0, 0.05, 0.1), L(0.3, 0.24, -0.1, 0.1), L(0.16, 0.28, -0.5, 0.08), L(0.04, 0.27, -0.95, 0.08)], 11), 0.2),
  ];
  const two = skin(floor(bombEdge, 0.05, 0.05), bomb, [-1.3, -1.95, -16.0], [5.1, 1.45, -10.9], 0.046, (p, i) => p[i * 3 + 1] < 0.004 && !inside(HOLE, p[i * 3], p[i * 3 + 2]) && p[i * 3 + 1] > -0.2);
  // The thick rope that hangs from the lip all the way down.
  const F = spot(1379, 955, SLIME), T0 = spot(1376, 728),
    q = (t, y, r) => [mix(T0.x, F.x, t), y, mix(T0.z, F.z, t), r],
    rope = [string(bend([q(0.36, -0.5, 0.1), q(0.48, -0.7, 0.16), q(0.62, -0.92, 0.13), q(0.78, -1.2, 0.108), q(0.93, -1.6, 0.115), q(1, SLIME + 0.02, 0.2)], 14), 0.2)],
    three = skin((x, z) => (y) => 9, rope, [min(T0.x, F.x) - 0.6, SLIME - 0.3, min(T0.z, F.z) - 0.5], [max(T0.x, F.x) + 0.6, -0.3, F.z + 0.5], 0.06);
  const g = mergeGeometries([one, two, three]);
  const m = slime({
    mist, light: 0.26, thin: 0.8, top: 0.0, scale: 1.7, depth: 0.16, veins: 0.7, beads: 0.6, beadScale: 5, bump: 0.02, rough: 0.15, flow: [0.02, -0.12, 0.03],
    uniforms: { rings },
    head: WAVES,
    bend: `{vec4 f1=n3d(vec3(wp.x*2.4,slimeT*.3,wp.z*5.5)),f2=n3d(vec3(wp.x*6.,slimeT*.4,wp.z*13.));g+=(vec3(f1.y*2.4,0.,f1.w*5.5)*.022+vec3(f2.y*6.,0.,f2.w*13.)*.005)*smoothstep(.6,.95,normalize(vM).y);}
      float lying=smoothstep(.6,.95,normalize(vM).y);vec3 rr=ringing(wp.xz)*lying;g+=vec3(rr.y,0.,rr.z)*.6;ROPE`.replace('ROPE', `{float on=smoothstep(.75,.45,length(wp.xz-vec2(${F.x.toFixed(3)},${F.z.toFixed(3)})));vec4 a=n3d(vec3(wp.x*11.,wp.y*2.4+slimeT*.5,wp.z*11.));g+=a.yzw*vec3(1.,.25,1.)*.32*on;}`),
    // Lying flat it is deeper green, with light gathered along the rim. Standing up it glows.
    paint: `light+=mix(-.02,-.18,lying)+.12*smoothstep(.1,.6,wp.y)+max(rr.x,0.)*3.;`,
    key: 'lumps',
  });
  const mesh = new T.Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}

// ---- strings, drips and drops: every one a bent, tapered thread with a round end, all in one draw
function makeThreads(mist, most) {
  const RI = 14,
    SI = 8,
    pos = [],
    index = [];
  for (let i = 0; i <= RI; i++) for (let j = 0; j < SI; j++) pos.push(cos((j / SI) * 2 * PI), i / RI, sin((j / SI) * 2 * PI));
  for (let i = 0; i < RI; i++)
    for (let j = 0; j < SI; j++) {
      const a = i * SI + j,
        b = i * SI + ((j + 1) % SI);
      index.push(a, b, a + SI, b, b + SI, a + SI);
    }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  const A = ['pA', 'pB', 'pC'].map((n) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(T.DynamicDrawUsage);
    g.setAttribute(n, a);
    return a;
  });
  const m = slime({
    mist, light: 0.2, thin: 0.55, top: 0.0, scale: 2.4, stretch: [1, 0.35, 1], depth: 0.08, veins: 0.5, beads: 0, bump: 0.008, rough: 0.08, flow: 0.5,
    vertexHead: `attribute vec4 pA,pB,pC;
      // How thick the thread is, s along a length of L: flared where it is stuck, thin between, round at a free end.
      float fat(float s,float L){float e=L-s,ra=pA.w,rm=pB.w,rc=pC.w,st=rm+max(ra-rm,0.)*exp(-s/max(ra*1.1,.001));
        if(rc<0.)return st+max(-rc-rm,0.)*exp(-e/max(-rc*1.1,.001));
        float ball=sqrt(max(rc*rc-(e-rc)*(e-rc),0.)),neck=st+(rc-rm)*.7*exp(-max(e-rc*1.3,0.)/(rc*.8))*step(rm,rc);
        return e<rc?ball:mix(ball,neck,smoothstep(rc*.9,rc*1.7,e));}`,
    vertex: `{vec3 a=pA.xyz,b=pB.xyz,c=pC.xyz;float L=max(length(b-a)+length(c-b),.001),cap=pC.w>0.?min(pC.w*2./L,.75):.25,y=position.y;
      float t=y<.5?y*2.*(1.-cap):(1.-cap)+cap*sin((y-.5)*3.14159265);if(y<.001)t=0.;
      vec3 at=mix(mix(a,b,t),mix(b,c,t),t),ta=normalize(mix(b-a,c-b,t)+vec3(0.,-1e-5,0.));
      vec3 u=normalize(cross(ta,abs(ta.z)>.9?vec3(1.,0.,0.):vec3(0.,0.,1.))),v=cross(ta,u);
      float s=t*L,h=min(.01,L*.02),r=fat(s,L),dr=(fat(min(s+h,L),L)-fat(max(s-h,0.),L))/(min(s+h,L)-max(s-h,0.));
      if(y<.001&&pA.w<=pB.w)r=0.;
      vec3 dir=u*position.x+v*position.z;transformed=at+dir*r;slimeN=normalize(dir-ta*clamp(dr,-6.,6.));if(y>.999)slimeN=ta;}`,
    key: 'threads',
  });
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  let n = 0;
  return {
    mesh,
    begin: () => (n = 0),
    // ax.. start, ra its flare; bx.. bend, rm thickness; cx.. end, rc size of the drop there, or minus the flare.
    add(ax, ay, az, ra, bx, by, bz, rm, cx, cy, cz, rc) {
      if (n >= most) return;
      A[0].setXYZW(n, ax, ay, az, ra);
      A[1].setXYZW(n, bx, by, bz, rm);
      A[2].setXYZW(n++, cx, cy, cz, rc);
    },
    drop(x, y, z, r, tail = 0) {
      this.add(x, y + r + tail, z, 0, x, y + tail * 0.5, z, r * 0.12, x, y - r, z, r);
    },
    end() {
      g.instanceCount = n;
      for (const a of A) a.needsUpdate = true;
    },
  };
}

export function makeGoo(ctx) {
  const { mist, calm } = ctx,
    root = new T.Group(),
    ringSet = () => ({ value: Array.from({ length: RINGS }, () => new T.Vector4(0, 0, 0, 0)), next: 0 }),
    poolRings = ringSet(),
    floorRings = ringSet(),
    domes = { value: DOMES.map(() => new T.Vector4(0, 0, 0, 0)) };
  const ripple = (set, x, z, power) => set.value[set.next++ % RINGS].set(x, z, 0, power);

  const pool = makePool(mist, poolRings, domes),
    bubbles = makeBubbles(mist, domes),
    fall = makeFall(mist),
    ties = [],
    lumps = makeLumps(mist, floorRings, ties),
    threads = makeThreads(mist, 112);
  pool.receiveShadow = true;
  root.add(pool, fall, lumps, threads.mesh, bubbles.mesh);

  // ---- bubbles swell, wobble, burst, and come back
  const life = DOMES.map(([px, py, r], i) => {
    const p = spot(px, py, SLIME);
    return { x: p.x, z: p.z, hx: p.x, hz: p.z, r, now: r, v: 0, age: 1 + luck(i) * 5, long: 7 + luck(i + 40) * 9 + r * 6, wob: 0, rest: 0, i };
  });
  // Far ones are drawn first.
  life.sort((a, b) => a.z - b.z);
  const seat = spot(468, 676);
  function blow(dt) {
    life.forEach((b, i) => {
      b.age += dt;
      let size = 0,
        burst = 0;
      if (b.rest > 0) {
        b.rest -= dt;
        if (b.rest <= 0) {
          b.age = 0;
          b.x = b.hx + (luck(b.i + slimeClock.value) - 0.5) * 0.5;
          b.z = b.hz + (luck(b.i * 3 + slimeClock.value) - 0.5) * 0.4;
        }
      } else {
        const up = 1 - exp(-b.age * 1.1),
          old = soft(b.long - 1.4, b.long, b.age);
        size = b.r * up * (1 + 0.1 * old) * (1 + 0.012 * sin(slimeClock.value * 1.7 + b.i));
        burst = old;
        b.wob = 0.02 + 0.09 * exp(-b.age * 1.4) + 0.03 * old;
        if (b.age > b.long) {
          b.rest = 0.5 + luck(b.i + b.age) * 1.5;
          b.long = 7 + luck(b.i + slimeClock.value) * 9 + b.r * 6;
          ripple(poolRings, b.x, b.z, 0.5 + b.r);
          for (let k = 0; k < (calm ? 0 : 5 + b.r * 6); k++) {
            const a = luck(k + b.i) * 6.3;
            spit(b.x + cos(a) * b.r * 0.8, SLIME + b.r * 0.5, b.z + sin(a) * b.r * 0.8, cos(a) * 1.1, 1.6 + luck(k * 7) * 1.6, sin(a) * 1.1, 0.02 + luck(k * 3) * 0.035);
          }
          size = 0;
        }
      }
      domes.value[i].set(b.x, b.z, size, 0);
      bubbles.at.setXYZW(i, b.x, SLIME + 0.01, b.z, max(size, 1e-4));
      bubbles.how.setXYZ(i, calm ? 0 : b.wob, b.i, burst);
    });
    const n = life.length;
    bubbles.at.setXYZW(n, seat.x, 0.13, seat.z, 0.25);
    bubbles.how.setXYZ(n, 0.012, 3, 0);
    bubbles.at.needsUpdate = bubbles.how.needsUpdate = true;
  }

  // ---- drops that fly
  const drops = Array.from({ length: 34 }, () => ({ on: false }));
  let nextDrop = 0;
  function spit(x, y, z, vx, vy, vz, r) {
    Object.assign(drops[nextDrop++ % drops.length], { on: true, x, y, z, vx, vy, vz, r });
  }
  function fly(dt) {
    for (const d of drops) {
      if (!d.on) continue;
      d.vy -= 13 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      const over = inside(HOLE, d.x, d.z),
        h = over ? SLIME : 0;
      if (d.y < h) {
        d.on = false;
        if (over) ripple(poolRings, d.x, d.z, d.r * 5);
        else if (wet(d.x, d.z) > 0) ripple(floorRings, d.x, d.z, d.r * 6);
        continue;
      }
      const s = 0.035,
        r = d.r;
      threads.add(d.x - d.vx * s, d.y - d.vy * s, d.z - d.vz * s, 0, d.x - d.vx * s * 0.5, d.y - d.vy * s * 0.5, d.z - d.vz * s * 0.5, r * 0.3, d.x + d.vx * 0.004, d.y + d.vy * 0.004, d.z + d.vz * 0.004 + 1e-3, r);
    }
  }

  // ---- drips along the rim: they stretch, let go, fall, and start again
  const rim = (px, py, out = 0.0) => {
      // The nearest point of the rim to a pixel, then a little out over the pool.
      const p = spot(px, py);
      let best = null,
        far = 1e9;
      HOLE.forEach(([x, z], i) => {
        const [u, w] = HOLE[(i + 1) % HOLE.length],
          dx = u - x,
          dz = w - z,
          l = dx * dx + dz * dz,
          t = clamp(((p.x - x) * dx + (p.z - z) * dz) / l),
          qx = x + dx * t,
          qz = z + dz * t,
          d = hypot(qx - p.x, qz - p.z);
        if (d < far) {
          far = d;
          const k = Math.sqrt(l);
          let nx = -dz / k,
            nz = dx / k;
          if (!inside(HOLE, qx + nx * 0.1, qz + nz * 0.1)) ((nx = -nx), (nz = -nz));
          best = { x: qx + nx * out, z: qz + nz * out };
        }
      });
      return best;
    },
    drips = [[930, 770], [985, 775], [1096, 724], [1122, 716], [1158, 708], [1262, 700], [1330, 710], [1575, 822], [780, 780], [735, 790]].map(([x, y], i) => ({
      ...rim(x, y), top: -0.6 - 0.12 * luck(i + 5), most: 0.45 + luck(i) * 0.75, size: 0.06 + luck(i + 9) * 0.05, pace: 0.16 + 0.14 * luck(i + 20), t: luck(i + 30) * 0.9, y: 0, v: 0, falls: false, back: 0, i,
    })),
    // Thin ones that never let go, down into the pool.
    streams = [[968, 770, 0.026], [1006, 772, 0.018], [1018, 768, 0.03], [1030, 762, 0.018], [1046, 752, 0.022]].map(([x, y, r], i) => ({ ...rim(x, y, 0.06 * luck(i)), r, i }));
  let share = 1;
  function drip(dt, time) {
    drips.forEach((d, i) => {
      if (i / drips.length > share) return;
      d.t += dt * d.pace;
      const t = d.t,
        grow = soft(0, 0.85, t),
        long = 0.08 + d.most * grow * grow,
        ball = d.size * (0.55 + 0.45 * soft(0.2, 0.8, t)),
        sway = calm ? 0 : 0.012 * sin(time * 1.3 + i * 2);
      if (d.back > 0) d.back = max(0, d.back - dt * 2.4);
      if (t > 1 && !d.falls) {
        Object.assign(d, { falls: true, y: d.top - long, v: -0.2, back: 1, t: 0, was: long });
      }
      const stem = d.back > 0 ? 0.08 + d.was * d.back ** 3 * (1 + 0.25 * sin(d.back * 14)) : long,
        neck = d.back > 0 ? 0.018 : mix(0.055, 0.011, soft(0.3, 1, t));
      threads.add(d.x, d.top + 0.12, d.z, 0.06, d.x + sway, d.top - stem * 0.45, d.z, neck, d.x + sway * 1.6, d.top - stem, d.z, d.back > 0 ? 0.03 : ball);
      if (d.falls) {
        d.v -= 11 * dt;
        d.y += d.v * dt;
        if (d.y < SLIME) {
          d.falls = false;
          ripple(poolRings, d.x, d.z, 0.55);
          if (!calm) for (let k = 0; k < 4; k++) spit(d.x, SLIME + 0.05, d.z, cos(k * 1.6 + i) * 0.7, 1.5 + 0.5 * luck(k), sin(k * 1.6 + i) * 0.7, 0.022);
        } else threads.drop(d.x, d.y, d.z, d.size, min(0.35, -d.v * 0.05));
      }
    });
    for (const s of streams) {
      const w = calm ? 0 : 0.014 * sin(time * 1.1 + s.i * 1.9),
        r = s.r * (1 + 0.25 * sin(time * 0.9 + s.i * 2.4));
      threads.add(s.x, -0.5, s.z, 0.05, s.x + w, -1.2, s.z, r, s.x + w * 0.5, SLIME - 0.03, s.z, -0.13);
    }
  }

  // ---- hanging threads and drops that hover at the picture's moment, around Saw and Bomb
  const zs = PUDDLES[0].z,
    hang = [
      [[27, 551], [21, 580], [18, 606], 0.018, 0.05, 0.3],
      [[136, 556], [135, 574], [134, 588], 0.022, 0.05, 0.2],
      [[295, 600], [296, 622], [297, 640], 0.014, 0.035, 0.3],
      [[348, 616], [350, 640], [345, 665], 0.012, 0.03, 0.2],
    ].map(([a, b, c, r, ball, dz], i) => ({ a: wall(...a, zs + dz), b: wall(...b, zs + dz), c: wall(...c, zs + dz), r, ball, i })),
    hover = [
      [14, 610, 0.045, zs], [116, 620, 0.05, zs], [10, 571, 0.035, zs], [300, 508, 0.035, zs],
      [865, 511, 0.05, -14.7], [853, 517, 0.035, -14.7], [862, 541, 0.035, -14.7], [791, 616, 0.05, -14.7], [780, 636, 0.055, -14.7], [871, 592, 0.03, -14.7], [844, 617, 0.03, -14.7], [774, 660, 0.03, -14.7],
    ].map(([x, y, r, z], i) => ({ p: wall(x, y, z), r, i }));
  // In the picture's view they hold on to Saw. Once somebody plays he moves off, and they draw back into the puddle.
  function hangs(time) {
    const { x, y, z } = ctx.camera.position,
      near = x || y || z ? 1 - soft(0.2, 2.5, hypot(x, y - SHOT.eye, z)) : 1;
    for (const { a, b, c, i } of ties) {
      const k = 0.4 + 0.6 * near,
        s = calm ? 0 : 0.025 * sin(time * 1.6 + i * 1.7) * (1.4 - k),
        q = (n) => mix(a[n], c[n], k);
      threads.add(a[0], a[1], a[2], 0.17, mix(a[0], b[0], k) + s, mix(a[1], b[1], k), mix(a[2], b[2], k), 0.028, q(0) + s * 2 * (1 - near), q(1), q(2), near > 0.9 ? -0.06 : 0.045);
    }
    if (near > 0.5) for (const h of hang) {
      const s = calm ? 0 : sin(time * 1.7 + h.i * 2) * 0.03,
        l = calm ? 0 : 0.08 * sin(time * 0.8 + h.i);
      threads.add(h.a.x, h.a.y, h.a.z, 0.045, h.b.x + s, h.b.y, h.b.z, h.r, h.c.x + s * 1.5, h.c.y + l, h.c.z, h.ball);
    }
    // They bob up as if just thrown: a slow hop out of the puddle, over and over, highest at the start.
    for (const h of hover) {
      const long = 1.1 + 0.5 * luck(h.i),
        t = calm ? 0 : (time / long + 0.5) % (1.6 + luck(h.i + 3)),
        k = t < 1 ? 4 * t * (1 - t) : 0;
      if (calm) threads.drop(h.p.x, h.p.y, h.p.z, h.r);
      else if (k > 0.03) threads.drop(h.p.x + (t - 0.5) * 0.25 * (h.i % 2 ? 1 : -1), h.p.y * k, h.p.z, h.r * (0.6 + 0.4 * k), 0.05 * abs(1 - 2 * t));
    }
  }

  // ---- the hero: splashes, and strings that hold on to his boots
  const crown = { on: false, t: 0, x: 0, y: 0, z: 0, k: 1 },
    hold = Array.from({ length: 6 }, () => ({ on: false, x: 0, z: 0, back: 0, tx: 0, ty: 0, tz: 0, foot: 1 }));
  let was = { air: true, y: 9 },
    walked = 0,
    nextHold = 0;
  function splash(x, y, z, k) {
    ripple(y < -1 ? poolRings : floorRings, x, z, 0.6 + k);
    ripple(y < -1 ? poolRings : floorRings, x + 0.05, z, 0.4 + 0.5 * k);
    if (calm) return;
    Object.assign(crown, { on: true, t: 0, x, y, z, k });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.3 + luck(i + slimeClock.value);
      spit(x + cos(a) * 0.5, y + 0.1, z + sin(a) * 0.5, cos(a) * (1.2 + luck(i) * 1.6), (2.4 + luck(i + 7) * 2.6) * k, sin(a) * (1.2 + luck(i + 3) * 1.6), 0.03 + 0.05 * luck(i + 5));
    }
  }
  function react(dt, me) {
    if (!me) return;
    const sole = me.y,
      w = sole < 0.6 && sole > -0.4 ? wet(me.x, me.z) : -1,
      over = inside(HOLE, me.x, me.z);
    if (over && was.y > SLIME && sole <= SLIME && dt > 0) splash(me.x, SLIME, me.z, 1.3);
    if (was.air && !me.air && w > 0) splash(me.x, 0.05, me.z, 0.9);
    was.air = me.air;
    was.y = sole;
    const speed = hypot(me.vx, me.vz);
    if (!me.air && w > 0.05) {
      walked += speed * dt;
      if (walked > 0.55) {
        walked = 0;
        ripple(floorRings, me.x, me.z, 0.45);
        const f = nextHold % 2 ? 1 : -1,
          h = hold[nextHold++ % hold.length],
          c = cos(me.turn) * 0.33 * f,
          s = -sin(me.turn) * 0.33 * f;
        Object.assign(h, { on: true, x: me.x + c, z: me.z + s, foot: f, back: 0 });
        if (!calm) for (let i = 0; i < 3; i++) spit(me.x + c, 0.1, me.z + s, -me.vx * 0.15 + (luck(i + slimeClock.value) - 0.5) * 2, 1.4 + luck(i) * 1.6, -me.vz * 0.15 + (luck(i * 5 + slimeClock.value) - 0.5) * 2, 0.025 + 0.03 * luck(i * 9));
      }
    }
    for (const h of hold) {
      if (!h.on) continue;
      if (h.back === 0) {
        h.tx = me.x + cos(me.turn) * 0.33 * h.foot;
        h.tz = me.z - sin(me.turn) * 0.33 * h.foot;
        h.ty = sole + 0.16;
      }
      const l = hypot(h.tx - h.x, h.ty, h.tz - h.z);
      if (h.back === 0 && l > 1.25) h.back = 0.001;
      if (h.back > 0) {
        h.back += dt * 3.5;
        if (h.back >= 1) {
          h.on = false;
          continue;
        }
        const e = (1 - h.back) ** 2 * 0.55;
        threads.add(h.x, 0.03, h.z, 0.1, mix(h.x, h.tx, e * 0.5), 0.06 + h.ty * e * 0.4, mix(h.z, h.tz, e * 0.5), 0.02, mix(h.x, h.tx, e), 0.09 + h.ty * e, mix(h.z, h.tz, e), 0.045);
      } else if (l > 0.12) {
        const r = clamp(0.055 - l * 0.034, 0.011, 0.05);
        threads.add(h.x, 0.02, h.z, 0.13, mix(h.x, h.tx, 0.5), h.ty * 0.35, mix(h.z, h.tz, 0.5), r, h.tx, h.ty, h.tz, -0.07);
      }
    }
    if (crown.on) {
      crown.t += dt / 0.62;
      if (crown.t >= 1) crown.on = false;
      else {
        const h = 4 * crown.t * (1 - crown.t) * 0.95 * crown.k,
          r = 0.45 + crown.t * 0.55;
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * 2 * PI + luck(i) * 0.4,
            k = h * (0.55 + 0.6 * luck(i + 2)),
            o = r + k * 0.35,
            c = cos(a),
            s = sin(a);
          if (crown.y > -1 && wet(crown.x + c * r, crown.z + s * r) < 0) continue;
          threads.add(crown.x + c * r, crown.y - 0.04, crown.z + s * r, 0.14, crown.x + c * r * 1.04, crown.y + k * 0.55, crown.z + s * r * 1.04, 0.035, crown.x + c * o, crown.y + k, crown.z + s * o, 0.045 + 0.035 * luck(i + 4));
        }
      }
    }
  }

  const age = (set, dt) => {
    for (const r of set.value)
      if (r.w > 0) {
        r.z += dt;
        if (r.z > 3.2) r.w = 0;
      }
  };
  return {
    root,
    update(dt, time, quiet, me) {
      slimeClock.value = quiet ? time * 0.35 : time;
      age(poolRings, dt);
      age(floorRings, dt);
      threads.begin();
      blow(dt);
      drip(dt, time);
      hangs(time);
      react(dt, me);
      fly(dt);
      threads.end();
    },
    quality(level) {
      lumps.castShadow = level === 'high';
      share = level === 'light' ? 0.5 : 1;
    },
  };
}
