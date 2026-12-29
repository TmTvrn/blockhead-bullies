// The pink force that holds him together: a bowl of glowing goo inside a metal cuff. Thick arms turn, fold and sink
// into the middle, froth stands against the metal, and a soft breath of light climbs the wall and out over the rim.
// One mesh, one draw, no pictures. The pattern lives in turns and log(radius), so it can flow inwards for ever.
//   const p = makePortal(r, { turn: 1, seed: 0, wall: .19, rise: 1.1 });   a disc in xz facing +y, made for a round hole of radius r
//     turn  which way it swirls (give the two sides 1 and -1) · wall  height of the metal above the goo's edge, in r · rise  height of the light, in r
//     lining  [[radius, height], ...] of the metal's inside above the goo, in r: it gets the light
//   p.push.value 0..1   brighter, this one alone · flow.uPush.value 0..1  brighter and faster, all of them · tick(dt)  once a frame
// SPILL: GLSL for a metal's own shader: vec3 portalSpill(p, n, r) is the light the goo throws on a place p with normal n,
//   both in the portal's own space (its middle is 0, y goes out of the cuff), r its radius. Add it to totalEmissiveRadiance.
import * as T from 'three';

// uFine 0 leaves out the deeper layer and the small bubbles.
export const flow = { uTime: { value: 0 }, uPush: { value: 0 }, uFine: { value: 2 } };
export function tick(dt) {
  flow.uTime.value += dt * (1 + 2.2 * flow.uPush.value);
}
export const PINK = '#ff2f92';

export const SPILL = `
vec3 portalSpill(vec3 p,vec3 n,float r){vec3 q=vec3(0.,-.02,0.)*r-p;float l=length(q)/r,in_=smoothstep(1.12,.98,length(p.xz)/r);
  return vec3(1.,.028,.29)*in_*(.25+.75*max(0.,dot(n,normalize(q))))*1.5/(.35+l*l)*smoothstep(-.35,.0,p.y/r);}`;

const VERT = `
attribute float part;varying vec3 vP,vN,vEye,vW;varying float vPart;varying mat3 vTurn;
void main(){vP=position;vN=normal;vPart=part;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;
  // The eye in the portal's own space. Its node only turns, moves, mirrors and has one size.
  mat3 m=mat3(modelMatrix);float k=dot(m[0],m[0]);vEye=(cameraPosition-w.xyz)*m/k;vTurn=m/sqrt(k);
  gl_Position=projectionMatrix*viewMatrix*w;}`;

