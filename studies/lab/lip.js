// The melted lip around the hole. Its far side was read off the picture: every segment is an outline in pixels, laid on
// an upright curtain that follows the rim, then blown up like a cushion, so that ends, seams and drips come out round.
// The near side, and what the picture does not show, follow the same recipe with made-up outlines.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';
import { LIGHT } from './light.js';
import { ray, SHOT, SLIME } from './place.js';
import { LONG, clamp, ease, noise, rim, rng } from './ground-solid.js';

const { min, max, abs, hypot, floor, ceil, cos, sin, PI, sqrt } = Math;
const EYE = new T.Vector3(0, SHOT.eye, 0);

// ---- across the rim: flat floor, a broad melted roll, then straight down. t runs along it.
const NOSE = -0.2, DROP = 0.17, TURN = 0.44;
const nearSide = (s) => ease(LONG * 0.60, LONG * 0.68, s) * (1 - ease(LONG * 0.985, LONG * 1.0, s)) + (s < LONG * 0.02 ? 1 - ease(0, LONG * 0.02, s) : 0) * 0;
const wide = (s) => 0.34 + 0.20 * nearSide(((s % LONG) + LONG) % LONG);
export const OUTER = 0.34; // where the lip begins and the floor ends
function across(t, s) {
  const a = wide(s);
  if (t <= 0) return [NOSE + a - t, NOSE + a - t > OUTER ? -0.012 : -0.0015 * ease(0, -0.06, t), 0, 1]; // tucked under the floor
  if (t < TURN) {
    const f = ((t / TURN) * PI) / 2;
    return [NOSE + a * (1 - sin(f)), -DROP * (1 - cos(f)), -sin(f) * 0.9, cos(f)];
  }
  return [NOSE, -DROP - (t - TURN), -1, 0];
}
// Where the eye's ray through a pixel meets the curtain: along the rim, and down.
const M = 1500, LINE = Array.from({ length: M + 1 }, (_, i) => rim((i / M) * LONG, NOSE));
export function curtain(px, py) {
  const a = ray(px, py, 1).sub(EYE);
  let best = 0, at = null;
  for (let i = 0; i < M; i++) {
    const p = LINE[i], q = LINE[i + 1], c = a.x * p.z - a.z * p.x, d = a.x * q.z - a.z * q.x;
    if (c < 0 === d < 0) continue;
    const u = c / (c - d), z = p.z + (q.z - p.z) * u, k = z / a.z;
    if (k > best) ((best = k), (at = [((i + u) / M) * LONG, SHOT.eye + a.y * k]));
  }
  if (!at) return null;
  return [at[0], at[1] < -DROP ? TURN + (-at[1] - DROP) : TURN * 0.8];
}

