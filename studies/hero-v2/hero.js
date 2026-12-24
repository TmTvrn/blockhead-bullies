// The whole hero: the modellers' parts, his history, his skin, and the handles acting.js pulls.
import * as T from 'three';
import { makeBody, REST } from './body.js';
import { makeHands } from './hands.js';
import { makeHorn } from './horn.js';
import { makeFace, MOODS } from './face.js';
import { dress, SCALE } from './rig.js';
import { headScar as onHead, scar } from './skin/scars.js';

// Every mark has a story. The brow took the blow he is known for; the rest is falls, fists and boots.
export const HISTORY = () => [
  onHead('cut', [-15, 52], [-36, 11], 0.019, 1, 1.5, 0.05), // the old scar, down over his right brow to the eye
  onHead('cut', [-27, 52], [-39, 33], 0.0095, 0.85, 1, 0.05), // the second claw of the same blow
  onHead('scrape', [18, 62], [52, 46], 0.12, 0.75, 1, 0.05), // skidded along a wall
  onHead('scrape', [104, 4], [129, 18], 0.085, 0.95, 1, 0), // slid on his side
  onHead('scuff', [140, 38], [166, 52], 0.15, 0.8, 0, 0), // falls on the back of his head
  onHead('scrape', [146, 41], [163, 50], 0.07, 0.6, 0, 0),
  onHead('cut', [-79, -25], [-73, -30], 0.017, 0.9, 0, 0.06), // ear shield, chipped corner
  onHead('scrape', [-6, 70], [5, 66], 0.035, 0.8, 0, 0.05), // someone tried to open him at the crown bolt
  onHead('dent', [58, 44], [59, 45], 0.085, 0.42, 0, 0.05),
  onHead('print', [24, 66], [27, 74], 0.105, 0.9, 0, 0.05), onHead('print', [-62, 26], [-57, 34], 0.10, 0.8, 0, 0.03), onHead('print', [74, -46], [78, -38], 0.10, 0.8, 0, 0),
  // Boots. The right one pushes off, so its toe suffers.
  scar('scuff', 'bootR', [-0.24, 0.22, 0.50], [0.20, 0.22, 0.55], 0.075, 1, [0, 0.21, 0.61]), scar('scrape', 'bootR', [-0.2, 0.25, 0.5], [0.13, 0.25, 0.57], 0.07, 1, [-0.03, 0.25, 0.6]),
  scar('scuff', 'bootL', [-0.12, 0.21, 0.56], [0.2, 0.21, 0.53], 0.05, 0.8, [0.05, 0.2, 0.6]), scar('scrape', 'bootL', [0.36, 0.30, 0.30], [0.40, 0.22, 0.05], 0.05, 1), scar('cut', 'bootR', [-0.1, 0.52, 0.42], [0.09, 0.46, 0.5], 0.012, 0.9),
  scar('scuff', 'bootL', [-0.38, 0.22, -0.05], [-0.38, 0.36, -0.05], 0.09, 0.7), scar('scuff', 'bootR', [0.38, 0.22, -0.05], [0.38, 0.36, -0.05], 0.09, 0.7),
  scar('scuff', 'bootL', [-0.3, 0.07, 0.42], [0.3, 0.07, 0.42], 0.05, 0.6, [0, 0.07, 0.57]), scar('scuff', 'bootR', [-0.3, 0.07, 0.42], [0.3, 0.07, 0.42], 0.06, 0.8, [0, 0.07, 0.57]), scar('scuff', 'bootL', [0.36, 0.06, -0.3], [0.2, 0.06, -0.44], 0.05, 0.7), scar('scuff', 'bootR', [-0.36, 0.06, -0.3], [-0.2, 0.06, -0.44], 0.05, 0.7),
  // Bowl: chips where he sits down hard, one under the left hip screw.
  scar('chip', 'body', [0.40, -0.335, 0.20], [0.43, -0.30, 0.17], 0.036, 1), scar('chip', 'body', [-0.33, -0.165, -0.42], [-0.22, -0.18, -0.48], 0.032, 1), scar('chip', 'body', [0.16, -0.43, 0.24], [0.19, -0.42, 0.25], 0.022, 1),
  scar('scrape', 'body', [-0.42, -0.25, 0.28], [-0.24, -0.36, 0.34], 0.05, 0.8), scar('print', 'body', [0.1, -0.28, 0.47], [0.12, -0.2, 0.5], 0.075, 0.7),
  // Gloves: clean, but these are the ones he hits with. Knuckles on the back (+z), tips below.
  scar('scrape', 'handL', [-0.24, -0.40, 0.19], [-0.10, -0.47, 0.19], 0.06, 0.9), scar('scrape', 'handL', [0.10, -0.38, 0.19], [0.24, -0.44, 0.19], 0.055, 0.8), scar('cut', 'handL', [0.13, -0.16, 0.24], [0.25, -0.27, 0.22], 0.009, 0.9),
  scar('scuff', 'handL', [-0.27, -0.72, -0.03], [-0.16, -0.76, 0.0], 0.05, 0.8), scar('scuff', 'handL', [0.17, -0.74, -0.02], [0.27, -0.75, 0.02], 0.05, 0.7), scar('scrape', 'handL', [-0.62, -0.18, 0.05], [-0.56, -0.3, 0.05], 0.05, 0.8),
  scar('scrape', 'handR', [0.26, -0.38, 0.19], [0.08, -0.48, 0.19], 0.07, 1), scar('scrape', 'handR', [-0.08, -0.40, 0.19], [-0.22, -0.44, 0.19], 0.06, 0.9), scar('cut', 'handR', [0.06, -0.13, 0.26], [-0.1, -0.05, 0.25], 0.010, 1), scar('cut', 'handR', [0.02, -0.18, 0.25], [-0.09, -0.12, 0.25], 0.006, 0.8),
  scar('scuff', 'handR', [0.27, -0.72, -0.03], [0.16, -0.76, 0.0], 0.06, 0.9), scar('scuff', 'handR', [-0.17, -0.74, -0.02], [-0.27, -0.75, 0.02], 0.05, 0.8), scar('scrape', 'handR', [-0.62, -0.22, 0.05], [-0.54, -0.32, 0.05], 0.05, 0.7),
];

