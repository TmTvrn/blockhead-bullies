// The Hums on screen, with whatever holds them. All of it is one mesh, written
// fresh each frame, plus one for the glass.
import * as T from 'three';
import { Soup } from '../rigs/humBake.js';
import { cage, glass } from '../rigs/humCage.js';
import { Hum, breedOf } from '../rigs/hum.js';

const { sin, cos, min, max, hypot } = Math;
const FAR = 64;
const FINE = 27;
const LARGE = 1.9;
const BITS = 60;

export function makeHums({ course, reduce }) {
  const root = new T.Group();
  const list = course.hums || [];
  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const soup = new Soup(list.length ? 16000 : 8, paint);
  soup.mesh.castShadow = soup.mesh.receiveShadow = true;
  const clear = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.24, depthWrite: false, side: T.DoubleSide });
  const panes = new Soup(list.some((h) => h.held === 'jar') ? 400 : 8, clear);
  root.add(soup.mesh, panes.mesh);
  const pane = glass();
  const bodies = list.map((data, index) => new Hum(breedOf({ ...data, index }), data.kind === 'large' ? LARGE : 1));
  const shown = {};
  const bits = [];
  const view = new T.Frustum();
  const whole = new T.Matrix4();
  const ball = new T.Sphere();
  const m = new T.Matrix4();
  const base = new T.Matrix4();
  const at = new T.Vector3();
  const size = new T.Vector3();
  const quat = new T.Quaternion();
  const turn = new T.Euler();

  const place = (o, x, y, z, rx, ry, rz, s) => o.compose(at.set(x, y, z), quat.setFromEuler(turn.set(rx, ry, rz, 'YXZ')), size.set(s, s, s));

  function drawCage(h, t) {
    const s = h.large ? LARGE : 1;
    const grab = h.grab < 0.32 ? min(1, h.grab / 0.3) : 0;
    const shake = grab ? 0.05 * sin(t * 70) : h.sob < 0.8 ? 0.02 * sin(t * 40) * (1 - h.sob) : 0;
    place(base, h.home.x, h.home.y, h.home.z, 0, h.home.yaw, shake, s);
    for (const p of cage(h.held)) {
      const open = p.bends ? p.side * grab : 0;
      place(m, p.x + open * 0.22, p.y + (p.lid ? grab * 0.12 : 0), p.z, 0, 0, open * 0.28, 1).premultiply(base);
      soup.add(p.g, m);
    }
    if (h.held === 'jar') panes.add(pane, base);
  }

  function shatter(e, h) {
    const s = h.large ? LARGE : 1;
    const { x, y, z, yaw } = h.home;
    cage(h.held).forEach((p, i) => {
      if (bits.length >= BITS) return;
      const a = yaw + Math.atan2(p.x, p.z || 0.01);
      const out = p.lid ? 0.6 : 3.4 + (i * 37 % 5) * 0.6;
      bits.push({
        g: p.g, s, x: x + s * (p.x * cos(yaw) + p.z * sin(yaw)), y: y + p.y * s, z: z + s * (p.z * cos(yaw) - p.x * sin(yaw)),
        vx: sin(a) * out + sin(e.yaw || 0) * 2, vy: p.lid ? 12.5 : 5 + (i * 29 % 4), vz: cos(a) * out + cos(e.yaw || 0) * 2,
        ry: yaw, rx: 0, rz: 0, wx: p.lid ? 9 : 5 + i % 4 * 3, wz: (i % 2 ? 1 : -1) * 7, floor: y + 0.06, age: 0, life: p.lid ? 1.7 : 1.1 + (i % 3) * 0.12,
      });
    });
  }

  function drawBits(dt) {
    for (const b of bits) {
      b.age += dt;
      b.vy -= 30 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rx += b.wx * dt * (reduce ? 0.3 : 1);
      b.rz += b.wz * dt * (reduce ? 0.3 : 1);
      if (b.y < b.floor && b.vy < 0 && b.y > b.floor - 0.8) {
        b.y = b.floor;
        b.vy *= -0.4;
        for (const k of ['vx', 'vz', 'wx', 'wz']) b[k] *= 0.55;
      }
      const s = b.s * min(1, max(0, (b.life - b.age) * 6));
      if (s > 0) soup.add(b.g, place(m, b.x, b.y, b.z, b.rx, b.ry, b.rz, s));
    }
    for (let i = bits.length - 1; i >= 0; i--) if (bits[i].age > bits[i].life) bits.splice(i, 1);
  }

  return {
    root,
    bodies,
    bind() {
      bits.length = 0;
    },
    update() {},
    // After the camera has settled, so nobody is drawn who cannot be seen.
    frame(camera, stage, t, dt) {
      soup.begin();
      panes.begin();
      view.setFromProjectionMatrix(whole.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      stage.hums.list.forEach((h, i) => {
        if (h.state === 'gone') return;
        const d = hypot(h.x - camera.position.x, h.y - camera.position.y, h.z - camera.position.z);
        const s = h.large ? LARGE : 1;
        ball.center.set(h.x, h.y + s, h.z);
        ball.radius = 1.9 * s;
        if (d > FAR || !view.intersectsSphere(ball)) return;
        Object.assign(shown, { x: h.x, y: h.y, z: h.z, yaw: h.yaw, mood: h.mood, squash: h.squash, spin: h.spin, roll: h.roll, scale: h.scale, lookX: h.lookX, lookY: h.lookY });
        const caged = h.held && h.held !== 'scene' && !h.free;
        if (caged) shown.y += 0.14 * s;
        else if (!h.free && h.state !== 'acting') shown.y += 0.12 + (reduce ? 0 : 0.07 * sin(t * 2.4 + i));
        bodies[i].draw(soup, shown, t, dt, d > FINE * s);
        if (caged) drawCage(h, t);
      });
      if (bits.length) drawBits(dt);
      soup.end();
      panes.end();
    },
    event(e, stage) {
      if (e.type === 'cageBreak') {
        const h = stage.hums.list.find((o) => o.held && hypot(o.home.x - e.x, o.home.z - e.z) < 0.3);
        if (h) shatter(e, h);
      } else if (e.type === 'cageHit' || e.type === 'humHit') bodies[e.hum]?.poke(1.4);
    },
    dispose() {
      pane.dispose();
    },
  };
}
