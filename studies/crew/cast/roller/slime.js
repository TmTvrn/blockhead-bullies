// Everything green and wet about the roller, plus the sponge it comes out of. All by formula, all pure functions of what they are told.
//   sponge()  -> { mesh, set({ spin, floor, swell, twist, wet, squash }) }   a drum round x that flattens on the floor, wrings like a towel, soaks from below
//   road()    -> { mesh, u, tracks(list) }      paint on the floor: one straight strip, a flaw, true wheel tracks through it, a splat, prints beside it
//   drops(n)  -> { mesh, clear(), put(x, y, z, r, long), done() }                blobs of slime, one draw
import * as T from 'three';
import { sponge as spongeSkin, goo } from '../../kit/stuff.js';
const { sin, cos, PI, max, min, hypot, abs } = Math;
export const DRUM = { r: 1.15, half: 1.5 }, GREEN = '#6fd60e';
const rnd = (n) => { const v = sin(n * 127.1 + 11.3) * 43758.5453; return v - Math.floor(v); };

export function sponge() {
  const R = DRUM.r, H = DRUM.half, N = 60, prof = [[-H, 0.6], [-H, 0.97], [-H + 0.04, 1.08], [-H + 0.13, R]]; for (let i = 1; i < 16; i++) prof.push([-H + 0.13 + ((2 * H - 0.26) * i) / 16, R]); prof.push([H - 0.13, R], [H - 0.04, 1.08], [H, 0.97], [H, 0.6]);
  const M = prof.length, n = N * M, P = new Float32Array(n * 3), rest = new Float32Array(n * 3), pit = new Float32Array(n), A = new Float32Array(n), Q = new Float32Array(n), I = [];
  // Big pores, really pressed into the skin: [x, angle, radius].
  const holes = Array.from({ length: 46 }, (_, i) => [(((i * 0.618034) % 1) * 2 - 1) * (H - 0.1), i * 2.39996 + rnd(i) * 0.7, 0.12 + 0.13 * rnd(i + 50)]);
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * M + j, a = (i / N) * 2 * PI, [x, r] = prof[j]; let d = 0; if (r > 1) for (const [hx, ha, hr] of holes) { let q = a - (ha % (2 * PI)); q -= Math.round(q / (2 * PI)) * 2 * PI; const e = hypot(x - hx, q * R) / hr; if (e < 1.25) d = max(d, 1 - Math.max(0, (e - 0.45) / 0.8)); }
    A[k] = a; Q[k] = r * (1 + 0.012 * (rnd(k) - 0.5)) - 0.13 * d; pit[k] = d; rest.set([x, cos(a) * r, sin(a) * r], k * 3); const c = ((i + 1) % N) * M + j; if (j < M - 1) I.push(k, c, k + 1, c, c + 1, k + 1); }
  const g = new T.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('rest', new T.BufferAttribute(rest, 3)); g.setAttribute('pit', new T.BufferAttribute(pit, 1));
  const mesh = spongeSkin(g), m = mesh.material, old = m.onBeforeCompile, U = { uWet: { value: -1.2 } };
  m.onBeforeCompile = (s) => { old(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest;attribute float pit;varying float vH;varying float vPit;').replace('vP=position;', `vP=rest;vH=position.y/${R.toFixed(2)};vPit=pit;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;varying float vPit;uniform float uWet;').replace('diffuseColor.a=gA;}', `diffuseColor.rgb*=1.-.62*smoothstep(.15,.9,vPit);float wl=uWet+.34*(fb(p*2.3)-.5)+.12*sin(p.x*7.);float wet=smoothstep(.07,-.07,vH-wl),rimw=smoothstep(.16,.0,abs(vH-wl))*.5*(1.-wet);float lum=dot(diffuseColor.rgb,vec3(.5,.45,.1));
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*rimw),vec3(.085,.36,.006)*(.35+1.5*lum),wet);gRough=mix(gRough,.42,wet);gHigh*=1.-.55*wet;gGlow+=vec3(.05,.17,.0)*wet*.35*lum;diffuseColor.a=gA;}`); };
  m.customProgramCacheKey = () => 'roller-sponge';
  // `floor`: how far below its axle the floor is. What does not fit under there goes out at the front and the back.
  const set = ({ spin = 0, floor = 9, swell = 0, twist = 0, wet = -1.2, t = 0, shiver = 0, slope = 0 }) => {
    U.uWet.value = wet;
    for (let j = 0; j < M; j++) { const u = prof[j][0] / H, waist = 1 - 0.34 * min(1, abs(twist) / 2.4) * (1 - u * u) ** 0.7, fold = min(1, abs(twist) / 2.4) * 0.07, fat = 1 + swell * (0.55 + 0.45 * (1 - u * u)), x = prof[j][0] * (1 + swell * 0.04 - 0.05 * min(1, abs(twist) / 2.4));
      for (let i = 0; i < N; i++) { const k = i * M + j, a = A[k] + spin + twist * u * 0.5; let r = Q[k] * waist * fat; r *= 1 + fold * sin(A[k] * 7) + shiver * 0.02 * sin(A[k] * 3 + t * 60 + u * 4); let y = cos(a) * r, z = sin(a) * r; const fl = -floor - x * slope, d = fl - y; if (d > 0) { y = fl; z += (z >= 0 ? 1 : -1) * d * 0.5 * min(1, abs(z) * 3); } else { const e = max(0, 1.15 - floor / R); z *= 1 + e * 0.35 * max(0, 1 - (y - fl) / 0.8); } P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; } }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  set({}); g.computeBoundingSphere(); return { mesh, set };
}

