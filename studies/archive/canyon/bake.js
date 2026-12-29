// Lays a toy out flat and paints its lacquer once into a sheet: color, tangent-space normal, and roughness with metal.
// It happens while the page loads, from the same fields as the live paint, so there is nothing more to download.
// Works for any game that reads plain PBR pictures: `sheet.save()` gives them as canvases.
import * as T from 'three';
import { FIELD_SET, FIELD_VARYINGS, FIELD_VERT, FIELDS } from './paint-fields.js';

const { max, min, ceil, hypot } = Math;
const V = () => new T.Vector3();
// Cuts the skin into pieces that are nearly flat, and packs them into a square. Returns a copy with `uv`.
export function unfold(g, size, pad = 3) {
  const P = g.attributes.position, I = g.index.array, n = I.length / 3, a = V(), b = V(), c = V(), nor = [], area = [],
    edges = new Map(), charts = [], mine = new Int32Array(n).fill(-1), S = g.attributes.shade;
  for (let t = 0; t < n; t++) {
    a.fromBufferAttribute(P, I[t * 3]); b.fromBufferAttribute(P, I[t * 3 + 1]).sub(a); c.fromBufferAttribute(P, I[t * 3 + 2]).sub(a);
    const x = V().crossVectors(b, c); area.push(x.length() / 2); nor.push(x.normalize());
    for (let e = 0; e < 3; e++) { const p = I[t * 3 + e], q = I[t * 3 + ((e + 1) % 3)], k = p < q ? p * 1e6 + q : q * 1e6 + p; edges.has(k) ? edges.get(k).push(t) : edges.set(k, [t]); }
  }
  const next = (t) => [0, 1, 2].flatMap((e) => { const p = I[t * 3 + e], q = I[t * 3 + ((e + 1) % 3)]; return edges.get(p < q ? p * 1e6 + q : q * 1e6 + p); });
  for (const seed of [...nor.keys()].sort((x, y) => area[y] - area[x])) {
    if (mine[seed] >= 0 || area[seed] < 1e-9) continue;
    const list = [seed], N = nor[seed];
    mine[seed] = charts.length;
    for (let i = 0; i < list.length; i++) for (const t of next(list[i])) if (mine[t] < 0 && nor[t].dot(N) > 0.68) (mine[t] = charts.length), list.push(t);
    // Turned so that its box is as small as can be.
    const ids = [...new Set(list.flatMap((t) => [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]]))], u = V().set(Math.abs(N.x) < 0.9 ? 1 : 0, Math.abs(N.x) < 0.9 ? 0 : 1, 0).cross(N).normalize(), v = V().crossVectors(N, u);
    let best = null;
    for (let k = 0; k < 24; k++) {
      const s = Math.sin((k / 48) * Math.PI), o = Math.cos((k / 48) * Math.PI);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const at = ids.map((i) => { a.fromBufferAttribute(P, i); const x = a.dot(u), y = a.dot(v), X = x * o - y * s, Y = x * s + y * o; x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); return [X, Y]; });
      if (!best || (x1 - x0) * (y1 - y0) < best.w * best.h) best = { w: x1 - x0, h: y1 - y0, at: at.map(([x, y]) => [x - x0, y - y0]) };
    }
    if (best.h > best.w) best = { w: best.h, h: best.w, at: best.at.map(([x, y]) => [y, best.w - x]) };
    // What lies buried in other parts gets few texels.
    const deep = S ? ids.reduce((q, i) => q + S.getX(i), 0) / ids.length : 0;
    charts.push({ ids, list, ...best, k: deep > 0.9 ? 0.3 : 1 });
  }
  const order = [...charts].sort((p, q) => q.h * q.k - p.h * p.k);
  // Rows of falling height, at the largest scale that still fits.
  const pack = (s, put) => { let x = 0, y = 0, row = 0; for (const o of order) { const w = ceil(o.w * o.k * s) + 2 * pad, h = ceil(o.h * o.k * s) + 2 * pad; if (w > size) return false; if (x + w > size) (x = 0), (y += row), (row = 0); if (y + h > size) return false; if (put) Object.assign(o, { x: x + pad, y: y + pad }); x += w; row = max(row, h); } return true; };
  let lo = 1, hi = 2000;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; pack(m) ? (lo = m) : (hi = m); }
  pack(lo, true);
  const from = [], uv = [], index = [];
  for (const o of charts) {
    const at = new Map(o.ids.map((id, i) => { from.push(id); uv.push((o.x + o.at[i][0] * o.k * lo) / size, (o.y + o.at[i][1] * o.k * lo) / size); return [id, from.length - 1]; }));
    for (const t of o.list) index.push(at.get(I[t * 3]), at.get(I[t * 3 + 1]), at.get(I[t * 3 + 2]));
  }
  const out = new T.BufferGeometry();
  for (const [name, q] of Object.entries(g.attributes)) {
    const k = q.itemSize, d = new q.array.constructor(from.length * k);
    from.forEach((id, i) => { for (let j = 0; j < k; j++) d[i * k + j] = q.array[id * k + j]; });
    out.setAttribute(name, new T.BufferAttribute(d, k, q.normalized));
  }
  out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  out.setIndex(index);
  const used = charts.reduce((s, o) => s + o.list.reduce((q, t) => q + area[t], 0) * (o.k * lo) ** 2, 0) / size ** 2;
  return { geometry: out, texels: lo, pieces: charts.length, used };
}

