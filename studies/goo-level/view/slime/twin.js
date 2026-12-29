// The twin: a hero of slime who comes up beside whoever stands still, and apes him (sim/slime.js says what he does, this only draws him). Called by view/slime.js.
// A stalk out of the pool, on it a soft copy of the hero: head with horn, spring neck, belly, two loose fists, two bulging eyes.
// Under a fist he bursts. His eyes drop into the slime, drift there, blink, look for you, and the rest grows back under them.
import * as T from 'three';
import { materials } from '../../../materials/index.js';
import { gooey } from '../engine/surfaces.js';
const { sin, cos, PI, min, max, hypot, exp, abs } = Math,
  clamp = (x) => max(0, min(1, x));
export function twin(ctx, slime) {
  const { shape: K, L, mats, scene, calm } = ctx,
    { ball, melt, rod } = K,
    root = new T.Group(),
    skin = gooey(materials(['slime'], { low: ctx.quality?.fine === 0 }).slime),
    now = { x: 0, y: 0, z: 0 };
  // Yellower than the pool, so that he stands out from it.
  {
    const u = skin.userData.look;
    u.uDeep.value.set('#2f7a00');
    u.uMid.value.set('#86c400');
    u.uLight.value.set('#ccf01c');
    u.uHot.value.set('#fdffc0');
  }
  const mesh = (p) => {
    const m = new T.Mesh(p.geometry, p.kind === 'slime' ? skin : mats[p.kind]);
    if (!p.geometry.attributes.edge)
      p.geometry.setAttribute(
        'edge',
        new T.Float32BufferAttribute(new Float32Array(p.geometry.attributes.position.count), 1),
      );
    m.name = 'twin';
    return m;
  };
  const body = new T.Group(),
    figure = mesh(
      K.soft(
        'slime',
        'twin',
        (x, y, z) => {
          let d = ball(x, y * 0.98, z, 0, 1.26, 0, 0.42);
          d = melt(d, rod(x, y, z, [0, 1.58, -0.04], [0, 1.92, -0.2], 0.17, 0.1), 0.16);
          d = melt(d, rod(x, y, z, [0, 1.92, -0.2], [0, 2.12, -0.12], 0.1, 0.035), 0.05);
          const ring = 0.035 * cos(y * 48);
          let n = rod(x, y, z, [0, 0.62, 0], [0, 0.95, 0], 0.15 + ring, 0.15 + ring);
          d = melt(d, n, 0.1);
          d = melt(d, ball(x, y * 1.1, z, 0, 0.5, 0, 0.27), 0.16);
          return melt(d, rod(x, y, z, [0, -0.42, 0], [0, 0.35, 0], 0.23, 0.17), 0.24);
        },
        [
          [-0.56, -0.45, -0.56],
          [0.56, 2.24, 0.56],
        ],
        0.062,
      ),
    );
  const fist = () =>
      mesh(
        K.soft(
          'slime',
          'twinfist',
          (x, y, z) => melt(hypot(x / 1.0, y / 0.9, z / 1.08) - 0.23, ball(x, y, z, -0.14, 0.12, 0.1, 0.1), 0.1),
          [
            [-0.34, -0.3, -0.34],
            [0.34, 0.34, 0.36],
          ],
          0.055,
        ),
      ),
    fists = [fist(), fist()];
  // The stalk: 1 high, wide where it leaves the pool.
  const stalk = mesh(
    K.skin(
      'slime',
      'stalk',
      (u, v) => {
        const a = u * 2 * PI,
          r = 0.205 + 0.68 * exp(-v * 6) + 0.03 * sin(v * 17) + 0.025 * cos(3 * a + v * 5);
        return [cos(a) * r, 1 - v, -sin(a) * r].map((q, i) => (i === 1 ? v : q));
      },
      22,
      18,
      true,
    ),
  );
  stalk.frustumCulled = false;
  const eyes = [-1, 1].map((side) => {
    const g = new T.Group(),
      a = new T.SphereGeometry(0.165, 18, 14),
      b = new T.SphereGeometry(0.095, 14, 10);
    for (const q of [a, b])
      q.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count), 1));
    const white = new T.Mesh(a, mats.cream),
      pupil = new T.Mesh(b, mats.dark);
    pupil.position.z = 0.092;
    g.add(white, pupil);
    return { g, side, x: 0, y: 0, z: 0, vy: 0 };
  });
  body.add(figure, ...fists);
  root.add(body, stalk, ...eyes.map((e) => e.g));
  root.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = m === figure;
      m.receiveShadow = false;
    }
  });
  root.visible = false;
  scene.add(root);
  const say = (n, k = 0.6, p = 1) => ctx.sound?.play?.(n, now.x, now.y, now.z, k, p),
    V = new T.Vector3();
  ctx.on('twin', (e) => {
    Object.assign(now, { x: e.x, y: e.y, z: e.z });
    if (e.act === 'rise') {
      slime.splash(e.x, e.y, e.z, 1.0, { r: 0.45 });
      say('gulp', 0.5, 1.3);
    } else if (e.act === 'sink') {
      slime.ripple(e.x, e.z, 0.9, e.y);
      say('bubble', 0.5, 0.8);
    } else if (e.act === 'peep') {
      slime.ripple(e.x, e.z, 0.6, e.y);
      say('bubble', 0.6, 1.2);
    } else if (e.act === 'hop') {
      slime.ripple(e.x, e.z, 0.6);
      say('plop', 0.4, 1.2);
    } else if (e.act === 'clap') {
      slime.spray(e.x, e.y + 0.1, e.z, 5, { up: 2.2, out: 2.2, size: 0.05 });
      say('clap', 0.45, 0.8);
    } else if (e.act === 'burst') {
      slime.spray(e.x, e.y + 0.2, e.z, 22, {
        up: 4.6,
        out: 3.2,
        size: 0.11,
        r: 0.35,
        dir: [sin(e.yaw), cos(e.yaw)],
        push: 2.4,
      });
      slime.ripple(e.x, e.z, 1.6);
      say('pop', 0.9, 0.7);
      for (const q of eyes) q.vy = 2.5;
    } else if (e.act === 'gift') say('giggle', 0.7, 0.8);
  });
  return {
    root,
    tick(dt, t) {
      const w = L.twin;
      root.visible = !!w?.on;
      if (!root.visible) return;
      const up = w.up,
        high = up < 0.3 ? w.low - 2.3 + (up / 0.3) * 1.25 : w.low - 1.05 + ((up - 0.3) / 0.7) * (w.y - w.low + 1.05),
        y = high + w.hop,
        sq = clamp(0.5 + w.uv * 0.12) - 0.5,
        tall = 1 + sq * 0.35 + (calm ? 0 : 0.015 * sin(t * 3.1)),
        burst = w.phase === 'burst',
        lean = w.wob;
      body.visible = !burst;
      body.position.set(w.x, y, w.z);
      body.rotation.set(0.05 * sin(t * 1.7), w.yaw, 0.05 * sin(t * 1.3) + lean, 'YXZ');
      body.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall)).multiplyScalar(1.12);
      const long = y - w.low - 0.1;
      stalk.visible = !burst && long > 0.02;
      stalk.position.set(w.x, w.low - 0.05, w.z);
      const thin = 1 / Math.sqrt(1 + w.hop * 0.8);
      stalk.scale.set(thin, max(0.02, long + 0.15), thin);
      stalk.rotation.y = w.yaw;
      fists.forEach((f, i) => {
        const h = w.hands[i],
          s = i ? 1 : -1,
          c = w.clap,
          v = i ? w.wave : 0,
          x = h[0] || s * 0.74;
        f.position.set(
          x + (s * 0.17 - x) * c + (0.62 + 0.2 * sin(t * 11) - x) * v,
          h[1] + (0.98 - h[1]) * c + (1.7 - h[1]) * v + 0.04 * sin(t * 2.3 + i),
          h[2] + (0.62 - h[2]) * c,
        );
        f.rotation.set(0, 0, v * 0.4 * sin(t * 11));
        f.scale.set(s, 1, 1);
        f.visible = up > 0.5;
      });
      // Eyes: in his head, or, when there is no head, on their own.
      const blink = (t * 0.37) % 1 > 0.965 || (burst && w.age > 1.5 && w.age < 1.62) ? 0.12 : 1;
      body.updateMatrix();
      for (const e of eyes) {
        V.set(e.side * 0.185, 1.36, 0.325).applyMatrix4(body.matrix);
        if (burst || (w.phase === 'peep' && y + 1.36 < w.low + 0.06)) {
          e.vy -= 30 * dt;
          e.y = max(w.low + 0.17 + (calm ? 0 : 0.03 * sin(t * 4 + e.side)), e.y + e.vy * dt);
          if (w.age < 0.7) e.x += e.side * dt * 0.4;
        } else {
          const k = w.phase === 'peep' ? 1 - exp(-dt * 12) : 1;
          e.x += (V.x - e.x) * k;
          e.y += (max(V.y, w.low + 0.03) - e.y) * k;
          e.z += (V.z - e.z) * k;
        }
        e.g.position.set(e.x, e.y, e.z);
        const look = burst ? w.yaw + sin(max(0, w.age - 0.7) * 4.2) * 0.9 : w.yaw;
        e.g.rotation.set(burst ? -0.5 : 0, look, 0, 'YXZ');
        e.g.scale.set(1, blink, 1);
      }
      void abs;
    },
  };
}
