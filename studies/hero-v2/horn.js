// The horn: a flame of clear pink resin with a light inside, the round disc that clamps it to the back of his head, and its bolts.
// Everything is code. The bend is solved for eight soft points on the CPU; the vertex shader wraps the skin around them.
import * as T from 'three';
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { edges } from '../shared/edges.js';
import { long2, long3 } from './long.js';
import { shadowOf } from './outline.js';

const { sin, cos, abs, min, max, pow, sqrt, PI, exp, ceil, atan2, tanh } = Math,
  RAD = PI / 180,
  E = [1, 0.91, 0.98],
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  ease = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

// ---- what it lies on. Distance from a point of the head's space to his skin, and the way out of it: the round head, the disc and the crown bolt on it.
const DISC = 0.62,
  RING = 0.495,
  SEAT = 0.275, // the disc's radius, that of its ring of bolts, that of the hole the horn stands in
  FACE = (q) => 0.98 * sqrt(1 - q * q) + 0.05; // how far back the disc's front lies, `q` from its axis (the axis is -z through the back seam)
function headGap(p, n) {
  const x = p.x / E[0],
    y = p.y / E[1],
    z = p.z / E[2],
    k = max(long3(x, y, z), 0.05),
    gx = x / E[0],
    gy = y / E[1],
    gz = z / E[2],
    g = max(long3(gx, gy, gz), 0.05);
  n.set(gx / g, gy / g, gz / g);
  let d = (k * (k - 1)) / g;
  if (p.z < 0) d -= (0.092 + 0.08 * min(1, (p.y * p.y) / 0.38)) * ease(DISC + 0.2, DISC, long2(p.x, p.y));
  // The crown bolt is a small round hill that the horn rides over.
  const c = long2(p.x, p.z),
    h = p.y > 0 ? 0.075 * exp(-pow(c / 0.17, 2) * 1.2) : 0;
  return d - h;
}

// ---- the bend
const K = 8,
  RINGS = 42,
  SIDES = 26,
  STEP = 1 / 240;
const curve = (p) =>
  new T.CatmullRomCurve3(
    p.map((q) => V(...q)),
    false,
    'centripetal',
  ).getSpacedPoints(K - 1);
// Upright as on the sheet, and blown back: up out of the plate, a dip, and a tip that curls up again (scenes A and C).
const LINE = curve([
    [0, -0.24, -0.66],
    [-0.05, -0.03, -1.05],
    [-0.33, 0.38, -1.42],
    [-0.76, 0.97, -1.52],
    [-1.03, 1.62, -1.32],
    [-0.98, 2.27, -1.02],
  ]),
  FLAME = curve([
    [0, -0.2, -0.68],
    [-0.03, 0.09, -1.1],
    [-0.12, 0.34, -1.62],
    [-0.28, 0.47, -2.24],
    [-0.44, 0.78, -2.82],
    [-0.47, 1.36, -3.12],
  ]);
// Half its width from root to tip.
const WIDE = [0.19, 0.285, 0.395, 0.49, 0.53, 0.515, 0.46, 0.365, 0.255, 0.14, 0.05];
// Blown back it is a cone: widest at the head, with a fat round tip.
const BLOWN = [0.2, 0.3, 0.41, 0.465, 0.465, 0.43, 0.385, 0.325, 0.26, 0.19, 0.11];
const cubic = (l, x) => {
  const i = clamp(Math.floor(x), 0, l.length - 2),
    t = x - i,
    a = l[max(0, i - 1)],
    b = l[i],
    c = l[i + 1],
    d = l[min(l.length - 1, i + 2)];
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
};
const spline = (p, q, r, u, t) =>
  0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - u) * t * t + (3 * q - p - 3 * r + u) * t * t * t);
// Rings lie closer together toward the tip, which ends in a small round cap.
const S = Array.from({ length: RINGS + 1 }, (_, j) => mix(j / RINGS, 1 - pow(1 - j / RINGS, 2), 0.55)),
  [WID, WID2] = [
    [WIDE, 0.018],
    [BLOWN, 0.055],
  ].map(([l, e]) =>
    S.map((s, j) => (j === 0 ? 0 : cubic(l, s * 10) * sqrt(max(0, 1 - pow(max(0, (s - 1 + e) / e), 2))))),
  );

const WRAP = `
  uniform vec4 uSpine[${RINGS + 1}],uSide[${RINGS + 1}],uPress[${RINGS + 1}];uniform float uPuff,uKeel;attribute vec2 along;
  varying vec4 vHorn;varying vec3 vW,vD,vG,vHead;varying float vWide;
  vec3 hornW,hornD,hornG;vec2 hornQ;
  // The cut through the horn: an oval with a soft keel in front and behind.
  vec2 cutAt(float a,float s){float c=cos(a),q=sin(a),k=smoothstep(.12,.5,s),p=2.-.30*k;
    float r=pow(pow(abs(c)+1e-4,p)+pow(abs(q)+1e-4,p),-1./p);r+=.05*k*pow(abs(q),24.);float t=uKeel*(s-.3);return vec2(cos(a-t),sin(a-t))*r;}
  vec3 ringAt(int j,float a,out vec3 w,out vec3 d,out vec3 g,out vec2 q){
    int i0=max(j-1,0),i1=min(j+1,${RINGS});vec4 P=uSpine[j];g=normalize(uSpine[i1].xyz-uSpine[i0].xyz);w=uSide[j].xyz;d=cross(g,w);
    float s=uSide[j].w;q=cutAt(a,s);float r=P.w+(P.w>0.?uPuff*(1.-.45*s):0.);
    // Where the head is in the way it gives, softly and from far off, and what is pressed out there goes to the sides. Its foot is left alone.
    vec3 o=(w*q.x+d*q.y*.86)*r;vec4 T=uPress[j];float l=length(T.xyz);vec3 n=T.xyz/l;float h=dot(o,n),k=.2*P.w+1e-4;
    o+=(o-n*h)*(l-1.)-n*k*log(1.+exp(min((h-T.w)/k,30.)))*smoothstep(.08,.40,s);return P.xyz+o;}
  vec3 hornNormal;
  vec3 hornAt(){int j=int(along.x+.5);float a=along.y;vec3 w,d,g;vec2 q;
    vec3 c=ringAt(j,a,hornW,hornD,hornG,hornQ);
    vec3 up=ringAt(min(j+1,${RINGS}),a,w,d,g,q)-ringAt(max(j-1,0),a,w,d,g,q),ro=ringAt(j,a+.05,w,d,g,q)-ringAt(j,a-.05,w,d,g,q);
    vec3 n=cross(ro,up);hornNormal=j==0?-hornG:j==${RINGS}?hornG:normalize(n);return c;}`;

