// Hot drops of metal: each draws the line it flew in the last moment. White, then yellow, orange, out. They bounce on the floor and split there.
import * as T from 'three';
import { NOISE, OUT, OVER, Pool, exp, max, min, put4, random, rnd } from './pool.js';
export function makeSparks(fx, n = 420) {
  const base = new T.PlaneGeometry(2, 2),
    pool = new Pool(
      base,
      n,
      { at: 4, way: 4 },
      new T.ShaderMaterial({
        ...OVER,
        side: T.DoubleSide,
        uniforms: { uPx: { value: 0.0006 } },
        vertexShader: `attribute vec4 at,way;uniform float uPx;varying vec2 u;varying float hot,dim;void main(){hot=at.w;u=position.xy;vec4 a=viewMatrix*vec4(at.xyz,1.),b=viewMatrix*vec4(at.xyz-way.xyz,1.);
      vec2 d=a.xy/-a.z-b.xy/-b.z;float l=length(d);d=l>1e-6?d/l:vec2(1.,0.);float w=max(way.w,-a.z*uPx*.9);dim=way.w/w;vec4 p=mix(b,a,position.x*.5+.5);p.xy+=vec2(-d.y,d.x)*position.y*w*3.+d*position.x*w*1.6;gl_Position=hot>0.&&a.z<0.?projectionMatrix*p:vec4(2.,2.,2.,1.);}`,
        fragmentShader: `varying vec2 u;varying float hot,dim;${OUT}void main(){float f=u.x*.5+.5,slim=pow(f,.8)*pow(1.-f,.35)*1.75,y=abs(u.y),head=smoothstep(0.,.45,f)*(1.-smoothstep(.93,1.,f));
      float core=1.-smoothstep(.16,.36,y/max(slim,.05)),glow=pow(max(0.,1.-y),3.)*head;vec3 c=mix(vec3(.95,.16,.01),vec3(1.,.50,.06),smoothstep(.0,.4,hot));c=mix(c,vec3(1.,.90,.58),smoothstep(.45,.95,hot));
      float k=smoothstep(0.,.2,hot)*mix(.55,1.,dim),a=core*head*k;vec4 o=show(c,1.,a);o.rgb+=pow(vec3(1.,.32,.04),vec3(.45))*glow*k*.16;gl_FragColor=o;}`,
      }),
      9,
    ),
    all = Array.from({ length: n }, () => ({
      life: 0,
      long: 1,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      thick: 0.01,
      fall: 9,
    })),
    v = new T.Vector3();
  let next = 0;
  return {
    pool,
    mesh: pool.mesh,
    px: pool.mesh.material.uniforms.uPx,
    // `dir` is a unit vector.
    add(x, y, z, dir, count, speed = 5, spread = 0.5, life = 0.6, thick = 0.011, fall = 9.5) {
      if (fx.reduce) count = Math.ceil(count * 0.4);
      for (let i = 0; i < count; i++) {
        const s = all[next++ % n],
          k = speed * (0.3 + 0.9 * random());
        v.set(rnd(), rnd(), rnd()).multiplyScalar(spread * (0.3 + random()));
        s.x = x + rnd(0.015);
        s.y = y + rnd(0.015);
        s.z = z + rnd(0.015);
        s.vx = (dir.x + v.x) * k;
        s.vy = (dir.y + v.y) * k;
        s.vz = (dir.z + v.z) * k;
        s.life = s.long = life * (0.35 + 0.9 * random());
        s.thick = thick * (0.55 + 0.8 * random());
        s.fall = fall;
      }
    },
    tick(dt) {
      const drag = exp(-dt * 1.1),
        A = pool.a,
        t = 0.062;
      for (let j = 0; j < n; j++) {
        const s = all[j];
        if (s.life <= 0) continue;
        s.life -= dt;
        if (s.life <= 0) continue;
        s.vy -= s.fall * dt;
        s.vx *= drag;
        s.vy *= drag;
        s.vz *= drag;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        const h = fx.ground(s.x, s.z) + 0.015;
        if (s.y < h && s.vy < 0) {
          s.y = h;
          s.vy *= -0.38 - 0.2 * random();
          s.vx = s.vx * 0.62 + rnd(0.7);
          s.vz = s.vz * 0.62 + rnd(0.7);
          s.life -= 0.05;
        }
        const i = pool.next();
        if (i < 0) return;
        const age = s.long - s.life,
          back = min(t, age);
        put4(A.at, i, s.x, s.y, s.z, max(0, s.life / s.long));
        put4(A.way, i, s.vx * back, max(s.vy * back, 0) + min(0, s.vy * back), s.vz * back, s.thick);
      }
    },
  };
}