// ---- the far side, by the pixels of the picture. Each: down the left seam, along the lower edge, up the right seam.
const FAR = [
  [[660, 834], [663, 856], [671, 877], [681, 896], [689, 909], [698, 914], [692, 895], [685, 876], [682, 856], [686, 832]],
  [[688, 832], [683, 856], [682, 874], [688, 886], [694, 893], [698, 906], [703, 915], [706, 893], [715, 886], [721, 873], [735, 866], [745, 867], [750, 876], [757, 860], [758, 835], [756, 812], [748, 800]],
  [[748, 800], [756, 812], [759, 835], [753, 855], [751, 880], [753, 905], [756, 922], [763, 932], [771, 936], [780, 932], [787, 921], [790, 903], [791, 880], [792, 840], [790, 795]],
  [[790, 795], [792, 840], [794, 864], [802, 854], [820, 847], [840, 836], [862, 832], [872, 838], [881, 841], [888, 839], [896, 832], [903, 822], [902, 800], [892, 786]],
  [[892, 786], [902, 800], [902, 825], [894, 845], [896, 865], [899, 875], [906, 880], [912, 876], [916, 864], [919, 848], [926, 830], [935, 815], [946, 811], [955, 812], [961, 822], [964, 810], [963, 794], [957, 784]],
  [[957, 784], [963, 794], [965, 812], [964, 826], [968, 838], [972, 827], [982, 827], [990, 819], [997, 808], [1011, 799], [1012, 786], [1006, 776]],
  [[1050, 748], [1053, 775], [1060, 776], [1065, 768], [1071, 759], [1077, 752], [1086, 748], [1097, 747], [1103, 758], [1108, 770], [1110, 785], [1114, 796], [1121, 800], [1128, 796], [1131, 785], [1135, 765], [1141, 750], [1147, 747], [1151, 757], [1152, 770], [1155, 776], [1160, 778], [1164, 774], [1167, 760], [1168, 743], [1177, 742], [1179, 725], [1176, 715]],
  [[1178, 715], [1179, 738], [1186, 746], [1194, 744], [1201, 737], [1204, 720], [1203, 704]],
  [[1207, 704], [1205, 725], [1205, 742], [1215, 748], [1226, 757], [1234, 759], [1240, 757], [1244, 768], [1247, 785], [1252, 795], [1259, 799], [1266, 796], [1271, 786], [1278, 774], [1274, 750], [1273, 712]],
  [[1273, 712], [1274, 750], [1278, 772], [1284, 767], [1292, 770], [1301, 773], [1296, 750], [1292, 714]],
  [[1292, 714], [1296, 748], [1301, 773], [1308, 784], [1318, 791], [1325, 791], [1318, 765], [1312, 735], [1311, 716]],
  [[1312, 716], [1313, 738], [1319, 765], [1326, 790], [1331, 805], [1339, 816], [1342, 835], [1344, 852], [1348, 862], [1354, 866], [1360, 864], [1362, 845], [1358, 800], [1352, 760], [1348, 733], [1343, 722]],
  [[1349, 733], [1352, 760], [1357, 800], [1361, 845], [1362, 880], [1361, 910], [1355, 935], [1349, 950], [1362, 956], [1378, 957], [1390, 954], [1395, 949], [1389, 925], [1385, 895], [1385, 865], [1388, 840], [1393, 826], [1398, 827], [1404, 828], [1410, 822], [1412, 810], [1420, 800], [1430, 770], [1434, 745], [1434, 735]],
  [[1434, 735], [1433, 750], [1428, 775], [1414, 806], [1435, 811], [1458, 820], [1490, 839], [1512, 853], [1514, 800], [1515, 768]],
  [[1516, 768], [1515, 800], [1513, 854], [1524, 863], [1535, 880], [1537, 850], [1537, 790]],
];
const spline = (p, n = 3) => {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[max(0, i - 1)], p[i], p[i + 1], p[min(p.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)));
    }
  }
  return [...out, p.at(-1)];
};