// ---- what is inside
let NOISE;
// A cloud of soft noise that repeats, in three grains: wide, middle, fine.
function noise() {
  if (NOISE) return NOISE;
  const n = 32,
    d = new Uint8Array(n ** 3 * 4);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    grid = (m) => {
      const g = Float32Array.from({ length: m ** 3 }, rnd),
        e = (t) => t * t * (3 - 2 * t);
      return (x, y, z) => {
        const f = [x, y, z].map((v) => (v / n) * m),
          i = f.map(Math.floor),
          t = f.map((v, k) => e(v - i[k])),
          at = (a, b, c) => g[((i[0] + a) % m) + m * (((i[1] + b) % m) + m * ((i[2] + c) % m))];
        const l = (c) => mix(mix(at(0, 0, c), at(1, 0, c), t[0]), mix(at(0, 1, c), at(1, 1, c), t[0]), t[1]);
        return mix(l(0), l(1), t[2]);
      };
    };
  const a = grid(4),
    b = grid(8),
    c = grid(16),
    a2 = grid(4),
    b2 = grid(8);
  for (let z = 0, o = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++, o += 4) {
        d[o] = 255 * (a(x, y, z) * 0.6 + b(x, y, z) * 0.4);
        d[o + 1] = 255 * (a2(x, y, z) * 0.6 + b2(x, y, z) * 0.4);
        d[o + 2] = 255 * c(x, y, z);
        d[o + 3] = 255 * b(x, y, z);
      }
  const t = new T.Data3DTexture(d, n, n, n);
  t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return (NOISE = t);
}
// Scars of a fighter, as strokes on the skin: around (turns of the ridge line), along, to around, along, width, depth.
const CUTS = [
    [1.05, 0.5, 1.5, 0.585, 0.0035, 0.5],
    [1.12, 0.475, 1.42, 0.535, 0.0025, 0.35],
    [2.7, 0.3, 2.95, 0.42, 0.003, 0.4],
    [4.2, 0.62, 4.62, 0.67, 0.0035, 0.5],
    [5.2, 0.36, 5.05, 0.5, 0.0025, 0.35],
    [0.5, 0.72, 0.62, 0.8, 0.0025, 0.35],
  ],
  // Healed nicks on the keels: around, along, size.
  NICKS = [
    [1.57, 0.66, 0.02],
    [4.71, 0.44, 0.017],
  ],
  g1 = (x) => Number(x).toFixed(4);
