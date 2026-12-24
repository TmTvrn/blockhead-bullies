// What flies: golden sparks, tan dust, and the pink light that streams off his horn.
// Every kind is one instanced mesh, one draw call.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';

const { max, min, exp, random, hypot } = Math;
const rnd = (a = 1) => (random() * 2 - 1) * a;
const card = () => {
  const g = new T.InstancedBufferGeometry(),
    q = new T.PlaneGeometry(2, 2);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  return g;
};
const pool = (g, name, n, size) => {
  const a = new T.InstancedBufferAttribute(new Float32Array(n * size), size);
  a.setUsage(T.DynamicDrawUsage);
  g.setAttribute(name, a);
  return a;
};

// A spark is a hot drop of metal. It draws the line that it flew during the last moment.
export function makeSparks(ground, N = 1500) {
  const g = card(),
    at = pool(g, 'at', N, 4), // place, and how hot it is: 1 white, 0 out
    way = pool(g, 'way', N, 4), // the line it draws, and how thick
    all = Array.from({ length: N }, () => ({ life: 0 })),
    mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        vertexShader: `attribute vec4 at,way;varying vec2 u;varying float hot;
          void main(){hot=at.w;u=position.xy;vec4 a=viewMatrix*vec4(at.xyz,1.),b=viewMatrix*vec4(at.xyz-way.xyz,1.);
          vec2 d=a.xy/-a.z-b.xy/-b.z;float l=length(d);d=l>1e-6?d/l:vec2(1.,0.);
          // Never thinner than a pixel or so, and dimmer instead.
          float w=max(way.w,-a.z*.0007);
          vec4 p=mix(b,a,position.x*.5+.5);p.xy+=vec2(-d.y,d.x)*position.y*w*3.2+d*position.x*w*2.;
          gl_Position=hot>0.?projectionMatrix*p:vec4(2.,2.,2.,1.);}`,
        fragmentShader: `varying vec2 u;varying float hot;void main(){
          // Pointed at both ends, thickest near the front.
          float f=u.x*.5+.5,slim=pow(f,.8)*pow(1.-f,.35)*1.75,y=abs(u.y),head=smoothstep(0.,.5,f)*(1.-smoothstep(.93,1.,f));
          float core=1.-smoothstep(.10,.34,y/max(slim,.05)),glow=pow(max(0.,1.-y),3.);
          vec3 c=mix(vec3(1.,.28,.03),vec3(1.,.62,.16),smoothstep(.0,.45,hot));c=mix(c,vec3(1.,.95,.74),smoothstep(.4,.95,hot));
          float k=smoothstep(0.,.25,hot);gl_FragColor=vec4((c*core*1.05+vec3(1.,.42,.08)*glow*.42)*head*k,1.);
          #include <colorspace_fragment>
          }`,
      }),
    );
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  let next = 0,
    limit = N;
  const v = new T.Vector3();
  const api = {
    mesh,
    limit: (n) => (limit = g.instanceCount = min(N, n)),
    // A burst from `p` along `dir` (its length is the speed): `amount` sparks. `o`: spread, life, thick.
    throw(p, dir, amount, { spread = 0.3, life = 0.7, thick = 0.012, fall = 9 } = {}) {
      const speed = dir.length() || 1;
      for (let i = 0; i < amount; i++) {
        const s = all[next++ % limit],
          k = speed * (0.35 + 0.85 * random());
        v.set(rnd(), rnd(), rnd()).multiplyScalar(spread * (0.3 + random()));
        Object.assign(s, { x: p.x + rnd(0.04), y: p.y + rnd(0.04), z: p.z + rnd(0.04), fall, vx: (dir.x / speed + v.x) * k, vy: (dir.y / speed + v.y) * k, vz: (dir.z / speed + v.z) * k, long: life * (0.4 + 0.9 * random()), thick: thick * (0.6 + 0.8 * random()) });
        s.life = s.long;
      }
    },
    step(dt) {
      const drag = exp(-dt * 0.9);
      for (const s of all) {
        if (s.life <= 0) continue;
        s.life -= dt;
        s.vy -= s.fall * dt;
        s.vx *= drag;
        s.vy *= drag;
        s.vz *= drag;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        const h = ground(s.x, s.z) + 0.02;
        if (s.y < h && s.vy < 0) {
          s.y = h;
          s.vy *= -0.42;
          s.vx *= 0.7;
          s.vz *= 0.7;
          s.life -= 0.05;
        }
      }
    },
    draw() {
      all.forEach((s, i) => {
        if (s.life <= 0) return at.setW(i, 0);
        const t = 0.075;
        at.setXYZW(i, s.x, s.y, s.z, s.life / s.long);
        way.setXYZW(i, s.vx * t, s.vy * t, s.vz * t, s.thick);
      });
      at.needsUpdate = way.needsUpdate = true;
    },
  };
  return api;
}

