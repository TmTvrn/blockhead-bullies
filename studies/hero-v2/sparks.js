// The light of his horn goes with his fists: trails while they fly, a cord while they hold on, bursts where they land. Metres.
// One mesh, one draw; everything is worked out in the vertex shader or in fixed arrays.
import * as T from 'three';
const LONG = 18,
  STRIPS = 4,
  BITS = 72,
  { min, max, sin, cos, random, PI } = Math;
export function makeSparks(calm) {
  const root = new T.Group(),
    n = STRIPS * LONG,
    pos = new Float32Array(n * 6),
    next = new Float32Array(n * 6),
    info = new Float32Array(n * 6),
    index = [];
  for (let s = 0; s < STRIPS; s++)
    for (let i = 0; i < LONG; i++) {
      const a = (s * LONG + i) * 2;
      info.set([i / (LONG - 1), -1, 0, i / (LONG - 1), 1, 0], a * 3);
      if (i < LONG - 1) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  const g = new T.BufferGeometry();
  for (const [k, a] of [
    ['position', pos],
    ['next', next],
    ['info', info],
  ])
    g.setAttribute(k, new T.BufferAttribute(a, 3).setUsage(T.DynamicDrawUsage));
  g.setIndex(index);
  const add = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide },
    ribbon = new T.Mesh(
      g,
      new T.ShaderMaterial({
        ...add,
        vertexShader: `attribute vec3 next,info;varying vec3 v;void main(){v=info;vec4 p=viewMatrix*vec4(position,1.);vec3 d=mat3(viewMatrix)*next;vec2 o=normalize(vec2(-d.y,d.x)+1e-5);float w=info.z<0.?.055:info.z*.16*(1.-info.x);p.xy+=o*info.y*w;gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying vec3 v;void main(){float e=1.-v.y*v.y,core=pow(e,6.);float a=v.z<0.?(-v.z)*(.35*e+core):v.z*pow(1.-v.x,1.6)*(.30*e*e+.55*core);gl_FragColor=vec4(mix(vec3(1.,.05,.35),vec3(1.,.75,.88),core),a);}`,
      }),
    );
  const bits = Array.from({ length: BITS }, () => ({
      age: 9,
      life: 1,
      p: new T.Vector3(),
      v: new T.Vector3(),
      s: 0,
      dust: 0,
    })),
    at = new Float32Array(BITS * 3),
    what = new Float32Array(BITS * 3);
  const pg = new T.BufferGeometry();
  pg.setAttribute('position', new T.BufferAttribute(at, 3));
  pg.setAttribute('info', new T.BufferAttribute(what, 3));
  const points = new T.Points(
    pg,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { px: { value: 900 } },
      vertexShader:
        'attribute vec3 info;uniform float px;varying vec3 v;void main(){v=info;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=px*info.x/-p.z;}',
      fragmentShader:
        'varying vec3 v;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(v.z>.5){gl_FragColor=vec4(vec3(.72,.70,.69),.17*v.y*(1.-smoothstep(.1,1.,r)));}else{float s=max(smoothstep(.34,.0,abs(q.x)*abs(q.y)*14.+r*.34),0.);gl_FragColor=vec4(mix(vec3(1.,.12,.42),vec3(1.,.9,.95),s*v.y),s*v.y);}}',
    }),
  );
  const rings = Array.from({ length: 4 }, () => {
    const m = new T.Mesh(new T.RingGeometry(0.86, 1, 48), new T.MeshBasicMaterial({ ...add, color: '#ff4f9c' }));
    m.userData.age = 9;
    m.visible = false;
    root.add(m);
    return m;
  });
  ribbon.frustumCulled = points.frustumCulled = false;
  root.add(ribbon, points);
  const hist = [0, 1].map(() => ({ p: Array.from({ length: LONG }, () => new T.Vector3()), on: 0, set: false })),
    a = new T.Vector3(),
    b = new T.Vector3();
  for (const H of hist) {
    H.c = H.p.map(() => new T.Vector3());
    H.cord = 0;
  }
  const HOLD = new Set(['zip', 'swing', 'hang', 'sling']),
    LISTS = ['position', 'next', 'info'];
  let spot = 0,
    r = 0;
  const put = (s, i, p, d, z) => {
    for (let o = 0, k = (s * LONG + i) * 6; o < 6; o += 3) {
      pos[k + o] = p.x;
      pos[k + o + 1] = p.y;
      pos[k + o + 2] = p.z;
      next[k + o] = d.x;
      next[k + o + 1] = d.y;
      next[k + o + 2] = d.z;
      info[k + o + 2] = z;
    }
  };
  const throwBits = (x, y, z, count, speed, dust) => {
    for (let i = 0; i < (calm ? count / 3 : count); i++) {
      const o = bits[spot++ % BITS],
        h = random() * 2 * PI,
        u = dust ? random() * 0.35 : random() * 2 - 0.7;
      o.age = 0;
      o.life = (dust ? 0.5 : 0.28) * (0.6 + random() * 0.8);
      o.p.set(x, y, z);
      o.v
        .set(cos(h), u, sin(h))
        .normalize()
        .multiplyScalar(speed * (0.4 + random() * 0.8));
      o.s = dust ? 0.5 : 0.24;
      o.dust = dust ? 1 : 0;
    }
  };
  const ring = (x, y, z, size, flat, camera) => {
    const m = rings[r++ % 4];
    Object.assign(m.userData, { age: 0, size, flat });
    m.position.set(x, y, z);
    if (flat) m.rotation.set(-PI / 2, 0, 0);
    else if (camera) m.quaternion.copy(camera.quaternion);
    m.visible = true;
  };
  return {
    root,
    watch(events, camera) {
      events.on('hit', (e) => {
        throwBits(e.x, e.y, e.z, 8 + 10 * (e.power ?? 0.3), 5, 0);
        ring(e.x, e.y, e.z, 0.5 + 0.7 * min(1.6, e.power ?? 0.3), false, camera);
      });
      events.on('land', (e) => {
        if ((e.power ?? 0) > 4) throwBits(e.x, (e.groundY ?? e.y) + 0.06, e.z, min(16, e.power), 2.2, 1);
      });
      events.on('skid', (e) => throwBits(e.x, (e.groundY ?? e.y) + 0.05, e.z, 5, 1.4, 1));
      events.on('step', (e) => throwBits(e.x, (e.groundY ?? e.y) + 0.04, e.z, 1, 0.7, 1));
      events.on('handup', (e) => {
        ring(e.x, e.y - 0.05, e.z, 0.9, true);
        throwBits(e.x, e.y, e.z, 8, 3, 0);
      });
      events.on('clap', (e) => ring(e.x, e.y, e.z, 0.8, false, camera));
      events.on('catch', (e) => {
        ring(e.x, e.y, e.z, 2, true);
        throwBits(e.x, e.y, e.z, 20, 6, 0);
      });
    },
    tick(dt, me, hands, waist, playing) {
      let on = false;
      for (let i = 0; i < 2; i++) {
        const h = hands[i],
          H = hist[i],
          f = me.fists[i],
          fly =
            playing &&
            f.away &&
            (f.phase === 'out' || f.phase === 'back' || (f.phase === 'latch' && me.act === 'swing'));
        h.getWorldPosition(a);
        if (!H.set || !playing) {
          for (const p of H.p) p.copy(a);
          H.set = playing;
        }
        if (dt > 0.002) {
          const last = H.p.pop();
          last.copy(a);
          H.p.unshift(last);
        }
        H.on += ((fly ? (f.phase === 'back' ? 0.45 : 1) : 0) - H.on) * min(1, dt * 14);
        for (let k = 0; k < LONG; k++)
          put(i, k, H.p[k], b.subVectors(H.p[max(0, k - 1)], H.p[min(LONG - 1, k + 1)]), H.on < 0.01 ? 0 : H.on);
        // The cord sags a little and shivers.
        const held = playing && HOLD.has(me.act) && f.away && f.phase === 'latch';
        H.cord += ((held ? 1 : 0) - H.cord) * min(1, dt * 18);
        on ||= H.on >= 0.01 || H.cord >= 0.01;
        waist.getWorldPosition(b);
        const bx = b.x,
          by = b.y + 0.18,
          bz = b.z;
        for (let k = 0; k < LONG; k++) {
          const u = k / (LONG - 1),
            wave = sin(u * PI) * 0.03 * sin(u * 16 - me.t * 38 + i);
          H.c[k].set(a.x + (bx - a.x) * u + wave, a.y + (by - a.y) * u + wave * 0.6, a.z + (bz - a.z) * u - wave);
        }
        for (let k = 0; k < LONG; k++)
          put(
            2 + i,
            k,
            H.c[k],
            b.subVectors(H.c[max(0, k - 1)], H.c[min(LONG - 1, k + 1)]),
            H.cord < 0.01 ? 0 : -H.cord,
          );
      }
      ribbon.visible = on;
      if (on) for (const k of LISTS) g.attributes[k].needsUpdate = true;
      let any = false;
      for (let i = 0; i < BITS; i++) {
        const o = bits[i];
        o.age += dt;
        const u = o.age / o.life,
          on = u < 1;
        any ||= on;
        if (on) {
          o.v.multiplyScalar(1 - min(0.9, dt * 5));
          o.v.y += (o.dust ? 0.6 : -5) * dt;
          o.p.addScaledVector(o.v, dt);
          o.p.toArray(at, i * 3);
        }
        what[i * 3] = on ? o.s * (o.dust ? 0.5 + u : 1 - u * 0.6) : 0;
        what[i * 3 + 1] = on ? 1 - u : 0;
        what[i * 3 + 2] = o.dust;
      }
      points.visible = any;
      if (any) pg.attributes.position.needsUpdate = pg.attributes.info.needsUpdate = true;
      for (const m of rings) {
        const d = m.userData;
        d.age += dt;
        const u = d.age / 0.3;
        m.visible = u < 1;
        if (m.visible) {
          m.scale.setScalar(d.size * (0.25 + 0.75 * (1 - (1 - u) ** 3)));
          m.material.opacity = (1 - u) * (calm ? 0.35 : 0.8);
        }
      }
    },
    size(h) {
      points.material.uniforms.px.value = h;
    },
  };
}