const INSIDE = `
  uniform highp sampler3D uNoise;uniform float uTime,uFlow,uCharge,uFlare,uGlow,uKeel;uniform int uSteps;
  varying vec4 vHorn;varying vec3 vW,vD,vG,vHead;varying float vWide;
  // A scratch thins out at both ends. Gives the way to its middle, and how strongly it is felt.
  vec3 stroke(vec2 p,vec2 a,vec2 b,float w){vec2 u=b-a,q=p-a;float t=clamp(dot(q,u)/dot(u,u),0.,1.);q-=u*t;float l=length(q),k=w*(.35+.65*sin(t*3.14));return vec3(q/max(k,l+1e-4),smoothstep(1.,.2,l/max(max(k,1e-4),fwidth(l))));}
  // The slope of the skin's wear here (around, along) and how dull it is.
  vec3 wear(vec2 at){float w=max(vWide,.05);vec2 h=vec2(0.),z;float r=0.,e;vec2 k=vec2(w,3.);vec3 o;
    ${CUTS.map((c) => `o=stroke(at*k,vec2(${g1(c[0])},${g1(c[1])})*k,vec2(${g1(c[2])},${g1(c[3])})*k,${g1(c[4])});h-=o.xy*o.z*${g1(c[5] * 0.5)};r+=o.z*${g1(c[5] * 1.6)};`).join('\n    ')}
    ${NICKS.map((c) => `z=(at-vec2(${g1(c[0])},${g1(c[1])}))*k*vec2(.6,1.1)/${g1(c[2] * 1.3)};e=dot(z,z);h-=z*exp(-e)*.35;r+=exp(-e)*.3;`).join('\n    ')}
    return vec3(h,min(r,1.))*smoothstep(.15,.5,dot(normalize(vNormal),normalize(vViewPosition)));}
  float line(float x,float a,float w){x=(x-a)/w;return exp(-x*x);}
  float out_(vec3 q,vec3 d){float a=dot(d.xy,d.xy)+1e-3,b=dot(q.xy,d.xy),c=min(dot(q.xy,q.xy)-1.,0.);return (-b+sqrt(b*b-a*c))/a;}
  vec3 hornRoom;
  vec3 hornLight(vec3 n,vec3 v){
    // The horn's own axes. Inside them it is a tube of radius one, and light bends on the way in.
    float w=max(vWide,.03);vec3 W=normalize(vW),D=normalize(vD),G=normalize(vG);
    vec3 r=refract(-v,n,.72);vec3 d=vec3(dot(r,W)/w,dot(r,D)/(.86*w),dot(r,G)/3.);
    vec3 q0=vec3(vHorn.xy*.985,vHorn.z);float f=clamp(dot(n,v),0.,1.),chord=min(out_(q0,d),1.6);
    // Dye takes out green first, then blue: thin is light pink, thick is deep magenta.
    const vec3 DYE=vec3(.14,5.,1.12);
    float hot=1.+.10*sin(uTime*2.3)*sin(uTime*1.7+1.)+uFlare*.35+uCharge*1.1,F=uFlow;
    vec3 sum=vec3(0.),T_=vec3(1.),amb=vec3(0.);
    #ifdef ENVMAP_TYPE_PMREM
    // What stands behind him, bent and blurred; and the room all around, which fills the resin from every side.
    vec3 bent=transformDirectionByInverseViewMatrix(r,viewMatrix),face=transformDirectionByInverseViewMatrix(n,viewMatrix);
    vec3 behind=textureLod(envMap,envMapRotation*bent,roughnessToMip(.40)).rgb*envMapIntensity,round_=textureLod(envMap,envMapRotation*face,roughnessToMip(.95)).rgb*envMapIntensity;
    behind/=1.+.35*max(behind.r,max(behind.g,behind.b));round_/=1.+.35*max(round_.r,max(round_.g,round_.b));
    amb=round_*.55+behind*.35;
    #else
    vec3 behind=vec3(0.);
    #endif
    float dt=chord/float(uSteps),fire=0.,all=1e-3;
    for(int i=0;i<uSteps;i++){
      vec3 q=q0+d*(dt*(float(i)+.5));float s=clamp(q.z,0.,1.),rr=dot(q.xy,q.xy);
      // Slow clouds; and streams that climb through them, pushed aside by them, so that they fold and lick the more the higher they are.
      vec3 m=textureLod(uNoise,vec3(q.xy*.34+vec2(.12*sin(s*5.-F*1.2566),.5),s*.4-F*.1),0.).rgb;vec2 c=q.xy+(m.rg-.5)*(.5+1.5*s);
      vec4 l2=textureLod(uNoise,vec3(c*.58+vec2(.2,.6),s*.5-F*.5),0.);
      float cloud=smoothstep(.36,.68,m.r),wall=1.-smoothstep(.6,1.,rr),up=smoothstep(.02,.2,s)*(1.-smoothstep(.74,.98,s));
      float veil=pow(1.-abs(l2.g*2.-1.),9.)*wall*up,lick=smoothstep(.43,.64,l2.r*.75+l2.a*.25)*wall,thread=exp(-pow((l2.a-.5)*15.,2.))*smoothstep(.40,.62,l2.r)*wall*up;
      // The heart: a small white core and a wide pink glow that creeps up the horn, and a hot stream that rises out of it.
      float ds=(s-.42)*3.,cc=dot(c,c);
      float core=(exp(-(ds*ds)/.035-dot(q.xy,q.xy)*26.)*(.55+.4*lick)+.10*exp(-(ds*ds)/.16-cc*7.)*(.3+1.6*l2.b)),glow=exp(-(ds*ds)/(ds>0.?.62:.12)-cc*1.1);
      float jet=exp(-cc*9.)*smoothstep(.0,.12,s)*(1.-smoothstep(.2,.85,s))*(.25+lick),gain=1.+.8*uFlare+.8*uCharge;
      vec3 self=(vec3(1.,.42,.62)*core*85.+vec3(1.,.03,.22)*(glow*(1.0+1.7*cloud)*(.40+1.2*lick)+.10+.45*smoothstep(.55,1.,s)*(.5+lick))+vec3(1.,.22,.50)*veil*(.35+2.*glow)
        +(vec3(1.,.14,.40)*lick*1.9*up+vec3(1.,.42,.68)*(thread*7.+jet*3.))*gain)*hot*uGlow;
      self+=vec3(1.,.10,.04)*uCharge*glow*1.6;
      float near=exp(-1.8*dt*float(i));fire+=(lick+.7*thread)*near;all+=near;
      // The room's light, sunk in. Near the skin it is still white, deeper it has lost its green.
      float skin=max(1.-sqrt(rr),0.)*w;vec3 lit=amb*exp(-DYE*(skin*.8+.12))*1.15;
      #if NUM_DIR_LIGHTS > 0
      for(int k=0;k<NUM_DIR_LIGHTS;k++){vec3 L=directionalLights[k].direction,ld=vec3(dot(L,W)/w,dot(L,D)/(.86*w),dot(L,G)/3.);
        float far=out_(q,ld),to=max(dot(r,L),0.);lit+=directionalLights[k].color*exp(-DYE*(far*.9+.06))*(.10+.55*pow(to,4.))/(1.+.25*directionalLights[k].color.r);}
      #endif
      vec3 e=(self+lit*(.24+.55*cloud+.7*veil+.9*lick))*dt;
      vec3 a=exp(-DYE*mix(1.,.30,clamp(core*2.,0.,1.))*(.72+.45*cloud+.75*(1.-lick))*dt);sum+=T_*e;T_*=a;
    }
    vec3 c=sum+behind*T_*.42;
    // What the eye meets first counts most: between the streams the resin stays deep, where they lie over each other it burns.
    fire=smoothstep(.12,.80,fire/all);{float s=vHorn.z,k=smoothstep(.03,.16,s)*(1.-smoothstep(.80,.98,s));
      c*=mix(vec3(1.),mix(vec3(.55,.22,.46),vec3(1.05,1.05,1.05),fire),k);c+=vec3(1.,.27,.52)*fire*fire*fire*k*(.8+uFlare+uCharge)*hot*uGlow;}
    // Fibres of light on a shell under the skin. They meet in the heart and thin out toward the tip.
    for(int k=0;k<2;k++){float R=k==0?.82:.5,a=dot(d.xy,d.xy)+1e-3,b=dot(q0.xy,d.xy),h=b*b-a*(dot(q0.xy,q0.xy)-R*R);if(h<=0.)continue;
      vec3 q=q0+d*((-b-sqrt(h))/a);float s=clamp(q.z,0.,1.),tw=(k==0?.8:-.6)*(s-.38)+.3*sin(s*4.-F*1.2566);
      vec2 u=mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*q.xy/R;vec2 m=textureLod(uNoise,vec3(u*.24*(k==0?1.:.7)+float(k)*.4+.3,s*.2-F*.2),0.).ba;
      float some=smoothstep(.45,.75,m.y),fine=pow(1.-abs(m.x*2.-1.),16.)*some,broad=pow(1.-abs(m.y*2.-1.),5.),arm=exp(-pow((s-.43)*3.2,2.)),up=smoothstep(.12,.4,s)*(1.-smoothstep(.75,.97,s));
      float rim=smoothstep(0.,.35,h/(a*R*R));
      c+=(vec3(1.,.13,.40)*(fine*.8+broad*.18)*up+vec3(1.,.36,.62)*(fine*2.6+broad*.8)*arm*arm)*rim*(k==0?.7:1.)*hot*uGlow;}
    // Tiny bubbles, on two shells below the skin, each with its own spark.
    for(int k=0;k<2;k++){float R=k==0?.78:.45;float a=dot(d.xy,d.xy)+1e-3,b=dot(q0.xy,d.xy),h=b*b-a*(dot(q0.xy,q0.xy)-R*R);if(h<0.)continue;
      vec3 q=q0+d*((-b-sqrt(h))/a);vec2 g=vec2(atan(q.y,q.x)*1.9*R*2.+7.,q.z*22.+(k==0?0.:3.7)),id=floor(g);vec3 z=fract(sin(vec3(dot(id,vec2(12.7,78.2)),dot(id,vec2(39.3,11.1)),dot(id,vec2(73.1,52.2))))*vec3(43758.5,24634.6,35421.3));
      if(z.z<.84||q.z<.06||q.z>.9)continue;vec2 p=(fract(g)-.25-.5*z.xy)*vec2(w/3.8,.136);float sz=mix(.005,.012,fract(z.z*37.)),e=length(p)/sz;
      float ring=line(e,.85,.28),spark=line(length(p-vec2(-.35,.4)*sz)/sz,0.,.35);c+=(vec3(1.,.42,.70)*ring*.35+vec3(1.,.8,.92)*spark*.9)*(k==0?1.:.55);c*=1.-.25*smoothstep(.8,.2,e);}
    // Motes: a few sparks that ride up with the streams.
    if(uSteps>4){float a=dot(d.xy,d.xy)+1e-3,b=dot(q0.xy,d.xy),h=b*b-a*(dot(q0.xy,q0.xy)-.36);if(h>0.){
      vec3 q=q0+d*((-b-sqrt(h))/a);vec2 g=vec2(atan(q.y,q.x)*1.9099+6.,(q.z-F)*8.),id=floor(g);id.y=floor(mod(id.y,80.)+.5);vec3 z=fract(sin(vec3(dot(id,vec2(12.7,78.2)),dot(id,vec2(39.3,11.1)),dot(id,vec2(73.1,52.2))))*vec3(43758.5,24634.6,35421.3));
      if(z.z>.62){float e=length((fract(g)-.3-.4*z.xy)*vec2(w/3.2,.41))/mix(.010,.020,fract(z.z*37.));c+=(vec3(1.,.80,.92)*exp(-e*e*3.)*1.6+vec3(1.,.16,.42)*exp(-e*.9)*.45)*smoothstep(.08,.2,q.z)*(1.-smoothstep(.7,.92,q.z))*smoothstep(0.,.1,h/a)*hot*uGlow;}}}
    // The wall of the resin: a pale line on the very edge, a deep band inside it, then a faint second line where the wall ends.
    float s=vHorn.z,round2=1.-f;
    c*=mix(vec3(1.),vec3(.80,.25,.50),line(f,.42,.10));
    hornRoom=amb;c+=vec3(1.,.16,.45)*line(f,.60,.07)*.20;
    // The keels carry light like a fibre: a thin bright line that runs down into the heart.
    float kc=cos(vHorn.w),keel=exp(-pow(kc/.035,2.));c*=1.-.22*exp(-pow((kc-.13)/.10,2.))*smoothstep(.3,.55,s);
    c+=(vec3(1.,.34,.62)*.75+amb*.15)*keel*smoothstep(.16,.42,s)*(1.-smoothstep(.86,.97,s))*(.6+.8*f);
    // Where it meets the head the light gathers in a line, and sinks into the plate.
    float in_=(length(vHead/vec3(1.,.91,.98))-1.02)/1.;c+=vec3(1.,.13,.42)*line(in_,.045,.022)*.55;c*=mix(.45,1.,smoothstep(-.02,.05,in_));
    // Never neon: strong light is rolled off by its own strength, keeping its hue, and only the heart may go white.
    float top=max(c.r,max(c.g,c.b)),white=pow(smoothstep(2.5,24.,top),1.15);c.g*=mix(.62,1.,white);c=mix(c*(1.-exp(-top*1.05))/max(top*1.05,1e-3),vec3(1.,.87,.93),pow(smoothstep(2.5,24.,top),1.15));
    return c;
  }`;

