// The little ones everybody helps: a loaf of orange sponge with two big eyes, blue boots and two stubby arms. The same family as the friends in studies/goo-level (view/finds.js), only plainer: 384 triangles, one draw for all of them.
//   const kids = little(3)                 in helps.js: parts.push({ node: 'all', mesh: kids, name: 'little ones' }). Soles at 0, .9 tall, looking along +z. Hidden until somebody is put somewhere.
//   kids.show(p0, p1, ...)                 once per pose, one pose for each of them; null or nothing = not there
//     { x, y, z, yaw, rx, rz, size,        where he stands; rx > 0 falls on his nose, rz > 0 on his right side: he tips over his own edge, nothing goes under the floor
//       sq, mood, look: [x, y], mouth,     sq squash -.4 .. .4; mood 'open' | 'squeezed' | 'wide'; mouth 0 small smile, 1 wide open, -1 worried
//       arms: [outL, foreL, outR, foreR],  radians away from hanging: sideways up to PI (straight up), and forwards
//       step, amp, sit }                   feet: step in rounds, amp how long the steps are (rig units), sit 0..1 boots straight ahead
//     m: Matrix4                           instead of x..size: he sits on something that swings or rolls; the soles (or his seat, sit: 1) are the origin
// Moves: each gives a piece of a pose from a number, so mix them: { x, z, ...hop(u, .6), mood: 'wide' }. blend(a, b, k) goes from one to the other.
import * as T from 'three';
import { sponge } from './stuff.js';
const { sin, cos, PI, abs, max, min, hypot, sign } = Math,
  MOOD = { open: 0, squeezed: 1, wide: 2 },
  TINTS = ['#ff9136', '#ffa63c', '#fb8440', '#ffb24e'];
export const HALF = [0.44, 0.37, 0.3],
  EYES = [0.185, 0.57, 0.27],
  SHOULDER = [0.45, 0.42, 0.04];
