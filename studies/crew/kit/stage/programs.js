// The programs of the graphics card, built while nobody waits for them: each kind of paint once, on a body welded and in single parts, and those that paint.
import * as T from 'three';
import { coat } from '../../../bullies-v2/rig.js';
import { makePlain } from '../../../bullies-v2/skin/plain.js';

/** A geometry with nothing in it but these lists: { name: numbers per corner }. */
function addLists(g, corners, lists) {
  for (const [name, n] of Object.entries(lists))
    g.setAttribute(name, new T.BufferAttribute(new Float32Array(corners * n), n));
  return g;
}

/** A body of one joint with one triangle in each paint, welded as well. */
async function probe(renderer, dot, size, tears) {
  const { weld } = await import('../weld.js'),
    g = addLists(new T.BufferGeometry(), 3, { position: 3, normal: 3, uv: 2 }),
    root = new T.Group(),
    joint = new T.Group(),
    plain = makePlain(),
    maps = { color: dot, normal: dot, orm: dot, sky: dot, brush: null, relief: null, whole: false, size, texels: 100 },
    baked = coat(renderer, [], maps, { tears, shared: plain.shared }).paint,
    paints = [plain.shell, plain.metal, baked.shell, baked.metal];
  joint.name = 'j';
  root.add(joint);
  const meshes = paints.map((paint) => {
    const m = new T.Mesh(g.clone(), paint);
    m.name = 'probe';
    m.castShadow = m.receiveShadow = true;
    joint.add(m);
    return m;
  });
  weld({ root, joints: { j: joint }, nodes: [{ name: 'j' }], own: [], meshes });
  return { root, paints };
}

/** One small box is painted for nothing. */
async function paintABox(paint, renderer, size, anisotropy) {
  const box = addLists(new T.BoxGeometry(), 24, { kind: 1, node: 1, edge: 1, axisdir: 3 }),
    toy = { geometry: box, rest: new T.Matrix4(), group: 'j', metal: false, s: { joint: 'j', metal: false } },
    work = paint(renderer, [toy], { size, texels: 100, rays: 1, anisotropy });
  for (;;) {
    const { done, value } = work.next();
    if (done) {
      value.dispose();
      break;
    }
    if (value?.then) await value;
    else await new Promise((go) => setTimeout(go));
  }
  box.dispose();
}

/** `paint` = the generator that paints a kind, `settle(o)` = resolves when everything on `o` can be drawn. */
export async function buildPrograms(renderer, { paint, settle, size, tears, anisotropy }) {
  if (!renderer?.compileAsync) return;
  const dot = new T.DataTexture(new Uint8Array(4), 1, 1);
  dot.needsUpdate = true;
  const { root, paints } = await probe(renderer, dot, size, tears);
  await settle(root);
  await paintABox(paint, renderer, size, anisotropy);
  // They are pinned by now (keep() in material.js).
  await new Promise((go) => setTimeout(go, 30));
  for (const m of paints) m.dispose();
  root.traverse((o) => {
    if (o.name !== 'welded') return;
    o.skeleton.dispose();
    o.material.dispose();
  });
  dot.dispose();
}
