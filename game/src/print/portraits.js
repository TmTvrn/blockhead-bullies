// Faces for the HUD, the cards and the menus: the real models, posed, framed and
// sent through the print shop.
import * as T from 'three';
import { makeActor } from '../actors/cast.js';
import { HINTS } from './hints.js';

const { max, min, tan, sin, cos, PI } = Math;
const LENS = 24;
// phase, how far through it, how far he turns away, how far the lens looks up.
const MOODS = {
  ready: ['idle', 0, 0.42, 0.06],
  laugh: ['laugh', 0.35, 0.34, -0.1],
  hurt: ['ouch', 0.3, 0.5, 0.08],
  angry: ['fume', 0.45, 0.3, 0.02],
  scared: ['panic', 0.4, 0.42, 0.1],
  ko: ['die', 0.42, 0.4, 0.05],
};
// What somebody never goes out without.
const DRESS = { king: { side: 1, reach: 0, fists: [true, true], strain: 0 } };
// Hats and crowns need headroom.
const ROOM = { king: 2.5, queen: 2.5, bolt: 2.1, timber: 2 };
const faces = new Set(['face', 'eyes']);

function limits(root, pick) {
  const box = new T.Box3(),
    v = new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((m) => {
    // Welded skins only copy what the joints below them already are.
    if (!m.isMesh || !m.visible || m.isInstancedMesh || m.isSkinnedMesh || (pick && !pick(m))) return;
    const p = m.geometry.attributes.position,
      step = max(1, (p.count / 400) | 0);
    for (let i = 0; i < p.count; i += step) {
      box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
    }
  });
  return box;
}
// The block the face is painted on.
function headOf(root) {
  let face = null;
  root.traverse((m) => {
    if (m.isMesh && faces.has(m.name) && m.visible) face ??= m;
  });
  if (!face) return null;
  const box = limits(root, (m) => m === face),
    reach = box.getSize(new T.Vector3()).length();
  // Wherever he turns it in this pose, the lens goes with him.
  const e = face.matrixWorld.elements,
    l = Math.hypot(e[8], e[9], e[10]) || 1;
  return { center: box.getCenter(new T.Vector3()), reach, yaw: Math.atan2(e[8], e[10]), pitch: Math.asin(max(-1, min(1, e[9] / l))) };
}

// `print` is a printer, `pip()` the one Pip who sits for all of them.
export function makePortraits(print, pip) {
  const cast = new Map(),
    lens = new T.PerspectiveCamera(LENS, 1, 0.05, 200);
  const middle = new T.Vector3(),
    size = new T.Vector3();

  function aim(center, height, yaw, pitch) {
    const d = height / 2 / tan((LENS * PI) / 360);
    lens.position.set(center.x + d * sin(yaw) * cos(pitch), center.y + d * sin(pitch), center.z + d * cos(yaw) * cos(pitch));
    lens.lookAt(center);
    return lens;
  }
  const shoot = (root, px, look, sun) => print({ root, camera: lens, w: px, h: px, sun }, look);

  function foe(kind, mood, px, frame) {
    let actor = cast.get(kind);
    if (!actor) cast.set(kind, (actor = makeActor(kind)));
    const [phase, p, yaw, pitch] = MOODS[mood] ?? MOODS.ready;
    // The first call after another mood eases over; the second one has arrived.
    for (const time of [0, 9.31]) actor.pose({ time, phase, p, move: '', mode: kind, yaw: 0, extra: DRESS[kind] ?? {} });
    const box = limits(actor.root),
      head = frame === 'full' ? null : headOf(actor.root);
    box.getCenter(middle);
    box.getSize(size);
    if (head) {
      middle.copy(head.center);
      middle.y += head.reach * ((ROOM[kind] ?? 1.75) - 1.75) * 0.32;
      aim(middle, min(head.reach * (ROOM[kind] ?? 1.75), max(size.x, size.y) * 1.1), head.yaw + yaw, head.pitch * 0.6 + pitch);
    } else aim(middle, max(size.y, size.x * 0.95) * 1.12, yaw * 0.8, pitch - 0.06);
    return shoot(actor.root, px, {}, [5, 5, 2.4]);
  }
  // One of his moves, whole, with whatever he needs for it.
  function hint(name, px) {
    const move = HINTS[name],
      scene = new T.Group(),
      props = new T.Group();
    for (const m of move.props()) props.add(m);
    const me = pip();
    me.portrait(move);
    scene.add(me.root, props);
    const box = limits(scene);
    box.getCenter(middle);
    box.getSize(size);
    aim(middle, max(size.y, size.x * cos(move.yaw) + size.z * sin(move.yaw)) * 1.1, move.yaw, move.lift ?? 0.02);
    const picture = shoot(scene, px, { shine: 1 }, [5 * sin(move.yaw + 0.45), 4.5, 5 * cos(move.yaw + 0.45)]);
    scene.remove(me.root);
    props.traverse((m) => {
      m.geometry?.dispose();
      m.material?.dispose();
    });
    return picture;
  }
  function posed(mood, px, frame) {
    const me = pip();
    me.portrait(mood);
    const full = frame === 'full';
    if (full) {
      const box = limits(me.root);
      box.getCenter(middle);
      box.getSize(size);
    } else {
      me.head.getWorldPosition(middle);
      middle.y -= 0.05;
    }
    aim(middle, full ? max(size.x, size.y) * 1.12 : 1.8, full ? 0.1 : -0.1, -0.04);
    return shoot(me.root, px, { shine: 1 }, [5, 5, 2.4]);
  }

  return { foe, pip: (mood, px, frame) => (HINTS[mood] ? hint(mood, px) : posed(mood, px, frame)) };
}
