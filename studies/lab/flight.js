// Horn, spring, hips and boots of the hero as he flies at us in the picture. Like the fists (fists.js) they are
// made for this one moment, in pixels of the picture; while somebody plays, his ordinary parts take over.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE } from '../common/pbr.js';
import { ball, melt, mesh, rod } from '../hero/solid.js';
import { LIGHT, chrome, lampLit } from './light.js';
import { mist } from './mist.js';
import { makeFace } from './face.js';
import { SHOT, ray } from './place.js';

const { sin, cos, max, min, PI, hypot } = Math;
const AT = [625, 400, 10]; // the middle of the frame: a pixel, and how far away it hangs
const FAR = SHOT.f / 100;
// Pixel and height above the frame (1 is 100 pixels) to a point. The frame is parallel to the picture;
// what comes closer moves toward the middle of the view, so that it stays on its pixel.
const MID = [(AT[0] - SHOT.w / 2) / 100, (SHOT.h / 2 - AT[1]) / 100],
  EYE = [-MID[0], -MID[1], FAR];
const P = (x, y, z = 0) => new T.Vector3(((x - SHOT.w / 2) / 100) * (1 - z / FAR) - MID[0], ((SHOT.h / 2 - y) / 100) * (1 - z / FAR) - MID[1], z);
const p3 = (...a) => P(...a).toArray();
const V = (x, y, z) => new T.Vector3(x, y, z);
const along = (list, n, closed = false) => {
  const c = new T.CatmullRomCurve3(list.map((q) => (q.isVector3 ? q : V(q[0], q[1], q[2] ?? 0))), closed);
  return Array.from({ length: n }, (_, i) => c.getPoint(i / (closed ? n : n - 1)));
};
// Rings of points sewn together.
function loft(rings, closed = true) {
  const n = rings[0].length, m = closed ? n + 1 : n, pos = [], uv = [], index = [];
  rings.forEach((r, j) => {
    for (let i = 0; i < m; i++) (pos.push(...r[i % n].toArray()), uv.push(i / (m - 1), j / (rings.length - 1)));
    if (j) for (let i = 0; i < m - 1; i++) { const a = (j - 1) * m + i, b = j * m + i; index.push(a, b, a + 1, a + 1, b, b + 1); }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  if (closed) {
    const N = g.attributes.normal;
    for (let j = 0; j < rings.length; j++) {
      const a = j * m, b = a + m - 1, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
      (N.setXYZ(a, v.x, v.y, v.z), N.setXYZ(b, v.x, v.y, v.z));
    }
  }
  return g;
}
const tube = (pts, r, n = 60, k = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, r, k, false);
const plain = (g) => (g = g.index ? g.toNonIndexed() : g, g.deleteAttribute('uv'), g);

// ---- materials
const HOT = P(590, 192, 0.2); // where the lamp shines through the horn
const vinyl = (o, key, last = lampLit) => {
  const m = new T.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.07, ...o });
  m.onBeforeCompile = (s) => (mist(s), last(s));
  m.customProgramCacheKey = () => 'flight' + key;
  return m;
};
// Clear resin with light inside. The horn makes its own light, so its colors are painted straight on.
const resin = () =>
  new T.ShaderMaterial({
    side: T.FrontSide,
    vertexShader: 'varying vec2 vU;varying vec3 vN,vV,vO;void main(){vU=uv;vO=position;vec4 q=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: `varying vec2 vU;varying vec3 vN,vV,vO;${NOISE}
    const vec2 vHot=vec2(${HOT.x.toFixed(3)},${HOT.y.toFixed(3)});
    float line(float x,float at,float w){float d=(x-at)/w;return exp(-d*d);}
    void main(){vec3 n=normalize(vN),v=normalize(vV);float f=clamp(dot(n,v),0.,1.);
      // s: 0 at the tip, 1 at the root. a: -1 at the left edge, 1 at the right one.
      float s=vU.y,a=-cos(vU.x*6.28318);
      float cloud=fbm(vec3(vO.xy*3.2,s*2.)),fine=fbm(vec3(vO.xy*9.,2.));
      // Deep in the middle, light toward the root and the skin.
      vec3 deep=vec3(.80,.05,.47),pink=vec3(1.,.09,.58),hot=vec3(1.,.13,.52);
      vec3 c=mix(pink,deep,smoothstep(.10,.32,s)*(1.-smoothstep(.45,.72,s))*smoothstep(-.55,-.2,a)*(1.-smoothstep(.45,.8,a)));
      c=mix(c,hot,smoothstep(.62,.95,s)*.8);c*=.90+.22*cloud;
      c=mix(c,vec3(.98,.03,.46),smoothstep(.2,.55,a)*(1.-smoothstep(.55,.85,a))*(1.-smoothstep(.25,.5,s))*.8);
      c=mix(c,vec3(1.,.30,.86),smoothstep(.15,.75,a)*smoothstep(.30,.62,s)*(1.-smoothstep(.92,1.,s))*.8);c=mix(c,vec3(1.,.16,.70),smoothstep(-.6,-.95,a)*.5);
      // Bright skin: light runs round the edges.
      float edge=1.-f;
      c=mix(c,vec3(1.,.36,.86),smoothstep(.62,.86,edge)*.85);c=mix(c,vec3(.98,.10,.62),smoothstep(.90,.97,edge)*.6);
      c=mix(c,vec3(1.,.80,.97),line(edge,.80,.035)*.85*smoothstep(.02,.1,s));
      // A long reflection, and the lamp behind that shines through at the root.
      float run=mix(-.42,-.30,smoothstep(.1,.45,s))+.62*smoothstep(.42,.88,s);
      float slim=mix(.045,.075,smoothstep(.2,.5,s))+.09*smoothstep(.55,.86,s);
      float ray=line(a,run,slim)*smoothstep(.02,.12,s)*(1.-smoothstep(.80,.99,s));
      c=mix(c,vec3(1.,.40,.93),line(a,run-.03,slim*2.6)*smoothstep(.1,.3,s)*(1.-smoothstep(.86,1.,s))*.62);
      c=mix(c,vec3(1.,.93,1.),clamp(ray*(.80+.35*fine),0.,1.)*mix(.55,.75,smoothstep(.5,.8,s))*(1.-.45*smoothstep(.40,.52,s)*(1.-smoothstep(.52,.70,s))));
      float r2=line(a,.70,.06)*smoothstep(.34,.6,s)*(1.-smoothstep(.93,1.,s));c=mix(c,vec3(1.,.90,1.),r2*.9);
      c=mix(c,vec3(1.,.62,.88),line(a,.18,.03)*(1.-smoothstep(.16,.26,s))*smoothstep(.02,.08,s)*.7);
      // The lamp caught inside, near the root, with arms along the grain.
      {vec2 h_=vO.xy-vHot;vec2 g_=vec2(dot(h_,vec2(.50,-.866)),dot(h_,vec2(.866,.50)));float star=exp(-dot(g_/vec2(.20,.085),g_/vec2(.20,.085)))+.55*exp(-dot(g_/vec2(.42,.05),g_/vec2(.42,.05)))+.45*exp(-dot(h_,h_)/.05);
      star*=.75+.5*fbm(vec3(g_.x*4.,g_.y*30.,1.));c=mix(c,vec3(1.,.55,.92),min(1.,star*.8));c=mix(c,vec3(1.,.97,1.),clamp(star*1.25-.25,0.,1.));}
      // A few scratches and dust.
      float sc=smoothstep(.985,1.,sin(vO.x*21.+vO.y*13.+fine*9.))*smoothstep(.6,.72,cloud);c+=sc*.16;
      
      gl_FragColor=vec4(min(c,1.),1.);}`,
  });

// ---- horn
const horn = () => {
  const L = along([[605, 29], [596, 33], [577, 52], [556, 87], [543, 122], [536.5, 160], [539, 195], [551, 233], [578, 270], [600, 300]], 46),
    R = along([[610, 33], [608, 42], [602, 62], [600, 85], [605, 114], [617, 138], [636, 158], [672, 177], [700, 196], [716, 214]], 46);
  const rings = L.map((l, j) => {
    const r = R[j], h = hypot(r.x - l.x, r.y - l.y) / 200, z = -0.1 - 0.12 * (j / 45), out = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 2 * PI, k = (1 - cos(a)) / 2;
      out.push(P(l.x + (r.x - l.x) * k, l.y + (r.y - l.y) * k, z + sin(a) * h * 0.92 * (j ? 1 : 0)));
    }
    return out;
  });
  rings.unshift(rings[0].map(() => P(608.5, 28.5, -0.1)));
  return loft(rings);
};
// ---- hips: a black lid, a white band, a pink bowl
const turned = (pts, n = 56) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(max(x, 1e-4), y)), n);
const stand = (at, up, s = 1) => new T.Matrix4().compose(at, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...up).normalize()), V(s, s, s));

// A cross-head screw of steel: r wide, looking along `up`.
const cross = (r) => [turned([[r, -r * 0.3], [r, r * 0.1], [r * 0.86, r * 0.3], [r * 0.5, r * 0.42], [0, r * 0.46]].reverse(), 24), ...[0.5, 0.5 + PI / 2].map((a) => new T.BoxGeometry(r * 1.15, r * 0.1, r * 0.3).rotateY(a).translate(0, r * 0.44, 0))];

export function makeFlight() {
  const root = new T.Group(),
    black = vinyl({ color: '#0c0a10', envMapIntensity: 1.0 }, 'black', (s) => lampLit(s, { lime: 0.45, rim: 1.1, thin: 3.2 })),
    pink = vinyl({ color: '#cf0068', roughness: 0.3 }, 'pink', (s) => lampLit(s, { lime: 0.12, rim: 0.5 })),
    white = vinyl({ color: '#b5a0a6', roughness: 0.45, clearcoat: 0.5 }, 'white'),
    lime = vinyl({ color: '#7f8a30', roughness: 0.55, clearcoat: 0.15 }, 'lime'),
    steel = vinyl({ color: '#cbbdb4', metalness: 1, roughness: 0.2, clearcoat: 0 }, 'steel', (s) => chrome(s, 'vec3(1.25,1.18,1.14)')),
    brass = vinyl({ color: '#d2ac86', metalness: 1, roughness: 0.2, clearcoat: 0, envMapIntensity: 2.2 }, 'spring', (s) => chrome(s, 'vec3(1.05,.95,.92)', 0, `c*=mix(.62,1.,smoothstep(-.1,.5,nw_.y));c+=vec3(.75,.66,.72)*exp(-pow((nw_.y-.66)/.13,2.))*.8+vec3(.80,.62,.02)*smoothstep(-.15,-.65,nw_.y)*smoothstep(-.2,.6,nw_.x)*.55+vec3(.55,.36,.30)*smoothstep(-.35,-.85,nw_.y)*.35;`)),
    rib = vinyl({ color: '#5f6b1c', roughness: 0.6, clearcoat: 0 }, 'lime'),
    ink = vinyl({ color: '#050407', roughness: 0.6, clearcoat: 0 }, 'ink');
  const add = (g, m) => {
    const o = new T.Mesh(g, m);
    o.receiveShadow = false;
    root.add(o);
    return o;
  };
  const ribs = [], inks = [], steels = [], blacks = [], whites = [], pinks = [];
  add(horn(), resin()).name = 'horn';
  // The collar the horn sits in.
  const glow = resin();
  glow.fragmentShader = 'varying vec3 vN,vV;void main(){float f=clamp(dot(normalize(vN),normalize(vV)),0.,1.);gl_FragColor=vec4(mix(vec3(1.,.38,.78),vec3(.95,.02,.42),smoothstep(.1,.6,f)),1.);}';
  add(tube([[577, 268], [580, 247], [592, 222], [610, 201], [634, 186], [654, 178], [671, 175.5]].map(([x, y]) => P(x, y, 0.02)), 0.032, 40), glow);

  {
    const f = makeFace({ P, V, MID, FAR, add, turned, stand, cross });
    blacks.push(...f.black);
    steels.push(...f.steels);
    inks.push(...f.inks);
  }
  // ---- spring
  {
    const pts = [], TURNS = 4.2, N = 190;
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = PI + 4.49 - t * TURNS * 2 * PI, h = t, r = 0.452 - 0.015 * h;
      const x = 691 - 60 * h, y = 358 + 118 * h, c = cos(a), z = sin(a);
      pts.push(P(x + c * r * 100, y + c * 6 - z * 14, z * r));
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 260, 0.07, 10, false), brass);
  }
  // ---- hips
  {
    const at = stand(P(630, 474, 0.05), [0.33, 0.94, -0.06]), bowl = [];
    blacks.push(turned([[0.0, -0.01], [0.56, -0.01], [0.6, 0.02], [0.68, 0.015], [0.712, -0.02], [0.72, -0.07], [0.72, -0.115]].reverse()).applyMatrix4(at));
    whites.push(turned([[0.718, -0.112], [0.732, -0.13], [0.735, -0.25]].reverse()).applyMatrix4(at));
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * (PI / 2); bowl.push([0.735 * cos(a) ** 0.92, -0.25 - 0.56 * sin(a)]); }
    pinks.push(turned(bowl.reverse()).applyMatrix4(at));
    const seam = [[594, 474, 0.72], [588, 488, 0.75], [582, 507, 0.74], [579.5, 525, 0.68], [581, 535, 0.6]].map((q) => P(...q));
    inks.push(tube(seam, 0.008, 30, 5));
    const b = stand(P(583, 507, 0.72), [-0.55, -0.1, 0.83]);
    inks.push(turned([[0.088, -0.05], [0.088, 0.028], [0.07, 0.03]].reverse(), 24).applyMatrix4(b));
    pinks.push(turned([[0.076, -0.05], [0.076, 0.035], [0.06, 0.05], [0, 0.052]].reverse(), 24).applyMatrix4(b));
    inks.push(new T.CylinderGeometry(0.026, 0.026, 0.02, 3).translate(0, 0.055, 0).applyMatrix4(b));
  }
  // ---- the boot behind: a disc, and a bell of rings
  {
    const at = stand(P(511.5, 461, -0.45), [0.6, -0.3, 0.72], 1.0);
    whites.push(turned([[0, -0.02], [0.52, -0.02], [0.575, 0.01], [0.59, 0.05], [0.585, 0.1], [0.55, 0.125]].reverse()).applyMatrix4(at));
    blacks.push(turned([[0.545, 0.1], [0.54, 0.14], [0.52, 0.19], [0.475, 0.25], [0.425, 0.3], [0.39, 0.345], [0.375, 0.37], [0.39, 0.4], [0.385, 0.45], [0.345, 0.5], [0.29, 0.53], [0.275, 0.55], [0.3, 0.58], [0.3, 0.65], [0.265, 0.71], [0.2, 0.74], [0, 0.75]].reverse()).applyMatrix4(at));
    inks.push(new T.CylinderGeometry(0.13, 0.13, 0.3, 16).rotateZ(PI / 2).applyMatrix4(new T.Matrix4().setPosition(P(556, 480, 0))));
  }
  // ---- the boot in front: we look at its sole
  {
    const k = 3.437, n = V(0.4, -0.44, 0.8).normalize(), z0 = 0.62, mid = [722, 591],
      zoom = (l) => l.map(([x, y]) => [453 + x / k, 353.5 + y / k]),
      // Height of the plane of the sole over a pixel.
      on = ([x, y], up = 0) => {
        const o = P(...mid, z0), eye = V(...EYE), d = P(x, y, 0).sub(eye);
        return d.multiplyScalar(V().subVectors(o, eye).dot(n) / d.dot(n)).add(eye).addScaledVector(n, up);
      },
      line = along(zoom([[665, 985], [682, 940], [750, 878], [830, 802], [905, 733], [990, 675], [1080, 645], [1150, 645], [1188, 672], [1183, 725], [1140, 795], [1070, 862], [975, 927], [880, 980], [790, 1012], [705, 1022]]), 96, true),
      c = line.reduce((q, p) => q.add(p), V()).divideScalar(96),
      ring = (grow, up) => line.map((p) => { const d = V().subVectors(p, c), l = d.length(); return on([c.x + (d.x * (l + grow)) / l, c.y + (d.y * (l + grow)) / l], up); });
    const inner = ring(-1, 0.0), flat = loft([ring(-3, -0.012), inner]);
    const cap = new T.BufferGeometry();
    {
      const r = ring(-2.4, -0.012), pos = [on([c.x, c.y], -0.012), ...r].flatMap((p) => p.toArray()), index = [];
      for (let i = 0; i < 96; i++) index.push(0, 1 + i, 1 + ((i + 1) % 96));
      cap.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      cap.setIndex(index);
      cap.computeVertexNormals();
      const N = cap.attributes.normal;
      if (N.getX(0) * n.x + N.getY(0) * n.y + N.getZ(0) * n.z < 0) { for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; cap.setIndex(index); cap.computeVertexNormals(); }
    }
    const wall = loft([ring(-3.4, -0.02), ring(-0.5, 0.0), ring(2.5, 0.012), ring(1.6, -0.01), ring(3.0, -0.03), ring(3.8, -0.08), ring(3.8, -0.2), ring(3.2, -0.26), ring(0, -0.29), ring(-10, -0.29)]);
    // Which way round the outline runs decides the outside.
    const test = wall.attributes.normal, i0 = 7 * 97, out = V(test.getX(i0), test.getY(i0), test.getZ(i0)), away = V().subVectors(ring(5, -0.2)[0], on([c.x, c.y], -0.2));
    if (out.dot(away) < 0) { const x = wall.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; wall.computeVertexNormals(); }
    whites.push(wall);
    flat;
    add(cap, lime);
    for (const [r, w] of [[along(zoom([[700, 985], [712, 940], [790, 868], [900, 770], [1000, 700], [1090, 668], [1150, 672], [1160, 715], [1110, 790], [1030, 850], [940, 905], [860, 950], [780, 985], [720, 1000], [700, 985]]), 50), 0.004], [zoom([[828, 822], [950, 835], [1075, 850]]), 0.007], [zoom([[745, 912], [850, 922], [962, 935]]), 0.007], [zoom([[692, 985], [780, 989], [850, 990]]), 0.005], [zoom([[935, 730], [1060, 746], [1163, 770]]), 0.005]]) ribs.push(tube(r.map((p) => on(p.isVector3 ? [p.x, p.y] : p, -0.012)), w * 1.3, 40, 4));
    // The shoe above it.
    const smax = (a, b, k) => { const h = max(k - Math.abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };
    const back = (p) => (p[0] - q0.x) * n.x + (p[1] - q0.y) * n.y + (p[2] - q0.z) * n.z, q0 = on([c.x, c.y], -0.12);
    const shoe = melt(0.05, melt(0.1, ball(...p3(733, 543, 0.10), 0.63, 0.59, 0.52), ball(...p3(684, 590, 0.2), 0.5, 0.5, 0.42)), ball(...p3(656, 583, 0.22), 0.36, 0.46, 0.4), rod(p3(652, 540, 0.0), p3(662, 560, 0.1), 0.24, 0.27));
    blacks.push(mesh((p) => smax(shoe(p) + 0.012, back(p), 0.22), [-0.2, -2.6, -0.7], [1.75, -0.7, 1.1], 0.05));
    const b = stand(P(653, 565, 0.56), [-0.5, 0.12, 0.85]);
    blacks.push(turned([[0.15, -0.12], [0.145, 0.0], [0.125, 0.025], [0.105, 0.02], [0.1, 0.0], [0, 0.0]].reverse(), 32).scale(0.85, 1, 1.1).applyMatrix4(b));
    const [head, ...slots] = cross(0.088);
    steels.push(head.applyMatrix4(b));
    for (const s of slots) inks.push(s.applyMatrix4(b));
  }
  for (const [l, m] of [[blacks, black], [whites, white], [pinks, pink], [steels, steel], [inks, ink], [ribs, rib]]) add(mergeGeometries(l.map(plain)), m);
  for (const o of root.children) if (o.material.side === T.FrontSide) o.material.side = T.DoubleSide;
  const eye = V(0, SHOT.eye, 0), c = cos(SHOT.pitch), s = sin(SHOT.pitch);
  return {
    root,
    place(on, time, calm) {
      root.visible = on;
      if (!on) return;
      const p = ray(...AT);
      root.position.copy(p);
      root.rotation.set(-SHOT.pitch, 0, 0);
      root.scale.setScalar((((eye.y - p.y) * s - p.z * c) * 100) / SHOT.f);
      root.position.y += calm ? 0 : 0.07 * min(1, time) * sin(time * 1.5);
    },
  };
}
