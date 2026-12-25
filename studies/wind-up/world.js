// The winding road around the parts: sky, mist, low sun, and plain ground where no part stands yet. Owner: the director.
import { HEIGHT, RIVER, ROAD, HIGH } from './layout.js';
export function world({ T, scene, room, mats, parts }) {
  room.span(11, 60); room.follow(0, 0, -7, 0.4); room.floor.visible = false;
  // The sky: blue above, cream at the horizon, a low sun on the left with a wide warm glow. It lies behind everything and takes no mist.
  const sky = new T.Mesh(new T.SphereGeometry(180, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d),s=normalize(vec3(-.427,.081,-1.));float h=max(n.y,0.),a=acos(clamp(dot(n,s),-1.,1.));
    vec3 c=mix(vec3(.70,.80,.89),vec3(.20,.43,.80),smoothstep(0.,.32,h));c=mix(c,vec3(1.,.83,.62),exp(-a*4.6)*.62);c+=vec3(1.,.86,.60)*exp(-a*13.)*.22;c=mix(c,vec3(1.,.97,.86),smoothstep(.0315,.0285,a));gl_FragColor=vec4(c,1.);}` })); sky.renderOrder = -1; scene.add(sky);
  scene.fog = new T.Fog('#e6e2d6', 16, 90); scene.environmentIntensity = 0.44;
  // Light thrown back by the sky and the warm ground: lifts the sides that look away from the sun.
  scene.add(new T.HemisphereLight('#fff1dc', '#d8b07c', 0.75));
  room.key.position.set(-14, 9, -16); room.key.target.position.set(0, 0, -7); room.key.color.set('#ffdfae'); room.key.intensity = 7.6; room.rim.intensity *= 0.5;
  const ribbon = (l, r, m) => { const p = [], i = []; l.forEach((a, k) => { p.push(...a, ...r[k]); if (k) { const q = 2 * k; i.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(p.length / 3), 1)); g.setIndex(i); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.receiveShadow = true; scene.add(o); return o; };
  if (!parts.road) ribbon(ROAD.left, ROAD.right, mats.plank); if (!parts['high-road']) ribbon(HIGH.left, HIGH.right, mats.rose);
  if (!parts.river) ribbon(RIVER.shore.map(([x, , z]) => [x, HEIGHT.water, z]), RIVER.far.map(([x, , z]) => [x, HEIGHT.water, z]), mats.river);
  const g = new T.PlaneGeometry(200, 200, 40, 40).rotateX(-Math.PI / 2); g.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1)); const ground = new T.Mesh(g, mats.meadow); ground.position.y = HEIGHT.ground; ground.receiveShadow = true; scene.add(ground);
}
