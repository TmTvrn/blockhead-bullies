// He himself as the picture has him: horn, head, spring, body and two fists, sculpted for this one moment in pixels of the picture.
// While somebody plays, his ordinary parts take over.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';
import { ball, melt, mesh, rod } from '../hero/solid.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { faceSkin } from './face.js';
import { thin } from './mist.js';
import { SHOT, ray } from './place.js';

const { cos, sin, hypot, max, min, PI } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
const FAR = SHOT.f / 100;
// A frame parallel to the picture, `d` away: 1 is 100 pixels, z comes toward the eye. What comes closer
// moves to the middle of the view, so that it stays on its pixel.
function framed(at) {
  const g = new T.Group(),
    mx = (at[0] - SHOT.w / 2) / 100, my = (SHOT.h / 2 - at[1]) / 100,
    p = ray(...at), s = sin(SHOT.pitch), c = cos(SHOT.pitch);
  g.position.copy(p);
  g.rotation.x = -SHOT.pitch;
  g.scale.setScalar(((SHOT.eye - p.y) * s - p.z * c) / FAR);
  return { g, mid: [mx, my], P: (x, y, z = 0) => V(((x - SHOT.w / 2) / 100) * (1 - z / FAR) - mx, ((SHOT.h / 2 - y) / 100) * (1 - z / FAR) - my, z) };
}

// ---- horn: its two outlines, from the tip to the root
const LEFT = [[606, 392.5], [600, 398], [595.5, 412], [595, 430], [599, 452], [608, 474], [627, 505], [661, 538], [698, 560], [731, 575], [760, 588]],
  RIGHT = [[612, 392.5], [617, 396], [624, 405], [634, 416], [657, 434.5], [698, 452.5], [737, 461.5], [775, 465.5], [808, 469], [835, 474], [850, 480]],
  HOT = [704, 509];
function horn() {
  const at = [720, 500, 9.0], { g, P } = framed(at), N = 44, S = 32,
    line = (l) => { const c = new T.CatmullRomCurve3(l.map(([x, y]) => V(x, y, 0))); return (t) => c.getPoint(t); },
    a = line(LEFT), b = line(RIGHT), pos = [], uv = [], index = [];
  for (let j = 0; j <= N; j++) {
    const l = a(j / N), r = b(j / N), h = (hypot(r.x - l.x, r.y - l.y) / 200) * 0.85;
    for (let i = 0; i <= S; i++) {
      const w = (i / S) * 2 * PI, k = (1 - cos(w)) / 2, p = P(l.x + (r.x - l.x) * k, l.y + (r.y - l.y) * k, sin(w) * h * (j ? 1 : 0.4) - 0.25 * (j / N));
      pos.push(p.x, p.y, p.z);
      uv.push(i / S, j / N);
      if (j && i) { const q = j * (S + 1) + i, u = q - S - 1; index.push(u - 1, q - 1, u, u, q - 1, q); }
    }
  }
  const m = new T.BufferGeometry();
  m.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  m.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  m.setIndex(index);
  m.computeVertexNormals();
  // Join the normals where the skin closes.
  const n = m.attributes.normal, h = P(...HOT, 0.4);
  for (let j = 0; j <= N; j++) {
    const u = j * (S + 1), w = u + S, q = V(n.getX(u) + n.getX(w), n.getY(u) + n.getY(w), n.getZ(u) + n.getZ(w)).normalize();
    n.setXYZ(u, q.x, q.y, q.z);
    n.setXYZ(w, q.x, q.y, q.z);
  }
  const time = { value: 0 },
    skin = new T.Mesh(m, new T.ShaderMaterial({
      transparent: true,
      uniforms: { time },
      vertexShader: 'varying vec2 vU;varying vec3 vN,vV,vO;void main(){vU=uv;vO=position;vec4 q=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-q.xyz;gl_Position=projectionMatrix*q;}',
      fragmentShader: `varying vec2 vU;varying vec3 vN,vV,vO;uniform float time;${NOISE}
      void main(){float f=clamp(dot(normalize(vN),normalize(vV)),0.,1.),s=vU.y,a=-cos(vU.x*6.28318),e=1.-f;
        // Light runs along it in fine threads, faster than the wind.
        float th=n3(vec3(a*9.,s*1.6-time*.9,2.))*.6+n3(vec3(a*23.,s*2.6-time*1.6,7.))*.4,soft=fbm(vec3(vO.xy*1.7,time*.2));
        vec3 c=mix(vec3(.86,.008,.20),vec3(.97,.040,.33),clamp(soft*1.1+.25*s,0.,1.));
        c=mix(c,vec3(1.,.20,.58),smoothstep(.52,.78,th)*.55);
        c+=vec3(1.,.30,.62)*(pow(max(0.,1.-abs(a+.45)*7.),2.)*.32+pow(max(0.,1.-abs(a-.62+.3*s)*9.),2.)*.28)*smoothstep(.02,.2,s)*smoothstep(1.,.5,s);
        // The skin glows where one looks along it.
        c=mix(c,vec3(1.,.13,.50),smoothstep(.5,.85,e)*.6);
        c=mix(c,vec3(1.,.80,.95),smoothstep(.80,.90,e)*(1.-.35*smoothstep(.95,1.,e)));
        // The lamp caught inside, near the root.
        vec2 h=vO.xy-vec2(${h.x.toFixed(3)},${h.y.toFixed(3)});float r=length(h);
        vec2 q=vec2(dot(h,vec2(.93,.37)),dot(h,vec2(-.37,.93)));
        float star=exp(-r*r/.0060)*1.3+.32*exp(-r*r/.05)+.35*exp(-dot(q/vec2(.55,.035),q/vec2(.55,.035)))+.12*exp(-r*r/.35);
        c=mix(c,vec3(1.,.42,.76),min(1.,star*.9));c=mix(c,vec3(1.,.96,1.),clamp(star*1.15-.35,0.,1.));
        gl_FragColor=vec4(min(c,1.),mix(.93,1.,max(e,min(1.,star))));
        #include <colorspace_fragment>
        }`,
    })),
    // Its light in the air: a wide veil behind, and a small flare in front of the lamp.
    air = new T.Mesh(new T.PlaneGeometry(4.6, 3.6).translate(...P(690, 490, -0.6).toArray()), new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 q;void main(){float r=length(q*vec2(1.,1.));gl_FragColor=vec4(vec3(1.,.05,.36)*.10*pow(max(0.,1.-r),1.7),1.);\n#include <colorspace_fragment>\n}',
    }));
  skin.renderOrder = 8;
  air.renderOrder = 2;
  g.add(air, skin);
  return { g, time };
}

