// A finished bully for far away: 3,000 to 4,900 triangles, one draw for all of him and one for his face, about 1,300 triangles in the shadow. He moves with the
// near one because he hangs on the near one's own meshes: whatever pose(), tick(), weld.js or burst.js do with those, the far one does too.
//   const f = far(me)      once, after makeModel, dress (or rough) and makeActing        f.set(true)   far        f.set(false)   near again
//   f.at(d)                each picture instead of set(): d = metres to the camera. Far beyond 23, near again under 21 (options `dist` 22, `slack` 2)
//     options: { body: 3400, most: 4300, wild: 7000, shadow: 1300 } triangles. Up to `most` where 3,400 would move something by more than .04 units, up to `wild` where even
//     those would move it by more than .08; { small: .2, thin: .07 } parts under this size (units) are left out; { live: 260 } triangles of each soft mesh
//     { lists } what `node studies/crew/far/lists.mjs <name>` worked out before: about 5 times quicker at load. If it is not from this very model he works it out himself (f.stats.from says which)
//   f.on    f.mesh    f.stats { triangles, shadow, draws, ms, left out }    f.dispose()
// How: the painted meshes and his own hard ones are put into one list, screws and seams go, the rest is simplified (simplify.js), each corner keeps the color of its
// paint and reads its corner shadow from the baked sheet. A bone per near mesh. The near ones stay where they are, only in no layer, so that nobody draws them.
// What changes while he plays is read from the near one each picture: the color and light of his own materials (one texel per mesh) and the blows me.damage.hit() got (a short list).
// Soft things (springs, slime, glass: anything see-through, bending, half drawn or with a level) keep their material and corners and get a shorter list of triangles.
// Two bodies of one kind share the geometry.   The face is the near one's own: two triangles, every mood.   Left out: the fine paint. Rays do not hit him while he is far (layers).
// The files: plan.js which triangles stay, simplify.js the reducer, body.js the mesh, paint.js its look and the blows, soft.js the soft things, pack.js + lists.mjs what is kept on disk.
import * as T from 'three';
import { makeBody } from './body.js';
import { count, whole } from './mesh.js';
import { unpack, unpackSoft } from './pack.js';
import { dentsOf, farPaint, isPlain, lookOf, makeSkin } from './paint.js';
import { workOut } from './plan.js';
import { isFlat, makeSoft } from './soft.js';

const { abs, imul, round } = Math;

const IN_NO_LAYER = 0; // the mask of a mesh that nobody draws
const MOST_LINKS = 64; // more copies than that in one mesh stay soft
const EVERY = 11; // so many numbers further is the next one that counts for the sum of a kind
const TINY = 1e-4; // a mesh scaled down to this is gone
const PLATE = [true, -1, -4]; // the face is a plate .003 in front of his head: too little for a far eye
const kinds = new Map(); // what was worked out per kind of bully

const standing = () => ({
  time: 3,
  phase: 'idle',
  p: 0,
  move: 0,
  flash: 0,
  mode: '',
  yaw: 0,
  enraged: false,
  locked: false,
  reduce: false,
  extra: { calm: true },
});

/** He and all above him are switched on, up to `root`. */
function isOn(o, root) {
  for (; o; o = o.parent) {
    if (o === root) return true;
    if (!o.visible) return false;
  }
  return true;
}

function topOf(o) {
  while (o.parent) o = o.parent;
  return o;
}

