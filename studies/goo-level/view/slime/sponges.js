// Sponges: a real sponge with big and small holes that drinks, swells, drips, is dented by his boots and wrung out by his fist.
// Every k.sponge gets its picture here by itself (unseen: true: none). For a sponge of your own (a thrown block, a pad, a bale on a crane):
//   import { spongeKit } from './sponges.js';   const kit = spongeKit(ctx);
//   const b = kit.make({ size: [1.7, 1.7] or [r], dry: 1.3 height, full: height when full (same if left out), tint: 'foam', seed: 3 });   b.mesh is a Mesh with its foot at y 0; hang it where you like
//   b.set({ h: height now, press: 0..1, wet: 0..1, lean: [x, z] metres at the top, shake: 0..1, top: true if it is wetted from above, foot: [x, z, depth, radius] in its own space })
//   kit.parts({ size, dry }) -> plain parts of kind 'foam' for ctx.still, `kit.mats.<tint>` materials for own geometry with the same holes (y 0..1.2)
// Tints: foam (the usual one) cream pink blue lemon old (dirty, long forgotten) dark. A secret one is another color. Never green.
import * as T from 'three';
import { materials } from '../../../materials/index.js';
import { dress } from './slime.js';
import { matt } from '../engine/surfaces.js';
const { sin, cos, PI, min, max, hypot, abs, sqrt, floor, exp } = Math,
  TAU = PI * 2,
  clamp = (x, a = 0, b = 1) => max(a, min(b, x)),
  hash = (n) => {
    const v = sin(n * 127.1 + 311.7) * 43758.5453;
    return v - floor(v);
  };
