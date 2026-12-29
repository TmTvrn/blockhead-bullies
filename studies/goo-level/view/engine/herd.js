// Everything of one material that stands still, in one draw call: the pieces lie one after the other in one long geometry and the graphics card gets a list
// of the stretches to draw (WEBGL_multi_draw; one by one where that is missing). Each piece is still skipped, thinned or left out of the shadow on its own.
// herd(name, material, { clear }) -> { mesh, hole, pieces, fill }: hole = the same pieces with the material that lets the hero be seen (view/engine/clear.js).
// It is empty until fill(lot, pieces), so that the card can already work on its programs. lot: what cut.js answers.
// A piece: { at, box, level 0 none 1 fine .. 4 faint, d, casts, hole }. view/engine/kit.js, shadow.js and clear.js set the last four.
import * as T from 'three';
import { makeSeen } from './seen.js';

const picture = makeSeen(), // what the camera sees
  beam = makeSeen(); // what the lamp that throws shadows sees
// three.js draws such a list only for its own BatchedMesh, and makes a program of its own for each material that one wears. So a herd is a plain mesh with
// nothing to draw, wears the program of whatever else has its material, and draws its list itself right after, when everything is set for it.
// Only what is transparent and seen from both sides must be a batch: three.js draws it twice, first the inside, and tells of it only once.
const plain = (s) => {
  s.vertexShader = '#undef USE_BATCHING\n' + s.vertexShader;
};
const isTwice = (m) => m.transparent && m.side === T.DoubleSide && !m.forceSinglePass;
function forBatch(m) {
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
class Herd extends T.Mesh {
  constructor(geometry, material, list, hole) {
    const batch = isTwice(material);
    super(geometry, batch ? forBatch(material) : material);
    Object.assign(this, {
      isBatchedMesh: batch,
      frustumCulled: false,
      matrixAutoUpdate: false,
      list,
      hole,
      _matricesTexture: null,
      _indirectTexture: null,
      _colorsTexture: null,
      _multiDrawStarts: null,
      _multiDrawCounts: null,
      _multiDrawCount: 0,
    });
    if (batch) geometry.drawRange.count = Infinity;
  }
  draw({ extensions, info }, gl) {
    const starts = this._multiDrawStarts,
      counts = this._multiDrawCounts,
      n = this._multiDrawCount,
      many = extensions.get('WEBGL_multi_draw');
    if (!n) return;
    if (many) many.multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, gl.UNSIGNED_INT, starts, 0, n);
    else for (let i = 0; i < n; i++) gl.drawElements(gl.TRIANGLES, counts[i], gl.UNSIGNED_INT, starts[i]);
    info.render.triangles += this.triangles;
  }
  onAfterRender(renderer) {
    if (!this.isBatchedMesh) this.draw(renderer, renderer.getContext());
  }
  onAfterShadow(renderer) {
    if (!this.isBatchedMesh) this.draw(renderer, renderer.getContext());
  }
  // Which stretches this picture needs, near ones first: what lies behind them is then thrown away cheaply.
  gather(isIn) {
    let n = 0;
    for (const p of this.list)
      if (p.level && isIn(p)) {
        const s = p.at[p.level];
        this._multiDrawStarts[n] = s[0];
        this._multiDrawCounts[n++] = s[1];
      }
    this._multiDrawCount = n;
  }
  onBeforeRender(r, s, camera) {
    picture.look(camera);
    this.gather((p) => p.hole === this.hole && picture.box(p.box));
  }
  // Only what the lamp sees. Not what the camera sees: this shadow is kept while the camera turns (view/engine/shadow.js, which also says how fine).
  onBeforeShadow(r, o, camera, lamp) {
    beam.look(lamp);
    this.gather((p) => p.casts && beam.box(p.box));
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
export function herd(name, material, { cast = true, receive = true, clear } = {}) {
  const pieces = [],
    G = new T.BufferGeometry(),
    make = (m, hole) => {
      const o = new Herd(G, m, pieces, hole);
      o.name = name;
      o.castShadow = cast && !hole;
      o.receiveShadow = receive;
      return o;
    };
  const lay = ({ position, normal, edge, index }) => {
    G.setAttribute('position', new T.BufferAttribute(position, 3));
    G.setAttribute('normal', new T.BufferAttribute(normal, 3));
    G.setAttribute('edge', new T.BufferAttribute(edge, 1));
    G.setIndex(new T.BufferAttribute(index, 1));
  };
  const none = new Float32Array(0);
  lay({ position: none, normal: none, edge: none, index: new Uint32Array(0) });
  G.drawRange.count = 0;
  const mesh = make(material, false),
    hole = clear ? make(clear, true) : null;
  function fill(lot, list) {
    lay(lot);
    const [x, y, z, r] = lot.ball;
    G.boundingSphere = new T.Sphere(new T.Vector3(x, y, z), r);
    G.boundingBox = new T.Box3();
    for (const p of list) {
      pieces.push(Object.assign(p, { level: 1, d: 0, casts: false, hole: false }));
      G.boundingBox.union(p.box);
    }
    for (const m of [mesh, hole])
      if (m) {
        m._multiDrawStarts = new Int32Array(list.length);
        m._multiDrawCounts = new Int32Array(list.length);
      }
  }
  return { mesh, hole, pieces, fill };
}
