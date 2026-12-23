// The natives, as plain round stand-ins until they get their real bodies.
import * as T from 'three';

export function makeHums(ctx) {
  const root = new T.Group();
  const body = new T.SphereGeometry(0.42, 14, 10);
  const box = new T.BoxGeometry(1.15, 1.25, 1.15);
  const skin = new T.MeshLambertMaterial({ color: 0xffb7a5 });
  const cage = new T.MeshLambertMaterial({ color: 0x14121f, wireframe: true });
  const all = (ctx.course.hums || []).map((h) => {
    const g = new T.Group();
    const m = new T.Mesh(body, skin);
    m.position.y = 0.62;
    m.castShadow = true;
    const b = new T.Mesh(box, cage);
    b.position.y = 0.64;
    g.add(m, b);
    g.position.set(h.x, h.y, h.z);
    root.add(g);
    return { g, m, b };
  });
  return {
    root,
    update(stage, t) {
      stage.hums.list.forEach((h, i) => {
        const { g, m, b } = all[i];
        b.visible = !!h.held && !h.free;
        g.position.set(h.x, h.y, h.z);
        m.position.y = 0.62 + 0.08 * Math.sin(t * 2.4 + i) + (h.free ? Math.min(1.4, h.age) : 0);
        g.visible = Math.hypot(h.x - stage.hero.x, h.z - stage.hero.z) < 60;
      });
    },
  };
}
