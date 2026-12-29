// Everything green and wet about the roller, plus the sponge it comes out of. All by formula, all pure functions of what they are told.
//   sponge()  -> { mesh, set({ spin, floor, swell, twist, wet, squash }) }   a drum round x that flattens on the floor, wrings like a towel, soaks from below
//   road()    -> { mesh, u, tracks(list) }      paint on the floor: one straight strip, a flaw, true wheel tracks through it, a splat, prints beside it
//   drops(n)  -> { mesh, flat, clear(), put(x, y, z, r, long), done() }                blobs of slime, in the air and on the floor, two draws
import * as T from 'three';
import { sponge as spongeSkin, goo } from '../../kit/stuff.js';
import { gridNormals } from './grid.js';
const { sin, cos, PI, max, min, hypot, abs } = Math;
export const DRUM = { r: 1.15, half: 1.5 },
  GREEN = '#6fd60e';
const rnd = (n) => {
  const v = sin(n * 127.1 + 11.3) * 43758.5453;
  return v - Math.floor(v);
};

export function sponge() {
  const R = DRUM.r,
    H = DRUM.half,
    N = 60,
    prof = [
      [-H, 0.6],
      [-H, 0.97],
      [-H + 0.04, 1.08],
      [-H + 0.13, R],
    ];
  for (let i = 1; i < 16; i++) prof.push([-H + 0.13 + ((2 * H - 0.26) * i) / 16, R]);
  prof.push([H - 0.13, R], [H - 0.04, 1.08], [H, 0.97], [H, 0.6]);
  const M = prof.length,
    n = N * M,
    P = new Float32Array(n * 3),
    rest = new Float32Array(n * 3),
    A = new Float32Array(n),
    Q = new Float32Array(n),
    I = [];
  // Big pores, really pressed into the skin: [x, angle, radius].
  const holes = Array.from({ length: 46 }, (_, i) => [
    (((i * 0.618034) % 1) * 2 - 1) * (H - 0.1),
    i * 2.39996 + rnd(i) * 0.7,
    0.12 + 0.13 * rnd(i + 50),
  ]);
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const k = i * M + j,
        a = (i / N) * 2 * PI,
        [x, r] = prof[j];
      let d = 0;
      if (r > 1)
        for (const [hx, ha, hr] of holes) {
          let q = a - (ha % (2 * PI));
          q -= Math.round(q / (2 * PI)) * 2 * PI;
          const e = hypot(x - hx, q * R) / hr;
          if (e < 1.25) d = max(d, 1 - Math.max(0, (e - 0.45) / 0.8));
        }
      A[k] = a;
      Q[k] = r * (1 + 0.012 * (rnd(k) - 0.5)) - 0.13 * d;
      rest.set([x, cos(a) * r, sin(a) * r], k * 3);
      const c = ((i + 1) % N) * M + j;
      if (j < M - 1) I.push(k, c, k + 1, c, c + 1, k + 1);
    }
  const g = new T.BufferGeometry();
  g.setIndex(I);
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('rest', new T.BufferAttribute(rest, 3));
  // The skin: the kit's sponge with soft pores. Their relief comes from the direction to the middle of each pore, not from differences between pixels (those end in square steps),
  // and looks at 8 cells instead of 27: a pore is narrower than half a cell. The big pores are measured per pixel too, the grid of corners is too coarse for a round border.
  const mesh = spongeSkin(g),
    m = mesh.material,
    old = m.onBeforeCompile,
    U = {
      uWet: { value: -1.2 },
      uHole: { value: holes.map(([x, a, r]) => new T.Vector4(x, cos(a) * R, sin(a) * R, r)) },
    };
  const swap = (text, a, b) => {
    if (!text.includes(a)) throw Error('roller sponge: the kit has changed near ' + a.slice(0, 40));
    return text.replace(a, b);
  };
  m.onBeforeCompile = (s) => {
    old(s);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 rest;varying float vH;')
      .replace('vP=position;', `vP=rest;vH=position.y/${R.toFixed(2)};`);
    let f = s.fragmentShader.replace(
      '#include <common>',
      '#include <common>\nvarying float vH;uniform float uWet;uniform vec4 uHole[46];',
    );
    const from = f.indexOf('float a=cell(p*3.1)'),
      to = f.indexOf('gRough=.9;', from);
    if (from < 0 || to < 0) throw Error('roller sponge: the kit has changed');
    f =
      f.slice(0, from) +
      `float px=length(fwidth(p)),f=fb(p*24.);vec4 A=pore(p*3.1),B=pore(p*7.3+4.);vec2 hi=min(vec2(.40,.41)+px*vec2(1.5,3.6),.49),lo=vec2(.19,.13);
      vec2 k=clamp((hi-vec2(A.w,B.w))/(hi-lo),0.,1.),so=k*k*(3.-2.*k)*vec2(1.,.62*(1.-smoothstep(.02,.09,px)));vec2 sl=6.*k*(1.-k)/(hi-lo);float ho=max(so.x,so.y);
      gG=so.x>so.y?A.xyz*sl.x*3.1:B.xyz*sl.y*7.3*.45;float pit=0.;for(int i=0;i<46;i++)pit=max(pit,1.36-distance(p,uHole[i].xyz)/uHole[i].w);pit=smoothstep(.0,.95,pit+.16*(f-.5));diffuseColor.rgb*=mix(1.05+.3*f-.15,.3,ho);` +
      f.slice(to);
    f = swap(
      f,
      'float gRough,gHigh,gA;',
      `vec3 gG;vec4 pore(vec3 p){vec3 i=floor(p),f=fract(p),s=step(.5,f)-1.,n=vec3(0.);float a=9.;for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){vec3 g=vec3(x,y,z)+s,o=f-g-vec3(h3(i+g),h3(i+g+7.3),h3(i+g+3.9));float d=dot(o,o);if(d<a){a=d;n=o;}}a=sqrt(a);return vec4(n/max(a,1e-4),a);}
      vec3 rise(vec3 n,vec3 v,float hx,float hy,float k){vec3 X=dFdx(v),Y=dFdy(v),a=cross(Y,n),b=cross(n,X);float d=dot(X,a);vec3 g=sign(d)*(hx*a+hy*b);return normalize(abs(d)*n-k*g);}\nfloat gRough,gHigh,gA;`,
    );
    f = swap(
      f,
      'normal=lift(normal,-vViewPosition,gHigh,0.0900);',
      'normal=rise(normal,-vViewPosition,dot(gG,dFdx(vP)),dot(gG,dFdy(vP)),.05);',
    );
    s.fragmentShader = swap(
      f,
      'diffuseColor.a=gA;}',
      `diffuseColor.rgb*=1.-.6*pit;float wl=uWet+.34*(fb(p*2.3)-.5)+.12*sin(p.x*7.);float wet=smoothstep(.07,-.07,vH-wl),rimw=smoothstep(.16,.0,abs(vH-wl))*.5*(1.-wet);float lum=dot(diffuseColor.rgb,vec3(.5,.45,.1));
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*rimw),vec3(.085,.36,.006)*(.35+1.5*lum),wet);gRough=mix(gRough,.42,wet);gG*=1.-.55*wet;gGlow+=vec3(.05,.17,.0)*wet*.35*lum;diffuseColor.a=gA;}`,
    );
  };
  m.customProgramCacheKey = () => 'roller-sponge';
  // `floor`: how far below its axle the floor is. What does not fit under there goes out at the front and the back.
  // pose() and tick() both ask, mostly for the same shape: then nothing is done. Angles come from tables, only the 22 rings of the drum need a sine of their own.
  const ring = (k) => Float64Array.from({ length: N }, (_, i) => k((i / N) * 2 * PI)),
    C1 = ring(cos),
    S1 = ring(sin),
    S7 = ring((a) => sin(a * 7)),
    C3 = ring((a) => cos(a * 3)),
    S3 = ring((a) => sin(a * 3)),
    was = new Float64Array(7).fill(NaN),
    now = new Float64Array(7),
    at = g.attributes.position,
    nor = g.attributes.normal;
  const set = ({ spin = 0, floor = 9, swell = 0, twist = 0, wet = -1.2, t = 0, shiver = 0, slope = 0 }) => {
    U.uWet.value = wet;
    now[0] = spin;
    now[1] = floor;
    now[2] = swell;
    now[3] = twist;
    now[4] = shiver;
    now[5] = slope;
    now[6] = shiver ? t : 0;
    let same = true;
    for (let i = 0; i < 7; i++) {
      if (now[i] !== was[i]) same = false;
      was[i] = now[i];
    }
    if (same) return;
    const tw = min(1, abs(twist) / 2.4),
      fold = tw * 0.07,
      bulge = 0.35 * max(0, 1.15 - floor / R);
    for (let j = 0; j < M; j++) {
      const u = prof[j][0] / H,
        waist = 1 - 0.34 * tw * (1 - u * u) ** 0.7,
        fat = 1 + swell * (0.55 + 0.45 * (1 - u * u)),
        x = prof[j][0] * (1 + swell * 0.04 - 0.05 * tw),
        k0 = waist * fat,
        b = spin + twist * u * 0.5,
        cb = cos(b),
        sb = sin(b),
        h = shiver * 0.02,
        w = t * 60 + u * 4,
        cw = h ? h * cos(w) : 0,
        sw = h ? h * sin(w) : 0,
        fl = -floor - x * slope;
      for (let i = 0, k = j; i < N; i++, k += M) {
        const r = Q[k] * k0 * (1 + fold * S7[i] + S3[i] * cw + C3[i] * sw);
        let y = (C1[i] * cb - S1[i] * sb) * r,
          z = (S1[i] * cb + C1[i] * sb) * r;
        const d = fl - y;
        if (d > 0) {
          y = fl;
          z += (z >= 0 ? 0.5 : -0.5) * d * min(1, abs(z) * 3);
        } else if (bulge) z *= 1 + bulge * max(0, 1 - (y - fl) / 0.8);
        P[k * 3] = x;
        P[k * 3 + 1] = y;
        P[k * 3 + 2] = z;
      }
    }
    gridNormals(P, nor.array, N, M, M, 1, true);
    at.needsUpdate = nor.needsUpdate = true;
  };
  set({});
  g.computeBoundingSphere();
  return { mesh, set };
}

