// What the walker needs for later: four little ones who bring him his racks, with a cork in every barrel, and out of each rack a swing instead of rockets.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOUTH } from '../../../bullies-v2/walker/frame.js';
import { little, blend, hop, ride } from '../../kit/little.js';
import { change, hauled } from '../../kit/change.js';
const { sin, max, min, PI } = Math,
  clamp = (x) => max(0, min(1, x)),
  soft = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export { change };
// SIZE of a little one; LONG: from the beam to the board; OUT: how far from the middle of the rack the ropes hang; turn of each rack [x, y, z] from now on, right and left: neither is straight, and not even the same.
export const SIZE = 1.95,
  LONG = 4.7,
  OUT = 2.75,
  CROOKED = [
    [-0.1, 0.05, 0.13],
    [0.16, -0.06, -0.24],
  ];
const WOOD = '#a9683a',
  DARK = '#7c4926',
  ROPE = '#e6d3a4',
  CORK = '#cf9a5c',
  STEEL = '#8f8b86',
  SWING = 4,
  SCARS = 6;
export function helpers(m) {
  // All props are one skin on seven bones, so they cost one draw: four corks, two swings, and his two broken places. What is not there has no size.
  const pieces = [],
    add = (bone, x, c) => {
      x = x.index ? x.toNonIndexed() : x;
      const n = x.attributes.position.count,
        k = new T.Color(c).toArray(),
        o = new T.BufferGeometry();
      for (const a of ['position', 'normal']) o.setAttribute(a, x.attributes[a].clone());
      o.setAttribute(
        'color',
        new T.Float32BufferAttribute(
          Array.from({ length: n * 3 }, (_, i) => k[i % 3]),
          3,
        ),
      );
      o.setAttribute(
        'skinIndex',
        new T.Uint16BufferAttribute(
          Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : bone)),
          4,
        ),
      );
      o.setAttribute(
        'skinWeight',
        new T.Float32BufferAttribute(
          Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)),
          4,
        ),
      );
      pieces.push(o);
    };
  const box = (x, y, z, w, h, d) => new T.BoxGeometry(w, h, d).translate(x, y, z),
    rod = (r, l, x, y, z, side) => {
      const g = new T.CylinderGeometry(r, r, l, 8);
      if (side) g.rotateZ(PI / 2);
      return g.translate(x, y, z);
    };
  // A swing on its beam, which comes out of the rack along x and turns with it: the board hangs LONG below.
  for (const b of [SWING, SWING + 1])
    for (const [g, c] of [
      [box(0, -LONG - 0.09, 0, 1.75, 0.18, 1.05), WOOD],
      [box(-0.5, -LONG - 0.2, 0, 0.16, 0.1, 0.9), DARK],
      [box(0.5, -LONG - 0.2, 0, 0.16, 0.1, 0.9), DARK],
      ...[-0.7, 0.7].flatMap((x) => [
        [rod(0.055, LONG + 0.1, x, -LONG / 2, 0), ROPE],
        [rod(0.13, 0.2, x, -LONG + 0.06, 0), ROPE],
        [rod(0.27, 0.16, x, 0, 0, true), ROPE],
      ]),
      [rod(0.19, 3.4, -0.4, 0, 0, true), WOOD],
      [rod(0.27, 0.16, 1.25, 0, 0, true), DARK],
    ])
      add(b, g, c);
  for (let b = 0; b < 4; b++) {
    add(b, new T.CylinderGeometry(0.52, 0.45, 0.5, 10, 1, true).rotateX(PI / 2).translate(0, 0, MOUTH - 0.12), CORK);
    add(b, new T.CircleGeometry(0.52, 10).translate(0, 0, MOUTH + 0.13), WOOD);
  }
  // The bare brackets of model.js, without their cables and screws.
  for (const p of m.parts)
    if (p.node.startsWith('stump') && !/cable|strands|screw/.test(p.name)) {
      const n = m.nodes.find((x) => x.name === p.node);
      add(
        SCARS,
        p.geometry
          .clone()
          .applyMatrix4(
            new T.Matrix4().compose(
              new T.Vector3(...n.at),
              new T.Quaternion().setFromEuler(new T.Euler(...(n.turn ?? [0, 0, 0]))),
              new T.Vector3(1, 1, 1),
            ),
          ),
        p.kind === 'black' ? '#17161a' : STEEL,
      );
    }
  const props = new T.SkinnedMesh(
      mergeGeometries(pieces),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 }),
    ),
    bones = Array.from({ length: 7 }, () => {
      const b = new T.Bone();
      b.matrixAutoUpdate = false;
      props.add(b);
      return b;
    }),
    kids = little(4);
  props.bind(
    new T.Skeleton(
      bones,
      bones.map(() => new T.Matrix4()),
    ),
    new T.Matrix4(),
  );
  props.castShadow = props.receiveShadow = true;
  props.frustumCulled = false;
  props.visible = false;
  props.userData.stays = true;
  m.nodes.push({ name: 'swings', at: [0, 0, 0] });
  m.parts.push(
    { node: 'swings', mesh: kids, name: 'little ones' },
    { node: 'swings', mesh: props, name: 'corks and swings' },
  );
  return { kids, props };
}
// Right and left: they pull and push it out from beside his boots, throw it up, and stand there.
const WAYS = [
  {
    from: [-5.1, 1.3],
    to: [-4.7, 3.7],
    front: 2.5,
    back: 2.5,
    him: [-1, 0],
    size: SIZE,
    late: 0.1,
    home: [
      [-5.2, 4.3, 0.5],
      [-5.6, 1.6, 0.6],
    ],
  },
  {
    from: [5.1, 0.7],
    to: [4.7, 3.5],
    front: 2.5,
    back: 2.5,
    him: [1, 0],
    size: SIZE * 0.92,
    home: [
      [5.3, 4.2, -0.2],
      [6.0, 1.6, 0.1],
    ],
  },
];
export const hauls = (s) => WAYS.map((o) => hauled(s, o));
const NONE = new T.Matrix4().makeScale(1e-4, 1e-4, 1e-4).setPosition(0, 3, 0),
  M = new T.Matrix4(),
  v = new T.Vector3(),
  q = new T.Quaternion(),
  e = new T.Euler(),
  one = new T.Vector3(1, 1, 1),
  at = new T.Vector3();
