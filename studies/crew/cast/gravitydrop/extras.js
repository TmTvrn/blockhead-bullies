// What is only there now and then: the nut that falls onto his tray (fidget), the little one and its fruit (helps).
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { ease, hop, mix } from '../../../../game/src/core/math.js';
import { lowPoint } from '../../kit/hull.js';
import { HALF } from './pose.js';
import { BACK, GIVE, LEVEL, PUT, TAKE } from './times.js';
import { V, thrown } from './tools.js';
const { PI, abs, sin } = Math;

const a = V(),
  b = V(),
  slot = new T.Object3D(); // only for the length of one call

// It lands on the crystal's shoulder, rides down with it, slides off.
export function putNut({ P, J, corners }) {
  const { nut, gemR } = J,
    { on, ny, no } = P.S;
  nut.visible = P.S.nut;
  if (!nut.visible) return;
  a.set(-0.3, 0.98, 0.16).applyQuaternion(gemR.quaternion).add(gemR.position);
  if (on === 0) {
    nut.position.set(a.x, a.y + 0.3 + ny, a.z);
    nut.rotation.set(ny * 0.7, 0, ny * 0.4);
  } else if (on === 1) {
    nut.position.set(a.x, a.y + ny, a.z);
    nut.rotation.set(1.2 + ny * 5, 0.3, 0.7 - ny * 3);
  } else {
    const [h, k] = thrown(no, 1.1, 7);
    nut.rotation.set(1.2 + (PI / 2 - 1.2) * k + (1 - k) * no * 14, 0.3, 0.7 * (1 - k));
    nut.position.set(mix(-4.3, -5.5, k), h - lowPoint(corners.nut, nut.quaternion), mix(2.2, 3.3, k));
    if (no < 0.2) nut.position.lerp(a, 1 - ease(no / 0.2));
  }
}

const LEFT = 2.5, // the little one stands here, or on the other side; so far in front of him
  RIGHT = -2.75,
  FAR = 2.95;
// This one? (no) That one? It hops up to the tray, leaning over the rim, whenever it takes or puts something.
function putLittleOne({ kid }, u, ask) {
  const go = ease((u - 1.22) / 0.6),
    back = ease((u - BACK - 0.42) / 0.8),
    x = mix(mix(LEFT, RIGHT, go), LEFT, back),
    runs = (u > 1.24 && u < 1.8) || (u > BACK + 0.44 && u < BACK + 1.2),
    cheer = beat(u, LEVEL, LEVEL + 0.1, BACK - 0.45, BACK - 0.3),
    reach = (at) => beat(u, at - 0.16, at, at + 0.12, at + 0.28),
    r0 = reach(TAKE) + reach(PUT),
    r1 = reach(GIVE) + reach(BACK + 0.12),
    asks = ask[0] + ask[1],
    face = mix(mix(1.05, -1.05, ease((u - 1.18) / 0.12)), 1.05, ease((u - BACK - 0.36) / 0.12));
  kid.position.set(
    x + 0.28 * r0 - 0.22 * r1,
    (runs ? 0.3 * abs(sin(u * 4.4 * PI)) : 0) + 0.24 * abs(sin(u * 12)) * cheer + 0.42 * r0 + 0.3 * r1 + 0.05,
    FAR + 0.9 * sin(PI * (go * (1 - back))) - 0.35 * (r0 + r1),
  );
  kid.position.x += 0.2 * asks;
  kid.position.y += 0.6 * asks;
  kid.position.z += 0.3 * ask[1] - 0.45 * ask[0];
  kid.rotation.set(
    0.12 * (r0 + r1) + 0.3 * asks,
    mix(face, 0.1, cheer) + 0.5 * ask[0] - 0.2 * ask[1],
    runs ? 0.14 * sin(u * 4.4 * PI) : 0,
  );
}
// Where fruit lies on a tray.
const PLACES = [V(-0.3, 0.57, 0.12), V(0.32, 0.57, 0.1), V(0.02, 0.57, -0.32), V(0.05, 0.57, 0.36)],
  onTray = ({ J }, i, place, out) => out.copy(PLACES[place]).applyMatrix4(J[HALF[i].tray].matrix),
  onHead = ({ J: { kid } }, out) => out.set(0, 1.27, 0).applyQuaternion(kid.quaternion).add(kid.position);
// The one that travels: from the left tray onto its head, onto the right tray, and all the way back.
function carry(him, u, out) {
  const left = (o) => onTray(him, 1, 3, o),
    right = (o) => onTray(him, 0, 3, o),
    head = (o) => onHead(him, o);
  let way = [TAKE, left, head];
  if (u >= PUT) way = [PUT, head, left];
  else if (u >= BACK) way = [BACK + 0.12, right, head];
  else if (u >= GIVE) way = [GIVE, head, right];
  const [since, from, to] = way;
  from(a);
  to(b);
  const k = ease((u - since) / 0.22);
  out.lerpVectors(a, b, k);
  out.y += 0.34 * hop(k);
}
export function putVisitor(him) {
  const { P, J, me } = him,
    { fruit } = me,
    u = P.S.helps;
  J.kid.visible = fruit.visible = u !== undefined;
  if (u === undefined) return;
  const ask = [beat(u, 0.04, 0.14, 0.18, 0.3), beat(u, 0.42, 0.52, 0.56, 0.68)];
  putLittleOne(J, u, ask);
  for (let n = 0; n < 4; n++) {
    if (n === 3) {
      carry(him, u, slot.position);
      slot.rotation.set(0.2, 1, 0.1);
    } else {
      if (n === 0) onTray(him, 0, 2, slot.position);
      else onTray(him, 1, n - 1, slot.position);
      slot.rotation.set(0.25 * n, n * 2, 0.2 - 0.2 * n);
    }
    if (n % 2) {
      slot.position.y += 0.26 * ask[n >> 1];
      slot.rotation.y += 0.6 * ask[n >> 1];
    }
    slot.updateMatrix();
    fruit.setMatrixAt(n, slot.matrix);
  }
  fruit.instanceMatrix.needsUpdate = true;
}
