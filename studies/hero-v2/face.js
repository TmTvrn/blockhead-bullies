// His face: the brow plate, two eyes, their sockets and a mouth that opens into the head.
// Everything here is code. Node space of the head: y up, he faces +z, his left is +x.
//
// The brow and the lips are ordinary meshes in the common vinyl. They change shape on the
// processor, a few times a second at most, so any paint and any shadow follows them. The lead must
// use their `geometry` as it is: no copy, no merge (they carry `moves: true`).
// The mouth is a window in the skin: for every pixel a ray goes on into the head and meets
// teeth, tongue, cheeks or throat, so it has real depth without a hole in the skull.
import * as T from 'three';
import { edges } from '../hero/surface.js';
import { NOISE } from '../common/pbr.js';

const { sin, cos, abs, min, max, pow, sqrt, PI, asin } = Math;
const RAD = PI / 180;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
const f = (x) => Number(x).toFixed(5);

export const E = [1.0, 0.91, 0.98];
// A point on the head, by degrees around and up, lifted off the surface.
export function onHead(lon, lat, off = 0, v = new T.Vector3()) {
  const c = cos(lat * RAD);
  return v.set(sin(lon * RAD) * c * (E[0] + off), sin(lat * RAD) * (E[1] + off), cos(lon * RAD) * c * (E[2] + off));
}