export { MOODS };
export function build(renderer, { size = 2048, rays = 64, wear = 1, history = HISTORY() } = {}) {
  const body = makeBody(), hands = makeHands(), horn = makeHorn(), face = makeFace(), f = REST.foot, h = REST.hand;
  const skin = dress(renderer, [...body.parts, ...hands.parts, ...horn.parts, ...face.parts],
    { body: [0, REST.bowl, 0], head: [0, REST.head, 0], bootL: f, bootR: [-f[0], f[1], f[2]], handL: h, handR: [-h[0], h[1], h[2]] },
    { size, rays, wear, scars: history, extra: { head: horn.spill, uniforms: horn.uniforms, glow: 'if(abs(vNode-1.)<.1)totalEmissiveRadiance+=hornSpill(vAt,normalize(vOut))*.30;' } });
  const J = skin.joints, coil = skin.meshes.find((m) => m.name.startsWith('coil'));
  body.adopt(coil.geometry); coil.frustumCulled = false;
  for (const [i, side] of [[0, 'handR'], [1, 'handL']]) {
    for (const m of skin.meshes) if (m.name.startsWith(side)) m.name = m.geometry.morphAttributes.position ? 'glove' : 'cuff';
    hands.hands[i].bind(J[side]);
  }
  skin.root.scale.setScalar(SCALE);
  let forced = null;
  const gentle = { ...face, express: (goal, k) => face.express(forced ?? goal, forced ? 0.16 : k) };
  const rig = { REST, SCALE, nodes: { root: skin.root, body: J.body, head: J.head, bootL: J.bootL, bootR: J.bootR, handL: J.handL, handR: J.handR }, hands: hands.hands, face: gentle, horn: { stream: 0, flare: 0, charge: 0 },
    wind() { J.body.updateMatrix(); J.head.updateMatrix(); body.wind(J.body.matrix, J.head.matrix); } };
  // Where a boot is close to the floor, no light gets under it.
  const under = [J.bootL, J.bootR].map(() => { const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;void main(){float r=length(u);gl_FragColor=vec4(vec3(.02,.015,.02),k*(.62*smoothstep(.80,.52,r)+.34*pow(max(0.,1.-r),1.4)));}' })); m.renderOrder = -1; return m; }), at = new T.Vector3(), turn = new T.Quaternion(), e = new T.Euler();
  const { iris, irisDeep } = face.uniforms;
  return { rig, skin, horn, under, floor: 0, face, MOODS: ['cocky', 'determined', 'rage', 'shout', 'hurt', 'delight', 'sleepy', 'wink', 'oh'], mood(n) { forced = n; },
    eyes(hex) { iris.value.set(hex).multiplyScalar(0.62); irisDeep.value.copy(iris.value).multiplyScalar(0.3); },
    tick(dt, camera) { J.head.updateWorldMatrix(true, false); horn.tick(dt, J.head.matrixWorld, rig.horn); face.glints(camera); skin.sync();
      [J.bootL, J.bootR].forEach((b, i) => { const m = under[i]; b.getWorldPosition(at); e.setFromQuaternion(b.getWorldQuaternion(turn), 'YXZ'); const h = Math.max(0, at.y - this.floor); m.material.uniforms.k.value = Math.exp(-h * 9); m.position.set(at.x + Math.sin(e.y) * 0.02, this.floor + 0.004, at.z + Math.cos(e.y) * 0.02); m.rotation.y = e.y; const s = 1 + h * 1.6; m.scale.set(0.56 * s, 1, 0.64 * s); }); } };
}