const TR = 60; // points of both wheels' tracks
export function road() {
  const u = {
    uRect: { value: new T.Vector4(0, 0, 1.5, 0) },
    uWave: { value: new T.Vector4(0, 0, 0, 0) },
    uFlaw: { value: new T.Vector4(0, 0, 0, 0) },
    uSplat: { value: new T.Vector4(0, 0, 0, 0) },
    uTr: { value: Array.from({ length: TR }, () => new T.Vector4()) },
    uOn: { value: 0 },
    uDab: { value: new T.Vector4(0, 0, 0, 0) },
    uDry: { value: 0 },
  };
  const m = new T.MeshPhysicalMaterial({
    color: GREEN,
    roughness: 0.6,
    specularIntensity: 0.25,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    envMapIntensity: 0.4,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vR;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vR;uniform vec4 uRect,uWave,uFlaw,uSplat,uDab;uniform vec4 uTr[${TR}];uniform float uOn,uDry;float gH;
float h2(vec2 p){p=fract(p*vec2(.3183,.3678)+.13);p*=17.;return fract(p.x*p.y*(p.x+p.y)*3.1);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float blob(vec2 p,vec3 c,float k){if(c.z<=.001)return 0.;vec2 q=p-c.xy;float a=atan(q.y,q.x),r=c.z*(1.+k*(.22*sin(a*5.+c.x)+.16*sin(a*9.+1.7)+.1*sin(a*13.)));float e=clamp((r-length(q))/.2,0.,1.);return sqrt(max(0.,1.-(1.-e)*(1.-e)));}
float paintH(vec2 p){
  // The strip. uRect: z from, z to, half its width, how much of it is there. uWave: how crooked, where the wave stands, how far the ends fade.
  float c=uWave.x*(sin((p.y-uWave.y)*uWave.w)+.35*sin((p.y-uWave.y)*uWave.w*2.+1.)),hw=uRect.z*(1.+uWave.x*.14*sin((p.y-uWave.y)*uWave.w+2.));vec2 qd=vec2(hw-abs(p.x-c),min(p.y-uRect.x,uRect.y-p.y)-.02);float d=min(qd.x,qd.y);if(max(qd.x,qd.y)<.42)d=.42-length(.42-qd);
  float rd=clamp(d/.24,0.,1.);float h=sqrt(max(0.,1.-(1.-rd)*(1.-rd)))*(1.+.3*smoothstep(.55,.2,d))*uRect.w;h+=.07*(n2(vec2(p.x*5.,p.y*.6))-.5)*h;
  if(uFlaw.z>.0){float q=length(p-uFlaw.xy);h*=smoothstep(uFlaw.z*.72,uFlaw.z,q);h+=.35*smoothstep(.09,.0,abs(q-uFlaw.z-.05))*uFlaw.w;}
  h=max(h,blob(p,uDab.xyz,.25)*uDab.w);
  if(uOn>.5){
    for(int w=0;w<2;w++){float b=9.,along=0.,side=0.;for(int i=0;i<${TR / 2 - 1};i++){vec4 A=uTr[w*${TR / 2}+i],B=uTr[w*${TR / 2}+i+1];if(B.w<.5)break;vec2 e=B.xy-A.xy,q=p-A.xy;float L=max(dot(e,e),1e-5),k=clamp(dot(q,e)/L,0.,1.);float s=length(q-e*k);if(s<b){b=s;along=mix(A.z,B.z,k);side=q.x*e.y-q.y*e.x;}}
      float in_=smoothstep(.50,.36,b),lug=smoothstep(.15,.03,length(max(abs(vec2(mod(along+(side>0.?0.:.349),.698)-.349,b-.23))-vec2(.07,.09),0.))),on=step(.12,h);float ridge=smoothstep(.13,.02,abs(b-.52))*on;
      h=mix(h+ridge*.75,mix(lug*.30*smoothstep(7.5,2.,along),.10+.20*lug,on),in_);}
  }
  h=max(h,blob(p,uSplat.xyz,.55)*uSplat.w*1.15);
  return h-uDry*1.5*(.6+.8*n2(p*1.3));}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>\ngH=paintH(vR);if(gH<.01)discard;{float k=smoothstep(.0,.8,gH);diffuseColor.rgb=mix(vec3(.018,.10,.001),vec3(.052,.27,.001),k)*(.9+.2*n2(vR*1.7));diffuseColor.a=smoothstep(.01,.34,gH)*(1.-smoothstep(uWave.z-1.8,uWave.z,abs(vR.y)));}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.25;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n{const float e=.03;float a=paintH(vR+vec2(e,0.))-gH,b=paintH(vR+vec2(0.,e))-gH;vec3 nw=normalize(vec3(-a*.2/e,1.,-b*.2/e));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);\nfloat wv=n2(vR*vec2(2.6,1.1)+3.);totalEmissiveRadiance+=vec3(.55,.85,.3)*(.75*smoothstep(.86,.97,dot(nw,normalize(vec3(.55,.75,.45))))+.22*smoothstep(.74,.8,wv)*smoothstep(.8,1.,gH))*diffuseColor.a;}',
      );
  };
  m.customProgramCacheKey = () => 'roller-road';
  const g = new T.PlaneGeometry(9.6, 15.6);
  g.rotateX(-PI / 2);
  g.translate(0, 0, 0.4);
  const mesh = new T.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.visible = false;
  // `list`: for each wheel a line of [x, z, distance rolled].
  return {
    mesh,
    u,
    tracks(list) {
      u.uOn.value = list ? 1 : 0;
      if (list)
        list.forEach((l, w) => {
          for (let i = 0; i < TR / 2; i++) {
            const p = l[i];
            u.uTr.value[(w * TR) / 2 + i].set(p?.[0] ?? 0, p?.[1] ?? 0, p?.[2] ?? 0, p ? 1 : 0);
          }
        });
    },
    points: TR / 2,
  };
}