function resin(U) {
  const m = new T.MeshPhysicalMaterial({
    color: '#2a0011',
    roughness: 0.32,
    ior: 1.45,
    clearcoat: 1,
    clearcoatRoughness: 0.045,
  });
  m.name = 'horn-resin';
  m.onBeforeCompile = (h) => {
    Object.assign(h.uniforms, U);
    h.vertexShader = h.vertexShader
      .replace('#include <common>', '#include <common>\n' + WRAP.replace('uPuff;', 'uNil;').replace('uPuff*', '0.*'))
      .replace('#include <beginnormal_vertex>', 'vec3 hornP=hornAt();vec3 objectNormal=hornNormal;')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed=hornP;int hj=int(along.x+.5);vec3 ho=hornP-uSpine[hj].xyz;vec2 hq=vec2(dot(ho,hornW),dot(ho,hornD)/.86)/max(uSpine[hj].w,1e-3);vHorn=vec4(hq/max(max(length(hornQ),length(hq)),1e-3)*(uSpine[hj].w>0.?1.:0.),uSide[hj].w,along.y);
        vWide=uSpine[hj].w;vHead=hornP;vW=normalMatrix*hornW;vD=normalMatrix*hornD;vG=normalMatrix*hornG;`,
      );
    h.fragmentShader = h.fragmentShader
      .replace('#include <clearcoat_pars_fragment>', '#include <clearcoat_pars_fragment>\n' + INSIDE)
      .replace(
        '#include <roughnessmap_fragment>',
        'vec3 hornCut=wear(vec2(vHorn.w,vHorn.z));float roughnessFactor=roughness+.35*hornCut.z;',
      )
      .replace(
        '#include <clearcoat_normal_fragment_begin>',
        `vec3 smoothN=normal;
        {vec3 G=normalize(vG),A=normalize(cross(G,normal));vec2 drift=texture(uNoise,vec3(vHorn.xy*.55,vHorn.z*1.3)).rg-.5;
         normal=normalize(normal+(A*(hornCut.x*.9+drift.x*.05)+G*(hornCut.y*.9+drift.y*.07)));}
        vec3 clearcoatNormal=normal;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance+=hornLight(normalize(mix(smoothN,normal,.5)),normalize(vViewPosition))+vec3(.16,.05,.10)*hornCut.z;',
      )
      .replace(
        '#include <opaque_fragment>',
        `{float f=clamp(dot(smoothN,normalize(vViewPosition)),0.,1.),e=smoothstep(.36,.22,f);
        vec3 pale=vec3(1.,.24,.56)*(1.+.35*uFlare);pale+=hornRoom*vec3(.4,.16,.28);outgoingLight=mix(outgoingLight,pale/(1.+.25*pale.r),e*.9);}
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'horn2';
  return m;
}
// The glow in the air. Only the far side of a puffed-up horn is drawn, so it can never lie over the resin itself.
function haloPaint(U) {
  return new T.ShaderMaterial({
    side: T.BackSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { ...U, uPuff: { value: 0.17 } },
    vertexShader:
      WRAP +
      'varying float vF;varying vec2 vA;uniform float uFlare,uCharge;void main(){vec3 p=hornAt();vec4 e=modelViewMatrix*vec4(p,1.);vF=abs(dot(normalize(normalMatrix*hornNormal),normalize(e.xyz)));vA=vec2(along.y,uSide[int(along.x+.5)].w);vWide=0.;vHorn=vec4(0.);vW=vD=vG=vHead=vec3(0.);gl_Position=projectionMatrix*e;}',
    fragmentShader: `varying float vF;varying vec2 vA;uniform highp sampler3D uNoise;uniform float uFlare,uCharge,uAir,uFlow;void main(){
      float s=vA.y,n=texture(uNoise,vec3(cos(vA.x)*.9,sin(vA.x)*.9,s*.4-uFlow*.4)).g,lines=pow(1.-abs(n*2.-1.),14.)*uFlare;
      float a=pow(vF,2.4)*uAir*(.55+.75*uFlare+1.1*uCharge)*smoothstep(0.,.2,s)*smoothstep(1.02,.7,s);
      gl_FragColor=vec4(mix(vec3(1.,.02,.24),vec3(1.,.05,.08),uCharge*.5)*a*(1.+2.5*lines),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}
// The pink the horn throws on the back of the skull. For the lead: add hornSpill(point, normal) (both in head space) to the emissive.
const SPILL = `uniform vec4 uHornAt;uniform vec3 uHornGlow;
  vec3 hornSpill(vec3 p,vec3 n){vec3 l=uHornAt.xyz-p;float d2=dot(l,l),k=clamp((dot(n,l)/sqrt(d2)+.35)/1.35,0.,1.);return uHornGlow*k*k/(1.+d2/(uHornAt.w*uHornAt.w)*4.)*exp(-d2*.9);}`;

// The corners of its triangles, from every ring or only from every second one.
function net(rings, sides, every = 1) {
  const index = [],
    n = sides + 1;
  for (let j = 0; j < rings; j += every)
    for (let i = 0; i < sides; i++) {
      const a = j * n + i,
        b = a + 1,
        c = a + n * every,
        d = c + 1;
      if (j) index.push(a, b, d);
      index.push(a, d, c);
    }
  return index;
}
function skinGeometry(rings, sides) {
  const along = [];
  for (let j = 0; j <= rings; j++)
    for (let i = 0; i <= sides; i++) along.push(Math.round((j / rings) * RINGS), (i / sides) * 2 * PI);
  const g = new T.BufferGeometry();
  g.setAttribute('along', new T.Float32BufferAttribute(along, 2));
  g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((along.length / 2) * 3), 3));
  // Without this three would shade it flat. The shader works out the true ones.
  g.setAttribute('normal', g.attributes.position);
  g.setIndex(net(rings, sides));
  g.boundingSphere = new T.Sphere(V(0, 0.6, -1.4), 3.4);
  return g;
}

// ---- the disc and its bolts
// Turned on a lathe around -z, so it is a true circle from behind and its flat face is even all around.
function plate() {
  // Across: from inside the skull up the wall, a round bevel, the flat, then down into the seat of the horn.
  const cut = [
      [DISC, -0.12],
      [DISC, -0.002],
      [DISC - 0.003, 0.008],
      [DISC - 0.012, 0.016],
      [DISC - 0.026, 0.02],
      [DISC - 0.044, 0.02],
      [0.46, 0.02],
      [SEAT + 0.05, 0.02],
      [SEAT + 0.03, 0.017],
      [SEAT + 0.014, 0.008],
      [SEAT, -0.012],
      [SEAT - 0.004, -0.032],
      [SEAT - 0.014, -0.042],
      [SEAT - 0.04, -0.042],
    ],
    N = 64,
    pos = [],
    index = [];
  for (const [r, off] of cut)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * PI;
      pos.push(-r * cos(a), r * sin(a), -FACE(r) - off);
    }
  for (let j = 0; j < cut.length - 1; j++)
    for (let i = 0; i < N; i++) {
      const a = j * N + i,
        b = j * N + ((i + 1) % N),
        c = a + N,
        d = b + N;
      index.push(a, b, c);
      index.push(b, d, c);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return edges(g, 5, 30);
}
// A pan-head screw with a cross cut into it, `s` in radius, standing on `at` and looking along `up`.
function screw(at, up, s) {
  const w = 0.13,
    L = 0.56,
    t = atan2(w, L),
    A = [];
  for (let q = 0; q < 4; q++)
    for (const a of [-t, 0, t, (t + PI / 4) / 2, PI / 4, (PI / 2 - t + PI / 4) / 2]) A.push(a + (q * PI) / 2);
  A.sort((a, b) => a - b);
  const cross = (a) => {
      const c = abs(cos(a)),
        q = abs(sin(a));
      return min(L / max(c, q), w / max(min(c, q), 1e-6));
    },
    dome = (r) => 0.3 + 0.15 * sqrt(max(0, 1 - r * r * 0.9)),
    // How far out (within the cross, then between it and the rim), and how high.
    R = [
      [0.8, 0, -0.24],
      [1, 0, -0.012],
      [1.07, 0.02, 0],
      [1, 0.5, 0],
      [0, 0.88, 0],
      [0, 1, -0.1],
      [0, 1, -0.5],
    ],
    pos = [0, 0.17, 0],
    index = [],
    N = A.length;
  for (const [k, out, dy] of R)
    for (const a of A) {
      const r = k ? mix(cross(a) * k, 0.9, out) : out;
      pos.push(r * cos(a), dome(min(r, 1)) + dy, -r * sin(a));
    }
  for (let i = 0; i < N; i++) {
    const n = (i + 1) % N;
    index.push(0, 1 + i, 1 + n);
    for (let j = 0; j < R.length - 1; j++) {
      const a = 1 + j * N + i,
        b = 1 + j * N + n;
      index.push(a, a + N, b, b, a + N, b + N);
    }
  }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g = mergeVertices(toCreasedNormals(g, 0.62), 1e-4);
  // Every cross stands upright.
  const z = V(0, 1, 0).addScaledVector(up, -up.y).normalize();
  g.applyMatrix4(
    new T.Matrix4()
      .makeBasis(V().crossVectors(up, z), up, z)
      .scale(V(s, s, s))
      .setPosition(at),
  );
  return edges(g, (5 / s) * 0.3, 30);
}
// A place on the disc's face, `r` from its axis, and the way it looks.
const onDisc = (a, r) => {
  const e = 1e-3,
    k = -(FACE(r + e) - FACE(r - e)) / (2 * e);
  return [V(-r * cos(a), r * sin(a), -FACE(r) - 0.02), V(-k * cos(a), k * sin(a), -1).normalize()];
};
function seat(at, up, s) {
  const g = new T.RingGeometry(0.2, 1, 28, 1);
  g.deleteAttribute('uv');
  g.applyMatrix4(new T.Matrix4().compose(at, new T.Quaternion().setFromUnitVectors(V(0, 0, 1), up), V(s, s, s)));
  return edges(g, 5, 30);
}
// Around the disc in degrees: right, top, left and bottom, all on one ring.
const BOLTS = [0, 90, 180, 270];

// The horn as it is right now: its middle line and half width (w), in the head's space, for whoever must not cut into it.
export const live = { spine: null };
export function makeHorn() {
  const spine = Array.from({ length: RINGS + 1 }, () => new T.Vector4()),
    side = Array.from({ length: RINGS + 1 }, () => new T.Vector4()),
    press = Array.from({ length: RINGS + 1 }, () => new T.Vector4(0, 0, 1, 9)),
    U = {
      uSpine: { value: spine },
      uSide: { value: side },
      uPress: { value: press },
      uNoise: { value: noise() },
      uTime: { value: 0 },
      uFlow: { value: 0 },
      uCharge: { value: 0 },
      uFlare: { value: 0 },
      uGlow: { value: 1 },
      uKeel: { value: -0.9 },
      uAir: { value: 0.05 },
      uSteps: { value: 7 },
      uHornAt: { value: new T.Vector4(0, 0.4, -1.3, 0.8) },
      uHornGlow: { value: V() },
    },
    paint = resin(U),
    air = haloPaint(U),
    mesh = new T.Mesh(skinGeometry(RINGS, SIDES), paint),
    halo = new T.Mesh(skinGeometry(14, 16), air);
  live.spine = spine;
  mesh.name = 'horn';
  halo.name = 'horn-halo';
  mesh.castShadow = true;
  shadowOf(mesh, new T.Uint16BufferAttribute(net(RINGS, SIDES, 2), 1));
  halo.renderOrder = 2;
  const shade = (m) => {
    m.onBeforeCompile = (h) => {
      Object.assign(h.uniforms, U);
      h.vertexShader = h.vertexShader
        .replace('#include <common>', '#include <common>\n' + WRAP.replace('uPuff;', 'uNil;').replace('uPuff*', '0.*'))
        .replace('#include <begin_vertex>', 'vec3 transformed=hornAt();');
    };
    m.customProgramCacheKey = () => 'horn2shade' + m.type;
    return m;
  };
  mesh.customDepthMaterial = shade(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }));

  // ---- pose
  const rest = LINE.map((p) => p.clone()),
    pts = LINE.map((p) => p.clone()),
    len = new Float32Array(K),
    t0 = V(),
    t1 = V(),
    ax = V(),
    w = V(),
    a = V(),
    b = V();
  const room = new Float32Array(RINGS + 1);
  let time = 0;
  const shape = (stream, lean, flare, calm) => {
    const e = ease(0, 1, stream),
      A = (0.012 + 0.05 * flare) * calm;
    for (let k = 0; k < K; k++) {
      const s = k / (K - 1),
        n = s * s;
      rest[k].lerpVectors(LINE[k], FLAME[k], e);
      rest[k].x *= lean;
      // It is alive: a small wave always climbs from root to tip.
      rest[k].x += A * s * sin(time * (3.4 + 4 * flare) - s * 6.5);
      rest[k].y += A * 0.7 * n * sin(time * 2.9 - s * 4);
      rest[k].z += A * 0.6 * s * cos(time * (2.8 + 3.4 * flare) - s * 6);
      len[k] = k ? mix(LINE[k].distanceTo(LINE[k - 1]), FLAME[k].distanceTo(FLAME[k - 1]), e) * (1 + 0.1 * flare) : 0;
    }
  };
  // Skin the horn around `pts`: a smooth line, and axes carried along it without twist.
  const at = (x, o) => {
    const i = min(K - 2, x | 0),
      t = x - i,
      p = pts[max(0, i - 1)],
      q = pts[i],
      r = pts[i + 1],
      u = pts[min(K - 1, i + 2)];
    o.set(spline(p.x, q.x, r.x, u.x, t), spline(p.y, q.y, r.y, u.y, t), spline(p.z, q.z, r.z, u.z, t));
  };
  // Lay the rings on the head. A little of the overlap flattens the horn (see uPress), the rest lifts its middle line.
  const lift = Array.from({ length: RINGS + 1 }, () => V()),
    way = V(),
    gap = headGap,
    reach = (j) => {
      const p = spine[max(0, j - 1)],
        q = spine[min(RINGS, j + 1)],
        x = q.x - p.x,
        y = q.y - p.y,
        z = q.z - p.z,
        l = long3(x, y, z) || 1,
        c = (x * way.x + y * way.y + z * way.z) / l;
      return spine[j].w * 0.93 * sqrt(max(0, 1 - c * c));
    };
  const lay = () => {
    for (let pass = 0; pass < 5; pass++) {
      for (let j = 0; j <= RINGS; j++) {
        const d = gap(a.copy(spine[j]), way),
          ext = reach(j),
          over = ext - d,
          some = 0.42 * ext;
        // Near the root it stands in its hole and nothing holds it off.
        lift[j]
          .copy(way)
          .multiplyScalar(over > 0 ? (over - some * tanh(over / max(some, 1e-4))) * ease(0.08, 0.4, S[j]) : 0);
      }
      for (let i = 0; i < 12; i++)
        for (let j = 1, l = V0.copy(lift[0]); j < RINGS; j++) {
          t0.copy(lift[j]);
          lift[j]
            .multiplyScalar(2)
            .add(l)
            .add(lift[j + 1])
            .multiplyScalar(0.25);
          l.copy(t0);
        }
      for (let j = 1; j <= RINGS; j++) {
        spine[j].x += lift[j].x;
        spine[j].y += lift[j].y;
        spine[j].z += lift[j].z;
      }
    }
  };
  const wide = new Float32Array(RINGS + 1);
  const touch = () => {
    for (let j = 0; j <= RINGS; j++) {
      const d = gap(a.copy(spine[j]), way),
        ext = reach(j);
      wide[j] = clamp((ext - d) / max(ext, 1e-3), 0, 0.6) * ease(0.08, 0.34, S[j]);
      press[j].set(-way.x, -way.y, -way.z, min(max(d + 0.05, 0.02), 1));
    }
    // The head's own steps (the rim of the disc) must not print through.
    for (let i = 0; i < 12; i++)
      for (let j = 1, l = press[0].w; j < RINGS; j++) {
        const q = press[j].w;
        press[j].w = (l + 2 * q + press[j + 1].w) / 4;
        l = q;
      }
    // It bulges softly along its length, wider than the place that is pressed.
    for (let i = 0; i < 30; i++)
      for (let j = 1, l = wide[0]; j < RINGS; j++) {
        const q = wide[j];
        wide[j] = (l + 2 * q + wide[j + 1]) / 4;
        l = q;
      }
    for (let j = 0; j <= RINGS; j++) {
      const k = 1 + 0.36 * wide[j],
        p = press[j];
      p.x *= k;
      p.y *= k;
      p.z *= k;
    }
  };
  const wrap = (flare, stream) => {
    w.set(1, 0, 0);
    let stretch = 0;
    for (let k = 1; k < K; k++) stretch += pts[k].distanceTo(pts[k - 1]) / 3.35;
    const thin = 1 / sqrt(clamp(stretch, 0.8, 1.3));
    for (let j = 0; j <= RINGS; j++) {
      at(S[j] * (K - 1), a);
      spine[j].set(
        a.x,
        a.y,
        a.z,
        mix(WID[j], WID2[j], stream) *
          (j && j < RINGS ? 1 : 0) *
          thin *
          (1 + flare * 0.07 * sin(time * 9 - S[j] * 14) * S[j]),
      );
    }
    lay();
    for (let j = 0; j <= RINGS; j++) {
      const p = spine[max(0, j - 1)],
        q = spine[min(RINGS, j + 1)];
      t1.set(q.x - p.x, q.y - p.y, q.z - p.z).normalize();
      if (!j) w.addScaledVector(t1, -w.dot(t1)).normalize();
      else {
        ax.crossVectors(t0, t1);
        const l = ax.length();
        if (l > 1e-6) w.applyAxisAngle(ax.divideScalar(l), Math.asin(min(1, l)));
        w.addScaledVector(t1, -w.dot(t1)).normalize();
      }
      // On the inside of a tight bend the skin would run through itself, so there it gets thinner.
      room[j] = j
        ? min(
            1,
            (0.9 * long3(spine[j].x - spine[j - 1].x, spine[j].y - spine[j - 1].y, spine[j].z - spine[j - 1].z)) /
              max(1e-5, t0.distanceTo(t1)) /
              max(spine[j].w, 0.05),
          )
        : 1;
      t0.copy(t1);
      side[j].set(w.x, w.y, w.z, S[j]);
    }
    for (let i = 0; i < 6; i++)
      for (let j = 1, last = room[0]; j < RINGS; j++) {
        const now = room[j];
        room[j] = min(now, (last + 2 * now + room[j + 1]) / 4);
        last = now;
      }
    for (let i = 0; i < 9; i++)
      for (let j = 1, last = room[0]; j < RINGS; j++) {
        const now = room[j];
        room[j] = (last + now + room[j + 1]) / 3;
        last = now;
      }
    for (let j = 1; j < RINGS; j++) spine[j].w *= room[j];
    touch();
    const h = spine[13];
    U.uHornAt.value.set(h.x, h.y, h.z, 0.75);
    const g = U.uGlow.value * (0.55 + 0.35 * U.uFlare.value + 0.9 * U.uCharge.value);
    U.uHornGlow.value.set(g, 0.012 * g, 0.28 * g);
  };
  // Rebuild the horn piece by piece at its own length. Each piece may turn away from its rest only a little
  // more than the one before, so it whips in one long bow and never kinks.
  const dev = V(),
    was = V();
  const measure = (give, bow = 9) => {
    dev.set(0, 0, 0);
    b.copy(pts[0]);
    for (let k = 1; k < K; k++) {
      a.subVectors(pts[k], b);
      b.copy(pts[k]);
      const l = a.length() || 1e-6;
      t0.subVectors(rest[k], rest[k - 1]).normalize();
      was.copy(dev);
      dev.copy(a).divideScalar(l).sub(t0).sub(was);
      const d = dev.length();
      if (d > 1e-6) dev.multiplyScalar((bow * Math.tanh(d / bow)) / d);
      dev.add(was).clampLength(0, 1.1);
      a.copy(t0)
        .add(dev)
        .normalize()
        .multiplyScalar(clamp(l, len[k] * (1 - give), len[k] * (1 + give)));
      pts[k].copy(pts[k - 1]).add(a);
    }
  };

  // ---- the chain, in the world, so that turns and tilts of the head whip it as much as running does
  const X = rest.map(() => V()),
    VEL = rest.map(() => V()),
    G0 = rest.map(() => V()),
    G1 = rest.map(() => V()),
    OFF = rest.map(() => V()),
    inv = new T.Matrix4(),
    turn = new T.Matrix3(),
    back = new T.Matrix3(),
    root0 = V(),
    HZ = [0, 0, 26, 20, 16, 13.5, 11.5, 10.5];
  const FAT = rest.map((_, k) => cubic(WIDE, (k / (K - 1)) * 10) * 0.9),
    FAT2 = rest.map((_, k) => cubic(BLOWN, (k / (K - 1)) * 10) * 0.9);
  // What speeds a point up: its own spring, what holds it back, the wind, and its two neighbours.
  const pull = (z, damp, drag, off, v, base, wind, both) =>
    -z * off - damp * (v - base) - drag * (v - wind) + 520 * (both - 2 * off);
  let fresh = true,
    sway = 0,
    rush = 0;
  const horn = {
    uniforms: U,
    spill: SPILL,
    points: pts,
    mesh,
    halo,
    // Lay it still: { stream 0..1, lean 1..-1 (the sheet or its mirror), flare, push(s,k,out) }.
    bend({ stream = 0, lean = 1, flare = 0, push, points } = {}) {
      const keep = time;
      time = 0;
      shape(stream, lean, flare, 0);
      for (let k = 0; k < K; k++) {
        pts[k].copy(points ? points[k] : rest[k]);
        push?.(k / (K - 1), k, pts[k]);
      }
      if (!points) measure(0.02);
      wrap(0, stream);
      time = keep;
      fresh = true;
    },
    reset() {
      fresh = true;
    },
    // One frame. `m` is the head's matrixWorld. calm 1 = full motion, about .2 for reduced motion.
    tick(dt, m, { stream = null, lean = 1, flare = 0, charge = 0, calm = 1, wind = null } = {}) {
      dt = clamp(dt, 0, 0.1);
      time += dt * mix(0.25, 1, calm);
      U.uTime.value = time % (20 * PI);
      U.uFlare.value = flare;
      U.uCharge.value = charge;
      // The energy inside climbs 0.4 of the horn a second, faster in a rush. Every pattern in it comes round after 10.
      U.uFlow.value =
        (U.uFlow.value + dt * mix(0.4, 1, calm) * min(1.3, 0.4 + 0.3 * rush + 0.35 * flare + 0.45 * charge)) % 10;
      const scale = long3(m.elements[4], m.elements[5], m.elements[6]) || 1;
      a.setFromMatrixPosition(m);
      if (!fresh && a.distanceTo(root0) > max(3, 60 * dt) * scale * 2.4) fresh = true;
      // Without a word from the caller, running forward blows it back.
      if (stream === null) {
        if (!fresh && dt > 0) {
          b.subVectors(a, root0).divideScalar(dt * scale);
          w.setFromMatrixColumn(m, 2).normalize();
          sway += (ease(2, 22, b.dot(w)) - sway) * (1 - exp(-dt * 7));
        }
        stream = sway;
      }
      if (dt > 0) rush += ((fresh ? 0 : ease(2, 20, a.distanceTo(root0) / (dt * scale))) - rush) * (1 - exp(-dt * 5));
      root0.copy(a);
      shape(stream, lean, flare, calm);
      for (let k = 0; k < K; k++) {
        G0[k].copy(fresh ? a.copy(rest[k]).applyMatrix4(m) : G1[k]);
        G1[k].copy(rest[k]).applyMatrix4(m);
        if (fresh) {
          X[k].copy(G1[k]);
          VEL[k].set(0, 0, 0);
        }
      }
      fresh = false;
      back.setFromMatrix4(m);
      inv.copy(m).invert();
      turn.setFromMatrix4(inv);
      const n = ceil(dt / STEP - 1e-6),
        h = n ? dt / n : 0;
      for (let i = 1; i <= n; i++) {
        for (let k = 0; k < K; k++) {
          a.lerpVectors(G0[k], G1[k], i / n);
          OFF[k].subVectors(X[k], a);
        }
        for (let k = 0; k < K; k++) {
          if (k < 2) {
            X[k].lerpVectors(G0[k], G1[k], i / n);
            VEL[k].subVectors(G1[k], G0[k]).divideScalar(dt);
            continue;
          }
          const v = VEL[k],
            o = OFF[k],
            z = HZ[k] * HZ[k],
            damp = 2 * 0.17 * HZ[k] * mix(3.5, 1, calm),
            last = OFF[min(K - 1, k + 1)],
            drag = 0.9 * (k / (K - 1)),
            prev = OFF[k - 1];
          b.subVectors(G1[k], G0[k]).divideScalar(dt);
          // Each of the three by its name: asked for by a name in a loop, every number would be a new object.
          v.x += h * pull(z, damp, drag, o.x, v.x, b.x, wind ? wind.x : 0, prev.x + last.x);
          v.y += h * pull(z, damp, drag, o.y, v.y, b.y, wind ? wind.y : 0, prev.y + last.y);
          v.z += h * pull(z, damp, drag, o.z, v.z, b.z, wind ? wind.z : 0, prev.z + last.z);
          X[k].addScaledVector(v, h);
          // The head is in the way: the point is pressed back out softly, keeps sliding along it, and gives up what speed it had inward.
          a.lerpVectors(G0[k], G1[k], i / n);
          a.subVectors(X[k], a).applyMatrix3(turn).add(rest[k]);
          const over = mix(FAT[k], FAT2[k], stream) * 0.72 - gap(a, way);
          if (over > 0) {
            way.applyMatrix3(back).normalize();
            const u = scale * over * 0.22;
            X[k].addScaledVector(way, u);
            const into = (v.x - b.x) * way.x + (v.y - b.y) * way.y + (v.z - b.z) * way.z;
            if (into < 0) v.addScaledVector(way, -into * 0.6);
            v.lerp(b.subVectors(G1[k], G0[k]).divideScalar(dt), 0.012);
          }
        }
      }
      for (let k = 0; k < K; k++) {
        a.copy(X[k]).applyMatrix4(inv).sub(rest[k]).multiplyScalar(calm);
        // However hard the hit, it bends only so far.
        const l = a.length(),
          most = 0.24 * k;
        if (l > 1e-5) a.multiplyScalar((most * Math.tanh(l / max(most, 1e-3))) / l);
        pts[k].copy(rest[k]).add(a);
      }
      measure(0.08, 0.2);
      for (let k = 2; k < K; k++) {
        const d = gap(pts[k], way),
          r = FAT[k] * mix(1, FAT2[k] / FAT[k], stream) * 0.62;
        if (d < r) pts[k].addScaledVector(way, (r - d) * (k < 3 ? 0.6 : 1));
      }
      wrap(flare, stream);
    },
  };
  horn.bend();
  const place = BOLTS.map((d) => {
    const [p, n] = onDisc(d * RAD, RING);
    return { p, n };
  });
  horn.parts = [
    { node: 'head', mesh, name: 'horn' },
    { node: 'head', mesh: halo, name: 'horn-halo' },
    { node: 'head', kind: 'socket', name: 'horn-plate', geometry: plate() },
    // The hole the horn stands in is dark, so that the horn's own light shows.
    {
      node: 'head',
      kind: 'dark',
      name: 'horn-hole',
      geometry: edges(
        new T.CircleGeometry(SEAT - 0.02, 40)
          .rotateY(PI)
          .translate(0, 0, -FACE(0) + 0.036)
          .deleteAttribute('uv'),
        5,
        30,
      ),
    },
    ...place.map(({ p, n }, i) => ({
      node: 'head',
      kind: 'chrome',
      name: 'horn-bolt-' + i,
      geometry: screw(p, n, 0.068),
    })),
    ...place.map(({ p, n }, i) => ({
      node: 'head',
      kind: 'dark',
      name: 'horn-seat-' + i,
      geometry: seat(p.clone().addScaledVector(n, 0.002), n, 0.08),
    })),
  ];
  return horn;
}
const V0 = V();
