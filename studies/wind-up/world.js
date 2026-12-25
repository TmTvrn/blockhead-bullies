// The winding road around the parts: sky, mist, low sun, and plain ground where no part stands yet. Owner: the director.
import { HEIGHT, RIVER, ROAD, HIGH } from './layout.js';
export function world({ T, scene, room, mats, parts }) {
  room.span(11, 60); room.follow(0, 0, -7, 0.4); room.floor.visible = false;
  scene.background = new T.Color('#b9d3ea'); scene.fog = new T.Fog('#d9dfe2', 16, 95); scene.environmentIntensity = 0.55;
  room.key.position.set(-14, 9, -16); room.key.target.position.set(0, 0, -7); room.key.color.set('#ffd9a0'); room.key.intensity = 3.4; room.rim.intensity *= 0.5;
  const ribbon = (l, r, m) => { const p = [], i = []; l.forEach((a, k) => { p.push(...a, ...r[k]); if (k) { const q = 2 * k; i.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(p.length / 3), 1)); g.setIndex(i); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.receiveShadow = true; scene.add(o); return o; };
  if (!parts.road) ribbon(ROAD.left, ROAD.right, mats.plank); if (!parts['high-road']) ribbon(HIGH.left, HIGH.right, mats.rose);
  if (!parts.river) ribbon(RIVER.shore.map(([x, , z]) => [x, HEIGHT.water, z]), RIVER.far.map(([x, , z]) => [x, HEIGHT.water, z]), mats.river);
  const g = new T.PlaneGeometry(200, 200, 40, 40).rotateX(-Math.PI / 2); g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1)); const ground = new T.Mesh(g, mats.meadow); ground.position.y = HEIGHT.ground; ground.receiveShadow = true; scene.add(ground);
}
