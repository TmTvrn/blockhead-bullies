// The things one finds: beads (glossy marbles with a swirl, one draw for all) and the little sponge fellows, each with a shape, a hat and a habit of his own.
// A fellow waits, peeks or bounces against his jar; freed he jumps for joy, then the latest five run in the hero's own footsteps, the rest sit on the rim of the chute
// and wait at the goal. Reads L.friends: { x y z yaw jar free t, captive, hop, away: true = not drawn }. Everything is instanced. Also starts the checkpoints (things/little.js).
import { floorAt } from '../../../game/src/game/course/solids.js';
import { Mass } from './decor/hall-kit.js';
import { makeChecks } from './things/little.js';
const { sin, cos, PI, hypot, min, max, abs, atan2, exp, floor, sqrt } = Math, FOLLOW = 5, clamp = (x, a, b) => min(b, max(a, x));
const rnd = (n) => { const v = sin(n * 91.713 + 7.31) * 43758.5453; return v - floor(v); }, hash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };

export default function (ctx) {
  const { T, L, scene, shape: K, mats, calm } = ctx, beads = marbles(ctx), folk = fellows(ctx), checks = makeChecks(ctx); void K; void T; void scene; void mats; void calm; void L;
  return { folk, tick(dt, t) { beads.tick(dt, t); folk.tick(dt, t); checks.tick(dt, t); } };
}

