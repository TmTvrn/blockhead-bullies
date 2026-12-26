// The walker's lamps: hot glass with pressed rings, a small halo, and a cone of light in dusty air.
import * as T from 'three';
import { NOISE, OUT, OVER, Pool, Seat, clamp01, floor, hash, min, paint, put4, sin, cos, square } from './pool.js';
const u = new T.Vector3(),
  v = new T.Vector3(),
  warm = new T.Color('#ff9a3c'),
  mote = new T.Color('#ffe2ac');
export function makeBulbs(n = 12) {
  const dome = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * 1.42;
    dome.push(new T.Vector2(sin(a) / sin(1.42), 0.42 * cos(a)));
  }
  const pool = new Pool(
    new T.LatheGeometry(dome.reverse(), 36),
    n,
    { mid: 4, uu: 4, vv: 4 },
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader:
        'attribute vec4 mid,uu,vv;varying vec3 q,nn,e;varying float pw;void main(){vec3 n=normalize(cross(uu.xyz,vv.xyz));float s=length(uu.xyz);q=position;pw=mid.w;vec3 p=mid.xyz+uu.xyz*position.x+vv.xyz*position.z+n*position.y*s;nn=normalize(uu.xyz*normal.x+vv.xyz*normal.z+n*s*normal.y);e=p-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: `varying vec3 q,nn,e;varying float pw;${OUT}void main(){float r=length(q.xz);vec3 V=normalize(-e),N=normalize(nn);if(dot(N,V)<0.)N=-N;float f=pow(1.-max(0.,dot(N,V)),3.);
      // Cold glass: deep amber with the rings catching the light. Hot: white in the middle, amber towards the ring.
      float a=atan(q.z,q.x),ring=exp(-pow((r-.66)/.035,2.)),lip=exp(-pow((r-.73)/.03,2.)),rib=.5+.5*cos(a*24.);
      vec3 hot=mix(vec3(1.25,1.18,.98),vec3(1.05,.72,.20),smoothstep(.22,.58,r));hot=mix(hot,vec3(.95,.40,.04),smoothstep(.55,.92,r));
      vec3 cold=mix(vec3(.34,.17,.05),vec3(.11,.035,.010),smoothstep(.05,.9,r));cold+=.10*exp(-r*r*40.);
      vec3 c=mix(cold,hot,smoothstep(0.,1.,pw)*.98);c*=1.-.35*ring+.30*lip;c*=1.-.10*rib*smoothstep(.72,.80,r);
      vec3 R=reflect(-V,N);float sky=smoothstep(.45,.75,R.y)*.55+smoothstep(.02,.0,abs(R.x-.55)-.05)*step(-.1,R.y)*.35;c+=(vec3(.9,.95,1.)*sky*(.10+f)+f*.12)*(1.-.45*pw);
      c=mix(c,c*vec3(.35,.22,.14),smoothstep(.955,.995,r));gl_FragColor=show(c,1.,1.);}`,
    }),
    0,
  );
  return pool;
}
export function makeBeams(n = 6) {
  const uniforms = { uTime: { value: 0 }, uFloor: { value: 0 } },
    g = new T.CylinderGeometry(1, 1, 1, 28, 6, false).translate(0, 0.5, 0);
  return Object.assign(
    new Pool(
      g,
      n,
      { mid: 4, uu: 4, vv: 4, set: 4 },
      new T.ShaderMaterial({
        ...OVER,
        side: T.BackSide,
        uniforms, // the axes mirror the cylinder: these are its near walls

        vertexShader: `attribute vec4 mid,uu,vv,set;varying vec3 w;varying vec4 A,N,S;varying vec3 U,V;void main(){vec3 n=normalize(cross(uu.xyz,vv.xyz));float r=set.x+set.y*position.y*set.z;w=mid.xyz+(uu.xyz*position.x+vv.xyz*position.z)*r+n*position.y*set.z;A=mid;N=vec4(n,0.);S=set;U=uu.xyz;V=vv.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader: `varying vec3 w;varying vec4 A,N,S;varying vec3 U,V;uniform float uTime,uFloor;${NOISE}${OUT}
      float n3(vec3 p){float i=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(n2(p.xy+i*17.3),n2(p.xy+(i+1.)*17.3),f);}
      void main(){vec3 d=normalize(w-cameraPosition),p=w-A.xyz,P=vec3(dot(p,U),dot(p,V),dot(p,N.xyz)),D=vec3(dot(d,U),dot(d,V),dot(d,N.xyz));
        // How long the eye looks through the cone from here.
        float r=S.x+S.y*P.z,a=dot(D.xy,D.xy)-S.y*S.y*D.z*D.z,b=dot(P.xy,D.xy)-S.y*r*D.z,c0=min(0.,dot(P.xy,P.xy)-r*r),h=b*b-a*c0,far=99.;if(h>0.&&abs(a)>1e-5){h=sqrt(h);float t1=(-b-h)/a,t2=(-b+h)/a;if(t1>1e-3)far=t1;if(t2>1e-3)far=min(far,t2);}
        if(D.z>1e-4)far=min(far,(S.z-P.z)/D.z);else if(D.z<-1e-4)far=min(far,-P.z/D.z);far=clamp(far,0.,S.z);if(d.y<0.)far=min(far,max(0.,(uFloor-w.y)/d.y));
        float jit=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),sum=0.,st=far/9.;
        for(int i=0;i<9;i++){float t=(float(i)+jit)*st;vec3 q=P+D*t;float R=S.x+S.y*q.z,k=1.-dot(q.xy,q.xy)/(R*R),z=q.z/S.z;if(k<=0.||z<0.)continue;
          vec3 W=w+d*t;float dust=.55+.9*n3(W*1.7+vec3(uTime*.10,-uTime*.05,uTime*.07))*(.7+.6*n3(W*5.+uTime*.16)),low=smoothstep(0.,.10,W.y-uFloor);
          sum+=pow(k,1.3)*pow(1.-z,1.6)*(S.x*1.6/(S.x+R*.6))*dust*low*smoothstep(0.,.02,z);}
        // Into the beam it is a glare, not a wall.
        float I=sum*st/(S.x*2.)*.30*A.w;I=I/(1.+1.1*I);vec3 c=mix(vec3(1.,.50,.16),vec3(1.,.80,.46),smoothstep(.05,.7,I));gl_FragColor=show(c*I,.10*I,1.);}`,
      }),
      4,
    ),
    { uniforms },
  );
}
export class Lamp {
  constructor(fx, object, o) {
    Object.assign(this, { fx, power: 0, r: 0.3, lens: true, ...o });
    this.seat = new Seat(object, { dir: [0, 0, 1], ...o });
    this.k = 0;
  }
  tick(dt) {
    const { fx, seat } = this;
    seat.read();
    const d = clamp01(this.power) - this.k;
    this.k += d * min(1, dt * (d > 0 ? 22 : 7));
    const r = this.r * seat.k,
      P = seat.p,
      D = seat.d;
    square(D, u, v);
    if (this.lens) {
      const i = fx.bulbs.next();
      if (i >= 0) {
        const A = fx.bulbs.a;
        put4(A.mid, i, P.x, P.y, P.z, this.k);
        put4(A.uu, i, u.x * r, u.y * r, u.z * r, 0);
        put4(A.vv, i, v.x * r, v.y * r, v.z * r, 0);
      }
    }
    // Seen from behind there is no halo.
    const e = fx.eye,
      x = e.x - P.x,
      y = e.y - P.y,
      z = e.z - P.z,
      l = Math.hypot(x, y, z),
      f = clamp01(((x * D.x + y * D.y + z * D.z) / l) * 1.6 + 0.25);
    if (this.k * f > 0.01) {
      fx.sprites.glow(
        P.x + D.x * r * 0.4,
        P.y + D.y * r * 0.4,
        P.z + D.z * r * 0.4,
        r * 2.5,
        warm,
        0.34 * this.k * f,
        0,
        r * 0.6,
      );
    }
  }
}
export class Beam {
  constructor(fx, object, o) {
    Object.assign(this, { fx, power: 0, r: 0.3, wide: 0.22, long: 7, ...o });
    this.seat = new Seat(object, { dir: [0, 0, 1], ...o });
    this.k = 0;
    this.seed = Math.random() * 99;
  }
  tick(dt) {
    const { fx, seat } = this;
    this.k += (clamp01(this.power) - this.k) * min(1, dt * 12);
    if (this.k < 0.01) return;
    seat.read();
    const P = seat.p,
      D = seat.d,
      r = this.r * seat.k,
      L = this.long * seat.k,
      i = fx.beams.next();
    if (i < 0) return;
    square(D, u, v);
    const A = fx.beams.a;
    put4(A.mid, i, P.x, P.y, P.z, this.k);
    put4(A.uu, i, u.x, u.y, u.z, 0);
    put4(A.vv, i, v.x, v.y, v.z, 0);
    put4(A.set, i, r, this.wide, L, 0);
    fx.beams.uniforms.uFloor.value = fx.ground(P.x + D.x * L * 0.6, P.z + D.z * L * 0.6);
    // Motes that drift through and light up.
    const n = fx.reduce ? 4 : 11;
    for (let j = 0; j < n; j++) {
      const s = this.seed + j * 7.7,
        t = fx.time * (0.05 + 0.05 * hash(s)) + hash(s + 1),
        c = floor(t),
        f = t - c,
        z = (0.08 + 0.72 * hash(s + c * 3)) * L,
        R = (r + this.wide * z) * 0.85,
        a = hash(s + c * 5) * 6.28 + f * 1.4,
        k = Math.sqrt(hash(s + c)) * R,
        x = cos(a) * k,
        y = sin(a) * k,
        X = P.x + D.x * z + u.x * x + v.x * y,
        Y = P.y + D.y * z + u.y * x + v.y * y + 0.12 * f,
        Z = P.z + D.z * z + u.z * x + v.z * y;
      if (Y > fx.ground(X, Z) + 0.03)
        fx.sprites.glow(
          X,
          Y,
          Z,
          0.016 + 0.014 * hash(s + 4),
          mote,
          this.k * 0.95 * sin(f * 3.1416) * (1 - z / L),
          0.3,
          0,
        );
    }
  }
}