const FRAG = `
uniform float uTime,uPush,uFine,uOwn,uTurn,uSeed,uR,uWall,uRise;varying vec3 vP,vN,vEye,vW;varying float vPart;varying mat3 vTurn;
#define TAU 6.2831853
float g31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){vec3 i=floor(x),w=fract(x),u=w*w*(3.-2.*w);
  return mix(mix(mix(g31(i),g31(i+vec3(1,0,0)),u.x),mix(g31(i+vec3(0,1,0)),g31(i+vec3(1,1,0)),u.x),u.y),
    mix(mix(g31(i+vec3(0,0,1)),g31(i+vec3(1,0,1)),u.x),mix(g31(i+vec3(0,1,1)),g31(i+vec3(1,1,1)),u.x),u.y),u.z);}
// The goo at p.x turns (along its arm: p.x is measured from the arm's own line) and p.y = -log(radius). Height 0..1 in x, how thick the arm is in y.
vec2 goo(vec2 p,float t){
  float a=p.x*uTurn+1.55*p.y;                  // the arm's line winds in
  float turn=a-t*.42;                          // all of it turns
  float in_=p.y*1.15-t*.50;                    // and slides to the middle
  vec3 c=vec3(cos(turn),sin(turn),0.);
  float w1=n3(c*1.25+vec3(uSeed,0.,in_*1.15))-.5,w2=n3(c*2.3+vec3(7.,uSeed,in_*1.7+t*.13))-.5;
  float fold=3.*turn+w1*4.6+w2*1.9;            // three arms, pushed out of line so that they fold over
  float arm=.5+.5*sin(fold);
  float thread=n3(vec3(cos(turn+w1*.9),sin(turn+w1*.9),0.)*5.2+vec3(3.,uSeed,in_*.95+w2*1.6));
  thread=(thread-.5)*3.4;thread=exp(-thread*thread); // thin round ridges along the arms
  float h=smoothstep(.05,.95,arm);
  return vec2(h*.70+(thread-.35)*.30*(.25+.75*h)+w2*.14,h);}
// Little bubbles that the flow carries in: x lit, y covered.
vec3 bubbles(vec2 p,float t,float many){
  float a=(p.x*uTurn+1.2*p.y-t*.5)/TAU*many,l=p.y*many/TAU*1.0-t*.62*many/TAU;vec2 q=vec2(a,l),i=floor(q),f=q-i-.5;i.x=mod(i.x,many);
  float h=g31(vec3(i,uSeed+many)),k=g31(vec3(i.yx,3.+uSeed));if(h<.62)return vec3(0.);
  vec2 o=f-(vec2(k,fract(h*17.))-.5)*.5;float r=.07+.17*k*k,d=length(o),px=max(fwidth(d),1e-3);if(px>r*1.2)return vec3(0.);
  float in2=1.-smoothstep(r-px,r+px,d);
  return vec3(in2*(.25+.75*smoothstep(r*.45,r,d)),in2,1.-smoothstep(r*.12,r*.42,length(o-vec2(-.3,.35)*r)));}
vec3 shade(float x){ // night, magenta, the horn's pink, almost white
  vec3 c=mix(vec3(.010,.0,.008),vec3(.16,.0,.062),smoothstep(.0,.26,x));c=mix(c,vec3(.80,.010,.21),smoothstep(.20,.52,x));
  c=mix(c,vec3(1.18,.075,.40),smoothstep(.48,.74,x));return mix(c,vec3(1.42,.72,1.02),smoothstep(.76,1.12,x));}
void main(){
  float t=uTime+uSeed*9.7,push=clamp(uPush+uOwn,0.,1.5);vec3 eye=normalize(vEye);
  if(vPart>.5){
    float y=vP.y/uR,turn=atan(vP.z,vP.x)*uTurn-t*.42;vec3 c=vec3(cos(turn),sin(turn),0.),col;
    float lick=n3(c*4.7+vec3(0.,uSeed,y*2.6-t*1.5));
    if(vPart>1.5){ // the breath over the rim. Seen flat on it is soft; at its sides it fades out, so that it has no outline.
      float wisp=n3(c*2.2+vec3(uSeed,0.,y*1.6-t*.8)),up=clamp((y-uWall)/(uRise-uWall),0.,1.),side=abs(dot(normalize(vN.xz),normalize(eye.xz+1e-5)));up=min(1.,up/(.30+.70*sqrt(max(0.,side))*side));
      col=vec3(1.,.035,.26)*exp(-up*up*4.5)*pow(1.-smoothstep(.25,1.,up),1.5)*(.26+.46*smoothstep(.10,.95,wisp*.8+lick*.2))*smoothstep(-.1,.12,y-uWall)*pow(smoothstep(.05,1.,side),2.2)*(1.-.75*eye.y*eye.y)*.33;
    }else // the goo's light on the metal itself, waving like light from water
      col=dot(vN,vEye)<0.?vec3(0.):vec3(1.,.03,.20)*exp(-max(y-.05,0.)/uWall*1.7)*(.40+.70*lick)*smoothstep(-.02,.10,y)*.85;
    float veil=clamp(col.r*(vPart>1.5?.55:1.25),0.,.88);gl_FragColor=vec4(col*(1.+1.5*push),veil); // what is under it gets less, or white would turn lilac
  }else{
    vec3 N=normalize(vN);float d=length(vP.xz)/uR;
    vec2 p=vec2(atan(vP.z,vP.x),-log(max(d,.02)));
    // Slope of the goo: one step around, one step in. Both are the same length on the surface.
    const float e=.035;vec2 g0=goo(p,t),ga=goo(p+vec2(e,0.),t),gb=goo(p-vec2(0.,e),t);
    float edge=smoothstep(1.0,.80,d),still=smoothstep(.05,.22,d);
    vec3 out_=normalize(vec3(vP.x,0.,vP.z)),R=normalize(out_-N*dot(out_,N)),A=vec3(-out_.z,0.,out_.x);
    float px=fwidth(p.y);vec2 s=vec2(ga.x-g0.x,gb.x-g0.x)/e*.40*still/(1.+px*px*400.);s*=min(1.,1.1/max(length(s),1e-3));
    // Froth against the metal: two sizes of round cells that ride along with the edge.
    float ring=ang_(p,t);
    float fw=n3(vec3(cos(ring),sin(ring),0.)*3.1+vec3(0.,uSeed,t*.35)),froth=smoothstep(.80-.10*fw,.965-.03*fw,d);
    vec3 cell=vec3(0.),cell2=cell;if(froth>0.){cell=foam(vec2(ring*uTurn,p.y),24.,t);if(uFine>.5)cell2=foam(vec2(ring*uTurn+.4,p.y+.3),41.,t);}
    float lump=max(cell.z,cell2.z*.7);s=mix(s,mix(cell2.xy*.7,cell.xy,step(cell2.z*.7,cell.z))*vec2(1.,-1.)*.9,froth);
    vec3 n=normalize(N-A*s.x-R*s.y);float ndv=max(dot(n,eye),0.);
    // A second, deeper layer seen through the skin slides against it as the eye moves.
    vec3 look=-eye;vec2 slip=vec2(dot(look,A),-dot(look,R))/max(.35,-dot(look,N))*.24;float deep=uFine>.5?goo(p+slip+vec2(1.3,.45),t*.8+5.).x:g0.x*.6+.18;
    float x=g0.x*.80+deep*.24-.05;x+=smoothstep(.80,1.05,g0.x)*.22; // crests catch fire
    x=mix(x,x*.78,smoothstep(.45,.10,d));                         // the throat is darker
    x+=pow(1.-ndv,3.)*.22*g0.y;                                    // thin goo glows at its edges
    vec3 b=bubbles(p+slip*.35,t,11.);if(uFine>.5)b=max(b,bubbles(p+slip*.2+vec2(.7,.2),t*1.15,19.)*.85);b*=still*(1.-froth);
    x=mix(x,x*.6+b.x*.95,b.y*.75);
    x=mix(x,.62+lump*.50,froth*(.55+.45*smoothstep(.1,.5,lump)));
    x+=exp(-d*d*150.)*1.1+exp(-d*d*26.)*.22;                       // the spark it all runs into
    x+=push*.20;
    vec3 col=shade(x)*(1.+.7*push);
    // Wet skin: one soft box and one strip of the room, and a cool sky at flat looks.
    vec3 m=vTurn*reflect(-eye,n);vec3 box=m-vec3(-.36,.80,.48);float hi=exp(-dot(box,box)*26.)+.45*exp(-dot(m-vec3(.86,.42,.28),m-vec3(.86,.42,.28))*30.);
    col+=vec3(1.,.90,.96)*hi*.95*mix(1.,.5,froth)+vec3(1.,.62,.82)*b.z*b.y*.9;
    col+=vec3(.30,.10,.20)*pow(1.-ndv,4.)*.6;
    col*=mix(1.,.72,smoothstep(.97,1.,d));                         // the last hair, where goo meets steel
    gl_FragColor=vec4(col,1.);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`.replace(
  'void main(){',
  `float ang_(vec2 p,float t){return p.x-uTurn*t*.16;}
// Round cells: slope in xy, height in z. p.x in turns, n cells around.
vec3 foam(vec2 p,float n,float t){vec2 q=p*n/TAU,i=floor(q),f=q-i;vec3 o=vec3(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y),w=vec2(mod(c.x,n),c.y);float h=g31(vec3(w,n)),k=g31(vec3(w.yx,n+5.)),r=.30+.30*h;r*=.85+.15*sin(t*(1.+h*2.)+k*TAU);
    vec2 e=f-vec2(x,y)-.5-(vec2(k,fract(h*31.))-.5)*.6;float z=r*r-dot(e,e);if(z>o.z*o.z)o=vec3(e/r*1.2,sqrt(z));}
  return vec3(o.xy,min(1.,o.z*1.6));}
void main(){`,
);

