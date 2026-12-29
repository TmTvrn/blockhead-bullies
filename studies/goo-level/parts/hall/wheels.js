// Wheels on the walls and in the machine town, turning.
import * as T from 'three';
import { LAST } from './cells.js';
import { Mass } from './kit.js';
import { VIOLET, LILAC, BRASS } from './colors.js';
import { matrix, wall, BAY } from './places.js';
import { makeSeen } from '../../view/engine/seen.js';

const { PI, atan2 } = Math;
const REACH = 8; // metres from the middle to the teeth, for size 1

export function turningWheels(ctx, group, material) {
  const wheels = wheelPlaces();
  const mesh = new T.InstancedMesh(gear().take(), material, wheels.length);
  mesh.frustumCulled = false;
  mesh.renderOrder = LAST;
  const seen = makeSeen();
  group.add(mesh);
  const o = new T.Object3D();
  const calm = ctx.calm ? 0.25 : 1;
  return (t) => {
    let n = 0;
    seen.look(ctx.camera);
    for (const w of wheels) {
      if (!seen.ball(w.x, w.y, w.z, w.k * REACH + 2)) continue; // 2 m more: the camera may still move in this picture
      o.position.set(w.x, w.y, w.z);
      o.rotation.set(0, w.yaw, 0);
      o.rotateZ(t * w.v * calm);
      o.scale.setScalar(w.k);
      o.updateMatrix();
      mesh.setMatrixAt(n++, o.matrix);
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
  };
}

// Two in every tenth bay of the wall, three in the machine town. k: size, v: how fast it turns.
function wheelPlaces() {
  const wheels = [];
  for (let i = 5; i < 50; i += 10) {
    const s = i * BAY + BAY / 2;
    const [x, z, nx, nz] = wall(s, 2.6);
    for (const [y, k, v] of [
      [62, 1, 0.16],
      [35, 0.62, -0.26],
    ])
      wheels.push({ x, y, z, yaw: atan2(nx, nz), k, v });
  }
  wheels.push(
    { x: 64, y: 34, z: -30.6, yaw: 0, k: 1.35, v: 0.1 },
    { x: 76, y: 38, z: -17.2, yaw: 0, k: 0.5, v: -0.3 },
    { x: 95.3, y: 40, z: -42, yaw: -PI / 2, k: 0.6, v: 0.22 },
  );
  return wheels;
}

function gear() {
  const g = new Mass(true);
  g.at(matrix(0, 0, 0, 0, PI / 2));
  g.ink(BRASS, 0, 0.05).drum(
    [
      [5.2, -0.7],
      [6.6, -0.7],
      [6.6, 0.7],
      [5.2, 0.7],
      [5.2, -0.7],
    ],
    48,
  );
  g.ink(VIOLET).drum(
    [
      [0, -1],
      [1.5, -1],
      [1.7, 1],
      [0.9, 1.6],
      [0, 1.6],
    ],
    24,
  );
  for (let i = 0; i < 8; i++) {
    g.at(matrix(0, 0, 0, 0, 0, (i / 8) * 2 * PI));
    g.ink(LILAC).box(0, 3.4, 0, 0.8, 4.4, 0.7, 0.15);
  }
  for (let i = 0; i < 20; i++) {
    g.at(matrix(0, 0, 0, 0, 0, (i / 20) * 2 * PI));
    g.ink(BRASS).box(0, 7, 0, 1.15, 1.4, 1.2, 0.2);
  }
  return g;
}
