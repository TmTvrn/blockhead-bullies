// The castle far behind the wall: tapered blocks and towers with crenels, at three depths, and all their lamps.
// Colors here are colors of the screen, so that the haze between the towers is exactly the painted one.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';
import { SHOT, ray } from './place.js';

const px = (n, d) => (n * d) / SHOT.f;
const rand = (n) => {
  const s = Math.sin(n * 91.17 + 4.3) * 43758.5453;
  return s - Math.floor(s);
};

export function makeCastle(clock, dusk) {
  const pos = [], nor = [], wall = [], idx = [];
  // A tapered block with cut corners. a: middle at the top, b: middle at the bottom, w: half widths, depth in parts of the width.
  const block = (a, b, w0, w1, { deep = 0.9, turn = 0.35, cut = 0.13, tone = 0.5, kind = 0, lid = true } = {}) => {
    const ring = [[1 - cut, 1], [1, 1 - cut], [1, cut - 1], [1 - cut, -1], [cut - 1, -1], [-1, cut - 1], [-1, 1 - cut], [cut - 1, 1]],
      c = Math.cos(turn), s = Math.sin(turn),
      // As wide in the picture as asked for, however it is turned.
      fit = 1 / Math.max(...ring.map(([x, z]) => Math.abs(x * c + z * deep * s))),
      at = (m, w, [x, z]) => [m.x + (x * c + z * deep * s) * w * fit, m.y, m.z + (-x * s + z * deep * c) * w * fit];
    let along = rand(pos.length) * 9;
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % 8],
        A = at(a, w0, p), B = at(a, w0, q), C = at(b, w1, q), D = at(b, w1, p),
        n = new T.Vector3(D[0] - A[0], D[1] - A[1], D[2] - A[2]).cross(new T.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2])).normalize(),
        long = Math.hypot(B[0] - A[0], B[2] - A[2]), tall = a.y - b.y, k = pos.length / 3;
      pos.push(...A, ...B, ...C, ...D);
      for (let j = 0; j < 4; j++) nor.push(n.x, n.y, n.z);
      // Along the wall from its middle, how far down, how wide this face is, what it is.
      const h = long / 2;
      wall.push(-h, 0, h, kind + tone * 0.9, h, 0, h, kind + tone * 0.9, h, tall, h, kind + tone * 0.9, -h, tall, h, kind + tone * 0.9);
      idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
      along += long;
    });
    if (lid) {
      const k = pos.length / 3;
      ring.forEach((p) => (pos.push(...at(a, w0, p)), nor.push(0, 1, 0), wall.push(0, 9, 9, 9)));
      for (let i = 1; i < 7; i++) idx.push(k, k + i, k + i + 1);
    }
  };
  // In pixels of the picture: middle, half widths at the top and the bottom, rows, depth.
  const put = (mid, w0, w1, top, low, d, o = {}) => {
    // Whatever goes down into the haze spreads its feet; ribs follow the wall they stand on.
    const down = low === 830 ? 830 - top : 0,
      wide = o.kind === 3 ? w1 : w0 + down * (o.spread ?? 0.07),
      foot = o.on ? mid + ((mid - o.on[0]) / o.on[1]) * down * o.on[2] : (o.foot ?? mid);
    const end = ray(foot, low, d);
    if (down) end.y = -16;
    block(ray(mid, top, d), end, px(w0, d), px(down ? wide : w1, d), o);
  };
  const teeth = (mid, w, row, d, n, o = {}) => {
    for (let i = 0; i < n; i++) put(mid + ((i / (n - 1)) * 2 - 1) * (w - (o.size ?? 3)), o.size ?? 3, o.size ?? 3, row - (o.tall ?? 5), row + 3, d - px(w * 0.55, d), { cut: 0.1, turn: 0.2, kind: 1, tone: 0.5 });
  };

  // ---- far left
  put(18, 32, 36, 520, 830, 100, { kind: 1, turn: 0.2 });
  put(76, 35, 52, 430, 830, 104, { foot: 72, turn: 0.18, tone: 0.45, spread: 0.05 });
  put(75, 37, 36, 429, 449, 103, { turn: 0.18, kind: 1 });
  put(145, 30, 42, 368, 830, 100, { foot: 144, turn: 0.5, tone: 0.55, spread: 0.10 });
  for (const x of [118, 141, 163]) put(x + 2, 5, 7, 370, 830, 96, { on: [145, 34, 0.10], turn: 0.5, tone: 0.8, kind: 3 });
  put(145.5, 38, 37, 349, 371, 99.5, { turn: 0.5, kind: 1 });
  teeth(145.5, 38, 349, 99.5, 4, { size: 5, tall: 4 });
  put(196, 34, 60, 444, 830, 101, { foot: 190, turn: 0.1, tone: 0.35 });
  put(212, 22, 30, 416, 830, 99, { turn: 0.1, tone: 0.4 });
  // ---- the bastion in the middle
  put(262, 41, 48, 376, 830, 90, { foot: 262, turn: -0.35, tone: 0.5 });
  put(262, 43, 42, 372, 392, 89.5, { turn: -0.35, kind: 1 });
  put(366, 66, 78, 352, 830, 90, { foot: 372, turn: 0.3, tone: 0.55, deep: 0.7 });
  put(366, 68, 67, 349, 372, 89, { turn: 0.3, kind: 1, deep: 0.7 });
  put(356, 57, 63, 314, 380, 92, { turn: 0.3, tone: 0.5 });
  put(358, 36, 46, 284, 380, 91, { turn: 0.45, tone: 0.55 });
  put(363, 24, 30, 262, 380, 90, { turn: 0.45, tone: 0.6 });
  put(363, 27.5, 27, 252, 268, 89.5, { turn: 0.45, kind: 1 });
  teeth(363, 26, 252, 89.5, 4, { size: 3.6, tall: 4.5 });
  // ---- the shoulder that climbs to the keep
  put(424, 50, 62, 290, 830, 87, { turn: 0.15, tone: 0.5, deep: 0.5 });
  for (const x of [392, 414, 438]) put(x, 5, 7, 292, 830, 85, { on: [424, 50, 0.07], turn: 0.15, tone: 0.8, kind: 3 });
  put(472, 34, 48, 246, 830, 84, { foot: 450, turn: 0.2, tone: 0.55, spread: 0.09 });
  put(492, 29, 50, 192, 830, 82, { foot: 470, turn: 0.25, tone: 0.5, spread: 0.1 });
  put(476, 12, 18, 183, 830, 80.5, { foot: 430, turn: 0.3, tone: 0.6 });
  teeth(504, 16, 192, 80, 3, { size: 3, tall: 5 });
  put(526, 26, 46, 178, 830, 79.5, { foot: 512, turn: 0.2, tone: 0.55, spread: 0.1 });
  put(537, 19, 32, 114, 830, 78, { foot: 532, turn: 0.55, tone: 0.5 });
  put(537, 22, 21, 110, 124, 77.5, { turn: 0.55, kind: 1 });
  for (const [x, y] of [[492, 200], [512, 196], [529, 186]]) put(x, 4.5, 7, y, 830, 77.2, { on: [526, 40, 0.1], turn: 0.3, tone: 0.85, kind: 3 });
  // ---- the keep
  put(616, 53, 96, 150, 830, 75, { foot: 612, turn: 0.62, tone: 0.6, cut: 0.3, spread: 0.125 });
  for (const [x, w] of [[573, 8], [621, 12], [659, 7]]) put(x, w, w * 2, 164, 830, 75 - 5.4 + Math.abs(x - 622) * 0.035, { on: [616, 53, 0.115], turn: x < 622 ? -0.5 : 0.6, tone: 0.62, kind: 3 });
  put(615, 60, 59, 108, 143, 73.5, { turn: 0.62, kind: 1, cut: 0.3 });
  put(615, 55, 56, 140, 168, 74, { turn: 0.62, kind: 2, cut: 0.3 });
  put(684, 15, 28, 190, 830, 80, { foot: 688, turn: 0.4, tone: 0.55 });
  put(614, 22, 26, 78, 112, 75, { turn: 0.5, tone: 0.6 });
  for (const x of [594, 606, 622, 634]) put(x, 2.6, 3, 80, 110, 72.6, { turn: 0.4, tone: 0.9, kind: 3 });
  put(614.5, 27, 26, 67, 80, 75, { turn: 0.5, kind: 1 });
  teeth(614.5, 27, 67, 75, 5, { size: 3, tall: 5 });
  // Ledges: the walls step outwards on their way down.
  put(75, 42, 41, 520, 541, 101, { turn: 0.18, kind: 1 });
  put(140, 47, 46, 452, 470, 95.5, { turn: 0.5, kind: 1 });
  put(262, 50, 49, 452, 472, 87.5, { turn: -0.35, kind: 1 });
  put(262, 50, 60, 470, 830, 88, { turn: -0.35, tone: 0.5 });
  put(368, 76, 75, 428, 450, 86, { turn: 0.3, kind: 1, deep: 0.7 });
  put(368, 75, 90, 448, 830, 87, { turn: 0.3, tone: 0.55, deep: 0.7 });
  put(420, 62, 61, 352, 374, 82.5, { turn: 0.15, kind: 1, deep: 0.5 });
  put(420, 60, 75, 372, 830, 83.5, { turn: 0.15, tone: 0.5, deep: 0.5 });
  put(490, 50, 49, 262, 283, 77, { turn: 0.25, kind: 1 });
  put(490, 48, 62, 281, 830, 78, { turn: 0.25, tone: 0.5 });
  // ---- the right edge, and on beyond the frame
  put(1512, 30, 34, 346, 830, 88, { turn: 0.1, tone: 0.5 });
  put(1524, 32, 32, 300, 360, 87, { turn: 0.3, tone: 0.55 });
  put(1524, 34, 33, 304, 318, 86.5, { turn: 0.3, kind: 1 });
  teeth(1524, 33, 304, 86.5, 4, { size: 4, tall: 5 });
  put(1545, 74, 80, 340, 354, 88.5, { turn: 0.1, kind: 1, deep: 0.5 });
  put(1610, 50, 66, 356, 830, 92, { turn: 0.2, tone: 0.4 });
  put(1700, 34, 46, 250, 830, 96, { turn: 0.5, tone: 0.5 });
  put(1700, 40, 38, 238, 262, 95, { turn: 0.5, kind: 1 });
  // All around, for whoever turns: a ring of old towers in the haze.
  for (let i = 0; i < 15; i++) {
    const a = 0.85 + (i / 14) * (Math.PI * 2 - 1.75), d = 96 + 26 * rand(i), h = 12 + 26 * rand(i + 30) ** 1.6, w = 5 + 7 * rand(i + 60),
      top = new T.Vector3(Math.sin(a) * d, h, -Math.cos(a) * d), low = top.clone().setY(-14);
    block(top, low, w, w * 1.35, { turn: rand(i + 9) * 1.5, tone: 0.3 + 0.4 * rand(i + 5) });
    block(top.clone().setY(h + 2.4), top.clone().setY(h), w * 1.12, w * 1.1, { turn: rand(i + 9) * 1.5, kind: 1 });
    block(top.clone().setY(h * 0.55), low, w * 2.2, w * 2.6, { turn: rand(i + 9) * 1.5, tone: 0.4, deep: 0.5 });
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('wall', new T.Float32BufferAttribute(wall, 4));
  g.setIndex(idx);
  const stone = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { uDusk: dusk },
    vertexShader: 'attribute vec4 wall;varying vec4 vW;varying vec3 vN,vP;varying float vUp;void main(){vW=wall;vN=normal;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec4 vW;varying vec3 vN,vP;uniform sampler2D uDusk;${NOISE}
      void main(){
        vec3 d=vP-vec3(0.,1.6,0.);float r=length(d.xz),e=d.y/r,a=atan(d.x,-d.z);
        float kind=floor(vW.w),tone=fract(vW.w)/.9,u=vW.x,v=vW.y,h=vW.z,pix=length(vec2(dFdx(u),dFdy(u)))+1e-4,soft=1.-smoothstep(.12,.5,pix);
        vec3 n=normalize(vN);
        float key=.5+.5*dot(n,normalize(vec3(.8,.2,.5))),rose_=max(0.,dot(n,normalize(vec3(-.9,.1,.25))));
        vec3 c=mix(vec3(.075,.064,.112),vec3(.155,.131,.205),key)*(.76+.48*tone);c+=vec3(.13,.022,.012)*rose_;
        float edge_=smoothstep(.20,.0,h-abs(u))*soft,det=1.;
        if(kind<.5){
          // Ribs with dark hollows between them, plates one above the other, rows of drilled holes.
          float k=max(1.,floor(h*2./2.6+.5)),w=h*2./k,x=(u+h)/w,cell=fract(x),rib=min(cell,1.-cell)*w;
          float hollow=smoothstep(.42,.56,rib)*step(1.8,v)*step(1.5,h);
          det*=1.-.36*hollow;det*=1.+.20*soft*smoothstep(.10,.0,abs(rib-.42));
          float row=fract(v/3.3),holes=smoothstep(.20,.11,length(vec2(rib,(row-.5)*3.3)))*soft;det*=1.-.55*holes*step(1.,h);
          det*=1.-.22*smoothstep(.09,.0,abs(row-.02)*3.3)*soft;det*=.90+.20*h31(vec3(floor(x),floor(v/3.3),h));
        }else if(kind<1.5){float holes=smoothstep(.27,.17,length(vec2((fract(u/1.7)-.5)*1.7,v-1.05)))*soft*step(1.2,h);det*=1.16;det*=1.-.55*holes;det*=1.+.45*smoothstep(.22,.0,v)*soft;}
        else if(kind<2.5){c=mix(c*.55,vec3(.42,.17,.10),.42);}
        else if(kind<3.5){float row=fract(v/1.9),holes=smoothstep(.27,.16,length(vec2(u,(row-.5)*1.9)))*soft*step(.42,h);det*=1.10-.60*holes;}
        det*=1.+.40*edge_;det*=.80+.40*fbm(vP*vec3(.5,.16,.5));
        // Haze: thin at the top of the keep, thick at its feet; red where the sun went down.
        float left=smoothstep(-.1,-.62,a)*smoothstep(-2.4,-1.,a),thick=mix(.02,.88,smoothstep(.60,.31,e))+smoothstep(76.,104.,r)*.10;
        vec3 air=mix(vec3(.405,.27,.315),vec3(.54,.285,.32),left);air=mix(air,vec3(.60,.355,.355),smoothstep(.30,.08,e));
        air=mix(air,vec3(.40,.27,.36),smoothstep(-.1,.5,a)*.7);
        float wisp=n3(vP*vec3(.07,.12,.07)+3.)-.5;
        thick=clamp(thick+wisp*.45*smoothstep(.65,.4,e),0.,.92);
        // Its feet are lost in the haze: they take on exactly what the sky shows behind them.
        vec3 d2=vP-cameraPosition;float feet=smoothstep(9.,-5.,vP.y);vec3 behind=texture2D(uDusk,vec2(atan(d2.x,-d2.z)/6.28319+.5,max(0.,atan(d2.y/length(d2.xz)))/1.35*(63./64.)+.5/64.)).rgb;
        air=mix(air,behind,smoothstep(.0,.8,feet));thick=max(thick,max(feet,.95*smoothstep(.36,.16,e)));
        // Some of the relief still shows through.
        c=mix(c*det,air*mix(1.,det,.21*(1.-smoothstep(.30,.05,e))),thick);
        gl_FragColor=vec4(c,1.);}`,
  });
  const walls = new T.Mesh(g, stone);
  walls.frustumCulled = false;

  // ---- lamps: [pixel, pixel, size, depth]; a hot middle and a soft halo
  const lamps = [];
  const row = (list, d, size) => list.forEach(([x, y, s = 1]) => lamps.push([x, y, size * s, d]));
  row([[39, 441, 0.6], [55, 443.5], [72, 441.5], [87, 439], [103, 441.5, 0.7], [43, 499, 0.5], [64, 485, 0.5], [47, 482, 0.4]], 96, 4.2);
  row([[145, 340, 1.4], [123, 344, 0.8], [167, 346, 0.8], [139, 375], [134.5, 391, 1.1], [132, 412, 0.9], [129, 432, 0.8], [165, 383, 0.7], [165, 394, 0.7]], 94, 4);
  row([[220, 387, 0.7], [228, 386, 0.7], [248, 383, 1], [264, 380, 1], [280.5, 376.5, 1.05], [297, 372, 1.05]], 83, 4.3);
  row([[302.5, 355, 0.6], [318.5, 360, 0.8], [339, 357.5, 1.15], [364, 356.5, 1.2], [389, 358.5, 1.1]], 78, 4.5);
  row([[359, 244, 1.45], [378.5, 250, 1.05], [334, 275.5, 0.8], [361, 273, 0.9], [420, 284, 0.6], [434, 282, 0.6], [460.5, 285, 0.7], [303, 353, 0.6]], 83, 3.9);
  row([[553, 156, 0.9], [565, 153, 1.1], [584.5, 149, 1.1], [605, 146.5, 1.15], [626, 144.5, 1.15], [637.5, 146.5, 1.15], [654, 154, 1.1], [669, 161, 1.1]], 67, 5);
  row([[592, 72, 0.9], [615.5, 68.5, 1.3], [637, 71.5, 1], [611, 90, 0.8], [632, 94.5, 0.8]], 71, 4.2);
  row([[537, 178, 0.7], [523, 184, 0.45], [515, 185, 0.45], [505, 187, 0.5], [502, 191, 0.4], [540, 111, 0.6], [535, 227, 0.7], [485, 199, 0.45]], 74, 3.8);
  row([[1524, 291, 1.4], [1500, 297, 0.8], [1500.5, 327, 1.1], [1514, 376.5, 1.05], [1530, 376.5, 1.1], [1543, 298, 0.8], [1560, 376, 1], [1590, 372, 1], [1700, 232, 1.4], [1684, 240, 0.8], [1716, 240, 0.8]], 82, 4);
  row([[1010, 240, 1.1], [1000, 243, 0.5]], 48, 3.6);
  for (let i = 0; i < 26; i++) {
    const a = 0.95 + (i / 25) * (Math.PI * 2 - 1.95), d = 84;
    lamps.push([Math.sin(a) * d, 2 + 14 * rand(i + 77), 5 * (0.5 + 0.6 * rand(i + 7)), 0, -Math.cos(a) * d]);
  }
  const q = new T.InstancedBufferGeometry(),
    spot3 = [];
  for (const [x, y, s, d, z] of lamps) {
    const p = d ? ray(x, y, d) : { x, y, z };
    spot3.push(p.x, p.y, p.z, px(s, d || 84));
  }
  q.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  q.setIndex([0, 1, 2, 0, 2, 3]);
  q.setAttribute('spot', new T.InstancedBufferAttribute(new Float32Array(spot3), 4));
  const glow = new T.Mesh(
    q,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcColorFactor,
      uniforms: { uTime: clock },
      vertexShader: 'attribute vec4 spot;varying vec2 u;varying float f;uniform float uTime;void main(){u=position.xy*4.6;f=.93+.07*sin(uTime*2.3+spot.x*3.)*sin(uTime*1.1+spot.y*5.);vec4 c=viewMatrix*vec4(spot.xyz,1.);c.xy+=u*spot.w;gl_Position=projectionMatrix*c;}',
      fragmentShader: 'varying vec2 u;varying float f;void main(){float d=length(u);vec3 c=mix(vec3(1.,.92,.50),vec3(1.,.60,.10),smoothstep(.15,.90,d))*smoothstep(1.2,.75,d)+vec3(.95,.34,.06)*.62*exp(-d*d*.50)+vec3(.8,.25,.06)*.18*pow(max(0.,1.-d/4.5),1.5);gl_FragColor=vec4(min(c*f,vec3(1.)),1.);}',
    }),
  );
  glow.frustumCulled = false;
  glow.renderOrder = 3;
  return [walls, glow];
}
