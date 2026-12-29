// Guzzler: a red ball with a big face, and the whole lower half of the ball is a hatch: his maw. All shells are barrels
// round ONE axle through his cheeks, so the jaws slide over and into the hull like visors. Closed, only one thick lip
// shows. He walks on two broad blue paddles.
// All hull joints have their origin on that axle (C over the floor), so a plate moves out simply by its position.
//
// Joints: all > body > back0..2, sideL/R, tail (on back1); body > jawU (brow and face) > cheekL/R, ringU, arm0 (stub of
// his lamp); body > jawD > ringD.
//   all > armL/R (upper arm), finL/R (paddle), lamp, wedge (the bolt that props him), chum0/1 (who ride later).
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { liquid, goo, sponge, Tube, clock } from '../../kit/stuff.js';
import { V } from '../../kit/acting/pieces.js';
import { FREE, SEAM, barrel, light, lining, onBoard, spot } from './plates.js';
import { marks } from './marks.js';
import { loose, facing, strap, stump } from '../../kit/broken.js';
const { PI, min, max } = Math;
export const C = 2.36,
  ARM = 1.6,
  FIN = 2.3,
  SHOULDER = [2.3, 0.86, 1.12],
  TIP = [3.0, 0, 1.0];
const A0 = [0, 3.3, 1.3];
export const STUB = 0.5;
const FACE = [0, 1.98, 2.25],
  TILT = 0.1;
// The paddle: outline [z, y] below its hinge, half thickness, and the corners it stands on.
const PAD = [
    [-0.3, -0.12],
    [0.3, -0.12],
    [0.84, -1.35],
    [0.84, -2.02],
    [0.58, -FIN],
    [-0.58, -FIN],
    [-0.84, -2.02],
    [-0.84, -1.35],
  ],
  PADX = 0.2;
export const TIPS = PAD.slice(2).flatMap(([z, y]) => [V(-PADX, y, z), V(PADX, y, z)]);
// Stations [x, half height] of the three shells, middle to cheek.
const HULL = [
    [0, 2.2],
    [1.06, 2.2],
    [1.78, 1.72],
    [2.2, 0.95],
  ],
  UP = [
    [0, 2.37],
    [1.12, 2.37],
    [1.88, 1.85],
    [2.34, 1.02],
  ],
  LOW = [
    [0, 1.98],
    [1.0, 1.98],
    [1.64, 1.53],
    [1.98, 0.9],
  ];
const both = (S) => [
    ...S.slice(1)
      .reverse()
      .map(([x, r]) => [-x, r]),
    ...S.slice(1),
  ],
  within = (S, d) => S.map(([x, r]) => [x - Math.sign(x) * d * 0.6, r - d]);
