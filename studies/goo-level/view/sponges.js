// Sponges: a real sponge with big and small holes that drinks, swells, drips, is dented by his boots and wrung out by his fist.
// Every k.sponge gets its picture here by itself (unseen: true: none). For a sponge of your own (a thrown block, a pad, a bale on a crane):
//   import { spongeKit } from './sponges.js';   const kit = spongeKit(ctx);
//   const b = kit.make({ size: [1.7, 1.7] or [r], dry: 1.3 height, tint: 'foam', seed: 3 });   b.mesh is a Mesh with its foot at y 0; hang it where you like
//   b.set({ h: height now, press: 0..1, wet: 0..1, lean: [x, z] metres at the top, shake: 0..1, top: true if it is wetted from above, foot: [x, z, depth, radius] in its own space })
//   kit.parts({ size, dry }) -> plain parts of kind 'foam' for ctx.still, `kit.mats.<tint>` materials for own geometry with the same holes (y 0..1.2)
// Tints: foam (the usual one) cream pink blue lemon old (dirty, long forgotten) dark. A secret one is another color. Never green.
import * as T from 'three';
import { materials } from '../../materials/index.js';
import { dress } from './slime.js';
const { sin, cos, PI, min, max, hypot, abs, sqrt, floor, exp } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), hash = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
// deep, light, holes, thin edges
export const TINTS = { foam: ['#c24c08', '#f98420', '#7e2a04', '#ffa050'], cream: ['#c9a878', '#f6e3bd', '#8a6a42', '#fff2d8'], pink: ['#cf3f78', '#ff8fb8', '#86214c', '#ffc0d8'], blue: ['#2a6fb8', '#6fbcf2', '#1b4276', '#b0dcff'], lemon: ['#d09a06', '#ffd842', '#8c5e04', '#ffec94'], old: ['#6e4a2a', '#a87a48', '#3c2716', '#c29a68'], dark: ['#5a2408', '#93430f', '#301004', '#b8652a'] };
const FORM = `uniform vec4 uShape,uFoot,uLean;uniform float uDry,uTime;varying float vTall;
// uShape: height now, press, wet, shake. uFoot: x, z, how deep, how wide. uLean: x, z at the top
vec3 bend(vec3 p){
  float v=clamp(p.y/uDry,0.,1.12),press=uShape.y,wet=uShape.z,squeeze=max(press,0.),belly=sin(clamp(v,0.,1.)*2.9+.12);
  // Pressed it goes out at the sides, stretched it gets slim, full it is fat and heavy below.
  float fat=1.+wet*(.07+.09*(1.-v)*belly+.05*belly)+squeeze*(.07+.38*belly)+min(press,0.)*.42*belly;vec3 o=vec3(p.x*fat,p.y*uShape.x/uDry,p.z*fat);
  vec2 a=p.xz-uFoot.xy;float q=dot(a,a)/(uFoot.w*uFoot.w),dent=exp(-q),roll=q*exp(1.-q)*.35;o.y+=smoothstep(.45,1.,v)*uFoot.z*(1.-dent+roll);
  o.xz+=uLean.xy*v*v+uShape.w*.045*v*vec2(sin(uTime*47.),cos(uTime*39.));return o;}
void form(inout vec3 P,inout vec3 N,inout vec3 Q){vTall=P.y/uDry;Q=P;vec3 t=normalize(cross(N,abs(N.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),s=cross(N,t),a=bend(P);N=normalize(cross(bend(P+t*.03)-a,bend(P+s*.03)-a));P=a;}`;
const SKIN = `varying float vTall;uniform vec4 uShape;uniform vec3 uGoo;uniform float uTop,uSwell;
vec3 dice(vec3 i){return fract(sin(vec3(dot(i,vec3(127.1,311.7,74.7)),dot(i,vec3(269.5,183.3,246.1)),dot(i,vec3(113.5,271.9,124.6))))*43758.5453);}
// Holes are round rooms in the sponge that its surface happens to cut. w: how deep one looks into it, xyz the slope towards its middle
vec4 holes(vec3 q,float size,float few,float seed){vec3 g=q/size+seed,i=floor(g),r=dice(i);if(r.y>few)return vec4(0.);float R=.20+.28*r.x;vec3 v=g-i-.5-(r.zxy-.5)*(1.-2.*R);float d=length(v)/R,in_=1.-smoothstep(1.-min(.5,px/size/R*1.5)-.10,1.,d);
  float f=1.-smoothstep(.10,.30,px/size/R);return vec4((v-n*dot(v,n))/R,1.)*in_*f*vec4(vec3(.55+1.1*d*d),1.-.35*d);}
void body(){
  under_();vec3 q=p+(lumps_(vec2(.8),vec2(0.)).bab-.5)*.09;
  vec4 a=holes(q,.46,.72,0.),b=holes(q.zxy,.235,.62,5.),c=holes(q.yzx,.12,.66,9.);float pit=max(a.w,max(b.w*.95,c.w*.8));vec3 way=a.xyz+b.zxy*.85*(1.-a.w)+c.yzx*.6;
  col=mix(col,uPit*.62,pit*.88);glow*=1.-pit*.8;bump+=way*.95;skin+=way*.8;open*=1.-pit*.68;coat*=1.-pit*.7;col*=mix(.80,1.04,smoothstep(-.02,.30,vTall));
  // Wet: it creeps in from where it drinks. Darker, shiny, and the green stands in the holes and runs out of them.
  vec4 k=lumps_(vec2(.55,.9),vec2(0.));float w=uShape.z,far=uTop>.5?1.-vTall:vTall,m=smoothstep(0.,.22,w*1.42-far-.10+(k.b-.5)*.55),run=smoothstep(.63,.72,lumps_(vec2(.24,.95),vec2(uTime*.05+k.a*.5,0.)).a+.09*w-.10*(k.b-.5))*(1.-smoothstep(.6,.95,n.y))*m*smoothstep(.40,.56,lumps_(vec2(.6,.5),vec2(.37,.11)).b),ooze=m*max(pit*(.62+.38*uShape.y),run*.85);
  float squash=max(uShape.y,0.);ooze=sat(ooze+m*squash*.35*smoothstep(.45,.6,k.a));col=mix(col,col*vec3(.60,.44,.26),m*.85);col=mix(col,uGoo*.6,ooze*.85);glow=glow*(1.-m*.7)+uGoo*ooze*.42;
  rough=mix(rough,.16,m);coat=mix(coat,1.,m);coatRough=mix(coatRough,.05+.05*k.a,m);bump*=1.-ooze*.6;skin=mix(skin,skin*.45,m);open=mix(open,1.,ooze);
}`;
export function spongeKit(ctx) {
  if (ctx.spongeKit_) return ctx.spongeKit_; const K = ctx.shape, now = { value: 0 }, goo = { value: new T.Color('#a5e000') }, shapes = {}, low = ctx.quality?.fine === 0;
  // The body: a rounded block or drum, none of it quite straight, with bites and big holes in its skin and a crumbly edge.
  function shape(size, dry) {
    const key = size.join() + '|' + dry; if (shapes[key]) return shapes[key]; const [w, d] = size, box = d !== undefined, seed = w * 3.7 + dry * 1.3 + (d ?? 0) * 2.1, edge = min(0.3, dry * 0.3, w * 0.3), area = box ? 2 * w * d + 2 * (w + d) * dry : TAU * w * w + TAU * w * dry, cell = sqrt((2.75 * area) / (low ? 2600 : 5200)), hx = box ? w / 2 : w, hz = box ? d / 2 : w, bites = [];
    for (let i = 0; i < 9 + area * 0.9; i++) { const h = (n) => hash(seed + i * 5.3 + n), r = 0.06 + 0.13 * h(1) ** 1.6, up = h(2) < 0.34; if (up) { const a = h(3) * TAU, q = sqrt(h(4)); bites.push([box ? (h(3) - 0.5) * w * 0.86 : cos(a) * q * w * 0.86, dry + r * 0.28, box ? (h(4) - 0.5) * d * 0.86 : sin(a) * q * w * 0.86, r]); } else { const y = dry * (0.12 + 0.72 * h(5)), o = r * 0.25; if (box) { const s = floor(h(3) * 4), u = (h(4) - 0.5) * 0.82; bites.push(s < 2 ? [(s ? 1 : -1) * (hx + o), y, u * d, r] : [u * w, y, (s === 3 ? 1 : -1) * (hz + o), r]); } else { const a = h(3) * TAU; bites.push([cos(a) * (w + o), y, sin(a) * (w + o), r]); } } }
    const f = (x, y, z) => {
      const soft = 0.075 * (K.noise(x * 1.1 + seed, y * 1.3, z * 1.1) - 0.5), a = box ? 0 : Math.atan2(z, x), R = box ? 0 : w - 0.045 + 0.035 * sin(a * 3 + seed) + 0.022 * sin(a * 5 - seed * 2), ya = abs(y - dry / 2) - dry / 2 + edge; let v;
      if (box) v = K.brick(x, y, z, 0, dry / 2, 0, w - 0.05, dry, d - 0.05, edge); else { const s = hypot(x, z) - R + edge; v = hypot(max(s, 0), max(ya, 0)) + min(max(s, ya), 0) - edge; }
      const side = box ? max(abs(x) - hx, abs(z) - hz) : hypot(x, z) - R, corner = exp(-((side + edge * 0.35) ** 2 + (max(0, dry - y) - edge * 0.35) ** 2) * 26); v += soft * (y > dry - edge * 0.7 ? 0.4 : 1) + corner * 0.075 * (K.noise(x * 7 + seed, y * 7, z * 7) - 0.35);
      for (const b of bites) { if (abs(x - b[0]) > 0.4 || abs(y - b[1]) > 0.4 || abs(z - b[2]) > 0.4) continue; const q = b[3] - hypot(x - b[0], y - b[1], z - b[2]), h = max(0.05 - abs(v - q), 0) / 0.05; v = max(v, q) + h * h * 0.0125; } return v;
    };
    const p = K.soft('foam', 'sponge', f, [[-hx - 0.12, -0.04, -hz - 0.12], [hx + 0.12, dry + 0.1, hz + 0.12]], cell); p.geometry.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(p.geometry.attributes.position.count), 1)); return (shapes[key] = p.geometry);
  }
  function material(tint = 'foam', own = {}) {
    const c = TINTS[tint] ?? TINTS.foam, u = { uShape: { value: new T.Vector4(1, 0, 0, 0) }, uFoot: { value: new T.Vector4(0, 0, 0, 0.5) }, uLean: { value: new T.Vector4() }, uDry: { value: 1 }, uTop: { value: 1 }, uTime: now, uGoo: goo, uDeep: { value: new T.Color(c[0]) }, uLight: { value: new T.Color(c[1]) }, uPit: { value: new T.Color(c[2]) }, uThin: { value: new T.Color(c[3]) }, ...own }, m = dress(materials(['foam'], { low }).foam, 'sponge', { uniforms: u, vertex: FORM, around: SKIN }); m.userData.u = u; return m;
  }
  const kit = ctx.spongeKit_ = {
    now, shape, material, parts: ({ size, dry }) => [K.own('foam', 'sponge', shape(size, dry))], mats: new Proxy({}, { get: (o, tint) => (o[tint] ??= material(tint, { uShape: { value: new T.Vector4(1, 0, 0, 0) } })) }),
    make({ size, dry = 1, tint = 'foam', seed = 0 }) {
      const m = material(tint), u = m.userData.u, mesh = new T.Mesh(shape(size, dry), m); u.uDry.value = dry; u.uShape.value.x = dry; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.seed = seed; mesh.name = 'sponge';
      const deep = new T.MeshDepthMaterial(); deep.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = (FORM + '\n' + s.vertexShader).replace('#include <begin_vertex>', 'vec3 transformed=bend(position);vTall=0.;'); }; deep.customProgramCacheKey = () => 'sponge-shadow'; mesh.customDepthMaterial = deep;
      mesh.boundingSphere = new T.Sphere(new T.Vector3(0, dry, 0), hypot(size[0], size[1] ?? size[0]) + dry * 1.5);
      return { mesh, u, set({ h, press, wet, lean, shake, top, foot }) { const s = u.uShape.value; if (h !== undefined) s.x = h; if (press !== undefined) s.y = press; if (wet !== undefined) s.z = wet; if (shake !== undefined) s.w = shake; if (lean) { u.uLean.value.x = lean[0]; u.uLean.value.y = lean[1]; } if (top !== undefined) u.uTop.value = top ? 1 : 0; if (foot) u.uFoot.value.set(...foot); } };
    },
  }; return kit;
}
export default function (ctx) {
  const { L } = ctx, kit = spongeKit(ctx), calm = ctx.calm, all = [];
  L.sponges.forEach((s, i) => {
    if (s.unseen) return; const box = s.size.length > 1, turn = box ? (s.yaw ?? 0) : hash(i * 3.1 + s.x) * TAU, b = kit.make({ size: s.size, dry: s.dry, tint: s.tint, seed: i % 9 }), g = new T.Group(); g.rotation.y = turn; g.add(b.mesh); ctx.group(s.partId).add(g);
    const o = { s, b, g, turn, wet: s.w, was: s.w, foot: 0, fx: 0, fz: 0, shake: 0, top: s.kind !== 'float', drips: null };
    // Full, it drips from its lower half. In a pool nobody would see that.
    if (s.kind !== 'float' && ctx.slime) { const list = [], n = Math.round(5 + s.r * 4), e = box ? [s.size[0] / 2, s.size[1] / 2] : null; for (let k = 0; k < n; k++) { const a = ((k + 0.6 * hash(i * 7 + k)) / n) * TAU, c = cos(a), d = sin(a), r = e ? min(e[0] / max(abs(c), 1e-3), e[1] / max(abs(d), 1e-3)) : s.r; list.push([c * r * 0.885, s.dry * (0.3 + 0.36 * hash(k * 3.3 + i)), d * r * 0.885, 0.2 + 0.36 * hash(k * 5.1), 0.055 + 0.04 * hash(k * 9.7)]); } o.drips = ctx.slime.drips(null, list, { flow: 0 }); o.ring = new T.Group(); o.ring.add(o.drips.mesh); g.add(o.ring); }
    all.push(o);
  });
  return { kit, all, tick(dt, t) {
    kit.now.value = t; const h = L.s.hero;
    for (const o of all) {
      const { s, b, g } = o, G = ctx.group(s.partId); g.visible = s.solid.on; if (!G.visible || !g.visible) continue; const float = s.kind === 'float', top = s.solid.top, y = float ? s.base() : s.y, on = h.floor === s.solid || (h.state === 'press' && hypot(h.x - s.x, h.z - s.z) < s.r + 0.3 && abs(h.y - top) < 0.6);
      // What one sees of the wet follows what is in it: creeps in, shoots out.
      if (s.w > o.was + 0.12 && !float) o.shake = calm ? 0.2 : 1; if (s.w !== o.was) o.top = !float; o.was = s.w; o.wet += (s.w - o.wet) * (1 - exp(-dt * (s.w < o.wet ? (float ? 3 : 16) : 5))); o.shake *= exp(-dt * 5); const q = float && on && s.w < 0.42 ? (calm ? 0.25 : 0.85) * min(1, s.w * 9) : 0;
      const c = cos(o.turn), z = sin(o.turn), X = h.x - s.x, Z = h.z - s.z; if (on) { o.fx = X * c - Z * z; o.fz = X * z + Z * c; } o.foot += ((on ? 1 : 0) - o.foot) * (1 - exp(-dt * (on ? 22 : 20)));
      g.position.set(s.x, y, s.z); const u = b.u, W = u.uLean.value, wx = clamp(s.wobble.x * 0.42, -0.5, 0.5), wz = clamp(s.wobble.z * 0.42, -0.5, 0.5); u.uShape.value.set(max(0.12, top - y), s.press, o.wet, max(o.shake, q)); u.uFoot.value.set(o.fx, o.fz, o.foot * min(0.17, s.dry * 0.16) * (1 + 0.8 * o.wet), 0.46); W.x = wx * c - wz * z; W.y = wx * z + wz * c; u.uTop.value = o.top ? 1 : 0;
      if (o.drips) { const f = clamp(o.wet * 1.4 - 0.35); if (abs(o.drips.flow - f) > 0.004) o.drips.flow = f; const k = 1 + 0.15 * o.wet + 0.4 * max(0, s.press); o.ring.scale.set(k, 1, k); o.ring.position.y = (top - y - s.dry) * 0.45; }
    }
  } };
}
