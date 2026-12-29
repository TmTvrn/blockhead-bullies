// His face: the brow plate, two eyes, their sockets and a mouth that opens into the head.
// Everything here is code. Node space of the head: y up, he faces +z, his left is +x.
//
// The brow and the lips are ordinary meshes in the common vinyl. They change shape on the
// processor, a few times a second at most, so any paint and any shadow follows them. They carry
// `moves: true`: whoever copies their geometry must copy position and normal again when the version changes.
// The mouth is a window in the skin: for every pixel a ray goes on into the head and meets
// teeth, tongue, cheeks or throat, so it has real depth without a hole in the skull.
import * as T from 'three';
import { edges } from '../shared/edges.js';
import { NOISE } from '../shared/noise.js';
import { SCARS } from '../shared/bake/surface.js';
import { FIELDS } from './skin/fields.js';
import { LIVE } from './skin/soft.js';

const { sin, cos, abs, min, max, pow, sqrt, PI, asin } = Math;
const RAD = PI / 180;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
const f = (x) => Number(x).toFixed(5);

export const E = [1.0, 0.91, 0.98];
// A point on the head, by degrees around and up, lifted off the surface.
function onHead(lon, lat, off = 0, v = new T.Vector3()) {
  const c = cos(lat * RAD);
  return v.set(sin(lon * RAD) * c * (E[0] + off), sin(lat * RAD) * (E[1] + off), cos(lon * RAD) * c * (E[2] + off));
}