// One cushion from an outline in (s, t). `edge` is open at the top, where it runs out onto the floor.
function cushion(edge, o, bag) {
  const { step = 0.05, high = 0.13, soft = 0.17, top = -0.24, out = 0, place = across, hang = true } = o,
    e = o.closed ? [...edge, edge[0]] : [[edge[0][0], top - 1], ...edge, [edge.at(-1)[0], top - 1]],
    s0 = min(...e.map((q) => q[0])) - step, s1 = max(...e.map((q) => q[0])) + step, t1 = max(...e.map((q) => q[1])) + step,
    nx = ceil((s1 - s0) / step) + 1, ny = ceil((t1 - top) / step) + 1,
    D = new Float32Array(nx * ny), L = new Float32Array(nx * ny), G = new Float32Array(nx * ny);
  const foot = [];
  for (let i = 1; i < edge.length; i++) foot.push([edge[i - 1], edge[i]]);
  // The seams are those stretches that stand upright next to a neighbor; the rest is the melting edge.
  const low = foot.filter(([a, b], i) => !(i < (o.seam?.[0] ?? 0) || i >= foot.length - (o.seam?.[1] ?? 0)));
  const seams = [...foot.filter((f) => !low.includes(f)), [e[0], e[1]], [e.at(-2), e.at(-1)]];
  const dist = (x, y, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy + 1e-9));
    return hypot(x - a[0] - dx * t, y - a[1] - dy * t);
  };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = s0 + i * step, y = top + j * step;
      let d = 1e9, odd = false, l = 1e9, m = 1e9;
      for (let k = 0; k < e.length; k++) {
        const a = e[k], b = e[(k + 1) % e.length];
        if (k < e.length - 1) d = min(d, dist(x, y, a, b));
        if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd;
      }
      for (const [a, b] of low) l = min(l, dist(x, y, a, b));
      for (const [a, b] of seams) m = min(m, dist(x, y, a, b));
      D[j * nx + i] = odd ? d : -d;
      G[j * nx + i] = m;
      L[j * nx + i] = l;
    }
  // Height of the cushion, smoothed so that a narrow drip has no ridge.
  const dome = (u) => sqrt(1 - (1 - clamp(u)) ** 2);
  let H = D.map((d, i) => (d <= 0 ? 0 : high * dome(L[i] / soft) * (0.25 + 0.75 * dome(G[i] / (o.crease ?? 0.09)))));
  for (let r = 0; r < 3; r++) {
    const K = H.slice();
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const c = j * nx + i;
        if (D[c] > step * 1.01) K[c] = 0.4 * H[c] + 0.15 * (H[c - 1] + H[c + 1] + H[c - nx] + H[c + nx]);
      }
    H = K;
  }
  // March over the squares; where the edge crosses, a point sits right on it, shared by front and back.
  const ids = new Map(), P = [], tri = [];
  const point = (key, x, y, d, h, l, back) => {
    const k = back && d > 1e-6 ? 'b' + key : key;
    if (ids.has(k)) return ids.get(k);
    const r = place(y, x), fade = hang ? ease(top, 0.12, y) : 1, hh = (back ? -h * 0.75 : h) * fade + out * fade,
      wob = hang ? (noise(x * 1.7 + 3, y * 1.4) - 0.5) * 0.05 * fade * (back ? -1 : 1) * clamp(d / 0.2) : 0, q = r[0] + r[2] * (hh + wob), Y = r[1] + r[3] * (hh + wob), p = rim(x, q);
    const v3 = [p.x, Y, p.z];
    if (o.lean) { const m = o.lean(Y); v3[0] *= m; v3[1] = SHOT.eye + (Y - SHOT.eye) * m; v3[2] *= m; }
    P.push({ p: v3, low: clamp(1 - l / (o.reach ?? 0.4)) + (o.lime ? 2 : 0), d: clamp(d / 0.2), t: y, s: x });
    ids.set(k, P.length - 1);
    return P.length - 1;
  };
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], d = c.map(([a, b]) => D[b * nx + a]);
      if (d.every((v) => v <= 0)) continue;
      const loop = (back) => {
        const out_ = [];
        for (let k = 0; k < 4; k++) {
          const [a, b] = c[k], [a2, b2] = c[(k + 1) % 4], u = d[k], v = d[(k + 1) % 4], n = b * nx + a, n2 = b2 * nx + a2;
          if (u > 0) out_.push(point(n, s0 + a * step, top + b * step, u, H[n], L[n], back));
          if (u > 0 !== v > 0) {
            const f = u / (u - v);
            out_.push(point('e' + min(n, n2) + '_' + max(n, n2), s0 + (a + (a2 - a) * f) * step, top + (b + (b2 - b) * f) * step, 0, 0, L[n] + (L[n2] - L[n]) * f, back));
          }
        }
        return out_;
      };
      const f = loop(false);
      for (let k = 2; k < f.length; k++) tri.push(f[0], f[k - 1], f[k]);
      if (hang && top + j * step >= TURN * 0.9) {
        const b = loop(true);
        for (let k = 2; k < b.length; k++) tri.push(b[0], b[k], b[k - 1]);
      }
    }
  const base = bag.pos.length / 3;
  for (const q of P) (bag.pos.push(...q.p), bag.how.push(q.low, q.d, q.t, q.s));
  for (const k of tri) bag.idx.push(k + base);
}
const newBag = () => ({ pos: [], how: [], idx: [] });
function skin(bag, flip) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(bag.pos, 3));
  g.setAttribute('how', new T.Float32BufferAttribute(bag.how, 4));
  if (flip) for (let i = 0; i < bag.idx.length; i += 3) [bag.idx[i + 1], bag.idx[i + 2]] = [bag.idx[i + 2], bag.idx[i + 1]];
  g.setIndex(bag.idx);
  g.computeVertexNormals();
  return g;
}

