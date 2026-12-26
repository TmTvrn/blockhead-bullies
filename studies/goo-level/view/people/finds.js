// The things one finds: beads (glossy marbles with a swirl, one draw for all) and the little sponge fellows, each with a shape, a hat and a habit of his own.
// A fellow waits, peeks or bounces against his jar; hidden, he knocks on his glass now and then or squeaks like a rubber toy, and hops as he does (call), and a spark rises over his place.
// Freed he squeaks and jumps for joy, then the latest five run in the hero's own footsteps, the rest sit on the rim of the chute. On the way with him:
//   the newest rides on the hero's head for a while, and one of them again after every checkpoint · the last one is always late and falls on his nose
//   they do what he does: box when he boxes, clap when he claps, hold their heads when he is hurt, cheer when a bully is beaten
//   when he stands still they climb on each other beside him; when he walks on, the tower comes down        at the goal they are the crowd: they hop and clap
// The golden ones: with every 100th bead (GOLD, four in all) a bead as big as he is falls down beside the hero, bounces, opens its eyes and has a party hat. It runs along like the others, and
// at the goal every golden one throws confetti, one after the other: more beads, more party. They exist only here and follow from L.beads alone, so nothing has to be saved. folk.gold = how many.
// Nobody stands between him and the camera: whoever would, steps to his side (aside), or ducks where there is no floor.
// Bodies are instanced, one draw a shape; eyes, lids, hats, boots and arms of all of them are two draws together (crowd).
// Reads L.friends: { x y z yaw jar free t, captive, hop, away: true = not drawn }. Everything is instanced. Also starts the checkpoints (things/little.js).
// folk.runs(i): little one i runs with him just now. folk.who(i), folk.total: the friends of the level, then the golden ones. folk.looks(i) = { body, hat }.   L.band = { x, z, yaw, y } may move the crowd at the goal.
import { floorAt } from '../../../../game/src/game/course/solids.js';
import { Mass } from '../../parts/hall/kit.js';
import { makeChecks } from '../../parts/shared/jar.js';
const { sin, cos, PI, hypot, min, max, abs, atan2, exp, floor, sqrt } = Math,
  FOLLOW = 5,
  GOLD = 4,
  PARTY = 2,
  clamp = (x, a, b) => min(b, max(a, x));
const rnd = (n) => {
    const v = sin(n * 91.713 + 7.31) * 43758.5453;
    return v - floor(v);
  },
  hash = (s) => {
    let h = 7;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
    return h;
  };

export default function (ctx) {
  const { T, L, scene, shape: K, mats, calm } = ctx,
    beads = marbles(ctx),
    folk = fellows(ctx),
    checks = makeChecks(ctx);
  void K;
  void T;
  void scene;
  void mats;
  void calm;
  void L;
  return {
    folk,
    get gold() {
      return folk.gold;
    },
    tick(dt, t) {
      beads.tick(dt, t);
      folk.tick(dt, t);
      checks.tick(dt, t);
    },
  };
}

