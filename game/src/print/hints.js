// The seven moves as pictures, so nobody has to read. Each one bends Pip like a
// mood in actors/pip/moods.js does, brings its own props, and says from where it
// is best seen. They have to work at the size of a thumbnail.
import * as T from 'three';
import { ink, red, blue, gold, pink } from '../core/palette.js';

const { PI, cos, sin } = Math,
  white = 0xffffff,
  cream = 0xfff4df;
const both = (fn, ...r) => {
  fn(0, ...r);
  fn(1, ...r);
};
const mesh = (geo, color, x = 0, y = 0, z = 0) => {
  const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color, side: T.DoubleSide }));
  m.position.set(x, y, z);
  return m;
};
function rod(ax, ay, az, bx, by, bz, r, color) {
  const a = new T.Vector3(ax, ay, az),
    b = new T.Vector3(bx, by, bz),
    m = mesh(new T.CylinderGeometry(r, r, a.distanceTo(b), 8), color);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
  return m;
}
const flat = (points, color) => {
  const m = new T.Mesh(
    new T.ShapeGeometry(new T.Shape(points.map(([a, b]) => new T.Vector2(a, b)))),
    new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
  );
  // The print shop leaves anything called eyes unshaded.
  m.name = 'eyes';
  return m;
};
// Paper strokes in the plane of the picture: `yaw` is where that is seen from.
function stroke(x, y, z, turn, long = 0.42, color = white, yaw = 0) {
  const m = flat(
    [
      [-0.07, 0],
      [0, -long * 0.5],
      [0.07, 0],
      [0, long * 0.5],
    ],
    color,
  );
  m.position.set(x, y, z);
  m.rotation.set(0, yaw, turn, 'YXZ');
  return m;
}

