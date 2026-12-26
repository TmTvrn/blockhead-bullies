// He himself as the picture has him, seen from behind in full stride: sculpted for this one moment, in pixels of the picture.
// As soon as somebody plays, his ordinary parts take over. (After canyon/rider.js.)
import * as T from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE } from '../common/pbr.js';
import { ball, melt, mesh, rod } from '../hero/solid.js';
import { SUN, thin } from './paint.js';
import { SHOT, ray } from './shot.js';

const { cos, sin, hypot, max, min, sqrt, PI } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
const D = 15.4, FAR = SHOT.f / 100, X0 = 700, Y0 = 720; // how far he is; the pixel in the middle of him
// A frame parallel to the picture: 1 is 100 pixels, z comes toward the eye. What comes closer
// moves toward the vanishing point, so that it stays on its pixel.
const mx = (X0 - SHOT.w / 2) / 100, my = (SHOT.row - Y0) / 100;
const P = (x, y, z = 0) => V(((x - SHOT.w / 2) / 100) * (1 - z / FAR) - mx, ((SHOT.row - y) / 100) * (1 - z / FAR) - my, z);
const A3 = (x, y, z) => P(x, y, z).toArray();

const tint = (g, c) => {
  const k = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
};
const turned = (l, n = 28) => new T.LatheGeometry(l.map(([x, y]) => new T.Vector2(max(x, 1e-4), y)).reverse(), n);
const stand = (p, up) => new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...up).normalize()), V(1, 1, 1));
const tube = (pts, r, n = 40, s = 6) => new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, r, s);

// ---- materials: clean, glossy vinyl; steel. The low sun draws a bright line on whatever turns toward it.
const RIM = (color, much, key) => (s) => {
  s.fragmentShader = s.fragmentShader.replace(
    '#include <opaque_fragment>',
    `{vec3 v=normalize(cameraPosition-vWorld),n=inverseTransformDirection(normal,viewMatrix);float f=1.-max(0.,dot(v,n));
    float to=dot(n,vec3(${SUN.x.toFixed(3)},${SUN.y.toFixed(3)},${SUN.z.toFixed(3)}));
    outgoingLight+=${color}*(smoothstep(.62,.92,f)*smoothstep(-.05,.6,to)*${much.toFixed(2)}+vec3(.10,.14,.24)*smoothstep(.55,1.,f)*smoothstep(.2,-.4,to)*${(much * 0.5).toFixed(2)});
    // One big soft lamp over the eye's right shoulder.
    ${key === 'black' ? 'outgoingLight+=vec3(.52,.60,.78)*(.34*pow(max(0.,dot(reflect(-v,n),vec3(.70,.60,.387))),26.)+.05*pow(max(0.,dot(reflect(-v,n),vec3(.70,.60,.387))),5.));' : ''}
    // The bright planks light him from below.
    outgoingLight+=(vColor.rgb+vec3(.012))*vec3(1.,.62,.36)*${key === 'black' ? 1.5 : 0.22}*(.55-.45*n.y);}
    #include <opaque_fragment>`,
  );
  thin(s);
};
const material = (o, color, much, key) => {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = RIM(color, much, key);
  m.customProgramCacheKey = () => 'valley-runner-' + key;
  return m;
};

// ---- horn: its two outlines, from the tip to the root
const LEFT = [[545, 465.5], [537, 470], [529, 482], [522.5, 502], [520.5, 524], [525, 550], [535, 573], [551, 591], [575, 602.5], [600, 607.5], [625, 614], [644, 628], [658, 644], [665, 651], [674, 655], [681, 655.5]],
  RIGHT = [[545, 465.5], [547.5, 470], [546.5, 482], [549, 498], [557, 515], [570, 529.5], [588, 537.5], [610, 540.5], [635, 542.5], [660, 551], [680, 566], [697, 587], [706, 608], [704, 627], [697, 644], [688, 654], [681, 655.5]];