// A cloud of dust: a soft card that is drawn out along its way and frays into threads.
export function makeDust(ground, N = 150) {
  const g = card(),
    at = pool(g, 'at', N, 4), // place, size
    way = pool(g, 'way', N, 4), // way along which it is drawn out, and how dense
    odd = pool(g, 'odd', N, 2), // which cloud, height over the road
    all = Array.from({ length: N }, (_, i) => ({ life: 0, i })),
    mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: `attribute vec4 at,way;attribute vec2 odd;varying vec2 u,uv2;varying float dense,seed,low,sun;
          void main(){u=position.xy;dense=way.w;seed=odd.x;vec4 a=viewMatrix*vec4(at.xyz,1.),b=viewMatrix*vec4(at.xyz-way.xyz,1.);
          vec2 d=a.xy/-a.z-b.xy/-b.z;float l=length(d)*-a.z;d=l>1e-4?normalize(d):vec2(1.,0.);
          vec2 half_=vec2(at.w+l*.5,at.w*.62);uv2=u*half_/at.w;
          vec4 p=(a+b)*.5;p.xy+=(d*u.x*half_.x+vec2(-d.y,d.x)*u.y*half_.y);
          vec3 w=(inverse(viewMatrix)*p).xyz;low=w.y-at.y+odd.y;
          sun=dot(normalize(w-cameraPosition),normalize(vec3(.62,.12,-1.)));
          // Drawn a little in front, so that it does not cut into the road.
          p.xyz*=1.-.25/length(p.xyz);
          gl_Position=dense>0.?projectionMatrix*p:vec4(2.,2.,2.,1.);}`,
        fragmentShader: `varying vec2 u,uv2;varying float dense,seed,low,sun;${NOISE}
          void main(){float r=length(u*vec2(1.,1.05));if(r>1.)discard;
          float body=pow(1.-r,1.35);
          vec3 q=vec3(uv2.x*.85+seed*17.,uv2.y*2.1,seed*9.);
          float puff=fbm(q*1.5),threads=n3(vec3(uv2.x*1.1+seed*5.,uv2.y*11.+puff*2.5,seed*31.))*.6+n3(vec3(uv2.x*2.1,uv2.y*27.+puff*3.,seed*13.))*.4;
          float a=body*smoothstep(.22,.72,puff*.62+threads*.42)*(.5+1.*threads)*dense*1.7;
          a*=smoothstep(-.04,.12,low);
          vec3 c=mix(vec3(.72,.46,.40),vec3(.97,.76,.70),clamp(threads*.75+puff*.45+u.y*.18-.12,0.,1.));
          c=mix(c,vec3(1.,.78,.52),pow(max(0.,sun),6.)*.5);
          gl_FragColor=vec4(c,min(.85,a));
          #include <colorspace_fragment>
          }`,
      }),
    );
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  let next = 0,
    limit = N;
  return {
    mesh,
    limit: (n) => (limit = g.instanceCount = min(N, n)),
    throw(p, v, amount, { size = 0.32, life = 0.9, dense = 0.75, spread = 0.35 } = {}) {
      const speed = hypot(v.x, v.y, v.z);
      for (let i = 0; i < amount; i++) {
        const s = all[next++ % limit],
          k = 0.55 + 0.6 * random();
        Object.assign(s, { x: p.x + rnd(0.1), y: p.y + rnd(0.05), z: p.z + rnd(0.1), vx: v.x * k + rnd(spread) * (0.4 + speed * 0.12), vy: v.y * k + random() * spread, vz: v.z * k + rnd(spread) * (0.4 + speed * 0.12), size: size * (0.6 + 0.8 * random()), long: life * (0.6 + 0.7 * random()), dense: dense * (0.6 + 0.6 * random()), seed: random() });
        s.life = s.long;
      }
    },
    step(dt) {
      const drag = exp(-dt * 1.5);
      for (const s of all) {
        if (s.life <= 0) continue;
        s.life -= dt;
        s.vx *= drag;
        s.vz *= drag;
        s.vy = s.vy * drag + 0.25 * dt;
        s.x += s.vx * dt;
        s.y = max(ground(s.x, s.z) + 0.04, s.y + s.vy * dt);
        s.z += s.vz * dt;
      }
    },
    draw() {
      for (const s of all) {
        if (s.life <= 0) {
          way.setW(s.i, 0);
          continue;
        }
        const t = 1 - s.life / s.long,
          k = 0.16;
        at.setXYZW(s.i, s.x, s.y, s.z, s.size * (0.45 + 1.5 * t ** 0.7));
        way.setXYZW(s.i, s.vx * k, s.vy * k, s.vz * k, s.dense * min(1, t * 9) * (1 - t) ** 1.2);
        odd.setXY(s.i, s.seed, s.y - ground(s.x, s.z));
      }
      at.needsUpdate = way.needsUpdate = odd.needsUpdate = true;
    },
  };
}

