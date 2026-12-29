// What the level itself throws into the air. fx = the bullies' effects (bullies-v2/fx/README.md); drops, sparkles and paper are three small pools of our own, one draw each, none at rest.
//   ctx.effects.drops({x,y,z}, n, speed, up, size?, color?)   blobs of slime (or another color) that fly, fall and stop at the floor      splash({x,y,z}, power)  crown of drops, ring and mist
//   ctx.effects.stars({x,y,z}, n, speed, color?)   little four-pointed sparkles       paper({x,y,z}, n, speed)   confetti
import { floorAt } from '../../../game/src/game/course/solids.js';
const { sin, cos, PI, random, min, max, exp, hypot } = Math,
  rnd = (a = 1) => (random() * 2 - 1) * a;
export default function (ctx) {
  const { fx, L, T, scene, calm } = ctx,
    H = L.me,
    un = {},
    few = calm ? 0.4 : 1;
  // ---- slime drops: stretched along their way, thick and bright
  const ND = 260,
    D = Array.from({ length: ND }, () => ({
      on: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      r: 0,
      t: 0,
      g: 0,
      color: new T.Color(),
      flat: 0,
    }));
  let nd = 0,
    live = false;
  const mat = new T.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.1,
    clearcoat: 1,
    emissive: '#3f7a00',
    emissiveIntensity: 0.55,
  });
  const dm = new T.InstancedMesh(new T.SphereGeometry(1, 12, 9), mat, ND),
    M = new T.Matrix4(),
    P = new T.Vector3(),
    Q = new T.Quaternion(),
    S = new T.Vector3(),
    V = new T.Vector3(),
    UP = new T.Vector3(0, 1, 0),
    COLORS = [new T.Color('#9be80f'), new T.Color('#c6ff3a'), new T.Color('#6bb800')],
    tint = new T.Color();
  dm.frustumCulled = false;
  dm.visible = false;
  dm.setColorAt(0, COLORS[0]);
  dm.instanceMatrix.setUsage(T.DynamicDrawUsage);
  dm.instanceColor.setUsage(T.DynamicDrawUsage);
  scene.add(dm);
  const drops = (e, n, speed = 4, up = 4, size = 0.09, color) => {
    n = Math.ceil(n * few);
    for (let i = 0; i < n; i++) {
      const d = D[nd++ % ND],
        a = random() * 2 * PI,
        v = speed * (0.35 + 0.75 * random());
      Object.assign(d, {
        on: true,
        x: e.x,
        y: e.y,
        z: e.z,
        vx: cos(a) * v,
        vz: sin(a) * v,
        vy: up * (0.55 + 0.7 * random()),
        r: size * (0.5 + 0.9 * random() ** 2),
        t: 0,
        flat: 0,
      });
      d.g = floorAt(L.solids, d.x + d.vx * 0.5, d.z + d.vz * 0.5, d.y + 0.6, 0, 0, un)?.y ?? -99;
      const p = L.poolAt(d.x, d.y + 0.5, d.z);
      if (p && p.y > d.g) d.g = p.y - 0.12;
      d.color.copy(color ? tint.set(color) : COLORS[i % 3]);
    }
    live = true;
  };
  // ---- sparkles and paper: quads that face us / tumble
  const NS = 220,
    A = Array.from({ length: NS }, () => ({
      t: 1,
      life: 1,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      r: 0,
      kind: 0,
      turn: 0,
      spin: 0,
      red: 1,
      green: 1,
      blue: 1,
    }));
  let ns = 0;
  const quad = new T.PlaneGeometry(2, 2),
    g = new T.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  const at = new T.InstancedBufferAttribute(new Float32Array(NS * 4), 4),
    way = new T.InstancedBufferAttribute(new Float32Array(NS * 4), 4),
    ink = new T.InstancedBufferAttribute(new Float32Array(NS * 3), 3);
  for (const a of [at, way, ink]) a.setUsage(T.DynamicDrawUsage);
  g.setAttribute('at', at);
  g.setAttribute('way', way);
  g.setAttribute('ink', ink);
  const sm = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader:
        'attribute vec4 at,way;attribute vec3 ink;varying vec2 q;varying vec3 c;varying vec2 w;void main(){q=position.xy;c=ink;w=way.xy;float a=way.z,s=sin(a),k=cos(a);vec2 p=mat2(k,s,-s,k)*(q*vec2(1.,mix(1.,cos(way.w)*.55,way.x)));vec4 v=viewMatrix*vec4(at.xyz,1.);v.xy+=p*at.w;gl_Position=projectionMatrix*v;}',
      fragmentShader:
        'varying vec2 q,w;varying vec3 c;void main(){if(w.x>.5){gl_FragColor=vec4(c*w.y,w.y);}else{vec2 a=abs(q);float s=max(0.,1.-(a.x*a.y*22.+length(q)*1.02)),k=s*s*w.y;gl_FragColor=vec4(mix(c,vec3(1.),s*.7)*k*1.6,k*.25);}}',
    }),
  );
  sm.frustumCulled = false;
  sm.renderOrder = 6;
  sm.visible = false;
  scene.add(sm);
  const bit = (e, kind, v, up, r, life, color, wide = 0.2) => {
    const s = A[ns++ % NS],
      a = random() * 2 * PI,
      h = rnd();
    tint.set(color);
    Object.assign(s, {
      t: 0,
      life: life * (0.7 + 0.6 * random()),
      x: e.x + rnd(wide),
      y: e.y + rnd(wide),
      z: e.z + rnd(wide),
      vx: cos(a) * v * (0.4 + 0.6 * random()),
      vz: sin(a) * v * (0.4 + 0.6 * random()),
      vy: up * (0.5 + 0.6 * random()) + h * v * 0.4,
      r: r * (0.6 + 0.8 * random()),
      kind,
      turn: random() * 6,
      spin: rnd(kind ? 9 : 3),
      red: tint.r,
      green: tint.g,
      blue: tint.b,
    });
  };
  const stars = (e, n, v = 2, color = '#bff2ff', r = 0.2, up = 0.5) => {
      for (let i = 0; i < n * few; i++) bit(e, 0, v, up, r, 0.55, color);
    },
    PAPER = ['#f0357e', '#ffc021', '#1fa6bd', '#fff3d8', '#7a3596', '#ff8a2a'],
    paper = (e, n, v = 5, up = 8) => {
      for (let i = 0; i < n * few; i++) bit(e, 1, v, up, 0.11, 3.4, PAPER[i % 6]);
    };
  const p = { x: 0, y: 0, z: 0, kind: 'dust', n: 4, r: 0.3, speed: 1.2 },
    puff = (e, kind, n, r = 0.28, speed = 1.2, dy = 0) => {
      p.x = e.x;
      p.y = e.y + dy;
      p.z = e.z;
      p.kind = kind;
      p.n = n;
      p.r = r;
      p.speed = speed;
      fx.emit('puff', p);
    };
  const near = (e, d = 45) => hypot(e.x - H.x, e.y - H.y, e.z - H.z) < d,
    splash = (e, k = 1) => {
      drops(e, 16 * k, 2.6 * (0.7 + 0.3 * k), 4.6 * (0.7 + 0.3 * k), 0.11);
      drops(e, 8 * k, 1, 6.5, 0.08);
      puff(e, 'steam', 3, 0.3 * k, 0.9, 0.1);
    };
  const wet = () => {
    const f = L.s.hero.floor;
    if (!f) return false;
    for (const s of L.sponges) if (s.solid === f) return s.w > 0.3;
    return f.skin === 'mat';
  };
  const on = (n, f) => ctx.on(n, (e) => near(e) && f(e));
  on('land', (e) => {
    const k = min(1, (e.power ?? 6) / 16);
    if (wet()) drops(e, 6 + 10 * k, 2.4, 2.2, 0.06);
    else if (k > 0.25) puff(e, 'dust', 3 + Math.round(4 * k), 0.16 + 0.16 * k, 0.8 + 0.8 * k);
  });
  on('step', (e) => {
    if (wet()) drops(e, 2, 1.1, 1.5, 0.045);
  });
  on('skid', (e) => puff(e, 'dust', 3, 0.2, 1));
  on('jump', (e) => puff(e, 'dust', 2, 0.15, 0.7));
  on('handup', (e) => stars({ x: e.x, y: e.y + 0.2, z: e.z }, 7, 1.6, '#ff8ac4', 0.18, -0.6));
  on('bounce', (e) => puff(e, 'steam', 3, 0.2, 1.3));
  on('gem', (e) => stars(e, 7, 1.7, e.n % 25 ? '#a9ecff' : '#ffd45c', e.n % 25 ? 0.2 : 0.32));
  on('heal', () => stars({ x: H.x, y: H.y + 1, z: H.z }, 14, 1.4, '#ff7ab8', 0.24, 1.6));
  on('friend', (e) => {
    stars(e, 16, 2.6, '#ffd45c', 0.3, 1.4);
    paper(e, 14, 2.4, 5);
  });
  on('check', (e) => {
    stars({ x: e.x, y: e.y + 1.4, z: e.z }, 18, 2.6, '#ffc25c', 0.28, 1.2);
  });
  on('jar', (e) => {
    fx.emit('chips', {
      x: e.x,
      y: e.y,
      z: e.z,
      n: 16,
      speed: 4.4,
      colors: ['#dfe6ff', '#b9b2dc', '#f1ecff'],
      size: 0.1,
    });
    stars(e, 10, 3, '#e8e4ff', 0.26);
  });
  on('squirt', (e) => {
    const a = e.yaw ?? H.turn ?? 0;
    drops(e, 16, 1.4, 3.4, 0.09);
    for (let i = 0; i < 12 * few; i++) {
      const d = D[(nd - 1 - i + ND * 2) % ND],
        v = 5 + 4 * random();
      d.vx = sin(a) * v + rnd(1.2);
      d.vz = cos(a) * v + rnd(1.2);
      d.vy = 2 + 2 * random();
    }
    puff(e, 'steam', 2, 0.25, 1);
  });
  on('squish', (e) => drops(e, 7, 2.2, 2.4, 0.06));
  on('soaked', (e) => drops(e, 8, 1.6, 3, 0.08));
  on('plop', (e) => splash(e, 1.2));
  on('boing', (e) => puff(e, 'steam', 4, 0.24, 1.6));
  on('pop', (e) => {
    drops(e, 14, 3, 3.4, 0.08);
    stars(e, 6, 2.4, '#e4ff9a', 0.22);
  });
  on('blub', (e) => drops(e, 4, 0.9, 2.4, 0.07));
  on('spit', (e) => drops(e, 8, 2, 2, 0.08));
  on('flop', (e) => drops(e, 12, 2.4, 3, 0.09));
  on('stamp', (e) => puff(e, 'dust', 6, 0.35, 1.8));
  on('press', (e) => puff(e, 'steam', 8, 0.5, 2));
  on('hiss', (e) => puff(e, 'steam', 4, 0.3, 1.4));
  on('surrender', (e) => {
    stars({ x: e.x, y: e.y + 2, z: e.z }, 12, 2, '#ffffff', 0.26);
  });
  on('cough', (e) => drops(e, 6, 1.6, 2, 0.07));
  on('valve', (e) => {
    puff(e, 'steam', 6, 0.4, 2.2);
  });
  ctx.on('drain', (e) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI;
      puff({ x: e.x + sin(a) * 9, y: e.y - 1, z: e.z + cos(a) * 9 }, 'steam', 5, 0.8, 3);
    }
  });
  ctx.on('won', () => {
    const go = (i) => {
      paper({ x: H.x + rnd(3), y: H.y + 1.5, z: H.z + rnd(3) }, 36, 5, 9);
      stars({ x: H.x, y: H.y + 2, z: H.z }, 14, 4, '#ffd45c', 0.35, 3);
      if (i < 5) L.later(0.55, () => go(i + 1));
    };
    go(0);
  });
  ctx.on('boom', (e) => fx.emit('blast', { x: e.x, y: e.y, z: e.z, r: e.power ?? 2 }));
  ctx.on('ko', (e) => fx.emit('blast', { x: e.x, y: e.y + 0.9, z: e.z, r: 1.3, colors: ['red', 'yellow', 'blue'] }));
  ctx.on('clink', (e) => fx.emit('clink', { x: e.x, y: e.y, z: e.z, dir: [-sin(H.turn), 0, -cos(H.turn)] }));
  ctx.on('fall', (e) => {
    splash({ x: e.x, y: (L.poolAt(e.x, e.y + 1, e.z)?.y ?? e.y) + 0.1, z: e.z }, 2);
  });
  const rollers = L.things.filter((t) => t.view === 'wringer' || t.view === 'gatewringer');
  let grind = 0;
  return {
    drops,
    stars,
    paper,
    splash,
    puff,
    tick(dt, t) {
      // Rollers press the last wet out of the mat: a drop now and then, near him only.
      if ((grind -= dt) < 0) {
        grind = 0.16;
        for (const r of rollers)
          if (near(r.at, 22) && random() < 0.4)
            drops({ x: r.at.x + rnd(0.5), y: r.at.y + 0.1, z: r.at.z + rnd((r.wide ?? 4) / 2) }, 1, 0.7, 1.6, 0.06);
      }
      // Only those in the air are drawn: they are written to the front of the list.
      if (live) {
        let n = 0;
        for (let i = 0; i < ND; i++) {
          const d = D[i];
          if (!d.on) continue;
          d.t += dt;
          if (!d.flat) {
            d.vy -= 15 * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.z += d.vz * dt;
            if (d.y < d.g + 0.02 && d.vy < 0) {
              d.y = d.g + 0.02;
              d.flat = d.t;
            }
            if (d.t > 2.5) d.on = false;
          }
          const age = d.flat ? d.t - d.flat : 0;
          if (age > 0.9) d.on = false;
          const k = d.flat ? max(0, 1 - age / 0.9) : 1;
          if (d.flat) {
            Q.identity();
            S.set(d.r * 1.9 * (0.6 + 0.4 * k), d.r * 0.28 * k, d.r * 1.9 * (0.6 + 0.4 * k));
          } else {
            V.set(d.vx, d.vy, d.vz);
            const v = V.length() || 1;
            Q.setFromUnitVectors(UP, V.divideScalar(v));
            const l = 1 + min(1.3, v * 0.13);
            S.set(d.r / Math.sqrt(l), d.r * l, d.r / Math.sqrt(l));
          }
          M.compose(P.set(d.x, d.y, d.z), Q, S);
          dm.setMatrixAt(n, M);
          dm.setColorAt(n++, d.color);
        }
        dm.count = n;
        live = dm.visible = n > 0;
        dm.instanceMatrix.needsUpdate = dm.instanceColor.needsUpdate = true;
      }
      let n = 0;
      for (let i = 0; i < NS; i++) {
        const s = A[i];
        if (s.t >= s.life) continue;
        s.t += dt;
        const u = s.t / s.life;
        if (u >= 1) continue;
        if (s.kind) {
          const k = exp(-dt * 2.2);
          s.vx *= k;
          s.vz *= k;
          s.vy = s.vy * k - 2.6 * dt;
          s.x += (s.vx + sin(t * 3 + i) * 0.5) * dt;
        } else {
          const k = exp(-dt * 4);
          s.vx *= k;
          s.vz *= k;
          s.vy *= k;
          s.x += s.vx * dt;
        }
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.turn += s.spin * dt;
        const j = n * 4;
        at.array[j] = s.x;
        at.array[j + 1] = s.y;
        at.array[j + 2] = s.z;
        at.array[j + 3] = s.kind ? s.r : s.r * (u < 0.25 ? u * 4 : 1 - (u - 0.25) * 0.8);
        way.array[j] = s.kind;
        way.array[j + 1] = s.kind ? min(1, (1 - u) * 4) : 1 - u * u;
        way.array[j + 2] = s.turn;
        way.array[j + 3] = t * 7 + i;
        ink.array[n * 3] = s.red;
        ink.array[n * 3 + 1] = s.green;
        ink.array[n * 3 + 2] = s.blue;
        n++;
      }
      g.instanceCount = n;
      sm.visible = n > 0;
      if (n) at.needsUpdate = way.needsUpdate = ink.needsUpdate = true;
    },
  };
}
