// The same body in other clothes: plain, cut to a sheet, painted, far away. Every mesh stays the mesh it was.
import { shadowOf } from '../../../bullies-v2/rig.js';
const BLOWS = 512, // the sheet for blows, pixels
  BOSS = 768;
export const blowsOf = (b) => (b.boss ? BOSS : BLOWS);

export function putOn(b, size) {
  const { toys } = b.kind.cut;
  b.me.meshes.forEach((m, i) => {
    m.geometry = toys[i].geometry;
    const c = m.castShadow;
    shadowOf(m, toys[i].s.shady);
    m.castShadow = c;
  });
  b.me.maps ??= { size, sky: b.kind.sky?.texture };
  b.me.resew?.();
  b.look = 'cut';
}

function wear(b, paint) {
  for (const m of b.me.meshes) m.material = m.name.endsWith('-metal') ? paint.metal : paint.shell;
  b.me.paint = paint;
  b.me.resew?.(true);
}

/** Into the paint of his kind. `coat` as in bullies-v2/rig.js. The blows he took before go on it now. */
export function dressUp(b, coat, renderer, tears) {
  const { cut, maps } = b.kind,
    { damage, paint } = coat(renderer, cut.toys, maps, {
      tears,
      blows: blowsOf(b),
      shared: b.plain.shared,
      damage: b.blows ?? undefined,
    });
  b.paint = paint;
  if (!b.blows) {
    b.blows = damage;
    for (const h of b.me.damage.blows) damage.hit(h.toy, h.at, h.o);
  }
  wear(b, paint);
  b.look = 'painted';
}

/** Back into plain paint. */
export function undress(b) {
  wear(b, b.plain);
  b.paint.shell.dispose();
  b.paint.metal.dispose();
  b.paint = null;
  b.look = 'cut';
}

/** Does `work` while he has the shape he had before he ever moved (`b.rest`), which is not needed again. */
function atRest(b, work) {
  const back = [];
  for (const { o, visible, g, p } of b.rest ?? []) {
    const was = o.visible,
      at = p && o.geometry === g && g.attributes.position.array.length === p.length ? g.attributes.position : null,
      now = at?.array.slice();
    if (o.name !== 'welded') o.visible = visible;
    if (at) {
      at.array.set(p);
      at.needsUpdate = true; // who draws only what has changed has to notice
    }
    back.push(() => {
      if (o.name !== 'welded') o.visible = was;
      if (!at) return;
      at.array.set(now);
      at.needsUpdate = true;
    });
  }
  try {
    return work();
  } finally {
    for (const f of back) f();
    b.rest = null;
  }
}

/** Gives him his far version. */
export function goFar(b, makeFar) {
  const { damage, root } = b.me;
  b.far = atRest(b, () => makeFar(b.me, { lists: b.lists }));
  damage.still = true;
  for (const h of damage.blows) damage.hit(h.toy, h.at, h.o);
  damage.still = false;
  b.act.pose(b.state);
  root.updateMatrixWorld(true); // far() has posed him once, and wants to hear of old blows
}
