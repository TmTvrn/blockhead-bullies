// What the arena draws in the air besides bullies and effects: rockets that fly or are carried, and the small ring that says what the hero's fist would find.
//   const air = makeAir({ scene, camera, A, fx, calm })      air.rockets(), air.ring(dt)   once a picture
import * as T from 'three';
import { PLAIN } from '../../bullies-v2/rig.js';
const { sin, min, hypot, atan2, PI } = Math;
export function makeAir({ scene, camera, A, fx, calm }) {
  const H = A.me;
  const barrel = new T.Mesh(new T.CapsuleGeometry(0.17, 0.42, 6, 16).rotateX(PI / 2), PLAIN.red),
    rockets = Array.from({ length: 5 }, () => {
      const g = new T.Group(),
        m = new T.Mesh(barrel.geometry, PLAIN.red),
        t = new T.Mesh(
          new T.CylinderGeometry(0.19, 0.15, 0.16, 16).rotateX(PI / 2).translate(0, 0, -0.32),
          PLAIN.steel,
        );
      m.castShadow = true;
      g.add(m, t);
      g.visible = false;
      scene.add(g);
      return { g, id: 0, h: null };
    });
  const ring = new T.Mesh(
    new T.RingGeometry(0.86, 1, 40),
    new T.MeshBasicMaterial({
      color: '#fff2c4',
      transparent: true,
      opacity: 0.85,
      depthTest: false,
      depthWrite: false,
    }),
  );
  ring.renderOrder = 9;
  ring.visible = false;
  scene.add(ring);
  let ringK = 0;
  function fly() {
    for (const r of rockets) r.on = false;
    for (const s of A.shots) {
      if (s.kind !== 'rocket') continue;
      const r = rockets.find((o) => o.id === s.id) ?? rockets.find((o) => !o.id);
      if (!r) continue;
      r.id = s.id;
      r.on = true;
      r.g.position.set(s.x, s.y, s.z);
      r.g.rotation.set(-atan2(s.vy, hypot(s.vx, s.vz)), atan2(s.vx, s.vz), 0, 'YXZ');
      r.power = 1;
    }
    const c = A.stage.hero.carry;
    if (c?.kind === 'rocket') {
      const r = rockets.find((o) => !o.on);
      if (r) {
        r.on = true;
        r.id = -1;
        r.g.position.set(c.x, c.y, c.z);
        r.g.rotation.set(0, H.turn, 0);
        r.power = 0.15;
      }
    }
    for (const r of rockets) {
      r.g.visible = r.on;
      if (r.on) (r.h ??= fx.attach('rocket', r.g, { r: 0.2 })).power = r.power;
      else {
        r.h?.free?.();
        r.h = null;
        r.id = 0;
      }
    }
  }
  function show(dt) {
    const t = A.foes
      .map((f) => f.spot)
      .filter((o) => o.on && hypot(o.x - H.x, o.z - H.z) < 7)
      .sort((a, b) => hypot(a.x - H.x, a.z - H.z) - hypot(b.x - H.x, b.z - H.z))[0];
    ringK += ((t && !A.over ? 1 : 0) - ringK) * min(1, dt * 10);
    ring.visible = !!t && ringK > 0.02;
    if (t) {
      const f = A.foes.find((x) => x.spot === t),
        open = f.open;
      ring.position.set(t.x, t.y + 0.5, t.z);
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar(t.r * (open ? 1.05 + (calm ? 0 : 0.08 * sin(A.stage.time * 11)) : 0.85));
      ring.material.opacity = ringK * (open ? 0.95 : 0.38);
      ring.material.color.set(open ? '#ffd23c' : '#fff2c4');
    }
  }
  return { rockets: fly, ring: show };
}
