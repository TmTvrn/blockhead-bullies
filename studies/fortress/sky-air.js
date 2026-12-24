// Air of the fortress: the dusk sky, drifting mist, the beams of the four lamps, embers.
// All of it is written in colors of the screen, past the tone curve.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';
import { edge } from './floor-plan.js';
import { SHOT, WALL_D, ray } from './place.js';

// The colors of the evening, picked from the painting: rows from the top, columns from the left, in pixels.
const COLS = [4, 90, 180, 300, 440, 560, 690, 900, 1060, 1250, 1440, 1530],
  LINES = {
    '-260': '191c40 191c40 191c40 191d42 1a1f45 1b2047 1b2047 1b2047 1b2047 1c2047 1e2148 1f2148',
    0: '2a2a56 28295a 242855 232852 252a58 272a5b 282b5b 25285a 262958 27295a 2c2b57 2f2c56',
    60: '2a2954 29274f 262650 28264f 2c2c57 2d2e5c 30305e 2a2c5b 2c2c5b 312f5c 35305a 3b3258',
    120: '332648 30264a 2d264a 2c2549 32294f 352f5a 45335c 37325f 3b335e 40345c 45365c 4b385a',
    180: '5a3250 55324e 4e2f4e 402c4c 422e50 473255 53375b 4a385e 4d395e 4c385c 56405f 5c405c',
    240: '8c4358 87415a 7f3f58 6a3c57 653d5b 5e3b5b 60405c 583c60 583e5e 553d5d 5d3f5c 6e485c',
    300: 'a84f56 ae5157 a84f58 97495c 82455e 74445f 70465f 65445f 694764 644764 6b4866 7a5060',
    360: 'cc5d56 d06058 cf625c b8585e 9a5060 8c5062 805062 7c5062 7c5066 785068 7c5268 855664',
    420: 'e46a55 dc6758 cf625c bd5a5e a05560 905562 885664 855664 855664 835665 855664 8a5a64',
    480: 'fb8f58 ea7a58 cc6860 b05c60 9c5862 905862 8b5862 8a5862 8a5862 885862 885862 8c5c62',
    560: 'a86060 a45e60 985a60 925a60 905a60 8d5a60 8c5a60 8c5a5e 8c5a5e 8a5a60 885a60 8a5c60',
    640: '9a5c60 985c60 945c60 925c60 925c60 905c5e 925e5c 945e5a 945e5a 905c5e 8c5c60 8c5c60',
    790: '945f62 945f62 946062 966262 986462 9a645f 9e665c a0685a a0685a 9a6660 946264 926264',
  };
export function dusk() {
  const W = 192,
    H = 64,
    d = new Uint8Array(W * H * 4),
    ys = Object.keys(LINES).map(Number).sort((a, b) => a - b),
    grid = ys.map((y) => LINES[y].split(' ').map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)))),
    c = Math.cos(SHOT.pitch),
    s = Math.sin(SHOT.pitch),
    find = (list, x) => {
      let i = 0;
      while (i < list.length - 2 && x > list[i + 1]) i++;
      return [i, Math.max(0, Math.min(1, (x - list[i]) / (list[i + 1] - list[i])))];
    },
    look = (a, e) => {
      // The pixel of the painting in this direction.
      const x = Math.sin(a), z = -Math.cos(a), up = e * c - z * s, w = Math.max(0.05, -e * s - z * c),
        [i, f] = find(COLS, SHOT.w / 2 + (SHOT.f * x) / w), [j, g] = find(ys, SHOT.h / 2 - (SHOT.f * up) / w);
      return [0, 1, 2].map((k) => (grid[j][i][k] * (1 - f) + grid[j][i + 1][k] * f) * (1 - g) + (grid[j + 1][i][k] * (1 - f) + grid[j + 1][i + 1][k] * f) * g);
    };
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const a = ((i + 0.5) / W) * 2 * Math.PI - Math.PI, e = Math.tan(((j / (H - 1)) * 1.35)) , k = Math.abs(a) < 0.6 ? 0 : 1;
      let q;
      if (!k) q = look(a, e);
      else {
        // Out of the frame the evening closes the circle: red on the left, blue on the right.
        const l = look(-0.6, e), r = look(0.6, e), t = a < 0 ? Math.min(1, Math.max(0, (-a - 1.1) / 1.9)) : 1;
        q = l.map((v, n) => v + (r[n] - v) * t * t * (3 - 2 * t));
      }
      d.set([...q, 255], (j * W + i) * 4);
    }
  const t = new T.DataTexture(d, W, H);
  t.wrapS = T.RepeatWrapping;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
