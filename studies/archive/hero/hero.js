// The hero, measured off assets/requests/hero-final/v1/hero-final.png.
// One unit is 100 pixels of that sheet, y is up from the soles, he faces +z.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shade as bakeShade } from './shade.js';
import { edges, skin } from './surface.js';
import { ball, melt, mesh, rod, above } from './solid.js';

const { sin, cos, abs, min, max, pow, sqrt, PI, exp } = Math;
const RAD = PI / 180;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// How tall the white band on the bowl is. The first model had 0.07.
export const BAND = 0.125;
export const REST = { head: 2.45, bowl: 1.16, hand: [1.24, 1.22, 0.12], foot: [0.53, 0, 0.06] };
const E = [1.0, 0.91, 0.98];
// A point on the head, by degrees around and up, lifted off the surface.
function onHead(lon, lat, off = 0, v = new T.Vector3()) {
  const c = cos(lat * RAD);
  return v.set(sin(lon * RAD) * c * (E[0] + off), sin(lat * RAD) * (E[1] + off), cos(lon * RAD) * c * (E[2] + off));
}
// A grid of points, closed around u if asked.
function sheet(nu, nv, at, uvs = true) {
  const pos = [],
    uv = [],
    index = [],
    v = new T.Vector3();
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      at(i / nu, j / nv, v);
      pos.push(v.x, v.y, v.z);
      uv.push(i / nu, j / nv);
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i;
        index.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  if (uvs) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const bare = (g) => {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
  return g;
};
const lathe = (pts, n = 40) => bare(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n));
function tint(g, hex) {
  const c = new T.Color(hex),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  return g;
}
const move = (g, m) => g.applyMatrix4(m);
const UP = new T.Vector3(0, 1, 0);
function placed(at, out, spin = 0, s = 1) {
  const q = new T.Quaternion().setFromUnitVectors(UP, out.clone().normalize());
  q.multiply(new T.Quaternion().setFromAxisAngle(UP, spin));
  return new T.Matrix4().compose(at, q, new T.Vector3(s, s, s));
}
// A cross-head screw, lying on the ground and looking up.
function screw(spin, at, out, s = 1, color = '#ffffff') {
  const head = tint(lathe([[0.062, -0.02], [0.064, 0.004], [0.058, 0.014], [0.034, 0.02], [0, 0.021]], 18), color),
    slot = (r) => tint(bare(new T.BoxGeometry(0.066, 0.006, 0.017).rotateY(r).translate(0, 0.0205, 0)), '#0b0a0c');
  return move(mergeGeometries([head, slot(0), slot(PI / 2)]), placed(at, out, spin, s));
}

// Lower edge of the brow plate, in degrees above the middle of the head: a
// V traced off the sheet, then the outline of the eye down to the cheek.
const BROW = [[0, 0], [0.05, 0.035], [0.13, 0.142], [0.3, 0.31], [0.46, 0.43], [0.6, 0.502], [0.7, 0.53], [0.8, 0.545], [1.2, 0.55]];
function browEdge(lon) {
  const a = abs(lon);
  let lat = 0;
  for (let n = 0; n < 4; n++) {
    const x = 1.03 * sin(min(a, 90) * RAD) * cos(lat * RAD),
      i = max(1, BROW.findIndex((q) => q[0] >= x)),
      [x0, y0] = BROW[i - 1],
      [x1, y1] = BROW[i];
    lat = Math.asin((y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) - 0.275) / 0.95) / RAD;
  }
  const e = (a - EYE.lon) / (EYE.w + 0.8),
    rim = EYE.lat + (EYE.h + 0.8) * (abs(e) < 1 ? sqrt(1 - e * e) : 0) - 26 * ease(EYE.lon + EYE.w - 1, EYE.lon + EYE.w + 9, a);
  return a < EYE.lon ? lat : min(lat, rim);
}
const EYE = { lon: 34, lat: -8.5, w: 32, h: 32.5 };

