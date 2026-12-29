// The plant he lifts to the shelf, and its twin: the one from before, that goes on to somebody else. The twin is made of the same meshes when it is first needed.
const { max } = Math;

function twinOf(J) {
  const twin = J.box.clone(true);
  for (const m of twin.children) {
    m.visible = true;
    m.castShadow = true;
  }
  J.all.add(twin);
  return twin;
}
function place(pot, there) {
  pot.visible = !!there;
  if (!there) return;
  pot.position.set(there.x, there.y, there.z);
  pot.rotation.set(0, there.ry, there.rz);
  pot.scale.setScalar(max(0.01, there.k ?? 1));
}
export function potsOnShelf(him) {
  const { J, P, pots } = him,
    { box } = P;
  J.post.visible = !!box;
  if (box) pots.twin ??= twinOf(J);
  const { twin } = pots;
  if (!box) {
    J.box.visible = false;
    if (twin) twin.visible = false;
    return;
  }
  twin.children.forEach((m, i) => {
    m.material = J.box.children[i].material;
  });
  // Which of the two is which does not show, so they take turns: what stands on the shelf stays that very box.
  place(pots.swapped ? twin : J.box, box[0]);
  place(pots.swapped ? J.box : twin, box[1]);
}