const TR = 60; // points of both wheels' tracks
export function road() {
  const u = { uRect: { value: new T.Vector4(0, 0, 1.5, 0) }, uWave: { value: new T.Vector4(0, 0, 0, 0) }, uFlaw: { value: new T.Vector4(0, 0, 0, 0) }, uSplat: { value: new T.Vector4(0, 0, 0, 0) }, uTr: { value: Array.from({ length: TR }, () => new T.Vector4()) }, uOn: { value: 0 }, uDab: { value: new T.Vector4(0, 0, 0, 0) }, uDry: { value: 0 } };
  const m = new T.MeshPhysicalMaterial({ color: GREEN, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: 0.4 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vR;uniform vec4 uRect,uWave,uFlaw,uSplat,uDab;uniform vec4 uTr[${TR}];uniform float uOn,uDry;float gH;
float h2(vec2 p){p=fract(p*vec2(.3183,.3678)+.13);p*=17.;return fract(p.x*p.y*(p.x+p.y)*3.1);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float blob(vec2 p,vec3 c,float k){if(c.z<=.001)return 0.;vec2 q=p-c.xy;float a=atan(q.y,q.x),r=c.z*(1.+k*(.22*sin(a*5.+c.x)+.16*sin(a*9.+1.7)+.1*sin(a*13.)));return smoothstep(0.,.14,r-length(q));}
float paintH(vec2 p){
  // The strip. uRect: z from, z to, half its width, how much of it is there. uWave: how crooked, where the wave stands, how far the ends fade.
  float c=uWave.x*(sin((p.y-uWave.y)*uWave.w)+.35*sin((p.y-uWave.y)*uWave.w*2.+1.)),hw=uRect.z*(1.+uWave.x*.14*sin((p.y-uWave.y)*uWave.w+2.));float d=min(hw-abs(p.x-c)+.015*(n2(p*9.)-.5),min(p.y-uRect.x,uRect.y-p.y)+.07*(n2(vec2(p.x*5.,2.))-.5)-.02);
  float h=smoothstep(0.,.13,d)*(1.+.22*smoothstep(.22,.1,d))*uRect.w;h+=.05*(n2(vec2(p.x*7.,p.y*.7))-.5)*h;
  if(uFlaw.z>.0){float q=length(p-uFlaw.xy);h*=smoothstep(uFlaw.z*.72,uFlaw.z,q);h+=.35*smoothstep(.09,.0,abs(q-uFlaw.z-.05))*uFlaw.w;}
  h=max(h,blob(p,uDab.xyz,.25)*uDab.w);
  if(uOn>.5){
    for(int w=0;w<2;w++){float b=9.,along=0.,side=0.;for(int i=0;i<${TR / 2 - 1};i++){vec4 A=uTr[w*${TR / 2}+i],B=uTr[w*${TR / 2}+i+1];if(B.w<.5)break;vec2 e=B.xy-A.xy,q=p-A.xy;float L=max(dot(e,e),1e-5),k=clamp(dot(q,e)/L,0.,1.);float s=length(q-e*k);if(s<b){b=s;along=mix(A.z,B.z,k);side=q.x*e.y-q.y*e.x;}}
      float in_=smoothstep(.47,.40,b),lug=smoothstep(-.25,.25,sin(along*9.+(side>0.?0.:3.14))),on=step(.12,h);float ridge=smoothstep(.13,.02,abs(b-.52))*on;
      h=mix(h+ridge*.75,mix(lug*.30*smoothstep(7.5,2.,along),.10+.20*lug,on),in_);}
  }
  h=max(h,blob(p,uSplat.xyz,.55)*uSplat.w*1.15);
  return h-uDry*1.5*(.6+.8*n2(p*1.3));}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\ngH=paintH(vR);if(gH<.02)discard;{float k=smoothstep(.0,.55,gH);diffuseColor.rgb=mix(vec3(.02,.095,.001),vec3(.05,.27,.002),k)*(.92+.16*n2(vR*1.7));diffuseColor.a=smoothstep(.02,.14,gH)*(1.-smoothstep(uWave.z-1.8,uWave.z,abs(vR.y)));}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.55;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 v=-vViewPosition,X=dFdx(v),Y=dFdy(v),a=cross(Y,normal),b=cross(normal,X);float D=dot(X,a);vec3 g=sign(D)*(dFdx(gH)*a+dFdy(gH)*b);normal=normalize(abs(D)*normal-.09*g);}');
  };
  m.customProgramCacheKey = () => 'roller-road';
  const g = new T.PlaneGeometry(9.6, 15.6); g.rotateX(-PI / 2); g.translate(0, 0, 0.4); const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.visible = false;
  // `list`: for each wheel a line of [x, z, distance rolled].
  return { mesh, u, tracks(list) { u.uOn.value = list ? 1 : 0; if (list) list.forEach((l, w) => { for (let i = 0; i < TR / 2; i++) { const p = l[i]; u.uTr.value[(w * TR) / 2 + i].set(p?.[0] ?? 0, p?.[1] ?? 0, p?.[2] ?? 0, p ? 1 : 0); } }); }, points: TR / 2 };
}

export function drops(n = 44) {
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), goo({ color: GREEN, glow: 0.1 }), n), M = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = false; let i = 0;
  // Blobs whose middle is near the floor lie flat on it.
  return { mesh, clear() { i = 0; }, put(x, y, z, r, long = 1) { if (i >= n || r < 0.004) return; const f = min(1, max(0.22, y / r)); y = max(y, r * 0.22); const w = 1 / Math.sqrt(long); mesh.setMatrixAt(i++, M.compose(p.set(x, max(y, r * f * 0.98 * (f < 1 ? 1 : 0)), z), q, s.set((r * w) / Math.sqrt(f), r * long * f, (r * w) / Math.sqrt(f)))); }, done() { mesh.count = i; mesh.visible = i > 0; mesh.instanceMatrix.needsUpdate = true; } };
}