// rack(i): the matrix of a rack in his own space, barrel(i) of a barrel. out: how far each swing has come out; a: [angle, speed -1..1] of each; head: his head's matrix as long as the broken places show.
export function hang(me, rack, barrel, out, a, head) {
  const B = me.props.skeleton.bones,
    set = (i, m) => {
      B[i].matrix.copy(m);
      B[i].matrixWorldNeedsUpdate = true;
    };
  me.props.visible = true;
  for (let i = 0; i < 4; i++) set(i, barrel(i));
  set(SCARS, head ?? NONE);
  return [0, 1].map((i) => {
    const k = out[i];
    v.set((OUT - 1.6 * (1 - k)) * (i ? 1 : -1), 0, 0).applyMatrix4(rack(i));
    if (i) q.setFromEuler(e.set(a[i][0], 0, 0, 'YXZ'));
    else q.setFromEuler(e.set(-a[i][0], PI, 0, 'YXZ'));
    set(SWING + i, k > 0.05 ? M.compose(v, q, one) : NONE);
    q.setFromEuler(e.set(a[i][0], 0, 0));
    return new T.Matrix4().compose(at.set(0, -LONG, 0).applyQuaternion(q).add(v), q, one);
  });
}
const place = new T.Vector3(),
  HOPON = 2.9;
// When the boards have come down, the two in front get on.
export function changing(kids, s, h, seats) {
  const list = h.flatMap((x) => x.kids);
  for (const i of [0, 1]) {
    const u = (s - HOPON - 0.1 * i) / 0.32;
    if (u <= 0) continue;
    const p = list[i * 2],
      m = seats[i];
    if (u >= 1) {
      list[i * 2] = { ...ride(0.5, 1), m, size: WAYS[i].size };
      continue;
    }
    place.setFromMatrixPosition(m);
    const g = blend(p, { ...hop(0.5), mood: 'squeezed' }, 0.99);
    list[i * 2] = {
      ...g,
      size: WAYS[i].size,
      x: p.x + (place.x - p.x) * u,
      z: p.z + (place.z - p.z) * u,
      y: place.y * u + 3.2 * u * (1 - u),
      yaw: p.yaw * (1 - u),
      sit: u,
    };
  }
  kids.show(...list);
}
// Two swing. Two wait: one goes along with his eyes, the other one cannot wait any longer.
export function helping(kids, p, seats, a) {
  const eye = sin(2 * PI * p),
    j = (p - 0.55) / 0.09;
  const wait = (i, z) => ({
    x: WAYS[i].home[1][0],
    z: z + 0.4,
    yaw: WAYS[i].home[1][2],
    size: WAYS[i].size,
    look: [0.2, 0.6 + 0.3 * a[i][0]],
    mood: 'open',
    mouth: 0.2,
  });
  kids.show(
    { ...ride(a[0][0] / 0.42, a[0][1]), m: seats[0], size: WAYS[0].size },
    { ...wait(0, 1.6), rx: 0.1 * eye, look: [0.3, 0.5 + 0.4 * eye] },
    { ...ride(a[1][0] / 0.42, a[1][1]), m: seats[1], size: WAYS[1].size },
    j > 0 && j < 3 ? { ...wait(1, 1.6), ...hop(j, 0.55), y: hop(j, 0.55).y * SIZE } : wait(1, 1.6),
  );
}
