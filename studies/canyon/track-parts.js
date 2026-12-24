// Shapes of the track: rails with a rolled top, clips, the far loop and hump, steel drums.
import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { Toy, at, circle } from '../valley/shapes.js';

const { abs, cos, hypot, max, min, sin, PI } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);

// An outline with rounded corners: [x, y, radius, segments, edge] -> points with normals to the left of the way.
export function outline(corners, open = true) {
  const out = [],
    n = corners.length;
  corners.forEach(([x, y, r = 0, seg = 3, edge = 0], i) => {
    const p = corners[(i + n - 1) % n],
      q = corners[(i + 1) % n],
      a = hypot(x - p[0], y - p[1]) || 1,
      b = hypot(q[0] - x, q[1] - y) || 1,
      d1 = [(x - p[0]) / a, (y - p[1]) / a],
      d2 = [(q[0] - x) / b, (q[1] - y) / b],
      n1 = [-d1[1], d1[0]],
      n2 = [-d2[1], d2[0]];
    if (open && i === 0) return out.push({ x, y, nx: n2[0], ny: n2[1], e: 0 });
    if (open && i === n - 1) return out.push({ x, y, nx: n1[0], ny: n1[1], e: 0 });
    const turn = Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1]),
      cut = min(r * abs(Math.tan(turn / 2)), a * 0.49, b * 0.49),
      R = cut / max(1e-6, abs(Math.tan(turn / 2))),
      s = Math.sign(turn),
      cx = x - d1[0] * cut + n1[0] * R * s,
      cy = y - d1[1] * cut + n1[1] * R * s;
    for (let k = 0; k <= seg; k++) {
      const t = turn * (k / seg),
        nx = n1[0] * cos(t) - n1[1] * sin(t),
        ny = n1[0] * sin(t) + n1[1] * cos(t);
      out.push({ x: cx - nx * R * s, y: cy - ny * R * s, nx, ny, e: k === 0 || k === seg ? edge * 0.15 : edge });
    }
  });
  return out;
}

