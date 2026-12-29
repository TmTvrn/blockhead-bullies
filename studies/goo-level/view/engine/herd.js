// Everything of one material that stands still, in one draw call: the pieces lie one after the other in one long geometry and the graphics card gets a list
// of the stretches to draw (WEBGL_multi_draw; three.js draws them one by one where that is missing). Each piece is still skipped, thinned or left
// out of the shadow on its own. herd(name, material, pieces, { hole }) -> { mesh, holes }: holes = the same pieces with the material that lets the hero
// be seen (view/engine/clear.js). A piece: { fine, coarse, coarsest, faint, box, level 0 none 1 fine .. 4 faint, casts, hole }. view/engine/kit.js sets the last three.
import * as T from 'three';
const frustum = new T.Frustum(),
  M = new T.Matrix4();
// A copy of a material for herds: three.js takes the class for its own BatchedMesh, but nothing here needs a matrix of its own. Uniforms stay shared, only the seed is always 0.
const plain = (s) => {
  s.vertexShader = '#undef USE_BATCHING\n' + s.vertexShader;
};
function forHerd(m) {
  const c = m.clone(),
    key = m.customProgramCacheKey.call(m) + '|herd';
  c.name = m.name;
  c.userData = m.userData;
  c.defines = { ...m.defines };
  c.customProgramCacheKey = () => key;
  c.onBeforeRender = m.onBeforeRender;
  const first = m.onBeforeCompile;
  c.onBeforeCompile = (s, r) => {
    first.call(m, s, r);
    if (s.uniforms.uSeed) s.uniforms.uSeed = { value: 0 };
    plain(s);
  };
  return c;
}
const depth = new T.MeshDepthMaterial();
depth.onBeforeCompile = plain;
depth.customProgramCacheKey = () => 'depth|herd';
class Herd extends T.Mesh {
  constructor(geometry, material, list, hole) {
    super(geometry, material);
    Object.assign(this, {
      isBatchedMesh: true,
      frustumCulled: false,
      matrixAutoUpdate: false,
      customDepthMaterial: depth,
      list,
      hole,
      _matricesTexture: null,
      _indirectTexture: null,
      _colorsTexture: null,
      _multiDrawStarts: new Int32Array(list.length),
      _multiDrawCounts: new Int32Array(list.length),
      _multiDrawCount: 0,
    });
  }
  // Which stretches this camera needs, near ones first: what lies behind them is then thrown away cheaply.
  gather(camera, shadow) {
    frustum.setFromProjectionMatrix(
      M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      camera.coordinateSystem,
      camera.reversedDepth,
    );
    let n = 0;
    for (const p of this.list)
      if (p.level && (shadow ? p.casts : p.hole === this.hole) && frustum.intersectsBox(p.box)) {
        const s = p.at[p.level];
        this._multiDrawStarts[n] = s[0];
        this._multiDrawCounts[n++] = s[1];
      }
    this._multiDrawCount = n;
  }
  onBeforeRender(r, s, camera) {
    this.gather(camera, false);
  }
  onBeforeShadow(r, o, camera, shadowCamera) {
    this.gather(shadowCamera, true);
  }
  // Glass the other way round: far ones first.
  sort() {
    const L = this.list;
    if (this.material.transparent) for (const p of L) p.d = -p.d;
    for (let i = 1; i < L.length; i++) {
      const p = L[i];
      let j = i;
      for (; j > 0 && L[j - 1].d > p.d; j--) L[j] = L[j - 1];
      L[j] = p;
    }
  }
  get triangles() {
    let n = 0;
    for (let i = 0; i < this._multiDrawCount; i++) n += this._multiDrawCounts[i] / 3;
    return n;
  }
}
export function herd(name, material, pieces, { cast = true, receive = true, clear } = {}) {
  let points = 0,
    corners = 0;
  const all = [];
  for (const p of pieces) {
    p.at = [null];
    let g = p.fine;
    for (const k of ['fine', 'coarse', 'coarsest', 'faint']) {
      g = p[k] ?? g;
      let e = all.find((q) => q.g === g && q.p === p);
      if (!e) {
        all.push((e = { g, p, from: points, at: [corners * 4, g.index.count] }));
        points += g.attributes.position.count;
        corners += g.index.count;
      }
      p.at.push(e.at);
    }
  }
  const P = new Float32Array(points * 3),
    N = new Float32Array(points * 3),
    E = new Float32Array(points),
    I = new Uint32Array(corners);
  for (const { g, from, at } of all) {
    P.set(g.attributes.position.array, from * 3);
    N.set(g.attributes.normal.array, from * 3);
    E.set(g.attributes.edge.array, from);
    const a = g.index.array;
    for (let i = 0, o = at[0] / 4; i < a.length; i++) I[o + i] = a[i] + from;
  }
  const G = new T.BufferGeometry();
  G.setAttribute('position', new T.BufferAttribute(P, 3));
  G.setAttribute('normal', new T.BufferAttribute(N, 3));
  G.setAttribute('edge', new T.BufferAttribute(E, 1));
  G.setIndex(new T.BufferAttribute(I, 1));
  G.computeBoundingSphere();
  G.computeBoundingBox();
  for (const p of pieces) {
    p.fine = p.coarse = p.coarsest = p.faint = null;
    p.level = 1;
    p.d = 0;
    p.casts = false;
    p.hole = false;
  }
  const make = (m, hole) => {
      const o = new Herd(G, forHerd(m), pieces, hole);
      o.name = name;
      o.castShadow = cast && !hole;
      o.receiveShadow = receive;
      return o;
    },
    mesh = make(material, false),
    hole = clear ? make(clear, true) : null;
  return { mesh, hole, pieces };
}
