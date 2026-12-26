// Puts every part of a character on a pixel of the picture. A stage gives its `ray` and lists such as
//   him:  { root: { at, turn }, head: { at, rot, size }, body, hands: [..], boots: [..], spring: { turns, wide, thick } }
//   them: { saw: { joint: [point of the toy at rest, [px, py, distance], [rx, ry, rz], size], ... }, ... }
// `rot` is a turn in the world, or `up` and `front` say where a part's top and front point:
// x to the right, y up, z towards us. All of it only holds while nobody plays.
import * as T from 'three';

const v = new T.Vector3(),
  e = new T.Euler(),
  q = new T.Quaternion(),
  ax = new T.Vector3(),
  ay = new T.Vector3(),
  az = new T.Vector3(),
  basis = new T.Matrix4(),
  unturn = new T.Quaternion(),
  p0 = new T.Vector3();
const horn = [],
  wides = [];
const LOOSE = { wide: 0.325, thick: 0.041 };

export function frame(o, up, front) {
  ay.set(...up).normalize();
  ax.crossVectors(ay, az.set(...front)).normalize();
  az.crossVectors(ax, ay);
  return o.setFromRotationMatrix(basis.makeBasis(ax, ay, az));
}
export function makePoser(ray) {
  function him({ pip, view, time, calm }, list, { bob = 0.07, close = 1 } = {}) {
    const { hero, root } = pip;
    LOOSE.turns ??= hero.spring.turns;
    Object.assign(hero.spring, LOOSE);
    if (!view.opening) return false;
    if (list.spring) Object.assign(hero.spring, list.spring);
    const y = root.position.y;
    root.position.copy(ray(...list.root.at));
    if (list.root.ground !== false) root.position.y = y;
    root.rotation.set(0, list.root.turn, 0);
    root.updateMatrixWorld(true);
    unturn.copy(root.quaternion).invert();
    const put = (o, { at, rot, up, front, size = 1, hide }, lag = 0) => {
      if (hide) return void o.scale.setScalar(0.001);
      v.copy(ray(...at));
      v.y += calm ? 0 : bob * Math.sin(time * 1.5 - lag);
      o.position.copy(root.worldToLocal(v));
      if (rot) o.quaternion.setFromEuler(e.set(...rot)).premultiply(unturn);
      else frame(o.quaternion, up, front).premultiply(unturn);
      o.scale.setScalar(size);
    };
    put(hero.head, list.head);
    put(hero.body, list.body, 0.4);
    hero.hands.forEach((h, i) => {
      put(h.g, list.hands[i], 0.6 + i * 0.3);
      h.close(list.hands[i].close ?? close);
    });
    hero.boots.forEach((b, i) => put(b, list.boots[i], 0.9));
    // Horn: root to tip as [px, py, distance, half its width in pixels].
    if (list.horn) {
      hero.head.updateMatrixWorld(true);
      horn.length = 0;
      list.horn.forEach((h, i) => {
        v.copy(ray(h[0], h[1], h[2]));
        const wide = ray(h[0] + h[3], h[1], h[2]).distanceTo(v);
        // The tip lives a little, the root sits still.
        const live = calm ? 0 : (0.02 * i * i) / list.horn.length;
        v.x += live * Math.sin(time * 5 - i);
        v.y += live * Math.cos(time * 4.1 - i);
        horn.push(hero.head.worldToLocal(v.clone()));
        wides[i] = wide / (list.head.size ?? 1);
      });
      hero.layHorn(horn, wides);
    }
    hero.wind();
    return true;
  }
  // The parts that follow by themselves come after: crest, key, fuse and star, arms and legs.
  function them({ view, bullies, time, calm }, lists, after = {}) {
    if (!view.opening) return false;
    const rock = calm ? 0 : Math.sin(time * 2.1);
    for (const { kind, toy } of bullies) {
      const list = lists[kind],
        { J, root, rest, follow, link } = toy;
      if (!list) continue;
      root.updateMatrixWorld(true);
      root.getWorldQuaternion(unturn).invert();
      for (const [n, [point, seen, rot, size = 1]] of Object.entries(list)) {
        root.worldToLocal(v.copy(ray(...seen)));
        const live = n === 'body' || n === 'head' ? rock * 0.02 : 0;
        J[n].quaternion.setFromEuler(e.set(rot[0], rot[1], rot[2] + live)).premultiply(unturn);
        p0.set(point[0] - rest[n][0], point[1] - rest[n][1], point[2] - rest[n][2]).multiplyScalar(size).applyQuaternion(J[n].quaternion);
        J[n].position.copy(v).sub(p0);
        J[n].scale.setScalar(size);
        if (n === 'left' || n === 'right') J[n].quaternion.multiply(q.setFromEuler(e.set(toy.me.spin * 0.25, 0, 0)));
      }
      if (kind === 'saw') {
        follow('crest', 'head', 0, after.crest ?? 0, rock * 0.04);
        follow('key', 'body', 0, 0, toy.me.wind);
      } else if (kind === 'bomb') {
        follow('fuse', 'body', 0, 0, 0.12);
        follow('star', 'fuse', 0, 0, rock * 0.1);
        follow('key', 'body', 0, 0, toy.me.wind);
        if (after.star) {
          J.fuse.scale.set(1, after.star.fuse ?? 0.6, 1);
          J.star.quaternion.setFromEuler(e.set(...after.star.rot, 0.1 + rock * 0.1)).premultiply(unturn);
          J.star.position.copy(root.worldToLocal(v.copy(ray(...after.star.at))));
          J.star.scale.setScalar(after.star.size ?? 0.92);
        }
      } else follow('key', 'head', 0, 0, toy.me.wind);
      link();
    }
    return true;
  }
  function loose({ view, bullies, pip }) {
    if (view.opening) return;
    for (const { toy } of bullies) for (const n in toy.J) toy.J[n].scale.setScalar(1);
    for (const b of [...pip.hero.boots, pip.hero.head, pip.hero.body]) b.scale.setScalar(1);
  }
  return { him, them, loose };
}