export function makeLip(mist) {
  const bag = newBag(), S = (s) => ((s % LONG) + LONG) % LONG;
  let end = 0, start = LONG;
  // The thick one leans toward us on its way down: it stands on the pool where the picture has its foot.
  const [ps, pt] = curtain(1372, 948), pq = rim(ps, NOSE), pd = hypot(pq.x, pq.z), py = TURN - DROP - pt, stop = ray(1372, 953, 1).sub(EYE),
    land = (hypot(stop.x, stop.z) * (SHOT.eye - SLIME)) / -stop.y / pd, pour = (y) => 1 + (land - 1) * ease(-0.75, py, y);
  FAR.forEach((px, i) => {
    let e = px.map((p) => curtain(...p)).filter(Boolean);
    // The curtain runs away from us at its left end: hold the seams in order.
    e = spline(e, 2);
    start = min(start, ...e.map((q) => q[0]));
    end = max(end, ...e.map((q) => q[0]));
    cushion(e, { seam: [4, 4], step: 0.047, reach: i > 12 ? 0.05 : i === 12 ? 0.34 : 0.42, soft: i === 0 || i === 7 || i === 9 || i === 10 ? 0.1 : 0.16, lean: i === 12 ? pour : i === 11 ? (y) => 1 - 0.02 * ease(-0.3, -1, y) : null, high: i === 12 ? 0.2 : i === 7 ? 0.17 : i === 11 ? 0.17 : 0.12 }, bag);
  });
  // The bead along the lower edge on the right.
  cushion(spline([[1512, 854], [1490, 839], [1458, 820], [1435, 811], [1413, 806], [1411, 797], [1414, 791], [1435, 796], [1470, 812], [1490, 826], [1508, 842], [1512, 854]].map((p) => curtain(...p)), 2), { closed: true, seam: [0, 7], step: 0.04, soft: 0.08, crease: 0.08, high: 0.05, out: 0.12, reach: 0.12 }, bag);
  // Slime runs over it from under Bomb: one long tongue.
  cushion(spline([[986, 764], [998, 784], [1003, 802], [1005, 822], [1008, 844], [1013, 857], [1021, 862], [1030, 857], [1034, 840], [1037, 815], [1042, 800], [1045, 786], [1050, 775], [1057, 760], [1065, 742], [1069, 730]].map((p) => curtain(...p)), 2), { lime: true, seam: [0, 0], step: 0.047, out: 0.09, high: 0.15, soft: 0.17, top: -0.3 }, bag);
  // On around: longer pieces with a soft lower edge and a drip here and there. Seams where the picture shows them.
  const r = rng(41), cuts = [end];
  const seen = [[868, 973], [1100, 1004]].map(([x, y]) => { let b = 1e9, at = 0; const q = ray(x, y, 1).sub(EYE), p = q.multiplyScalar(-SHOT.eye / q.y); for (let i = 0; i < M; i++) { const l = LINE[i], d = hypot(l.x - p.x, l.z - p.z); if (d < b) ((b = d), (at = (i / M) * LONG)); } return at; });
  while (cuts.at(-1) < LONG * 0.80) cuts.push(cuts.at(-1) + 1.3 + r() * 1.5);
  const last = seen[0];
  while (cuts.at(-1) > last - 1.2) cuts.pop();
  cuts.push(last, LONG + 0.12, LONG + start);
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i] + 0.004, b = cuts[i + 1] - 0.004, n = max(3, Math.round((b - a) / 0.22)), e = [[a, 0.2]];
    const drip = r() < 0.6 ? floor(1 + r() * (n - 1)) : -1;
    for (let k = 0; k <= n; k++) e.push([a + ((b - a) * k) / n, TURN + 0.42 + 0.12 * r() + (k === drip ? 0.5 + r() * 0.5 : 0)]);
    e.push([b, 0.2]);
    cushion(spline(e, 3), { seam: [3, 3], step: 0.085, soft: 0.16, high: 0.09, top: i >= cuts.length - 3 ? -0.26 : -0.08 }, bag);
  }
  // What stands behind the seams.
  const bk = newBag(), n = 260;
  for (let i = 0; i <= n; i++)
    for (const [t, q] of [[-0.3, 0.02], [0.05, 0.03], [0.25, 0.05], [TURN, 0.06], [TURN + 0.3, 0.07]]) {
      const s = S((i / n) * LONG), a = across(t, s), p = rim(s, a[0] - a[2] * q);
      bk.pos.push(p.x, a[1] - a[3] * q, p.z);
      bk.how.push(0, 0, t, s);
    }
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; bk.idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const base = bag.pos.length / 3;
  bag.pos.push(...bk.pos); bag.how.push(...bk.how); for (const k of bk.idx) bag.idx.push(k + base);
  // Which way round do they face? Up on the floor.
  let up = 0;
  { const v = (k) => new T.Vector3().fromArray(bag.pos, k * 3); for (let i = 0; i < 900; i += 3) { const [a, b, c] = bag.idx.slice(i, i + 3); up += v(b).sub(v(a)).cross(v(c).sub(v(a))).y > 0 ? 1 : -1; } }
  const g = skin(bag, up < 0);
  return { mesh: new T.Mesh(g, lipCoat(mist)), g };
}