export function far(
  me,
  {
    body = 3400,
    most = 4300,
    wild = 7000,
    shadow = 1300,
    small = 0.2,
    thin = 0.07,
    live = 260,
    dist = 22,
    slack = 2,
    lists,
  } = {},
) {
  const start = performance.now();
  const { root } = me;
  if (me.act?.pose) me.act.pose(standing()); // some things take their shape only in his first pose
  root.updateMatrixWorld(true);
  const { painted, welded, own, faces } = sortMeshes(me);
  const { src, bones, loose } = shareOut(painted, own, root);
  const sizes = [body, most, wild, shadow, small, thin, live].join();
  const known = knownOf(root.name, { src, bones, own, sizes, lists, maps: me.maps }, (known, looks) => {
    const wet = loose.map(({ m }) => m).filter((m) => m.material.userData?.mid);
    const limits = { body, most, wild, shadow, small, thin };
    const plan = known.from === 'list' ? unpack(lists.data) : workOut(src, { ...looks, wet, limits });
    Object.assign(known, makeBody(src, bones.length, plan, looks), { out: plan.out, error: plan.error });
    if (lists === null) known.plan = plan; // lists.mjs asks for it
  });
  known.users++;

  let top = topOf(root);
  /** To be seen in his scene. A painted mesh may be off because he is welded: then the welded one counts. */
  const shown = (o) => isLit(o) && (o.parent ? leadsToTop(o.parent) : o === top);
  const isLit = (o) => o.visible || (painted.has(o) && welded.some((m) => m.visible));
  const leadsToTop = (o) => {
    for (; o.visible; o = o.parent) if (!o.parent) return o === top;
    return false;
  };
  const soft = makeSoft(known.soft, live, shown);
  for (const { m, id } of loose) soft.add(m, id);

  const dents = dentsOf(me, painted);
  const skin = makeSkin(src, dents);
  const material = farPaint(me, skin.texture, dents);
  if (src.some((s) => s.own && s.m.material.side === T.DoubleSide)) material.side = T.DoubleSide;
  const mesh = makeMesh(known, material, bones);
  const { skeleton } = mesh;

  // ---- every picture: who is there, and where
  let on = false;
  const seen = new Uint8Array(bones.length);
  const placed = new T.Matrix4();
  const placeOf = ({ o, i }) => {
    if (i < 0) return o.matrixWorld;
    return placed.fromArray(o.instanceMatrix.array, i * 16).premultiply(o.matrixWorld);
  };
  const { updateMatrixWorld } = mesh;
  mesh.updateMatrixWorld = function (force) {
    updateMatrixWorld.call(this, force);
    if (!on) return;
    top = topOf(this);
    for (const s of src) if (s.own && !s.soft && hasBent(s)) soften(s);
    this.visible = lookRound();
    skin.update();
    soft.update();
    if (this.visible) this.boundingSphere.applyMatrix4(this.bindMatrixInverse);
  };
  skeleton.update = function () {
    bones.forEach((bone, i) => {
      if (seen[i]) placeOf(bone).toArray(this.boneMatrices, i * 16);
      else this.boneMatrices.fill(0, i * 16, i * 16 + 16);
    });
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  };

  /** Notes which bones are to be seen, and the ball round them. false: none. */
  const box = new T.Box3();
  const ball = new T.Sphere();
  const v = new T.Vector3();
  function lookRound() {
    let any = false;
    let last = null;
    let here = false;
    let joint = null; // many meshes hang on one: the way up from there is gone once
    let open = false;
    box.makeEmpty();
    bones.forEach((bone, i) => {
      const { o, s } = bone;
      if (o !== last) {
        last = o;
        if (!o.parent) open = o === top;
        else if (o.parent !== joint) open = leadsToTop(o.parent);
        joint = o.parent;
        here = !s?.soft && open && isLit(o) && o.matrixWorld.getMaxScaleOnAxis() > TINY;
      }
      seen[i] = here && (bone.i < 0 || bone.i < o.count) ? 1 : 0;
      if (!seen[i] || !known.ball[i]) return;
      any = true;
      ball.copy(known.ball[i]).applyMatrix4(placeOf(bone));
      box.expandByPoint(v.copy(ball.center).addScalar(ball.radius));
      box.expandByPoint(v.copy(ball.center).addScalar(-ball.radius));
    });
    if (any) {
      box.getBoundingSphere(mesh.boundingSphere);
      mesh.boundingSphere.radius *= 1.1;
    }
    return any;
  }

  // ---- the near ones stay where they are, only in no layer
  const masks = new Map();
  const hide = (m) => {
    masks.set(m, m.layers.mask);
    m.layers.mask = IN_NO_LAYER;
  };
  const showAgain = (m) => {
    if (!masks.has(m)) return;
    m.layers.mask = masks.get(m);
    masks.delete(m);
  };
  /** A hard mesh whose corners move after all: from now on it is a soft one. */
  function soften(s) {
    s.soft = true;
    showAgain(s.m);
    soft.add(s.m, s.id);
  }

  const plates = [...faces].map(({ material: m }) => ({
    m,
    was: [m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits],
  }));
  let gone = false;
  const f = {
    mesh,
    known,
    get on() {
      return on;
    },
    set(yes) {
      yes = !!yes;
      if (yes && root.parent && mesh.parent !== root.parent) root.parent.add(mesh);
      if (yes === on) return f;
      on = yes;
      mesh.visible = false;
      const hard = src.filter((s) => s.own && !s.soft).map((s) => s.m);
      for (const m of [...painted, ...welded, ...hard]) (yes ? hide : showAgain)(m);
      soft.set(yes);
      for (const { m, was } of plates)
        [m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits] = yes ? PLATE : was;
      return f;
    },
    at: (d) => f.set(d > dist + (on ? -slack : slack) / 2),
    /** What was worked out stays for the next of his kind. */
    dispose() {
      if (gone) return;
      gone = true;
      f.set(false);
      mesh.removeFromParent();
      if (!--known.users) known.g.dispose();
      material.dispose();
      skin.texture.dispose();
      skeleton.dispose();
      soft.dispose();
    },
  };
  soft.things.forEach(soft.shorten);
  f.stats = statsOf(known, { soft: soft.things, faces, root, bones });
  f.stats.ms = round(performance.now() - start);
  return f;
}