// A blob in the air has 32 triangles; one that lies on the floor is a round dome of 36 without the underside nobody sees.
function dome(n = 12) {
  const P = [],
    I = [],
    ring = [
      [0.97, -0.9],
      [0.9, 0.45],
    ];
  for (const [r, y] of ring)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI;
      P.push(sin(a) * r, y, cos(a) * r);
    }
  P.push(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    I.push(i, j, n + i, j, n + j, n + i, n + i, n + j, 2 * n);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
export function drops(n = 98) {
  const skin = goo({ color: GREEN, glow: 0.1 }),
    make = (g) => {
      const m = new T.InstancedMesh(g, skin, n);
      m.frustumCulled = false;
      m.castShadow = true;
      m.receiveShadow = false;
      return m;
    };
  const mesh = make(new T.OctahedronGeometry(1, 1)),
    flat = make(dome()),
    M = new T.Matrix4(),
    q = new T.Quaternion(),
    p = new T.Vector3(),
    s = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    d = new T.Vector3();
  let i = 0,
    k = 0;
  // How far a blob of length `l` hangs down when it flies at a slant (c = how upright it is).
  const hang = (l, c) => Math.sqrt(l * l * c * c + (1 - c * c) / l);
  // `vel`: which way it flies, it is drawn out along that, but never so far that its tip goes through the floor. Blobs whose middle is near the floor lie flat on it.
  return {
    mesh,
    flat,
    clear() {
      i = k = 0;
    },
    put(x, y, z, r, long = 1, vx = 0, vy = 1, vz = 0) {
      if (i + k >= n || r < 0.004) return;
      const f = min(1, max(0.22, y / r));
      if (f < 1) {
        M.compose(p.set(x, r * f * 0.98, z), q.identity(), s.set(r / Math.sqrt(f), r * f * 0.98, r / Math.sqrt(f)));
        if (f < 0.6) flat.setMatrixAt(k++, M);
        else mesh.setMatrixAt(i++, M);
        return;
      }
      d.set(vx, vy, vz).normalize();
      if (hang(long, d.y) * r > y) {
        let a = 1,
          b = long;
        for (let e = 0; e < 8; e++) {
          const c = (a + b) / 2;
          if (hang(c, d.y) * r > y) b = c;
          else a = c;
        }
        long = a;
      }
      const w = r / Math.sqrt(long);
      mesh.setMatrixAt(i++, M.compose(p.set(x, y, z), q.setFromUnitVectors(up, d), s.set(w, r * long, w)));
    },
    done() {
      for (const [m, c] of [
        [mesh, i],
        [flat, k],
      ]) {
        m.count = c;
        m.visible = c > 0;
        m.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