// The goo's own shape, [radius, height] in r: flat against the metal, a swelling, then the funnel.
const PROFILE = [
  [1, 0],
  [0.92, 0.055],
  [0.77, 0.091],
  [0.6, 0.068],
  [0.42, -0.028],
  [0.25, -0.18],
  [0.1, -0.345],
  [0, -0.4],
];
/** A disc in the xz plane, facing +y, `r` rig units wide in radius. */
export function makePortal(
  r = 0.27,
  {
    turn = 1,
    seed = 0,
    wall = 0.19,
    rise = 1,
    lining = [
      [1, 0],
      [1, wall],
    ],
  } = {},
) {
  rise = wall + (rise - wall) * 0.88; // the last third is only feather: the glow reads half as high
  const pos = [],
    nor = [],
    part = [],
    idx = [],
    N = 36,
    ring = (list, kind, flip) => {
      const from = pos.length / 3,
        m = list.length;
      for (let i = 0; i <= N; i++)
        for (let j = 0; j < m; j++) {
          const a = (i / N) * Math.PI * 2,
            [x, y] = list[j],
            u = list[max(0, j - 1)],
            v = list[min(m - 1, j + 1)],
            l = Math.hypot(u[0] - v[0], u[1] - v[1]),
            nx = (flip * (v[1] - u[1])) / l,
            ny = (flip * (u[0] - v[0])) / l;
          pos.push(Math.sin(a) * x * r, y * r, Math.cos(a) * x * r);
          nor.push(Math.sin(a) * nx, ny, Math.cos(a) * nx);
          part.push(kind);
          if (i < N && j < m - 1) {
            const q = from + i * m + j,
              w = q + m;
            idx.push(q, w, q + 1);
            if (v[0]) idx.push(q + 1, w, w + 1);
          }
        }
    },
    { max, min } = Math,
    mix = (a, b, k) => a + (b - a) * k;
  ring(PROFILE, 0, 1);
  ring(
    lining.map(([x, y]) => [x - 0.012, y + 0.004]),
    1,
    -1,
  );
  ring(
    [0, 0.3, 0.65, 1].map((k) => [0.96 + 0.1 * k * k, mix(wall * 0.8, rise, k)]),
    2,
    -1,
  );
  const g = new T.BufferGeometry();
  for (const [k, a, n] of [
    ['position', pos, 3],
    ['normal', nor, 3],
    ['part', part, 1],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(a, n));
  g.setIndex(idx);
  const push = { value: 0 },
    m = new T.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      // Light is added, goo covers.
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      uniforms: {
        ...flow,
        uOwn: push,
        uTurn: { value: turn },
        uSeed: { value: seed },
        uR: { value: r },
        uWall: { value: wall },
        uRise: { value: rise },
      },
    });
  const mesh = new T.Mesh(g, m);
  mesh.name = 'portal';
  mesh.push = push;
  return mesh;
}