const SCREEN = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
export function bake(renderer, g, { size = 1024, scale, torn }) {
  const cam = new T.Camera(), scene = new T.Scene(), old = { rt: renderer.getRenderTarget(), color: renderer.getClearColor(new T.Color()), a: renderer.getClearAlpha(), tone: renderer.toneMapping },
    film = (srgb, last) => { const r = new T.WebGLRenderTarget(size, size, { depthBuffer: false, colorSpace: srgb ? T.SRGBColorSpace : T.NoColorSpace, generateMipmaps: last, minFilter: last ? T.LinearMipmapLinearFilter : T.NearestFilter, magFilter: last ? T.LinearFilter : T.NearestFilter, anisotropy: last ? 4 : 1 }); return r; },
    paint = new T.ShaderMaterial({
      side: T.DoubleSide, vertexColors: true, uniforms: { uWhat: { value: 0 }, uSize: { value: scale }, uTorn: { value: new T.Vector4(...torn) } },
      vertexShader: FIELD_VERT + 'void main(){vColor=vec4(color,1.);' + FIELD_SET + 'gl_Position=vec4(uv*2.-1.,0.,1.);}',
      fragmentShader: FIELD_VARYINGS + 'uniform int uWhat;uniform float uSize;uniform vec4 uTorn;' + FIELDS + `
        void main(){Paint q=lacquer(vAt,vKind,vColor.rgb,vHitA,vHitB,vShade,uSize,uTorn);
          vec2 step_=vec2(length(dFdx(vAt)),length(dFdy(vAt))),h=vec2(dFdx(q.deep),dFdy(q.deep))/max(step_,vec2(1e-5));
          gl_FragColor=uWhat==0?vec4(q.col,1.):uWhat==1?vec4(normalize(vec3(-h,1.))*.5+.5,1.):vec4(1.,q.rough,q.metal,1.);}`,
    }),
    // The paint runs a few texels over the border of every piece, so that no gap shows between them.
    spread = new T.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, d: { value: 1 / size } }, vertexShader: SCREEN,
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float d;void main(){vec4 c=texture2D(t,u);if(c.a<.5){vec4 s=vec4(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec4 q=texture2D(t,u+vec2(x,y)*d);if(q.a>.5)s+=vec4(q.rgb,1.);}c=s.a>0.?vec4(s.rgb/s.a,1.):vec4(0.);}gl_FragColor=c;}` }),
    toy = new T.Mesh(g, paint), quad = new T.Mesh(new T.PlaneGeometry(2, 2), spread);
  toy.frustumCulled = quad.frustumCulled = false;
  scene.add(toy, quad);
  renderer.toneMapping = T.NoToneMapping;
  renderer.setClearColor(0, 0);
  const auto = renderer.shadowMap.autoUpdate, made = {};
  renderer.shadowMap.autoUpdate = false;
  ['color', 'normal', 'data'].forEach((name, what) => {
    let x = film(!what), y = film(!what);
    const end = film(!what, true);
    toy.visible = true; quad.visible = false; paint.uniforms.uWhat.value = what;
    renderer.setRenderTarget(x); renderer.clear(); renderer.render(scene, cam);
    toy.visible = false; quad.visible = true;
    for (let i = 0; i < 6; i++) { spread.uniforms.t.value = x.texture; renderer.setRenderTarget(i < 5 ? y : end); renderer.render(scene, cam); [x, y] = [y, x]; }
    x.dispose(); y.dispose();
    made[name] = end.texture; made[name].target = end;
  });
  renderer.shadowMap.autoUpdate = auto;
  renderer.setRenderTarget(old.rt); renderer.setClearColor(old.color, old.a); renderer.toneMapping = old.tone;
  paint.dispose(); spread.dispose(); quad.geometry.dispose();
  return { ...made, size, bytes: ceil(3 * size * size * 4 * (4 / 3)), save: () => Object.fromEntries(['color', 'normal', 'data'].map((n) => [n, canvas(renderer, made[n].target, size)])) };
}
function canvas(renderer, target, size) {
  const d = new Uint8Array(size * size * 4), c = document.createElement('canvas'), x = (c.width = c.height = size, c.getContext('2d')), o = x.createImageData(size, size);
  renderer.readRenderTargetPixels(target, 0, 0, size, size, d);
  for (let y = 0; y < size; y++) o.data.set(d.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
  for (let i = 3; i < o.data.length; i += 4) o.data[i] = 255;
  x.putImageData(o, 0, 0);
  return c;
}
