// Small helpers for everything that comes and goes.

// The whole thing throws a shadow and catches one, except for painted faces.
export const shade = (root) => {
  root.traverse((o) => {
    if (o.isMesh && o.name !== 'face') o.castShadow = o.receiveShadow = true;
  });
  return root;
};

// Things that are used again rather than built again, sorted by kind.
export function makePool(make) {
  const spare = new Map();
  return {
    take: (kind) => spare.get(kind)?.pop() || make(kind),
    give(kind, thing) {
      const list = spare.get(kind);
      if (list) list.push(thing);
      else spare.set(kind, [thing]);
    },
  };
}