export function makeDome(clock, evening) {
  const m = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { uTime: clock, uDusk: evening },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=q.xyww;}',
    fragmentShader: `varying vec3 d;uniform float uTime;uniform sampler2D uDusk;${NOISE}
      float torn(vec3 q){return n3(q)*.46+n3(q*2.13+5.)*.27+n3(q*4.4+2.)*.16+n3(q*9.1+8.)*.11;}
      void main(){vec3 n=normalize(d);float h=length(n.xz),e=n.y/h,a=atan(n.x,-n.z),el=atan(e);
        vec3 c=texture2D(uDusk,vec2(a/6.28319+.5,max(0.,el)/1.35*(63./64.)+.5/64.)).rgb;
        // Clouds in long banks that lean a little, torn at their lower edge, lit from below on the left.
        float drift=uTime*.004,red=smoothstep(.1,-.55,a)*smoothstep(-2.6,-1.2,a);
        float E=e/max(.75,cos(a));vec3 q=vec3(n.x*6.4+drift,(E-.04*n.x)*19.,n.z*6.4);q.xy+=(vec2(n3(q*.9+3.),n3(q*.9+17.))-.5)*vec2(1.2,.9);
        float f=torn(q),under=torn(q+vec3(.06,-.42,.02)),fine=torn(q*vec3(2.7,2.3,2.7)+11.),fine2=torn(q*vec3(2.7,2.3,2.7)+vec3(11.,10.4,11.));
        float edge_=clamp((f-under)*2.0+(fine-fine2)*2.2+.5,0.,1.),bank=smoothstep(.40,.62,f+(fine-.5)*.35);
        float high=smoothstep(.30,.46,e)*smoothstep(1.4,.75,e),mid_=smoothstep(.16,.26,e)*smoothstep(.62,.46,e);
        // The great dark cloud on the upper left.
        float big=exp(-pow((a+.36)/.30,2.)-pow((e-.575+.06*(a+.36))/.110,2.));
        c*=1.-(bank*.09*high+big*(.08+.17*bank))*vec3(1.,.95,.72);
        c+=vec3(.055,.030,.045)*(1.-bank)*high*smoothstep(.45,.9,edge_);
        c+=vec3(.20,.055,.050)*red*smoothstep(.55,.95,edge_)*smoothstep(.38,.46,e)*smoothstep(.62,.50,e)*.40;
        // Burning streaks between dark ones.
        float lit=smoothstep(.22,.84,edge_*.60+(1.-f)*.24+(1.-fine)*.24);
        vec3 dark_=c*vec3(.76,.74,.88),fire=c*vec3(1.16,1.14,1.0)+vec3(.045,.016,.0);
        c=mix(c,mix(dark_,fire,lit),mid_*(.22+.50*red));
        c+=vec3(.12,.05,.0)*red*exp(-pow((e-.275)/.035,2.))*(.2+edge_*.9);
        float fold=n3(vec3(a*3.+drift*2.,e*7.,1.))-.5;c*=1.+fold*.10;
        c+=(h31(vec3(gl_FragCoord.xy,1.))-.5)/255.;
        gl_FragColor=vec4(c,1.);}`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(10, 24, 16), m);
  sky.renderOrder = 1; // after everything solid, so that hidden sky costs nothing
  sky.frustumCulled = false;
  return sky;
}