let shape, coat;
function geometry() {
  const P = [],
    N = [],
    A = [],
    E = [],
    v = new T.Vector3(),
    n = new T.Vector3();
  const add = (g, part, eye) => {
    g = g.index ? g.toNonIndexed() : g;
    const p = g.attributes.position,
      q = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i), p.getY(i), p.getZ(i));
      N.push(q.getX(i), q.getY(i), q.getZ(i));
      A.push(part);
      E.push(...(eye ? eye(i, g) : [0, 0]));
    }
  };
  // The loaf: a box whose rim is pulled in to a round, a little lumpy.
  const g = new T.BoxGeometry(2, 2, 2, 4, 4, 4),
    p = g.attributes.position,
    r = 0.2,
    nor = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = HALF.map((h, k) => {
        const u = v.getComponent(k),
          s = abs(u) > 0.9 ? 1 : abs(u) > 0.4 ? (h - r * 0.42) / h : 0;
        return sign(u) * h * s;
      }),
      inner = c.map((x, k) => max(-(HALF[k] - r), min(HALF[k] - r, x)));
    n.set(...c.map((x, k) => x - inner[k])).normalize();
    const lump = 0.016 * sin(c[0] * 9 + 1) * cos(c[1] * 11) + 0.012 * sin(c[2] * 13 + c[1] * 5);
    p.setXYZ(i, inner[0] + n.x * (r + lump), inner[1] + n.y * (r + lump) + 0.12 + HALF[1], inner[2] + n.z * (r + lump));
    nor.push(n.x, n.y, n.z);
  }
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  add(g, 0);
  for (const s of [-1, 1]) {
    // boot: half an egg; arm: a drop that hangs from the shoulder, thick end down
    const boot = new T.SphereGeometry(1, 7, 4);
    boot.scale(0.17, 0.17, 0.23);
    {
      const q = boot.attributes.position;
      for (let i = 0; i < q.count; i++) q.setY(i, max(0, q.getY(i) + 0.02));
    }
    boot.translate(s * 0.2, 0, 0.07);
    add(boot, s);
    const arm = new T.SphereGeometry(1, 6, 3);
    {
      const q = arm.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const y = q.getY(i),
          k = y < 0 ? 0.105 : 0.075;
        q.setXYZ(i, q.getX(i) * k, y * 0.18 - 0.13, q.getZ(i) * k);
      }
    }
    arm.translate(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
    add(arm, 3 * s);
    // eye: a shallow dome; what is on it the material paints
    const R = 0.19,
      seg = 10,
      D = [];
    const at = (ring, i) => {
      const a = (i / seg) * 2 * PI + 0.3,
        k = ring === 0 ? 0 : ring === 1 ? 0.66 : 1;
      return [cos(a) * k, sin(a) * k, ring === 0 ? 0.62 : ring === 1 ? 0.46 : 0];
    };
    for (let i = 0; i < seg; i++)
      D.push(at(0, 0), at(1, i), at(1, i + 1), at(1, i), at(2, i), at(2, i + 1), at(1, i), at(2, i + 1), at(1, i + 1));
    const eye = new T.BufferGeometry();
    eye.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        D.flatMap(([x, y, z]) => [x * R + s * EYES[0], y * R + EYES[1], z * R + EYES[2]]),
        3,
      ),
    );
    eye.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        D.flatMap(([x, y, z]) => {
          const l = hypot(x, y, z + 0.25) || 1;
          return [x / l, y / l, (z + 0.25) / l];
        }),
        3,
      ),
    );
    add(eye, 2 * s, (i) => [D[i][0], D[i][1]]);
  }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  o.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  o.setAttribute('aPart', new T.Float32BufferAttribute(A, 1));
  o.setAttribute('aEye', new T.Float32BufferAttribute(E, 2));
  return o;
}
// The sponge of kit/stuff.js, and on it: boots, eyes, a mouth; arms and boots turn in the vertex shader.
function material() {
  const m = sponge(new T.BufferGeometry(), { color: '#ffffff' }).material,
    cook = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    cook(s, r);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aPart;attribute vec2 aEye;attribute vec4 aFace,aArm;attribute vec3 aFeet,aTint;varying vec3 vTint;varying float vPart;varying vec2 vEye;varying vec4 vFace;
vec3 swing(vec3 v,float o,float f,float s){float c=cos(f),d=sin(f);v=vec3(v.x,c*v.y+d*v.z,c*v.z-d*v.y);c=cos(o*s);d=sin(o*s);return vec3(c*v.x-d*v.y,d*v.x+c*v.y,v.z);}`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>\nif(abs(aPart)>2.5)objectNormal=swing(objectNormal,aPart>0.?aArm.x:aArm.z,aPart>0.?aArm.y:aArm.w,sign(aPart));`,
      )
      .replace(
        'vP=position;',
        `{float s=sign(aPart),k=abs(aPart);vPart=k;vEye=aEye;vFace=aFace;vTint=aTint;
if(k>2.5){vec3 o=vec3(s*${SHOULDER[0]},${SHOULDER[1]},${SHOULDER[2]});transformed=o+swing(transformed-o,s>0.?aArm.x:aArm.z,s>0.?aArm.y:aArm.w,s);}
else if(k>1.5){vec3 o=vec3(s*${EYES[0]},${EYES[1]},${EYES[2]});float w=smoothstep(1.2,2.,aFace.x),q=smoothstep(.5,.9,aFace.x)*(1.-w);transformed=o+(transformed-o)*vec3(1.+.16*w,1.+.2*w,1.-.45*q);}
else if(k>.5){float a=6.2832*(aFeet.x+(s>0.?0.:.5));transformed.z+=aFeet.y*cos(a);transformed.y+=.7*aFeet.y*max(0.,sin(a));vec3 o=vec3(0.,.12,.12);vec3 q=transformed-o;float c=cos(1.35*aFeet.z),d=sin(1.35*aFeet.z);transformed=o+vec3(q.x,c*q.y+d*q.z,c*q.z-d*q.y)+vec3(0.,.02,.24)*aFeet.z;}}\nvP=position;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vPart;varying vec2 vEye;varying vec4 vFace;varying vec3 vTint;',
      )
      .replace(
        'diffuseColor.a=gA;}',
        `
{float sq=smoothstep(.5,.9,vFace.x)*(1.-smoothstep(1.1,1.5,vFace.x)),wi=smoothstep(1.2,2.,vFace.x);
diffuseColor.rgb=vTint*mix(vec3(1.),diffuseColor.rgb,vPart>2.5?.35:.72);gHigh*=vPart>2.5?.3:.75;
if(vPart>2.5){}
else if(vPart>1.5){vec2 e=vEye;float r=length(e),aa=fwidth(r)+.01;vec2 l=vFace.yz*vec2(.36,.34);float i=length(e-l),R=mix(.60,.46,wi),S=mix(.44,.29,wi);
vec3 c=vec3(1.,.97,.92);c=mix(c,vec3(.36,.085,.02),smoothstep(R+aa,R-aa,i));c=mix(c,vec3(.012,.006,.012),smoothstep(S+aa,S-aa,i));c=mix(c,vec3(1.),smoothstep(.15+aa,.15-aa,length(e-l-vec2(-.17,.20))));c=mix(c,vec3(1.),smoothstep(.07+aa,.07-aa,length(e-l-vec2(.17,-.17))));c=mix(c,vec3(.30,.07,.02),smoothstep(.90,.97,r)*.8);
if(sq>.5){float y=e.y-.24+1.05*e.x*e.x,b=fwidth(y)+.01;c=vTint*.96;c=mix(c,vec3(.035,.008,.004),smoothstep(.15+b,.15-b,abs(y))*smoothstep(.80,.72,abs(e.x)));gHigh=0.;}
else{gHigh=0.;gRough=.12;}
diffuseColor.rgb=c;}
else if(vPart>.5){float sole=smoothstep(.045,.03,p.y);diffuseColor.rgb=mix(vec3(.008,.085,.38),vec3(.9,.84,.68),sole);gHigh=0.;gRough=.32;}
else if(p.z>.15){vec2 q=p.xy-vec2(0.,.335);float o=max(0.,vFace.w),b=fwidth(q.y)+.004;float line=abs(q.y+(vFace.w<-.05?1.:-1.)*4.5*q.x*q.x*(vFace.w<-.05?-vFace.w:1.)+.0)-.017;float k=smoothstep(b,-b,line)*smoothstep(.095,.08,abs(q.x))*(1.-o);
vec2 z=vec2(q.x/mix(.05,.13,o),(q.y+.02)/mix(.02,.115,o));float in_=smoothstep(1.05,.95,length(z))*step(.02,o)*step(z.y,.75);vec3 dark=vec3(.045,.006,.016);diffuseColor.rgb=mix(diffuseColor.rgb,dark,max(k,in_));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.10,.20),in_*smoothstep(1.,.85,length((z-vec2(0.,-.75))*vec2(1.3,1.7))));gHigh*=1.-max(k,in_);}
}diffuseColor.a=gA;}`,
      );
  };
  m.customProgramCacheKey = () => key + 'little';
  return m;
}
const e = new T.Euler(0, 0, 0, 'YXZ'),
  q = new T.Quaternion(),
  at = new T.Vector3(),
  way = new T.Vector3(),
  ONE = new T.Vector3(),
  M = new T.Matrix4(),
  OUT = new T.Matrix4().makeScale(1e-4, 1e-4, 1e-4);
export function little(count, { tints = TINTS } = {}) {
  const g = (shape ??= geometry()).clone(),
    attr = (n, k) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(count * k), k);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute(n, a);
      return a;
    },
    face = attr('aFace', 4),
    arm = attr('aArm', 4),
    feet = attr('aFeet', 3),
    tint = attr('aTint', 3);
  const m = new T.InstancedMesh(g, (coat ??= material()), count);
  m.frustumCulled = false;
  m.castShadow = m.receiveShadow = true;
  m.visible = false;
  m.userData.stays = true;
  for (let i = 0; i < count; i++) {
    tint.setXYZ(i, ...new T.Color(tints[i % tints.length]).toArray());
    m.setMatrixAt(i, OUT);
  }
  m.show = (...list) => {
    m.visible = list.some(Boolean);
    if (!m.visible) return;
    for (let i = 0; i < count; i++) {
      const o = list[i];
      if (!o) {
        m.setMatrixAt(i, OUT);
        continue;
      }
      const {
        x = 0,
        y = 0,
        z = 0,
        yaw = 0,
        rx = 0,
        rz = 0,
        size = 1,
        sq = 0,
        look = [0, 0],
        arms = [0.25, 0, 0.25, 0],
        step = 0,
        amp = 0,
        sit = 0,
      } = o;
      // Tipping over he turns on the edge of his soles.
      e.set(rx, yaw, rz);
      q.setFromEuler(e);
      const wide = 1 + sq * 0.5,
        px = (rz > 0 ? -1 : 1) * 0.34 * min(1, abs(rz) * 3),
        pz = (rx > 0 ? 1 : -1) * 0.28 * min(1, abs(rx) * 3);
      at.set(-px, 0, -pz).multiplyScalar(size).applyQuaternion(q);
      way.set(px * size, 0, pz * size).applyAxisAngle(ONE.set(0, 1, 0), yaw);
      at.add(way);
      at.y += (0.1 * min(1, max(0, abs(rx) - 0.9) * 3) + 0.11 * min(1, max(0, abs(rz) - 0.9) * 3)) * size;
      M.compose(at.add(way.set(x, y, z)), q, ONE.set(size * wide, size * (1 - sq), size * wide));
      if (o.m) {
        M.compose(at.set(0, -0.1 * size * sit, 0), q, ONE);
        M.premultiply(o.m);
      }
      m.setMatrixAt(i, M);
      face.setXYZW(i, typeof o.mood === 'number' ? o.mood : MOOD[o.mood ?? 'open'], look[0], look[1], o.mouth ?? 0);
      arm.setXYZW(i, ...arms);
      feet.setXYZ(i, step, amp, sit);
    }
    m.instanceMatrix.needsUpdate = face.needsUpdate = arm.needsUpdate = feet.needsUpdate = true;
  };
  return m;
}
const soft = (x) => {
    x = max(0, min(1, x));
    return x * x * (3 - 2 * x);
  },
  bow = (x) => (x > 0 && x < 1 ? 4 * x * (1 - x) : 0);
export const blend = (a = {}, b = {}, k = 0) => {
  const o = { ...a, ...b, mood: k < 0.5 ? a.mood : b.mood };
  for (const n in o) {
    const p = a[n],
      r = b[n],
      z = n === 'size' ? 1 : 0;
    if (Array.isArray(o[n])) o[n] = o[n].map((_, i) => (p?.[i] ?? 0) + ((r?.[i] ?? 0) - (p?.[i] ?? 0)) * k);
    else if (typeof (p ?? r) === 'number') o[n] = (p ?? z) + ((r ?? z) - (p ?? z)) * k;
  }
  return o;
};
// hop(u): one jump per whole number, `high` rig units before his size. He bends, flies with his arms up, lands flat.
export const hop = (u, high = 0.5) => {
  const k = u - Math.floor(u),
    a = bow((k - 0.18) / 0.6),
    down = bow(k / 0.2) + bow((k - 0.76) / 0.24);
  return {
    y: high * a,
    sq: 0.2 * down - 0.12 * a,
    arms: [0.3 + 2.2 * a, 0, 0.3 + 2.2 * a, 0],
    mood: a > 0.05 ? 'squeezed' : 'open',
    mouth: a > 0.05 ? 1 : 0.4,
  };
};
// look(u): left, right, up, once per whole number.
export const look = (u) => {
  const a = 2 * PI * u;
  return {
    look: [0.9 * sin(a), 0.35 + 0.35 * cos(2 * a)],
    yaw: 0.35 * sin(a - 0.5),
    sq: 0.02 * sin(2 * a),
    mood: 'open',
  };
};
// ride(a): he sits, leans against the swing `a` (-1 .. 1), arms up on the ropes; happier the faster it goes.
export const ride = (a = 0, v = 0) => ({
  sit: 1,
  rx: -0.12 * a,
  arms: [0.9, 1.9, 0.9, 1.9],
  mood: abs(v) > 0.6 ? 'squeezed' : 'open',
  mouth: abs(v) > 0.4 ? 1 : 0.3,
  look: [0, 0.2 * v],
});
// fall(u, side): 0 stands, .35 lies on his nose (side 0) or on his side (-1, 1), .7 still lies, 1 up again.
export const fall = (u, side = 0) => {
  const d = u < 0.35 ? (max(0, u) / 0.35) ** 2 : 1 - soft((u - 0.7) / 0.28),
    b = 0.12 * bow((u - 0.35) / 0.12);
  return {
    rx: side ? 0 : (1.5 - b) * d,
    rz: side * (1.5 - b) * d,
    arms: [0.3 + 1.5 * d, side ? 0 : 0.6 * d, 0.3 + 1.5 * d, side ? 0 : 0.6 * d],
    mood: u > 0.3 && u < 0.72 ? 'squeezed' : d > 0.05 ? 'wide' : 'open',
    mouth: d > 0.05 && u < 0.35 ? 1 : 0,
    sq: 0.14 * bow((u - 0.34) / 0.14),
  };
};
// wave(t): his left arm up and to and fro, three times a second. side -1: the right one.
export const wave = (t, side = 1) => {
  const a = [2.55 + 0.4 * sin(t * 18), 0.1],
    b = [0.25, 0];
  return { arms: side > 0 ? [...a, ...b] : [...b, ...a], rz: side * 0.05 * sin(t * 9), mood: 'open', mouth: 0.8 };
};
// walk(far, size): feet for having gone `far` rig units. push(k): leans with both hands against something in front of him; pull(k): leans back, hands on something in front.
export const walk = (far, size = 1, long = 0.13) => ({
  step: far / (4 * long * size),
  amp: long,
  y: 0.05 * size * abs(sin((PI * far) / (2 * long * size))),
});
export const push = (k = 1) => ({
  rx: 0.32 * k,
  arms: [0.25, 1.65 * k, 0.25, 1.65 * k],
  mood: 'squeezed',
  mouth: -0.6 * k,
});
export const pull = (k = 1) => ({
  rx: -0.34 * k,
  arms: [0.12, 1.5 * k, 0.12, 1.5 * k],
  mood: 'squeezed',
  mouth: -0.6 * k,
});