// ---- beads: a quad each, on which the shader draws a round glass marble. They bob, lean towards him when he is near, and shoot into him when he takes them.
function marbles(ctx) {
  const { T, L, scene } = ctx,
    n = L.gems.length,
    q = new T.PlaneGeometry(2, 2),
    g = new T.InstancedBufferGeometry();
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  const spot = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4),
    look = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  spot.setUsage(T.DynamicDrawUsage);
  g.setAttribute('spot', spot);
  g.setAttribute('look', look);
  const m = new T.ShaderMaterial({
      name: 'beads',
      uniforms: {
        uTime: { value: 0 },
        fogDensity: { value: 0 },
        uFog: { value: new T.Color() },
        uKey: { value: new T.Color('#fff') },
      },
      vertexShader: `attribute vec4 spot;attribute vec2 look;varying vec2 q,vL;varying float vD;varying vec3 vR;void main(){q=position.xy*1.25;vL=look;vec4 v=viewMatrix*vec4(spot.xyz,1.);vD=-v.z;v.xy+=q*spot.w*smoothstep(3.,6.,vD)*(1.-smoothstep(58.,74.,vD));vR=vec3(viewMatrix[1].x,viewMatrix[1].y,viewMatrix[1].z);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 q,vL;varying float vD;varying vec3 vR;uniform float uTime,fogDensity;uniform vec3 uFog,uKey;void main(){float r=length(q),w=fwidth(r);if(r>1.25)discard;float in_=smoothstep(1.,1.-w*1.5,r);vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
      // colour by the bead: sky, magenta or gold glass, a white ribbon turning inside
      float h=vL.x;vec3 a=h<.6?vec3(.03,.34,.80):h<.85?vec3(.80,.03,.36):vec3(.95,.42,.02),b=h<.6?vec3(.30,.88,1.):h<.85?vec3(1.,.42,.70):vec3(1.,.86,.28);float t=uTime*1.1+vL.y*6.28;vec3 p=vec3(n.xy*.72,n.z*.5);p.xz=mat2(cos(t),-sin(t),sin(t),cos(t))*p.xz;float s=abs(p.x+.32*sin(p.y*4.2+.5)),rib=smoothstep(.20,.10,s),rib2=smoothstep(.09,.05,abs(s-.34));
      float up=dot(n,vR),fr=pow(1.-n.z,2.5);vec3 c=mix(a,b,smoothstep(-.9,.7,-up)*.85+.15);c=mix(c,vec3(1.,.97,.95),rib*.92);c=mix(c,b*1.15,rib2*.7);c*=.62+.5*smoothstep(-1.,.6,up);c+=b*fr*.9+vec3(.5,.9,.2)*fr*smoothstep(.2,-.9,up)*.6;
      vec2 l=q-vec2(-.34,.42);float spec=smoothstep(.27,.17,length(l*vec2(1.,1.5)))+.6*smoothstep(.10,.05,length(q-vec2(.42,-.50)));c+=uKey*spec*1.4;float calm_=smoothstep(12.,24.,vD),halo=(1.-in_)*smoothstep(1.25,1.,r)*.5*(1.-calm_);c=mix(c,a*.62+b*.10,calm_*.62);
      float f=1.-exp(-pow(vD*fogDensity*1.5,2.));c=mix(c,uFog,f*in_);float al=max(in_,halo);gl_FragColor=vec4(mix(b,c,in_),al*mix(1.,1.-f,1.-in_));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
      transparent: true,
    }),
    mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  scene.add(mesh);
  for (let i = 0; i < n; i++) {
    look.array[i * 2] = rnd(i * 3.7 + 1);
    look.array[i * 2 + 1] = rnd(i + 0.3);
  }
  const got = new Float32Array(n),
    S = spot.array;
  return {
    tick(dt, t) {
      const h = L.me,
        c = ctx.camera.position;
      let k = 0;
      m.uniforms.uTime.value = ctx.calm ? 0 : t;
      m.uniforms.fogDensity.value = scene.fog?.density ?? 0;
      if (scene.fog) m.uniforms.uFog.value.copy(scene.fog.color);
      for (let i = 0; i < L.gems.length && i < n; i++) {
        const b = L.gems[i];
        if (b.taken) {
          if (got[i] >= 1) continue;
          got[i] = min(1, got[i] + dt * 5);
        } else {
          got[i] = 0;
          if ((b.late && !L.flags.chute) || (b.moat && !L.flags.guzzler)) continue;
        }
        if (abs(b.x - c.x) > 95 || abs(b.z - c.z) > 95) continue;
        let x = b.x,
          y = b.y + 0.08 * sin(t * 2.6 + i * 0.7),
          z = b.z,
          r = 0.27;
        const dx = h.x - x,
          dy = h.y + 0.8 - y,
          dz = h.z - z,
          d = hypot(dx, dy, dz);
        if (b.taken) {
          const u = got[i];
          x += dx * u * u;
          y += dy * u * u + 0.7 * sin(u * PI);
          z += dz * u * u;
          r *= 1.25 * (1 - u * u);
        } else if (d < 2.8) {
          const u = (1 - d / 2.8) ** 2 * 0.75;
          x += dx * u;
          y += dy * u;
          z += dz * u;
          r *= 1 + 0.15 * u;
        }
        S[k * 4] = x;
        S[k * 4 + 1] = y;
        S[k * 4 + 2] = z;
        S[k * 4 + 3] = r;
        look.array[k * 2] = rnd(i * 3.7 + 1);
        look.array[k * 2 + 1] = rnd(i + 0.3);
        k++;
      }
      g.instanceCount = k;
      mesh.visible = k > 0;
      spot.needsUpdate = look.needsUpdate = true;
    },
  };
}

// ---- the little ones
// Shapes: [distance function, half width of the face, height of the eyes, how far in front the eyes sit, top of the head, how far the mouth stands out]
const BODIES = (K) => {
  const n = (x, y, z) => 0.035 * (K.noise(x * 5, y * 5, z * 5) - 0.5) * 2;
  return [
    [
      (x, y, z) => K.brick(x, y, z, 0, 0.46, 0, 0.86 + 0.06 * sin(y * 7), 0.72, 0.58, 0.2) + n(x, y, z),
      0.19,
      0.54,
      0.27,
      0.82,
      0.078,
    ], // a loaf
    [(x, y, z) => hypot(x, (y - 0.46) * 1.08, z * 1.08) - 0.44 + n(x, y, z) * 1.5, 0.17, 0.55, 0.36, 0.86, 0.045], // a ball
    [
      (x, y, z) => K.melt(K.ball(x, y, z, 0, 0.36, 0, 0.37), K.ball(x, y, z, 0, 0.82, 0, 0.27), 0.3) + n(x, y, z),
      0.13,
      0.84,
      0.21,
      1.1,
      0.095,
    ], // a pear
    [(x, y, z) => K.brick(x, y, z, 0, 0.6, 0, 0.5, 1.0, 0.46, 0.18) + n(x, y, z), 0.135, 0.8, 0.21, 1.1, 0.082], // a tall one
    [
      (x, y, z) =>
        K.melt(K.brick(x, y, z, 0, 0.36, 0, 1.0, 0.46, 0.56, 0.21), K.ball(x, y, z, 0.1, 0.55, 0, 0.24), 0.25) +
        n(x, y, z),
      0.2,
      0.42,
      0.27,
      0.78,
      0.075,
    ], // a bun
  ];
};
const HATS = {
  // drawn around the top of the head
  jelly(m) {
    m.ink('#2fb9a8')
      .drum(
        [
          [0.35, -0.1],
          [0.37, -0.02],
          [0.33, 0.12],
          [0.2, 0.22],
          [0, 0.25],
        ],
        20,
      )
      .ink('#7fe3d2')
      .drum(
        [
          [0.35, -0.13],
          [0.4, -0.09],
          [0.4, -0.03],
          [0.36, 0],
        ],
        20,
      );
    for (const [x, y, r] of [
      [-0.12, 0.36, 0.05],
      [0.1, 0.42, 0.065],
    ]) {
      m.ink('#2fb9a8').tube(
        [
          [x * 0.6, 0.2, 0],
          [x, y, 0],
        ],
        0.015,
        5,
      );
      m.ink('#9bf0e0').drum(ballLine(x, y, r), 10);
    }
  },
  nut(m) {
    m.ink('#a9a8b8').drum(
      [
        [0.14, 0.0],
        [0.3, 0.0],
        [0.33, 0.04],
        [0.33, 0.16],
        [0.3, 0.2],
        [0.14, 0.2],
        [0.14, 0.0],
      ],
      6,
    );
  },
  cone(m) {
    m.ink('#f0357e')
      .drum(
        [
          [0.24, -0.04],
          [0.13, 0.24],
        ],
        18,
      )
      .ink('#fff3d8')
      .drum(
        [
          [0.13, 0.24],
          [0.085, 0.34],
        ],
        18,
      )
      .ink('#f0357e')
      .drum(
        [
          [0.085, 0.34],
          [0.01, 0.52],
        ],
        18,
      )
      .ink('#ffc021')
      .drum(ballLine(0, 0.54, 0.07), 10);
  },
  cap(m) {
    m.ink('#c22018')
      .drum(
        [
          [0.29, -0.06],
          [0.3, 0.02],
          [0.24, 0.13],
          [0.1, 0.18],
          [0, 0.19],
        ],
        20,
      )
      .ink('#fff3d8')
      .box(0, -0.03, 0.34, 0.34, 0.035, 0.26, 0.015);
  },
  hard(m) {
    m.ink('#ffc021')
      .drum(
        [
          [0.4, -0.05],
          [0.4, -0.02],
          [0.31, 0.0],
          [0.29, 0.12],
          [0.18, 0.22],
          [0, 0.25],
        ],
        20,
      )
      .box(0, 0.12, 0, 0.09, 0.3, 0.5, 0.03)
      .ink('#fff6d8')
      .box(0, 0.08, 0.3, 0.14, 0.12, 0.05, 0.02);
  },
  bow(m) {
    m.ink('#2d62c9').box(0, 0.04, 0.05, 0.11, 0.11, 0.1, 0.03);
    for (const s of [-1, 1])
      m.sheet(
        (u, v) => {
          const a = v * 2 * PI,
            r = 0.03 + 0.11 * u;
          return [s * (0.05 + 0.24 * u), 0.05 + sin(a) * r * (s > 0 ? 1 : -1), 0.05 + cos(a) * 0.055 * (0.4 + u)];
        },
        3,
        12,
      );
  },
};
function ballLine(x, y, r) {
  void x;
  return Array.from({ length: 7 }, (_, i) => [r * sin((i / 6) * PI), y - r * cos((i / 6) * PI)]);
}
function fellows(ctx) {
  const { T, L, scene, shape: K, mats } = ctx,
    nf = L.friends.length,
    gold = Array.from({ length: GOLD }, (_, i) => ({
      id: 'gold' + i,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      free: false,
      away: true,
      jar: false,
      t: 0,
    })),
    n = nf + GOLD,
    who = (i) => (i < nf ? L.friends[i] : gold[i - nf]),
    plastic = new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.32,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    }),
    fluff = new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.75,
      sheen: 0.6,
      sheenColor: new T.Color('#ffb066'),
    });
  const geo = (m) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(m.P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(m.N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(m.C, 3));
    g.setIndex(m.I);
    return g;
  };
  const many = (g, mat, count) => {
    const o = new T.InstancedMesh(g, mat, count);
    o.frustumCulled = false;
    o.userData.always = true;
    o.castShadow = true;
    o.receiveShadow = true;
    o.count = 0;
    o.visible = false;
    scene.add(o);
    return o;
  };
  // Many small shapes of one material in one draw. Each shape is used like an instanced mesh: count, setMatrixAt, and end() when all are placed.
  const crowds = [],
    crowd = (mat, list) => {
      const size = (k) => list.reduce((s, [g]) => s + k(g), 0),
        o = new T.BatchedMesh(
          list.reduce((s, [, c]) => s + c, 0),
          size((g) => g.attributes.position.count),
          size((g) => g.index.count),
          mat,
        );
      o.perObjectFrustumCulled = o.sortObjects = o.frustumCulled = false;
      o.receiveShadow = true;
      o.name = 'folk';
      o.visible = false;
      scene.add(o);
      const all = list.map(([g, c]) => {
        const id = o.addGeometry(g),
          ids = Array.from({ length: c }, () => {
            const k = o.addInstance(id);
            o.setVisibleAt(k, false);
            return k;
          });
        return {
          count: 0,
          was: 0,
          setMatrixAt(i, M) {
            o.setMatrixAt(ids[i], M);
          },
          end() {
            for (let i = this.was; i < this.count; i++) o.setVisibleAt(ids[i], true);
            for (let i = this.count; i < this.was; i++) o.setVisibleAt(ids[i], false);
            this.was = this.count;
          },
        };
      });
      crowds.push({ o, all });
      return all;
    };
  const B = BODIES(K),
    bodies = B.map(([f]) => {
      const p = K.soft(
        'foam',
        'fellow',
        f,
        [
          [-0.62, -0.1, -0.5],
          [0.62, 1.25, 0.5],
        ],
        0.045,
      ).geometry;
      p.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(p.attributes.position.count), 1));
      return many(p, mats.foam, nf || 1);
    });
  {
    const g = new T.SphereGeometry(0.44, 36, 24),
      c = new Float32Array(g.attributes.position.count * 3),
      P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i),
        s = abs(x * 0.8 + y * 0.45 + 0.16 * sin(z * 7)),
        k = s < 0.05 ? 1 : 0;
      c[i * 3] = 1;
      c[i * 3 + 1] = 0.5 + 0.42 * k;
      c[i * 3 + 2] = 0.03 + 0.66 * k;
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.translate(0, 0.44, 0);
    B.push([null, 0.17, 0.54, 0.38, 0.88, 0.055]);
    bodies.push(
      many(
        g,
        new T.MeshPhysicalMaterial({
          vertexColors: true,
          metalness: 0.25,
          roughness: 0.16,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
          emissive: '#7a3200',
          emissiveIntensity: 0.4,
        }),
        GOLD,
      ),
    );
  }
  // eye: white ball, pink-brown ring, pupil, spark; looks to +z
  const eye = new Mass();
  eye.at(K.at(0, 0, 0, PI / 2, 0, 0));
  const cap = (a0, a1, r, c, k) => {
    eye.ink(c);
    eye.drum(
      Array.from({ length: k + 1 }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / k;
        return [r * sin(a), -r * cos(a)];
      }),
      22,
    );
  };
  eye.at(K.at(0, 0, 0, -PI / 2, 0, 0));
  cap(0, 0.46, 1.012, '#0d0710', 3);
  cap(0.46, 0.8, 1.006, '#a8461a', 2);
  cap(0.78, 0.84, 1.004, '#3a160c', 1);
  cap(0.84, PI * 0.8, 1, '#fffaf2', 6);
  eye
    .at(K.at(-0.22, 0.28, 0.955, -0.27, -0.22, 0))
    .ink('#ffffff')
    .drum(
      [
        [0.17, 0],
        [0.12, 0.05],
        [0, 0.07],
      ].map(([r, y]) => [r, y]),
      10,
    );
  smooth(eye);
  const shell = new Mass();
  shell.ink('#a8480f').drum(
    [
      [1.0, -0.05],
      [1.055, -0.05],
      [1.06, 0.03],
      [1.045, 0.05],
    ],
    22,
  );
  shell.ink('#ff9238').drum(
    Array.from({ length: 8 }, (_, i) => [1.05 * cos(((i / 7) * PI) / 2), 1.05 * sin(((i / 7) * PI) / 2)]),
    22,
  );
  smooth(shell);
  const lidGeo = geo(shell);
  const mouth = new Mass();
  mouth.ink('#3a0d22');
  {
    const o = mouth.v(0, 0, 0.02, 0, 0, 1);
    for (let i = 0; i <= 14; i++) {
      const a = PI + (i / 14) * PI;
      mouth.v(cos(a), sin(a) * 0.95, 0, 0, 0, 1);
    }
    for (let i = 0; i < 14; i++) mouth.I.push(o, o + 1 + i, o + 2 + i);
  }
  mouth.ink('#ff5a86').at(K.at(0, -0.62, 0.035));
  {
    const o = mouth.v(0, 0, 0, 0, 0, 1);
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * 2 * PI;
      mouth.v(cos(a) * 0.45, sin(a) * 0.24, 0, 0, 0, 1);
    }
    for (let i = 0; i < 12; i++) mouth.I.push(o, o + 1 + i, o + 2 + i);
  }
  // Shut eyes: one fat dark line that smiles, with a lash at its outer end. Upside down it is a laugh.
  const line = new Mass();
  line.ink('#3a1208').tube(
    Array.from({ length: 9 }, (_, i) => {
      const a = PI + (i / 8) * PI;
      return [cos(a), sin(a) * 0.62 + 0.18, 0];
    }),
    0.17,
    7,
    0.1,
  );
  for (const d of [-1, 1]) line.at(K.at(d, 0.18, 0)).drum(ballLine(0, 0, 0.17), 8);
  line
    .at(null)
    .tube(
      [
        [-1, 0.12, 0],
        [-1.36, 0.02, -0.05],
      ],
      0.11,
      6,
    )
    .tube(
      [
        [1, 0.12, 0],
        [1.36, 0.02, -0.05],
      ],
      0.11,
      6,
    );
  smooth(line);
  const boot = new Mass();
  boot.ink('#23418f').drum(
    [
      [0.0, 0],
      [0.13, 0],
      [0.155, 0.03],
      [0.14, 0.11],
      [0.08, 0.17],
      [0, 0.18],
    ],
    14,
  );
  boot.ink('#fff3d8').drum(
    [
      [0.15, 0.0],
      [0.165, 0.012],
      [0.165, 0.035],
      [0.15, 0.05],
    ],
    14,
  );
  for (let i = 0; i < boot.P.length; i += 3) {
    if (boot.P[i + 2] > 0) boot.P[i + 2] *= 1.45;
  }
  smooth(boot, 0.2);
  const arm = new Mass();
  arm.ink('#f07a22').drum(
    [
      [0, -0.36],
      [0.075, -0.33],
      [0.1, -0.26],
      [0.075, -0.17],
      [0.05, -0.08],
      [0.055, 0],
      [0, 0.04],
    ],
    10,
  );
  smooth(arm);
  const drawn = (draw) => {
      const m = new Mass();
      draw(m, K);
      return geo(smooth(m, 0.6));
    },
    kinds = Object.values(HATS),
    [eyes, smiles, lines, boots, ...rest_] = crowd(plastic, [
      [geo(eye), n * 2],
      [geo(mouth), n],
      [geo(line), n * 2],
      [geo(boot), n * 2],
      ...kinds.map((d) => [drawn(d), n]),
    ]),
    hats = rest_,
    [lids, arms] = crowd(fluff, [
      [lidGeo, n * 2],
      [geo(arm), n * 2],
    ]);
  const root = new T.Object3D(),
    part = new T.Object3D(),
    M = new T.Matrix4(),
    un = {};
  root.rotation.order = part.rotation.order = 'YXZ';
  const put = (o, i, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => {
    part.position.set(x, y, z);
    part.rotation.set(rx, ry, rz);
    part.scale.set(sx, sy, sz);
    part.updateMatrix();
    o.setMatrixAt(i, M.multiplyMatrices(root.matrix, part.matrix));
  };
  const LOOKS = [...L.friends, ...gold].map((f, i) => {
    const h = hash(f.id);
    return {
      body: i < nf ? (h + i) % 5 : 5,
      hat: i < nf ? (h * 3 + i * 2) % 7 : PARTY,
      habit: (i + h) % 6,
      seed: rnd(h) * 10,
      size: 0.92 + 0.22 * rnd(h + 3),
      s: { x: f.x, y: f.y, z: f.z, yaw: f.yaw, sq: 0, sv: 0, v: 0, back: 0, wasY: f.y, show: 1, go: 0, air: false },
    };
  });
  // His footsteps: one every 0.3 m, on the ground or in the air.
  const N = 160,
    trail = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, air: false }));
  let head = 0,
    steps = 0;
  const restart = () => {
    steps = 0;
    for (const l of LOOKS) l.s.back = 0;
  };
  ctx.on('restart', restart);
  const walk = () => {
    const h = L.me,
      a = trail[head];
    if (steps && hypot(h.x - a.x, h.y - a.y, h.z - a.z) < 0.3) return;
    if (steps && hypot(h.x - a.x, h.z - a.z) > 9) steps = 0;
    const st = L.s.hero.state;
    if (st === 'fall' || st === 'dead') return;
    head = (head + 1) % N;
    const p = trail[head];
    p.x = h.x;
    p.y = h.y;
    p.z = h.z;
    p.air = st !== 'ground' && st !== 'press';
    steps = min(N, steps + 1);
  };
  const order = [],
    by = (a, b) => (L.won ? (a >= nf) - (b >= nf) : 0) || (who(b).t ?? 0) - (who(a).t ?? 0),
    top3 = new T.Vector3(),
    side = [0, 0];
  // ---- what they do together. stack: seconds since they began to climb, tumble: since it came down; ride: who sits on his head and how long still
  let quiet = 0,
    stack = -1,
    tumble = 9,
    spot = null,
    high = 0,
    ride = -1,
    rest = 0,
    hop = 0,
    box = 9,
    clap = 9,
    fright = 9,
    cheer = 9,
    told = false;
  const mount = (i, time) => {
    ride = i;
    rest = time;
    hop = 0;
  };
  ctx.on('punch', () => (box = 0));
  ctx.on('clap', () => (clap = 0));
  ctx.on('hurt', () => {
    fright = 0;
    if (ride >= 0) rest = min(rest, 0);
  });
  ctx.on('beaten', () => (cheer = 0));
  ctx.on('restart', () => {
    ride = -1;
    stack = -1;
    tumble = 9;
    quiet = 0;
  });
  ctx.on('fall', () => {
    ride = -1;
  });
  ctx.on('friend', (e) => {
    const i = L.friends.findIndex((f) => f.id === e.id);
    if (i >= 0 && L.time > 0.1) L.later(2, () => mount(i, 14));
  });
  ctx.on('check', () => {
    if (L.time > 1 && order.length > 1 && ride < 0) mount(order[floor(rnd(L.time) * min(FOLLOW, order.length))], 9);
  });
  // Is there room for a tower beside him? To his right as we see him, else to his left.
  const room = () => {
    const h = L.me,
      e = ctx.camera.matrixWorld.elements,
      l = hypot(e[0], e[2]) || 1;
    for (const d of [1, -1]) {
      side[0] = h.x + (e[0] / l) * d * 1.9;
      side[1] = h.z + (e[2] / l) * d * 1.9;
      let ok = true;
      for (const [a, b] of [
        [0, 0],
        [0.5, 0],
        [-0.5, 0],
        [0, 0.5],
        [0, -0.5],
      ]) {
        const g = floorAt(L.solids, side[0] + a, side[1] + b, h.y + 1, 0, 0, un);
        if (!g || abs(g.y - h.y) > 0.15) ok = false;
      }
      if (ok) return { x: side[0], y: h.y, z: side[1] };
    }
    return null;
  };
  // The same for one alone: any place 1.1 to 1.5 m off that is not on our side of him.
  const beside = () => {
    const h = L.me,
      c = ctx.camera.position,
      a0 = atan2(c.x - h.x, c.z - h.z);
    for (const r of [1.5, 1.1])
      for (const a of [1.5, -1.5, 2.1, -2.1, 2.8, -2.8]) {
        const x = h.x + sin(a0 + a) * r,
          z = h.z + cos(a0 + a) * r,
          g = floorAt(L.solids, x, z, h.y + 1, 0.2, 0, un);
        if (g && abs(g.y - h.y) < 0.3) return { x, y: g.y, z };
      }
    return null;
  };
  // Golden ones: as many as the beads allow. One at a time, and only while he stands on something, so that he sees it.
  let golds = 0,
    wait = 0;
  const born = (dt) => {
    const want = min(GOLD, floor(L.beads / 100));
    wait -= dt;
    if (want < golds) {
      golds = want;
      for (let i = want; i < GOLD; i++) {
        gold[i].free = false;
        gold[i].away = true;
      }
    }
    if (want === golds || wait > 0) return;
    const quick = !dt || L.time < 1,
      h = L.s.hero;
    if (!quick && !L.won && (h.state !== 'ground' || L.show)) return;
    const g = gold[golds],
      p = room() ?? beside() ?? (quick ? L.me : null);
    if (!p) {
      wait = 0.4;
      return;
    }
    const i = nf + golds++,
      s = LOOKS[i].s;
    g.free = true;
    g.away = false;
    g.t = quick ? L.time - 30 : L.time;
    s.x = g.x = p.x;
    s.y = g.y = s.wasY = p.y;
    s.z = g.z = p.z;
    s.show = 1;
    s.back = 0;
    s.sq = s.sv = 0;
    s.bang = false;
    if (quick) return;
    wait = 1.2;
    ctx.sound?.play?.('gold', undefined, 0, 0, 0.8);
    L.later(3.2, () => {
      if (g.free && ride < 0) mount(i, 12);
    });
  };
  // Is he in the way of the camera? Then to the side he is on already, 1.05 m from the line of sight. Leaves the place in out.
  const out = { x: 0, z: 0, y: 0, low: false },
    aside = (x, z, y, sx, sz, rank) => {
      const h = L.me,
        c = ctx.camera.position,
        l = hypot(c.x - h.x, c.z - h.z) || 1,
        ux = (c.x - h.x) / l,
        uz = (c.z - h.z) / l,
        a = (x - h.x) * ux + (z - h.z) * uz,
        b = (x - h.x) * uz - (z - h.z) * ux;
      out.x = x;
      out.z = z;
      out.y = y;
      out.low = false;
      if (a < -0.25 || a > 2.9 || abs(b) > 1 || abs(y - h.y) > 1.8) return;
      const was = (sx - h.x) * uz - (sz - h.z) * ux;
      let d = abs(was) > 0.3 ? was : rank % 2 ? 1 : -1;
      d = (d > 0 ? 1 : -1) * (1.08 + 0.12 * rank);
      for (let i = 0; i < 2; i++, d = -d) {
        const X = h.x + ux * a + uz * d,
          Z = h.z + uz * a - ux * d,
          g = floorAt(L.solids, X, Z, y + 0.9, 0, 0, un);
        if (g && abs(g.y - y) < 0.6) {
          out.x = X;
          out.z = Z;
          out.y = g.y;
          return;
        }
      }
      out.low = true;
    };
  const together = (dt) => {
    born(dt);
    const h = L.s.hero,
      still = h.state === 'ground' && L.me.speed < 0.3 && !h.floor?.move && !L.won && h.floor?.skin !== 'chute';
    quiet = still ? quiet + dt : 0;
    box += dt;
    clap += dt;
    fright += dt;
    cheer += dt;
    tumble += dt;
    const n = min(FOLLOW, order.length);
    if (stack < 0 && quiet > 3.2 && n > 1 && tumble > 1.5) {
      for (const f of L.foes)
        if (!f.dead && !f.over && !f.beaten && hypot(f.x - h.x, f.z - h.z) < 14 && abs(f.y - h.y) < 6) {
          quiet = 1;
          return;
        }
      spot = room();
      if (spot) {
        stack = 0;
        told = false;
        ride = -1;
        high = 0;
      } else quiet = -4;
    }
    if (stack >= 0) {
      stack += dt;
      if (!still || hypot(h.x - spot.x, h.z - spot.z) > 2.6) {
        stack = -1;
        tumble = 0;
        ctx.sound?.play?.('giggle', spot.x, spot.y + 1, spot.z, 0.5, 1.2);
      } else if (!told && stack > n * 0.42 + 0.5) {
        told = true;
        ctx.sound?.play?.('tada', spot.x, spot.y + 2, spot.z, 0.35);
        ctx.effects?.stars?.({ x: spot.x, y: spot.y + high, z: spot.z }, 8, 2, '#ffd45c', 0.24, 1);
      }
    }
    if (ride >= 0) {
      rest -= dt;
      hop = min(1, hop + dt * 2.6);
      if (rest <= 0 || !who(ride)?.free || L.won || h.state === 'fall' || h.state === 'dead') {
        if (LOOKS[ride]) {
          LOOKS[ride].s.off = 0;
        }
        ride = -1;
      }
    }
    if ((spark -= dt) < 0) {
      spark = ctx.calm ? 3.2 : 1.5;
      for (const f of L.friends) {
        if (f.free || f.away) continue;
        const d = hypot(f.x - h.x, f.y - h.y, f.z - h.z);
        if (d > 6 && d < 34) ctx.effects?.stars?.({ x: f.x, y: f.y + 1.5, z: f.z }, 2, 0.5, '#ffdf80', 0.34, 2.4);
      }
    }

    // The nearest hidden one within 26 m makes himself heard: knock, knock on the glass, or a short squeak. Not while there is a fight.
    if (!L.won && (call_ -= dt) < 0) {
      call_ = 3.6;
      let a = -1,
        da = 26;
      if (ctx.sound?.now !== 'boss')
        for (let i = 0; i < nf; i++) {
          const f = L.friends[i],
            d = f.free || f.away || f.hop ? 99 : hypot(f.x - h.x, f.y - h.y, f.z - h.z);
          if (d < da) {
            da = d;
            a = i;
          }
        }
      if (a >= 0) {
        const f = L.friends[a];
        caller = a;
        called = 0;
        ctx.sound?.play?.(f.jar ? 'knock' : 'peep', f.x, f.y + 0.5, f.z, f.jar ? 0.55 : 0.9, 0.9 + 0.35 * rnd(a + 0.5));
      }
    }
    called += dt;
    if (L.won && !L.show?.quiet) {
      won += dt;
      if ((pat -= dt) < 0) {
        pat = won < 9 ? 0.09 + 0.12 * rnd(won * 31) : 0.5;
        const s = LOOKS[order[floor(rnd(won * 17) * order.length)] ?? 0].s;
        if (order.length) ctx.sound?.play?.('clap', s.x, s.y, s.z, 0.22, 1);
      }
      const c = floor(won / 1.6);
      if (golds && c !== shot && won > 1.6 && won < 40) {
        shot = c;
        const s = LOOKS[nf + (c % golds)].s;
        popper = nf + (c % golds);
        pops = 0;
        ctx.effects?.paper?.({ x: s.x, y: s.y + 1.2, z: s.z }, ctx.calm ? 8 : 26, 3.4, 7);
        ctx.sound?.play?.('pop', s.x, s.y, s.z, 0.7, 0.7);
      }
      pops += dt;
    } else won = 0;
  };
  let spark = 1,
    call_ = 2,
    caller = -1,
    called = 9,
    won = 0,
    pat = 0,
    shot = 0,
    popper = -1,
    pops = 9;
  // Where the crowd stands: round him before the open door, faces to us. Two rows, whoever is left on their heads, nobody in front of him, all of it within the last picture (about 4 m to each side).
  const crowd_ = (j, o) => {
      const b = L.band ?? { x: -19.2, y: 28.6, z: 2, yaw: PI / 2 },
        up = j >= 12 ? 1 + floor((j - 12) / 6) : 0,
        back = j < 6 || up,
        k = up ? (j - 12) % 6 : back ? j : j - 6,
        d = k % 2 ? 1 : -1,
        r = back ? 1.0 + (k >> 1) * 0.86 : 1.42 + (k >> 1) * 0.82,
        f = back ? -0.75 + 0.12 * (k >> 1) : 0.45 + 0.16 * (k >> 1);
      o.x = b.x + sin(b.yaw) * f + cos(b.yaw) * d * r;
      o.z = b.z + cos(b.yaw) * f - sin(b.yaw) * d * r;
      o.y = b.y + up * 0.8;
      return b.yaw;
    },
    stand = { x: 0, y: 0, z: 0 };
  return {
    count: () => L.friends.length,
    total: n,
    who,
    looks: (i) => LOOKS[i],
    get gold() {
      return golds;
    },
    runs: (i) => {
      const r = order.indexOf(i);
      return r >= 0 && r < FOLLOW;
    },
    get tower() {
      return stack;
    },
    get rider() {
      return ride;
    },
    tick(dt, t) {
      const hero = (ctx.hero ?? globalThis.go?.hero)?.rig?.nodes?.head;
      walk();
      together(dt);
      const h = L.me,
        cam = ctx.camera.position,
        act = L.s.hero.act;
      let k = 0;
      void act;
      for (const b of bodies) b.count = 0;
      for (const o of hats) o.count = 0;
      let nl = 0;
      high = 0;
      order.length = 0;
      for (let i = 0; i < n; i++) if (who(i)?.free) order.push(i);
      order.sort(by);
      for (let o_ = 0; o_ < n; o_++) {
        const rank = o_ < order.length ? o_ : -1;
        let i = rank >= 0 ? order[rank] : -1;
        if (i < 0) {
          let c = o_ - order.length;
          for (i = 0; i < n; i++) if (!who(i)?.free && c-- === 0) break;
        }
        const f = who(i),
          me = LOOKS[i];
        if (!f || f.away) continue;
        const s = me.s,
          golden = i >= nf;
        const [, ex, ey, ez, top, mz] = B[me.body],
          age = f.free ? t - (f.t ?? t) : 0,
          T0 = t + me.seed,
          still = ctx.calm,
          late = rank > 0 && rank === min(FOLLOW, order.length) - 1;
        let x = f.x,
          y = f.y,
          z = f.z,
          yaw = s.yaw,
          jump = 0,
          sway = 0,
          wave = 0,
          legs = 0,
          glee = 0,
          blink = 0,
          sq = 0,
          up = 0,
          spin = 0,
          duck = 0,
          near = hypot(h.x - s.x, h.z - s.z),
          face = null,
          size = me.size,
          joy = false,
          scared = 0,
          punch = 0,
          lean = 0,
          snap = false,
          grow = 1;
        blink = (T0 * 0.31) % 1 > 0.965 || (T0 * 0.31 + 0.07) % 1 > 0.985 ? 1 : 0;
        if (!f.free) {
          if (f.hop) {
            up = 1;
            glee = 1;
          } else if (f.captive) {
            wave = near < 14 ? 1 : 0;
            sway = 0.08 * sin(T0 * 3);
            jump = near < 14 ? 0.12 * abs(sin(T0 * 6)) : 0;
            face = near < 16 ? 0 : null;
            scared = near < 14 ? 0.5 : 0.25;
          } else if (f.jar) {
            const u = T0 * (near < 9 ? 1.5 : 0.8),
              tri = abs((((u % 2) + 2) % 2) - 1) * 2 - 1,
              hit = max(0, abs(tri) - 0.82) / 0.18;
            x += cos(f.yaw) * tri * 0.2;
            z -= sin(f.yaw) * tri * 0.2;
            jump = 0.26 * abs(sin(u * PI));
            sq = hit * 0.35;
            glee = near < 9 ? 0.7 : 0.1;
            face = near < 12 ? 0 : null;
            sway = -tri * 0.18;
            size = min(size, 0.95);
            if (hit > 0.5 && !s.hit && near < 9) ctx.sound?.play?.('tink', x, y, z, 0.35);
            s.hit = hit > 0.5;
            wave = near < 9 ? 0.6 : 0;
          } else if (near < 4.5 && abs(h.y - f.y) < 4) {
            glee = 1;
            wave = 1;
            up = 0.5;
            jump = 0.35 * abs(sin(T0 * 7));
            face = 0;
          } else {
            const c = (T0 % 9) / 9;
            if (me.habit === 0) {
              wave = c < 0.35 ? 1 : 0;
              face = near < 20 ? 0 : null;
            } else if (me.habit === 1) duck = c < 0.6 ? 0.55 : 0;
            else if (me.habit === 2) jump = c < 0.3 ? 0.4 * abs(sin(c * 10 * PI)) : 0;
            else if (me.habit === 3) {
              blink = c < 0.75 ? 1 : 0;
              sway = 0.1 * sin(T0 * 0.9);
              sq = 0.06 * sin(T0 * 1.8);
            } else if (me.habit === 4) {
              sway = 0.22 * sin(T0 * 4);
              jump = 0.07 * abs(sin(T0 * 4));
              wave = 0.3 + 0.3 * sin(T0 * 4);
            } else {
              s.yaw = f.yaw + 0.8 * sin(T0 * 0.7);
            }
            if (face === null && me.habit !== 5) yaw = f.yaw;
          }
          if (i === caller && called < 0.7) {
            jump += 0.3 * abs(sin((called / 0.7) * 2 * PI));
            glee = max(glee, 0.8);
            duck = 0;
            blink = 0;
          }
          s.x = x;
          s.y = y;
          s.z = z;
          s.show = 1;
          s.back = 0;
          s.off = 9;
        } else if (L.won) {
          yaw = crowd_(rank, stand);
          face = yaw + 10;
          const turn_ = (T0 * 0.22 + rank * 0.13) % 1,
            claps = turn_ < 0.55,
            k = 1 - exp(-dt * 6);
          s.x += (stand.x - s.x) * k;
          s.z += (stand.z - s.z) * k;
          if (hypot(stand.x - s.x, stand.z - s.z) > 9 || !dt) {
            s.x = stand.x;
            s.z = stand.z;
          }
          x = s.x;
          z = s.z;
          y = s.y = stand.y;
          jump = claps ? 0.05 * abs(sin(T0 * 10)) : 0.42 * abs(sin(T0 * 6.4));
          if (claps) punch = 0.62 + 0.38 * sin(T0 * 20);
          else up = 1;
          if (i === popper && pops < 0.9) {
            jump = 1.1 * sin((pops / 0.9) * PI);
            up = 1;
            punch = 0;
          }
          sway = 0.1 * sin(T0 * 4.6);
          size *= 0.86;
          glee = 1;
          joy = (T0 * 0.35) % 1 > 0.4;
          s.show = min(1, s.show + dt * 2);
        } else if (golden && age < 1.9) {
          // a big bead falls, bounces twice, and is somebody
          const u = age < 0.42 ? 1 - (age / 0.42) ** 2 : 0,
            b =
              age < 0.42
                ? 0
                : age < 0.92
                  ? 1.1 * sin(((age - 0.42) / 0.5) * PI)
                  : age < 1.22
                    ? 0.35 * sin(((age - 0.92) / 0.3) * PI)
                    : 0;
          x = s.x;
          z = s.z;
          y = f.y;
          jump = 7 * u + b;
          spin = age < 1.22 && !still ? age * 9 : 0;
          grow = clamp((age - 1.15) * 6, 0, 1);
          glee = 1;
          up = age > 1.3 ? 1 : 0;
          face = 0;
          sq = age > 1.15 && age < 1.3 ? 0.3 : 0;
          if (age > 0.42 && !s.bang) {
            s.bang = true;
            ctx.effects?.stars?.({ x, y: y + 0.3, z }, 14, 3, '#ffd45c', 0.3, 1.2);
            ctx.effects?.paper?.({ x, y: y + 0.6, z }, 12, 2.4, 5);
          }
        } else if (age < 1.7) {
          const u = age / 1.7;
          jump = 1.15 * abs(sin(u * 2 * PI)) * (1 - u * 0.35);
          spin = u < 0.5 && !still ? u * 4 * PI : 0;
          glee = 1;
          up = 1;
          x = s.x;
          z = s.z;
          y = f.y;
          face = u > 0.5 ? 0 : null;
        } else if (i === ride && hero) {
          // up there he holds on to the horn and looks where we go
          hero.updateWorldMatrix(true, false);
          top3.setFromMatrixPosition(hero.matrixWorld);
          const u = hop * hop * (3 - 2 * hop),
            bob = 0.05 * sin(T0 * 5),
            px = top3.x - sin(h.yaw ?? 0) * 0.2,
            pz = top3.z - cos(h.yaw ?? 0) * 0.2,
            py = top3.y + 0.34;
          if (hop === 0 || hop <= dt * 2.7) {
            s.fx = s.x;
            s.fy = s.y;
            s.fz = s.z;
          }
          x = s.fx + (px - s.fx) * u;
          y = s.fy + (py - s.fy) * u + 1.3 * sin(u * PI);
          z = s.fz + (pz - s.fz) * u;
          s.x = x;
          s.y = y;
          s.z = z;
          size = me.size * (1 - 0.42 * u);
          face = (h.yaw ?? 0) + 10;
          const fast = min(1, L.me.speed / 8);
          sway = bob + 0.12 * sin(T0 * 3) * (1 - fast);
          lean = -0.22 * fast;
          up = L.s.hero.state !== 'ground' ? 1 : 0;
          wave = fast < 0.2 && T0 % 4 < 1.6 ? 1 : 0;
          glee = up ? 1 : 0.75;
          joy = !up && (T0 * 0.3) % 1 > 0.6;
          s.show = 1;
          s.back = 0;
          snap = true;
        } else if (rank < FOLLOW && stack >= 0 && spot) {
          // the tower: the first below, everyone else climbs on
          const slot = rank,
            u = clamp((stack - slot * 0.42) / 0.4, 0, 1),
            here = high;
          size *= 0.8 - 0.05 * slot;
          high += top * size * 0.92;
          const w = 0.045 * slot * sin(t * 1.9) * (still ? 0.3 : 1),
            e = u * u * (3 - 2 * u);
          if (u <= 0) {
            s.fx = s.x;
            s.fy = s.y;
            s.fz = s.z;
          }
          x = s.fx + (spot.x + w - s.fx) * e;
          z = s.fz + (spot.z - s.fz) * e;
          y = s.fy + (spot.y + here - s.fy) * e + (u > 0 && u < 1 ? 0.9 * sin(u * PI) : 0);
          s.x = x;
          s.y = y;
          s.z = z;
          sway = -w * 1.4;
          const last = slot === min(FOLLOW, order.length) - 1;
          up = last && u >= 1 ? 1 : 0;
          glee = last ? 1 : 0.5;
          joy = last && (T0 * 0.4) % 1 > 0.5;
          if (!last && u >= 1) {
            duck = 0.12;
            scared = slot === 0 ? 0.3 : 0;
          }
          face = atan2(cam.x - x, cam.z - z) + 10;
          s.show = 1;
          s.back = 2 + rank * 2;
          snap = true;
        } else if (rank < FOLLOW && !(L.flags.chute && h.y < 34)) {
          // in his footsteps
          const slow = late ? 6 + 4 * sin(T0 * 0.7) : 0,
            want = 4 + rank * 3.2 + slow;
          s.back += (want - s.back) * (1 - exp(-dt * (late ? 1.1 : 2.2)));
          const j = min(steps - 1, s.back),
            p = trail[(head - floor(max(0, j)) + N * 2) % N];
          let gy = p.y,
            air = p.air;
          if (!air && !still) {
            const g = floorAt(L.solids, p.x, p.z, p.y + 1.4, 0.05, 0, un)?.y;
            if (g === undefined || g < p.y - 2.2) {
              s.back = max(1.2, s.back - dt * 30);
              air = true;
            } else gy = g;
          }
          if (steps < 3) {
            gy = h.y;
          }
          const far = hypot(p.x - s.x, p.z - s.z),
            kf = 1 - exp(-dt * (far > 6 ? 30 : tumble < 0.6 ? 4 : 13));
          const ox = s.x,
            oz = s.z; // No footsteps yet (he has just come back): they stand to both sides of him as we see him, where there is floor.
          let fx = 0.35 * sin(rank * 2.4 + 1),
            fz = 0.35 * cos(rank * 2.4 + 1);
          const lack = clamp((want - steps + 1) / 5, 0, 1);
          if (lack > 0) {
            const a = atan2(cam.x - h.x, cam.z - h.z) + (rank % 2 ? 1 : -1) * (1.4 + 0.5 * (rank >> 1)),
              r = 1.5 * lack,
              g = floorAt(L.solids, h.x + sin(a) * r, h.z + cos(a) * r, h.y + 1, 0, 0, un);
            if (g && abs(g.y - h.y) < 0.4) {
              fx += (sin(a) * 1.5 - fx) * lack;
              fz += (cos(a) * 1.5 - fz) * lack;
            }
          }
          aside(p.x + fx, p.z + fz, gy, s.x, s.z, rank);
          if (!air) gy = out.y;
          s.low = (s.low ?? 0) + ((out.low ? 1 : 0) - (s.low ?? 0)) * (1 - exp(-dt * 8));
          size *= 1 - 0.45 * s.low;
          s.x += (out.x - s.x) * kf;
          s.z += (out.z - s.z) * kf;
          s.y += (gy - s.y) * (1 - exp(-dt * (tumble < 0.6 ? 9 : 18)));
          s.v += ((dt ? hypot(s.x - ox, s.z - oz) / dt : 0) - s.v) * min(1, dt * 10);
          s.off = (s.off ?? 9) + dt;
          x = s.x;
          y = s.y;
          z = s.z;
          s.show = min(1, s.show + dt * 3);
          legs = min(1, s.v / 3);
          up = air ? 1 : 0;
          glee = 0.6 + 0.4 * up;
          if (s.v > 0.6 && dt) face = atan2(s.x - ox, s.z - oz) - 10;
          else {
            face = 0;
            jump = T0 % 5 < 0.7 ? 0.3 * abs(sin(((T0 % 5) / 0.7) * PI)) : 0;
          }
          if (legs > 0.3 && !air) jump = 0.13 * abs(sin(T0 * 11 + rank));
          s.air = air;
          if (s.off < 0.5) jump += 1.2 * sin((s.off / 0.5) * PI);
          if (tumble < 0.8 && !still) {
            spin = tumble * 8 * (rank % 2 ? 1 : -1);
            lean = 0.5 * sin(tumble * 9 + rank);
            glee = 1;
          }
          // Over his own boots, flat on his nose, up again.
          if (late && !air) {
            const c = T0 % 7;
            if (c < 1.1 && (legs > 0.3 || s.down)) {
              s.down = c < 1.05;
              lean = 1.45 * min(1, c / 0.18) * min(1, max(0, (1.1 - c) / 0.25));
              scared = c < 0.2 ? 1 : 0;
              blink = c > 0.2 && c < 0.8 ? 1 : 0;
              legs = 0;
              jump = c < 0.2 ? 0.25 : 0;
              glee = 0.2;
              if (c > 0.16 && !s.bump) {
                s.bump = true;
                ctx.sound?.play?.('squeak', x, y, z, 0.35, 0.9);
              }
            } else {
              s.down = false;
              s.bump = false;
              if (legs > 0.3) {
                up = 1;
                scared = 0.4;
              }
            }
          }
          const d = 0.1 * (rank + 1);
          if (box > d && box < d + 0.28) {
            punch = sin(((box - d) / 0.28) * PI);
            jump += 0.14 * punch;
          }
          if (clap > d && clap < d + 0.3) {
            punch = 0.8;
            glee = 1;
          }
          if (cheer < 2.2) {
            const u = max(0, cheer - rank * 0.08);
            up = 1;
            glee = 1;
            joy = true;
            jump += 0.55 * abs(sin(u * 7));
          } else if (fright < 1.1) {
            up = 1;
            scared = 1;
          }
        } else if (L.flags.chute && L.chute) {
          const line = L.chute.line,
            q = 6 + ((i * 11) % (line.length - 12)),
            a = line[q],
            b = line[q + 1],
            l = hypot(b[0] - a[0], b[2] - a[2]) || 1,
            o = ((L.chute.wide ?? 4.6) / 2 + 0.55) * (i % 2 ? 1 : -1);
          x = a[0] + ((b[2] - a[2]) / l) * o;
          y = a[1] + 1.45;
          z = a[2] - ((b[0] - a[0]) / l) * o;
          jump = 0.5 * abs(sin(T0 * 6));
          up = 1;
          glee = 1;
          joy = (T0 * 0.4) % 1 > 0.5;
          face = 0;
          s.x = x;
          s.y = y;
          s.z = z;
          s.show = min(1, s.show + dt * 3);
        } else {
          s.show = max(0, s.show - dt * 2.5);
          x = s.x;
          y = s.y;
          z = s.z;
          wave = 1;
          glee = 1;
          jump = 0.4 * abs(sin(T0 * 7));
        }
        if (s.show <= 0.01 || hypot(x - cam.x, y - cam.y, z - cam.z) > 75) continue;
        if (face !== null) yaw = face > -4 && face < 4 ? atan2(h.x - x, h.z - z) : face > 4 ? face - 10 : face + 10;
        let dy = yaw - s.yaw;
        dy = atan2(sin(dy), cos(dy));
        s.yaw += dy * (1 - exp(-dt * 9)) + (dt ? 0 : dy);
        if (still) {
          jump *= 0.3;
          sway *= 0.4;
        } // soft body: squashes when he comes down
        const vy = dt && !snap ? (y + jump - s.wasY) / dt : 0;
        s.wasY = y + jump;
        s.sv += ((clamp(-vy * 0.035, -0.28, 0.28) + sq - s.sq) * 260 - s.sv * 15) * min(dt, 0.02);
        s.sq = clamp(s.sq + s.sv * min(dt, 0.02), -0.35, 0.45);
        const H = 1 - s.sq * 0.8 - duck * 0.45,
          W = 1 / sqrt(max(0.4, H)),
          pop = s.show * (f.free && age < 0.25 ? 0.7 + age * 1.2 : 1) * size;
        root.position.set(x, y + jump, z);
        root.rotation.set(legs * 0.16 + lean, s.yaw + spin, sway);
        root.scale.setScalar(pop);
        root.updateMatrix();
        const body = bodies[me.body],
          run = T0 * 13,
          foot = legs * 0.22;
        put(body, body.count++, 0, 0.06, 0, 0, 0, 0, W, H, W);
        if (scared) {
          glee = 0;
          joy = false;
        }
        if (golden) blink = age < 1.3 ? 0 : blink;
        const Y = 0.06 + ey * H,
          E = 0.135 + 0.02 * (me.body % 3),
          look = snap || L.won ? 0 : near < 16 ? 1 : 0,
          lx =
            clamp(-atan2(sin(atan2(h.x - x, h.z - z) - s.yaw), cos(atan2(h.x - x, h.z - z) - s.yaw)), -0.55, 0.55) *
            -look,
          ly = clamp((h.y + 0.9 - y - Y) * -0.18, -0.4, 0.4) * look,
          shut = blink || joy,
          calmLid = scared ? -1.62 : -1.42 - 0.12 * glee,
          eyeK = (shut ? 0.0001 : 1) * max(0.0001, grow),
          wide_ = 1 + 0.12 * glee + 0.16 * scared;
        for (const d of [-1, 1]) {
          const q = k * 2 + (d > 0 ? 1 : 0);
          put(eyes, q, d * ex * W, Y, ez * W, ly, lx, 0, E * eyeK, E * wide_ * eyeK, E * 0.8 * eyeK);
          put(lids, q, d * ex * W, Y, ez * W, calmLid, 0, d * 0.1, E * eyeK, E * eyeK, E * 0.86 * eyeK);
          if (shut)
            put(
              lines,
              nl++,
              d * ex * W * 1.02,
              Y - (joy ? -0.01 : 0.02),
              (ez + 0.062) * W,
              me.body === 1 ? -0.1 : 0,
              d * (me.body === 1 ? 0.35 : 0.12),
              joy ? PI : 0,
              E * 0.8,
              E * 0.92,
              E * 0.8,
            );
          put(
            boots,
            q,
            d * 0.19 * W,
            max(0, sin(run + (d > 0 ? PI : 0))) * foot * 0.7,
            cos(run + (d > 0 ? PI : 0)) * foot + 0.04,
            jump > 0.1 || up ? 0.35 : 0,
            d * 0.25,
            0,
            max(0.0001, grow),
          );
          const hold = punch,
            lift = max(up, d > 0 ? wave : 0) * (1 - hold),
            flap = lift ? 0.35 * sin(T0 * (wave && d > 0 ? 11 : 15) + d) : 0,
            wide2 = me.body === 0 || me.body === 4 ? 0.44 : me.body === 1 ? 0.4 : me.body === 2 ? 0.3 : 0.25;
          put(
            arms,
            q,
            d * wide2 * W,
            0.06 + (ey - 0.14) * H,
            0.02 + 0.12 * hold,
            legs * 0.8 * sin(run + d) * (1 - hold) - 1.25 * hold,
            0,
            d * (0.45 + lift * 2.1 + flap) * (1 - hold) - d * 0.5 * hold,
            max(0.0001, grow),
            (1.05 + 0.25 * punch) * max(0.0001, grow),
            max(0.0001, grow),
          );
        }
        const wide = (0.092 + 0.04 * glee) * (1 - 0.45 * scared) * max(0.0001, grow);
        put(
          smiles,
          k,
          0,
          Y - E * 1.04 - (scared ? 0.03 : 0),
          (ez + mz) * W,
          me.body === 1 ? 0.12 : 0,
          0,
          0,
          wide,
          scared ? wide * 1.1 : wide * (0.42 + 0.8 * glee),
          1,
        );
        if (me.hat < hats.length) {
          const o = hats[me.hat];
          put(
            o,
            o.count++,
            me.hat === 5 ? 0.16 : 0,
            0.06 + top * H + max(0, -s.sq) * 0.35,
            0,
            0,
            0.2,
            me.hat === 5 ? -0.25 : 0.1 * sin(me.seed),
            max(0.0001, grow) * W * (me.body === 3 || me.body === 2 ? 0.86 : 1),
          );
        }
        k++;
      }
      eyes.count = lids.count = boots.count = arms.count = k * 2;
      smiles.count = k;
      lines.count = nl;
      for (const b of bodies) {
        b.visible = b.count > 0;
        if (b.count) b.instanceMatrix.needsUpdate = true;
      }
      for (const c of crowds) {
        c.o.visible = k > 0;
        for (const o of c.all) o.end();
      }
    },
  };
}
// Soft normals: points that share a place and nearly a direction share a normal.
function smooth(m, limit = 0.45) {
  const by = new Map(),
    { P, N } = m,
    out = N.slice();
  for (let i = 0; i < P.length; i += 3) {
    const k = `${Math.round(P[i] * 2000)},${Math.round(P[i + 1] * 2000)},${Math.round(P[i + 2] * 2000)}`;
    by.has(k) ? by.get(k).push(i) : by.set(k, [i]);
  }
  for (const l of by.values())
    for (const i of l) {
      let x = 0,
        y = 0,
        z = 0;
      for (const j of l)
        if (N[i] * N[j] + N[i + 1] * N[j + 1] + N[i + 2] * N[j + 2] > limit) {
          x += N[j];
          y += N[j + 1];
          z += N[j + 2];
        }
      const d = hypot(x, y, z) || 1;
      out[i] = x / d;
      out[i + 1] = y / d;
      out[i + 2] = z / d;
    }
  m.N = out;
  return m;
}