function horn() {
  const N = 52, S = 32,
    line = (l) => { const c = new T.CatmullRomCurve3(l.map(([x, y]) => V(x, y, 0)), false, 'centripetal'); return (t) => c.getPoint(t); },
    a = line(LEFT), b = line(RIGHT), pos = [], uv = [], index = [];
  for (let j = 0; j <= N; j++) {
    const t = j / N, l = a(t), r = b(t), h = (hypot(r.x - l.x, r.y - l.y) / 200) * 0.8;
    for (let i = 0; i <= S; i++) {
      const w = (i / S) * 2 * PI, k = (1 - cos(w)) / 2, p = P(l.x + (r.x - l.x) * k, l.y + (r.y - l.y) * k, 0.95 + 0.12 * t + sin(w) * h);
      pos.push(p.x, p.y, p.z);
      uv.push(i / S, t);
      if (j && i) { const q = j * (S + 1) + i, u = q - S - 1; index.push(u - 1, q - 1, u, u, q - 1, q); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const n = g.attributes.normal, h = P(634, 586, 1.3);
  for (let j = 0; j <= N; j++) {
    const u = j * (S + 1), w = u + S, q = V(n.getX(u) + n.getX(w), n.getY(u) + n.getY(w), n.getZ(u) + n.getZ(w)).normalize();
    n.setXYZ(u, q.x, q.y, q.z);
    n.setXYZ(w, q.x, q.y, q.z);
  }
  const time = { value: 0 },
    skin = new T.Mesh(g, new T.ShaderMaterial({
      transparent: true,
      uniforms: { time },
      vertexShader: 'varying vec2 vU;varying vec3 vN,vV,vO;void main(){vU=uv;vO=position;vec4 q=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-q.xyz;gl_Position=projectionMatrix*q;}',
      fragmentShader: `varying vec2 vU;varying vec3 vN,vV,vO;uniform float time;${NOISE}
      void main(){float a=-cos(vU.x*6.28318),s=vU.y,ends=smoothstep(.0,.06,s)*smoothstep(1.,.93,s);
        // Light runs along it in threads.
        float th=n3(vec3(a*7.,s*1.5-time*.8,2.))*.6+n3(vec3(a*19.,s*2.4-time*1.5,7.))*.4,soft=fbm(vec3(vO.xy*1.6,time*.2));
        vec3 c=mix(vec3(.92,.012,.20),vec3(.90,.030,.33),smoothstep(-.7,.7,a+(soft-.5)*1.2));
        c=mix(c,vec3(1.,.14,.52),smoothstep(.48,.80,th)*.50*ends);
        c=mix(c,vec3(1.,.42,.76),(pow(max(0.,1.-abs(a-.22+.35*s)*6.),2.)*.55+pow(max(0.,1.-abs(a+.62)*8.),2.)*.4)*smoothstep(.0,.15,s)*smoothstep(.80,.45,s));
        c=mix(c,vec3(.50,.006,.20),smoothstep(.50,.90,s)*smoothstep(-.5,.5,a)*.6);
        // Its skin holds the light at the edge.
        float px=fwidth(a),e=1.-abs(a),wide=length(vec2(dFdx(vO.x),dFdy(vO.y)));
        float edge=1.-smoothstep(.0,1.,e/(px*3.2+.012)),bloom=exp(-e*7.);
        c=mix(c,vec3(1.,.10,.46),bloom*.5);c=mix(c,mix(vec3(1.,.70,.90),vec3(1.,.13,.38),smoothstep(.80,.92,s)),edge*.9);
        // The lamp inside.
        vec2 h=vO.xy-vec2(${h.x.toFixed(3)},${h.y.toFixed(3)});float r=length(h);vec2 q=vec2(dot(h,vec2(.94,-.34)),dot(h,vec2(.34,.94)));
        float star=exp(-r*r/.0065)*1.1+.40*exp(-r*r/.040)+.30*exp(-dot(q/vec2(.42,.05),q/vec2(.42,.05)))+.16*exp(-r*r/.3);
        c=mix(c,vec3(1.,.42,.80),min(1.,star*.95));c=mix(c,vec3(1.,.96,1.),clamp(star*1.1-.40,0.,1.));
        gl_FragColor=vec4(min(c,1.),.97);
        #include <colorspace_fragment>
        }`,
    })),
    // Where it swung a moment ago: threads of light and a thin veil.
    trail = [];
  const mid = [600, 520];
  for (const [k, r, al] of [[1.07, 0.004, 0.12], [1.15, 0.005, 0.20], [1.2, 0.004, 0.10], [1.29, 0.006, 0.18]]) {
    const pts = LEFT.slice(1, 11).map(([x, y], i) => P(mid[0] + (x - mid[0]) * k + (i > 6 ? 0 : -2), mid[1] + (y - mid[1]) * (1 + (k - 1) * 0.75) + (k - 1) * 30, 0.9 - (k - 1)));
    trail.push(tint(tube(pts, r, 40, 4), new T.Color(1, 0.12, 0.32).multiplyScalar(al)));
  }
  const streaks = new T.Mesh(mergeGeometries(trail), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })),
    air = new T.Mesh(new T.PlaneGeometry(3.8, 3.2).translate(...A3(585, 545, 0.5)), new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 q;void main(){gl_FragColor=vec4(vec3(1.,.05,.26)*.05*pow(max(0.,1.-length(q)),1.5),1.);\n#include <colorspace_fragment>\n}',
    }));
  air.renderOrder = 2;
  streaks.renderOrder = 3;
  skin.renderOrder = 8;
  skin.castShadow = true;
  const o = new T.Group();
  o.add(air, streaks, skin);
  return { o, time };
}