export const CORNERS = [
  ...[245, 260, 275, 290, 304].flatMap((a) => [-0.86, 0.86].map((x) => spot(x, 2.35, a))),
  ...[0, 25, 50, 75, 100, 130, 160, 190, 215, 240].flatMap((a) => [spot(1.06, 2.25, a), spot(-1.06, 2.25, a)]),
  ...Array.from({ length: 12 }, (_, i) => [
    spot(1.8, 1.75, i * 30),
    spot(-1.8, 1.75, i * 30),
    spot(2.5, 0.8, i * 30),
    spot(-2.5, 0.8, i * 30),
  ]).flat(),
];
// Along the lip: u -1..1 from cheek to cheek, `out` further out than the shell. [x, z, the way it faces]
function lip(S, u, out) {
  const s = Math.sign(u) || 1,
    P = S.map(([x, r]) => [x, r]).slice(0, 4),
    L = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])),
    all = L.reduce((a, b) => a + b);
  let d = Math.abs(u) * all,
    i = 0;
  while (i < 2 && d > L[i]) d -= L[i++];
  const k = d / L[i],
    dx = (P[i + 1][0] - P[i][0]) / L[i],
    dz = (P[i + 1][1] - P[i][1]) / L[i],
    n = [-dz, dx];
  return [s * (P[i][0] + dx * d + n[0] * out), P[i][1] + dz * d + n[1] * out, Math.atan2(s * n[0], n[1]), k];
}
const FLAT = (y) => at(0, y, 0, -PI / 2, 0, 0); // outline x, z becomes x, -y on the board
const band = (S, out, back, end) => {
  const side = (d) => {
    const l = [];
    for (const u of [0, 1, 2, 3].map((i) => i)) {
      const [x, r] = S[u],
        a = S[max(0, u - 1)],
        c = S[min(3, u + 1)],
        t = Math.hypot(c[0] - a[0], c[1] - a[1]),
        n = u ? [-(c[1] - a[1]) / t, (c[0] - a[0]) / t] : [0, 1];
      if (u) l.push([x + n[0] * d, r + n[1] * d]);
    }
    l.push([S[3][0] + d * 0.96, end]);
    return l;
  };
  const o = side(out),
    i = side(-back);
  return [...o, ...i.reverse(), ...i.reverse().map(([x, z]) => [-x, z]), ...o.reverse().map(([x, z]) => [-x, z])].map(
    ([x, z]) => [x, -z],
  );
};
// turned parts along +x
const ROLL = (m) => new T.Matrix4().makeRotationZ(-PI / 2).premultiply(new T.Matrix4().setPosition(...m));