export const HINTS = {
  jump: {
    yaw: 0.62,
    act(P, { boot1, mitt1, fingers }) {
      P.py = 0.62;
      P.lean = 0.12;
      P.hx = -0.22;
      P.sq = -0.07;
      P.bel = -0.75;
      P.baz = 0.7;
      P.bhook = -0.4;
      mitt1(0, 1, 0.5, 1.75, 0.3, -1.4, 0.1, 0.15);
      fingers(0, 1, 'fist');
      mitt1(1, 1, 0.72, 0.72, -0.3, 0.4, 0.2, 0.4);
      fingers(1, 1, 'fist');
      boot1(0, 1, 0.16, 0.86, 0.3, -0.25, 0.1);
      boot1(1, 1, 0.16, 0.42, -0.3, 0.95, 0.1);
    },
    props: () => [-0.55, 0, 0.55].map((x, i) => stroke(x, 0.1 - (i === 1 ? 0.1 : 0), -0.1, 0, 0.5, white, 0.62)),
  },
  // He stands on his own two hands and steps up from them.
  handup: {
    yaw: 0.3,
    lift: 0.1,
    act(P, { boot1, mitt1, fingers }) {
      P.py = 0.98;
      P.sq = 0.05;
      P.lean = 0.08;
      P.hx = 0.08;
      P.bel = 1.2;
      P.baz = 0.8;
      P.ms0 = P.ms1 = 1.45;
      both(mitt1, 1, 0.36, 0.4, 0.14, -0.1, 0, 0.1);
      both(fingers, 1, 'fist');
      boot1(0, 1, 0.34, 0.86, 0.14, 0, 0.1);
      boot1(1, 1, 0.34, 0.86, 0.1, 0, 0.1);
    },
    props: () => [-0.75, 0, 0.75].map((x, i) => stroke(x, -0.1 - (i === 1 ? 0.12 : 0), 0, 0, 0.55, i === 1 ? white : pink, 0.3)),
  },
  // Straight at whoever is looking.
  punch: {
    yaw: 0.34,
    lift: -0.04,
    act(P, { boot1, mitt1, fingers }) {
      P.lean = 0.5;
      P.py = -0.1;
      P.twist = 0.5;
      P.roll = -0.1;
      P.hx = -0.3;
      P.hy = -0.35;
      P.slope = -1;
      P.lid = 0.16;
      P.brow = 1.1;
      P.bel = 1;
      P.baz = -0.75;
      P.bhook = 0.35;
      mitt1(0, 1, 0.5, 0.72, 1.7, -0.1, 0.06, 0.12);
      fingers(0, 1, 'fist');
      P.ms0 = 1.75;
      mitt1(1, 1, 0.95, 0.95, -0.2, -0.35, 0.25, 0.3);
      fingers(1, 1, 'fist');
      boot1(0, 1, 0.2, 0, 0.36, -0.2, 0.15);
      boot1(1, 1, 0.22, 0.05, -0.5, 0.7, 0.4);
    },
    props: () => [],
  },
  grab: {
    yaw: 0.42,
    act(P, { boot1, mitt1, fingers }) {
      P.sq = 0.07;
      P.hx = -0.14;
      P.brow = 0.4;
      P.bel = 0.75;
      P.baz = 1.2;
      P.bhook = 0.8;
      both(mitt1, 1, 0.56, 1.78, 0.05, -0.1, 0, 1.2);
      both(fingers, 1, 'grip');
      boot1(0, 1, 0.26, 0, 0.1, 0, 0.4);
      boot1(1, 1, 0.26, 0, -0.06, 0, 0.4);
    },
    props() {
      const g = new T.Group();
      g.add(mesh(new T.BoxGeometry(1.02, 0.92, 0.92), gold));
      for (const d of [-1, 1]) {
        const eye = flat(
          [
            [-0.14 * d, -0.1],
            [0.14 * d, -0.06],
            [0.12 * d, 0.14],
          ],
          ink,
        );
        eye.position.set(d * 0.24, 0.1, 0.47);
        g.add(eye, mesh(new T.BoxGeometry(0.2, 0.34, 0.24), d > 0 ? red : blue, d * 0.3, -0.58, 0));
      }
      const mouth = flat(
        [
          [-0.13, -0.1],
          [-0.08, 0.1],
          [0.08, 0.1],
          [0.13, -0.1],
        ],
        ink,
      );
      mouth.position.set(0, -0.22, 0.47);
      g.add(mouth);
      g.position.set(0, 2.36, 0.05);
      g.rotation.set(0.1, 0.12, -0.1);
      return [g];
    },
  },
  // Between two posts, pulled back as far as his arms go.
  sling: {
    yaw: 1.15,
    lift: 0.14,
    act(P, { boot1, mitt1, fingers }) {
      P.pz = -0.72;
      P.lean = -0.32;
      P.hx = 0.26;
      P.slope = -0.7;
      P.lid = 0.16;
      P.brow = 1;
      P.bcoil = 0.6;
      P.baz = 0.8;
      both(mitt1, 1, 0.92, 0.86, 1.35, -0.1, 0, 0.6);
      both(fingers, 1, 'grip');
      boot1(0, 1, 0.2, 0, -0.42, -0.35, 0.1);
      boot1(1, 1, 0.2, 0, -0.62, -0.35, 0.1);
    },
    props: () =>
      [-1, 1].flatMap((d) => [
        mesh(new T.CylinderGeometry(0.13, 0.17, 1.75, 10), cream, d * 0.92, 0.86, 1.46),
        mesh(new T.SphereGeometry(0.2, 12, 8), pink, d * 0.92, 1.8, 1.46),
        rod(d * 0.9, 0.86, 1.3, d * 0.3, 0.74, -0.62, 0.05, pink),
      ]),
  },
  clap: {
    yaw: 0.12,
    lift: 0.06,
    act(P, { boot1, mitt1, fingers }) {
      P.lean = 0.06;
      P.hx = -0.06;
      P.brow = -0.4;
      P.bel = 1.2;
      P.baz = 0.9;
      P.py = 0.04;
      P.ms0 = P.ms1 = 1.5;
      both(mitt1, 1, 0.3, 0.4, 0.85, -1.2, 0.1, 1.45);
      both(fingers, 1, 'flat');
      boot1(0, 1, 0.3, 0, -0.1, 0, 0.3);
      boot1(1, 1, 0.3, 0, -0.16, 0, 0.3);
    },
    props: () =>
      Array.from({ length: 8 }, (_, i) => {
        const d = i < 4 ? 1 : -1,
          a = -0.75 + 0.42 * (i % 4);
        return stroke(d * (0.62 + 0.46 * cos(a)), 0.5 + 0.8 * sin(a), 1.1, d * (a - PI / 2), 0.44, i % 2 ? pink : white, 0.12);
      }),
  },
  bounce: {
    yaw: 0.5,
    act(P, { boot1, mitt1, fingers }) {
      P.py = 1.12;
      P.sq = -0.09;
      P.hx = -0.25;
      P.brow = -0.5;
      P.bel = -0.8;
      P.baz = 0.8;
      P.bhook = -0.3;
      both(mitt1, 1, 0.72, 1.85, 0.12, -1.1, 0.2, 0.4);
      both(fingers, 1, 'flat');
      boot1(0, 1, 0.17, 1.1, 0.05, 0.75, 0.1);
      boot1(1, 1, 0.17, 1.1, -0.05, 0.75, 0.1);
    },
    props() {
      const coil = Array.from({ length: 4 }, (_, i) => {
        const m = mesh(new T.TorusGeometry(0.34, 0.06, 6, 14), 0x44558f, 0, 0.14 + i * 0.15, 0);
        m.rotation.x = PI / 2 + 0.12 * (i % 2 ? 1 : -1);
        return m;
      });
      return [
        ...coil,
        mesh(new T.CylinderGeometry(0.6, 0.6, 0.13, 18), pink, 0, 0.74, 0),
        mesh(new T.CylinderGeometry(0.5, 0.56, 0.1, 18), ink, 0, 0.03, 0),
        ...[-1, 1].map((d) => stroke(d * 0.82, 1.1, 0, d * -0.45, 0.42, white, 0.5)),
      ];
    },
  },
};