const BLACK = '#1d1b20', STEEL = '#cfc6bf', PINK = '#ae1c46', HOT = '#d00a5c', WHITE = '#e2d7d6';
// Everything of one stuff goes into one mesh.
function parts() {
  const black = [], steel = [], pink = [], white = [];
  const put = (list, g, c) => list.push(tint(g, c));
  const screw = (m, r) => {
    put(black, turned([[r * 0.9, 0.03 * r], [r * 1.22, 0.05 * r], [r * 1.24, -0.4 * r]], 24).applyMatrix4(m), '#070607');
    put(steel, turned([[0, r * 0.36], [r * 0.5, r * 0.32], [r * 0.82, r * 0.22], [r * 0.95, r * 0.02], [r * 0.95, -r * 0.3]], 24).applyMatrix4(m), STEEL);
    for (const a of [0.25, 0.25 + PI / 2]) put(black, new T.BoxGeometry(r * 1.05, r * 0.12, r * 0.24).rotateY(a).translate(0, r * 0.34, 0).applyMatrix4(m), '#0a0808');
  };
  // ---- head
  const TILT = -0.16, RX = 0.98, RY = 0.835, RZ = 0.95, c = P(706.5, 636.5);
  put(black, mergeVertices(new T.SphereGeometry(1, 44, 30).scale(RX, RY, RZ).rotateZ(TILT).translate(c.x, c.y, 0)), BLACK);
  const skin = (x, y, up = 0) => {
      let z = 0.4;
      for (let i = 0; i < 14; i++) {
        const p = P(x, y, z).sub(c), u = (p.x * cos(TILT) + p.y * sin(TILT)) / RX, v = (p.y * cos(TILT) - p.x * sin(TILT)) / RY;
        z = z * 0.4 + 0.6 * RZ * sqrt(max(0, 1 - u * u - v * v));
      }
      const p = P(x, y, z);
      return up ? p.addScaledVector(normal(p), up) : p;
    },
    normal = (p) => { const q = p.clone().sub(c), u = q.x * cos(TILT) + q.y * sin(TILT), v = q.y * cos(TILT) - q.x * sin(TILT), a = u / RX ** 2, b = v / RY ** 2; return V(a * cos(TILT) - b * sin(TILT), a * sin(TILT) + b * cos(TILT), q.z / RZ ** 2).normalize(); };
  for (const l of [[[701, 570], [704, 563], [710, 557.5], [718, 554]], [[681, 672], [684, 685], [689, 700]], [[744, 706], [766, 692], [782, 672], [789, 655], [790, 640]]])
    put(black, tube(l.map(([x, y]) => skin(x, y, 0.004)), 0.013, 24, 5), '#020202');
  // The plate the horn grows from: raised, plum, with a dark gap around it.
  {
    const rim = new T.CatmullRomCurve3([[690, 562], [704, 568], [714, 582], [719, 601], [718, 625], [711, 648], [699, 666], [684, 674.5], [670, 673], [655, 662], [645, 646], [640.5, 627], [641, 603], [652, 580], [670, 565]].map(([x, y]) => V(x, y, 0)), true).getPoints(64),
      plate = (rows, color) => {
        const pos = [], index = [], n = rim.length - 1;
        rows.forEach(([k, h], j) => rim.slice(0, n).forEach((q, i) => {
          pos.push(...skin(680 + (q.x - 680) * k, 620 + (q.y - 620) * k, h).toArray());
          if (j) { const i2 = (i + 1) % n, u = (j - 1) * n, w = j * n; index.push(u + i, w + i, u + i2, u + i2, w + i, w + i2); }
        }));
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setIndex(index);
        g.computeVertexNormals();
        // Whichever way round the pixels ran: outward is toward the eye.
        if (g.attributes.normal.getZ(n * 2) < 0) { for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; g.setIndex(index); g.computeVertexNormals(); }
        g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
        return tint(g, color);
      };
    black.push(plate([[0.9, 0.012], [1.0, 0.014], [1.035, 0.012], [1.05, -0.02]], '#030203'));
    pink.push(plate([[0.05, 0.06], [0.5, 0.06], [0.8, 0.06], [0.92, 0.056], [0.965, 0.045], [0.985, 0.02], [0.99, -0.03]], '#4a1024'));
  }
  const on = (x, y, up) => { const p = skin(x, y); return stand(p.addScaledVector(normal(p), up), normal(p).toArray()); };
  screw(on(647.5, 634, 0.06), 0.042);
  screw(on(710, 631.5, 0.06), 0.05);
  screw(on(680, 664.5, 0.06), 0.066);
  // The ear: a round lid far around the side.
  {
    const p = skin(794, 659), m = stand(p.addScaledVector(normal(p), -0.03), [0.93, -0.1, 0.36]);
    put(black, turned([[0, 0.05], [0.13, 0.05], [0.15, 0.075], [0.185, 0.08], [0.2, 0.05], [0.205, -0.08]]).applyMatrix4(m), '#141215');
    screw(m.clone().multiply(new T.Matrix4().makeTranslation(0, 0.055, 0)), 0.1);
  }
  // The neck ring.
  put(black, turned([[0.3, 0.1], [0.40, 0.1], [0.43, 0.03], [0.42, -0.03], [0.36, -0.05], [0.2, -0.04]]).applyMatrix4(stand(P(698, 699, 0.16), [-0.06, 0.98, -0.2])), '#0b090a');
  // ---- coil
  {
    const wire = [];
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * 3.1, w = t * 2 * PI, q = min(1, max(0, t - 2.1)), rx = 38 - 2 * q;
      wire.push(P(699 - 2.4 * t + 4 * q + rx * cos(w), 707 + 15.6 * t + 2.5 * cos(w) * (1 + q * 2.2) - 3 * sin(w), 0.52 + 0.34 * sin(w)));
    }
    put(steel, tube(wire, 0.056, 90, 7), '#b9aca2');
  }
  // ---- bowl
  {
    const at = stand(P(691, 752, 0), [0.135, 0.95, -0.3]);
    put(black, turned([[0, -0.02], [0.4, -0.02], [0.43, 0.03], [0.6, 0.03], [0.62, 0.015], [0.625, -0.075]], 36).applyMatrix4(at), BLACK);
    put(white, turned([[0.6, -0.07], [0.628, -0.075], [0.634, -0.09], [0.624, -0.20], [0.60, -0.205]], 36).applyMatrix4(at), WHITE);
    const bowl = [[0.60, -0.195]];
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * (PI / 2); bowl.push([0.617 * cos(a) ** 0.9, -0.20 - 0.47 * sin(a)]); }
    put(pink, turned(bowl, 36).applyMatrix4(at), PINK);
    // The point of the bowl under a pixel, for its seam and its screw.
    const inv = at.clone().invert(), hit = (x, y) => {
      let z = 0.5;
      for (let i = 0; i < 14; i++) { const p = P(x, y, z).applyMatrix4(inv), r = p.y > -0.2 ? 0.628 : 0.617 * sqrt(max(0, 1 - min(1, (-0.2 - p.y) / 0.47) ** 2)); z += (sqrt(max(0, r * r - p.x * p.x)) - p.z) * 0.6; }
      return P(x, y, z);
    };
    put(black, tube([[694, 759], [692, 772], [688, 790], [684, 806], [681, 814]].map(([x, y]) => hit(x, y)), 0.01, 24, 5), '#050203');
    screw(stand(hit(689.5, 785), [-0.02, -0.12, 1]), 0.075);
  }
  // ---- the boot he stands on
  {
    const solid = melt(0.10, ball(...A3(717, 852, 0), 0.41, 0.37, 0.42), ball(...A3(727, 856, -0.45), 0.36, 0.26, 0.5)),
      g = mesh((p) => max(solid(p), P(717, 876, 0).y - p[1]), [-0.45, -1.75, -1.1], [0.85, -0.7, 0.6], 0.05);
    put(black, g, BLACK);
    put(black, turned([[0.15, 0.2], [0.22, 0.2], [0.225, 0.16], [0.225, -0.12], [0.245, -0.16], [0.24, -0.2], [0.18, -0.24]]).applyMatrix4(stand(P(712, 822, -0.02), [0.06, 1, -0.12])), BLACK);
    screw(stand(P(743.5, 844, 0.32), [0.62, 0.1, 0.78]), 0.062);
    // The sole: a soft band around the heel, long toward the toe.
    const band = turned([[0.2, 0.07], [0.40, 0.075], [0.435, 0.06], [0.45, 0.02], [0.45, -0.07], [0.43, -0.10], [0.2, -0.10]], 48), p = band.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) p.setZ(i, p.getZ(i) * 2.0);
    band.computeVertexNormals();
    put(white, band.applyMatrix4(stand(P(717, 868, 0), [-0.12, 1, 0.02])), WHITE);
  }
  // ---- the boot he throws up behind him: we look at its sole
  {
    const outline = (l) => { const s = new T.Shape(); new T.CatmullRomCurve3(l.map(([x, y]) => V((x - 600) / 100, (852 - y) / 100, 0)), true, 'centripetal').getPoints(56).forEach((q, i) => (i ? s.lineTo(q.x, q.y) : s.moveTo(q.x, q.y))); return s; },
      slab = (l, z, deep, bevel, m) => {
        const g = new T.ExtrudeGeometry(outline(l), { depth: deep, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 6 });
        g.translate(0, 0, z);
        g.deleteAttribute('uv');
        g.deleteAttribute('normal');
        const s = toCreasedNormals(mergeVertices(g, 1e-4), 0.75);
        s.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(s.attributes.position.count * 2), 2));
        return s.applyMatrix4(m);
      },
      // Its near end is the heel, below; the toe leans away.
      m = new T.Matrix4().compose(P(600, 852, 0.62), new T.Quaternion().setFromEuler(new T.Euler(-0.16, 0.2, 0)), V(0.97, 0.97, 0.97)),
      rim = [[600, 792], [618, 795], [634, 808], [644, 829], [643, 850], [633, 876], [620, 900], [605, 914], [582, 914], [563, 903], [553, 886], [554, 864], [565, 834], [578, 806]],
      face = [[598, 803], [615, 806], [628, 817], [635, 832], [634, 850], [624, 874], [612, 896], [600, 907], [584, 907], [568, 897], [561, 883], [562, 865], [572, 838], [583, 812]];
    put(white, slab(rim, -0.16, 0.12, 0.045, m), WHITE);
    put(white, slab(face, -0.02, 0.032, 0.014, m), '#cfa488');
    for (const [a, b] of [[[586, 819], [623, 838]], [[577, 835.5], [619, 857]], [[568, 859], [611, 880]], [[565, 878], [601, 900]]]) {
      const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, l = hypot(b[0] - a[0], b[1] - a[1]) / 100, r = Math.atan2(a[1] - b[1], b[0] - a[0]);
      put(black, new T.BoxGeometry(l, 0.022, 0.02).rotateZ(r).translate((x - 600) / 100, (852 - y) / 100, 0.022).applyMatrix4(m), '#8a5c40');
    }
    const f = melt(0.12, rod(A3(622, 818, 0.12), A3(605, 872, 0.2), 0.38, 0.3), ball(...A3(632, 822, -0.1), 0.33, 0.38, 0.4));
    put(black, mesh((p) => f(p), [-1.6, -2.1, -0.65], [0.1, -0.3, 0.75], 0.055), BLACK);
  }
  // ---- cuffs: a steel tube and a pink ring
  const cuff = (at, axis, r, open) => {
    const m = stand(at, axis);
    put(pink, turned([[r * 0.8, 0.08], [r * 1.0, 0.075], [r * 1.09, 0.045], [r * 1.12, 0], [r * 1.09, -0.045], [r * 1.0, -0.075], [r * 0.8, -0.08]], 40).applyMatrix4(m), HOT);
    put(steel, turned([...(open ? [[0, 0.1], [r * 0.6, 0.1], [r * 0.62, 0.20]] : [[0, 0.14], [r * 0.6, 0.14]]), [r * 0.68, 0.215], [r * 0.8, 0.215], [r * 0.89, 0.19], [r * 0.91, 0.14], [r * 0.91, 0]], 40).applyMatrix4(m), STEEL);
  };
  cuff(P(573, 704, -0.06), [0.74, 0.54, -0.40], 0.325, false);
  cuff(P(807, 735, 0.18), [-0.62, 0.66, 0.42], 0.325, true);
  return { black, steel, pink, white };
}
// ---- fists: fat fingers, one soft shape
function fists() {
  const hands = [
    [melt(0.035,
      melt(0.14, ball(...A3(549, 724, 0), 0.38, 0.40, 0.38), ball(...A3(565, 734, 0.08), 0.26, 0.27, 0.32)),
      ball(...A3(540, 713, 0.27), 0.255, 0.275, 0.25), // the thumb, folded over
      ball(...A3(519, 728, 0.02), 0.18, 0.225, 0.28),
      ball(...A3(534, 749, 0.12), 0.225, 0.205, 0.27),
      ball(...A3(540, 762, 0.02), 0.20, 0.145, 0.25),
      ball(...A3(566, 751, 0.10), 0.165, 0.18, 0.25)), [-2.1, -0.65, -0.55], [-0.95, 0.55, 0.65]],
    [melt(0.035,
      melt(0.12, ball(...A3(833, 760, 0.0), 0.39, 0.38, 0.38), ball(...A3(848, 745, 0), 0.24, 0.27, 0.34)),
      ball(...A3(858, 747, -0.12), 0.165, 0.24, 0.26),
      ball(...A3(853, 773, -0.02), 0.17, 0.20, 0.26),
      ball(...A3(827, 786, 0.0), 0.205, 0.20, 0.26),
      ball(...A3(809, 789, -0.02), 0.095, 0.14, 0.2)), [0.75, -0.95, -0.6], [1.8, 0.45, 0.65]],
  ];
  return mergeGeometries(hands.map(([f, lo, hi]) => {
    const g = mesh(f, lo, hi, 0.036), p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
    // Shade in the folds, and warm light that sank into the vinyl.
    for (let i = 0; i < p.count; i++) {
      let open = 1;
      for (const s of [0.02, 0.05, 0.12]) open = min(open, 0.3 + (0.7 * max(0, f([p.getX(i) + n.getX(i) * s, p.getY(i) + n.getY(i) * s, p.getZ(i) + n.getZ(i) * s]))) / s);
      const k = max(0, min(1, open)) ** 1.5, low = 0.5 + 0.5 * min(1, max(0, n.getY(i) * 0.9 + 0.75));
      c.set([0.70 * (0.42 + 0.58 * k) * (0.72 + 0.28 * low), 0.65 * (0.25 + 0.75 * k) * (0.52 + 0.48 * low), 0.67 * (0.16 + 0.84 * k) * (0.34 + 0.66 * low)], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    return g;
  }));
}

export function makeRunner() {
  const root = new T.Group(), H = horn(), { black, steel, pink, white } = parts(),
    vinyl = material({ roughness: 0.30, clearcoat: 0.4, clearcoatRoughness: 0.12, envMapIntensity: 2.2, specularIntensity: 0.6 }, 'vec3(1.,.72,.45)', 0.9, 'black'),
    rose = material({ roughness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.15, envMapIntensity: 0.55, specularIntensity: 0.5 }, 'vec3(1.,.45,.45)', 0.7, 'pink'),
    soft = material({ roughness: 0.42, clearcoat: 0.2, clearcoatRoughness: 0.3, envMapIntensity: 0.55, specularIntensity: 0.5 }, 'vec3(1.,.86,.66)', 1.0, 'white'),
    metal = material({ roughness: 0.13, metalness: 1, envMapIntensity: 1.3 }, 'vec3(1.,.8,.55)', 0.4, 'steel');
  for (const [l, m] of [[black, vinyl], [pink, rose], [white, soft], [steel, metal]]) root.add(new T.Mesh(mergeGeometries(l), m));
  root.add(new T.Mesh(fists(), soft), H.o);
  for (const o of root.children) if (o.isMesh) o.castShadow = o.receiveShadow = true;
  root.position.copy(ray(X0, Y0, D));
  root.scale.setScalar(D / FAR);
  root.name = 'runner';
  const y = root.position.y;
  return {
    root,
    show(on, time, calm) {
      root.visible = on;
      H.time.value = calm ? 0 : time;
      if (!calm) root.position.y = y + 0.008 * sin(time * 1.7);
    },
  };
}