export class Sheet {
  constructor() {
    Object.assign(this, { pos: [], nor: [], edge: [], shade: [], tone: [], index: [] });
  }
  put(p, n, edge = 0, shade = 0, tone = [0, 0, 0]) {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.edge.push(edge);
    this.shade.push(shade);
    this.tone.push(...tone);
    return this.pos.length / 3 - 1;
  }
  // Pulls an outline along frames { at, side, up }.
  pull(shape, frames, o = {}) {
    const rows = frames.map((f, i) => shape.map((s) => this.put(f.at.clone().addScaledVector(f.side, s.x).addScaledVector(f.up, s.y), f.side.clone().multiplyScalar(s.nx).addScaledVector(f.up, s.ny).normalize(), s.e, s.shade ?? 0, o.tone?.(f, s, i) ?? [f.run ?? 0, s.y, 0])));
    const link = (a, b) => {
      for (let k = 1; k < shape.length; k++) {
        const v = [a[k - 1], a[k], b[k], b[k - 1]];
        if (o.flip) this.index.push(v[0], v[2], v[1], v[0], v[3], v[2]);
        else this.index.push(v[0], v[1], v[2], v[0], v[2], v[3]);
      }
    };
    for (let i = 1; i < rows.length; i++) link(rows[i - 1], rows[i]);
    if (o.closed) link(rows.at(-1), rows[0]);
    if (o.caps)
      for (const [row, f, s] of [[0, frames[0], -1], [rows.length - 1, frames.at(-1), 1]]) {
        const n = V().crossVectors(f.side, f.up).multiplyScalar(o.flip ? s : -s),
          ids = rows[row].map((_, k) => this.put(frames[row].at.clone().addScaledVector(f.side, shape[k].x).addScaledVector(f.up, shape[k].y), n, 0.3, 0, o.tone?.(f, shape[k], row) ?? [f.run ?? 0, 0, 0])),
          c = shape.map((q) => new T.Vector2(q.x, q.y));
        for (const [a, b, d] of T.ShapeUtils.triangulateShape(c, [])) {
          const A = c[a], B = c[b], D = c[d],
            up = (B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x) > 0,
            face = V().crossVectors(f.side, f.up).dot(n) > 0;
          if (up === face) this.index.push(ids[a], ids[b], ids[d]);
          else this.index.push(ids[a], ids[d], ids[b]);
        }
      }
    return this;
  }
  geometry() {
    const g = new T.BufferGeometry();
    for (const [k, v, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['edge', this.edge, 1], ['shade', this.shade, 1], ['tone', this.tone, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(v, n));
    g.setIndex(this.index);
    return g;
  }
}

// The rail, from its foot at the road over the rolled top and down the outside, under the road.
export const RAIL = outline([[0, -0.14], [0, 0.75, 0.085, 5, 1], [0.335, 0.75, 0.03, 2, 0.7], [0.35, 0.725, 0.012, 1, -0.7], [0.385, 0.725, 0.012, 1, -0.7], [0.40, 0.75, 0.03, 2, 0.7], [0.55, 0.75, 0.085, 5, 1], [0.55, -0.38, 0.1, 3, 0.8], [0.3, -0.46, 0.05, 1, 0], [-1.6, -0.46]]);
for (const s of RAIL) s.shade = s.y < 0.02 && s.x < 0.1 ? 0.35 : s.y < -0.4 ? 0.8 : 0;

export function rounded(w, h, d, r, seg = 3) {
  const g = new T.BoxGeometry(1, 1, 1, 2 * seg + 1, 2 * seg + 1, 2 * seg + 1),
    p = g.attributes.position,
    q = g.attributes.normal,
    e = new Float32Array(p.count),
    size = [w / 2, h / 2, d / 2];
  // The rows of the box go into its corners.
  const step = (v) => {
    const k = Math.round((v + 0.5) * (2 * seg + 1));
    return k <= seg ? [-1, (k / seg) * (PI / 4)] : [1, ((2 * seg + 1 - k) / seg) * (PI / 4)];
  };
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)],
      dir = c.map((v) => {
        const [s, a] = step(v);
        return s * Math.tan(PI / 4 - a);
      }),
      far = max(...dir.map(abs)),
      v = V(...dir).divideScalar(far || 1).normalize(),
      s = c.map((x) => step(x)[0]);
    p.setXYZ(i, s[0] * (size[0] - r) + v.x * r, s[1] * (size[1] - r) + v.y * r, s[2] * (size[2] - r) + v.z * r);
    q.setXYZ(i, v.x, v.y, v.z);
    e[i] = max(abs(v.x), abs(v.y), abs(v.z)) < 0.97 ? 1 : 0;
  }
  g.setAttribute('edge', new T.BufferAttribute(e, 1));
  g.setAttribute('tone', new T.Float32BufferAttribute(new Float32Array(p.count * 3).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.deleteAttribute('uv');
  return g;
}

// Orange plastic of rails, clips, loop. tone: [way along, height, 1 for clips and 0 for rails].
export function plastic(mist, { far = false } = {}) {
  const v3 = 'vec3';
  return pbr({
    color: '#c43204', color2: '#d8480a', drift: 0.5, scale: 1.3, grain: 30, height: 0, roughness: 0.27, vary: 0.1, scratches: 0, grime: 0.12, grimeColor: '#7a2408', dust: 0.06, dustColor: '#c98a68',
    coat: 0.45, clearcoatRoughness: 0.16, envMapIntensity: 0.3, side: far ? T.DoubleSide : T.FrontSide, key: far ? 'far' : 'rail',
    head: 'varying vec3 vTone;',
    paint: `float clip_=vTone.z,run_=vTone.x,hi_=vTone.y;
      col=mix(col,vec3(.88,.27,.012)*(.88+.24*mid),clip_);
      // Drawn plastic: faint lines along the rail.
      float line_=n3(vec3(run_*.55,hi_*26.,1.))*.6+n3(vec3(run_*1.7,hi_*61.,5.))*.4;
      if(clip_<.5){col*=.95+.1*line_;rough+=(line_-.5)*.18;
        float sc_=smoothstep(.70,.76,n3(vec3(run_*.8+hi_*1.5,hi_*38.+p.x*3.,9.)))*near;col=mix(col,vec3(.96,.52,.32),sc_*.38);rough+=sc_*.2;
        ${far ? '' : `float sj=abs(fract(run_/7.+.08)-.5)*7.;sj=3.5-sj;float sp=fwidth(run_)+1e-4;if(sp<.6){float sn=1.-smoothstep(.012,.022+sp,sj);col*=1.-.6*sn*min(1.,.04/(sp+.01));}`}}
      // Rubbed pale on the edges, knocked and scuffed here and there.
      float wear=smoothstep(.55,.95,edge_*.55+fbm(p*4.5)*.75);col=mix(col,vec3(1.,.60,.34),wear*.22);rough+=wear*.12;
      float nick=smoothstep(.70,.74,fbm(p*9.+3.)*.72+edge_*.18);col=mix(col,vec3(.98,.68,.48),nick*.35);rough+=nick*.3;
      float smear_=smoothstep(.60,.78,n3(p*vec3(1.2,3.4,1.2)+7.));rough+=smear_*.12;col=mix(col,vec3(.72,.34,.20),smear_*.06);
      // Light wanders through thin edges and glows from inside.
      vec3 eye_=normalize(cameraPosition-p);float thin=pow(1.-clamp(abs(dot(n,eye_)),0.,1.),2.4);
      float sun_=clamp(dot(n,normalize(vec3(.75,.62,-.75))),0.,1.);
      // Two long lights slide along every rounded edge.
      vec3 h1_=normalize(eye_+normalize(vec3(.62,.42,-1.))),h2_=normalize(eye_+normalize(vec3(-.35,.9,.45)));
      float s1_=pow(max(0.,dot(n,h1_)),70.),s2_=pow(max(0.,dot(n,h2_)),40.),torn=.35+1.0*smoothstep(.30,.62,line_)*(clip_>.5?.8:1.);
      glowing+=(vec3(1.,.62,.26)*s1_*1.7+vec3(1.,.66,.42)*s2_*.42)*torn*(1.-off)*(.25+.75*max(edge_,.15));
      glowing+=(vec3(.42,.055,.000)*(.5+.5*mid)+vec3(.55,.17,.02)*thin*.55+vec3(.75,.33,.08)*edge_*(.12+.88*sun_)*(.35+1.1*smoothstep(.35,.65,line_)))*(1.-tucked*.7);`,
    mist: (s) => {
      s.vertexShader = 'attribute vec3 tone;varying vec3 vTone;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vTone=tone;\n#include <begin_vertex>');
      // Bright, but never so bright that the orange washes out.
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight-=totalDiffuse+totalEmissiveRadiance;outgoingLight=outgoingLight*vec3(.46,.29,.17)+totalEmissiveRadiance;{vec3 d_=totalDiffuse*mix(vec3(.54,.32,.22),vec3(.60,.48,.30),vTone.z);float k_=max(d_.r,.001);d_*=min(1.,(.74+(1.-exp(-max(0.,k_-.74)*1.2))*.16)/k_);outgoingLight+=d_;}
#include <opaque_fragment>`);
      mist(s);
    },
  });
}