// ---- see-through lilac, smoky inside, with the lime shining up through it
function lipCoat(mist) {
  const s = {
    vertexShader: `attribute vec4 how;varying vec4 vHow;varying vec3 vN;
      void main(){vHow=how;vN=normal;vec3 transformed=position;
      #include <project_vertex>
      }`,
    fragmentShader: `varying vec4 vHow;varying vec3 vN;${NOISE}
      void main(){vec4 diffuseColor=vec4(1.);
      vec3 n=normalize(vN),v=normalize(cameraPosition-vWorld);if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.02);
      float s=vHow.w,t=vHow.z,low=vHow.x>1.5?vHow.x-2.:min(vHow.x,1.),near_=1.-smoothstep(6.5,9.5,-vWorld.z);
      // The skin sags in long, soft folds.
      float f1=n3(vec3(s*4.,t*1.2,1.)),f2=n3(vec3(s*15.,t*1.3,4.)),f3=n3(vec3(s*40.,t*1.6,8.)),face=max(smoothstep(.66,.36,n.y)*(1.-near_),smoothstep(.40,.52,t)),dn=-vWorld.y;
      vec3 side=normalize(cross(vec3(0.,1.,0.),n)+1e-4);n=normalize(n+side*((f2-.5)*.22+(f3-.5)*.05)*face);
      float nv=clamp(dot(n,v),0.,1.),e=1.-nv,wander=n3(vec3(s*2.6+t*2.2,t*3.2,5.)),fold=n3(vec3(s*9.+wander*2.5,t*1.1,6.));
      // Lime gathers along the lower edge and in the tips; higher up it only shines through.
      float brim=smoothstep(.70,1.02,low+(wander-.5)*.42),right_=smoothstep(6.6,7.1,vWorld.x)*(1.-near_),deep=smoothstep(.55,1.55,dn+(f1-.5)*.4)*(1.-.8*right_),down=smoothstep(.20,.55,dn);
      fold=mix(fold,.45,right_*.7);vec3 smoke=mix(mix(vec3(.150,.112,.100),vec3(.185,.125,.165),right_),vec3(.180,.160,.062),wander)*(.55+.80*fold);
      smoke=mix(smoke,vec3(.25,.27,.045)*(.6+.8*fold),smoothstep(.15,.85,low)*down*.85);
      smoke+=vec3(.20,.17,.14)*smoothstep(.62,.80,f2)*.40;
      smoke=mix(smoke,mix(vec3(.30,.40,.025),vec3(.56,.86,.02),smoothstep(.75,1.25,dn))*(.40+1.0*fold),deep*.92);
      vec3 lime=vec3(.60,.90,.015)*(.60+.65*fold);
      float all_=step(1.5,vHow.x);
      vec3 c=mix(smoke,lime,brim*down*mix(.90,.75,deep));
      if(all_>.5){face=1.;down=1.;}
      // A darker ring where the wall is seen through its thickness, then the bright skin.
      c*=1.-.45*smoothstep(.22,.45,e)*(1.-smoothstep(.50,.72,e));
      c+=mix(vec3(.30,.24,.30),vec3(.80,1.,.08),smoothstep(.25,.6,dn+low*.2)*(1.-right_*.9))*smoothstep(.40,.72,e)*(.85+.4*f1);
      c+=vec3(.62,.85,.04)*smoothstep(.10,-.55,n.y)*down*.8*(1.-.8*right_);
      // Above, it is the floor that runs out: lilac, with the hall lying on it in soft streaks.
      float st=n3(vec3(vWorld.x/max(4.,-vWorld.z)*22.,vWorld.z*.15,2.)),cl=n3(vec3(vWorld.xz*vec2(1.3,3.),2.));
      vec3 top=mix(mix(vec3(.215,.150,.235),vec3(.235,.165,.275),near_),mix(vec3(.300,.225,.330),vec3(.38,.27,.46),near_),cl*.5+.5*smoothstep(.45,.8,st));
      top+=vec3(.50,.42,.62)*smoothstep(.70,.90,st)*mix(.15,.6,near_);top*=mix(1.,1.25-.45*smoothstep(.3,.7,cl),near_);
      c=mix(top,c,face);
      vec3 r=reflect(-v,n);float fr=.05+.6*pow(1.-nv,4.);
      vec3 h=hallAt(r,.1);c+=min(h,vec3(1.6))*fr*mix(.6,.3,brim)*face*(1.-.6*all_);
      // Lamps in the wet skin: a thin line where the roll begins, a broken one along the shoulder with a warm fringe, and windows in every bulge.
      float wet=smoothstep(.42,.60,n3(vec3(s*1.7,t*2.,3.))*.65+f2*.35),up_=(1.-smoothstep(.44,.6,t))*(1.-all_),far_=1.-near_;
      float l1=exp(-pow((n.y-.968)/.016,2.)),l2=exp(-pow((n.y-.62)/.075,2.)),l3=exp(-pow((n.y-.44)/.05,2.));
      c+=(vec3(.80,.72,.90)*l1*(.02+.12*smoothstep(.4,.7,cl))+vec3(1.,.93,1.05)*l2*(.10+1.0*wet)+vec3(.60,.32,.22)*l3*(.1+.5*wet))*up_*far_;
      c+=(vec3(.95,.88,1.05)*(smoothstep(.55,.95,e)+exp(-pow((t-.30)/.05,2.))*.55)*(.45+.55*wet)*smoothstep(.10,.30,t)+vec3(.75,.30,.62)*exp(-pow((t-.02)/.022,2.))*(.15+.5*cl))*near_*up_;
      float gl=smoothstep(.945,.985,dot(r,normalize(vec3(-.30,.22,.92))))*(.25+.75*smoothstep(.42,.6,f2))+smoothstep(.965,.99,dot(r,normalize(vec3(.38,.50,.78))));
      gl+=smoothstep(.960,.985,dot(n,normalize(vec3(-.18,-.40,.90))))*smoothstep(.55,.9,low)*1.2;
      c+=vec3(1.,1.,.86)*min(gl,1.2)*(.35+.65*wet)*smoothstep(.40,.55,t)*.9;
      // The seams are deep and thin.
      c*=mix(1.,mix(.50,1.,smoothstep(.0,.20,vHow.y)),step(low,.6)*mix(1.,.45,near_));
      // The tongue is slime through and through: ropes of light run down in it, its edges glow.
      float wet_=max(all_,smoothstep(.62,1.05,dn+low*.12)*(1.-right_)*.92);
      if(wet_>.01){vec3 c0=c;float rope=n3(vec3(s*9.+wander*5.,t*1.1,2.))*.65+n3(vec3(s*24.+wander*7.,t*1.6,5.))*.35;
        c=mix(vec3(.085,.21,.002),vec3(.40,.70,.008),smoothstep(.36,.60,rope));c=mix(c,vec3(.62,.93,.03),smoothstep(.70,1.,low)*.85);
        c+=vec3(.75,.85,.25)*smoothstep(.64,.74,rope)*smoothstep(.45,.65,f1)+vec3(1.,1.,.8)*min(gl,1.)*smoothstep(.45,.6,rope);c+=vec3(.35,.45,.05)*smoothstep(.45,.75,e)*(1.-all_);c=mix(c0,c,wet_);}
      vec3 outgoingLight=c;
      #include <opaque_fragment>
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  };
  s.fragmentShader = LIGHT + s.fragmentShader;
  mist(s);
  s.fragmentShader = s.fragmentShader.replace('outgoingLight=haze(outgoingLight);', 'outgoingLight=mix(haze(outgoingLight),outgoingLight,.6*smoothstep(.0,.5,-vWorld.y));');
  return new T.ShaderMaterial(s);
}