// ---- head, with its steel; the coil under it; the bowl it sits in
const paint = (g, c) => {
  const k = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
};
const turned = (l, n = 28) => new T.LatheGeometry(l.map(([x, y]) => new T.Vector2(max(x, 1e-4), y)).reverse(), n);
const stand = (p, up) => new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...up).normalize()), V(1, 1, 1));
const screwTop = (r) => [turned([[0, r * 0.4], [r * 0.5, r * 0.36], [r * 0.86, r * 0.26], [r, r * 0.08], [r, -r * 0.3]]), ...[0.5, 0.5 + PI / 2].map((a) => new T.BoxGeometry(r * 1.1, r * 0.1, r * 0.26).rotateY(a).translate(0, r * 0.37, 0))];
function head() {
  const { g, P, mid } = framed([833, 564, 8.1]), TILT = -0.375, A = 1.102, B = 0.924,
    c = P(833, 564),
    ball_ = new T.SphereGeometry(1, 52, 36).scale(A, B, 1).rotateZ(TILT).translate(c.x, c.y, 0),
    face = new T.Mesh(ball_, faceSkin({ mid, far: FAR })),
    // the point of the ball under a pixel
    skin = (x, y) => {
      let z = 0.5;
      for (let i = 0; i < 12; i++) {
        const p = P(x, y, z).sub(c), u = (p.x * cos(TILT) + p.y * sin(TILT)) / A, v = (p.y * cos(TILT) - p.x * sin(TILT)) / B;
        z = Math.sqrt(max(0, 1 - u * u - v * v));
      }
      return P(x, y, z);
    },
    black = [], steel = [];
  const side = stand(skin(751.7, 578), [-0.79, -0.06, 0.61]);
  black.push(turned([[0, 0.034], [0.15, 0.034], [0.162, 0.05], [0.182, 0.055], [0.2, 0.035], [0.206, 0], [0.205, -0.08]], 32).applyMatrix4(side));
  const put = (r, m) => screwTop(r).forEach((o, i) => (i ? black : steel).push(o.applyMatrix4(m)));
  put(0.118, side.clone().multiply(new T.Matrix4().makeTranslation(0, 0.04, 0)));
  const cap = skin(867.5, 485);
  put(0.15, stand(cap, [0.2, 0.86, 0.46]));
  // The coil: its turns as they show at the left, each lower one further to the left.
  const wire = [], turns = 3.6;
  for (let i = 0; i <= 90; i++) {
    const t = (i / 90) * turns - 0.45, w = t * 2 * PI + PI, m = -cos(w), n = sin(w), a = 0.50;
    wire.push(P(782 - 17.5 * t - 45 * m * cos(a) * 1.08 + 11.5 * n * sin(a), 643 + 24.5 * t - 45 * m * sin(a) - 11.5 * n * cos(a), -0.35 + 0.16 * t + n * 0.42));
  }
  const coil = new T.TubeGeometry(new T.CatmullRomCurve3(wire), 110, 0.058, 8);
  const low = stand(P(735, 692, 0.25), [0.36, 0.93, 0.0]),
    bowl = [
      ['#0b090c', [[0, -0.05], [0.4, -0.05], [0.455, 0.0], [0.475, 0.012]]],
      ['#efe6ea', [[0.475, 0.012], [0.5, 0.01], [0.525, -0.02], [0.535, -0.092]]],
      ['#e0006c', [[0.535, -0.092], [0.56, -0.24], [0.54, -0.42], [0.42, -0.62], [0.2, -0.72]]],
    ].map(([k, l]) => paint(turned(l, 36).applyMatrix4(low), k));
  const vinyl_ = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.12, clearcoatRoughness: 0.2, envMapIntensity: 0.3, specularIntensity: 0.25 }),
    metal = new T.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.14, envMapIntensity: 1.7 });
  for (const m of [vinyl_, metal]) (m.onBeforeCompile = (s) => thin(s)), (m.customProgramCacheKey = () => 'canyon-rider');
  const solid = new T.Mesh(mergeGeometries([...black.map((o) => paint(o, '#0c0b0f')), ...bowl]), vinyl_),
    shiny = new T.Mesh(mergeGeometries([...steel.map((o) => paint(o, '#f4ece6')), paint(coil, '#c4b2ac')]), metal);
  for (const o of [face, solid, shiny]) o.castShadow = o.receiveShadow = true;
  // The bright edge where the horn grows out of his head.
  const edge = [[540, 58], [470, 66], [400, 92], [330, 130], [250, 188], [172, 252], [112, 322], [70, 402], [42, 490], [28, 580], [26, 645], [36, 690]].map(([x, y]) => P(717.5 + x / 6, 459 + y / 6, 0.12)),
    glow = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge), 50, 0.014, 5), new T.MeshBasicMaterial({ color: new T.Color(1, 0.62, 0.85), toneMapped: false }));
  g.add(face, solid, shiny, glow);
  return g;
}