// ---- the far pieces: a band of track with raised sides
const band = (w, r = 0.36, t = 0.3) =>
  outline([[-w / 2, -t, 0.08, 2, 0.6], [-w / 2, r, 0.12, 3, 1], [-w / 2 + 0.34, r, 0.12, 3, 1], [-w / 2 + 0.36, 0, 0.1, 2, -0.6], [w / 2 - 0.36, 0, 0.1, 2, -0.6], [w / 2 - 0.34, r, 0.12, 3, 1], [w / 2, r, 0.12, 3, 1], [w / 2, -t, 0.08, 2, 0.6], [-w / 2, -t, 0.08, 2, 0.6]], true).map((s, i, a) => (i === 0 || i === a.length - 1 ? { ...s, x: 0, y: -t, nx: 0, ny: -1 } : s));
const grown = (shape, k) => shape.map((s) => ({ ...s, x: s.x + s.nx * k, y: s.y + s.ny * k }));
function frames(points, steps, upAt) {
  const c = new T.CatmullRomCurve3(points),
    out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      p = c.getPointAt(t),
      d = c.getTangentAt(t),
      up0 = upAt?.(t) ?? V(0, 1, 0),
      side = V().crossVectors(d, up0).normalize(),
      up = V().crossVectors(side, d).normalize();
    out.push({ at: p, side, up, run: t * c.getLength() });
  }
  return out;
}
export function farTrack(ray) {
  const s = new Sheet(),
    joint = (f, w, i, clip = 0.24) => {
      const a = f[i];
      if (!a) return;
      const d = V().crossVectors(a.up, a.side),
        mk = (k) => ({ ...a, at: a.at.clone().addScaledVector(d, k) });
      s.pull(grown(band(w), 0.1), [mk(-clip), mk(clip)], { tone: () => [0, 0, 1], caps: false });
    };
  // The loop, seen from below and from its right: the near ring stands to the right of the far one.
  const D = 44,
    k = 1000 / D,
    R = 5.95,
    W = 3.5,
    a0 = 0.74,
    axis = V(sin(a0), 0, cos(a0)),
    flat = V(cos(a0), 0, -sin(a0)),
    mid = ray(557, 178, D),
    N = 84,
    ring = [];
  for (let i = 0; i <= N; i++) {
    // It winds a little sideways, so that the way in and the way out pass each other.
    const a = (i / N) * 2 * PI,
      out = V().addScaledVector(flat, sin(a)).addScaledVector(V(0, 1, 0), -cos(a));
    ring.push({ at: mid.clone().addScaledVector(out, R).addScaledVector(axis, (i / N - 0.5) * 0.9), side: axis.clone(), up: out.clone().negate(), run: a * R });
  }
  s.pull(band(W), ring);
  for (const i of [6, 17, 27, 36, 46, 57, 67, 77]) joint(ring, W, i);
  const foot = ring[N].at,
    toRight = frames([foot.clone().addScaledVector(flat, -0.2), foot.clone().addScaledVector(flat, 2.2), ray(655, 316, 50), ray(705, 332, 55), ray(800, 340, 60), ray(930, 350, 66)], 40);
  s.pull(band(W), toRight, { caps: true });
  for (const i of [9, 19, 29]) joint(toRight, W, i);
  const back = ring[0].at,
    toLeft = frames([ray(300, 330, 36), ray(400, 300, 39), back.clone().addScaledVector(flat, -3.4), back.clone()], 26);
  s.pull(band(W), toLeft, { caps: true });
  for (const i of [8, 17]) joint(toLeft, W, i);
  // The hump on pillars at the right: its end is cut off square and looks at us.
  const HW = 4.9,
    hump = frames([ray(1352, 306, 45), ray(1366, 301, 47.5), ray(1392, 281, 50), ray(1418, 260, 52.5), ray(1450, 256, 55), ray(1494, 273, 57.5), ray(1545, 298, 60), ray(1640, 318, 63), ray(1760, 316, 66)], 60);
  s.pull(band(HW, 0.42, 0.42), hump, { caps: true });
  for (const i of [13, 26, 38, 50]) joint(hump, HW, i, 0.2);
  // Where stone stands under all this: [top, width, turn].
  const under = (f, w) => ({ at: f.at.clone().addScaledVector(f.up, -0.3), w, turn: Math.atan2(f.side.x, f.side.z) + PI / 2 });
  return { sheet: s, posts: [under(hump[3], 4.2), under(hump[27], 3.4), under(hump[48], 3.4)] };
}