// ---- brow
// Lower edge of the plate: a V traced off the sheet, then the outline of the eye down to the cheek.
const BROW = [
  [0, 0],
  [0.05, 0.035],
  [0.13, 0.142],
  [0.3, 0.31],
  [0.46, 0.43],
  [0.6, 0.502],
  [0.7, 0.53],
  [0.8, 0.545],
  [1.2, 0.55],
];
const EYE = { lon: 34, lat: -8.5, w: 32, h: 32.5 };
// `mood`: 0 as on the sheet, 1 lifted in the middle (hurt, delight), -1 pressed down (rage).
function rawEdge(lon, mood) {
  const a = abs(lon);
  let lat = 0;
  for (let n = 0; n < 4; n++) {
    const x = 1.03 * sin(min(a, 90) * RAD) * cos(lat * RAD),
      i = max(
        1,
        BROW.findIndex((q) => q[0] >= x),
      ),
      [x0, y0] = BROW[i - 1],
      [x1, y1] = BROW[i];
    lat = asin((y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) - 0.275) / 0.95) / RAD;
  }
  if (mood > 0) lat = mix(lat, 15 + 9 * ease(4, 34, a) - 3 * ease(40, 62, a), mood);
  if (mood < 0) lat += mood * (3 + 5.5 * ease(6, 30, a));
  const e = (a - EYE.lon) / (EYE.w + 0.8),
    rim =
      EYE.lat +
      (EYE.h + 0.8) * (abs(e) < 1 ? sqrt(1 - e * e) : 0) -
      26 * ease(EYE.lon + EYE.w - 1, EYE.lon + EYE.w + 9, a);
  return a < EYE.lon ? lat : min(lat, rim + 1.5 * mood * (mood > 0));
}
// The same, smoothed, so that no crease runs up the plate. Kept in a table for the three moods.
const EDGE = [-1, 0, 1].map((mood) =>
  Float32Array.from({ length: 190 }, (_, i) => {
    const a = i / 2,
      r = min(5, a * 0.6);
    let sum = 0,
      all = 0;
    for (let k = -6; k <= 6; k++) {
      const w = Math.exp(-((k / 3) ** 2));
      sum += w * rawEdge(a + (k / 6) * r, mood);
      all += w;
    }
    return sum / all;
  }),
);
function browEdge(lon, mood = 0) {
  const a = min(94, abs(lon)) * 2,
    i = a | 0,
    t = EDGE[mood + 1];
  // The two halves are pressed apart a little at the seam, so each has its own round tip.
  return mix(t[i], t[i + 1], a - i) + 1.3 * Math.exp(-((lon / 1.3) ** 2));
}
const SPAN = 91;
// Columns: close together at the seam, at the outer corner of the eye and at the side edge.
const HALF = [
  0, 0.3, 0.6, 0.95, 1.4, 2, 3, 4.5, 6.5, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 47.5, 50, 52.5, 55, 57.5,
  60, 62.5, 65, 68, 71, 74, 77, 80, 83, 86, 88.5, 90, 91,
];
const COLS = [
  ...HALF.slice(1)
    .reverse()
    .map((x) => -x),
  ...HALF,
];
// The lower edge in section: up from behind, round the fat lip, then down to the plate.
const LIP = [
  [2.6, -0.014],
  [1.0, 0.004],
  [0.2, 0.026],
  [0, 0.048],
  [0.35, 0.068],
  [1.3, 0.084],
  [2.8, 0.09],
  [4.6, 0.085],
  [6.8, 0.0745],
  [9.6, 0.066],
];
const ROWS = LIP.length + 12;
// Height of the plate over the head at a place, for a lower edge at `edge`; `lip` is set on the rolled lip itself.
function browHeight(lon, lat, edge, across, lip) {
  const a = abs(lon),
    x = sin(a * RAD) * cos(lat * RAD),
    last = LIP[LIP.length - 1],
    // The lip is boldest over the outer half of the eye and dies away in a small hook past its corner.
    bold = (1 + 0.35 * ease(12, 36, a)) * (1 - ease(44, 60, a)),
    plate = 0.05 - 0.026 * ease(10, 72, lat),
    past = (lat - edge) / across,
    side = ease(0, 3.2, SPAN - a),
    far = ease(62, 84, a),
    melt = ease(49, 63, a) * ease(mix(26, 52, far), mix(-8, -24, far), lat);
  let off =
    lip === undefined
      ? plate + (last[1] - 0.05) * bold * Math.exp(-(((past - last[0]) / 7) ** 2))
      : lip <= 0.05
        ? min(lip, plate)
        : plate + (lip - 0.05) * bold;
  // The seam: a rounded groove between two softly raised shoulders.
  if (lip === undefined || lip > 0.01)
    off += -0.055 * Math.exp(-((x / 0.0052) ** 2)) + 0.0035 * Math.exp(-(((x - 0.02) / 0.011) ** 2));
  off = off * side - 0.012 * (1 - side);
  // On the cheek it thins out to nothing; its side edge runs on as a low step to the ear cover.
  return mix(off, min(off, 0.0035 + 0.0095 * ease(70, 86, a) * ease(-36, -22, lat)) - 0.013 * (1 - side), melt);
}
function browShape(mood) {
  const pos = [],
    index = [],
    v = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    nu = COLS.length,
    last = LIP[LIP.length - 1][0],
    over = [];
  const acrossAt = (lon) => {
    const q = abs(lon),
      slope =
        (browEdge(q + 0.8, mood) - browEdge(max(0, q - 0.8), mood)) / 1.6 / max(0.6, cos(browEdge(q, mood) * RAD));
    return min(1.6, sqrt(1 + slope * slope));
  };
  const at = (lon, lat, o) => onHead(lon, lat, browHeight(lon, lat, browEdge(lon, mood), acrossAt(lon)), o);
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < nu; i++) {
      const lon = COLS[i],
        edge = browEdge(lon, mood),
        across = acrossAt(lon),
        from = edge + last * across,
        lip = LIP[j],
        lat = lip ? edge + lip[0] * across : from + (89 - from) * pow((j - LIP.length + 1) / (ROWS - LIP.length), 1.15);
      if (lip) onHead(lon, lat, browHeight(lon, lat, edge, across, lip[1]), v);
      else at(lon, lat, v);
      pos.push(v.x, v.y, v.z);
      if (!lip) {
        // Measured on the shape, not on its long thin triangles, so the shine runs clean.
        const e = abs(lon) < 4 ? 0.12 : 2;
        if (lat > 87) v.set(v.x / E[0] ** 2, v.y / E[1] ** 2, v.z / E[2] ** 2).normalize();
        else {
          at(lon + e, lat, a).sub(at(lon - e, lat, v));
          at(lon, lat + 0.4, b).sub(at(lon, lat - 0.4, v));
          v.crossVectors(a, b).normalize();
        }
        over.push(j * nu + i, v.x, v.y, v.z);
      }
      if (i < nu - 1 && j < ROWS - 1) {
        const q = j * nu + i;
        index.push(q, q + 1, q + nu + 1, q, q + nu + 1, q + nu);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // Where the plate runs out on the cheek its border takes the head's own curve and stays unseen.
  const N = g.attributes.normal;
  for (let i = 0; i < LIP.length * nu; i++) {
    v.fromArray(pos, i * 3);
    const q = abs(COLS[i % nu]),
      k = ease(54, 64, q) * (1 - ease(80, 88, q)) * ease(0.32, 0.05, v.y);
    if (k) {
      v.set(v.x / E[0] ** 2, v.y / E[1] ** 2, v.z / E[2] ** 2).normalize();
      a.fromBufferAttribute(N, i).lerp(v, k).normalize();
      N.setXYZ(i, a.x, a.y, a.z);
    }
  }
  for (let i = 0; i < over.length; i += 4) g.attributes.normal.setXYZ(over[i], over[i + 1], over[i + 2], over[i + 3]);
  return g;
}
function makeBrow() {
  const g = edges(browShape(0), 6, 18),
    up = browShape(1),
    down = browShape(-1),
    P = g.attributes.position,
    N = g.attributes.normal,
    P0 = P.array.slice(),
    N0 = N.array.slice(),
    D = [up, down].map((s) => [
      s.attributes.position.array.map((x, i) => x - P0[i]),
      s.attributes.normal.array.map((x, i) => x - N0[i]),
    ]),
    leftness = Float32Array.from({ length: P.count }, (_, i) => ease(-6, 6, COLS[i % COLS.length]));
  // The bottom of the seam counts as a hollow, so paint can lay dirt and shade there.
  for (let i = 0; i < P.count; i++)
    if (i >= COLS.length * 2 && abs(COLS[i % COLS.length]) < 0.7) g.attributes.edge.array[i] = -1;
  P.setUsage(T.DynamicDrawUsage);
  N.setUsage(T.DynamicDrawUsage);
  let wasL = 0,
    wasR = 0;
  return {
    geometry: g,
    set(L, R) {
      if (abs(L - wasL) + abs(R - wasR) < 1e-3) return;
      wasL = L;
      wasR = R;
      for (let i = 0; i < P.count; i++) {
        const w = mix(R, L, leftness[i]),
          [dp, dn] = D[w > 0 ? 0 : 1],
          k = abs(w);
        for (let c = i * 3; c < i * 3 + 3; c++) {
          P.array[c] = P0[c] + dp[c] * k;
          N.array[c] = N0[c] + dn[c] * k;
        }
      }
      P.needsUpdate = N.needsUpdate = true;
    },
  };
}

// ---- lids
// The lids wear the head's own rubber: skin() of the head paints this sheet once, when he is first drawn. It is laid out
// from the edge that slides over the eye, so every scratch travels with the lid. Left half: his right eye.
// Below v = .64 the upper lids (1.9 eye heights deep), above it the lower ones (1.05).
const LIDS = 1024;
function makeLids() {
  const rt = (o) => new T.WebGLRenderTarget(LIDS, LIDS, { depthBuffer: false, minFilter: T.LinearFilter, ...o }),
    color = rt({
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      colorSpace: T.SRGBColorSpace,
      anisotropy: 4,
    }),
    feel = rt({ generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 });
  let done = false;
  return {
    color,
    feel,
    bake(renderer) {
      if (done) return;
      done = true;
      const raw = rt({ count: 2, type: T.HalfFloatType }),
        none = () => ({ value: Array.from({ length: SCARS }, () => new T.Vector4(0, 0, 0, -9)) }),
        full = 'out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
        paint = new T.ShaderMaterial({
          glslVersion: T.GLSL3,
          depthTest: false,
          vertexShader: full,
          uniforms: { sA: none(), sB: none(), sC: none(), sD: none(), sN: { value: 0 }, uWear: { value: 1 } },
          fragmentShader: `precision highp float;in vec2 u;layout(location=0) out vec4 a;layout(location=1) out vec4 b;${FIELDS}
          // Thin arcs beside the edge, where the lid has rubbed on the ball a thousand times.
          float arcs(float x,float s,float id){float w=0.;for(int i=0;i<4;i++){vec3 k=h3(vec3(float(i)*7.+id,id*3.,5.));float at=.045+.42*k.x*k.x+.05*(k.y-.5)*x+.012*sin(x*3.+k.z*9.),d=abs(s-at)/(.0045+.004*k.z);
            w=max(w,exp(-d*d)*smoothstep(.38,.62,noise(vec3(x*3.+k.y*40.,id,float(i))))*(.35+.65*k.z));}return w;}
          void main(){float side=u.x>.5?1.:-1.,x=(fract(u.x*2.)-.5)/.46;bool top=u.y<.64;float s=top?u.y/.62*1.9:(u.y-.66)/.33*1.05,id=side*2.+(top?1.:7.);
            vec2 q=top?vec2(side*.42+x*.45,.03+s*.42):vec2(side*.42+x*.45,-.30-s*.42);vec3 p=vec3(q,sqrt(max(.08,1.15-dot(q,q)))),n=normalize(p);
            float edge=smoothstep(.10,.0,s),open=1.-.75*smoothstep(.75,1.7,s)*float(top);
            Skin k=skin(p,n,0.,1.,edge*.6,open,vec3(0.));float c=arcs(x,s,id)*uWear,dust=smoothstep(.55,1.5,s)*smoothstep(.42,.66,fbm(p*6.+3.))*float(top);
            k.col+=vec3(.020,.0185,.019)*c;k.rough+=c*.12;k.coat*=1.-c*.7;k.high-=c*.0009;
            // The rim itself is rubbed smooth: a thin, slightly shiny gray line, worn through unevenly.
            float shine=smoothstep(.050,.012,s)*(.55+.45*noise(p*9.));k.col=mix(k.col,vec3(.040,.037,.040),shine*.55);k.rough=mix(k.rough,.34,shine*.7);k.coat=mix(k.coat,.42,shine*.7);k.coatRough=mix(k.coatRough,.2,shine*.6);k.high*=1.-shine*.7;
            k.col=mix(k.col,vec3(.060,.053,.050),dust*.20);k.rough+=dust*.10;
            // A little quieter than the head: the paler marks keep two thirds of their light.
            vec3 calm=vec3(.0062,.0057,.0070);k.col=mix(calm,k.col,.68)*1.35;a=vec4(k.col,k.coat);b=vec4(k.high,clamp(k.rough,.06,1.),clamp(k.coatRough,.03,1.),1.);}`,
        }),
        bend = new T.ShaderMaterial({
          glslVersion: T.GLSL3,
          depthTest: false,
          vertexShader: full,
          uniforms: { h: { value: raw.textures[1] } },
          fragmentShader: `precision highp float;in vec2 u;uniform sampler2D h;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=ivec2(${LIDS - 1});
          #define H(x,y) texelFetch(h,clamp(p+ivec2(x,y),ivec2(0),z),0).r
          // Slope over the lid: one step of the sheet is so many rig units wide and high.
          vec2 g=vec2(H(1,0)-H(-1,0),H(0,1)-H(0,-1))*.5/vec2(${f(0.54 / (0.23 * LIDS))},${f((1.9 * 0.52) / (0.62 * LIDS))});o=vec4(clamp(g*.5+.5,0.,1.),texelFetch(h,p,0).gb);}`,
        }),
        plane = new T.Mesh(new T.PlaneGeometry(2, 2), paint),
        scene = new T.Scene(),
        cam = new T.Camera(),
        tidy = new T.ShaderMaterial({
          depthTest: false,
          vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
          fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}',
          uniforms: { t: { value: raw.textures[0] } },
          blending: T.NoBlending,
        }),
        was = { rt: renderer.getRenderTarget(), tone: renderer.toneMapping, shadow: renderer.shadowMap.autoUpdate };
      plane.frustumCulled = false;
      scene.add(plane);
      renderer.toneMapping = T.NoToneMapping;
      renderer.shadowMap.autoUpdate = false;
      for (const [to, m] of [
        [raw, paint],
        [color, tidy],
        [feel, bend],
      ]) {
        plane.material = m;
        renderer.setRenderTarget(to);
        renderer.render(scene, cam);
      }
      renderer.setRenderTarget(was.rt);
      renderer.toneMapping = was.tone;
      renderer.shadowMap.autoUpdate = was.shadow;
      for (const x of [raw, paint, bend, tidy, plane.geometry]) x.dispose();
    },
  };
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
  float big=n3(vec3(a*5.5,r*.7+3.)),mid=n3(vec3(a*21.,r*1.5)),thin=n3(vec3(a*52.,r*2.3+7.)),hair=n3(vec3(a*110.,r*3.+4.));
  float lines=mid*.34+mix(.5,thin,.4+.6*fine)*.40+mix(.5,hair,fine)*.26;
  lines=smoothstep(.30,.72,lines);
  // Every strand starts and ends somewhere else.
  float inn=smoothstep(.0,.20+.42*n3(vec3(a*21.,9.)),r),out_=smoothstep(1.02,.80-.22*n3(vec3(a*26.,5.)),r);
  return vec3(lines,inn*out_,big);}
