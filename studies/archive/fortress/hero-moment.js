// The hero of the opening picture, all of him. While somebody plays, his ordinary parts take over.
import * as T from 'three';
import { SHOT, ray, spot } from './place.js';
import { AT, heap } from './hero-kit.js';
import { addHead, drawSkin, hornShape } from './hero-head.js';
import { makeFists } from './hero-fists.js';
import { addBody } from './hero-body.js';
import { airPaint, resinPaint, solidPaint } from './hero-shade.js';

export function makeMoment() {
  const root = new T.Group(),
    solids = heap(),
    horn = heap(),
    paint = solidPaint(drawSkin(), makeFists(solids));
  addHead(solids);
  addBody(solids);
  horn.add(hornShape(), 0, { live: (p) => 1 + Math.max(0, (p.y + 6.6) * 0.5), out: false });
  const all = solids.mesh(paint);
  root.add(all, horn.mesh(resinPaint(paint.uniforms.uLive)));
  for (const o of root.children) o.frustumCulled = false;
  const live = paint.uniforms.uLive.value,
    c = Math.cos(SHOT.pitch),
    s = Math.sin(SHOT.pitch),
    p = ray(...AT);
  // The frame stands parallel to the picture.
  root.position.copy(p);
  root.rotation.x = -SHOT.pitch;
  root.scale.setScalar((((SHOT.eye - p.y) * s - p.z * c) * 100) / SHOT.f);
  // Glow behind the horn, shade on the floor: a sheet of each, corner by corner on their pixels.
  {
    const pos = [], pix = [], index = [], n = 10;
    root.updateMatrixWorld();
    const sheet = (x0, y0, x1, y1, at) => {
      const first = pos.length / 3;
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * j) / n, a = first + j * (n + 1) + i;
          pos.push(...root.worldToLocal(at(x, y)).toArray());
          pix.push(x, y);
          if (i < n && j < n) index.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
        }
    };
    sheet(5, 485, 250, 760, (x, y) => ray(x, y, AT[2] + 2.2));
    sheet(20, 866, 440, 1023, (x, y) => spot(x, y, 0.012));
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('pix', new T.Float32BufferAttribute(pix, 2));
    g.setIndex(index);
    const air = new T.Mesh(g, airPaint());
    air.renderOrder = 5;
    root.add(air);
  }
  for (const o of root.children) o.frustumCulled = false;
  return {
    root,
    place(on, time, calm) {
      root.visible = on;
      // He breathes: the head most, the boots not at all.
      const k = calm ? 0 : Math.min(1, time);
      live.set(0.016 * k * Math.sin(time * 1.5), 0.008 * k * Math.sin(time * 1.1));
    },
  };
}
