// The whole hero: the modellers' parts, his history, his skin, and the handles acting.js pulls.
import * as T from 'three';
import { makeBody, REST } from './body.js';
import { makeHands } from './hands.js';
import { makeHorn } from './horn.js';
import { makeFace, MOODS } from './face.js';
import { flow, tick as flowTick } from './portal.js';
import { dress, SCALE } from './rig.js';
import { warm } from './skin/bake.js';
import { HISTORY } from './skin/history.js';

export { HISTORY };
export { MOODS };
export { warm };
// His shapes, and where each joint is. `glove`: as in packed.js, if somebody has it.
export function pieces(glove) {
  const body = makeBody(),
    hands = makeHands(glove),
    horn = makeHorn(),
    face = makeFace(),
    f = REST.foot,
    h = REST.hand;
  return {
    body,
    hands,
    horn,
    face,
    parts: [...body.parts, ...hands.parts, ...horn.parts, ...face.parts],
    rest: {
      body: [0, REST.bowl, 0],
      head: [0, REST.head, 0],
      bootL: f,
      bootR: [-f[0], f[1], f[2]],
      handL: h,
      handR: [-h[0], h[1], h[2]],
    },
  };
}
// `packed`: what is the same on every load, worked out when the page was built (packed.js). Without it he takes some seconds longer.
export function build(renderer, { size = 2048, rays = 64, anisotropy, wear = 1, history = HISTORY(), packed } = {}) {
  const { body, hands, horn, face, parts, rest } = pieces(packed?.glove);
  const skin = dress(renderer, parts, rest, {
    size,
    placed: packed?.placed[size],
    rays,
    anisotropy,
    wear,
    scars: history,
    extra: {
      head: horn.spill,
      uniforms: horn.uniforms,
      glow: 'if(abs(vNode-1.)<.1)totalEmissiveRadiance+=hornSpill(vAt,normalize(vOut))*.30;',
    },
  });
  const J = skin.joints,
    coil = skin.meshes.find((m) => m.name.startsWith('coil'));
  body.adopt(coil.geometry);
  coil.frustumCulled = false;
  for (const [i, side] of [
    [0, 'handR'],
    [1, 'handL'],
  ]) {
    for (const m of skin.meshes)
      if (m.name.startsWith(side)) m.name = m.geometry.morphAttributes.position ? 'glove' : 'cuff';
    hands.hands[i].bind(J[side]);
  }
  skin.root.scale.setScalar(SCALE);
  let forced = null,
    push = 0;
  const boots = [J.bootL, J.bootR];
  const gentle = { ...face, express: (goal, k) => face.express(forced ?? goal, forced ? 0.16 : k) };
  const rig = {
    REST,
    SCALE,
    nodes: {
      root: skin.root,
      body: J.body,
      head: J.head,
      bootL: J.bootL,
      bootR: J.bootR,
      handL: J.handL,
      handR: J.handR,
    },
    hands: hands.hands,
    face: gentle,
    horn: { stream: 0, flare: 0, charge: 0 },
    wind() {
      J.body.updateMatrix();
      J.head.updateMatrix();
      body.wind(J.body.matrix, J.head.matrix);
    },
  };
  // Where a boot is close to the floor, no light gets under it.
  const under = boots.map(() => {
      const m = new T.Mesh(
        new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { k: { value: 1 } },
          vertexShader:
            'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'varying vec2 u;uniform float k;void main(){float r=length(u);gl_FragColor=vec4(vec3(.02,.015,.02),k*(.62*smoothstep(.80,.52,r)+.34*pow(max(0.,1.-r),1.4)));}',
        }),
      );
      m.renderOrder = -1;
      return m;
    }),
    at = new T.Vector3(),
    turn = new T.Quaternion(),
    e = new T.Euler();
  const { iris, irisDeep } = face.uniforms;
  return {
    // 2 all of it, 1 fewer looks into the room, 0 without the live grain. Only uniforms change, so nothing has to be built again.
    fine(n) {
      skin.paint.shared.uFine.value = flow.uFine.value = n;
      horn.uniforms.uSteps.value = [4, 5, 7][n];
    },
    rig,
    skin,
    horn,
    under,
    floor: 0,
    face,
    MOODS: ['cocky', 'determined', 'rage', 'shout', 'hurt', 'delight', 'sleepy', 'wink', 'oh'],
    mood(n) {
      forced = n;
    },
    surge(k) {
      push = Math.max(push, k);
    },
    eyes(hex) {
      iris.value.set(hex).multiplyScalar(0.62);
      irisDeep.value.copy(iris.value).multiplyScalar(0.3);
    },
    tick(dt, camera) {
      J.head.updateWorldMatrix(true, false);
      horn.tick(dt, J.head.matrixWorld, rig.horn);
      push = Math.max(push * Math.exp(-dt * 4), rig.cushion ?? 0);
      flow.uPush.value = Math.min(1, push);
      flowTick(dt);
      face.glints(camera);
      skin.sync();
      for (let i = 0; i < 2; i++) {
        const b = boots[i],
          m = under[i];
        b.getWorldPosition(at);
        e.setFromQuaternion(b.getWorldQuaternion(turn), 'YXZ');
        const h = Math.max(0, at.y - this.floor);
        m.material.uniforms.k.value = Math.exp(-h * 9);
        m.position.set(at.x + Math.sin(e.y) * 0.02, this.floor + 0.004, at.z + Math.cos(e.y) * 0.02);
        m.rotation.y = e.y;
        const s = 1 + h * 1.6;
        m.scale.set(0.56 * s, 1, 0.64 * s);
      }
    },
  };
}
