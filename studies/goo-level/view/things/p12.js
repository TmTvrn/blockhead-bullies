// Pictures of things, owner: see CONTRACT.md. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }); beats the gray one of the same name.
const slab0 = (K, s) => { const b = new K.Board(); b.plate(s.poly.map(([x, z]) => [x, -z]), -s.depth, 0, { bevel: 0.06, at: K.at(0, 0, 0, -Math.PI / 2, 0, 0) }); return [b.take(s.skin === 'toy' ? 'floor' : 'violet')]; };
export const skins = { toy: slab0, sluice: slab0, shutter: slab0, raft: slab0, dish: slab0, bar: slab0 };