/** His meshes: `painted` with the baked paint, `welded` those in one skin, `own` all others that he brought, `faces` the plates with his face. */
function sortMeshes(me) {
  const his = new Set([...(me.own ?? []), ...(me.parts ?? []).map((part) => part.mesh)]);
  const painted = new Set(me.meshes.filter((m) => !his.has(m)));
  const welded = [];
  const own = [];
  const faces = new Set();
  for (const face of [me.face, ...(Array.isArray(me.faces) ? me.faces : [])]) if (face?.mesh) faces.add(face.mesh);
  me.root.traverse((o) => {
    if (!o.isMesh || painted.has(o)) return;
    if (o.isSkinnedMesh) {
      if (o.name === 'welded') welded.push(o);
      return;
    }
    if (o.name.startsWith('face') && o.material.transparent && count(o.geometry) === 2) faces.add(o);
    if (!faces.has(o) && o.geometry.attributes.position) own.push(o);
  });
  return { painted, welded, own, faces };
}

/** Has one color and keeps its shape: it may go into the one mesh. */
function isHard(o) {
  const { material: m, geometry } = o;
  const { position } = geometry.attributes;
  const solid =
    !Array.isArray(m) &&
    !m.isShaderMaterial &&
    !m.transparent &&
    !(m.transmission > 0) &&
    m.blending === T.NormalBlending;
  const usual = !o.power && !o.isPoints && !o.instanceColor && !Object.hasOwn(o, 'onBeforeRender');
  const stays =
    whole(geometry) &&
    !position.isInterleavedBufferAttribute &&
    !Object.keys(geometry.morphAttributes).length &&
    position.usage !== T.DynamicDrawUsage;
  return solid && !m.map && isPlain(m) && usual && stays;
}

/** Who goes into the one mesh (`src`) and who stays soft (`loose`). A bone per near mesh, or per copy of it: { o: mesh, i: number of the copy or -1, s }. */
function shareOut(painted, own, root) {
  const bones = [];
  const src = [];
  const loose = [];
  for (const m of painted) src.push({ m, g: m.geometry, bones: [bones.push({ o: m, i: -1 }) - 1] });
  own.forEach((m, id) => {
    const many = m.isInstancedMesh ? m.instanceMatrix.count : 0;
    if (!isHard(m) || isFlat(m) || !isOn(m, root) || many > MOST_LINKS) {
      loose.push({ m, id });
      return;
    }
    const { geometry } = m;
    const s = { m, g: geometry, id, own: true, many, bones: [] };
    s.first = { geometry, version: geometry.attributes.position.version };
    for (let i = many ? 0 : -1; i < many; i++) s.bones.push(bones.push({ o: m, i, s }) - 1);
    src.push(s);
  });
  let corners = 0;
  for (const s of src) {
    s.from = corners;
    corners += s.g.attributes.position.count;
  }
  return { src, bones, loose };
}

/** Its corners are no longer those that went into the one mesh. */
const hasBent = ({ m: { geometry }, first }) =>
  geometry !== first.geometry || geometry.attributes.position.version !== first.version || !whole(geometry);