export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent, p = [0, 0, 0], shade = name) => nodes.push({ name, parent, at: p, shade }),
    add = (n, kind, label, o) => {
      const p = b.take(n, kind, label, o);
      parts.push(p);
      return p;
    },
    own = (n, mesh, name) => {
      mesh.name = name;
      parts.push({ node: n, mesh, name });
      return mesh;
    };
  node('all');
  node('body', 'all', [0, C, 0], 'hull');
  for (let i = 0; i < 3; i++) node('back' + i, 'body', [0, 0, 0], 'hull');
  for (const n of 'LR') node('side' + n, 'body', [0, 0, 0], 'hull');
  node('den', 'body', [0, 0, 0], 'hull');
  node('jawD', 'body');
  node('ringD', 'jawD', [0, 0, 0], 'jawD');
  node('jawU', 'body');
  node('ringU', 'jawU', [0, 0, 0], 'jawU');
  for (const n of 'LR') node('cheek' + n, 'jawU', [0, 0, 0], 'jawU');
  node('tail', 'back1', [0, 0.15, -2.95]);
  node('arm0', 'jawU', A0);
  node('lamp', 'all', [A0[0], C + A0[1] + STUB, A0[2]]);
  node('wedge', 'all', [0, 1.4, 2.0]);
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    node('arm' + n, 'all', [s * 2.3, 3.2, 1.1]);
    node('fin' + n, 'all', [s * 3.2, 2.2, 1.1]);
  }
  node('chum0', 'all', [-0.5, 1.2, 1]);
  node('chum1', 'all', [0.55, 1.2, 1]);

  // ---- the hull behind: three plates down the back, a belly on two blue feet, two sides
  const H = both(HULL),
    sides = [
      [0, 1, 'R'],
      [4, 3, 'L'],
    ],
    ANG = [103, 127, 152, 177, 202, 227, 252, 277, 302];
  [
    [0, 3],
    [2, 5],
    [4, 7],
  ].forEach(([f, t], i) => {
    barrel(b, H, ANG.slice(f, t), 2, 0.15);
    add('back' + i, 'red', 'plate');
  });
  barrel(b, H, ANG.slice(6), 2, 0.15);
  add('body', 'red', 'belly');
  for (const s of [-1, 1])
    for (let k = 0; k < 4; k++) {
      const a = [244, 259, 274, 289, 304];
      b.block(
        [a[k], a[k + 1]].flatMap((q) => [2.12, 2.36].flatMap((r) => [-0.27, 0.27].map((x) => spot(s * 0.8 + x, r, q)))),
        { bevel: 0.03 },
      );
    }
  add('body', 'blue', 'runners');
  for (const [o, m, n] of sides) {
    const s = n === 'L' ? 1 : -1;
    barrel(b, H, ANG, m, 0.15);
    barrel(b, H, ANG, o, 0.13, s > 0 ? { right: FREE } : { left: FREE });
    b.turned(
      [
        [0.98, -0.12],
        [0.98, 0, 1],
        [0.94, 0.04, 1],
        [0.8, 0.05],
      ],
      24,
      { at: s > 0 ? ROLL([2.14, 0, 0]) : ROLL([2.14, 0, 0]).premultiply(new T.Matrix4().makeRotationY(PI)) },
    );
    add('side' + n, 'red', 'side');
    const M = s > 0 ? ROLL([2.17, 0, 0]) : ROLL([2.17, 0, 0]).premultiply(new T.Matrix4().makeRotationY(PI)),
      axis = [
        [0, 0, 0],
        [1, 0, 0],
      ];
    b.turned(
      [
        [0.6, 0],
        [0.84, 0.0, 1],
        [0.86, 0.06, 1],
        [0.8, 0.13, 1],
        [0.64, 0.13, 1],
        [0.6, 0.06],
      ],
      26,
      { at: M },
    );
    add('side' + n, 'red', 'rim', { axis });
    b.turned(
      [
        [0.62, 0.0],
        [0.6, 0.06],
        [0.44, 0.1, 0.5],
        [0, 0.1],
      ],
      24,
      { at: M },
    );
    add('side' + n, 'blue', 'cap');
  }
  // The steel axle that both jaws hang on; it shows when his cheeks go out.
  for (const [f, t, n] of [
    [-2.4, -1.72, 'R'],
    [1.72, 2.4, 'L'],
  ]) {
    b.turned(
      [
        [0, f],
        [0.2, f, 1],
        [0.2, t, 1],
        [0, t],
      ],
      14,
      { at: ROLL([0, 0, 0]) },
    );
    add('side' + n, 'steel', 'axle', {
      axis: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    });
  }
  // Tail: a red cone and one thick blue rudder on a hinge.
  b.block(
    [
      ...circle(0.95, 8, 0, 0.12, PI / 8).map(([x, y]) => [x, y, -1.9]),
      ...circle(0.42, 8, 0, 0.15, PI / 8).map(([x, y]) => [x, y, -2.72]),
    ],
    { bevel: 0.06 },
  );
  add('back1', 'red', 'tail cone');
  parts.push(...pin('back1', { from: [0, -0.35, -2.95], to: [0, 0.65, -2.95], r: 0.11, caps: 0.2, kind: 'brass' }));
  b.block(
    [
      [-0.16, -0.36, -0.02],
      [0.16, -0.36, -0.02],
      [-0.16, 0.36, -0.02],
      [0.16, 0.36, -0.02],
      [-0.17, -0.8, -0.85],
      [0.17, -0.8, -0.85],
      [-0.17, 0.8, -0.85],
      [0.17, 0.8, -0.85],
      [-0.15, -0.6, -1.12],
      [0.15, -0.6, -1.12],
      [-0.15, 0.6, -1.12],
      [0.15, 0.6, -1.12],
    ],
    { bevel: 0.06, band: 0.09 },
  );
  add('tail', 'blue', 'rudder');

  // ---- the brow: five plates and the block that carries his face
  const W = both(UP),
    UA = [6, 26, 46, 66, 86, 105];
  barrel(b, W, UA, 2, 0.15);
  b.block(
    [
      [-1.44, 0.55, 2.32],
      [1.44, 0.55, 2.32],
      [-1.44, 3.36, 2.04],
      [1.44, 3.36, 2.04],
      [-1.28, 3.2, 0.72],
      [1.28, 3.2, 0.72],
      [-1.354, 0.55, 1.6],
      [1.354, 0.55, 1.6],
      [-1.228, 1.9, 0.42],
      [1.228, 1.9, 0.42],
    ],
    { bevel: 0.07, band: 0.11 },
  );
  add('jawU', 'red', 'brow');
  for (const [o, m, n] of sides) {
    const s = n === 'L' ? 1 : -1;
    barrel(b, W, UA, m, 0.14);
    barrel(b, W, UA, o, 0.12, s > 0 ? { right: FREE } : { left: FREE });
    add('cheek' + n, 'red', 'cheek');
    // The arm from the lip to the axle, with an eye round it.
    b.box(s * 2.45, 0.02, 0.62, 0.16, 0.36, 0.9, { bevel: 0.04 });
    const M = s > 0 ? ROLL([2.36, 0, 0]) : ROLL([2.36, 0, 0]).premultiply(new T.Matrix4().makeRotationY(PI));
    b.turned(
      [
        [0.2, 0.0],
        [0.44, 0.0, 1],
        [0.46, 0.04, 1],
        [0.46, 0.15, 1],
        [0.41, 0.2, 1],
        [0.26, 0.2],
        [0.24, 0.27, 1],
        [0.15, 0.33],
        [0, 0.35],
      ],
      20,
      { at: M },
    );
    add('cheek' + n, 'brass', 'jaw arm', {
      axis: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    });
    // Shoulder of the fin: a black cup on the cheek.
    const q = V(s * 0.93, 0.28, 0.24).normalize(),
      S = V(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]),
      Q = new T.Matrix4().compose(
        S.clone().addScaledVector(q, -0.36),
        new T.Quaternion().setFromUnitVectors(V(0, 1, 0), q),
        V(1, 1, 1),
      );
    b.turned(
      [
        [0.5, -0.08],
        [0.5, 0.1, 1],
        [0.45, 0.17, 1],
        [0.32, 0.2, 1],
        [0.27, 0.12],
      ],
      18,
      { at: Q },
    );
    add('cheek' + n, 'black', 'shoulder cup');
  }
  const Fm = at(...FACE, -TILT, 0, 0),
    f = [1.34, 1.34, 0.24];
  b.plate(
    [
      [-f[0] + f[2], -f[1]],
      [f[0] - f[2], -f[1]],
      [f[0], -f[1] + f[2]],
      [f[0], f[1] - f[2]],
      [f[0] - f[2], f[1]],
      [-f[0] + f[2], f[1]],
      [-f[0], f[1] - f[2]],
      [-f[0], -f[1] + f[2]],
    ],
    -0.14,
    0.08,
    { at: Fm, bevel: 0.055, band: 0.09 },
  );
  add('jawU', 'yellow', 'face plate');
  const onFace = (x, y, z = 0.08) => V(x, y, z).applyMatrix4(Fm).toArray(),
    out = V(0, 0, 1).transformDirection(Fm).toArray();
  [
    [-1.1, 1.1],
    [1.1, 1.1],
    [-1.1, -1.1],
    [1.1, -1.1],
  ].forEach(([x, y], i) => parts.push(...screw('jawU', { at: onFace(x, y), out, r: 0.1, spin: 0.4 + i * 1.1, n: 14 })));
  node('mask', 'jawU', FACE, 'jawU');
  nodes.at(-1).turn = [-TILT, 0, 0];
  const face = makeFace('walker', { node: 'jawU', size: 2.62 });
  parts.push(...face.parts); // on the joint of the plate: at the burst they fly together
  face.mesh.rotation.x = -TILT;
  face.mesh.position
    .set(0, -0.02, 0.083)
    .applyEuler(face.mesh.rotation)
    .add(new T.Vector3(...FACE));
  for (const s of [-1, 1])
    for (const [y, z] of [
      [0.95, 1.9],
      [2.9, 1.5],
    ])
      parts.push(
        ...rivet('jawU', { at: [s * (y > 2 ? 1.36 : 1.41), y, z], out: [s, 0.05, 0], r: 0.075, n: 9, gap: false }),
      );

  // ---- the lower jaw slides up into the hull
  const D = both(LOW),
    DA = [-6, -25, -44, -63, -82].reverse();
  for (const [i, l, r] of [
    [0, FREE, SEAM],
    [1, SEAM, SEAM],
    [2, SEAM, SEAM],
    [3, SEAM, SEAM],
    [4, SEAM, FREE],
  ])
    barrel(b, D, DA, i, 0.13, { left: l, right: r });
  add('jawD', 'red', 'jaw');

  // ---- the hatch: one thick red lip above; a steel rim below with three blunt blocks, inside him while he keeps his
  // mouth shut. Both hang on the brass latches at the corners of his mouth. They come off; the mouth stays.
  b.plate(band(UP, 0.17, 0.12, 1.12), -0.38, 0.32, { at: FLAT(0), bevel: 0.065, band: 0.09 });
  add('ringU', 'red', 'lip');
  b.plate(band(LOW, 0.1, 0.16, 0.95), -0.36, -0.02, { at: FLAT(0), bevel: 0.05, band: 0.07 });
  for (const u of [-0.46, 0, 0.46]) {
    const [x, z, a] = lip(LOW, u, -0.05);
    b.box(0, 0.12, 0, 0.62, 0.42, 0.24, { at: at(x, 0, z, 0, a, 0), bevel: 0.05 });
  }
  add('ringD', 'steel', 'rim');
  for (const s of [-1, 1]) {
    b.box(s * 2.53, 0.0, 1.02, 0.24, 0.6, 0.5, { bevel: 0.05 });
    add('ringU', 'brass', 'latch');
    parts.push(...screw('ringU', { at: [s * 2.65, 0, 1.02], out: [s, 0, 0], r: 0.15, n: 14, spin: s }));
  }

  // ---- inside: black iron, and a whirlpool where his throat should be
  onBoard(b, lining(within(both(UP), 0.17), UA));
  b.turned(
    [
      [0.62, A0[1] - 0.12],
      [0.62, A0[1] + 0.02, 1],
      [0.54, A0[1] + 0.1, 1],
      [0.3, A0[1] + 0.1],
      [0.24, A0[1] + 0.02],
    ],
    8,
    { at: at(0, 0, A0[2], 0, 0, 0) },
  );
  add('jawU', 'black', 'palate');
  onBoard(b, lining(within(both(LOW), 0.15), DA));
  add('jawD', 'black', 'gum');
  onBoard(b, lining(within(H, 0.17), ANG));
  add('den', 'black', 'cavity');
  const flow = { uTurn: { value: 0 }, uPull: { value: 0 }, uHot: { value: 0 }, uClean: { value: 0 } },
    throat = new T.Mesh(
      new T.LatheGeometry(
        [
          [1.72, 0.55],
          [1.5, 0.1],
          [1.12, -0.45],
          [0.66, -0.95],
          [0.3, -1.35],
          [0, -1.5],
        ]
          .reverse()
          .map((p) => new T.Vector2(...p)),
        36,
      ).rotateX(PI / 2),
      new T.MeshStandardMaterial({ color: '#fff', roughness: 0.18, side: T.DoubleSide }),
    );
  throat.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, flow);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform float uTurn,uPull,uHot,uClean;vec3 gG;')
      .replace(
        '#include <map_fragment>',
        `{float r=length(vP.xy),a=atan(vP.y,vP.x),d=clamp((vP.z+1.5)/2.,0.,1.);float w=a*3.+log(r+.12)*(3.2+uPull*1.6)+uTurn,s=sin(w)*.5+.5,f=sin(w*2.+sin(r*9.+uTurn*.4)*1.3)*.5+.5;
    float foam=smoothstep(.86,.97,s*.7+f*.35);vec3 c=mix(vec3(.02,.09,.005),vec3(.22,.62,.02),s*.75+f*.25);c=mix(c,vec3(.75,.95,.45),foam*(.35+.65*uPull));c=mix(c,vec3(.035,.032,.036)*(1.+2.*smoothstep(.93,1.,abs(sin(d*9.)))),uClean);c*=.12+.88*smoothstep(0.,.85,d);diffuseColor.rgb=c;gG=c*(.10+.35*uPull)*smoothstep(0.,.7,d)*(1.-uClean)+vec3(1.6,.75,.12)*uHot*(.25+.75*s)*(1.1-d);}`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gG;');
  };
  throat.position.y = -0.1;
  own('body', throat, 'throat');
  const g = new T.LatheGeometry(
      [
        [0, -1.72],
        [1.0, -1.72],
        [1.72, -0.95],
        [1.72, 0.95],
        [1.0, 1.72],
        [0, 1.72],
      ].map((p) => new T.Vector2(...p)),
      28,
    ).rotateZ(-PI / 2),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) P.setZ(i, min(P.getZ(i), 1.12));
  const gut = own('body', liquid(g, { foam: 1, glow: 0.16 }), 'slime');
  gut.set(0.12);

  // ---- light behind the plates
  const glow = {
    hull: own('body', light(lining(within(H, 0.13), ANG, 1)), 'hull light'),
    jaw: own('jawU', light(lining(within(both(UP), 0.13), UA, 1)), 'brow light'),
  };
  glow.jaw.material = glow.hull.material;

  // ---- his lamp: a short thick stub on his crown, and one six-sided lantern like walker's eyes that sits on it
  // (origin where it sits)
  b.turned(
    [
      [0, -0.2],
      [0.27, -0.1],
      [0.27, STUB - 0.06, 1],
      [0.21, STUB, 1],
      [0, STUB],
    ],
    12,
  );
  add('arm0', 'blue', 'stub', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  const hexes = (r, z) => circle(r, 6, 0, 0.56, PI / 6).map(([x, y]) => [x, y, z]);
  b.block([...hexes(0.44, -0.46), ...hexes(0.6, -0.24), ...hexes(0.6, 0.34)], { bevel: 0.06, band: 0.08 });
  add('lamp', 'red', 'lantern');
  b.turned(
    [
      [0.34, 0.33],
      [0.5, 0.33],
      [0.5, 0.4, 1],
      [0.43, 0.46, 1],
      [0.35, 0.4],
    ],
    18,
    { at: at(0, 0.56, 0, PI / 2, 0, 0) },
  );
  add('lamp', 'brass', 'bezel', {
    axis: [
      [0, 0.56, 0],
      [0, 0, 1],
    ],
  });
  const bulb = own(
    'lamp',
    light(
      new T.SphereGeometry(0.37, 18, 10, 0, 2 * PI, 0, PI / 2)
        .rotateX(PI / 2)
        .scale(1, 1, 0.45)
        .translate(0, 0.56, 0.34),
    ),
    'bulb',
  );

  // ---- arms on his cheeks: ball, upper arm, hinge, paddle
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    b.turned(
      [
        [0, -0.3],
        [0.2, -0.22],
        [0.3, 0],
        [0.2, 0.22],
        [0, 0.3],
      ],
      14,
    );
    b.turned(
      [
        [0.13, 0.2],
        [0.13, 0.5],
      ],
      12,
    );
    add('arm' + n, 'steel', 'ball', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    b.block(
      [
        [0.34, 0.3],
        [1.3, 0.24],
      ]
        .flatMap(([y, w]) =>
          [-1, 1].flatMap((x) => [
            [x * w, y, -w * 1.25],
            [x * w, y, w * 1.25],
          ]),
        )
        .concat([
          [-0.36, 0.72, -0.42],
          [0.36, 0.72, -0.42],
          [-0.36, 0.72, 0.42],
          [0.36, 0.72, 0.42],
        ]),
      { bevel: 0.05, wear: 0.6 },
    );
    for (const z of [-0.2, 0.2]) b.box(0, ARM - 0.12, z, 0.3, 0.56, 0.13, { bevel: 0.03 });
    add('arm' + n, 'blue', 'upper arm');
    parts.push(...screw('arm' + n, { at: [s * 0.35, 0.72, 0], out: [s, 0, 0], r: 0.13, n: 12, gap: false }));
    parts.push(...pin('arm' + n, { from: [0, ARM, -0.3], to: [0, ARM, 0.3], r: 0.08, caps: 0.14, bare: true, n: 12 }));
    // Two plates and a black sole: a boot you can also wave with.
    const F = new T.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)),
      Y = 1.72,
      cutY = PAD.map(([z, y]) => [z, max(y, -Y)]);
    b.plate([...cutY.slice(0, 3), [0.84, -Y], [-0.84, -Y], cutY[7]], -PADX, PADX, { at: F, bevel: 0.06, band: 0.09 });
    b.plate(
      [
        [0.3, -0.5],
        [0.58, -1.2],
        [0.58, -1.5],
        [-0.58, -1.5],
        [-0.58, -1.2],
        [-0.3, -0.5],
      ],
      -PADX - 0.07,
      PADX + 0.07,
      { at: F, bevel: 0.04 },
    );
    b.turned(
      [
        [0.08, -0.13],
        [0.3, -0.13, 1],
        [0.3, 0.13, 1],
        [0.08, 0.13],
      ],
      14,
      { at: at(0, 0, 0, PI / 2, 0, 0) },
    );
    add('fin' + n, 'blue', 'paddle');
    b.plate(
      [
        [0.84, -Y - 0.02],
        [0.84, -2.02],
        [0.58, -FIN],
        [-0.58, -FIN],
        [-0.84, -2.02],
        [-0.84, -Y - 0.02],
      ],
      -PADX,
      PADX,
      { at: F, bevel: 0.05 },
    );
    add('fin' + n, 'black', 'sole');
  }

  // ---- what gets stuck in him: a bolt as long as he is hungry
  b.turned(
    [
      [0.21, -0.95],
      [0.21, 0.85],
    ],
    14,
  );
  for (let i = 0; i < 6; i++)
    b.turned(
      [
        [0.21, -0.86 + i * 0.12],
        [0.25, -0.83 + i * 0.12, 0.6],
        [0.21, -0.8 + i * 0.12],
      ],
      14,
    );
  add('wedge', 'steel', 'bolt', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  const hex = (r, y) => circle(r, 6).map(([x, z]) => [x, y, z]);
  b.block([...hex(0.46, 0.78), ...hex(0.46, 1.12)], { bevel: 0.05 });
  b.block([...hex(0.42, -0.72), ...hex(0.42, -0.98)], { bevel: 0.05 });
  add('wedge', 'steel', 'bolt head');
  // Two little sponges who will ride in him one day.
  const chums = [0, 1].map((i) => {
    const m = own(
        'chum' + i,
        sponge(new T.BoxGeometry(0.8, 0.84, 0.6, 3, 3, 3), { color: i ? '#f0a02c' : '#f2c531' }),
        'chum',
      ),
      e = new T.InstancedMesh(
        new T.SphereGeometry(0.075, 10, 8),
        new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.15 }),
        2,
      );
    [-1, 1].forEach((s, k) => e.setMatrixAt(k, new T.Matrix4().setPosition(s * 0.16, 0.1, 0.27)));
    m.add(e);
    const q = m.geometry.attributes.position;
    for (let k = 0; k < q.count; k++) {
      const v = V().fromBufferAttribute(q, k),
        r = v.length();
      v.multiplyScalar(0.72 + 0.28 * (0.5 / r));
      q.setXYZ(k, v.x, v.y, v.z);
    }
    m.geometry.computeVertexNormals();
    return m;
  });

  // ---- slime that flies: drops, and the great gush
  const slime = goo({ glow: 0.2 }),
    blobs = own(
      'all',
      new T.InstancedMesh(
        new T.SphereGeometry(1, 12, 9),
        new T.MeshPhysicalMaterial({
          color: '#58c40c',
          roughness: 0.12,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          emissive: '#2f7a04',
          emissiveIntensity: 0.35,
        }),
        34,
      ),
      'blobs',
    );
  blobs.frustumCulled = false;
  blobs.castShadow = true;
  const jet = new Tube(22, 0.6, slime, 14);
  own('all', jet.mesh, 'gush');
  jet.mesh.visible = false;
  for (const p of parts) {
    const e = p.geometry?.attributes.edge?.array;
    if (e) for (let i = 0; i < e.length; i++) e[i] *= 0.95;
  } // edges worn like saw, bomb and walker
  for (const p of parts)
    // goes out instead of flying when he bursts, see kit/burst.js
    if (['throat', 'slime', 'hull light', 'brow light', 'blobs', 'gush'].includes(p.name)) p.mesh.userData.stays = true;
  // The lip was held by one latch on each cheek: they are still here, bent open, with a screw on its way out.
  for (const s of [-1, 1])
    stump(
      { nodes, parts },
      { after: 'ringU', parent: 'jawU', name: 'stump lip' + s, at: [s * 2.36, 0, 1.02], turn: facing([s, 0, 0.25]) },
      (b, take) => {
        strap(
          b,
          [
            [-0.05, -0.2],
            [0.3, -0.22],
            [0.62, 0.02],
            [0.66, 0.36],
          ],
          0.42,
          0.09,
          { x: 0.1, tear: 0.08 },
        );
        take('steel', 'bent latch');
        loose(b, at(-0.26, 0.05, 0.05, 0.35, 0, 0.3), 0.13);
        take('steel', 'loose screw');
      },
    );
  // In front, under his chin, the last bite of the red lip itself, folded down, and the clip that let go.
  {
    const [x, z, a] = lip(UP, 0.2, 0.05);
    stump(
      { nodes, parts },
      {
        after: 'ringU',
        parent: 'jawU',
        name: 'stump chin',
        at: [x, 0.02, z],
        turn: facing([Math.sin(a), 0, Math.cos(a)]),
      },
      (b, take) => {
        strap(
          b,
          [
            [-0.12, -0.12],
            [0.16, -0.1],
            [0.3, 0.14],
            [0.2, 0.52],
          ],
          0.62,
          0.12,
          { x: 0.35, tear: 0.16 },
        );
        take('red', 'rag of the lip');
        strap(
          b,
          [
            [-0.1, -0.1],
            [0.3, -0.12],
            [0.52, -0.42],
          ],
          0.3,
          0.09,
          { x: -0.55, tear: 0.08 },
        );
        strap(
          b,
          [
            [-0.1, -0.1],
            [0.42, -0.06],
            [0.58, 0.2],
          ],
          0.3,
          0.09,
          { x: 1.25 },
        );
        take('steel', 'bent clips');
      },
    );
  }
  return {
    nodes,
    parts,
    face,
    glow,
    gut,
    bulb,
    flow,
    throat,
    blobs,
    jet,
    chums,
    clock,
    marks: marks(nodes, parts),
    core: { node: 'mask', at: [0, 0, 0.08], r: 1.34 },
    mounts: [-1, 1].map((s) => ({ node: 'ringU', at: [s * 2.65, 0, 1.02], r: 0.36 })),
    sockets: [
      { fx: 'lamp', node: 'lamp', live: 'lamp', o: { at: [0, 0.56, 0.42], r: 0.36, lens: false } },
      {
        fx: 'beam',
        node: 'lamp',
        live: 'beam',
        o: { at: [0, 0.56, 0.4], dir: [0, -0.42, 1], r: 0.32, wide: 0.24, long: 8 },
      },
      { fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 3.9, 1.2], r: 1.7, size: 0.36 } },
      { fx: 'steam', node: 'body', live: 'steam', o: { at: [0, 0, 2.3], dir: [0, 0.6, 1], r: 0.35 } },
    ],
  };
}