// ---- fists
// A finger: a soft sausage through three pixels.
const finger = (q, r, a, b, c) => melt(0.12, rod(q(...a), q(...b), r, r), rod(q(...b), q(...c), r, r * 0.97));
function vinyl() {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.6 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec3 side,deep;varying vec3 vSide,vDeep;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSide=side;vDeep=deep;');
    s.fragmentShader = ('varying vec3 vSide,vDeep;\n' + s.fragmentShader)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 fold=vDeep*(exp(-vSide*vSide/.00016)*.75+exp(-vSide*vSide/.0032)*.42);
        diffuseColor.rgb*=1.-min(.93,fold.x+fold.y+fold.z)*vec3(.95,1.,1.);`)
      .replace('#include <normal_fragment_maps>', `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 k=vDeep*exp(-vSide*vSide/.0036)*vSide*(2.*.042/.0036)*step(abs(dFdx(vSide))+abs(dFdy(vSide)),vec3(.05));
        vec3 g=sign(det)*(dot(k,dFdx(vSide))*r1+dot(k,dFdy(vSide))*r2);normal=normalize(abs(det)*normal-g);}`);
    thin(s);
  };
  m.customProgramCacheKey = () => 'canyon-fist';
  return m;
}
// Shade in the folds, and warm light that sank into the vinyl.
function folds(g, f) {
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    let open = 1;
    for (const s of [0.035, 0.08, 0.16]) open = min(open, 0.35 + (0.65 * max(0, f([p.getX(i) + n.getX(i) * s, p.getY(i) + n.getY(i) * s, p.getZ(i) + n.getZ(i) * s]))) / s);
    open = max(0, min(1, open));
    const k = open ** 1.9 * (0.72 + 0.28 * min(1, max(0, (p.getY(i) + 0.42) / 0.4)));
    c.set([0.68 * (0.30 + 0.70 * k), 0.60 * (0.17 + 0.83 * k), 0.67 * (0.22 + 0.78 * k)], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  return g;
}
// How far a point lies beside each crease (left -, right +), and how deep that crease still is there.
function creased(g, lines) {
  const p = g.attributes.position, side = new Float32Array(p.count * 3), deep = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++)
    lines.forEach((l, k) => {
      const x = p.getX(i), y = p.getY(i);
      let best = 1e9;
      for (let j = 1; j < l.length; j++) {
        const a = l[j - 1], b = l[j], dx = b.x - a.x, dy = b.y - a.y, w = hypot(dx, dy),
          u = ((x - a.x) * dx + (y - a.y) * dy) / (w * w),
          t = max(j === 1 ? -9 : 0, min(j === l.length - 1 ? 9 : 1, u)),
          d = hypot(x - a.x - dx * t, y - a.y - dy * t);
        if (d >= best) continue;
        best = d;
        const s = (j - 1 + t) / (l.length - 1);
        side[i * 3 + k] = d * Math.sign((x - a.x) * dy - (y - a.y) * dx);
        deep[i * 3 + k] = max(0, min(1, (s + 0.06) * 3)) * max(0, min(1, (1.3 - s) * 3)) * (p.getZ(i) > -0.25 ? 1 : 0);
      }
    });
  g.setAttribute('side', new T.BufferAttribute(side, 3));
  g.setAttribute('deep', new T.BufferAttribute(deep, 3));
  return g;
}
function fist(at, solid, lo, hi, cell, skin, lines) {
  const { g, P } = framed(at),
    q = (x, y, z) => { const p = P(x, y, z); return [p.x, p.y, p.z]; },
    f = solid(q),
    o = new T.Mesh(creased(folds(mesh(f, lo, hi, cell), f), lines.map((l) => new T.CatmullRomCurve3(l.map(([x, y]) => P(x, y))).getPoints(24))), skin);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return g;
}
export function makeRider() {
  const root = new T.Group(), H = horn(), skin = vinyl(),
    top = head(),
    // Three fat fingers, one soft shape; the creases between them are drawn into it.
    left = fist([798, 694.7, 6.05], (q) => melt(0.07,
      finger(q, 0.195, [772, 681, 0], [774, 698, 0.12], [781, 713, 0.1]),
      finger(q, 0.195, [796, 676, 0], [801, 691, 0.17], [809, 707, 0.13]),
      finger(q, 0.195, [818, 676, 0], [826, 684, 0.13], [829, 693, 0.1]),
      ball(...q(768, 706, -0.02), 0.17, 0.2, 0.2)), [-0.64, -0.5, -0.55], [0.64, 0.55, 0.6], 0.04, skin,
      [[[774, 686], [782, 691], [790, 703], [796, 716], [798, 728]], [[800, 674], [810, 682], [818, 696], [821, 708], [822, 717]], [[755, 706], [757, 715], [763, 726], [768, 731]]]),
    right = fist([938, 706, 6.05], (q) => melt(0.07,
      finger(q, 0.195, [943, 687, 0.04], [934, 699, 0.15], [929, 713, 0.1]),
      finger(q, 0.18, [959, 688, 0], [958, 706, 0.13], [949, 723, 0.09]),
      finger(q, 0.16, [967, 700, -0.05], [968, 714, 0.04], [962, 730, 0]),
      ball(...q(948, 700, -0.1), 0.3, 0.28, 0.26)), [-0.62, -0.62, -0.55], [0.62, 0.55, 0.6], 0.04, skin,
      [[[962, 688], [960, 702], [952, 715], [941, 725], [930, 731]], [[980, 698], [977, 713], [968, 728], [954, 740]]]);
  root.add(H.g, top, left, right);
  const y = [left, right, top, H.g].map((g) => g.position.y);
  return {
    root,
    place(on, time, calm) {
      root.visible = on;
      if (!on) return;
      H.time.value = calm ? 0 : time;
      [left, right, top, H.g].forEach((g, i) => (g.position.y = y[i] + (calm ? 0 : i > 1 ? 0.012 * sin(time * 1.5) : 0.006 * sin(time * 1.5 - 0.6 - i * 0.3))));
    },
  };
}