/** A second body of the same bully has the same corners: nothing is worked out twice, and both draw one geometry. `work` fills in what is new. */
function knownOf(name, { src, bones, own, sizes, lists, maps }, work) {
  const sheets = src.map((s) => (!s.own && maps && s.g.attributes.uv ? s.g.attributes.uv.array : null));
  const looks = {
    sheets,
    looks: src.map((s, i) => lookOf(s.m.material, !!sheets[i])),
    casts: src.map((s) => s.m.castShadow || !s.own),
    colors: src.map((s) => (s.own && s.m.material.vertexColors ? s.g.attributes.color : null)),
  };
  const nv = src.reduce((sum, s) => sum + s.g.attributes.position.count, 0);
  const ni = src.reduce((sum, s) => sum + count(s.g) * 3, 0);
  const id = [name, nv, ni, sumOfOwn(src, looks), own.length, sizes].join('|');
  if (kinds.has(id)) return kinds.get(id);
  const known = { users: 0, soft: new Map(), from: 'worked out', mark: null };
  // The lists on disk begin with these: from this very model or not?
  if (lists || lists === null) known.mark = { nv, ni, own: own.length, bones: bones.length, sizes, mark: markOf(src) };
  if (lists && fits(lists, known.mark)) {
    known.from = 'list';
    for (const [key, text] of Object.entries(lists.soft)) {
      const { index, from } = unpackSoft(text);
      known.soft.set(key, { index: new T.BufferAttribute(index, 1), from });
    }
  }
  work(known, looks);
  kinds.set(id, known);
  return known;
}

const fits = (list, mark) =>
  Object.keys(mark).every((key) => (key === 'mark' ? abs(list.mark - mark.mark) < 0.5 : list[key] === mark[key]));

/** A number that is another one as soon as something of his own meshes differs. */
function sumOfOwn(src, { looks, casts, colors }) {
  let sum = 0;
  const add = (x, fine) => {
    sum = (imul(sum, 31) + round(x * fine)) | 0;
  };
  const addList = (list, fine) => {
    for (let i = 0; i < list.length; i += EVERY) add(list[i], fine);
  };
  src.forEach((s, i) => {
    if (!s.own) return;
    addList(s.g.attributes.position.array, 1e4);
    if (colors[i]) addList(colors[i].array, 255);
    const { tone, rough, metal, coat } = looks[i];
    for (const x of [tone, rough, metal, coat, casts[i] ? 1 : 0, s.many]) add(x, 1e3);
  });
  return sum;
}

/** A number that is another one as soon as a part has moved, but nearly the same in every browser (their last digits differ). */
function markOf(src) {
  let mark = 0;
  for (const { g } of src) {
    const { array } = g.attributes.position;
    for (let i = 0; i < array.length; i += 7) mark += array[i] * ((i % 97) + 1);
  }
  return mark;
}

function makeMesh({ g, lit, total }, material, bones) {
  const mesh = new T.SkinnedMesh(g, material);
  const skeleton = new T.Skeleton(
    bones.map((bone) => bone.o),
    bones.map(() => new T.Matrix4()),
  );
  mesh.name = 'far';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.visible = false;
  mesh.bind(skeleton, new T.Matrix4());
  mesh.boundingSphere = new T.Sphere();
  mesh.raycast = () => {};
  // The triangles of the shadow stand behind the others.
  mesh.onBeforeShadow = () => g.setDrawRange(lit, total - lit);
  mesh.onAfterShadow = () => g.setDrawRange(0, lit);
  return mesh;
}

/** Triangles and draws as he stands there now. */
function statsOf({ out, error, from, lit, total, corners }, { soft, faces, root, bones }) {
  const visible = soft.filter((s) => isOn(s.m, root));
  const triangles = (s) => count(s.low ?? s.m.geometry) * (s.m.isInstancedMesh ? s.m.count : 1);
  const sum = (list) => list.reduce((all, s) => all + triangles(s), 0);
  return {
    out,
    error,
    from,
    body: lit / 3,
    shadow: (total - lit) / 3 + sum(visible.filter((s) => s.m.castShadow)),
    soft: visible.filter((s) => s.m.name !== '').map((s) => `${s.m.name} ${triangles(s)}`),
    triangles: lit / 3 + 2 * faces.size + sum(visible),
    draws: 1 + faces.size + visible.length,
    corners,
    bones: bones.length,
  };
}