// ---- brow
// Lower edge of the plate: a V traced off the sheet, then the outline of the eye down to the cheek.
const BROW = [[0, 0], [0.05, 0.035], [0.13, 0.142], [0.3, 0.31], [0.46, 0.43], [0.6, 0.502], [0.7, 0.53], [0.8, 0.545], [1.2, 0.55]];
const EYE = { lon: 34, lat: -8.5, w: 32, h: 32.5 };
// `mood`: 0 as on the sheet, 1 lifted in the middle (hurt, delight), -1 pressed down (rage).
function browEdge(lon, mood = 0) {
  const a = abs(lon);
  let lat = 0;
  for (let n = 0; n < 4; n++) {
    const x = 1.03 * sin(min(a, 90) * RAD) * cos(lat * RAD),
      i = max(1, BROW.findIndex((q) => q[0] >= x)),
      [x0, y0] = BROW[i - 1],
      [x1, y1] = BROW[i];
    lat = asin((y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) - 0.275) / 0.95) / RAD;
  }
  // The two halves are pressed apart a little at the seam, so each has its own round tip.
  lat += 1.3 * Math.exp(-((a / 1.3) ** 2));
  if (mood > 0) lat = mix(lat, 15 + 9 * ease(4, 34, a) - 3 * ease(40, 62, a), mood);
  if (mood < 0) lat += mood * (3 + 5.5 * ease(6, 30, a));
  const e = (a - EYE.lon) / (EYE.w + 0.8),
    rim = EYE.lat + (EYE.h + 0.8) * (abs(e) < 1 ? sqrt(1 - e * e) : 0) - 26 * ease(EYE.lon + EYE.w - 1, EYE.lon + EYE.w + 9, a);
  return a < EYE.lon ? lat : min(lat, rim + 1.5 * mood * (mood > 0));
}
const SPAN = 91;
// Columns: close together at the seam, at the outer corner of the eye and at the side edge.
const HALF = [0, 0.3, 0.6, 0.95, 1.4, 2, 3, 4.5, 6.5, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 47.5, 50, 52.5, 55, 57.5, 60, 62.5, 65, 69, 74, 80, 86, 88.5, 90, 91];
const COLS = [...HALF.slice(1).reverse().map((x) => -x), ...HALF];
// The lower edge in section: up from behind, round the fat lip, then down to the plate.
const LIP = [[2.6, -0.014], [1.0, 0.004], [0.2, 0.026], [0, 0.048], [0.35, 0.068], [1.3, 0.084], [2.8, 0.09], [4.6, 0.085], [6.8, 0.0745], [9.6, 0.066]];
const ROWS = LIP.length + 12;
function browShape(mood) {
  const pos = [], index = [], v = new T.Vector3(), nu = COLS.length;
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < nu; i++) {
      const lon = COLS[i], a = abs(lon), edge = browEdge(lon, mood),
        slope = (browEdge(a + 0.8, mood) - browEdge(max(0, a - 0.8), mood)) / 1.6 / max(0.6, cos(edge * RAD)),
        across = min(1.6, sqrt(1 + slope * slope));
      let lat, off;
      const last = LIP[LIP.length - 1];
      if (j < LIP.length) { lat = edge + LIP[j][0] * across; off = LIP[j][1]; }
      else {
        const t = (j - LIP.length + 1) / (ROWS - LIP.length), s = pow(t, 1.15), from = edge + last[0] * across;
        lat = from + (89 - from) * s;
        off = mix(last[1], 0.05, ease(0, 0.16, t)) - 0.026 * ease(0.1, 0.8, t);
      }
      // The lip is boldest over the outer half of the eye, where it ends in a small hook.
      off += 0.014 * (LIP[j]?.[1] > 0.04 ? 1 : 0) * ease(12, 36, a) * (1 - ease(48, 58, a));
      // The seam: a rounded groove between two softly raised shoulders.
      const x = sin(a * RAD) * cos(lat * RAD);
      if (j > 1) off += -0.05 * Math.exp(-((x / 0.0085) ** 2)) + 0.004 * Math.exp(-(((x - 0.03) / 0.014) ** 2));
      const side = ease(0, 3.2, SPAN - a), melt = ease(49, 63, a) * ease(26, -8, lat);
      off = off * side - 0.012 * (1 - side);
      off = off * (1 - melt) - 0.009 * melt;
      onHead(lon, lat, off, v);
      pos.push(v.x, v.y, v.z);
      if (i < nu - 1 && j < ROWS - 1) { const q = j * nu + i; index.push(q, q + 1, q + nu + 1, q, q + nu + 1, q + nu); }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function makeBrow() {
  const g = edges(browShape(0), 6, 18), up = browShape(1), down = browShape(-1),
    P = g.attributes.position, N = g.attributes.normal,
    P0 = P.array.slice(), N0 = N.array.slice(),
    D = [up, down].map((s) => [s.attributes.position.array.map((x, i) => x - P0[i]), s.attributes.normal.array.map((x, i) => x - N0[i])]),
    leftness = Float32Array.from({ length: P.count }, (_, i) => ease(-6, 6, COLS[i % COLS.length]));
  P.setUsage(T.DynamicDrawUsage); N.setUsage(T.DynamicDrawUsage);
  let wasL = 0, wasR = 0;
  return { geometry: g, set(L, R) {
    if (abs(L - wasL) + abs(R - wasR) < 1e-3) return;
    wasL = L; wasR = R;
    for (let i = 0; i < P.count; i++) {
      const w = mix(R, L, leftness[i]), [dp, dn] = D[w > 0 ? 0 : 1], k = abs(w);
      for (let c = i * 3; c < i * 3 + 3; c++) { P.array[c] = P0[c] + dp[c] * k; N.array[c] = N0[c] + dn[c] * k; }
    }
    P.needsUpdate = N.needsUpdate = true;
  } };
}

// ---- eyes
const EYE_GLSL = `
varying vec2 vQ;varying vec3 vPe,vSee,vUnder;
uniform vec2 uGaze,uLid,uGlint;uniform float uSide,uPupil,uGlow;uniform vec4 uMine;uniform vec3 uIris,uIrisDeep;uniform vec2 uBrow;
vec3 gEye;float gLid,gTurn,gWet;
float pane(vec2 w){vec2 a=abs(w);vec2 e=max(fwidth(w)*.7,vec2(.006));vec2 b=smoothstep(vec2(.235,.245)+e,vec2(.235,.245)-e,a);
  // Round corners, and a cross of thin bars.
  float r=length(max(a-vec2(.195,.205),0.));b.x*=smoothstep(.040+e.x,.040-e.x,r);vec2 c=smoothstep(vec2(.016,.018)-e*.5,vec2(.016,.018)+e*.5,a);return b.x*b.y*c.x*c.y;}
// Strands of the iris. a: direction, r: 0 at the pupil, 1 at the rim.
vec3 strands(vec2 a,float r,float w){
  float bend=n3(vec3(a*3.,r*1.5+2.))*.10;a=normalize(a+vec2(-a.y,a.x)*(bend-.05));
  float fine=1.-smoothstep(.012,.05,w);
  float big=n3(vec3(a*5.5,r*.7+3.)),mid=n3(vec3(a*17.,r*1.3)),thin=n3(vec3(a*39.,r*2.1+7.)),hair=n3(vec3(a*82.,r*2.6+4.));
  float lines=mid*.42+mix(.5,thin,.4+.6*fine)*.36+mix(.5,hair,fine)*.22;
  lines=smoothstep(.27,.75,lines);
  // Every strand starts and ends somewhere else.
  float inn=smoothstep(.0,.20+.42*n3(vec3(a*21.,9.)),r),out_=smoothstep(1.02,.80-.22*n3(vec3(a*26.,5.)),r);
  return vec3(lines,inn*out_,big);}
`;
function eyeMesh(d, U, brow0, browUp, browDown) {
  const pos = [], quad = [], under = [], index = [], R = 10, N = 44, v = new T.Vector3();
  for (let j = 0; j <= R; j++)
    for (let i = 0; i <= N; i++) {
      const r = 1 - pow(1 - j / R, 1.35), a = (i / N) * 2 * PI, x = r * cos(a), y = r * sin(a), lon = d * EYE.lon + x * EYE.w, lat = EYE.lat + y * EYE.h;
      onHead(lon, lat, j === R ? -0.012 : 0.006 + 0.04 * (1 - r ** 3), v);
      pos.push(v.x, v.y, v.z); quad.push(x, y);
      // How far below the brow's edge, in eye heights, for the three moods.
      under.push((brow0(lon) - lat) / EYE.h, (browUp(lon) - lat) / EYE.h, (browDown(lon) - lat) / EYE.h);
      if (j < R && i < N) { const q = j * (N + 1) + i; index.push(q, q + N + 1, q + N + 2, q, q + N + 2, q + 1); }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('quad', new T.Float32BufferAttribute(quad, 2));
  g.setAttribute('under', new T.Float32BufferAttribute(under, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const glint = { value: new T.Vector2() }, mine = { value: new T.Vector4(1.2, -1.2, 0.18, 0) }, brow = { value: new T.Vector2() },
    m = new T.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.05, envMapIntensity: 0.3 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGaze: U.gaze, uLid: U.lid, uGlint: glint, uSide: { value: d }, uMine: mine, uBrow: brow, uPupil: U.pupil, uGlow: U.glow, uIris: U.iris, uIrisDeep: U.irisDeep });
    s.vertexShader = 'attribute vec2 quad;attribute vec3 under;varying vec2 vQ;varying vec3 vPe,vSee,vUnder;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=quad;vUnder=under;vPe=position;vSee=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
    s.fragmentShader = NOISE + EYE_GLSL + 'uniform mat3 normalMatrix;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
        float r=length(vQ);vec2 g=vec2(-uSide*.297,.0)+uGaze;vec2 d=(vQ-g)/vec2(.69,.72);float q=length(d),px=max(fwidth(q),.002);
        vec3 out_=normalize(vPe/vec3(${E.map((x) => f(x * x)).join()})),U_=normalize(cross(vec3(0.,1.,0.),out_)),V_=cross(out_,U_),see=normalize(vSee);
        // The white: warm, rounder toward the rim, a touch of pink where it meets the lids.
        vec3 white=vec3(.862,.768,.768)*(1.-.30*smoothstep(.66,1.,r))*mix(1.,.93,smoothstep(.2,-.9,vQ.y));
        white=mix(white,white*vec3(1.,.80,.82),smoothstep(.80,1.,r)*.55);
        white*=1.-.20*smoothstep(1.16,1.0,q); // the iris sits in it, so it rests in a soft shade
        // Under the clear dome the iris is a shallow bowl, its pupil the deepest point.
        vec2 slide=vec2(dot(see,U_),dot(see,V_))/max(-dot(see,out_),.45);
        float bowl=smoothstep(1.,.45,q);vec2 d2=d+(slide-vec2(uSide*.02,0.))*.085*bowl;float q2=length(d2);
        float pu=.62*uPupil;vec2 way=d2/max(q2,1e-4);float along=clamp((q2-pu)/(1.-pu),0.,1.);
        vec3 st=strands(way,along,px/(1.-pu));
        float sun=smoothstep(.78,-.75,d.y);
        vec3 deep=mix(uIrisDeep*.40,uIrisDeep,.35+.65*st.x),lit=mix(uIris*.62,uIris*1.20+vec3(.05,.045,.05),st.x);
        vec3 iris=mix(deep,lit,.30+.70*st.y)*(.80+.40*st.z);
        // An inner ring round the pupil, and the dark ring at the rim.
        iris*=1.-.55*smoothstep(.16,.0,along);iris*=mix(1.,.24,smoothstep(.84,1.01,q));
        iris*=mix(vec3(.17,.12,.30),vec3(1.34,.36,1.45),sun);
        // Light that came in at the top gathers in the lower half of the bowl.
        float pool=exp(-pow(length((d2-vec2(.02,-.78))/vec2(.62,.22)),2.));iris+=uIris*vec3(1.,.55,1.)*pool*.42*(.55+.6*st.x);
        iris*=smoothstep(pu-px*1.2,pu+px*1.2+.012,q2);
        iris+=vec3(.010,.003,.014)*smoothstep(pu,.0,q2);
        float in1=1.-smoothstep(1.-px,1.+px*.5,q);
        vec3 c=mix(white,vec3(.012,.004,.010),1.-smoothstep(1.0+px*.3,1.034+px,q));c=mix(c,iris,in1);
        // The brow leans over the eye and keeps the light from it.
        float mood=uSide>0.?uBrow.x:uBrow.y,un=mix(vUnder.x,mood>0.?vUnder.y:vUnder.z,abs(mood));
        float shade=mix(.40,1.,smoothstep(-.02,.42,un))*mix(.72,1.,smoothstep(1.05,.35,vQ.y));c*=shade;
        gEye=iris*in1*sun*(.72+uGlow*1.6)*mix(.55,1.,shade);
        float hot=uGlow*in1*smoothstep(.5,.0,along)*step(pu,q2);gEye+=uIris*hot*.8;
        c=mix(c,vec3(.006),smoothstep(.948,.978,r));
        // The window in the wet dome.
        vec2 w=d-uGlint;w=vec2(w.x*.985-w.y*.10,w.y*.985+w.x*.13);w.x*=1.+.12*w.y;
        float lite=pane(w)*(1.-smoothstep(1.,1.05,q))*smoothstep(.0,.10,un);c=mix(c,vec3(1.),lite);gEye+=vec3(.75)*lite;
        vec2 w2=d-vec2(-uGlint.x*1.5,-uGlint.y*1.15);gEye+=vec3(.55,.28,.42)*smoothstep(.10,.02,length(w2))*.20*in1;
        // Tears gather along the lower lid: a thin wet line.
        float wetline=smoothstep(.026,.0,abs(r-.925))*smoothstep(-.35,-.85,vQ.y/max(r,.01));gEye+=vec3(.55,.50,.54)*wetline*.22*(1.-in1);
        // Lids: thick skins of the same vinyl, that slide over the dome and shade it.
        float up=min(uLid.x+.18*vQ.x*uSide,uMine.x+uMine.z*vQ.x*uSide)-.10*vQ.x*vQ.x,lo=max(uLid.y,uMine.y)+.10*vQ.x*vQ.x,pe=max(fwidth(vQ.y),.004);
        float over=vQ.y-up,below=lo-vQ.y;gLid=max(smoothstep(-pe,pe,over),smoothstep(-pe,pe,below));
        float dim=max(smoothstep(-.24,.0,over)*step(-1.,-up),smoothstep(-.10,.0,below)*.6);c*=1.-.72*dim;gEye*=1.-.6*dim;
        gTurn=smoothstep(.075,.0,over)*step(0.,over)-smoothstep(.075,.0,below)*step(0.,below);
        float ring=smoothstep(.93,.985,r);
        c=mix(c,vec3(.0125,.0115,.0155)*(1.-.8*smoothstep(.022,.0,min(abs(over),abs(below)))),gLid);c=mix(c,vec3(.003),ring*gLid);
        gEye*=1.-gLid;gWet=max(lite,0.);diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.36,gLid);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal-normalMatrix*V_*gTurn*gLid*1.1);')
      .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEye;')
      .replace('#include <opaque_fragment>', 'outgoingLight*=mix(1.,.55,smoothstep(.93,.985,r));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'hero2-eye';
  const o = new T.Mesh(g, m), a = (EYE.lon - 9.5) * RAD, mid = onHead(d * (EYE.lon - 9.5), EYE.lat, 0), x = new T.Vector3(cos(a), 0, -d * sin(a));
  o.name = 'eye';
  o.receiveShadow = true;
  return { mesh: o, side: d, glint, mine, brow, mid, x, y: new T.Vector3().crossVectors(mid.clone().normalize(), x) };
}
// The socket: a thin round rim that the eye sits in.
const RIM = [[0.955, -0.012], [0.968, 0.012], [0.985, 0.023], [1.005, 0.0265], [1.03, 0.022], [1.062, 0.008], [1.1, -0.01]];
function socketRim(d) {
  const N = 56, K = RIM.length, pos = [], index = [], v = new T.Vector3();
  for (let j = 0; j < K; j++)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * PI;
      onHead(d * EYE.lon + RIM[j][0] * cos(a) * EYE.w, EYE.lat + RIM[j][0] * sin(a) * EYE.h, RIM[j][1], v);
      pos.push(v.x, v.y, v.z);
      if (j < K - 1) { const q = j * N + i, p = j * N + ((i + 1) % N); index.push(q, q + N, p + N, q, p + N, p); }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return edges(g, 8, 26);
}

// ---- mouth
// The skin around the mouth, flattened: x as seen from the front, h along the skin. Both in rig units.
const M = { x: 0.043, lat: -47, k: 0.0166 };
const onSkin = (x, h, off, v) => { const lat = M.lat + h / M.k; return onHead(asin(clamp((x + M.x) / cos(lat * RAD), -1, 1)) / RAD, lat, off, v); };
// The outline is two curves over u = -1..1 (his right to his left), the same in the shader below:
// base = y0 + curl*|u|^1.7, top = base + up*P, bottom = base - down*P, P = (1-|u|^n)^k.
const shape = { w: 0.2, cl: 0.08, cr: 0.07, y0: 0.06, up: 0, down: 0.2, n: 2.4, k: 0.66 };
const base = (u) => shape.y0 + (u > 0 ? shape.cl : shape.cr) * pow(abs(u), 1.7);
const swell = (u) => pow(max(0, 1 - pow(min(1, abs(u)), shape.n)), shape.k);
// The lips in section: outward from the opening, and height over the skin.
const ROLL = [[-0.010, -0.03], [-0.004, -0.004], [0.002, 0.012], [0.010, 0.0215], [0.020, 0.0235], [0.031, 0.018], [0.043, 0.0095], [0.058, 0.0035], [0.078, 0.0005], [0.105, -0.012]];
const AROUND = 72, NU = 30, NV = 8;
function makeLips() {
  const K = ROLL.length, count = AROUND * K, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), index = [],
    X = new Float32Array(AROUND), H = new Float32Array(AROUND), v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3();
  for (let j = 0; j < K - 1; j++) for (let i = 0; i < AROUND; i++) { const p = (i + 1) % AROUND, q = j * AROUND; index.push(q + i, q + AROUND + i, q + AROUND + p, q + i, q + AROUND + p, q + p); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage));
  g.setIndex(index);
  const fill = (dimple) => {
    for (let i = 0; i < AROUND; i++) {
      const t = (i / AROUND) * 2 * PI, u = cos(t), P = swell(u);
      X[i] = u * shape.w;
      H[i] = base(u) + (t < PI ? shape.up * P : -shape.down * P);
    }
    for (let i = 0; i < AROUND; i++) {
      const p = (i + 1) % AROUND, q = (i + AROUND - 1) % AROUND, p2 = (i + 2) % AROUND, q2 = (i + AROUND - 2) % AROUND;
      let dx = X[p] - X[q] + 0.5 * (X[p2] - X[q2]), dy = H[p] - H[q] + 0.5 * (H[p2] - H[q2]), l = Math.hypot(dx, dy) || 1;
      const t = (i / AROUND) * 2 * PI;
      // A shut mouth has no inside, so there the direction comes from the angle.
      let nx = dy / l, ny = -dx / l;
      if (l < 1e-5) { nx = cos(t); ny = sin(t); }
      for (let j = 0; j < K; j++) {
        const [e, up] = ROLL[j],
          // Beside each corner the cheek puffs up: the fold between it and the lip is the dimple.
          cl = pow(max(0, cos(t)), 5) * dimple[0], cr = pow(max(0, -cos(t)), 5) * dimple[1], c = cl + cr,
          puff = j === 6 ? -0.007 : j === 7 ? 0.0145 : j === 8 ? 0.013 : 0;
        onSkin(X[i] + nx * e * (1 + 0.15 * c), H[i] + ny * e, up + puff * c, v).toArray(pos, (j * AROUND + i) * 3);
      }
    }
    for (let j = 0; j < K; j++)
      for (let i = 0; i < AROUND; i++) {
        const at = (jj, ii, o) => o.fromArray(pos, (jj * AROUND + ((ii + AROUND) % AROUND)) * 3);
        at(j, i + 1, a).sub(at(j, i - 1, v));
        at(min(K - 1, j + 1), i, b).sub(at(max(0, j - 1), i, v));
        n.crossVectors(b, a).normalize().toArray(nor, (j * AROUND + i) * 3);
      }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  return { geometry: g, fill };
}
const MOUTH_GLSL = `
varying vec3 vPm,vSee;varying vec2 vF;
uniform mat3 normalMatrix;uniform vec4 uM1,uM2,uM3;uniform vec3 uTongue;
float baseAt(float u){return uM1.w+(u>0.?uM1.y:uM1.z)*pow(abs(u),1.7);}
float swellAt(float u){return pow(max(0.,1.-pow(min(1.,abs(u)),uM2.z)),uM2.w);}
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float smin(float a,float b,float k){return -smax(-a,-b,k);}
// x: skin and gum, y: teeth, z: tongue. q.z runs into the head. grit: teeth on teeth.
vec3 inside(vec3 q){
  float u=q.x/uM1.x,b=baseAt(clamp(u,-1.05,1.05)),P=swellAt(u),top=b+uM2.x*P,bot=b-uM2.y*P,H=uM2.x+uM2.y,ax=abs(u);
  float in_=min(top-q.y,q.y-bot)*.8;in_=min(in_,(uM1.x-abs(q.x))*.9);
  // The rim of the hole is as thick as his vinyl; behind it the cheeks open up.
  float skin=smax(-in_,-.040-q.z*1.,.030)*-1.;skin=-smax(-in_-.0,-(q.z+.045),.02)*-1.;
  vec3 o=q-vec3(0.,uM1.w+(uM2.x-uM2.y)*.5+.02,-.04),R=vec3(uM1.x+.035,H*.5+.045,.25);float cave=(1.-length(o/R))*min(min(R.x,R.y),R.z);
  float walls=min(skin,cave);
  // Upper teeth: one clean bent band with a rounded lower edge. It thins out toward the corners.
  float bend=-.030-.055*u*u-.02*smoothstep(.6,1.,ax),grit=uM3.x;
  float th=mix(uM3.y*(1.-.30*u*u),H*.52,grit),gap=mix(0.,.0055,grit);
  float mid=top-th;vec2 t=vec2(q.y-(mid+.05+gap),q.z-(bend-.014));
  float up=length(max(abs(t)-vec2(.05-.011,.014-.010),0.))-.011;
  // With clenched teeth the single teeth show.
  float each=abs(fract(q.x/.066+.5)-.5)*.066,cut=grit*.0065*exp(-pow(each/.0045,2.));up+=cut;
  vec2 l=vec2(q.y-(mid-.05-gap*.4),q.z-(bend-.020));float low=length(max(abs(l)-vec2(.05-.011,.014-.010),0.))-.011+cut;
  float teeth=min(up,low+(1.-grit)*.5);teeth=max(teeth,(ax-1.02)*uM1.x);
  // The tongue: a fat wet cushion with a groove, its tip against the lower lip.
  float ty=uM1.w-uM2.y+H*(.18+.34*uM3.z);vec3 k=q-vec3(uM3.w*uM1.x,ty,-.125);k.y+=k.x*k.x*1.2-.55*k.z*k.z;
  vec3 rk=vec3(uM1.x*.80,max(H*.36,.03),.105);float tongue=(length(k/rk)-1.)*min(rk.y,.085)*.9;
  tongue+=.011*exp(-pow((k.x+.10*k.y)/.016,2.))*smoothstep(-.6,.5,k.y/rk.y+k.z/rk.z);
  return vec3(walls,teeth,tongue+grit*.05);}
`;
function mouthMesh(U) {
  const count = (NU + 1) * (NV + 1), pos = new Float32Array(count * 3), flat = new Float32Array(count * 2), nor = new Float32Array(count * 3), index = [], v = new T.Vector3();
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const q = j * (NU + 1) + i; index.push(q, q + 1, q + NU + 2, q, q + NU + 2, q + NU + 1); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('flat_', new T.BufferAttribute(flat, 2).setUsage(T.DynamicDrawUsage));
  g.setIndex(index);
  g.boundingSphere = new T.Sphere(new T.Vector3(0, -0.6, 0.7), 0.7);
  const m = new T.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.75, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uM1: U.m1, uM2: U.m2, uM3: U.m3, uTongue: U.tongue });
    s.vertexShader = 'attribute vec2 flat_;varying vec2 vF;varying vec3 vPm,vSee;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=flat_;vPm=position;vSee=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
    s.fragmentShader = NOISE + MOUTH_GLSL + 'vec3 gHit,gGlowM;float gOcc,gCoat,gRou;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 out_=normalize(vPm/vec3(${E.map((x) => f(x * x)).join()})),U_=normalize(cross(vec3(0.,1.,0.),out_)),V_=cross(out_,U_),see=normalize(vSee);
        vec3 dir=vec3(dot(see,U_),dot(see,V_),min(dot(see,out_),-.12));dir=normalize(dir);
        vec2 dx=dFdx(vF),dy=dFdy(vF);vec3 col=vec3(0.),nn=vec3(0.);float occ=0.,wet=0.,rou=0.;
        // Four rays a pixel, so that teeth and tongue keep smooth edges from afar.
        for(int s_=0;s_<4;s_++){vec2 j_=s_==0?vec2(.125,.375):s_==1?vec2(.375,-.125):s_==2?vec2(-.125,-.375):vec2(-.375,.125);
          vec3 q=vec3(vF+dx*j_.x+dy*j_.y,0.);vec3 h=vec3(1.);for(int i=0;i<26;i++){h=inside(q);float st=min(min(h.x,h.y),h.z);if(st<.0006)break;q+=dir*max(st*.78,.0006);}
          vec2 e=vec2(.0025,0.);float which=h.y<min(h.x,h.z)?1.:h.z<h.x?2.:0.;
          vec3 hx=inside(q+e.xyy),hy=inside(q+e.yxy),hz=inside(q+e.yyx);
          vec3 n=which==1.?vec3(hx.y,hy.y,hz.y)-h.y:which==2.?vec3(hx.z,hy.z,hz.z)-h.z:vec3(hx.x,hy.x,hz.x)-h.x;n=normalize(n+vec3(0.,0.,1e-5));
          float u=q.x/uM1.x,b=baseAt(clamp(u,-1.,1.)),P=swellAt(u),top=b+uM2.x*P,bot=b-uM2.y*P,lip=min(top-q.y,q.y-bot);
          float far_=smoothstep(-.02,-.24,q.z),o_=1.;vec3 c;float wt=1.,rg=.25;
          if(which==1.){c=vec3(.90,.84,.80);
            // Gum shade at the root, light on the rounded edge, darker toward the corners.
            c*=mix(vec3(.62,.36,.38),vec3(1.),smoothstep(.0,.034,top-q.y));c*=1.-.45*smoothstep(.62,1.,abs(u));o_=mix(.55,1.,smoothstep(.0,.03,lip));rg=.16;}
          else if(which==2.){float hgt=clamp((q.y-bot)/max(uM2.x+uM2.y,.02),0.,1.);
            c=uTongue*mix(1.12,.72,hgt);c=mix(c,uTongue*vec3(1.1,1.5,1.3),.25*smoothstep(-.10,-.03,q.z));
            float bud=n3(vec3(q.xy*150.,q.z*150.));c*=.93+.14*bud;
            o_=mix(.42,1.,smoothstep(.0,.045,h.y))*mix(.38,1.,smoothstep(.0,.040,lip))*mix(1.,.30,smoothstep(-.06,-.19,q.z));rg=.30;}
          else {float vin=smoothstep(-.040,-.026,q.z);c=mix(vec3(.42,.018,.060),vec3(.050,.001,.010),far_);
            c=mix(c,vec3(.020,.012,.018),vin);wt=1.-.4*vin;rg=mix(.4,.36,vin);
            // The tongue throws a little pink on the cheeks round it.
            c+=vec3(.16,.012,.03)*smoothstep(.07,.0,h.z)*(1.-vin);o_=mix(1.,.22,far_)*mix(.5,1.,smoothstep(.0,.05,h.y))*mix(1.,.5,vin);}
          col+=c;nn+=n;occ+=o_;wet+=wt;rou+=rg;}
        col*=.25;occ*=.25;gCoat=wet*.25;gRou=rou*.25;gOcc=occ;nn=normalize(nn);
        gHit=normalize(U_*nn.x+V_*nn.y+out_*nn.z);
        diffuseColor.rgb=col*occ;gGlowM=col*occ*uM3b.x;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRou;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normalMatrix*gHit);')
      .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlowM;')
      .replace('#include <opaque_fragment>', '{vec3 own=totalEmissiveRadiance+totalDiffuse;outgoingLight=own+max(outgoingLight-own,0.)*gOcc*gCoat;}\n#include <opaque_fragment>');
    s.uniforms.uM3b = U.m3b;
    s.fragmentShader = 'uniform vec2 uM3b;\n' + s.fragmentShader;
  };
  m.customProgramCacheKey = () => 'hero2-mouth';
  const o = new T.Mesh(g, m);
  o.name = 'mouth';
  o.receiveShadow = false;
  return { mesh: o, fill() {
    for (let j = 0; j <= NV; j++)
      for (let i = 0; i <= NU; i++) {
        const u = -cos((i / NU) * PI), P = swell(u), c = base(u), h = mix(c - shape.down * P - 0.004, c + shape.up * P + 0.004, j / NV), x = u * (shape.w + 0.003), q = j * (NU + 1) + i;
        onSkin(x, h, 0.003, v).toArray(pos, q * 3);
        v.set(v.x / E[0] ** 2, v.y / E[1] ** 2, v.z / E[2] ** 2).normalize().toArray(nor, q * 3);
        flat[q * 2] = x; flat[q * 2 + 1] = h;
      }
    for (const k of ['position', 'normal', 'flat_']) g.attributes[k].needsUpdate = true;
  } };
}