export function makeHero(tex) {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group(),
    U = { charge: { value: 0 }, flare: { value: 0 }, time: { value: 0 } };
  root.add(body, head);
  const add = (parent, g, m, name) => {
    const o = new T.Mesh(g, m);
    o.name = name;
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };

  // ---- materials
  const SCUFF = 'col=mix(col,vec3(.34,.31,.32),worn*.7);gRough+=worn*.35;',
    // The horn throws pink light on the back of the head.
    LIT = SCUFF + 'vec3 h=p-vec3(-.25,.45,-1.);float graze=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));gGlow+=vec3(1.,.015,.33)*exp(-1.9*dot(h,h))*(.010+.34*graze*graze);';
  const skull = skin(tex, '01-black-vinyl', {
    chip: [0.12, 'vec3(.30,.28,.30)', 0],
    coat: 0.6,
    roughness: 0.3,
    envMapIntensity: 0.9,
    groove: `float back=p.z<0.?cut(p.x,.011):0.;float lon=atan(abs(p.x),p.z);
      float low=p.y<-.2?cut((lon-1.60)*length(p.xz),.010)*step(length(p/vec3(1.,.91,.98)),1.012):0.;return max(back,low);`,
    edge: true,
    smudge: 0.12,
    paint: LIT,
  });
  const plate = skin(tex, '01-black-vinyl', { chip: [0.12, 'vec3(.30,.28,.30)', 0], coat: 0.6, roughness: 0.3, envMapIntensity: 0.9, edge: true, smudge: 0.12, paint: LIT, groove: 'return p.z>-.12?cut(p.x,.013):0.;' });
  const boot = skin(tex, '01-black-vinyl', {
    chip: [0.2, 'vec3(.27,.24,.24)', 0],
    coat: 0.5,
    dust: 0.5,
    roughness: 0.28,
    // The toe cap ends in a seam that climbs over the foot.
    groove: 'return p.y<.56?cut(length((p-vec3(0.,.30,.16))*vec3(1.,.92,1.))-.455,.010)*step(p.z,.12):0.;',
    edge: true,
    // Scuffed along the sole and on the toe.
    paint: `float low=1.-smoothstep(.17,.30,p.y),toe=smoothstep(.36,.62,p.z)*(1.-smoothstep(.34,.52,p.y));
      float chip=smoothstep(.62,.95,mark*.85+low*.34+toe*.30);
      col=mix(col,vec3(.40,.35,.34),clamp(chip*.75+worn*.5,0.,.85));gRough+=chip*.4;`,
  });
  const white = skin(tex, '02-white-vinyl', {
    coat: 0.45,
    relief: 0.32,
    dust: 0.1,
    roughness: 0.34,
    color: '#faf1ea',
    scale: 0.8,
    edge: true,
    // Rubbed at the knuckles and finger tips.
    paint: `float rub=smoothstep(.50,.95,mark*.75+max(vEdge,0.)*.55);
      float line=smoothstep(.35,.8,gWear.g)*(.25+.75*max(vEdge,0.));
      col=mix(col,vec3(.50,.39,.35),clamp(rub*.42+line*.55,0.,.7));col=mix(col,col*vec3(.80,.72,.84),dirt*.9);gRough+=rub*.2;`,
  });
  const sole = skin(tex, '06-white-rubber', {
    grain: 0.004,
    roughness: 0.6,
    scale: 1.4,
    edge: true,
    color: '#f2eeee',
    groove: 'return p.y<.006&&abs(p.x)<.29&&abs(p.z-.05)<.36?cut(mod(p.z+.03,.16)-.08,.02):0.;',
    paint: `float e=1.-smoothstep(.0,.06,p.y);
      col=mix(col,vec3(.27,.21,.18),clamp(e*(.12+gWear.b*.5)+smoothstep(.58,.95,mark*.85+max(vEdge,0.)*.35)*.6,0.,.8));`,
  });
  const pink = skin(tex, '03-pink-enamel', {
    chip: [0.3, 'vec3(.55,.53,.52)', 0.9],
    coat: 0.8,
    roughness: 0.26,
    color: '#ffe0f2',
    edge: true,
    paint: 'float rub=smoothstep(.72,1.05,mark*.85+max(vEdge,0.)*.35);col=mix(col,vec3(.62,.42,.50),rub*.45);',
  });
  const steel = skin(tex, '05-brushed-steel', { rust: 0.75, grain: 0.0012, roughness: 0.24, metalness: 1, vertexColors: true, scale: 1.6, smudge: 0.2, paint: 'col*=1.6;col=mix(col,vec3(.16,.11,.09),smoothstep(.55,1.,gWear.b)*.35);' });
  // The spring is a darker steel than the rings.
  const wireSkin = skin(tex, '05-brushed-steel', { rust: 0.55, grain: 0.0012, roughness: 0.2, metalness: 1, vertexColors: true, scale: 1.6, smudge: 0.2, rest: true, color: '#94857b' });
  // The bowl: a white band under the rim, hot pink below it.
  const bowlSkin = skin(tex, '03-pink-enamel', {
    chip: [0.45, 'vec3(.55,.53,.52)', 0.9],
    coat: 0.8,
    second: '02-white-vinyl',
    roughness: 0.25,
    groove: `float back=p.z<0.?cut(p.x,.011):0.;
      float bib=p.z>0.?cut(length(vec2(p.x*.86,p.y+.02))-.43,.007)*.6:0.;return max(back,bib*step(p.y,-.20)*.8);`,
    color: '#fff4fa',
    paint: `float under=p.y+${(0.064 + BAND).toFixed(3)};float band=smoothstep(-.003,.003,under);col=mix(col,col2,band);
      // A fine dark line where the paints meet, chipped here and there.
      float seam=1.-smoothstep(.002,.007,abs(under));col*=1.-.35*seam;
      float rub=smoothstep(.70,1.,mark);col=mix(col,mix(vec3(.62,.42,.50),vec3(.45,.36,.33),band),rub*.4);`,
  });
  const rim = skin(tex, '01-black-vinyl', { chip: [0.35, 'vec3(.45,.44,.45)', 0.8], roughness: 0.36, edge: true, paint: SCUFF });
  const resin = skin(tex, '04-horn-resin', {
    relief: 0.25,
    dust: 0.05,
    roughness: 0.13,
    envMapIntensity: 0.45,
    smudge: 0.08,
    scratch: 0.1,
    rest: true,
    side: T.DoubleSide,
    scale: 0.7,
    uniforms: { uCharge: U.charge, uFlare: U.flare, uTime: U.time },
    head: 'uniform float uCharge,uFlare,uTime;',
    // Subsurface scattering, for this one part. The horn is close to a tube, so
    // the way light travels through it follows from its width: DYE takes out
    // green first, then blue, and thin places turn light while thick ones go deep.
    paint: `vec3 n=normalize(vNormal),v=normalize(vViewPosition);n*=dot(n,v)<0.?-1.:1.;
      float f=dot(n,v),s=vAlong.x,a=vAlong.y*6.28318;
      float thick=.95*max(1.-pow(abs(s-.4)/.62,2.2),.05);
      vec3 wisp=texture2D(tSkin2,vec2(vAlong.y*2.,s*.55-uTime*.05)).rgb;
      float cloud=clamp((wisp.g*.5+wisp.b*.8+col.b*.7-.16)*1.1,0.,1.);
      vec3 dye=vec3(.30,7.6,1.75)*(1.45-.85*cloud);
      vec3 through=exp(-dye*(thick*f+.22));
      vec3 seen=vec3(0.);
      #if NUM_DIR_LIGHTS > 0
      for(int i=0;i<NUM_DIR_LIGHTS;i++){
        vec3 l=directionalLights[i].direction;float nl=dot(n,l);
        // Light that sinks in and comes out next to where it fell, red furthest.
        vec3 soft=clamp((nl+vec3(.75,.30,.45))/(1.+vec3(.75,.30,.45)),0.,1.);
        // Light that went in on the far side and shines through.
        vec3 passed=exp(-dye*(thick*max(-nl,0.)+.16));
        float toward=pow(clamp(dot(v,-normalize(l+n*.35)),0.,1.),3.);
        seen+=directionalLights[i].color*(soft*soft*vec3(.24,.008,.06)+passed*(.05+.55*toward));
      }
      #endif
      // What stands behind him, bent and dyed.
      #ifdef ENVMAP_TYPE_PMREM
      vec3 bent=transformDirectionByInverseViewMatrix(refract(-v,n,.67),viewMatrix);
      seen+=textureLod(envMap,envMapRotation*bent,roughnessToMip(.42)).rgb*envMapIntensity*through*.8;
      #endif
      // The light of his own that lives inside, near the root.
      float heart=exp(-pow((s-.27)/.17,2.)),deep=thick*.5*(1.-.55*f);
      vec3 inner=exp(-dye*(deep+.10))*(.10+.95*heart*pow(f,2.2))*(.7+.6*cloud);
      float rim=smoothstep(.45,.95,1.-f);
      float crest=pow(abs(sin(a+.5)),160.)*smoothstep(.2,.45,s)*(1.-smoothstep(.82,1.,s));
      col=vec3(.30,.008,.09);
      // In strong sun the resin fills up with light, but never blows out.
      float most=max(seen.r,max(seen.g,seen.b));seen/=1.+1.5*max(most-.12,0.);
      float bright=smoothstep(.5,2.5,most);col*=1.-.8*bright;inner*=1.-.45*bright;
      seen*=mix(vec3(1.),mix(vec3(.62,.35,.5),vec3(1.25),clamp(cloud*1.1,0.,1.)*pow(f,.7)),bright);
      gGlow=seen+inner+vec3(.17,.002,.040)+vec3(1.,.10,.36)*(rim*.45+crest*.2)+vec3(1.,.72,.84)*heart*pow(f,12.)*.42;
      gGlow*=1.-.30*smoothstep(.30,.50,1.-f)*(1.-smoothstep(.55,.82,1.-f));gGlow*=mix(1.,.30+.95*heart*f*f+.75*rim+.55*cloud*cloud*f+1.2*crest,bright);gGlow+=vec3(1.,.42,.66)*heart*pow(f,4.)*.55*bright;gGlow*=1.+uFlare*.22;gGlow+=vec3(1.,.13,.10)*uCharge*(.20+.45*heart)+vec3(1.,.55,.50)*uCharge*heart*pow(f,2.)*.7;`,
  });
  // The light it throws into the air around itself.
  const halo = new T.MeshBasicMaterial({ color: '#ff2a86', transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  halo.onBeforeCompile = (h) => {
    Object.assign(h.uniforms, { uCharge: U.charge, uFlare: U.flare });
    h.vertexShader = ('attribute vec2 along;uniform float uFlare;varying float vF,vS;\n' + h.vertexShader)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal;')
      .replace('#include <begin_vertex>', 'vec3 transformed=position+normal*(.13+.07*uFlare)*(1.-.5*along.x);vS=along.x;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvF=abs(dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz)));');
    h.fragmentShader = 'uniform float uCharge,uFlare;varying float vF,vS;\n' + h.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor=vec4(outgoingLight,pow(vF,2.6)*(.24+.12*uFlare+.4*uCharge)*smoothstep(0.,.12,vS)*smoothstep(1.,.72,vS));');
  };
  halo.customProgramCacheKey = () => 'halo';
  const socket = skin(tex, '04-horn-resin', { roughness: 0.22, paint: 'col*=vec3(.26,.30,.30);gGlow=vec3(.11,.003,.05);' });

  // ---- head
  const turned = new T.SphereGeometry(1, 72, 48);
  turned.scale(...E);
  turned.computeVertexNormals();
  {
    // The sphere's own seam would show in computed normals.
    const p = turned.attributes.position,
      n = turned.attributes.normal,
      v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      v.set(v.x / E[0] ** 2, v.y / E[1] ** 2, v.z / E[2] ** 2).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
  // Ear covers: thick little shields.
  const ears = [-1, 1].map((d) =>
    sheet(28, 9, (u, v, o) => {
      const a = -u * PI * 2 * d,
        r = min(1, v * 1.5),
        k = pow(pow(abs(cos(a)), 3.4) + pow(abs(sin(a)), 3.4), -1 / 3.4);
      onHead(d * (85 + r * k * cos(a) * 13), -17 + r * k * sin(a) * 13.5 - cos(a) * sin(a) * 2, 0.058 * sqrt(max(0, 1 - pow(max(0, v * 1.5 - 1) * 2, 2))) * (v > 0.99 ? 0 : 1) - (v > 0.99 ? 0.02 : 0), o);
    }, false),
  );
  add(head, edges(mergeGeometries([bare(turned), ...ears.map(bare)]), 5, 14), skull, 'skull');
  // The brow plate is a second shell. Its lower edge rolls in over the eyes.
  const SPAN = 91;
  const browGeo = sheet(128, 26, (u, v, o) => {
    const lon = -SPAN + u * 2 * SPAN,
      edge = browEdge(lon),
      roll = v * 26;
    let lat, off;
    if (roll < 5) {
      const a = (roll / 5) * (PI / 2);
      lat = edge + 2.6 * (1 - cos(a));
      off = -0.01 + 0.066 * sin(a);
    } else {
      const t = (roll - 5) / 21;
      lat = edge + 2.6 + (89 - edge - 2.6) * t;
      off = 0.056 - 0.034 * ease(0, 0.75, t);
    }
    const side = ease(0, 3.2, SPAN - abs(lon));
    // Toward the top all the lines meet, so the side roll must fade there.
    off = off * side - 0.012 * (1 - side);
    // Down on the cheeks it sinks into the skull, so that no edge shows.
    const melt = ease(50, 64, abs(lon)) * ease(24, -10, lat);
    off = off * (1 - melt) - 0.008 * melt;
    onHead(lon, lat, off, o);
  }, false);
  add(head, edges(browGeo, 6, 18), plate, 'brow');

  const gaze = { value: new T.Vector2() },
    lid = { value: new T.Vector2(1.2, -1.2) },
    eyes = [-1, 1].map((d) => {
      const g = sheet(1, 1, () => {});
      const pos = [],
        uv = [],
        index = [],
        R = 14,
        N = 44,
        v = new T.Vector3();
      for (let j = 0; j <= R; j++)
        for (let i = 0; i <= N; i++) {
          const r = j / R,
            a = (i / N) * 2 * PI,
            x = r * cos(a),
            y = r * sin(a);
          onHead(d * EYE.lon + x * EYE.w, EYE.lat + y * EYE.h, r > 0.99 ? -0.012 : 0.006 + 0.04 * (1 - r ** 3), v);
          pos.push(v.x, v.y, v.z);
          uv.push(x, y);
          if (j < R && i < N) {
            const q = j * (N + 1) + i;
            index.push(q, q + N + 1, q + N + 2, q, q + N + 2, q + 1);
          }
        }
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(index);
      g.computeVertexNormals();
      const glint = { value: new T.Vector2() },
        m = new T.MeshStandardMaterial({ roughness: 0.09, envMapIntensity: 0.22 });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { tIris: { value: tex['07-iris'] }, tWhite: { value: tex['02-white-vinyl'] }, uGaze: gaze, uLid: lid, uGlint: glint, uSide: { value: d } });
        s.vertexShader = 'varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;');
        s.fragmentShader =
          `varying vec2 vQ;uniform sampler2D tIris,tWhite;uniform vec2 uGaze,uLid,uGlint;uniform float uSide;vec3 gEye;float gLid;
          float pane(vec2 w){vec2 a=abs(w);float e=.012;float box=smoothstep(.235+e,.235-e,a.x)*smoothstep(.245+e,.245-e,a.y);return box*smoothstep(.016-e*.5,.016+e,a.x)*smoothstep(.018-e*.5,.018+e,a.y);}
          ` +
          s.fragmentShader
            .replace(
              '#include <map_fragment>',
              `float r=length(vQ);vec2 g=vec2(-uSide*.297,.0)+uGaze;vec2 d=(vQ-g)/vec2(.69,.72);float q=length(d);
              vec3 white=texture2D(tWhite,vQ*.5).rgb*vec3(1.10,1.02,.96)*(1.-.22*smoothstep(.72,1.,r));
              // The painted pupil is 53 percent of the iris. Stretch it to 62.
              float ring=q<.62?q*.855:mix(.53,.955,(q-.62)/.38);
              vec3 iris=texture2D(tIris,d/max(q,1e-4)*ring*.5+.5).rgb*step(.0,q);
              // The brow throws its shade on the upper half, light gathers below.
              float sun=smoothstep(.75,-.75,d.y);iris*=mix(vec3(.24,.14,.36),vec3(1.4,.30,1.75),sun);
              float in1=1.-smoothstep(.985,1.0,q);
              vec3 c=mix(white,vec3(.012,.004,.010),1.-smoothstep(1.0,1.045,q));c=mix(c,iris,in1);
              float shade=smoothstep(1.05,.35,vQ.y);c*=mix(.62,1.,shade);
              c=mix(c,vec3(.006),smoothstep(.945,.975,r));
              gEye=iris*in1*sun*.75;
              vec2 w=d-uGlint;w=vec2(w.x*.985-w.y*.10,w.y*.985+w.x*.13);w.x*=1.+.12*w.y;
              float lite=pane(w)*in1;c=mix(c,vec3(1.),lite);gEye+=vec3(.75)*lite;
              vec2 w2=d-vec2(-uGlint.x*1.5,-uGlint.y*1.15);gEye+=vec3(.5,.2,.35)*smoothstep(.10,.02,length(w2))*.12*in1;
              float up=uLid.x-.18*vQ.x*uSide*-1.,lo=uLid.y;
              gLid=max(smoothstep(up-.012,up+.012,vQ.y),smoothstep(lo+.012,lo-.012,vQ.y));
              float crease=smoothstep(.05,.0,abs(vQ.y-up));
              c=mix(c,vec3(.010,.009,.013)*(1.-.6*crease),gLid);gEye*=1.-gLid;diffuseColor.rgb=c;`,
            )
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.3,gLid);')
            .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEye;');
      };
      m.customProgramCacheKey = () => 'eye';
      const o = add(head, g, m, 'eye');
      o.castShadow = false;
      const mid = onHead(d * (EYE.lon - 9.5), EYE.lat, 0),
        out = mid.clone().normalize();
      o.userData = { glint, mid, x: new T.Vector3(cos((EYE.lon - 9.5) * RAD), 0, -d * sin((EYE.lon - 9.5) * RAD)), y: new T.Vector3().crossVectors(out, new T.Vector3(cos((EYE.lon - 9.5) * RAD), 0, -d * sin((EYE.lon - 9.5) * RAD))) };
      return o;
    });

  // The grin: a hollow painted dark, teeth above, tongue below.
  const mouthGeo = sheet(20, 10, (u, v, o) => {
    const lat = -49 + (v - 0.5) * 24;
    // Equally wide all the way down, though the head narrows here.
    return onHead(1.2 + ((u - 0.5) * 25.5) / cos(lat * RAD), lat, 0.004, o);
  });
  const smile = { value: 1 };
  const mouthMat = new T.MeshStandardMaterial({ roughness: 0.35, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  mouthMat.onBeforeCompile = (s) => {
    s.uniforms.uOpen = smile;
    s.vertexShader = 'varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv*2.-1.;');
    s.fragmentShader =
      'varying vec2 vQ;uniform float uOpen;\n' +
      s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `vec2 q=vQ*vec2(1.13,1.12);
        float ax=abs(q.x),top=.30+.40*q.x*q.x+.07*q.x,bot=top-(1.16+.1*q.x*q.x)*uOpen*pow(max(0.,1.-pow(ax,2.6)),.62);
        float e=fwidth(q.y)*1.2+.01;float inn=smoothstep(top+e,top-e,q.y)*smoothstep(bot-e,bot+e,q.y)*step(abs(q.x),1.);
        float lip=smoothstep(top+.10+e,top+.10-e,q.y)*smoothstep(bot-.10-e,bot-.10+e,q.y)*smoothstep(1.10,1.02,ax);
        float depth=(top-q.y)/max(.05,top-bot);
        vec3 c=vec3(.20,.012,.045);
        float tongue=smoothstep(.34,.40,depth-.10*q.x*q.x);c=mix(c,vec3(.90,.15,.21)*(1.12-.3*depth),tongue);
        float teeth=smoothstep(.24,.20,depth-.05*q.x*q.x);c=mix(c,vec3(.88,.86,.88),teeth);
        c*=mix(.55,1.,smoothstep(0.,.14,min(top-q.y,q.y-bot)));
        diffuseColor=vec4(mix(vec3(.004),c,inn),lip);vec3 gMouth=c*inn*.45;`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gMouth;');
  };
  add(head, mouthGeo, mouthMat, 'mouth').castShadow = false;

  // Where the horn plugs in.
  const plugGeo = sheet(40, 8, (u, v, o) => {
    const a = -u * PI * 2,
      r = min(1, v * 1.16);
    onHead(180 + r * cos(a) * 28.5, -4 + r * sin(a) * 27, v === 1 ? -0.02 : 0.03 * sqrt(1 - pow(r, 8)) + 0.004, o);
  }, false);
  add(head, plugGeo, socket, 'plug');
  const S = (lon, lat, off, spin, s) => screw(spin, onHead(lon, lat, off), onHead(lon, lat, 0), s);
  add(
    head,
    mergeGeometries([S(0, 75, 0.02, 0.5, 1.45), S(180 - 23.5, -1, 0.03, 0.3, 1.08), S(180 + 23.5, -1, 0.03, 0.9, 1.08), S(180, -23.5, 0.028, 0.05, 1.12), S(-85, -17, 0.04, 0.4, 1.35), S(85, -17, 0.04, 1.1, 1.35), tint(lathe([[0.4, -0.86], [0.405, -0.905], [0.37, -0.935], [0.28, -0.94]], 32), '#ffffff')]),
    steel,
    'head-steel',
  );

  // ---- horn
  // Rest line of the horn from the back of the head to the tip.
  const LINE = new T.CatmullRomCurve3([[0, -0.24, -0.78], [-0.08, 0.1, -1.1], [-0.44, 0.54, -1.27], [-0.83, 1.08, -1.2], [-0.99, 1.66, -0.98], [-0.98, 2.24, -0.74]].map((p) => new T.Vector3(...p)), false, 'centripetal');
  const RINGS = 34,
    SIDES = 28,
    WIDE = [0.23, 0.32, 0.385, 0.44, 0.475, 0.455, 0.395, 0.305, 0.205, 0.115, 0.022];
  const spine = [];
  for (let j = 0; j <= RINGS; j++) {
    const s = 1 - pow(1 - j / RINGS, 1.15),
      f = s * (WIDE.length - 1),
      i = min(WIDE.length - 2, f | 0),
      at = (k) => WIDE[clamp(k, 0, WIDE.length - 1)],
      t = f - i,
      [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    spine.push({ s, p: LINE.getPoint(s), w: 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t) });
  }
  const hornGeo = sheet(SIDES, RINGS, () => {}),
    hornPos = hornGeo.attributes.position;
  {
    const along = [];
    for (let j = 0; j <= RINGS; j++) for (let i = 0; i <= SIDES; i++) along.push(spine[j].s, i / SIDES);
    hornGeo.setAttribute('along', new T.Float32BufferAttribute(along, 2));
  }
  const pts = spine.map(() => new T.Vector3()),
    tan = new T.Vector3(),
    wide = new T.Vector3(),
    deep = new T.Vector3(),
    X = new T.Vector3(1, 0, 0);
  // `lean(s)` is 1 for the pose on the sheet and -1 for its mirror image.
  // `stream` runs from 0, standing up, to 1, blown out behind him like a flame.
  const FLAME = new T.CatmullRomCurve3([[0, -0.24, -0.78], [-0.05, -0.05, -1.2], [-0.2, 0.22, -1.75], [-0.32, 0.3, -2.4], [-0.4, 0.55, -3.0], [-0.42, 1.12, -3.4]].map((p) => new T.Vector3(...p)), false, 'centripetal');
  const flame = spine.map(({ s }) => FLAME.getPoint(s));
  function bendHorn(lean, push, flare, stream = 0) {
    spine.forEach(({ s, p }, j) => {
      const o = push(s);
      const y = p.y + (p.y + 0.2) * flare * 0.1 * s;
      pts[j].set(mix(p.x, flame[j].x, stream) * lean(s) + o[0], mix(y, flame[j].y, stream) + o[1], mix(p.z, flame[j].z, stream) + o[2]);
    });
    skinHorn((j) => spine[j].w * (1 + flare * 0.1 * sin(j * 0.5)) * (1 - 0.18 * stream));
  }
  // The horn along given points of the head, from root to tip, `wide` thick there: for a painted pose.
  const line = new T.CatmullRomCurve3();
  function layHorn(points, wide) {
    line.points = points;
    const last = points.length - 1;
    for (let j = 0; j <= RINGS; j++) line.getPoint(j / RINGS, pts[j]);
    skinHorn((j) => {
      const u = (j / RINGS) * last,
        k = min(last - 1, Math.floor(u)),
        f = u - k;
      return mix(wide[k], wide[k + 1], f * f * (3 - 2 * f) * 0.5 + f * 0.5);
    });
  }
  function skinHorn(width) {
    let n = 0;
    for (let j = 0; j <= RINGS; j++) {
      tan.subVectors(pts[min(RINGS, j + 1)], pts[max(0, j - 1)]).normalize();
      wide.copy(X).addScaledVector(tan, -X.dot(tan)).normalize();
      deep.crossVectors(tan, wide);
      const w = width(j),
        end = j === 0 ? 0 : 1;
      for (let i = 0; i <= SIDES; i++) {
        const a = (i / SIDES) * 2 * PI,
          c = cos(a),
          q = sin(a),
          // A soft ridge runs up the front and the back.
          k = w * end * (1 + 0.05 * pow(abs(q), 24)),
          v = pts[j];
        hornPos.setXYZ(n++, v.x + (wide.x * c + deep.x * q * 0.92) * k, v.y + (wide.y * c + deep.y * q * 0.92) * k, v.z + (wide.z * c + deep.z * q * 0.92) * k);
      }
    }
    hornPos.needsUpdate = true;
    hornGeo.computeVertexNormals();
    // Join the normals where the sheet closes.
    const N = hornGeo.attributes.normal;
    for (let j = 0; j <= RINGS; j++) {
      const a = j * (SIDES + 1),
        b = a + SIDES,
        x = N.getX(a) + N.getX(b),
        y = N.getY(a) + N.getY(b),
        z = N.getZ(a) + N.getZ(b),
        l = Math.hypot(x, y, z) || 1;
      N.setXYZ(a, x / l, y / l, z / l);
      N.setXYZ(b, x / l, y / l, z / l);
    }
  }
  bendHorn(() => 1, () => [0, 0, 0], 0);
  hornGeo.setAttribute('rest', hornPos.clone());
  const horn = add(head, hornGeo, resin, 'horn');
  horn.frustumCulled = false;
  const air = add(head, hornGeo, halo, 'halo');
  air.frustumCulled = air.castShadow = air.receiveShadow = false;

  // ---- bowl
  const hw = 0.55,
    deepest = 0.53,
    dish = [];
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * (PI / 2);
    dish.push([hw * pow(sin(a), 2 / 2.12), -0.02 - (deepest - 0.02) * pow(max(0, cos(a)), 2 / 2.12)]);
  }
  add(body, lathe(dish, 56), bowlSkin, 'bowl');
  add(body, edges(lathe([[hw - 0.004, -0.064], [hw + 0.003, -0.06], [hw + 0.008, -0.03], [hw + 0.003, 0.002], [hw - 0.02, 0.012], [hw - 0.06, 0.002], [hw - 0.08, -0.03], [0, -0.03]], 56), 8, 40), rim, 'rim');
  const on = (x, y, back) => {
    const r = hw * pow(1 - pow(-y / deepest, 2.12), 1 / 2.12);
    return new T.Vector3(x, y, sqrt(max(0, r * r - x * x)) * (back ? -1 : 1));
  };
  const small = [on(-0.36, -0.28), on(0.36, -0.28), on(0, -0.28, true)];
  add(body, mergeGeometries([...small.map((v, i) => screw(0.4 * i, v.clone().multiplyScalar(0.995), new T.Vector3(v.x, v.y * 0.55, v.z), i === 2 ? 1.1 : 0.62, i === 2 ? '#ffffff' : '#c81f74')), tint(lathe([[0.42, -0.04], [0.425, 0.012], [0.4, 0.034], [0.3, 0.036], [0.27, 0.0]], 36), '#ffffff')]), steel, 'bowl-steel');

  // ---- spring
  const COIL = 120,
    TUBE = 8,
    TURNS = 2.7;
  const coilGeo = sheet(TUBE, COIL, () => {});
  // The inside of the coil stays in the dark.
  const shade = [];
  for (let i = 0; i <= COIL; i++) for (let k = 0; k <= TUBE; k++) shade.push(...[1, 0.96, 0.92].map((c) => c * (0.62 - 0.45 * cos((k / TUBE) * 2 * PI))));
  coilGeo.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
  // Its scratches stay on the wire when it stretches.
  const flat = [],
    onWire = [];
  for (let i = 0; i <= COIL; i++)
    for (let k = 0; k <= TUBE; k++) {
      flat.push((k / TUBE) * 0.3, i * 0.06, 0);
      onWire.push(i / COIL, k / TUBE);
    }
  coilGeo.setAttribute('rest', new T.Float32BufferAttribute(flat, 3));
  coilGeo.setAttribute('along', new T.Float32BufferAttribute(onWire, 2));
  const coil = add(root, coilGeo, wireSkin, 'coil');
  coil.frustumCulled = false;
  const from = new T.Vector3(),
    to = new T.Vector3(),
    upA = new T.Vector3(),
    upB = new T.Vector3(),
    mid = new T.Vector3(),
    axis = new T.Vector3(),
    ex = new T.Vector3(),
    ez = new T.Vector3(),
    wire = Array.from({ length: COIL + 1 }, () => new T.Vector3());
  // Pulled long, a real spring gets thin. This one may get fatter instead.
  const spring = { turns: TURNS, wide: 0.325, thick: 0.041 };
  function wind() {
    body.updateMatrix();
    head.updateMatrix();
    from.set(0, 0.055, 0).applyMatrix4(body.matrix);
    to.set(0, -0.955, 0).applyMatrix4(head.matrix);
    upA.set(0, 1, 0).transformDirection(body.matrix);
    upB.set(0, 1, 0).transformDirection(head.matrix);
    const len = from.distanceTo(to);
    for (let i = 0; i <= COIL; i++) {
      const t = i / COIL,
        // The end turns lie flat against their collars.
        h = clamp((t - 0.09) / 0.82),
        a = t * spring.turns * 2 * PI + 0.6,
        r = spring.wide - 0.015 * sin(h * PI);
      const h00 = (1 + 2 * h) * (1 - h) * (1 - h),
        h10 = h * (1 - h) * (1 - h) * len,
        h01 = h * h * (3 - 2 * h),
        h11 = h * h * (h - 1) * len;
      mid.set(0, 0, 0).addScaledVector(from, h00).addScaledVector(upA, h10).addScaledVector(to, h01).addScaledVector(upB, h11);
      axis.copy(upA).lerp(upB, h).normalize();
      ex.set(1, 0, 0).addScaledVector(axis, -axis.x).normalize();
      ez.crossVectors(ex, axis);
      wire[i].copy(mid).addScaledVector(ex, cos(a) * r).addScaledVector(ez, sin(a) * r);
    }
    const P = coilGeo.attributes.position,
      N = coilGeo.attributes.normal;
    let n = 0;
    for (let i = 0; i <= COIL; i++) {
      tan.subVectors(wire[min(COIL, i + 1)], wire[max(0, i - 1)]).normalize();
      const h = i / COIL;
      axis.copy(upA).lerp(upB, h).normalize();
      ex.crossVectors(tan, axis).normalize();
      ez.crossVectors(ex, tan);
      for (let k = 0; k <= TUBE; k++) {
        const a = (k / TUBE) * 2 * PI,
          c = cos(a),
          q = sin(a),
          x = ex.x * c + ez.x * q,
          y = ex.y * c + ez.y * q,
          z = ex.z * c + ez.z * q;
        const r = i % COIL ? spring.thick : 0;
        P.setXYZ(n, wire[i].x + x * r, wire[i].y + y * r, wire[i].z + z * r);
        N.setXYZ(n++, x, y, z);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }

  // ---- boots, built for his left (+x) and mirrored
  const bootGeo = mesh(
    above(0.135, melt(0.035, melt(0.1, ball(0, 0.27, 0.13, 0.425, 0.325, 0.47), ball(-0.02, 0.28, -0.16, 0.36, 0.29, 0.31)), melt(0.06, ball(-0.12, 0.44, -0.08, 0.325, 0.28, 0.34), ball(-0.125, 0.56, -0.08, 0.3, 0.14, 0.31)), ball(-0.155, 0.735, -0.07, 0.245, 0.13, 0.25))),
    [-0.52, 0.09, -0.56],
    [0.5, 0.95, 0.66],
    0.05,
  );
  const soleGeo = lathe([[0, 0], [0.42, 0], [0.452, 0.018], [0.463, 0.05], [0.463, 0.125], [0.452, 0.155], [0.42, 0.168], [0.3, 0.168]], 48);
  soleGeo.scale(1, 1, 1.13).translate(0, 0, 0.05);
  soleGeo.computeVertexNormals();
  edges(bootGeo, 2.6, 9);
  edges(soleGeo, 4, 14);
  const mirrored = (g) => {
    const m = g.clone().scale(-1, 1, 1),
      i = m.index.array;
    for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
    return m;
  };
  const bolt = screw(0.6, new T.Vector3(0.335, 0.385, -0.16), new T.Vector3(0.95, 0.32, -0.25), 1.45);
  const boots = [-1, 1].map((d) => {
    const g = new T.Group();
    root.add(g);
    const pick = (x) => (d > 0 ? x : mirrored(x));
    add(g, pick(bootGeo), boot, 'boot');
    add(g, pick(soleGeo), sole, 'sole');
    add(g, pick(bolt), steel, 'bolt');
    return g;
  });

  // ---- hands, the same way. The thumb points at his body.
  const wrist = new T.Matrix4().compose(new T.Vector3(-0.12, 0.275, -0.01), new T.Quaternion().setFromEuler(new T.Euler(-0.02, 0, 0.4)), new T.Vector3(1.13, 1, 1.05));
  // The palm (-z) is hollow like the inside of a bowl. Each finger has two joints
  // and folds into it. t is 0 for the open hand and 1 for the fist.
  const FINGERS = [
    // knuckle and lean of the open finger, then of the closed one, and its length
    [[-0.165, -0.29, 0.03], -0.14, [-0.215, -0.17, 0.06], 0.0, 0.235],
    [[0.145, -0.29, 0.03], 0.13, [0.01, -0.19, 0.07], 0.0, 0.235],
    [[0.31, -0.08, 0.02], 0.98, [0.23, -0.16, 0.05], 0.0, 0.2],
  ];
  const THUMB = [
    [[-0.29, 0.03, -0.02], [-0.4, -0.09, -0.08], [-0.49, -0.21, -0.17]],
    [[-0.26, 0.05, -0.08], [-0.33, -0.09, -0.21], [-0.12, -0.17, -0.335]],
  ];
  const hand = (t) => {
    // The open fingers start further out, so their first bone is shorter.
    const lerp3 = (a, b) => a.map((v, n) => mix(v, b[n], t));
    const bones = FINGERS.map(([a, la, b, lb, len]) => {
      const lean = mix(la, lb, t),
        first = mix(0.12, 1.3, t),
        second = first + mix(0.42, 1.65, t),
        along = (o, f, l) => [o[0] + sin(lean) * cos(f) * l, o[1] - cos(lean) * cos(f) * l, o[2] - sin(f) * l],
        k = lerp3(a, b),
        m = along(k, first, len * mix(0.68, 1, t)),
        e = along(m, second, len * 0.92);
      return melt(0.03, rod(k, m, 0.15, 0.158), rod(m, e, 0.158, 0.17));
    });
    const [a, b, c] = THUMB[0].map((v, n) => lerp3(v, THUMB[1][n])),
      thumb = melt(0.05, rod(a, b, 0.135, 0.14), rod(b, c, 0.14, 0.15)),
      palm = melt(0.1, ball(0, -0.02, 0, 0.385, mix(0.35, 0.31, t), mix(0.215, 0.27, t)), ball(-0.05, 0.17, 0, 0.27, 0.19, 0.205)),
      // Pads around a shallow hollow, like a real palm: the ball of the thumb,
      // the heel of the hand and a cushion under the fingers.
      pads = melt(0.1, ball(-0.19, 0.02, -0.12, 0.15, 0.2, 0.125), ball(0.17, 0.06, -0.09, 0.14, 0.2, 0.125), ball(0.03, mix(-0.24, -0.2, t), -0.115, 0.27, 0.095, 0.1)),
      digits = melt(mix(0.07, 0.022, t), ...bones, thumb),
      bowl = ball(-0.01, -0.05, -0.375, 0.26, 0.235, 0.285);
    // The hollow has no edge: it fades out into the pads.
    return (p) => {
      const d = palm(p),
        e = -bowl(p),
        h = max(0.2 - abs(d - e), 0) / 0.2,
        cut = max(d, e) + h * h * 0.2 * 0.25,
        q = pads(p),
        w = max(0.11 - abs(cut - q), 0) / 0.11,
        base = min(cut, q) - w * w * 0.11 * 0.25,
        own = digits(p),
        k = mix(0.075, 0.03, t),
        j = max(k - abs(base - own), 0) / k;
      return min(base, own) - j * j * k * 0.25;
    };
  };
  // The finished fist is its own shape: one full, soft ball with three fat fingers rolled in
  // and the thumb folded under them, straight in front of the wrist.
  const fist = (() => {
    const full = melt(0.12, ball(0, -0.12, 0, 0.4, 0.34, 0.31), ball(0, 0.08, 0, 0.3, 0.2, 0.29)),
      rolled = [[-0.235, 0.0, 0.17], [0.02, -0.035, 0.18], [0.265, 0.01, 0.165]].map(([x, y, r]) => melt(0.1, rod([x * 0.9, y - 0.2, 0.17], [x, y - 0.4, -0.04], r, r * 1.04), rod([x, y - 0.4, -0.04], [x * 0.94, y - 0.27, -0.27], r * 1.04, r * 0.94))),
      under = melt(0.1, rod([-0.33, 0.0, -0.1], [-0.31, -0.13, -0.33], 0.145, 0.15), rod([-0.31, -0.13, -0.33], [-0.04, -0.19, -0.44], 0.15, 0.135)),
      digits = melt(0.014, ...rolled, under);
    // Stuffed: what sticks out is pressed back into one round shape, and the creases stay.
    const neck = rod([0, 0.02, 0], [0, 0.12, 0], 0.31, 0.3),
      all = melt(0.05, full, digits),
      round = ball(0, -0.15, -0.03, 0.455, 0.435, 0.415);
    return melt(0.06, neck, (p) => {
      const a = all(p),
        b = round(p),
        h = max(0.14 - abs(a - b), 0) / 0.14;
      return max(a, b) + h * h * 0.14 * 0.25;
    });
  })();
  const folding = (t) => {
    const open = hand(t),
      k = clamp((t - 0.55) / 0.45);
    return k === 0 ? open : k === 1 ? fist : (p) => mix(open(p), fist(p), k);
  };
  // Closing the hand flips through eight steps of the fold.
  const STEPS = 8;
  const CLOSE = Array.from({ length: STEPS }, (_, n) => edges(mesh(folding(n / (STEPS - 1)), [-0.72, -0.86, -0.7], [0.8, 0.46, 0.42], 0.044), 2.6, 6.5));
  const cuff = (m) => ({
    steel: mergeGeometries([
      tint(lathe([[0.285, 0.07], [0.312, 0.075], [0.318, 0.095], [0.318, 0.215], [0.312, 0.235], [0.292, 0.24], [0.272, 0.228], [0.268, 0.1]], 40), '#ffffff'),
      tint(lathe([[0.27, 0.1], [0.0, 0.1]], 24), '#141216'),
      screw(0.7, new T.Vector3(0.07, 0.155, 0.309), new T.Vector3(0.2, 0, 1), 0.85),
    ]).applyMatrix4(m),
    pink: bare(new T.TorusGeometry(0.283, 0.05, 12, 44).rotateX(PI / 2).translate(0, 0.035, 0)).applyMatrix4(m),
  });
  const band = cuff(wrist);
  edges(band.pink, 14, 30);
  const wristAt = new T.Matrix4(),
    unwrist = wrist.clone().invert();
  const hands = [-1, 1].map((d) => {
    const g = new T.Group(),
      pick = (x) => (d > 0 ? x : mirrored(x)),
      mitts = CLOSE.map((c) => add(g, pick(c), white, 'hand'));
    const cuffs = [add(g, pick(band.steel), steel, 'cuff'), add(g, pick(band.pink), pink, 'ring')],
      side = new T.Matrix4().makeScale(d, 1, 1);
    root.add(g);
    // 0 is open, 1 a fist.
    // The wrist straightens as the hand closes, so that the fist sits square in its cuff.
    const close = (t) => {
      const n = Math.round(clamp(t) * (STEPS - 1)),
        k = clamp((n / (STEPS - 1) - 0.4) / 0.6);
      mitts.forEach((m, i) => (m.visible = i === n));
      wristAt.compose(new T.Vector3(mix(-0.12, 0, k), mix(0.275, 0.19, k), mix(-0.01, 0, k)), new T.Quaternion().setFromEuler(new T.Euler(-0.02 * (1 - k), 0, 0.4 * (1 - k))), new T.Vector3(mix(1.13, 1.16, k), 1, mix(1.05, 1.14, k)));
      wristAt.multiply(unwrist);
      if (d < 0) wristAt.premultiply(side).multiply(side);
      for (const c of cuffs) {
        c.matrixAutoUpdate = false;
        c.matrix.copy(wristAt);
        c.matrixWorldNeedsUpdate = true;
      }
    };
    close(0);
    return { g, close, d };
  });

  const eyeToCam = new T.Vector3(),
    inv = new T.Matrix4();
  // Slide the window's reflection as the camera goes around him.
  function glints(camera) {
    head.updateWorldMatrix(true, false);
    inv.copy(head.matrixWorld).invert();
    const c = camera.getWorldPosition(new T.Vector3()).applyMatrix4(inv);
    for (const o of eyes) {
      const { glint, mid: m, x, y } = o.userData;
      eyeToCam.subVectors(c, m).normalize();
      glint.value.set(clamp((x.z > 0 ? -0.345 : -0.245) + 0.12 * eyeToCam.dot(x), -0.42, 0.42), clamp((x.z > 0 ? 0.42 : 0.28) + 0.2 * eyeToCam.dot(y), 0.1, 0.6));
    }
  }
  // Shade in the corners, with everything in its place on the sheet.
  body.position.y = REST.bowl;
  head.position.y = REST.head;
  boots.forEach((b, n) => b.position.set((n ? 1 : -1) * REST.foot[0], 0, REST.foot[2]));
  root.updateMatrixWorld(true);
  const solid = [];
  for (const g of [body, head, ...boots]) g.traverse((o) => o.isMesh && o !== horn && o !== air && solid.push(o));
  bakeShade(solid, solid);
  for (const { g } of hands) {
    const [cuffs, mitts] = [g.children.filter((o) => o.name !== 'hand'), g.children.filter((o) => o.name === 'hand')];
    for (const m of mitts) bakeShade([m, ...cuffs], [m]);
    bakeShade([mitts[0], ...cuffs], cuffs);
  }
  return { root, body, head, boots, hands, horn, bendHorn,
    layHorn, wind, spring, glints, gaze, lid, smile, U };
}
