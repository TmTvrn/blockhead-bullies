// The hero, measured off assets/requests/hero-final/v1/hero-final.png.
// One unit is 100 pixels of that sheet, y is up from the soles, he faces +z.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { skin } from './surface.js';
import { ball, melt, mesh, rod, above } from './solid.js';

const { sin, cos, abs, min, max, pow, sqrt, PI, exp } = Math;
const RAD = PI / 180;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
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
function screw(spin, at, out, s = 1) {
  const head = tint(lathe([[0.062, -0.02], [0.064, 0.012], [0.056, 0.026], [0.03, 0.035], [0, 0.036]], 18), '#ffffff'),
    slot = (r) => tint(bare(new T.BoxGeometry(0.066, 0.006, 0.017).rotateY(r).translate(0, 0.0355, 0)), '#0b0a0c');
  return move(mergeGeometries([head, slot(0), slot(PI / 2)]), placed(at, out, spin, s));
}

// Lower edge of the brow plate, in degrees above the middle of the head.
function browEdge(lon) {
  // A straight, steep V as seen from the front.
  const a = abs(lon),
    x = 0.97 * sin(min(a, 62) * RAD),
    line = Math.asin(clamp((-0.275 + 1.07 * x - 0.45 * x * x) / 0.97, -1, 1)) / RAD;
  // Past its peak the plate follows the outline of the eye down to the cheek.
  const e = (a - EYE.lon) / (EYE.w + 0.6),
    rim = EYE.lat + (EYE.h + 0.6) * (abs(e) < 1 ? sqrt(1 - e * e) : 0),
    cheek = rim - 30 * ease(EYE.lon + EYE.w - 0.5, EYE.lon + EYE.w + 9, a);
  return a < EYE.lon ? line : min(line, cheek);
}
const EYE = { lon: 31, lat: -8.5, w: 29, h: 31 };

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
  const black = skin(tex, '01-black-vinyl', { roughness: 0.27, envMapIntensity: 0.9 });
  const skull = skin(tex, '01-black-vinyl', {
    roughness: 0.27,
    envMapIntensity: 0.9,
    groove: `float back=p.z<0.?cut(p.x,.011):0.;float lon=atan(abs(p.x),p.z);
      float low=p.y<-.2?cut((lon-1.60)*length(p.xz),.010):0.;return max(back,low);`,
  });
  const plate = skin(tex, '01-black-vinyl', { roughness: 0.27, envMapIntensity: 0.9, groove: 'return p.z>-.12?cut(p.x,.013):0.;' });
  const boot = skin(tex, '01-black-vinyl', {
    roughness: 0.24,
    // The toe cap ends in a seam that climbs over the foot.
    groove: 'return p.y<.56?cut(length((p-vec3(0.,.30,.16))*vec3(1.,.92,1.))-.455,.010)*step(p.z,.12):0.;',
    paint: `float low=1.-smoothstep(.17,.25,p.y);float chip=smoothstep(.12,.5,gWear.g+gWear.b*.5)*low;
      col=mix(col,vec3(.42,.37,.36),chip*.55);gRough+=chip*.4;`,
  });
  const white = skin(tex, '02-white-vinyl', {
    roughness: 0.4,
    color: '#e9e5ea',
    scale: 0.8,
    paint: 'float dirt=smoothstep(.25,.6,gWear.g);col=mix(col,vec3(.42,.33,.28),dirt*.4);',
  });
  const sole = skin(tex, '06-white-rubber', {
    roughness: 0.6,
    scale: 1.4,
    paint: 'float e=1.-smoothstep(.0,.05,p.y);col=mix(col,vec3(.24,.19,.17),clamp(e*.5*(gWear.b*2.5+.25)+smoothstep(.2,.6,gWear.g)*.35,0.,.8));',
  });
  const pink = skin(tex, '03-pink-enamel', { roughness: 0.26 });
  const steel = skin(tex, '05-brushed-steel', { roughness: 0.24, metalness: 1, vertexColors: true, scale: 1.6, smudge: 0.2 });
  // The bowl: a white band under the rim, hot pink below it.
  const bowlSkin = skin(tex, '03-pink-enamel', {
    second: '02-white-vinyl',
    roughness: 0.25,
    groove: `float back=p.z<0.?cut(p.x,.011):0.;
      float bib=p.z>0.?cut(length(vec2(p.x*.86,p.y+.02))-.43,.007)*.6:0.;return max(back,bib*step(p.y,-.12)*.8);`,
    paint: 'float band=smoothstep(-.137,-.131,p.y);col=mix(col,col2,band);',
  });
  const rim = skin(tex, '01-black-vinyl', { roughness: 0.42 });
  const resin = skin(tex, '04-horn-resin', {
    roughness: 0.16,
    envMapIntensity: 0.7,
    rest: true,
    side: T.DoubleSide,
    scale: 0.55,
    uniforms: { uCharge: U.charge, uFlare: U.flare },
    head: 'uniform float uCharge,uFlare;',
    // Thin edges let light through; deep inside sits a warm glow.
    paint: `float f=abs(dot(normalize(vNormal),normalize(vViewPosition)));float s=vAlong.x;
      float edge=pow(1.-f,2.),a=vAlong.y*6.28318;
      float ember=exp(-pow((s-.36)/.16,2.));
      float streak=ember*pow(f,14.);ember*=pow(f,3.);
      float ridge=pow(max(0.,abs(sin(a))),260.)*smoothstep(.2,.45,s)*(1.-smoothstep(.8,1.,s));
      vec3 hot=vec3(1.,.016,.31),deep=vec3(.62,.022,.27);
      vec3 body=mix(hot,deep,clamp(f*1.15*smoothstep(.36,.74,s),0.,1.))*(.72+.36*col.r);
      // A bright lip runs around the outline, with a darker line inside it.
      float lip=smoothstep(.62,.80,1.-f),moat=smoothstep(.36,.52,1.-f)*(1.-lip);
      col=body*.42*(1.-.3*moat);
      gGlow=body*(.42-.14*moat)+hot*edge*.35+vec3(1.,.10,.44)*lip*.5+vec3(1.,.16,.52)*ember*.42+vec3(1.,.72,.88)*streak*.55+vec3(1.,.25,.55)*ridge*.22;
      gGlow*=1.+uFlare*.35;gGlow+=hot*uCharge*(.5+1.6*ember)+vec3(1.,.6,.8)*uCharge*ember*.9;`,
  });
  const socket = skin(tex, '04-horn-resin', { roughness: 0.22, paint: 'col*=vec3(.24,.14,.24);gGlow=vec3(.12,.004,.05);' });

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
    sheet(18, 8, (u, v, o) => {
      const a = u * PI * 2 * d,
        r = min(1, v * 1.5),
        k = pow(pow(abs(cos(a)), 3.4) + pow(abs(sin(a)), 3.4), -1 / 3.4);
      onHead(d * (91 + r * k * cos(a) * 9.5), -17 + r * k * sin(a) * 14 - cos(a) * sin(a) * 2, 0.055 * sqrt(max(0, 1 - pow(max(0, v * 1.5 - 1) * 2, 2))) * (v > 0.99 ? 0 : 1) - (v > 0.99 ? 0.02 : 0), o);
    }, false),
  );
  add(head, mergeGeometries([bare(turned), ...ears.map(bare)]), skull, 'skull');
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
    // Down on the cheeks it lies almost level with the skull.
    if (off > 0.012) off = 0.012 + (off - 0.012) * (1 - 0.8 * ease(60, 70, abs(lon)) * (1 - ease(4, 50, lat)));
    onHead(lon, lat, off, o);
  }, false);
  add(head, browGeo, plate, 'brow');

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
        m = new T.MeshStandardMaterial({ roughness: 0.09, envMapIntensity: 0.35 });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { tIris: { value: tex['07-iris'] }, tWhite: { value: tex['02-white-vinyl'] }, uGaze: gaze, uLid: lid, uGlint: glint, uSide: { value: d } });
        s.vertexShader = 'varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;');
        s.fragmentShader =
          `varying vec2 vQ;uniform sampler2D tIris,tWhite;uniform vec2 uGaze,uLid,uGlint;uniform float uSide;vec3 gEye;float gLid;
          float pane(vec2 w){vec2 a=abs(w);float e=.012;float box=smoothstep(.185+e,.185-e,a.x)*smoothstep(.215+e,.215-e,a.y);return box*smoothstep(.016-e*.5,.016+e,a.x)*smoothstep(.018-e*.5,.018+e,a.y);}
          ` +
          s.fragmentShader
            .replace(
              '#include <map_fragment>',
              `float r=length(vQ);vec2 g=vec2(-uSide*.24,.005)+uGaze;vec2 d=(vQ-g)/vec2(.70,.70);float q=length(d);
              vec3 white=texture2D(tWhite,vQ*.5).rgb*vec3(1.,.985,1.)*(1.-.30*smoothstep(.72,1.,r));
              vec3 iris=texture2D(tIris,d*.496+.5).rgb;
              // The brow throws its shade on the upper half, light gathers below.
              float sun=smoothstep(.6,-.8,d.y);iris*=mix(.16,1.25,sun);
              float in1=1.-smoothstep(.985,1.0,q);
              vec3 c=mix(white,vec3(.012,.004,.010),1.-smoothstep(1.0,1.045,q));c=mix(c,iris,in1);
              float shade=smoothstep(1.05,.35,vQ.y);c*=mix(.62,1.,shade);
              c=mix(c,vec3(.006),smoothstep(.945,.975,r));
              gEye=iris*in1*sun*.6;
              vec2 w=d-uGlint;w=vec2(w.x*.985-w.y*.10,w.y*.985+w.x*.13);w.x*=1.+.12*w.y;
              float lite=pane(w)*in1;c=mix(c,vec3(1.),lite);gEye+=vec3(.75)*lite;
              vec2 w2=d-vec2(-uGlint.x*1.5,-uGlint.y*1.15);gEye+=vec3(.5,.2,.35)*smoothstep(.10,.02,length(w2))*.35*in1;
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
      const mid = onHead(d * (EYE.lon - 7.7), EYE.lat, 0),
        out = mid.clone().normalize();
      o.userData = { glint, mid, x: new T.Vector3(cos((EYE.lon - 7.7) * RAD), 0, -d * sin((EYE.lon - 7.7) * RAD)), y: new T.Vector3().crossVectors(out, new T.Vector3(cos((EYE.lon - 7.7) * RAD), 0, -d * sin((EYE.lon - 7.7) * RAD))) };
      return o;
    });

  // The grin: a hollow painted dark, teeth above, tongue below.
  const mouthGeo = sheet(20, 10, (u, v, o) => onHead(1.5 + (u - 0.5) * 36, -44.5 + (v - 0.5) * 29, 0.004, o));
  const smile = { value: 1 };
  const mouthMat = new T.MeshStandardMaterial({ roughness: 0.35, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  mouthMat.onBeforeCompile = (s) => {
    s.uniforms.uOpen = smile;
    s.vertexShader = 'varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv*2.-1.;');
    s.fragmentShader =
      'varying vec2 vQ;uniform float uOpen;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `vec2 q=vQ*vec2(1.13,1.12);
        float top=.46+.15*q.x*q.x+.16*q.x,bot=top-(1.30*uOpen)*pow(max(0.,1.-q.x*q.x),.52);
        float e=fwidth(q.y)*1.2+.01;float inn=smoothstep(top+e,top-e,q.y)*smoothstep(bot-e,bot+e,q.y)*step(abs(q.x),1.);
        float lip=smoothstep(top+.16+e,top+.16-e,q.y)*smoothstep(bot-.13-e,bot-.13+e,q.y)*smoothstep(1.13,1.05,abs(q.x));
        float depth=(top-q.y)/max(.05,top-bot);
        vec3 c=vec3(.20,.012,.045);
        float tongue=smoothstep(.02,-.05,length((q-vec2(.02,bot-.10))*vec2(.60,1.))-.95);c=mix(c,vec3(.95,.16,.25)*(1.-.25*q.x*q.x),tongue);
        float teeth=smoothstep(.19,.15,depth-.09*q.x);c=mix(c,vec3(.88,.86,.88),teeth);
        c*=mix(.55,1.,smoothstep(0.,.14,min(top-q.y,q.y-bot)));
        diffuseColor=vec4(mix(vec3(.004),c,inn),lip);`,
      );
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
    mergeGeometries([S(0, 88, 0.026, 0.5, 1.2), S(180 - 23.5, -1, 0.03, 0.3, 1.08), S(180 + 23.5, -1, 0.03, 0.9, 1.08), S(180, -23.5, 0.028, 0.05, 1.12), S(-91, -18, 0.05, 0.4, 1.35), S(91, -18, 0.05, 1.1, 1.35), tint(lathe([[0.4, -0.86], [0.405, -0.905], [0.37, -0.935], [0.28, -0.94]], 32), '#ffffff')]),
    steel,
    'head-steel',
  );

  // ---- horn
  // Rest line of the horn from the back of the head to the tip.
  const LINE = new T.CatmullRomCurve3([[0, -0.24, -0.78], [-0.08, 0.1, -1.1], [-0.44, 0.54, -1.27], [-0.83, 1.08, -1.2], [-0.99, 1.66, -0.98], [-0.98, 2.24, -0.74]].map((p) => new T.Vector3(...p)), false, 'centripetal');
  const RINGS = 34,
    SIDES = 28,
    WIDE = [0.21, 0.31, 0.39, 0.475, 0.515, 0.475, 0.4, 0.305, 0.205, 0.115, 0.03];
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
  function bendHorn(lean, push, flare) {
    spine.forEach(({ s, p }, j) => {
      const o = push(s);
      pts[j].set(p.x * lean(s) + o[0], p.y + (p.y + 0.2) * flare * 0.1 * s + o[1], p.z + o[2]);
    });
    let n = 0;
    for (let j = 0; j <= RINGS; j++) {
      tan.subVectors(pts[min(RINGS, j + 1)], pts[max(0, j - 1)]).normalize();
      wide.copy(X).addScaledVector(tan, -X.dot(tan)).normalize();
      deep.crossVectors(tan, wide);
      const w = spine[j].w * (1 + flare * 0.1 * sin(j * 0.5)),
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

  // ---- bowl
  const hw = 0.55,
    deepest = 0.53,
    dish = [];
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * (PI / 2);
    dish.push([hw * pow(sin(a), 2 / 2.12), -0.02 - (deepest - 0.02) * pow(max(0, cos(a)), 2 / 2.12)]);
  }
  add(body, lathe(dish, 56), bowlSkin, 'bowl');
  add(body, lathe([[hw - 0.004, -0.064], [hw + 0.003, -0.06], [hw + 0.006, -0.03], [hw + 0.001, 0.002], [hw - 0.02, 0.01], [hw - 0.06, 0.002], [hw - 0.08, -0.03], [0, -0.03]], 56), rim, 'rim');
  const on = (x, y, back) => {
    const r = hw * pow(1 - pow(-y / deepest, 2.12), 1 / 2.12);
    return new T.Vector3(x, y, sqrt(max(0, r * r - x * x)) * (back ? -1 : 1));
  };
  const small = [on(-0.36, -0.28), on(0.36, -0.28), on(0, -0.28, true)];
  add(body, mergeGeometries([...small.map((v, i) => screw(0.4 * i, v.clone().multiplyScalar(0.995), new T.Vector3(v.x, v.y * 0.55, v.z), i === 2 ? 1 : 0.62)), tint(lathe([[0.42, -0.04], [0.425, 0.012], [0.4, 0.034], [0.3, 0.036], [0.27, 0.0]], 36), '#ffffff')]), steel, 'bowl-steel');

  // ---- spring
  const COIL = 88,
    TUBE = 8,
    TURNS = 2.7;
  const coilGeo = sheet(TUBE, COIL, () => {});
  // The inside of the coil stays in the dark.
  const shade = [];
  for (let i = 0; i <= COIL; i++) for (let k = 0; k <= TUBE; k++) shade.push(...[1, 0.93, 0.85].map((c) => c * (0.4 - 0.3 * cos((k / TUBE) * 2 * PI))));
  coilGeo.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
  const coil = add(root, coilGeo, steel, 'coil');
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
        a = t * TURNS * 2 * PI + 0.6,
        r = 0.325 - 0.015 * sin(h * PI);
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
        P.setXYZ(n, wire[i].x + x * 0.054, wire[i].y + y * 0.054, wire[i].z + z * 0.054);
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
  const openGeo = mesh(
    melt(
      0.045,
      melt(0.2, ball(0, 0.0, 0, 0.36, 0.33, 0.25), ball(-0.07, 0.16, 0, 0.28, 0.2, 0.215)),
      rod([-0.16, 0.0, 0.03], [-0.43, -0.215, 0.1], 0.155, 0.17),
      rod([-0.09, -0.16, 0], [-0.19, -0.605, 0.06], 0.15, 0.176),
      rod([0.13, -0.16, 0], [0.24, -0.6, 0.06], 0.15, 0.176),
      rod([0.18, 0.0, 0], [0.51, -0.2, 0.03], 0.155, 0.17),
    ),
    [-0.7, -0.88, -0.34],
    [0.78, 0.46, 0.38],
    0.046,
  );
  // Closed, knuckles to the front.
  const fistGeo = mesh(
    melt(0.07, ball(0, -0.02, 0, 0.36, 0.32, 0.31), rod([-0.2, 0.08, 0.24], [-0.21, -0.17, 0.22], 0.125), rod([0.0, 0.1, 0.29], [0.0, -0.19, 0.26], 0.13), rod([0.21, 0.08, 0.24], [0.21, -0.17, 0.22], 0.125), rod([-0.32, 0.06, 0.05], [-0.12, -0.05, 0.4], 0.105, 0.11)),
    [-0.54, -0.44, -0.42],
    [0.5, 0.42, 0.6],
    0.05,
  );
  const cuff = (m) => ({
    steel: mergeGeometries([
      tint(lathe([[0.285, 0.07], [0.312, 0.075], [0.318, 0.095], [0.318, 0.215], [0.312, 0.235], [0.292, 0.24], [0.272, 0.228], [0.268, 0.1]], 40), '#ffffff'),
      tint(lathe([[0.27, 0.1], [0.0, 0.1]], 24), '#141216'),
      screw(0.7, new T.Vector3(0.07, 0.155, 0.309), new T.Vector3(0.2, 0, 1), 0.85),
    ]).applyMatrix4(m),
    pink: bare(new T.TorusGeometry(0.283, 0.05, 12, 44).rotateX(PI / 2).translate(0, 0.035, 0)).applyMatrix4(m),
  });
  const openCuff = cuff(wrist),
    fistCuff = cuff(new T.Matrix4().makeRotationX(-PI / 2).setPosition(0, 0, -0.2));
  const hands = [-1, 1].map((d) => {
    const g = new T.Group(),
      pick = (x) => (d > 0 ? x : mirrored(x)),
      set = (geo, c) => {
        const o = new T.Group();
        add(o, pick(geo), white, 'hand');
        add(o, pick(c.steel), steel, 'cuff');
        add(o, pick(c.pink), pink, 'ring');
        g.add(o);
        return o;
      },
      open = set(openGeo, openCuff),
      fist = set(fistGeo, fistCuff);
    root.add(g);
    return { g, open, fist, d };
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
      glint.value.set(clamp((x.z > 0 ? -0.33 : -0.24) + 0.24 * eyeToCam.dot(x), -0.42, 0.42), clamp((x.z > 0 ? 0.42 : 0.29) + 0.2 * eyeToCam.dot(y), 0.1, 0.6));
    }
  }
  return { root, body, head, boots, hands, horn, bendHorn, wind, glints, gaze, lid, smile, U };
}