// ---- beads: a quad each, on which the shader draws a round glass marble. They bob, lean towards him when he is near, and shoot into him when he takes them.
function marbles(ctx) {
  const { T, L, scene } = ctx, n = L.gems.length, q = new T.PlaneGeometry(2, 2), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); const spot = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), look = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2); spot.setUsage(T.DynamicDrawUsage); g.setAttribute('spot', spot); g.setAttribute('look', look);
  const m = new T.ShaderMaterial({ name: 'beads', uniforms: { uTime: { value: 0 }, fogDensity: { value: 0 }, uFog: { value: new T.Color() }, uKey: { value: new T.Color('#fff') } }, vertexShader: `attribute vec4 spot;attribute vec2 look;varying vec2 q,vL;varying float vD;varying vec3 vR;void main(){q=position.xy*1.25;vL=look;vec4 v=viewMatrix*vec4(spot.xyz,1.);v.xy+=q*spot.w;vD=-v.z;vR=vec3(viewMatrix[1].x,viewMatrix[1].y,viewMatrix[1].z);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 q,vL;varying float vD;varying vec3 vR;uniform float uTime,fogDensity;uniform vec3 uFog,uKey;void main(){float r=length(q),w=fwidth(r);if(r>1.25)discard;float in_=smoothstep(1.,1.-w*1.5,r);vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
      // colour by the bead: sky, magenta or gold glass, a white ribbon turning inside
      float h=vL.x;vec3 a=h<.6?vec3(.03,.34,.80):h<.85?vec3(.80,.03,.36):vec3(.95,.42,.02),b=h<.6?vec3(.30,.88,1.):h<.85?vec3(1.,.42,.70):vec3(1.,.86,.28);float t=uTime*1.1+vL.y*6.28;vec3 p=vec3(n.xy*.72,n.z*.5);p.xz=mat2(cos(t),-sin(t),sin(t),cos(t))*p.xz;float s=abs(p.x+.32*sin(p.y*4.2+.5)),rib=smoothstep(.20,.10,s),rib2=smoothstep(.09,.05,abs(s-.34));
      float up=dot(n,vR),fr=pow(1.-n.z,2.5);vec3 c=mix(a,b,smoothstep(-.9,.7,-up)*.85+.15);c=mix(c,vec3(1.,.97,.95),rib*.92);c=mix(c,b*1.15,rib2*.7);c*=.62+.5*smoothstep(-1.,.6,up);c+=b*fr*.9+vec3(.5,.9,.2)*fr*smoothstep(.2,-.9,up)*.6;
      vec2 l=q-vec2(-.34,.42);float spec=smoothstep(.27,.17,length(l*vec2(1.,1.5)))+.6*smoothstep(.10,.05,length(q-vec2(.42,-.50)));c+=uKey*spec*1.4;float halo=(1.-in_)*smoothstep(1.25,1.,r)*.55;
      float f=1.-exp(-pow(vD*fogDensity,2.));c=mix(c,uFog,f*in_);float al=max(in_,halo);gl_FragColor=vec4(mix(b,c,in_),al*mix(1.,1.-f,1.-in_));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, transparent: true }), mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh);
  for (let i = 0; i < n; i++) { look.array[i * 2] = rnd(i * 3.7 + 1); look.array[i * 2 + 1] = rnd(i + 0.3); } const got = new Float32Array(n), S = spot.array;
  return { tick(dt, t) {
    const h = L.me, c = ctx.camera.position; let k = 0; m.uniforms.uTime.value = ctx.calm ? 0 : t; m.uniforms.fogDensity.value = scene.fog?.density ?? 0; if (scene.fog) m.uniforms.uFog.value.copy(scene.fog.color);
    for (let i = 0; i < L.gems.length && i < n; i++) {
      const b = L.gems[i]; if (b.taken) { if (got[i] >= 1) continue; got[i] = min(1, got[i] + dt * 5); } else { got[i] = 0; if ((b.late && !L.flags.chute) || (b.moat && !L.flags.guzzler)) continue; } if (abs(b.x - c.x) > 95 || abs(b.z - c.z) > 95) continue;
      let x = b.x, y = b.y + 0.08 * sin(t * 2.6 + i * 0.7), z = b.z, r = 0.27; const dx = h.x - x, dy = h.y + 0.8 - y, dz = h.z - z, d = hypot(dx, dy, dz);
      if (b.taken) { const u = got[i]; x += dx * u * u; y += dy * u * u + 0.7 * sin(u * PI); z += dz * u * u; r *= 1.25 * (1 - u * u); } else if (d < 2.8) { const u = (1 - d / 2.8) ** 2 * 0.75; x += dx * u; y += dy * u; z += dz * u; r *= 1 + 0.15 * u; }
      S[k * 4] = x; S[k * 4 + 1] = y; S[k * 4 + 2] = z; S[k * 4 + 3] = r; look.array[k * 2] = rnd(i * 3.7 + 1); look.array[k * 2 + 1] = rnd(i + 0.3); k++;
    } g.instanceCount = k; mesh.visible = k > 0; spot.needsUpdate = look.needsUpdate = true;
  } };
}

// ---- the little ones
// Shapes: [distance function, half width of the face, height of the eyes, how far in front the eyes sit, top of the head]
const BODIES = (K) => { const n = (x, y, z) => 0.035 * (K.noise(x * 5, y * 5, z * 5) - 0.5) * 2; return [
  [(x, y, z) => K.brick(x, y, z, 0, 0.46, 0, 0.86 + 0.06 * sin(y * 7), 0.72, 0.58, 0.2) + n(x, y, z), 0.19, 0.54, 0.27, 0.82], // a loaf
  [(x, y, z) => hypot(x, (y - 0.46) * 1.08, z * 1.08) - 0.44 + n(x, y, z) * 1.5, 0.17, 0.55, 0.36, 0.86], // a ball
  [(x, y, z) => K.melt(K.ball(x, y, z, 0, 0.36, 0, 0.37), K.ball(x, y, z, 0, 0.82, 0, 0.27), 0.3) + n(x, y, z), 0.13, 0.84, 0.21, 1.1], // a pear
  [(x, y, z) => K.brick(x, y, z, 0, 0.6, 0, 0.5, 1.0, 0.46, 0.18) + n(x, y, z), 0.135, 0.8, 0.21, 1.1], // a tall one
  [(x, y, z) => K.melt(K.brick(x, y, z, 0, 0.36, 0, 1.0, 0.46, 0.56, 0.21), K.ball(x, y, z, 0.1, 0.55, 0, 0.24), 0.25) + n(x, y, z), 0.2, 0.42, 0.27, 0.78], // a bun
]; };
const HATS = { // drawn around the top of the head
  jelly(m) { m.ink('#2fb9a8').drum([[0.35, -0.10], [0.37, -0.02], [0.33, 0.12], [0.2, 0.22], [0, 0.25]], 20).ink('#7fe3d2').drum([[0.35, -0.13], [0.40, -0.09], [0.40, -0.03], [0.36, 0]], 20); for (const [x, y, r] of [[-0.12, 0.36, 0.05], [0.1, 0.42, 0.065]]) { m.ink('#2fb9a8').tube([[x * 0.6, 0.2, 0], [x, y, 0]], 0.015, 5); m.ink('#9bf0e0').drum(ballLine(x, y, r), 10); } },
  nut(m) { m.ink('#a9a8b8').drum([[0.14, 0.0], [0.3, 0.0], [0.33, 0.04], [0.33, 0.16], [0.3, 0.2], [0.14, 0.2], [0.14, 0.0]], 6); },
  cone(m) { m.ink('#f0357e').drum([[0.24, -0.04], [0.13, 0.24]], 18).ink('#fff3d8').drum([[0.13, 0.24], [0.085, 0.34]], 18).ink('#f0357e').drum([[0.085, 0.34], [0.01, 0.52]], 18).ink('#ffc021').drum(ballLine(0, 0.54, 0.07), 10); },
  cap(m) { m.ink('#c22018').drum([[0.29, -0.06], [0.3, 0.02], [0.24, 0.13], [0.1, 0.18], [0, 0.19]], 20).ink('#fff3d8').box(0, -0.03, 0.34, 0.34, 0.035, 0.26, 0.015); },
  hard(m) { m.ink('#ffc021').drum([[0.4, -0.05], [0.4, -0.02], [0.31, 0.0], [0.29, 0.12], [0.18, 0.22], [0, 0.25]], 20).box(0, 0.12, 0, 0.09, 0.3, 0.5, 0.03).ink('#fff6d8').box(0, 0.08, 0.3, 0.14, 0.12, 0.05, 0.02); },
  bow(m) { m.ink('#2d62c9').box(0, 0.04, 0.05, 0.11, 0.11, 0.1, 0.03); for (const s of [-1, 1]) m.sheet((u, v) => { const a = v * 2 * PI, r = 0.03 + 0.11 * u; return [s * (0.05 + 0.24 * u), 0.05 + sin(a) * r * (s > 0 ? 1 : -1), 0.05 + cos(a) * 0.055 * (0.4 + u)]; }, 3, 12); },
};
function ballLine(x, y, r) { void x; return Array.from({ length: 7 }, (_, i) => [r * sin((i / 6) * PI), y - r * cos((i / 6) * PI)]); }
function fellows(ctx) {
  const { T, L, scene, shape: K, mats } = ctx, n = max(1, L.friends.length), plastic = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 }), fluff = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.75, sheen: 0.6, sheenColor: new T.Color('#ffb066') });
  const geo = (m) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(m.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(m.N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(m.C, 3)); g.setIndex(m.I); return g; };
  const many = (g, mat, count, shadow = true) => { const o = new T.InstancedMesh(g, mat, count); o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; o.count = 0; scene.add(o); return o; };
  const B = BODIES(K), bodies = B.map(([f]) => { const p = K.soft('foam', 'fellow', f, [[-0.62, -0.1, -0.5], [0.62, 1.25, 0.5]], 0.045).geometry; p.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(p.attributes.position.count), 1)); return many(p, mats.foam, n); });
  // eye: white ball, pink-brown ring, pupil, spark; looks to +z
  const eye = new Mass(); eye.at(K.at(0, 0, 0, PI / 2, 0, 0)); const cap = (a0, a1, r, c, k) => { eye.ink(c); eye.drum(Array.from({ length: k + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / k; return [r * sin(a), -r * cos(a)]; }), 22); }; eye.at(K.at(0, 0, 0, -PI / 2, 0, 0)); cap(0, 0.46, 1.012, '#0d0710', 3); cap(0.46, 0.80, 1.006, '#a8461a', 2); cap(0.78, 0.84, 1.004, '#3a160c', 1); cap(0.84, PI * 0.8, 1, '#fffaf2', 6); eye.at(K.at(-0.22, 0.28, 0.955, -0.27, -0.22, 0)).ink('#ffffff').drum([[0.17, 0], [0.12, 0.05], [0, 0.07]].map(([r, y]) => [r, y]), 10); smooth(eye);
  const shell = new Mass(); shell.ink('#6b2408').drum([[1.04, -0.07], [1.12, -0.06], [1.12, 0.05], [1.09, 0.07]], 22); shell.ink('#f07a22').drum(Array.from({ length: 8 }, (_, i) => [1.09 * cos((i / 7) * PI / 2), 1.09 * sin((i / 7) * PI / 2)]), 22); smooth(shell); const lidGeo = geo(shell);
  const mouth = new Mass(); mouth.ink('#3a0d22'); { const o = mouth.v(0, 0, 0.02, 0, 0, 1); for (let i = 0; i <= 14; i++) { const a = PI + (i / 14) * PI; mouth.v(cos(a), sin(a) * 0.95, 0, 0, 0, 1); } for (let i = 0; i < 14; i++) mouth.I.push(o, o + 1 + i, o + 2 + i); } mouth.ink('#ff5a86').at(K.at(0, -0.62, 0.035)); { const o = mouth.v(0, 0, 0, 0, 0, 1); for (let i = 0; i <= 12; i++) { const a = (i / 12) * 2 * PI; mouth.v(cos(a) * 0.45, sin(a) * 0.24, 0, 0, 0, 1); } for (let i = 0; i < 12; i++) mouth.I.push(o, o + 1 + i, o + 2 + i); }
  const boot = new Mass();  boot.ink('#23418f').drum([[0.0, 0], [0.13, 0], [0.155, 0.03], [0.14, 0.11], [0.08, 0.17], [0, 0.18]], 14); boot.ink('#fff3d8').drum([[0.15, 0.0], [0.165, 0.012], [0.165, 0.035], [0.15, 0.05]], 14); for (let i = 0; i < boot.P.length; i += 3) { if (boot.P[i + 2] > 0) boot.P[i + 2] *= 1.45; } smooth(boot, 0.2);
  const arm = new Mass(); arm.ink('#f07a22').drum([[0, -0.36], [0.075, -0.33], [0.1, -0.26], [0.075, -0.17], [0.05, -0.08], [0.055, 0], [0, 0.04]], 10); smooth(arm);
  const eyes = many(geo(eye), plastic, n * 2, false), lids = many(lidGeo, fluff, n * 2, false), smiles = many(geo(mouth), plastic, n, false), boots = many(geo(boot), plastic, n * 2), arms = many(geo(arm), fluff, n * 2), hats = Object.values(HATS).map((draw) => { const m = new Mass(); draw(m); return many(geo(smooth(m, 0.6)), plastic, n); });
  const root = new T.Object3D(), part = new T.Object3D(), M = new T.Matrix4(), un = {}; root.rotation.order = part.rotation.order = 'YXZ'; const put = (o, i, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => { part.position.set(x, y, z); part.rotation.set(rx, ry, rz); part.scale.set(sx, sy, sz); part.updateMatrix(); o.setMatrixAt(i, M.multiplyMatrices(root.matrix, part.matrix)); };
  const LOOKS = L.friends.map((f, i) => { const h = hash(f.id); return { body: (h + i) % 5, hat: (h * 3 + i * 2) % 7, habit: (i + h) % 6, seed: rnd(h) * 10, size: 0.92 + 0.22 * rnd(h + 3), s: { x: f.x, y: f.y, z: f.z, yaw: f.yaw, sq: 0, sv: 0, v: 0, back: 0, wasY: f.y, show: 1, go: 0, air: false } }; });
  // His footsteps: one every 0.3 m, on the ground or in the air.
  const N = 160, trail = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, air: false })); let head = 0, steps = 0; const restart = () => { steps = 0; for (const l of LOOKS) l.s.back = 0; }; ctx.on('restart', restart);
  const walk = () => { const h = L.me, a = trail[head]; if (steps && hypot(h.x - a.x, h.y - a.y, h.z - a.z) < 0.3) return; if (steps && hypot(h.x - a.x, h.z - a.z) > 9) steps = 0; const st = L.s.hero.state; if (st === 'fall' || st === 'dead') return; head = (head + 1) % N; const p = trail[head]; p.x = h.x; p.y = h.y; p.z = h.z; p.air = st !== 'ground' && st !== 'press'; steps = min(N, steps + 1); };
  const order = []; const by = (a, b) => (L.friends[b].t ?? 0) - (L.friends[a].t ?? 0);
  return { count: () => L.friends.length, tick(dt, t) {
    walk(); const h = L.me, cam = ctx.camera.position; let nb = bodies.map(() => 0), nh = hats.map(() => 0), k = 0; void nb; for (const b of bodies) b.count = 0; for (const o of hats) o.count = 0;
    order.length = 0; for (let i = 0; i < L.friends.length && i < LOOKS.length; i++) if (L.friends[i].free) order.push(i); order.sort(by);
    for (let i = 0; i < L.friends.length && i < LOOKS.length; i++) {
      const f = L.friends[i], me = LOOKS[i], s = me.s; if (f.away) continue; const [, ex, ey, ez, top] = B[me.body], age = f.free ? t - (f.t ?? t) : 0, rank = f.free ? order.indexOf(i) : -1, T0 = t + me.seed, still = ctx.calm;
      let x = f.x, y = f.y, z = f.z, yaw = s.yaw, jump = 0, sway = 0, wave = 0, legs = 0, glee = 0, blink = 0, sq = 0, up = 0, spin = 0, duck = 0, near = hypot(h.x - s.x, h.z - s.z), face = null, size = me.size;
      blink = (T0 * 0.31) % 1 > 0.955 || (T0 * 0.31 + 0.07) % 1 > 0.975 ? 1 : 0;
      if (!f.free) {
        if (f.hop) { up = 1; glee = 1; } else if (f.captive) { wave = near < 14 ? 1 : 0; sway = 0.08 * sin(T0 * 3); jump = near < 14 ? 0.12 * abs(sin(T0 * 6)) : 0; face = near < 16 ? 0 : null; }
        else if (f.jar) { const u = T0 * (near < 9 ? 1.5 : 0.8), tri = abs(((u % 2) + 2) % 2 - 1) * 2 - 1, hit = max(0, abs(tri) - 0.82) / 0.18; x += cos(f.yaw) * tri * 0.2; z -= sin(f.yaw) * tri * 0.2; jump = 0.26 * abs(sin(u * PI)) ; sq = hit * 0.35; glee = near < 9 ? 0.7 : 0.1; face = near < 12 ? 0 : null; sway = -tri * 0.18; size = min(size, 0.95); if (hit > 0.5 && !s.hit && near < 9) ctx.sound?.play?.('tink', x, y, z, 0.35); s.hit = hit > 0.5; wave = near < 9 ? 0.6 : 0; }
        else if (near < 4.5 && abs(h.y - f.y) < 4) { glee = 1; wave = 1; up = 0.5; jump = 0.35 * abs(sin(T0 * 7)); face = 0; }
        else { const c = (T0 % 9) / 9; if (me.habit === 0) { wave = c < 0.35 ? 1 : 0; face = near < 20 ? 0 : null; } else if (me.habit === 1) duck = c < 0.6 ? 0.55 : 0; else if (me.habit === 2) jump = c < 0.3 ? 0.4 * abs(sin(c * 10 * PI)) : 0; else if (me.habit === 3) { blink = max(blink, c < 0.75 ? 0.92 : 0); sway = 0.1 * sin(T0 * 0.9); sq = 0.06 * sin(T0 * 1.8); } else if (me.habit === 4) { sway = 0.22 * sin(T0 * 4); jump = 0.07 * abs(sin(T0 * 4)); wave = 0.3 + 0.3 * sin(T0 * 4); } else { s.yaw = f.yaw + 0.8 * sin(T0 * 0.7); } if (face === null && me.habit !== 5) yaw = f.yaw; }
        s.x = x; s.y = y; s.z = z; s.show = 1; s.back = 0;
      } else if (L.won) { const a = (i / L.friends.length) * 2 * PI + 0.5, r = 3.6 + (i % 2) * 1.2; x = -16 + sin(a) * r; y = 28.6; z = 1 + cos(a) * r; jump = 0.7 * abs(sin(T0 * 6)); glee = 1; up = 1; face = 0; s.show = min(1, s.show + dt * 2); }
      else if (age < 1.7) { const u = age / 1.7; jump = 1.15 * abs(sin(u * 2 * PI)) * (1 - u * 0.35); spin = u < 0.5 ? u * 4 * PI : 0; glee = 1; up = 1; x = s.x; z = s.z; y = f.y; face = u > 0.5 ? 0 : null; }
      else if (rank < FOLLOW && !(L.flags.chute && h.y < 34)) { // in his footsteps
        const want = 4 + rank * 3.2; s.back += (want - s.back) * (1 - exp(-dt * 2.2)); const j = min(steps - 1, s.back), p = trail[(head - floor(max(0, j)) + N * 2) % N]; let gy = p.y, air = p.air; if (!air && !still) { const g = floorAt(L.solids, p.x, p.z, p.y + 1.4, 0.05, 0, un)?.y; if (g === undefined || g < p.y - 2.2) { s.back = max(1.2, s.back - dt * 30); air = true; } else gy = g; }
        if (steps < 3) { gy = h.y; } const far = hypot(p.x - s.x, p.z - s.z), kf = 1 - exp(-dt * (far > 6 ? 30 : 13)); const ox = s.x, oz = s.z; s.x += (p.x + 0.35 * sin(rank * 2.4 + 1) - s.x) * kf; s.z += (p.z + 0.35 * cos(rank * 2.4 + 1) - s.z) * kf; s.y += (gy - s.y) * (1 - exp(-dt * 18)); s.v += ((dt ? hypot(s.x - ox, s.z - oz) / dt : 0) - s.v) * min(1, dt * 10);
        x = s.x; y = s.y; z = s.z; s.show = min(1, s.show + dt * 3); legs = min(1, s.v / 3); up = air ? 1 : 0; glee = 0.6 + 0.4 * up; if (s.v > 0.6 && dt) face = atan2(s.x - ox, s.z - oz) - 10; else { face = 0; jump = (T0 % 5) < 0.7 ? 0.3 * abs(sin((T0 % 5) / 0.7 * PI)) : 0; } if (legs > 0.3 && !air) jump = 0.13 * abs(sin(T0 * 11 + rank)); s.air = air;
      } else if (L.flags.chute && L.chute) { const line = L.chute.line, q = 6 + ((i * 11) % (line.length - 12)), a = line[q], b = line[q + 1], l = hypot(b[0] - a[0], b[2] - a[2]) || 1, o = ((L.chute.wide ?? 4.6) / 2 + 0.55) * (i % 2 ? 1 : -1); x = a[0] + ((b[2] - a[2]) / l) * o; y = a[1] + 1.45; z = a[2] - ((b[0] - a[0]) / l) * o; jump = 0.5 * abs(sin(T0 * 6)); up = 1; glee = 1; face = 0; s.x = x; s.y = y; s.z = z; s.show = min(1, s.show + dt * 3); }
      else { s.show = max(0, s.show - dt * 2.5); x = s.x; y = s.y; z = s.z; wave = 1; glee = 1; jump = 0.4 * abs(sin(T0 * 7)); }
      if (s.show <= 0.01 || hypot(x - cam.x, y - cam.y, z - cam.z) > 75) continue;
      if (face !== null) yaw = face > -4 ? atan2(h.x - x, h.z - z) : face + 10; let dy = yaw - s.yaw; dy = atan2(sin(dy), cos(dy)); s.yaw += dy * (1 - exp(-dt * 9)) + (dt ? 0 : dy);
      if (still) { jump *= 0.3; sway *= 0.4; } // soft body: squashes when he comes down
      const vy = dt ? (y + jump - s.wasY) / dt : 0; s.wasY = y + jump; s.sv += ((clamp(-vy * 0.035, -0.28, 0.28) + sq - s.sq) * 260 - s.sv * 15) * min(dt, 0.02); s.sq = clamp(s.sq + s.sv * min(dt, 0.02), -0.35, 0.45); const H = 1 - s.sq * 0.8 - duck * 0.45, W = 1 / sqrt(max(0.4, H)), pop = s.show * (f.free && age < 0.25 ? 0.7 + age * 1.2 : 1) * size;
      root.position.set(x, y + jump, z); root.rotation.set(legs * 0.16, s.yaw + spin, sway); root.scale.setScalar(pop); root.updateMatrix();
      const body = bodies[me.body], run = T0 * 13, foot = legs * 0.22; put(body, body.count++, 0, 0.06, 0, 0, 0, 0, W, H, W);
      const Y = 0.06 + ey * H, E = 0.135 + 0.02 * (me.body % 3), lx = clamp(-atan2(sin(atan2(h.x - x, h.z - z) - s.yaw), cos(atan2(h.x - x, h.z - z) - s.yaw)), -0.55, 0.55) * (near < 16 ? -1 : 0), ly = clamp((h.y + 0.9 - y - Y) * -0.18, -0.4, 0.4) * (near < 16 ? 1 : 0), shut = max(blink, glee > 0.95 && (T0 * 0.7) % 1 > 0.7 ? 0.55 : 0, f.captive && !f.hop ? 0.18 : 0);
      for (const d of [-1, 1]) { const q = k * 2 + (d > 0 ? 1 : 0); put(eyes, q, d * ex * W, Y, ez * W, ly, lx, 0, E, E * (1 + 0.12 * glee), E * 0.8); put(lids, q, d * ex * W, Y, ez * W, -1.25 + shut * 2.05, 0, d * 0.12, E, E, E * 0.86);
        put(boots, q, d * 0.19 * W, max(0, sin(run + (d > 0 ? PI : 0))) * foot * 0.7, cos(run + (d > 0 ? PI : 0)) * foot + 0.04, jump > 0.1 || up ? 0.35 : 0, d * 0.25, 0, 1);
        const lift = max(up, d > 0 ? wave : 0), flap = lift ? 0.35 * sin(T0 * (wave && d > 0 ? 11 : 15) + d) : 0, side = me.body === 0 || me.body === 4 ? 0.44 : me.body === 1 ? 0.4 : me.body === 2 ? 0.3 : 0.25; put(arms, q, d * side * W, 0.06 + (ey - 0.14) * H, 0.02, legs * 0.8 * sin(run + d), 0, d * (0.45 + lift * 2.1 + flap), 1, 1.05, 1); }
      const wide = 0.075 + 0.045 * glee; put(smiles, k, 0, Y - E * 1.02, (ez + (me.body === 1 ? 0.04 : 0.055)) * W, me.body === 1 ? 0.12 : 0, 0, 0, wide, wide * (0.28 + 0.95 * glee), 1);
      if (me.hat < hats.length) { const o = hats[me.hat]; put(o, o.count++, me.hat === 5 ? 0.16 : 0, 0.06 + top * H + max(0, -s.sq) * 0.35, 0, 0, 0.2, me.hat === 5 ? -0.25 : 0.1 * sin(me.seed), W * (me.body === 3 || me.body === 2 ? 0.86 : 1)); } k++;
    }
    void nh; eyes.count = lids.count = boots.count = arms.count = k * 2; smiles.count = k; for (const o of [eyes, lids, boots, arms, smiles, ...bodies, ...hats]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; }
  } };
}
// Soft normals: points that share a place and nearly a direction share a normal.
function smooth(m, limit = 0.45) { const by = new Map(), { P, N } = m, out = N.slice(); for (let i = 0; i < P.length; i += 3) { const k = `${Math.round(P[i] * 2000)},${Math.round(P[i + 1] * 2000)},${Math.round(P[i + 2] * 2000)}`; by.has(k) ? by.get(k).push(i) : by.set(k, [i]); }
  for (const l of by.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (N[i] * N[j] + N[i + 1] * N[j + 1] + N[i + 2] * N[j + 2] > limit) { x += N[j]; y += N[j + 1]; z += N[j + 2]; } const d = hypot(x, y, z) || 1; out[i] = x / d; out[i + 1] = y / d; out[i + 2] = z / d; } m.N = out; return m; }
