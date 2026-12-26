// The swishes: strokes that whirl round a turning blade, and the soft ghost of its teeth. Also strokes behind a rushing body and the arc of a swing.
import * as T from 'three';
import {
  OUT,
  OVER,
  Pool,
  Seat,
  TAU,
  abs,
  clamp01,
  cos,
  hash,
  max,
  min,
  paint,
  put4,
  random,
  rnd,
  sign,
  sin,
  smooth,
  square,
} from './pool.js';
// How far the real blade turns this frame. A toothed wheel that turns by more than about a third of a tooth between two pictures seems to stand or run back.
export const turnOf = (spin, dt, teeth = 12) => sign(spin) * min(abs(spin) * dt, (TAU / teeth) * 0.36);
const SLOTS = 14,
  u = new T.Vector3(),
  v = new T.Vector3(),
  mid = new T.Vector3(),
  axis = new T.Vector3(),
  q = new T.Quaternion(),
  twist = new T.Quaternion(),
  swing = new T.Quaternion(),
  base = new T.Quaternion(),
  pos = new T.Vector3(),
  size = new T.Vector3();
export function makeGhosts(n = 8) {
  // Both faces of the wheel and its rim.
  const at = [],
    idx = [],
    N = 72;
  for (const [r0, z0, r1, z1] of [
    [0, 1, 1, 1],
    [0, -1, 1, -1],
    [1, -1, 1, 1],
  ]) {
    const from = at.length / 3;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU;
      at.push(a, r0, z0, a, r1, z1);
      if (i < N) {
        const k = from + i * 2;
        idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  return new Pool(
    g,
    n,
    { mid: 4, uu: 4, vv: 4, set: 4, hue: 4 },
    new T.ShaderMaterial({
      ...OVER,
      side: T.DoubleSide,
      vertexShader: `attribute vec4 mid,uu,vv,set,hue;varying vec4 s,h;varying vec3 q;varying float rim,w;void main(){float r=mix(mid.w,1.04,position.y),c=cos(position.x),d=sin(position.x);q=vec3(c*r,d*r,0.);rim=position.z;s=set;h=hue;w=vv.w;
      vec3 n=normalize(cross(uu.xyz,vv.xyz)),p=mid.xyz+(uu.xyz*c+vv.xyz*d)*r+n*position.z*uu.w;q.z=mid.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec4 s,h;varying vec3 q;varying float rim,w;${OUT}float hs(float n){return fract(sin(n*91.7)*4375.5);}
      float tooth(float a,float f){float p=fract(a-h.w*f);return smoothstep(0.,.10,p)*smoothstep(1.-f+.02,1.-f-.16,p);}
      void main(){float r=length(q.xy),f=clamp((r-q.z)/(1.-q.z),0.,1.),dir=s.z<0.?-1.:1.,a=(atan(q.y,q.x)-s.y)/6.2831853*s.x*dir,k=abs(s.z);
        // The teeth where they just were, paler each time, melting into an even veil.
        float g=0.;for(int i=0;i<5;i++)g+=tooth(a+float(i)*.21,f)*exp2(-float(i)*.8);g*=.5;float veil=(1.-f)*.62+.10;
        float c=mix(g,veil,smoothstep(.35,1.,k)*.72)*smoothstep(1.035,.985,r);
        // Thin gleams that run round, on some rings only and never all the way.
        float ring=r*46.,fine=smoothstep(.9,.35,fwidth(ring));float i=floor(ring),e=fract(ring),on=smoothstep(.35,.95,sin((atan(q.y,q.x)-w*dir*(.6+hs(i)))*2.+hs(i+3.)*6.)*.5+.5)*step(.45,hs(i+9.));
        float gleam=fine*on*smoothstep(0.,.35,e)*smoothstep(1.,.65,e)*smoothstep(.0,.2,f)*smoothstep(1.02,.95,r);
        c*=smoothstep(.0,.10,f+.04);if(abs(rim)<.98){c=mix(.10,.20,k);gleam*=.4;}
        vec3 m=mix(h.rgb*.92,vec3(1.,.95,.80),gleam*.8);gl_FragColor=show(m,1.,clamp(c*.62+gleam*.34,0.,.9)*s.w);}`,
    }),
    5,
  );
}
export class Swish {
  constructor(fx, object, o) {
    Object.assign(this, { fx, object, spin: 0, fade: 1, r: 1, teeth: 12, hook: 0.5, ghost: 1, ...o });
    this.r0 = (o.r0 ?? this.r * 0.78) / this.r;
    this.thick = o.thick ?? this.r * 0.12;
    this.color = paint(o.color ?? 'yellow');
    this.at = new T.Vector3(...(o.at ?? [0, 0, 0]));
    this.axis = new T.Vector3(...(o.axis ?? [1, 0, 0])).normalize();
    this.a = new T.Vector3();
    this.b = new T.Vector3();
    square(this.axis, this.a, this.b);
    this.age = new Float32Array(SLOTS);
    this.life = new Float32Array(SLOTS);
    this.seed = new Float32Array(SLOTS);
    for (let i = 0; i < SLOTS; i++) {
      this.life[i] = 0.4;
      this.age[i] = (0.4 * i * 0.618) % 0.4;
      this.seed[i] = random();
    }
    this.k = 0;
    this.drift = random() * TAU;
  }
  turn(spin, dt) {
    return turnOf(spin, dt, this.teeth);
  }
  tick(dt) {
    const o = this.object,
      fx = this.fx,
      speed = abs(this.spin),
      dir = this.spin < 0 ? -1 : 1;
    this.k += (smooth(3, 32, speed) - this.k) * min(1, dt * 10);
    const k = this.k * this.fade;
    if (k < 0.004) return;
    o.updateWorldMatrix(true, false);
    // The plane follows the axis, but not the turning about it.
    const d = o.quaternion,
      along = d.x * this.axis.x + d.y * this.axis.y + d.z * this.axis.z;
    twist.set(this.axis.x * along, this.axis.y * along, this.axis.z * along, d.w);
    if (twist.lengthSq() < 1e-8) twist.identity();
    else twist.normalize();
    const angle = 2 * Math.atan2(along, d.w);
    swing.copy(d).multiply(q.copy(twist).conjugate());
    if (o.parent) o.parent.matrixWorld.decompose(pos, base, size);
    else {
      base.identity();
      size.set(1, 1, 1);
    }
    base.multiply(swing);
    const R = this.r * ((abs(size.x) + abs(size.y) + abs(size.z)) / 3) * o.scale.x;
    mid.copy(this.at).applyMatrix4(o.matrixWorld);
    u.copy(this.a).applyQuaternion(base).multiplyScalar(R);
    v.copy(this.b).applyQuaternion(base).multiplyScalar(R);
    if (this.ghost) {
      const G = fx.ghosts,
        i = G.next();
      if (i >= 0) {
        put4(G.a.mid, i, mid.x, mid.y, mid.z, this.r0);
        put4(G.a.uu, i, u.x, u.y, u.z, (this.thick / this.r) * R * 0.56);
        put4(G.a.vv, i, v.x, v.y, v.z, this.drift);
        put4(G.a.set, i, this.teeth, angle, dir * k, smooth(0.02, 0.35, k) * this.ghost);
        put4(G.a.hue, i, this.color.r, this.color.g, this.color.b, this.hook);
      }
    }
    // The strokes run slower than the blade, or the eye could not follow them.
    const face = abs(pos.copy(fx.eye).sub(mid).normalize().dot(axis.crossVectors(u, v).normalize())),
      thin = 0.45 + 0.55 * smooth(0.05, 0.6, face),
      calm = fx.reduce,
      pace = calm ? 0.35 : 1,
      w = dir * (4 + 7 * k) * pace,
      most = calm ? 5 : SLOTS;
    this.drift += dt * (2 + 5 * k) * pace;
    for (let i = 0; i < most; i++) {
      this.age[i] += dt * pace;
      if (this.age[i] >= this.life[i]) {
        this.age[i] = 0;
        this.life[i] = 0.34 + 0.3 * random();
        this.seed[i] = random();
      }
      const need = i / (SLOTS + 1),
        on = smooth(need, need + 0.16, k);
      if (on <= 0) continue;
      const s = this.seed[i],
        t = this.age[i] / this.life[i],
        bold = i % 6 === 0 ? 1 : i % 3 === 1 ? 0.45 : 0.22,
        // Two flocks on opposite sides, each a bundle of near rings, a few strays further out.
        ring = 1.06 + 0.3 * hash(s * 7 + i) * (0.45 + 0.55 * k) + (i % 5 === 4 ? 0.1 : 0),
        long = (0.7 + 1.3 * hash(s * 13)) * (0.45 + 0.75 * k),
        grow = smooth(0, 0.35, t),
        gone = smooth(0.45, 1, t),
        head =
          (i % 2) * Math.PI + (hash(s * 29) - 0.5) * 1.7 + this.life[i] * w * t + dir * long * (grow - 0.5) + 0.6 * dir,
        tail = head - dir * long * grow * (1 - gone),
        wide = min(
          R * ring * abs(head - tail) * 0.05,
          R * 0.03 * thin * bold * (0.8 + 0.5 * hash(s * 3)) * (0.7 + 0.5 * k) * (1 - 0.5 * gone),
        ),
        off = (hash(s * 5) - 0.5) * 2.2 * (this.thick / this.r) * R;
      pos
        .copy(mid)
        .addScaledVector(u, (hash(s * 17) - 0.5) * 0.1)
        .addScaledVector(v, (hash(s * 19) - 0.5) * 0.1);
      u.multiplyScalar(ring);
      v.multiplyScalar(ring);
      fx.strokes.arc(
        pos,
        u,
        v,
        tail,
        head - tail,
        wide,
        paint('cream'),
        on * (bold > 0.9 ? 0.96 : 0.86) * smooth(0, 0.1, t) * (1 - smooth(0.85, 1, t)),
        bold > 0.3 ? 1 : 0.7,
        0.42,
        s * 9 + i,
        off,
        (hash(s * 23) - 0.4) * 0.1,
        0.62,
      );
      u.multiplyScalar(1 / ring);
      v.multiplyScalar(1 / ring);
    }
  }
}
// Strokes left in the air behind a body that rushes.
const DASH = 16;
export class Dash {
  constructor(fx, object, o) {
    Object.assign(this, { fx, power: 0, r: 1, h: 1, ...o });
    this.seat = new Seat(object, o);
    this.was = new T.Vector3();
    this.v = new T.Vector3();
    this.set = false;
    this.wait = 0;
    this.next = 0;
    this.s = Array.from({ length: DASH }, () => ({
      age: 9,
      life: 1,
      p: new T.Vector3(),
      d: new T.Vector3(),
      w: 0,
      a: 0,
      long: 1,
      seed: 0,
    }));
  }
  tick(dt) {
    const { seat, fx } = this;
    seat.read();
    if (!this.set || seat.p.distanceToSquared(this.was) > 9) {
      this.was.copy(seat.p);
      this.v.set(0, 0, 0);
      this.set = true;
    }
    if (dt > 1e-4) {
      u.subVectors(seat.p, this.was).divideScalar(dt);
      this.v.lerp(u, min(1, dt * 14));
      this.was.copy(seat.p);
    }
    const V = this.v.length(),
      go = clamp01(this.power) * smooth(1.5, 7, V);
    this.wait -= dt * go * (fx.reduce ? 10 : 40);
    if (this.wait < 0 && go > 0.05) {
      this.wait = 1;
      const s = this.s[this.next++ % DASH];
      u.copy(this.v).divideScalar(V);
      square(u, axis, v);
      const a = this.next * 2.4 + rnd(0.5),
        k = 0.72 + 0.4 * random();
      s.age = 0;
      s.life = 0.26 + 0.16 * random();
      s.seed = random() * 40;
      s.w = seat.k * this.r * (this.next % 3 ? 0.022 : 0.055);
      s.d.copy(u);
      s.p
        .copy(seat.p)
        .addScaledVector(axis, cos(a) * k * this.r * seat.k)
        .addScaledVector(v, sin(a) * k * this.h * seat.k)
        .addScaledVector(u, seat.k * this.r * rnd(0.4));
      s.a = 0.92 * go ** 0.4;
      s.long = min(2.6, V * 0.16) * (0.7 + 0.6 * random());
    }
    for (let i = 0; i < DASH; i++) {
      const s = this.s[i];
      s.age += dt;
      const t = s.age / s.life;
      if (t >= 1) continue;
      const f = s.long * smooth(0, 0.35, t),
        b = s.long * smooth(0.3, 1, t) * 0.96,
        from = b - s.long * 0.4;
      fx.strokes.line(
        s.p.x + s.d.x * from,
        max(fx.ground(s.p.x, s.p.z) + 0.03, s.p.y + s.d.y * from),
        s.p.z + s.d.z * from,
        s.d.x * (f - b),
        s.d.y * (f - b),
        s.d.z * (f - b),
        0,
        0,
        0,
        s.w,
        paint('cream'),
        s.a,
        1,
        0.45,
        s.seed,
        0.7,
      );
    }
  }
}
// One swing: a broad brush arc with a few thin ones riding along, gone in a blink.
export const slashes = (fx, most = 6) => {
  const list = Array.from({ length: most }, () => ({
    age: 9,
    life: 1,
    p: new T.Vector3(),
    u: new T.Vector3(),
    v: new T.Vector3(),
    sweep: 2,
    wide: 0.1,
    r: 1,
    seed: 0,
    color: null,
  }));
  let next = 0;
  return {
    add(p, ax, way, { r = 1.2, sweep = 2.4, wide = 0.11, life = 0.28, color = 'gold' }) {
      const s = list[next++ % most];
      s.p.copy(p);
      axis.copy(ax).normalize();
      s.u.copy(way).addScaledVector(axis, -axis.dot(way));
      if (s.u.lengthSq() < 1e-6) square(axis, s.u, s.v);
      s.u.normalize();
      s.v.crossVectors(axis, s.u);
      s.u.multiplyScalar(r);
      s.v.multiplyScalar(r);
      s.age = 0;
      s.life = life;
      s.sweep = sweep;
      s.wide = wide;
      s.r = r;
      s.seed = random() * 30;
      s.color = paint(color);
    },
    tick(dt) {
      for (const s of list) {
        const t = s.age / s.life;
        s.age += dt;
        if (t >= 1) continue;
        const f = 1 - (1 - min(1, t * 1.9)) ** 3,
          b = smooth(0.25, 1, t),
          a = s.sweep * (f - 0.5),
          c = s.sweep * (b - 0.5),
          A = 1 - smooth(0.8, 1, t);
        fx.strokes.arc(
          s.p,
          s.u,
          s.v,
          c,
          a - c,
          s.wide * (1 - 0.55 * b),
          s.color,
          A * 0.9,
          0.5,
          0.3,
          s.seed,
          0,
          0.1,
          0.5,
        );
        if (!fx.reduce)
          for (let i = 0; i < 3; i++) {
            const k = 1 + (i - 1.35) * 0.13 * (1 + s.wide);
            u.copy(s.u).multiplyScalar(k);
            v.copy(s.v).multiplyScalar(k);
            fx.strokes.arc(
              s.p,
              u,
              v,
              c + s.sweep * 0.08 * i,
              (a - c) * (0.8 - 0.14 * i),
              s.wide * 0.16,
              paint('cream'),
              A * 0.95,
              0.9,
              0.35,
              s.seed + i * 3 + 1,
              0,
              0.1,
              0.6,
            );
          }
      }
    },
  };
};