// ---- mist: sheets that stand between things whose depth is known, so nothing cuts through them.
// [depth, left, right, foot, top, strength, seed]
const SHEETS = [
  [-64, -78, 78, -16, 22, 0.50, 3],
  [-31.6, -38, 38, -9, 11, 0.42, 11],
  [null, -34, 34, -0.5, 6.4, 0.50, 23],
];
export function makeMist(clock) {
  const pos = [], uv = [], sort = [], idx = [];
  for (const [z, x0, x1, y0, y1, strength, seed] of SHEETS) {
    // The last one follows the edge of the deck.
    const n = 20;
    for (let i = 0; i <= n; i++) {
      const k = pos.length / 3, x = x0 + ((x1 - x0) * i) / n, d = z ?? edge(x) + 0.12;
      pos.push(x, y0, d, x, y1, d);
      uv.push(i / n, 0, i / n, 1);
      sort.push(strength, seed, strength, seed);
      if (i < n) idx.push(k, k + 2, k + 3, k, k + 3, k + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('sort', new T.Float32BufferAttribute(sort, 2));
  g.setIndex(idx);
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { uTime: clock },
      vertexShader: 'attribute vec2 sort;varying vec2 u,s;varying vec3 p;void main(){u=uv;s=sort;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u,s;varying vec3 p;uniform float uTime;${NOISE}
        void main(){vec3 v=p-cameraPosition;float far=-v.z;vec3 q=vec3(p.x*.16+uTime*.05,p.y*.30-uTime*.018,s.y);
          float k=9./max(9.,far*.45),f=n3(q*k)*.55+n3(q*2.3*k+4.)*.30+n3(q*5.1*k+uTime*.03)*.15;
          float side=smoothstep(0.,.14,u.x)*smoothstep(1.,.86,u.x),up=1.-u.y;
          float a=s.x*side*smoothstep(0.,1.,up)*smoothstep(.12,.72,f+up*.42-.10);
          // Gone before one walks through it, and when it is seen from its edge.
          a*=smoothstep(1.5,7.,abs(far))*smoothstep(.25,.65,abs(normalize(v).z));
          // The ramp starts in front of the mist at the edge.
          if(s.y>20.)a*=1.-.85*smoothstep(-8.5,-6.,p.x)*smoothstep(5.,1.5,p.x);
          float x=v.x/max(1.,far)*1100.+768.,gate=exp(-pow((x-960.)/250.,2.)),left=smoothstep(520.,60.,x),right=smoothstep(1250.,1560.,x);
          vec3 c=mix(vec3(.60,.385,.375),vec3(.70,.43,.32),gate);c=mix(c,vec3(.56,.36,.385),left);c=mix(c,vec3(.50,.345,.40),right*.8);
          c*=.86+.28*f;gl_FragColor=vec4(c,a);}`,
    }),
  );
  m.renderOrder = 4;
  m.frustumCulled = false;
  // On Light only the sheet at the edge of the deck.
  m.userData.level = (level) => g.setDrawRange(level === 'light' ? 240 : 0, level === 'light' ? 120 : 360);
  return m;
}

// ---- beams of the four lamps
const lamp = (from, to, d0, d1, wide) => {
  const a = ray(from[0], from[1], d0), b = ray(to[0], to[1], d1);
  return { x: a.x, y: a.y, z: a.z, dir: b.sub(a), wide };
};
// Lamp and end of the beam in pixels of the painting; the ends lie nearer to us, as the lamps look forward.
const D = WALL_D - 0.9;
export const BEAMS = [
  lamp([1108, 88], [900, 130], D, D - 1.5, 0.26),
  lamp([1108, 150], [915, 252], D, D - 1.5, 0.25),
  lamp([1306, 76], [1640, 28], D, D - 2, 0.17),
  lamp([1312, 133], [1700, 262], D, D - 2, 0.21),
];
export function makeBeams(clock) {
  const g = new T.BufferGeometry(), at = [], idx = [];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j <= 8; j++) {
      at.push(i, j / 8, -1, i, j / 8, 1);
      if (j < 8) {
        const k = i * 18 + j * 2;
        idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
      }
    }
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  const v3 = () => ({ value: Array.from({ length: 4 }, () => new T.Vector3()) }),
    u = { uTime: clock, uFrom: v3(), uGo: v3(), uWide: { value: [0, 0, 0, 0] } },
    m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcColorFactor,
        uniforms: u,
        vertexShader: `uniform vec3 uFrom[4],uGo[4];uniform float uWide[4];varying vec3 s;varying float t,on;varying vec3 p;
          void main(){int i=int(position.x+.5);vec3 a=uFrom[i],go=uGo[i];t=position.y;p=a+go*t;float l=length(go),w=.30+uWide[i]*l*t;
            vec3 c=cross(go,p-cameraPosition);float n=length(c);
            // Looked at from the front a beam is a glare, not a stripe.
            on=smoothstep(.08,.35,n/(l*length(p-cameraPosition)+1e-4))*step(.001,l);
            s=vec3(position.z*w,w,float(i));p+=c/max(n,1e-4)*position.z*w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 s;varying float t,on;varying vec3 p;uniform float uTime;${NOISE}
          void main(){float x=s.x/s.y,body=pow(max(0.,1.-x*x),1.15),fade=pow(max(0.,1.-t),1.35)*smoothstep(0.,.03,t);
            float dust=.80+.40*(n3(p*vec3(.55,.8,.55)+vec3(uTime*.12,0.,s.z))*.6+n3(p*1.7+vec3(uTime*.2,0.,0.))*.4);
            vec3 c=mix(vec3(1.,.58,.24),vec3(.66,.34,.15),smoothstep(.0,.35,t));c+=vec3(.35,.26,.12)*exp(-t*13.);
            gl_FragColor=vec4(c*body*fade*dust*on,1.);}`,
      }),
    );
  m.renderOrder = 6;
  m.frustumCulled = false;
  const v = new T.Vector3();
  m.userData.follow = (points) =>
    points.forEach((o, i) => {
      if (i > 3) return;
      const first = BEAMS[i], go = o.dir ?? o.direction;
      u.uFrom.value[i].set(o.x, o.y, o.z);
      // Any length of direction will do; the beam keeps its own reach.
      if (go) u.uGo.value[i].copy(v.set(go.x, go.y, go.z).normalize().multiplyScalar(o.long ?? first.dir.length()));
      else u.uGo.value[i].copy(first.dir);
      u.uWide.value[i] = o.wide ?? first.wide;
    });
  m.userData.follow(BEAMS);
  return m;
}

// ---- embers and dust that rise slowly in the warm light
export function makeEmbers(clock, renderer) {
  const N = 110, a = [], b = [];
  let seed = 5;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) {
    const near = r() < 0.55;
    a.push(near ? -5 + 9 * (r() + r() - 0.6) : (r() - 0.5) * 46, r() * 15, near ? -14 - 15 * r() : -6 - 24 * r());
    b.push(0.012 + 0.03 * r() * r(), r() * 6.3, 0.12 + 0.4 * r(), r());
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
  g.setAttribute('way', new T.Float32BufferAttribute(b, 4));
  const u = { uTime: clock, uTall: { value: 768 } },
    m = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: u,
        vertexShader: `attribute vec4 way;varying float k,h;uniform float uTime,uTall;void main(){vec3 p=position;float t=uTime*way.z+way.w*15.;
          p.y=mod(p.y+t*.55,15.)+.1;p.x+=sin(uTime*.35*(1.+way.w)+way.y)*.7;p.z+=cos(uTime*.27+way.y*2.)*.5;h=way.w;
          k=smoothstep(.1,1.2,p.y)*smoothstep(15.,9.,p.y)*(.55+.45*sin(uTime*(1.+2.*way.w)+way.y*7.));
          vec4 c=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*c;float s=way.x*projectionMatrix[1][1]*uTall/max(.5,-c.z);k*=min(1.,s/1.6)*smoothstep(1.,4.,-c.z);gl_PointSize=clamp(s,1.6,14.)*1.7;}`,
        fragmentShader: 'varying float k,h;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,d);gl_FragColor=vec4(mix(vec3(1.,.36,.08),vec3(1.,.60,.22),h)*a*k*.85,1.);}',
      }),
    ),
    size = new T.Vector2();
  m.frustumCulled = false;
  m.renderOrder = 7;
  m.onBeforeRender = () => (u.uTall.value = renderer.getDrawingBufferSize(size).y);
  m.userData.level = (level) => g.setDrawRange(0, level === 'light' ? 45 : N);
  return m;
}