// ---- the drums. Along x from 0 (the bracket) to `long`; part: 0 steel, 1 cast iron, 2 rubber, 3 screw.
export function drum(long = 1.75, r = 0.82) {
  const t = new Toy(),
    ink = (part) => ({ paint: { color: new T.Color(1, 1, 1), metal: part, rough: 0, glow: 0 } }),
    lie = new T.Matrix4().makeRotationZ(-PI / 2), // y becomes x
    S = r / 0.62;
  t.turned([[0.0, 0.16, 0], [r * 0.62, 0.16, 0], [r * 0.66, 0.13, 0.5], [r * 0.68, 0.02, 1], [r * 0.74, 0, 1], [r * 0.97, 0, 1], [r * 1.045, 0.035, 1], [r * 1.05, 0.1, 0.6], [r * 1.05, 0.22, 0.4], [r * 1.03, 0.27, 1], [r, 0.29, 0]], 40, { ...ink(1), at: lie });
  t.turned([[r * 0.995, 0.28, 0], [r, 0.31, 0], [r, long * 0.86, 0], [r * 0.99, long * 0.875, 1], [r * 0.95, long * 0.88, 0]], 40, { ...ink(0), at: lie });
  t.turned([[r * 0.95, long * 0.87, 0], [r * 0.95, long * 0.9, 0], [r * 1.02, long * 0.905, 0.5], [r * 1.03, long * 0.93, 0.6], [r * 0.93, long * 0.935, 0], [r * 0.93, long * 0.95, 0], [r * 1.02, long * 0.955, 0.6], [r * 1.02, long * 0.985, 0.8], [r * 0.96, long, 0.8], [0, long, 0]], 28, { ...ink(2), at: lie });
  // The axle and its arm: a cast plate with a round head, foot down below the road.
  t.turned([[0.16 * S, -0.3, 0], [0.16 * S, 0.2, 0]], 16, { ...ink(2), at: lie });
  const arm = [];
  for (let i = 0; i <= 14; i++) arm.push([0.36 * S * cos((i / 14) * PI), 0.36 * S * sin((i / 14) * PI)]);
  arm.push([-0.40 * S, -0.9 * S], [-0.62 * S, -1.7 * S], [-0.62 * S, -2.2 * S], [0.62 * S, -2.2 * S], [0.62 * S, -1.7 * S], [0.40 * S, -0.9 * S]);
  const turn = new T.Matrix4().makeRotationY(-PI / 2); // the plate looks along -x
  t.plate(arm, 0.1, 0.36, { ...ink(1), bevel: 0.045, band: 0.03, at: turn });
  // The beam that holds it to the underside of the road.
  t.box(-0.23, -1.62, 1.1, 0.24, 0.34, 2.6, { ...ink(1), bevel: 0.05 });
  const dome = (y, q, part) => {
    const m = new T.Matrix4().makeTranslation(-0.355, y, 0).multiply(new T.Matrix4().makeRotationZ(PI / 2));
    t.turned([[q * 1.25, 0, 0.4], [q * 1.25, 0.02, 0.8], [q, 0.03, 0], [q * 0.97, 0.055, 0.6], [q * 0.75, 0.09, 0.2], [q * 0.4, 0.11, 0], [0, 0.115, 0]], 20, { ...ink(part), at: m });
  };
  dome(0, 0.1 * S, 3);
  dome(-0.62 * S, 0.13 * S, 4);
  const g = t.geometry(false),
    kind = g.attributes.kind,
    n = kind.count,
    e = new Float32Array(n),
    part = new Float32Array(n),
    shade = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    e[i] = kind.getX(i);
    part[i] = kind.getY(i);
  }
  g.setAttribute('edge', new T.BufferAttribute(e, 1));
  g.setAttribute('shade', new T.BufferAttribute(shade, 1));
  g.setAttribute('part', new T.BufferAttribute(part, 1));
  g.deleteAttribute('color');
  g.deleteAttribute('kind');
  g.userData = { screw: -0.62 * S, r, long };
  return g;
}
export function steel(mist, uniforms, g) {
  const f = (x) => Number(x).toFixed(4);
  return pbr({
    color: '#8d8c92', color2: '#a9a6a8', drift: 1.2, scale: 2, grain: 24, height: 0, roughness: 0.3, vary: 0.08, metalness: 1, scratches: 0, grime: 0.2, grimeColor: '#1c1a20', dust: 0, world: false,
    envMapIntensity: 0.9, uniforms, key: 'drum',
    head: `varying float vPart;varying vec3 vWn;uniform float uTime;
      // What long, brushed steel shows: bands of sky, dark canyon and orange road, smeared around it.
      vec3 round_(vec3 n,float wob){float y=n.y+wob;vec3 c=mix(vec3(.30,.085,.02),vec3(.075,.06,.085),smoothstep(-.75,-.25,y));
        c=mix(c,vec3(.26,.22,.27),smoothstep(-.25,.35,y));c=mix(c,vec3(.30,.32,.44),smoothstep(.45,.75,y));
        c+=vec3(1.,.95,.95)*exp(-pow((y-.62)/.13,2.))*.95+vec3(.85,.84,1.)*exp(-pow((y-.92)/.05,2.))*.45;
        c+=vec3(1.,.55,.20)*exp(-pow((y+.02)/.05,2.))*.9+vec3(1.,.42,.12)*exp(-pow((y+.20)/.035,2.))*.55+vec3(.9,.8,.75)*exp(-pow((y-.27)/.04,2.))*.35;
        return c;}`,
    paint: `int part_=int(vPart+.5);float along=p.x;
      if(part_==0){
        // Turned lines around the drum, sharp and soft, that never blur away.
        float l1=n3(vec3(along*95.,1.,1.)),l2=n3(vec3(along*31.,4.,2.)),l3=n3(vec3(along*7.,7.,3.)),fd=1.-smoothstep(.004,.02,fwidth(along));
        l1=mix(.5,l1,fd);float band=l1*.35+l2*.4+l3*.25,a=atan(p.z,p.y);
        float spin_=n3(vec3(a*3.+uTime*31.,along*9.,3.))*.5+n3(vec3(a*9.-uTime*17.,along*26.,8.))*.5;
        vec3 wn=normalize(vWn);col=vec3(.03);metal=.4;rough=.35;
        vec3 sh=round_(wn,(l2-.5)*.012+(l3-.5)*.012+(spin_-.5)*.008);
        sh*=.36+1.0*band;sh+=vec3(.9,.88,.92)*smoothstep(.80,.95,l1)*.14;
        float ring_=exp(-pow((along-.50)/.012,2.))+exp(-pow((along-.56)/.007,2.))*.7+exp(-pow((along-${f(g.userData.long*.82)})/.010,2.))*.8;sh=mix(sh,sh*.5+vec3(.85,.85,.92)*smoothstep(-.3,.8,wn.y),min(1.,ring_));
        sh*=mix(.35,1.,smoothstep(.27,.42,along))*mix(.4,1.,smoothstep(${f(g.userData.long*.875)},${f(g.userData.long*.84)},along));
        glowing+=sh*.80;
      }else if(part_==1){float cast_=fbm(p*14.),r_=length(p.yz);col=vec3(.075,.076,.088)*(.5+1.*cast_);rough=.50+.2*(cast_-.5);metal=.75;
        float worn_=smoothstep(.45,.8,edge_*.6+cast_*.6);col=mix(col,vec3(.50,.49,.52),worn_*.8);rough=mix(rough,.28,worn_);
        if(p.x>0.&&p.x<.3){float s_=n3(vec3(atan(p.z,p.y)*4.+uTime*23.,r_*22.,4.));col*=.7+.6*s_;}
        if(p.x>-.02&&p.x<.18&&r_<${f(g.userData.r * 0.72)})col*=.12;}
      else if(part_==2){col=vec3(.018,.016,.018)*(1.+edge_*3.);rough=.55;metal=0.;}
      else{col=vec3(.62,.60,.62);rough=.24;if(part_==4){vec2 c_=vec2(p.z,p.y-(${f(g.userData.screw)}));c_=mat2(.8,.6,-.6,.8)*c_;float R=${f(0.13 * (g.userData.r / 0.62))};c_/=R;
        float arm_=max(step(abs(c_.x),.17)*step(abs(c_.y),.58),step(abs(c_.y),.17)*step(abs(c_.x),.58));col*=1.-arm_*.94;metal*=1.-arm_;rough+=arm_*.5;}
        else{float d_=length(p.yz)/${f(0.1 * (g.userData.r / 0.62))};col*=1.-.8*(smoothstep(.55,.45,d_));}}`,
    mist: (s) => {
      s.vertexShader = 'attribute float part;varying float vPart;varying vec3 vWn;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vPart=part;vWn=normal;
        #ifdef USE_INSTANCING
        vWn=mat3(instanceMatrix)*vWn;
        #endif
        vWn=mat3(modelMatrix)*vWn;`);
      mist(s);
    },
  });
}

// Stone under the track: a pillar with a broad head, hung from its top.
export function pillar() {
  const t = new Toy(),
    o = { paint: { color: new T.Color(1, 1, 1), metal: 0, rough: 0, glow: 0 }, bevel: 0.03 },
    slab = (y0, y1, a, b) => {
      const p = [];
      for (const [y, w] of [[y0, a], [y1, b]]) for (const x of [-1, 1]) for (const z of [-1, 1]) p.push([x * w * 0.5, y, z * w * 0.5]);
      t.block(p, o);
    };
  slab(-0.22, 0, 1.0, 1.04);
  slab(-0.36, -0.22, 0.8, 0.96);
  slab(-1.0, -0.36, 0.86, 0.72);
  const g = t.geometry(false),
    k = g.attributes.kind;
  g.setAttribute('edge', new T.BufferAttribute(Float32Array.from({ length: k.count }, (_, i) => k.getX(i)), 1));
  g.deleteAttribute('color');
  g.deleteAttribute('kind');
  return g;
}
export const stone = (mist) =>
  pbr({ color: '#5d5560', color2: '#7a6a6c', drift: 0.12, scale: 0.7, grain: 3, height: 0.006, stretch: [1, 0.3, 1], roughness: 0.75, vary: 0.1, scratches: 0, chip: 0.2, under: '#84797c', underMetal: 0.1, grime: 0.5, dust: 0.2, envMapIntensity: 0.5, key: 'stone', mist });
export { at, circle };