`;
// The head's live grain and hairlines, on a place of our own: its names are lent to it, then taken back.
const RUBBER = `
  #define vAt lAt
  #define vOut lOut
  #define vNode 1.
  ${LIVE.paint}
  #undef SEEN`,
  RELIEF = `${LIVE.bump}
  #undef vAt
  #undef vOut
  #undef vNode`;
function eyeMesh(d, U, lids, brow0, browUp, browDown) {
  const pos = [],
    quad = [],
    under = [],
    index = [],
    R = 10,
    N = 44,
    v = new T.Vector3();
  for (let j = 0; j <= R; j++)
    for (let i = 0; i <= N; i++) {
      const r = 1 - pow(1 - j / R, 1.35),
        a = (i / N) * 2 * PI,
        x = r * cos(a),
        y = r * sin(a),
        lon = d * EYE.lon + x * EYE.w,
        lat = EYE.lat + y * EYE.h;
      onHead(lon, lat, j === R ? -0.012 : 0.006 + 0.04 * (1 - r ** 3), v);
      pos.push(v.x, v.y, v.z);
      quad.push(x, y);
      // How far below the brow's edge, in eye heights, for the three moods.
      under.push((brow0(lon) - lat) / EYE.h, (browUp(lon) - lat) / EYE.h, (browDown(lon) - lat) / EYE.h);
      if (j < R && i < N) {
        const q = j * (N + 1) + i;
        index.push(q, q + N + 1, q + N + 2, q, q + N + 2, q + 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('quad', new T.Float32BufferAttribute(quad, 2));
  g.setAttribute('under', new T.Float32BufferAttribute(under, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const glint = { value: new T.Vector2() },
    mine = { value: new T.Vector4(1.2, -1.2, 0.18, 0) },
    brow = { value: new T.Vector2() },
    m = new T.MeshPhysicalMaterial({
      roughness: 0.42,
      clearcoat: 0.55,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.2,
    });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uGaze: U.gaze,
      uLid: U.lid,
      uGlint: glint,
      uSide: { value: d },
      uMine: mine,
      uBrow: brow,
      uPupil: U.pupil,
      uGlow: U.glow,
      uIris: U.iris,
      uIrisDeep: U.irisDeep,
      tLid: { value: lids.color.texture },
      tFeel: { value: lids.feel.texture },
    });
    s.vertexShader =
      'attribute vec2 quad;attribute vec3 under;varying vec2 vQ;varying vec3 vPe,vSee,vUnder;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvQ=quad;vUnder=under;vPe=position;vSee=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;',
      );
    s.fragmentShader =
      NOISE +
      LIVE.head +
      EYE_GLSL +
      'uniform mat3 normalMatrix;uniform sampler2D tLid,tFeel;vec3 lAt,lOut,gTilt;vec4 gOrm;float gCoat,gDull,gOpen;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        float r=length(vQ);vec2 g=vec2(-uSide*.297,.0)+uGaze;vec2 d=(vQ-g)/vec2(.69,.72);float q=length(d),px=max(fwidth(q),.002);
        vec3 out_=normalize(vPe/vec3(${E.map((x) => f(x * x)).join()})),U_=normalize(cross(vec3(0.,1.,0.),out_)),V_=cross(out_,U_),see=normalize(vSee);
        // The white: warm, rounder toward the rim, a touch of pink where it meets the lids.
        vec3 white=vec3(.89,.79,.79)*(1.-.24*smoothstep(.74,1.,r))*mix(1.,.97,smoothstep(.2,-.9,vQ.y));
        white=mix(white,white*vec3(1.,.80,.82),smoothstep(.80,1.,r)*.55);
        white*=1.-.20*smoothstep(1.16,1.0,q); // the iris sits in it, so it rests in a soft shade
        {float pz=length(fwidth(vPe));vec4 g1=sNoise(vPe*150.+uSide*9.),g2=sNoise(vPe*7.+uSide*5.);white*=1.+(g1.x-.5)*.05*(1.-smoothstep(.0015,.0045,pz))+(g2.x-.5)*.045;white=mix(white,white*vec3(1.01,.985,.965),g2.x*.5);} // cast plastic, never quite even
        // Under the clear dome the iris is a shallow bowl, its pupil the deepest point.
        vec2 slide=vec2(dot(see,U_),dot(see,V_))/max(-dot(see,out_),.45);
        float bowl=smoothstep(1.,.45,q);vec2 d2=d+(slide-vec2(uSide*.02,0.))*.085*bowl;float q2=length(d2);
        float pu=.62*uPupil;vec2 way=d2/max(q2,1e-4);float along=clamp((q2-pu)/(1.-pu),0.,1.);
        vec3 st=strands(way,along,px/(1.-pu));
        float sun=smoothstep(.70,-.80,d.y);
        vec3 deep=mix(uIrisDeep*.40,uIrisDeep,.35+.65*st.x),lit=mix(uIris*.42,uIris*1.12+vec3(.03,.022,.02),st.x);
        vec3 iris=mix(deep,lit,.30+.70*st.y)*(.80+.40*st.z);
        // An inner ring round the pupil, and the dark ring at the rim.
        iris*=1.-.55*smoothstep(.16,.0,along);iris*=mix(1.,.24,smoothstep(.84,1.01,q))*mix(1.,.55,smoothstep(.93,1.0,q));
        // Close up the strands stand out: finer fibres with a lit and a shaded flank, a few of them raised into knots.
        vec2 to=normalize(uGlint+vec2(1e-4)),turn_=vec2(-way.y,way.x);float near_=1.-smoothstep(.006,.022,px);
        if(near_>0.){vec4 fib=sNoise(vec3(way*64.+along*1.3,along*2.2+uSide*7.)),big_=sNoise(vec3(way*17.,along*3.+uSide*3.));float lit_=dot(fib.yz,turn_)*dot(turn_,to)+dot(big_.yz,turn_)*dot(turn_,to)*.8;
          iris*=1.+near_*clamp(lit_*.42+(fib.x-.5)*.30,-.45,.6)*st.y;}
        // Light bent by the dome lands across from the window: a thin bright crescent, broken by the strands.
        float cau=smoothstep(.35,.98,dot(way,-to))*exp(-pow((q2-.845)/.055,2.));iris+=uIris*vec3(1.15,1.6,1.1)*cau*(.10+.55*st.x*st.x);
        iris*=mix(vec3(.10,.08,.18),vec3(1.38,.34,1.32),sun);
        // Light that came in at the top gathers in the lower half of the bowl.
        float pool=exp(-pow(length((d2-vec2(.02,-.78))/vec2(.62,.22)),2.));iris+=uIris*vec3(1.,.55,1.)*pool*.26*(.55+.6*st.x);
        iris*=smoothstep(pu-px*1.2,pu+px*1.2+.012,q2);
        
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
        float lite=pane(w)*(1.-smoothstep(1.,1.05,q))*smoothstep(.0,.10,un);
        // Someone wiped the dome: a faint veil and a few hairlines, to be seen only in the bright panes.
        if(lite>0.){vec3 wp=vec3(vQ*.55,uSide*3.+5.);float pw=length(fwidth(wp.xy)),run=wp.x*.55+wp.y*.84,over_=wp.x*.84-wp.y*.55,veil=smoothstep(.40,.75,n3(vec3(over_*13.,run*4.,wp.z))*.6+n3(vec3(over_*70.,run*5.,wp.z+4.))*.4);
          vec4 hl=sHairs(wp*13.,vec3(0.,0.,1.),16.,6.,pw*13.);lite*=1.-.62*veil-.9*hl.w*(1.-smoothstep(.0025,.007,pw))*(1.-veil);}
        c=mix(c,vec3(1.),lite);gEye+=vec3(.75)*lite;
        vec2 w2=d-vec2(-uGlint.x*1.5,-uGlint.y*1.15);gEye+=vec3(.55,.28,.42)*smoothstep(.10,.02,length(w2))*.20*in1;
        // Tears gather along the lower lid: a thin wet line.
        float wetline=smoothstep(.026,.0,abs(r-.925))*smoothstep(-.35,-.85,vQ.y/max(r,.01));gEye+=vec3(.55,.50,.54)*wetline*.22*(1.-in1);
        // Lids: thick skins of the same vinyl, that slide over the dome and shade it.
        float up=min(uLid.x+.18*vQ.x*uSide,uMine.x+uMine.z*vQ.x*uSide)-.10*vQ.x*vQ.x,lo=max(uLid.y,uMine.y)+.10*vQ.x*vQ.x,pe=max(fwidth(vQ.y),.004);
        float over=vQ.y-up,below=lo-vQ.y;gLid=max(smoothstep(-pe,pe,over),smoothstep(-pe,pe,below));
        float dim=max(smoothstep(-.24,.0,over)*step(-1.,-up),smoothstep(-.10,.0,below)*.6);c*=1.-.72*dim;gEye*=1.-.6*dim;
        float touch_=smoothstep(.075,.0,-over)*step(-1.05,-up);c*=1.-.5*touch_*(1.-gLid);
        // Where the lower lid meets the ball the wet gathers: a hair-thin line of light, uneven along the lid.
        float lap=exp(-pow((-below-.014)/max(.0075,pe),2.))*step(-1.02,lo)*(1.-smoothstep(.78,.92,r));gEye+=vec3(.60,.54,.58)*lap*(.16+.40*smoothstep(.35,.75,n3(vec3(vQ.x*5.,uSide*3.,1.))));
        gTurn=smoothstep(.075,.0,over)*step(0.,over)-smoothstep(.075,.0,below)*step(0.,below);
        float ring=smoothstep(.93,.985,r);
        {bool top=over>0.||over>below;float s=max(top?over:below,0.);
          vec2 at=vec2((clamp(vQ.x,-1.,1.)*.46+.5+step(0.,uSide))*.5,top?s/1.9*.62:.66+s/1.05*.33),ax=vec2(dFdx(vQ.x),dFdy(vQ.x))*.23,ay=top?vec2(dFdx(over),dFdy(over))*.3263:vec2(dFdx(below),dFdy(below))*.3143;
          vec4 c0=textureGrad(tLid,at,vec2(ax.x,ay.x),vec2(ax.y,ay.y)),feel=textureGrad(tFeel,at,vec2(ax.x,ay.x),vec2(ax.y,ay.y));
          gOrm=vec4(0.,feel.b,0.,1.);gCoat=c0.a;gDull=feel.a;const float what=0.;const bool painted=false;
          lAt=vec3(vQ.x*.54,(top?over:-below)*.52,0.);lAt.z=-.28*dot(lAt.xy,lAt.xy)+(top?0.:3.);lOut=normalize(vec3(lAt.xy*.56,1.));
          ${RUBBER}
          float calm=smoothstep(.0,.05,s);sSlope*=.65*gLid*calm;vec2 g=(feel.rg*2.-1.)*.62;g.y*=top?1.:-1.;gTilt=-(U_*g.x+V_*g.y)*gLid*calm;
          // Dark where the skin goes under the brow and into the socket, and in the gap over the ball.
          gOpen=mix(.58,1.,smoothstep(-.10,.24,un))*(1.-.75*smoothstep(.80,.97,r));c0.rgb*=1.-.85*smoothstep(.016,.0,min(abs(over),abs(below)));
          c=mix(c,c0.rgb,gLid);c=mix(c,vec3(.002),ring*gLid*.8);}
        gEye*=1.-gLid;gWet=max(lite,0.);diffuseColor.rgb=c;`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,clamp(gOrm.g,.06,1.),gLid);')
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\nmaterial.clearcoat=mix(material.clearcoat,gCoat,gLid);material.clearcoatRoughness=mix(material.clearcoatRoughness,clamp(gDull,.03,1.),gLid);',
        )
        .replace(
          '#include <aomap_fragment>',
          '{float o=mix(1.,gOpen,gLid);reflectedLight.indirectDiffuse*=o;reflectedLight.indirectSpecular*=o*o;clearcoatSpecularIndirect*=o*o;reflectedLight.directDiffuse*=mix(1.,o,.4);reflectedLight.directSpecular*=mix(1.,o,.5);}',
        )
        .replace(
          '#include <normal_fragment_maps>',
          `normal=normalize(normal+normalMatrix*(gTilt-V_*gTurn*gLid*1.1));${RELIEF}`,
        )
        .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEye;')
        .replace(
          '#include <opaque_fragment>',
          '{vec3 own=totalEmissiveRadiance+totalDiffuse;outgoingLight=own+max(outgoingLight-own,0.)*mix(.22,1.,gLid);}\n#include <opaque_fragment>',
        );
  };
  m.customProgramCacheKey = () => 'hero2-eye';
  const o = new T.Mesh(g, m),
    a = (EYE.lon - 9.5) * RAD,
    mid = onHead(d * (EYE.lon - 9.5), EYE.lat, 0),
    x = new T.Vector3(cos(a), 0, -d * sin(a));
  o.name = 'eye';
  o.onBeforeRender = (renderer) => lids.bake(renderer);
  o.receiveShadow = true;
  return { mesh: o, side: d, glint, mine, brow, mid, x, y: new T.Vector3().crossVectors(mid.clone().normalize(), x) };
}
// The socket: a thin round rim that the eye sits in.
const RIM = [
  [0.955, -0.012],
  [0.968, 0.012],
  [0.985, 0.023],
  [1.005, 0.0265],
  [1.03, 0.022],
  [1.062, 0.008],
  [1.1, -0.01],
];
function socketRim(d) {
  const N = 56,
    K = RIM.length,
    pos = [],
    index = [],
    v = new T.Vector3();
  for (let j = 0; j < K; j++)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * PI;
      onHead(d * EYE.lon + RIM[j][0] * cos(a) * EYE.w, EYE.lat + RIM[j][0] * sin(a) * EYE.h, RIM[j][1], v);
      pos.push(v.x, v.y, v.z);
      if (j < K - 1) {
        const q = j * N + i,
          p = j * N + ((i + 1) % N);
        index.push(q, q + N, p + N, q, p + N, p);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return edges(g, 8, 26);
}

// ---- mouth
// The skin around the mouth, flattened: x as seen from the front, h along the skin. Both in rig units.
const M = { lat: -47, k: 0.0166 };
// The outline is two curves over u = -1..1 (his right to his left), the same in the shader below:
// base = y0 + curl*|u|^1.7, top = base + up*Q, bottom = base - down*P. P = (1-|v|^n)^k, Q the same with its own
// n2 and k2, and v is u pushed aside, so that the widest place can lie nearer to one corner. x: the middle of the mouth.
// jaw: how far the chin comes out in front of the neck.
const shape = {
  x: 0,
  w: 0.2,
  cl: 0.08,
  cr: 0.07,
  y0: 0.06,
  up: 0,
  down: 0.2,
  n: 2.4,
  k: 0.66,
  n2: 2,
  k2: 1,
  lop: 0,
  jaw: 0,
};
const lonAt = (x, lat) => asin(clamp((x + shape.x) / cos(lat * RAD), -1, 1)) / RAD;
const jawAt = (h) => shape.jaw * ease(0.06, -0.2, h);
const onSkin = (x, h, off, v) => {
  const lat = M.lat + h / M.k;
  return onHead(lonAt(x, lat), lat, off, v);
};
// How near a point of the skin is to an eye: 1 on its rim.
const nearEye = (x, h) => {
  const lat = M.lat + h / M.k;
  return Math.hypot((abs(lonAt(x, lat)) - EYE.lon) / EYE.w, (lat - EYE.lat) / EYE.h);
};
const base = (u) => shape.y0 + (u > 0 ? shape.cl : shape.cr) * pow(abs(u), 1.7);
const swell = (u, n, k) => pow(max(0, 1 - pow(min(1, abs(u - shape.lop * (1 - u * u))), n)), k);
const topAt = (u) => base(u) + shape.up * swell(u, shape.n2, shape.k2),
  bottomAt = (u) => base(u) - shape.down * swell(u, shape.n, shape.k);
// The lips in section: outward from the opening, and height over the skin.
const ROLL = [
  [-0.014, -0.03],
  [-0.007, -0.002],
  [0.002, 0.012],
  [0.01, 0.0215],
  [0.02, 0.0235],
  [0.031, 0.018],
  [0.043, 0.0095],
  [0.058, 0.0035],
  [0.082, 0.0012],
  [0.115, -0.006],
];
const AROUND = 96,
  NU = 36,
  NV = 10;
function makeLips() {
  const K = ROLL.length,
    count = AROUND * K,
    pos = new Float32Array(count * 3),
    nor = new Float32Array(count * 3),
    index = [],
    X = new Float32Array(AROUND),
    H = new Float32Array(AROUND),
    v = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    n = new T.Vector3();
  for (let j = 0; j < K - 1; j++)
    for (let i = 0; i < AROUND; i++) {
      const p = (i + 1) % AROUND,
        q = j * AROUND;
      index.push(q + i, q + AROUND + i, q + AROUND + p, q + i, q + AROUND + p, q + p);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage));
  g.setIndex(index);
  const fill = (dimple) => {
    for (let i = 0; i < AROUND; i++) {
      const t = (i / AROUND) * 2 * PI,
        u = cos(t);
      X[i] = u * shape.w;
      H[i] = t < PI ? topAt(u) : bottomAt(u);
    }
    // Rubber has no sharp corners: round them off a little.
    for (let pass = 0; pass < 14; pass++)
      for (const c of [0, AROUND / 2])
        for (let k = -8; k <= 8; k++) {
          const i = (c + k + AROUND) % AROUND,
            p = (i + 1) % AROUND,
            q = (i + AROUND - 1) % AROUND,
            w = 0.5 * (1 - abs(k) / 9);
          X[i] += w * ((X[p] + X[q]) / 2 - X[i]);
          H[i] += w * ((H[p] + H[q]) / 2 - H[i]);
        }
    for (let i = 0; i < AROUND; i++) {
      const p = (i + 1) % AROUND,
        q = (i + AROUND - 1) % AROUND,
        p2 = (i + 2) % AROUND,
        q2 = (i + AROUND - 2) % AROUND;
      let dx = X[p] - X[q] + 0.5 * (X[p2] - X[q2]),
        dy = H[p] - H[q] + 0.5 * (H[p2] - H[q2]),
        l = Math.hypot(dx, dy) || 1;
      const t = (i / AROUND) * 2 * PI;
      // A shut mouth has no inside, so there the direction comes from the angle.
      let nx = dy / l + 0.45 * cos(t),
        ny = -dx / l + 0.45 * sin(t);
      l = Math.hypot(nx, ny);
      nx /= l;
      ny /= l;
      if (!(l > 1e-5)) {
        nx = cos(t);
        ny = sin(t);
      }
      // The lip gets slim where the corner comes close to an eye.
      const slim =
          mix(0.32, 1, ease(1.03, 1.26, nearEye(X[i], H[i]))) *
          mix(1, clamp(1.3 - shape.k * 0.85, 0.6, 0.95), ease(0.72, 1, abs(cos(t)))),
        low = max(0, -sin(t));
      for (let j = 0; j < K; j++) {
        const [e, up] = ROLL[j],
          // Beside each corner the cheek puffs up: the fold between it and the lip is the dimple.
          cl = pow(max(0, cos(t)), 5) * dimple[0],
          cr = pow(max(0, -cos(t)), 5) * dimple[1],
          c = cl + cr,
          puff = j === 6 ? -0.007 : j === 7 ? 0.0145 : j === 8 ? 0.013 : 0;
        // Below, the outer rows run on as a chin.
        const far = j < 6 ? 1 : 1 + low * [0.1, 0.35, 0.7, 1][j - 6] * min(1, shape.jaw * 12),
          x = X[i] + nx * e * slim * far * (1 + 0.15 * c),
          h = H[i] + ny * e * slim * far,
          tall = (up > 0 ? up * slim * (1 + 0.2 * -sin(t)) : up) + puff * c * slim;
        onSkin(
          x,
          h,
          tall -
            (max(0, tall) + 0.02) * (1 - ease(0.98, 1.05, nearEye(x, h))) +
            jawAt(H[i]) * [1, 1, 1, 1, 1, 0.97, 0.88, 0.7, 0.38, 0][j],
          v,
        ).toArray(pos, (j * AROUND + i) * 3);
      }
    }
    for (let j = 0; j < K; j++)
      for (let i = 0; i < AROUND; i++) {
        const at = (jj, ii, o) => o.fromArray(pos, (jj * AROUND + ((ii + AROUND) % AROUND)) * 3);
        at(j, i + 1, a).sub(at(j, i - 1, v));
        at(min(K - 1, j + 1), i, b).sub(at(max(0, j - 1), i, v));
        n.crossVectors(b, a).normalize();
        // At its outer border the lip takes on the head's own curve, so no line shows where they meet.
        if (j > K - 4) {
          v.fromArray(pos, (j * AROUND + i) * 3);
          v.set(v.x / E[0] ** 2, v.y / E[1] ** 2, v.z / E[2] ** 2).normalize();
          n.lerp(v, j === K - 1 ? 1 : j === K - 2 ? 0.92 : 0.5).normalize();
        }
        n.toArray(nor, (j * AROUND + i) * 3);
      }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  return { geometry: g, fill };
}
const MOUTH_GLSL = `
varying vec3 vPm,vSee;varying vec2 vF;
uniform mat3 normalMatrix;uniform vec4 uM1,uM2,uM3,uM4;uniform vec3 uTongue;
float baseAt(float u){return uM1.w+(u>0.?uM1.y:uM1.z)*pow(abs(u),1.7);}
float swellAt(float u){return pow(max(0.,1.-pow(min(1.,abs(u-uM4.z*(1.-u*u))),uM2.z)),uM2.w);}
float swellUp(float u){return pow(max(0.,1.-pow(min(1.,abs(u-uM4.z*(1.-u*u))),uM4.x)),uM4.y);}
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float smin(float a,float b,float k){return -smax(-a,-b,k);}
// x: skin and gum, y: teeth, z: tongue. q.z runs into the head. grit: teeth on teeth.
vec3 inside(vec3 q){
  float u=q.x/uM1.x,cu=clamp(u,-1.,1.),b=baseAt(cu),top=b+uM2.x*swellUp(cu),bot=b-uM2.y*swellAt(cu),gape=top-bot,H=uM2.x+uM2.y,ax=abs(u);
  float in_=min(top-q.y,q.y-bot)*.7;in_=min(in_,(uM1.x-abs(q.x))*.9);
  // The rim of the hole is as thick as his vinyl; behind it the cheeks open up, on a level floor.
  float skin=smax(in_,-.014-q.z,.012);
  vec3 o=q-vec3(0.,uM1.w+(uM2.x-uM2.y)*.5+q.z*.8,-.04),R=vec3(uM1.x+.035,H*.5+.045,.34);float cave=(1.-length(o/R))*min(min(R.x,R.y),R.z)*.78;
  float walls=min(skin,cave);
  // Upper teeth: one clean bent band with a soft lower edge. Under it there is always some dark.
  float bend=-.008-.020*u*u-.02*smoothstep(.85,1.,ax),grit=uM3.x,slim=max(1.-ax*ax*ax*ax,0.);
  float th=mix(.045*smoothstep(.0,.02,uM3.y)-.033+smin(uM3.y*slim,gape*.60,.025),gape*.52,grit),mid=top-th;
  vec2 t=vec2(q.y-(mid+.08),q.z-(bend-.020)+9.*pow(q.y-mid-.035,2.)*(1.-grit));float up=length(max(abs(t)-vec2(.08-.017,.020-.016),0.))-.017;
  // With clenched teeth the single teeth show.
  float each=abs(fract(q.x/.088+.5)-.5)*.088,cut=grit*.0075*exp(-pow(each/.0065,2.));up+=cut;
  // An old fight took one corner off a tooth.
  up=max(up,(.0200-length(vec2(q.x-.079,(q.y-mid+.005)*.9)))*.9);
  vec2 l=vec2(q.y-(mid-.055),q.z-(bend-.026));float low=length(max(abs(l)-vec2(.05-.014,.018-.013),0.))-.014+cut;
  float teeth=min(up,low+(1.-smoothstep(.4,.8,grit))*.5);teeth=max(teeth,(ax-mix(1.02,.95,grit))*uM1.x)*.8;
  // The tongue: a soft mound with a groove. The mouth looks down at the floor, so the tongue is laid out level,
  // as he would hold it: k.y is true height over the lower lip, k.z true depth. Only a glad one comes forward.
  float on=uM3.z,out_=uM3.w,hy=min(H*.155,.10)*on;vec2 p=vec2(q.y-uM1.w+uM2.y,q.z);
  vec3 k=vec3(q.x-uM4.z*uM1.x*.5,p.x*.66-p.y*.75,p.x*.75+p.y*.66)-vec3(0.,-.012,mix(-.21,-.15,out_));
  vec3 rk=vec3(uM1.x*mix(1.2,1.,out_),hy+.012,.15);float tongue=(length(k/rk)-1.)*min(rk.y,.08)*.8;
  tongue+=.0055*exp(-pow(k.x/.036,2.))*smoothstep(-.6,.9,k.y/rk.y);
  return vec3(walls,teeth,tongue+(1.-smoothstep(.02,.12,on))*.2);}
`;
function mouthMesh(U) {
  const count = (NU + 1) * (NV + 1),
    pos = new Float32Array(count * 3),
    flat = new Float32Array(count * 2),
    nor = new Float32Array(count * 3),
    index = [],
    v = new T.Vector3();
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      const q = j * (NU + 1) + i;
      index.push(q, q + 1, q + NU + 2, q, q + NU + 2, q + NU + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('flat_', new T.BufferAttribute(flat, 2).setUsage(T.DynamicDrawUsage));
  g.setIndex(index);
  g.boundingSphere = new T.Sphere(new T.Vector3(0, -0.6, 0.7), 0.7);
  const m = new T.MeshPhysicalMaterial({
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uM1: U.m1, uM2: U.m2, uM3: U.m3, uM4: U.m4, uTongue: U.tongue });
    s.vertexShader =
      'attribute vec2 flat_;varying vec2 vF;varying vec3 vPm,vSee;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvF=flat_;vPm=position;vSee=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;',
      );
    s.fragmentShader =
      NOISE +
      LIVE.head +
      MOUTH_GLSL +
      'vec3 gHit,gGlowM;float gOcc,gCoat,gRou;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec3 out_=normalize(vPm/vec3(${E.map((x) => f(x * x)).join()})),U_=normalize(cross(vec3(0.,1.,0.),out_)),V_=cross(out_,U_),see=normalize(vSee);
        vec3 dir=vec3(dot(see,U_),dot(see,V_),min(dot(see,out_),-.12));dir=normalize(dir);
        vec2 dx=dFdx(vF),dy=dFdy(vF);vec3 col=vec3(0.),nn=vec3(0.);float occ=0.,wet=0.,rou=0.;vec4 atT=vec4(0.),atL=vec4(0.),atW=vec4(0.);vec2 edgeT=vec2(0.);
        // Four rays a pixel, so that teeth and tongue keep smooth edges from afar.
        for(int s_=0;s_<4;s_++){vec2 j_=s_==0?vec2(.125,.375):s_==1?vec2(.375,-.125):s_==2?vec2(-.125,-.375):vec2(-.375,.125);
          vec3 q=vec3(vF+dx*j_.x+dy*j_.y,0.);vec3 h=vec3(1.);for(int i=0;i<56;i++){h=inside(q);float st=min(min(h.x,h.y),h.z);if(st<.0008)break;if(i==55&&st>.003)h=vec3(0.,1.,1.);q+=dir*max(st*.78,.0011);}
          vec2 e=vec2(.0025,0.);float which=h.y<min(h.x,h.z)?1.:h.z<h.x?2.:0.;
          vec3 hx=inside(q+e.xyy),hy=inside(q+e.yxy),hz=inside(q+e.yyx);
          vec3 n=which==1.?vec3(hx.y,hy.y,hz.y)-h.y:which==2.?vec3(hx.z,hy.z,hz.z)-h.z:vec3(hx.x,hy.x,hz.x)-h.x;n=normalize(n+vec3(0.,0.,1e-5));
          float u=clamp(q.x/uM1.x,-1.,1.),b=baseAt(u),top=b+uM2.x*swellUp(u),bot=b-uM2.y*swellAt(u),lip=min(top-q.y,q.y-bot),gape_=top-bot;
          float far_=smoothstep(-.02,-.24,q.z),o_=1.;vec3 c;float wt=1.,rg=.25;
          if(which==1.){c=vec3(.97,.92,.88);
            // Gum shade at the root, light on the rounded edge, darker toward the corners.
            c*=mix(vec3(.66,.52,.52),vec3(1.),smoothstep(-.02,min(.03,gape_*.25),top-q.y));c*=1.-.6*smoothstep(.55,1.,abs(u));c*=1.-uM3.x*.6*smoothstep(.012,.0,abs(q.y-top+(top-bot)*.52));o_=mix(.6,1.,smoothstep(-.02,.02,lip))*smoothstep(-.17,-.05,q.z);rg=.12;atT+=vec4(q,1.);edgeT+=vec2(top-q.y,h.x);
            // Wet enamel: a soft streak of light along the row, and a paler rim where the edge lets light through.
            float at_=(top-q.y)/max(gape_*.5,.02);c*=mix(.80,1.05,smoothstep(.0,.55,at_));c+=vec3(.55)*smoothstep(.16,.0,abs(at_-.42))*smoothstep(.5,.1,abs(u-.18))*(1.-uM3.x)*.6;}
          else if(which==2.){float deep=smoothstep(-.05,-.24,q.z),hgt=q.y-bot;
            c=uTongue*mix(vec3(1.),vec3(1.05,1.6,1.4),.22*smoothstep(-.12,-.02,q.z));
            float bud=n3(vec3(q.xy*150.,q.z*150.));c*=.94+.12*bud;
            o_=mix(1.,.10,deep)*mix(.45,1.,smoothstep(.0,.05,h.y))*mix(.35,1.,smoothstep(-.01,.045,hgt))*mix(.4,1.,smoothstep(.0,.04,h.x));rg=.38;wt=.62;atL+=vec4(q,1.);}
          else {float vin=smoothstep(-.018,-.010,q.z);c=mix(vec3(.060,.0015,.007),vec3(.008,.0004,.0015),smoothstep(-.02,-.16,q.z));
            c=mix(c,vec3(.020,.012,.018),vin);wt=.12;rg=.4;atW+=vec4(q,1.-vin);
            // The tongue throws a little pink on the cheeks round it.
            c+=vec3(.05,.004,.010)*smoothstep(.09,.02,h.z)*(1.-vin);o_=mix(1.,.22,far_)*mix(.45,1.,smoothstep(.0,.05,lip))*mix(.25,1.,smoothstep(.0,.035,h.z))*mix(.5,1.,smoothstep(.0,.05,h.y))*mix(1.,.30,vin);if(q.z>-.004){o_*=.1;wt=.1;}}
          col+=c;nn+=n;occ+=o_;wet+=wt;rou+=rg;}
        col*=.25;occ*=.25;gCoat=wet*.25;gRou=rou*.25;nn=normalize(nn);
        // The fine layers, once a pixel, on the middle of what the rays hit.
        float pz=max(length(dx),length(dy));
        #define SEEN(f) (1.-smoothstep(.22,.60,pz*(f)))
        if(atT.w>.5){ // enamel
          vec3 q=atT.xyz/atT.w;vec2 at=edgeT/atT.w;float k=atT.w*.25,u=clamp(q.x/uM1.x,-1.,1.),grit=uM3.x,b=baseAt(u),top=b+uM2.x*swellUp(u),gape=top-b+uM2.y*swellAt(u),row=grit*step(gape*.52,at.x);
          float th=mix(.045*smoothstep(.0,.02,uM3.y)-.033+smin(uM3.y*(1.-u*u*u*u),gape*.60,.025),gape*.52,grit),d=mix(th-at.x,gape-at.x,row),id=floor(q.x/.088)+row*17.,e=abs(fract(q.x/.088+.5)-.5)*.088;
          vec4 cloud=sNoise(vec3(q.xy*22.,id)),ridge_=sNoise(vec3(q.x*150.,q.y*9.,id*3.)),fine=sNoise(vec3(q.xy*95.,5.));
          float warm=smoothstep(.062,.0,at.x)*(1.-row)+row*smoothstep(.035,.0,gape-at.x),glassy=smoothstep(.022,.002,d)*(1.-row);
          vec3 tint=mix(vec3(1.),vec3(1.,.885,.70),warm*.62)*(1.+(s1(vec3(id,2.,7.))-.5)*.10*grit)*(1.+(cloud.x-.5)*.09);tint=mix(tint,vec3(.80,.89,1.02),glassy*.42);
          // Between two teeth: a soft valley, and old dirt that no brush reaches.
          float gap=exp(-pow(e/mix(.0042,.0060,grit),2.)),dirt=gap*mix(.13,.60,grit)*(.65+.7*fine.x)+warm*warm*.16*smoothstep(.4,.7,cloud.x);tint*=mix(vec3(1.),vec3(.40,.29,.21),clamp(dirt,0.,1.));
          vec4 hl=sHairs(vec3(q.xy*8.+3.,.5),vec3(0.,0.,1.),30.,6.,pz*8.);float sc=hl.w*SEEN(170.);tint*=1.-.20*sc;
          // The broken corner shows the duller, warmer inside.
          float chip=smoothstep(.0280,.0210,length(vec2(q.x-.079,(q.y-top+th+.005)*.9)))*(1.-row);tint*=mix(vec3(1.),vec3(.86,.74,.58),chip*.8);
          col*=mix(vec3(1.),tint,k);nn=normalize(nn+k*vec3(-ridge_.y*.050*SEEN(150.)-cloud.y*.05-hl.x*.22*SEEN(170.)+sign(fract(q.x/.088+.5)-.5)*-gap*(1.-grit)*.10,-cloud.z*.05-fine.z*.03*SEEN(95.),0.));
          gRou=mix(gRou,.10+.16*smoothstep(.45,.75,cloud.x)+.10*sc+.35*chip+.25*clamp(dirt,0.,1.),k);gCoat*=1.-k*(.35*chip+.4*clamp(dirt,0.,1.));}
        if(atL.w>.5){ // tongue: little buds under a film of wet, thin enough at its edge to let light through
          vec3 q=atL.xyz/atL.w;float k=atL.w*.25,mid=q.x-uM4.z*uM1.x*.5;vec4 big=sNoise(q*30.+4.),pool=sNoise(q*13.+8.);float sb=SEEN(70.);
          // Buds: small round bumps strewn over it, like dots pressed into soft vinyl.
          vec3 g=q*92.,cell=floor(g),v=g-cell-.5-(vec3(s1(cell+1.),s1(cell+2.),s1(cell+3.))-.5)*.5;float len=length(v),knob=smoothstep(.36,.12,len)*sb;vec3 bud=v*smoothstep(.36,.24,len)*sb;
          float rim=pow(1.-clamp(-dot(nn,dir),0.,1.),2.2);
          col*=mix(vec3(1.),(1.+vec3(.12,.34,.28)*(knob-.25*sb))*(1.+(big.x-.5)*.16)*mix(vec3(1.),vec3(.70,.55,.62),exp(-pow(mid/.016,2.))*.55),k);col+=k*uTongue*vec3(.55,.9,.7)*rim*.55;
          nn=normalize(nn+k*(bud*.55-big.yzw*.05*SEEN(30.)));gRou=mix(gRou,.20+.34*smoothstep(.35,.70,pool.x)+.08*(1.-sb),k);}
        if(atW.w>.3){ // palate and cheeks: soft folds that run across, deeper in they close to a throat
          vec3 q=atW.xyz/atW.w;float k=min(atW.w*.25,1.),in_=smoothstep(-.03,-.10,q.z);vec4 w=sNoise(vec3(q.x*5.,q.y*7.,2.));float a=q.z*105.+q.x*q.x*60.+w.x*5.,fold=sin(a)*.5+.5;
          col*=mix(1.,.55+.75*fold,k*in_*SEEN(30.));nn=normalize(nn+k*in_*SEEN(30.)*vec3(0.,0.,-cos(a)*.35));gRou=mix(gRou,.34+.2*w.x,k*.6);}
        gOcc=occ;
        gHit=normalize(U_*nn.x+V_*nn.y+out_*nn.z);
        diffuseColor.rgb=col*occ;gGlowM=col*occ*uM3b.x*(1.+smoothstep(.25,.7,col.g));`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRou;')
        .replace('#include <normal_fragment_maps>', 'normal=normalize(normalMatrix*gHit);')
        .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;')
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\nmaterial.clearcoatRoughness=clamp(gRou*.75,.08,1.);',
        )
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlowM;')
        .replace(
          '#include <opaque_fragment>',
          '{vec3 own=totalEmissiveRadiance+totalDiffuse;outgoingLight=own+max(outgoingLight-own,0.)*gOcc*gCoat;}\n#include <opaque_fragment>',
        );
    s.uniforms.uM3b = U.m3b;
    s.fragmentShader = 'uniform vec2 uM3b;\n' + s.fragmentShader;
  };
  m.customProgramCacheKey = () => 'hero2-mouth';
  const o = new T.Mesh(g, m);
  o.name = 'mouth';
  o.receiveShadow = false;
  return {
    mesh: o,
    fill() {
      for (let j = 0; j <= NV; j++)
        for (let i = 0; i <= NU; i++) {
          const u = -cos((i / NU) * PI),
            h = mix(bottomAt(u) - 0.004, topAt(u) + 0.004, j / NV),
            x = u * (shape.w - 0.005),
            q = j * (NU + 1) + i;
          onSkin(x, h, 0.003 + jawAt(h), v).toArray(pos, q * 3);
          v.set(v.x / E[0] ** 2, v.y / E[1] ** 2, v.z / E[2] ** 2)
            .normalize()
            .toArray(nor, q * 3);
          flat[q * 2] = x;
          flat[q * 2 + 1] = h;
        }
      for (const k of ['position', 'normal', 'flat_']) g.attributes[k].needsUpdate = true;
    },
  };
}

