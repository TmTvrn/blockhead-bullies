// What stands in the gray room: blocks, a crane hook on a chain, the sling posts and three practice bullies. Metres.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const { sin, cos, PI, max, min } = Math;
const paint = (color, o) =>
  new T.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.12, ...o });
export function makeProps(place) {
  const root = new T.Group(),
    add = (p, g, m) => {
      const o = new T.Mesh(g, m);
      o.castShadow = o.receiveShadow = true;
      p.add(o);
      return o;
    },
    clay = paint('#8b8988', { clearcoat: 0, roughness: 0.8 }),
    steel = paint('#aaa49c', { metalness: 1, roughness: 0.28, clearcoat: 0 }),
    red = paint('#a3161a'),
    blue = paint('#16308f'),
    yellow = paint('#e6a90c'),
    black = paint('#0c0b0e'),
    pink = paint('#c4125f');
  root.name = 'props';
  for (const b of place.blocks) {
    const m = add(root, new RoundedBoxGeometry(b.w, b.top, b.d, 5, 0.12), clay);
    m.position.set(b.x, b.top / 2, b.z);
    add(root, new RoundedBoxGeometry(b.w + 0.02, 0.09, b.d + 0.02, 3, 0.04), pink).position.set(b.x, b.top - 0.05, b.z);
  }
  // The hook hangs from out of sight.
  const h = place.hook,
    crane = new T.Group(),
    links = Math.ceil((h.top - h.y - 0.5) / 0.22),
    chain = new T.InstancedMesh(new T.TorusGeometry(0.095, 0.026, 8, 18).scale(0.72, 1.2, 1), steel, links),
    q = new T.Matrix4();
  crane.position.set(h.x, h.top, h.z);
  for (let i = 0; i < links; i++)
    chain.setMatrixAt(i, q.makeRotationY(i % 2 ? PI / 2 : 0).setPosition(0, h.y - h.top + 0.62 + i * 0.2, 0));
  chain.castShadow = true;
  chain.frustumCulled = false;
  crane.add(chain);
  add(crane, new T.TorusGeometry(0.34, 0.075, 16, 48, PI * 1.55).rotateZ(PI * 0.72), steel).position.y =
    h.y - h.top + 0.1;
  add(crane, new T.CapsuleGeometry(0.1, 0.16, 6, 20), pink).position.y = h.y - h.top + 0.55;
  root.add(crane);
  for (const p of place.gate.posts) {
    add(root, new T.CylinderGeometry(0.11, 0.15, p.y + 0.2, 32), steel).position.set(p.x, (p.y + 0.2) / 2, p.z);
    add(root, new T.SphereGeometry(0.2, 32, 24), pink).position.set(p.x, p.y + 0.25, p.z);
    add(root, new T.CylinderGeometry(0.34, 0.38, 0.08, 40), black).position.set(p.x, 0.04, p.z);
  }
  // The bullies' own face: two slanted eyes and a crooked grin.
  const face = (s) => {
    const f = (pts) => new T.Shape(pts.map(([x, y]) => new T.Vector2(x * s, y * s)));
    return new T.ExtrudeGeometry(
      [
        f([
          [-0.34, 0.28],
          [-0.08, 0.1],
          [-0.3, 0.04],
        ]),
        f([
          [0.34, 0.28],
          [0.3, 0.04],
          [0.08, 0.1],
        ]),
        f([
          [-0.32, -0.08],
          [-0.2, -0.16],
          [-0.1, -0.08],
          [0, -0.17],
          [0.1, -0.08],
          [0.2, -0.16],
          [0.32, -0.08],
          [0.22, -0.3],
          [0.1, -0.22],
          [0, -0.32],
          [-0.1, -0.22],
          [-0.22, -0.3],
        ]),
      ],
      { depth: 0.012, bevelEnabled: false },
    );
  };
  const made = place.dummies.map((d) => {
    const g = new T.Group(),
      b = new T.Group();
    g.add(b);
    root.add(g);
    const plate = (s, y, z) => {
      add(b, new RoundedBoxGeometry(s, s, 0.09, 4, 0.03), yellow).position.set(0, y, z);
      add(b, face(s), black).position.set(0, y, z + 0.045);
    };
    if (d.name === 'post') {
      add(b, new T.CylinderGeometry(0.2, 0.2, 0.34, 32), steel).position.y = 0.22;
      add(g, new T.CylinderGeometry(0.5, 0.55, 0.1, 40), black).position.y = 0.05;
      add(b, new RoundedBoxGeometry(0.86, 1.25, 0.7, 5, 0.12), red).position.y = 1.02;
      plate(0.62, 1.2, 0.36);
    } else if (d.name === 'light') {
      add(b, new RoundedBoxGeometry(0.76, 0.76, 0.68, 5, 0.12), blue).position.y = 0.62;
      plate(0.56, 0.66, 0.35);
      for (const s of [-1, 1])
        add(b, new RoundedBoxGeometry(0.28, 0.24, 0.4, 4, 0.07), red).position.set(s * 0.2, 0.12, 0.05);
    } else {
      add(b, new RoundedBoxGeometry(1.6, 1.5, 1.3, 6, 0.16), red).position.y = 1.2;
      plate(1.0, 1.3, 0.67);
      for (const s of [-1, 1])
        add(b, new RoundedBoxGeometry(0.58, 0.5, 0.85, 4, 0.1), blue).position.set(s * 0.42, 0.25, 0.06);
    }
    b.traverse((m) => {
      if (m.isMesh) {
        m.material = m.material.clone();
        m.material.userData.base = m.material.color.clone();
      }
    });
    return { g, b };
  });
  return {
    root,
    tick() {
      crane.rotation.set(-h.lean.z, 0, h.lean.x);
      place.dummies.forEach((d, i) => {
        const { g, b } = made[i],
          squash = d.pose === 'squash' ? 0.5 + 0.5 * min(1, d.poseT / 0.3) : 1,
          c = cos(d.yaw),
          s = sin(d.yaw);
        g.position.set(d.x, d.y, d.z);
        g.rotation.set(0, 0, 0);
        const wx = d.wobble.x * c - d.wobble.z * s,
          wz = d.wobble.x * s + d.wobble.z * c;
        g.rotation.y = d.yaw;
        b.rotation.set(wz * 0.5 + (d.pose === 'tumble' || d.pose === 'down' ? (d.roll ?? 0) : 0), 0, -wx * 0.5);
        b.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
        b.traverse((m) => m.isMesh && m.material.emissive.setScalar(max(0, d.flash) * 0.5));
      });
    },
  };
}