// Pink streaks: thin lines of light behind the horn, like the trail of a brush.
export function makeStreaks(N = 16) {
  const g = card(),
    seed = pool(g, 'seed', N, 4),
    u = { from: { value: new T.Vector3(0, -99, 0) }, way: { value: new T.Vector3(-1, 0, 0) }, power: { value: 0 }, time: { value: 0 } },
    mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        uniforms: u,
        vertexShader: `attribute vec4 seed;uniform vec3 from,way;uniform float time;varying vec2 u;varying float s;
          void main(){u=position.xy;s=seed.w;vec4 a=viewMatrix*vec4(from,1.),b=viewMatrix*vec4(from+way,1.);
          vec2 d=normalize(b.xy/-b.z-a.xy/-a.z),n=vec2(-d.y,d.x);float L=length(way);
          float shift=fract(seed.z+time*(1.2+seed.w));
          vec4 p=mix(a,b,.12+.5*shift+(position.x*.5+.5)*(.32+.5*seed.w));
          p.xy+=n*(seed.y*(1.-.2*shift)+position.y*(.012+.03*seed.x*seed.x))*L*.55;
          gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying vec2 u;varying float s;uniform float power;void main(){float y=1.-abs(u.y);
          float a=pow(y,2.)*smoothstep(-1.,-.55,u.x)*(1.-smoothstep(-.2,1.,u.x));gl_FragColor=vec4(vec3(1.,.13,.62)*a*power*(.35+.6*s),1.);
          #include <colorspace_fragment>
          }`,
      }),
    );
  for (let i = 0; i < N; i++) seed.setXYZW(i, random(), ((i + 0.5) / N) * 1.1 - 0.55 + rnd(0.04), random(), random());
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  return {
    mesh,
    set(from, way, power) {
      u.from.value.copy(from);
      u.way.value.copy(way);
      u.power.value = power;
      mesh.visible = power > 0.01;
    },
    time: (t) => (u.time.value = t),
  };
}