// ---- moods
// Mouth: open 0..1, wide 0..1, curlL and curlR -1..1 (his left, his right corner), grit 0..1, round 0..1 (an "o").
// Lids: upper edge 1.2 open .. -0.6 shut, lower edge -1.2 .. 0.3. Brow: 1 lifted, 0 sheet, -1 pressed down.
const KEYS = ['open', 'wide', 'curlL', 'curlR', 'grit', 'round', 'tongue', 'upL', 'upR', 'loL', 'loR', 'tilt', 'browL', 'browR', 'pupil', 'glow'];
const REST_ = { open: 0.5, wide: 0.5, curlL: 0.62, curlR: 0.5, grit: 0, round: 0, tongue: 0.5, upL: 1.2, upR: 1.2, loL: -1.2, loR: -1.2, tilt: 0.18, browL: 0, browR: 0, pupil: 1, glow: 0 };
export const MOODS = {
  cocky: {},
  determined: { open: 0.12, wide: 0.42, curlL: 0.42, curlR: 0.02, tongue: 0.1, browL: -0.45, browR: -0.45, loL: -0.86, loR: -0.86, pupil: 0.92 },
  rage: { open: 0.46, wide: 0.86, curlL: -0.10, curlR: -0.10, grit: 1, tongue: 0, browL: -1, browR: -1, loL: -0.72, loR: -0.72, pupil: 0.66, glow: 0.5 },
  shout: { open: 1, wide: 0.72, curlL: 0.12, curlR: 0.06, round: 0.42, tongue: 0.42, browL: -0.7, browR: -0.7, pupil: 0.8, glow: 0.15 },
  hurt: { open: 0.34, wide: 0.66, curlL: -0.5, curlR: -0.62, grit: 0.9, browL: 0.8, browR: 1, upL: 0.42, upR: 0.12, loL: -0.5, loR: -0.28, tilt: -0.22, pupil: 0.78, tongue: 0 },
  delight: { open: 0.86, wide: 0.8, curlL: 0.9, curlR: 0.86, round: 0.06, tongue: 0.6, browL: 0.85, browR: 0.85, loL: -0.62, loR: -0.62, tilt: -0.05, pupil: 1.16, glow: 0.12 },
  sleepy: { open: 0.16, wide: 0.16, curlL: 0, curlR: 0, round: 0.75, tongue: 0.2, browL: 0.55, browR: 0.55, upL: 0.02, upR: -0.10, loL: -0.95, loR: -0.95, tilt: -0.12, pupil: 1.05 },
  wink: { open: 0.56, wide: 0.6, curlL: 0.95, curlR: 0.3, tongue: 0.6, browL: -0.5, browR: 0.5, upL: -0.36, loL: -0.34, tilt: 0.02, pupil: 1.05 },
  oh: { open: 0.5, wide: 0.08, curlL: 0, curlR: 0, round: 1, tongue: 0.25, browL: 0.9, browR: 0.9, pupil: 0.86 },
};
MOODS.charge = MOODS.rage;
for (const k in MOODS) if (k !== 'charge') MOODS[k] = { ...REST_, ...MOODS[k] };