// ---- moods
// Mouth: open 0..1, up 0..1 (how much of that goes above the lip line), wide 0..1, curlL and curlR -1..1 (his left, his right
// corner), y (height of the lip line), x (how far to his left), lop (-.5...5, the widest place), round 0..1, teeth 0..1 (how
// far they come down), grit 0..1, tongue 0..1 (how high it lies), lick 0..1 (how far forward).
// Lids: upper edge 1.2 open .. -0.6 shut, lower edge -1.2 .. 0.3. Brow: 1 lifted, 0 sheet, -1 pressed down.
const MOUTH = ['open', 'up', 'wide', 'curlL', 'curlR', 'y', 'x', 'lop', 'round', 'teeth', 'grit', 'tongue', 'lick'],
  KEYS = [...MOUTH, 'upL', 'upR', 'loL', 'loR', 'tilt', 'browL', 'browR', 'pupil', 'glow'];
const REST_ = {
  open: 0.33,
  up: 0,
  wide: 0.82,
  curlL: 0.88,
  curlR: 0.1,
  y: -0.005,
  x: 0.04,
  lop: 0.5,
  round: 0,
  teeth: 1,
  grit: 0,
  tongue: 0,
  lick: 0,
  upL: 1.2,
  upR: 1.2,
  loL: -1.2,
  loR: -1.2,
  tilt: 0.18,
  browL: 0,
  browR: 0,
  pupil: 1,
  glow: 0,
};
export const MOODS = {
  cocky: {},
  determined: {
    open: 0.2,
    up: 0.3,
    wide: 0.6,
    curlL: 0.35,
    curlR: -0.1,
    y: -0.02,
    lop: 0.35,
    grit: 1,
    browL: -0.45,
    browR: -0.45,
    loL: -0.86,
    loR: -0.86,
    pupil: 0.92,
  },
  rage: {
    open: 0.55,
    up: 0.6,
    wide: 0.86,
    curlL: -0.3,
    curlR: -0.3,
    y: -0.03,
    x: 0,
    lop: 0,
    grit: 1,
    browL: -1,
    browR: -1,
    loL: -0.72,
    loR: -0.72,
    pupil: 0.66,
    glow: 0.5,
  },
  shout: {
    open: 1,
    up: 0.5,
    wide: 0.68,
    curlL: -0.12,
    curlR: -0.12,
    y: -0.05,
    x: 0,
    lop: 0,
    round: 0.7,
    teeth: 0.85,
    tongue: 1,
    browL: -0.7,
    browR: -0.7,
    pupil: 0.8,
    glow: 0.15,
  },
  hurt: {
    open: 0.32,
    up: 0.5,
    wide: 0.62,
    curlL: -0.4,
    curlR: -0.7,
    y: 0,
    x: 0,
    lop: 0,
    grit: 1,
    browL: 0.8,
    browR: 1,
    upL: 0.42,
    upR: 0.1,
    loL: -0.72,
    loR: -0.52,
    tilt: -0.22,
    pupil: 0.78,
  },
  delight: {
    open: 0.7,
    up: 0.06,
    wide: 0.86,
    curlL: 0.62,
    curlR: 0.62,
    y: -0.02,
    x: 0,
    lop: 0,
    round: 0.3,
    teeth: 0.7,
    tongue: 1,
    lick: 1,
    browL: 0.85,
    browR: 0.85,
    loL: -0.62,
    loR: -0.62,
    tilt: -0.05,
    pupil: 1.16,
    glow: 0.12,
  },
  sleepy: {
    open: 0.2,
    up: 0.5,
    wide: 0.1,
    curlL: -0.1,
    curlR: -0.1,
    y: 0,
    x: 0,
    lop: 0,
    round: 0.7,
    teeth: 0,
    browL: 0.55,
    browR: 0.55,
    upL: 0.02,
    upR: -0.1,
    loL: -0.95,
    loR: -0.95,
    tilt: -0.12,
    pupil: 1.05,
  },
  wink: {
    open: 0.44,
    wide: 0.8,
    curlL: 0.8,
    curlR: 0.45,
    y: -0.03,
    lop: 0.3,
    round: 0.2,
    teeth: 0.7,
    browL: -0.5,
    browR: 0.5,
    upL: -0.46,
    loL: -0.34,
    tilt: 0.02,
    pupil: 1.05,
  },
  oh: {
    open: 0.74,
    up: 0.5,
    wide: 0.2,
    curlL: 0,
    curlR: 0,
    y: 0.05,
    x: 0,
    lop: 0,
    round: 1,
    teeth: 0,
    tongue: 0.3,
    browL: 0.9,
    browR: 0.9,
    pupil: 0.86,
  },
};
MOODS.charge = MOODS.rage;
for (const k in MOODS) if (k !== 'charge') MOODS[k] = { ...REST_, ...MOODS[k] };