// deep, light, holes, thin edges
export const TINTS = {
  foam: ['#cf5208', '#ff8a24', '#7e2a04', '#ffae66'],
  cream: ['#c9a878', '#f6e3bd', '#8a6a42', '#fff2d8'],
  pink: ['#cf3f78', '#ff8fb8', '#86214c', '#ffc0d8'],
  blue: ['#2a6fb8', '#6fbcf2', '#1b4276', '#b0dcff'],
  lemon: ['#d09a06', '#ffd842', '#8c5e04', '#ffec94'],
  old: ['#6e4a2a', '#a87a48', '#3c2716', '#c29a68'],
  dark: ['#5a2408', '#93430f', '#301004', '#b8652a'],
};
const FORM = `uniform vec4 uShape,uSole,uLean,uFist;uniform float uDry,uTime;varying float vTall;
// uShape: height now, press, wet, shake. uSole: x, z, how deep, how wide. uLean: x, z at the top
// uFist: where a fist went in, and how deep: foam remembers it for a while.
vec3 bend(vec3 p){
  if(abs(uFist.w)>.002){vec3 a=p-uFist.xyz;p.xz-=normalize(uFist.xz+1e-4)*uFist.w*exp(-dot(a,a)*6.);}
  float v=clamp(p.y/uDry,0.,1.12),press=uShape.y,wet=uShape.z,squeeze=max(press,0.),belly=sin(clamp(v,0.,1.)*2.9+.12);
  // Pressed it goes out at the sides, stretched it gets slim, full it is fat and heavy below.
  float fat=1.+wet*(.10+.035*(1.-v)+.03*sin(v*9.+p.x*3.))+squeeze*(.07+.38*belly)+min(press,0.)*.42*belly;vec3 o=vec3(p.x*fat,p.y*uShape.x/uDry,p.z*fat);
  vec2 a=p.xz-uSole.xy;float q=dot(a,a)/(uSole.w*uSole.w),dent=exp(-q),roll=q*exp(1.-q)*.35;o.y+=smoothstep(.45,1.,v)*uSole.z*(1.-dent+roll);
  o.xz+=uLean.xy*v*v+uShape.w*.045*v*vec2(sin(uTime*47.),cos(uTime*39.));return o;}
void form(inout vec3 P,inout vec3 N,inout vec3 Q){vTall=P.y/uDry;Q=P;vec3 t=normalize(cross(N,abs(N.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),s=cross(N,t),a=bend(P);N=normalize(cross(bend(P+t*.03)-a,bend(P+s*.03)-a));P=a;}`;
const SKIN = `varying float vTall;uniform vec4 uShape;uniform vec3 uGoo;uniform float uTop,uSwell,uGrain;
vec3 dice(vec3 i){return fract(sin(vec3(dot(i,vec3(127.1,311.7,74.7)),dot(i,vec3(269.5,183.3,246.1)),dot(i,vec3(113.5,271.9,124.6))))*43758.5453);}
// Holes are round rooms in the sponge that its surface happens to cut. w: how deep one looks into it, xyz the slope towards its middle
vec4 holes(vec3 q,float size,float few,float seed){vec3 g=q/size+seed,i=floor(g),r=dice(i);if(r.y>few)return vec4(0.);float R=.25+.24*r.x;vec3 v=g-i-.5-(r.zxy-.5)*(1.-2.*R);float d=length(v)/R,in_=1.-smoothstep(1.-min(.5,px/size/R*1.5)-.07,1.,d);
  float f=1.-smoothstep(.10,.30,px/size/R);return vec4((v-n*dot(v,n))/R,1.)*in_*f*vec4(vec3(.55+1.1*d*d),1.-.22*d);}
void body(){
  // It grows upwards; the holes stay round all the same.
  p.y*=uSwell;dX.y*=uSwell;dY.y*=uSwell;spread();under_();vec3 q=p;q+=(lumps_(vec2(.8),vec2(0.)).bab-.5)*.12;
  vec4 a=holes(q,.86*uGrain,.80,0.),b=holes(q.zxy,.44*uGrain,.62,5.),c=holes(q.yzx,.19,.50,9.);float pit=max(a.w,max(b.w,c.w*.75));vec3 way=a.xyz+b.zxy*.85*(1.-a.w)+c.yzx*.5*(1.-pit);
  col=mix(col,uPit*.34,pit*.94);glow*=1.-pit;bump+=way*1.15;skin+=way*.8;open*=1.-pit*.80;coat*=1.-pit;col*=mix(.74,1.05,smoothstep(-.02,.34,vTall));
  // Wet: it creeps in from where it drinks. Darker and shiny; the green stands in the holes like in little cups, runs over the lip of some and lies on top.
  vec4 k=lumps_(vec2(.55,.9),vec2(0.));float w=uShape.z,squash=max(uShape.y,0.),far=uTop>.5?1.-vTall:vTall,m=smoothstep(0.,.20,w*1.42-far-.10+(k.b-.5)*.60);
  float one=max(a.w,b.w*step(.45,dice(floor(q.zxy/(.44*uGrain)+5.)).z)),cup=m*smoothstep(.10,.30,one),deep_=sat((one-.80)/.17),lie=m*smoothstep(.72,.96,n.y)*smoothstep(.40,.52,k.a+.28*w-.12+squash*.2)*step(.5,uTop),ooze=max(cup,lie);
  col=mix(col,col*vec3(.80,.58,.38),m*(1.-ooze));vec3 g_=uGoo*(cup>lie?mix(1.25,.38,deep_):.72+.35*smoothstep(.45,.7,k.a));col=mix(col,g_*.55,ooze);glow=mix(glow*(1.-m*.6),g_*.50,ooze);
  rough=mix(rough,.17,m);coat=mix(coat,mix(.62*(1.-pit*.7),1.,ooze),m);coatRough=mix(coatRough,mix(.16+.10*k.a,.05,ooze),m);bump=mix(bump,way*-.45,ooze);skin=mix(skin,way*-.45,ooze);open=mix(open,1.,ooze);
}`;
export function spongeKit(ctx) {
  if (ctx.spongeKit_) return ctx.spongeKit_;
  const K = ctx.shape,
    now = { value: 0 },
    goo = { value: new T.Color('#a5e000') },
    shapes = {},
    low = ctx.quality?.fine === 0;
  // The body: a rounded block or drum, none of it quite straight, with bites and big holes in its skin and a crumbly edge.
  function shape(size, dry, swell = 1, far = false) {
    const key = size.join() + '|' + dry + '|' + swell.toFixed(2) + far;
    if (shapes[key]) return shapes[key];
    const [w, d] = size,
      box = d !== undefined,
      seed = w * 3.7 + dry * 1.3 + (d ?? 0) * 2.1,
      edge = min(0.3, dry * 0.3, w * 0.3),
      area = box ? 2 * w * d + 2 * (w + d) * dry : TAU * w * w + TAU * w * dry,
      cell = sqrt((2.75 * area) / (far ? 700 : low ? 2600 : 4600)),
      hx = box ? w / 2 : w,
      hz = box ? d / 2 : w,
      bites = [];
    const big = min(1.35, 0.55 + 0.35 * (box ? min(w, d) / 2 : w)),
      flat = 1 / sqrt(swell),
      count = Math.round(6 + area * 0.42);
    // Caves in its skin: few, deep, of very different size. [x, y, z, radius]; a tall one has them pressed flat while it is dry, so that they are round when it is full.
    for (let i = 0; i < count; i++) {
      const h = (n) => hash(seed + i * 5.3 + n),
        r = (0.1 + 0.21 * h(1) ** 1.5) * big,
        up = h(2) < 0.36;
      if (up) {
        const a = h(3) * TAU,
          q = sqrt(h(4));
        bites.push([
          box ? (h(3) - 0.5) * w * 0.8 : cos(a) * q * w * 0.8,
          dry + r * 0.3 * flat,
          box ? (h(4) - 0.5) * d * 0.8 : sin(a) * q * w * 0.8,
          r,
        ]);
      } else {
        const y = dry * (0.1 + 0.72 * h(5)),
          o = r * 0.22;
        if (box) {
          const s = floor(h(3) * 4),
            u = (h(4) - 0.5) * 0.82;
          bites.push(s < 2 ? [(s ? 1 : -1) * (hx + o), y, u * d, r] : [u * w, y, (s === 3 ? 1 : -1) * (hz + o), r]);
        } else {
          const a = ((i + 0.7 * h(3)) / count) * TAU * 2;
          bites.push([cos(a) * (w + o), y, sin(a) * (w + o), r]);
        }
      }
    }
    const f = (x, y, z) => {
      const soft =
          0.17 * (K.noise(x * 1.5 + seed, y * 1.7, z * 1.5) - 0.5) +
          0.06 * (K.noise(x * 4.3, y * 4.3 + seed, z * 4.3) - 0.5),
        a = box ? 0 : Math.atan2(z, x),
        R = box ? 0 : w - 0.045 + 0.035 * sin(a * 3 + seed) + 0.022 * sin(a * 5 - seed * 2),
        ya = abs(y - dry / 2) - dry / 2 + edge;
      let v;
      if (box) v = K.brick(x, y, z, 0, dry / 2, 0, w - 0.05, dry, d - 0.05, edge);
      else {
        const s = hypot(x, z) - R + edge;
        v = hypot(max(s, 0), max(ya, 0)) + min(max(s, ya), 0) - edge;
      }
      const side = box ? max(abs(x) - hx, abs(z) - hz) : hypot(x, z) - R,
        corner = exp(-((side + edge * 0.35) ** 2 + (max(0, dry - y) - edge * 0.35) ** 2) * 20);
      v +=
        soft * (y > dry - edge * 0.7 ? 0.45 : 1) + corner * 0.17 * (K.noise(x * 4.6 + seed, y * 4.6, z * 4.6) - 0.38);
      for (const b of bites) {
        if (abs(x - b[0]) > 0.55 || abs(y - b[1]) > 0.55 || abs(z - b[2]) > 0.55) continue;
        const q = b[3] - hypot(x - b[0], (y - b[1]) / flat, z - b[2]),
          h = max(0.06 - abs(v - q), 0) / 0.06;
        v = max(v, q) + h * h * 0.015;
      }
      return v;
    };
    const p = K.soft(
      'foam',
      'sponge',
      f,
      [
        [-hx - 0.14, -0.04, -hz - 0.14],
        [hx + 0.14, dry + 0.12, hz + 0.14],
      ],
      cell,
    );
    p.geometry.setAttribute(
      'edge',
      new T.Float32BufferAttribute(new Float32Array(p.geometry.attributes.position.count), 1),
    );
    p.geometry.computeBoundingSphere();
    p.geometry.boundingSphere.radius *= 1.5;
    return (shapes[key] = p.geometry);
  }
  function material(tint = 'foam', own = {}) {
    const c = TINTS[tint] ?? TINTS.foam,
      u = {
        uShape: { value: new T.Vector4(1, 0, 0, 0) },
        uSole: { value: new T.Vector4(0, 0, 0, 0.5) },
        uLean: { value: new T.Vector4() },
        uFist: { value: new T.Vector4(0, 0, 0, 0) },
        uDry: { value: 1 },
        uTop: { value: 1 },
        uSwell: { value: 1 },
        uGrain: { value: 1 },
        uTime: now,
        uGoo: goo,
        uDeep: { value: new T.Color(c[0]) },
        uLight: { value: new T.Color(c[1]) },
        uPit: { value: new T.Color(c[2]) },
        uThin: { value: new T.Color(c[3]) },
        ...own,
      },
      m = dress(matt(materials(['foam'], { low }).foam), 'sponge', { uniforms: u, vertex: FORM, around: SKIN });
    m.userData.u = u;
    return m;
  }
  const kit = (ctx.spongeKit_ = {
    now,
    shape,
    material,
    parts: ({ size, dry }) => [K.own('foam', 'sponge', shape(size, dry))],
    mats: new Proxy(
      {},
      { get: (o, tint) => (o[tint] ??= material(tint, { uShape: { value: new T.Vector4(1, 0, 0, 0) } })) },
    ),
    make({ size, dry = 1, full = dry, tint = 'foam', seed = 0 }) {
      const swell = max(1, full / dry),
        m = material(tint),
        u = m.userData.u,
        mesh = new T.Mesh(shape(size, dry, swell), m);
      u.uGrain.value = clamp((size[1] === undefined ? size[0] : min(...size) / 2) * 0.8, 0.62, 1.3);
      mesh.userData.swell = swell;
      mesh.userData.fine = mesh.geometry;
      mesh.userData.far = shape(size, dry, swell, true);
      u.uDry.value = dry;
      u.uShape.value.x = dry;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.seed = seed;
      mesh.name = 'sponge';
      const deep = new T.MeshDepthMaterial();
      deep.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u);
        s.vertexShader = (FORM + '\n' + s.vertexShader).replace(
          '#include <begin_vertex>',
          'vec3 transformed=bend(position);vTall=0.;',
        );
      };
      deep.customProgramCacheKey = () => 'sponge-shadow';
      mesh.customDepthMaterial = deep;
      mesh.boundingSphere = new T.Sphere(new T.Vector3(0, dry, 0), hypot(size[0], size[1] ?? size[0]) + dry * 1.5);
      return {
        mesh,
        u,
        set({ h, press, wet, lean, shake, top, foot }) {
          const s = u.uShape.value;
          if (h !== undefined) s.x = h;
          if (press !== undefined) s.y = press;
          if (wet !== undefined) {
            s.z = wet;
            u.uSwell.value = 1 + (swell - 1) * wet;
          }
          if (shake !== undefined) s.w = shake;
          if (lean) {
            u.uLean.value.x = lean[0];
            u.uLean.value.y = lean[1];
          }
          if (top !== undefined) u.uTop.value = top ? 1 : 0;
          if (foot) u.uSole.value.set(...foot);
        },
      };
    },
  });
  return kit;
}
export default function (ctx) {
  const { L } = ctx,
    kit = spongeKit(ctx),
    calm = ctx.calm,
    all = [];
  L.sponges.forEach((s, i) => {
    if (s.unseen) return;
    const box = s.size.length > 1,
      turn = box ? (s.yaw ?? 0) : hash(i * 3.1 + s.x) * TAU,
      b = kit.make({ size: s.size, dry: s.dry, full: s.kind === 'post' ? s.full : s.dry, tint: s.tint, seed: i % 9 }),
      g = new T.Group();
    g.rotation.y = turn;
    g.add(b.mesh);
    ctx.group(s.partId).add(g);
    const o = {
      s,
      b,
      g,
      turn,
      wet: s.w,
      was: s.w,
      fist: 9,
      foot: 0,
      fx: 0,
      fz: 0,
      shake: 0,
      top: s.kind !== 'float',
      drips: null,
    };
    // Full, it drips from its lower half. In a pool nobody would see that.
    if (s.kind !== 'float' && ctx.slime) {
      const list = [],
        n = Math.round(5 + s.r * 4),
        e = box ? [s.size[0] / 2, s.size[1] / 2] : null;
      for (let k = 0; k < n; k++) {
        const a = ((k + 0.6 * hash(i * 7 + k)) / n) * TAU,
          c = cos(a),
          d = sin(a),
          r = e ? min(e[0] / max(abs(c), 1e-3), e[1] / max(abs(d), 1e-3)) : s.r;
        list.push([
          c * r * 0.885,
          s.dry * (0.3 + 0.36 * hash(k * 3.3 + i)),
          d * r * 0.885,
          0.2 + 0.36 * hash(k * 5.1),
          0.055 + 0.04 * hash(k * 9.7),
        ]);
      }
      o.drips = ctx.slime.drips(null, list, { flow: 0 });
      o.ring = new T.Group();
      o.ring.add(o.drips.mesh);
      g.add(o.ring);
    }
    all.push(o);
  });
  // His fist stays in it like in memory foam, two seconds long. Then it jumps out again, a little too far.
  ctx.on('squish', (e) => {
    if (e.yaw === undefined || !e.sponge) return;
    for (const o of all)
      if (o.s === e.sponge) {
        const s = o.s,
          c = cos(o.turn),
          z = sin(o.turn),
          box = s.size.length > 1,
          base = s.kind === 'float' ? s.base() : s.y;
        let x = e.x - s.x,
          w = e.z - s.z;
        if (hypot(x, w) < 0.05) {
          x = -sin(e.yaw);
          w = -cos(e.yaw);
        }
        let X = x * c - w * z,
          Z = x * z + w * c;
        const k = box ? 1 / max(abs(X) / (s.size[0] / 2), abs(Z) / (s.size[1] / 2)) : s.r / hypot(X, Z);
        X *= k;
        Z *= k;
        const r = box ? min(...s.size) / 2 : s.r;
        o.b.u.uFist.value.set(X, clamp((e.y - base) / max(0.3, s.h), 0.3, 0.7) * s.dry, Z, 0);
        o.fist = 0;
        o.deep = min(0.6, r * 0.52) * (e.power > 1 ? 1.25 : 1);
      }
  });
  // Whoever stood on a full one leaves wet prints for a few steps.
  let wet = 0;
  ctx.on('step', (e) => {
    const f = L.s.hero.floor;
    if (f?.sponge) {
      if (f.sponge.w > 0.3) wet = 7;
      return;
    }
    if (wet > 0 && ctx.slime?.splat) {
      wet--;
      const s = L.s.hero,
        k = wet % 2 ? 1 : -1;
      ctx.slime.splat(s.x + cos(s.yaw) * 0.2 * k, s.groundY ?? s.y, s.z - sin(s.yaw) * 0.2 * k, 0.09 + 0.018 * wet, 0);
    }
  });
  ctx.on('squish', (e) => {
    if (e.yaw === undefined && e.n > 0.2) wet = 7;
  });
  return {
    kit,
    all,
    tick(dt, t) {
      kit.now.value = t;
      const h = L.s.hero,
        eye = ctx.camera.position;
      for (const o of all) {
        const { s, b, g } = o,
          G = ctx.group(s.partId);
        g.visible = s.solid.on;
        if (!G.visible || !g.visible) continue;
        const float = s.kind === 'float',
          top = s.solid.top,
          y = float ? s.base() : s.y,
          on =
            h.floor === s.solid ||
            (h.state === 'press' && hypot(h.x - s.x, h.z - s.z) < s.r + 0.3 && abs(h.y - top) < 0.6);
        // What one sees of the wet follows what is in it: creeps in, shoots out.
        if (s.w > o.was + 0.12 && !float) o.shake = calm ? 0.2 : 1;
        if (s.w !== o.was) o.top = !float;
        o.was = s.w;
        o.wet += (s.w - o.wet) * (1 - exp(-dt * (s.w < o.wet ? (float ? 3 : 16) : 5)));
        o.shake *= exp(-dt * 5);
        const q = float && on && s.w < 0.42 ? (calm ? 0.25 : 0.85) * min(1, s.w * 9) : 0;
        const c = cos(o.turn),
          z = sin(o.turn),
          X = h.x - s.x,
          Z = h.z - s.z;
        if (on) {
          o.fx = X * c - Z * z;
          o.fz = X * z + Z * c;
        }
        o.foot += ((on ? 1 : 0) - o.foot) * (1 - exp(-dt * (on ? 22 : 20)));
        g.position.set(s.x, y, s.z);
        b.mesh.geometry = eye.distanceTo(g.position) < 26 ? b.mesh.userData.fine : b.mesh.userData.far;
        const u = b.u,
          W = u.uLean.value,
          wx = clamp(s.wobble.x * 0.42, -0.5, 0.5),
          wz = clamp(s.wobble.z * 0.42, -0.5, 0.5);
        u.uShape.value.set(max(0.12, top - y), s.press, o.wet, max(o.shake, q));
        u.uSole.value.set(o.fx, o.fz, o.foot * min(0.17, s.dry * 0.16) * (1 + 0.8 * o.wet), 0.46);
        W.x = wx * c - wz * z;
        W.y = wx * z + wz * c;
        {
          const F = u.uFist.value;
          if (o.fist < 4) {
            o.fist += dt;
            const a = o.fist;
            F.w =
              o.deep * (a < 2 ? min(1, a * 22) * (1 - 0.12 * a) : -0.9 * exp(-(a - 2) * 5) * cos((a - 2) * 24 + 2.6));
          } else F.w = 0;
        }
        u.uTop.value = o.top ? 1 : 0;
        u.uSwell.value = 1 + (b.mesh.userData.swell - 1) * o.wet;
        if (o.drips) {
          const f = clamp(o.wet * 1.4 - 0.35);
          if (abs(o.drips.flow - f) > 0.004) o.drips.flow = f;
          const k = 1 + 0.15 * o.wet + 0.4 * max(0, s.press);
          o.ring.scale.set(k, 1, k);
          o.ring.position.y = (top - y - s.dry) * 0.45;
        }
      }
    },
  };
}