export function makeFace() {
  const V2 = () => new T.Vector2(), V4 = () => new T.Vector4(),
    U = {
      gaze: { value: V2() }, lid: { value: new T.Vector2(1.2, -1.2) }, blink: 0,
      iris: { value: new T.Color(0.62, 0.030, 0.205) }, irisDeep: { value: new T.Color(0.20, 0.004, 0.075) }, pupil: { value: 1 }, glow: { value: 0 },
      tongue: { value: new T.Color(0.80, 0.105, 0.165) }, m1: { value: V4() }, m2: { value: V4() }, m3: { value: V4() }, m3b: { value: new T.Vector2(0.4, 0) },
    },
    brow = makeBrow(), lips = makeLips(), mouth = mouthMesh(U),
    eyes = [-1, 1].map((d) => eyeMesh(d, U, (l) => browEdge(l), (l) => browEdge(l, 1), (l) => browEdge(l, -1))),
    now = { ...REST_ }, dimple = [0, 0], last = new Float32Array(8), c = new T.Vector3(), inv = new T.Matrix4();
  function apply() {
    const wide = now.wide, s = shape, tall = now.open * mix(0.40, 0.46, now.round);
    s.w = mix(0.095, 0.305, wide) * mix(1, 0.92, now.round) + 0.012;
    s.cl = 0.13 * now.curlL * mix(0.6, 1.15, wide); s.cr = 0.13 * now.curlR * mix(0.6, 1.15, wide);
    const part = 0.5 * max(now.round, now.grit * 0.9);
    s.up = tall * part + 0.0015; s.down = tall * (1 - part) + 0.0015;
    s.y0 = mix(0.058, 0.0, max(now.round, now.grit)) - 0.02 * now.open * now.round - 0.035 * min(0, now.curlL + now.curlR);
    s.n = mix(mix(2.4, 2.05, now.round), 3.4, now.grit); s.k = mix(mix(0.66, 0.5, now.round), 0.46, now.grit);
    dimple[0] = clamp(now.curlL * 1.5); dimple[1] = clamp(now.curlR * 1.5 - 0.35);
    U.m1.value.set(s.w, s.cl, s.cr, s.y0); U.m2.value.set(s.up, s.down, s.n, s.k);
    U.m3.value.set(now.grit, min(0.052, 0.012 + tall * 0.2), now.tongue, 0.08);
    let moved = 0, i = 0;
    for (const k in s) { moved += abs(s[k] - last[i]); last[i++] = s[k]; }
    if (moved > 4e-4) { lips.fill(dimple); mouth.fill(); }
    brow.set(now.browL, now.browR);
    U.pupil.value = now.pupil; U.glow.value = now.glow;
    for (const e of eyes) {
      const L = e.side > 0, b = U.blink;
      e.mine.value.set(mix(L ? now.upL : now.upR, -0.5, b), mix(L ? now.loL : now.loR, -0.46, b), now.tilt * (1 - 0.6 * b), 0);
      e.brow.value.set(now.browL, now.browR);
    }
  }
  lips.fill([1, 0.4]);
  edges(lips.geometry, 10, 40);
  apply();
  // Glide toward a mood by its name or by loose numbers ({ open: 1 }); blend 1 is at once. Per frame: express('rage', 1 - exp(-14 * dt)).
  function express(to, blend = 1) {
    const goal = typeof to === 'string' ? MOODS[to] ?? MOODS.cocky : to;
    for (const k of KEYS) if (goal[k] !== undefined) now[k] += (goal[k] - now[k]) * blend;
    apply();
  }
  // Blinks at uneven times, now and then twice in a row. Call every frame, before or after express().
  let due = 1.6, seed = 0.37;
  function blinks(dt, on = true) {
    due -= dt;
    if (due < -0.17) { seed = (seed * 9.31 + 0.137) % 1; due = seed < 0.18 ? 0.09 : 1.4 + seed * 3.6; }
    const t = -due / 0.17, b = on && t > 0 && t < 1 ? (t < 0.38 ? ease(0, 0.38, t) : 1 - ease(0.45, 1, t)) : 0;
    if (b !== U.blink) { U.blink = b; apply(); }
  }
  // Slide the window's reflection as the camera goes around him.
  function glints(camera) {
    const o = eyes[0].mesh.parent ?? eyes[0].mesh;
    o.updateWorldMatrix(true, false);
    inv.copy(o.matrixWorld).invert();
    const cx = c.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv).x, cy = c.y, cz = c.z;
    for (const { side, glint, mid, x, y } of eyes) {
      c.set(cx, cy, cz).sub(mid).normalize();
      glint.value.set(clamp((side < 0 ? -0.345 : -0.245) + 0.12 * c.dot(x), -0.42, 0.42), clamp((side < 0 ? 0.42 : 0.28) + 0.2 * c.dot(y), 0.1, 0.6));
    }
  }
  const part = (kind, name, geometry, more) => ({ node: 'head', kind, name, geometry, ...more });
  return {
    parts: [
      part('vinyl', 'brow', brow.geometry, { moves: true }), part('vinyl', 'lips', lips.geometry, { moves: true }),
      part('vinyl', 'socketR', socketRim(-1)), part('vinyl', 'socketL', socketRim(1)),
      ...eyes.map((e) => ({ node: 'head', name: 'eye', mesh: e.mesh })), { node: 'head', name: 'mouth', mesh: mouth.mesh },
    ],
    gaze: U.gaze, lid: U.lid, glints, express, blinks, now, moods: MOODS, uniforms: U,
  };
}