export function makeFace() {
  const V2 = () => new T.Vector2(),
    V4 = () => new T.Vector4(),
    U = {
      gaze: { value: V2() },
      lid: { value: new T.Vector2(1.2, -1.2) },
      blink: 0,
      iris: { value: new T.Color(0.62, 0.03, 0.205) },
      irisDeep: { value: new T.Color(0.2, 0.004, 0.075) },
      pupil: { value: 1 },
      glow: { value: 0 },
      tongue: { value: new T.Color(0.74, 0.06, 0.125) },
      m1: { value: V4() },
      m2: { value: V4() },
      m3: { value: V4() },
      m4: { value: V4() },
      m3b: { value: new T.Vector2(0.15, 0) },
    },
    brow = makeBrow(),
    lids = makeLids(),
    lips = makeLips(),
    mouth = mouthMesh(U),
    eyes = [-1, 1].map((d) =>
      eyeMesh(
        d,
        U,
        lids,
        (l) => browEdge(l),
        (l) => browEdge(l, 1),
        (l) => browEdge(l, -1),
      ),
    ),
    now = { ...REST_ },
    lip = { ...REST_ },
    want = { ...REST_ },
    rush = Object.fromEntries(MOUTH.map((k) => [k, 0])),
    dimple = [0, 0],
    last = new Float32Array(16),
    c = new T.Vector3(),
    inv = new T.Matrix4();
  function apply() {
    const s = shape,
      round = clamp(lip.round),
      grit = clamp(lip.grit),
      tall = 0.4 * max(0, lip.open);
    s.x = lip.x;
    s.w = 0.1 + 0.22 * lip.wide;
    s.cl = 0.13 * lip.curlL;
    s.cr = 0.13 * lip.curlR;
    s.y0 = lip.y;
    s.lop = lip.lop;
    s.up = tall * lip.up + 0.001;
    s.down = tall * (1 - lip.up) + 0.001;
    s.n = mix(mix(2.2, 2.1, round), 3.4, grit);
    s.k = mix(mix(0.82, 0.5, round), 0.6, grit);
    s.n2 = mix(mix(1.9, 2.1, round), 3.4, grit);
    s.k2 = mix(mix(1.25, 0.5, round), 0.6, grit);
    s.jaw = 0.035 + 0.1 * ease(0.08, 0.3, s.down - s.y0);
    dimple[0] = clamp(lip.curlL * 1.5);
    dimple[1] = clamp(lip.curlR * 1.5 - 0.35);
    U.m1.value.set(s.w, s.cl, s.cr, s.y0);
    U.m2.value.set(s.up, s.down, s.n, s.k);
    U.m4.value.set(s.n2, s.k2, s.lop, 0);
    U.m3.value.set(grit, 0.11 * clamp(lip.teeth), clamp(lip.tongue), clamp(lip.lick));
    let moved = 0,
      i = 0;
    for (const k in s) {
      moved += abs(s[k] - last[i]);
      last[i++] = s[k];
    }
    if (moved > 4e-4) {
      lips.fill(dimple);
      mouth.fill();
    }
    brow.set(now.browL, now.browR);
    U.pupil.value = now.pupil;
    U.glow.value = now.glow;
    for (const e of eyes) {
      const L = e.side > 0,
        b = U.blink;
      e.mine.value.set(
        mix(L ? now.upL : now.upR, -0.56, b),
        mix(L ? now.loL : now.loR, -0.44, b),
        now.tilt * (1 - 0.6 * b),
        0,
      );
      e.brow.value.set(now.browL, now.browR);
    }
  }
  apply();
  edges(lips.geometry, 10, 40);
  // Glide toward a mood by its name or by loose numbers ({ open: 1 }); blend 1 is at once. Per frame: express('rage', 1 - exp(-14 * dt)).
  let alive = false;
  function express(to, blend = 1) {
    const goal = typeof to === 'string' ? (MOODS[to] ?? MOODS.cocky) : to;
    for (const k of KEYS)
      if (goal[k] !== undefined) {
        now[k] += (goal[k] - now[k]) * blend;
        want[k] = goal[k];
      }
    if (blend >= 1 || !alive)
      for (const k of MOUTH) {
        lip[k] = now[k];
        rush[k] = 0;
      }
    apply();
  }
  // Blinks at uneven times, now and then twice in a row. Call every frame, before or after express().
  let due = 1.6,
    seed = 0.37;
  function blinks(dt, on = true) {
    due -= dt;
    if (due < -0.17) {
      seed = (seed * 9.31 + 0.137) % 1;
      due = seed < 0.18 ? 0.09 : 1.4 + seed * 3.6;
    }
    const t = -due / 0.17,
      b = on && t > 0 && t < 1 ? (t < 0.38 ? ease(0, 0.38, t) : 1 - ease(0.45, 1, t)) : 0;
    let moving = b !== U.blink;
    U.blink = b;
    // The mouth is soft rubber: it follows the mood on a spring, shoots a little past it and settles.
    alive ||= dt > 0;
    for (let left = min(dt, 0.1); left > 1e-6; left -= 0.008) {
      const d = min(left, 0.008);
      for (const k of MOUTH) {
        const gap = want[k] - lip[k];
        if (abs(gap) + abs(rush[k]) * 0.02 < 2e-4) continue;
        // Loose for the jaw, tighter for the rest.
        const stiff = k === 'open' ? 900 : 800,
          damp = k === 'open' ? 25 : 38;
        rush[k] += (gap * stiff - rush[k] * damp) * d;
        lip[k] += rush[k] * d;
        moving = true;
      }
    }
    if (moving) apply();
  }
  // Slide the window's reflection as the camera goes around him.
  function glints(camera) {
    const o = eyes[0].mesh.parent ?? eyes[0].mesh;
    o.updateWorldMatrix(true, false);
    inv.copy(o.matrixWorld).invert();
    const cx = c.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv).x,
      cy = c.y,
      cz = c.z;
    for (const { side, glint, mid, x, y } of eyes) {
      c.set(cx, cy, cz).sub(mid).normalize();
      glint.value.set(
        clamp((side < 0 ? -0.345 : -0.245) + 0.12 * c.dot(x), -0.42, 0.42),
        clamp((side < 0 ? 0.42 : 0.28) + 0.2 * c.dot(y), 0.1, 0.6),
      );
    }
  }
  const part = (kind, name, geometry, more) => ({ node: 'head', kind, name, geometry, ...more });
  return {
    parts: [
      part('vinyl', 'brow', brow.geometry, { moves: true }),
      part('vinyl', 'lips', lips.geometry, { moves: true }),
      part('vinyl', 'socketR', socketRim(-1)),
      part('vinyl', 'socketL', socketRim(1)),
      ...eyes.map((e) => ({ node: 'head', name: 'eye', mesh: e.mesh })),
      { node: 'head', name: 'mouth', mesh: mouth.mesh },
    ],
    gaze: U.gaze,
    lid: U.lid,
    glints,
    express,
    blinks,
    now,
    moods: MOODS,
    uniforms: U,
  };
}
