// The deck: black steel, wet. What it mirrors is painted, not rendered a second time: the haze before the walls,
// every row of bulbs as a long streak, the glowing horn, and dark images of whoever stands on it.
import * as T from 'three';

// One picture of wear that repeats without a seam: blotches, dents, scratches, fine grain.
export function wear() {
  const N = 512,
    d = new Uint8Array(N * N * 4);
  let seed = 23;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = (nx, ny = nx) => {
    const g = Float32Array.from({ length: nx * ny }, r);
    return (u, v) => {
      const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y);
      let a = x - i, b = y - j;
      a = a * a * (3 - 2 * a);
      b = b * b * (3 - 2 * b);
      const at = (p, q) => g[(q % ny) * nx + (p % nx)];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  };
  const a1 = noise(7), a2 = noise(17), a3 = noise(43), a4 = noise(111), b1 = noise(13), b2 = noise(29), b3 = noise(61), c1 = noise(128), c2 = noise(256);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = (y * N + x) * 4;
      d[i] = 255 * (a1(u, v) * 0.36 + a2(u, v) * 0.28 + a3(u, v) * 0.21 + a4(u, v) * 0.15);
      d[i + 1] = 255 * (b1(u, v) * 0.45 + b2(u, v) * 0.33 + b3(u, v) * 0.22);
      d[i + 3] = 255 * (c1(u, v) * 0.5 + c2(u, v) * 0.5);
    }
  const dot = (x, y, a) => {
    const i = ((((y | 0) + N * 4) % N) * N + (((x | 0) + N * 4) % N)) * 4 + 2;
    d[i] = Math.max(d[i], a * 255);
  };
  for (let k = 0; k < 170; k++) {
    const long = 8 + r() * r() * 190, x0 = r() * N, y0 = r() * N, turn = r() * 6.3, bend = (r() - 0.5) * 0.004, a = 0.2 + 0.8 * r() * r();
    for (let t = 0; t < long; t += 0.5) dot(x0 + Math.cos(turn + t * bend) * t, y0 + Math.sin(turn + t * bend) * t, a * Math.min(1, (long - t) / 10) * (0.5 + 0.5 * r()));
  }
  // Chips and specks.
  for (let k = 0; k < 420; k++) {
    const x0 = r() * N, y0 = r() * N, s = 0.6 + r() * r() * 2.6;
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, y) < s * (0.7 + 0.5 * r())) dot(x0 + x, y0 + y, 0.5 + 0.5 * r());
  }
  const t = new T.DataTexture(d, N, N);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// Finds the hole or bolt next to a point without a loop over all of them.
export const CELL = 2.4, GRID = { x: -36, z: -30, w: 32, h: 24 };
export function mapOf(holes, bolts) {
  const d = new Float32Array(GRID.w * GRID.h * 4);
  const put = (o, sign) => {
    const i = Math.floor((o.x - GRID.x) / CELL), j = Math.floor((o.z - GRID.z) / CELL);
    if (i >= 0 && j >= 0 && i < GRID.w && j < GRID.h) d.set([o.x, o.z, o.r * sign, 1], (j * GRID.w + i) * 4);
  };
  for (const b of bolts) put(b, -1);
  for (const h of holes) put(h, 1);
  const t = new T.DataTexture(d, GRID.w, GRID.h, T.RGBAFormat, T.FloatType);
  t.minFilter = t.magFilter = T.NearestFilter;
  t.needsUpdate = true;
  return t;
}

export const BULBS = 16;
const HEAD = `
uniform sampler2D uWear,uMap;uniform vec4 uBulb[${BULBS}],uCast[6],uCast2[6],uPink;varying vec4 vPlate;varying float vRim;varying vec3 vN;
float lay(float x){return x*x*(3.-2.*x);}
float hash2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
`;
const BODY = `{
  vec2 p=vWorld.xz,cam=cameraPosition.xz;vec3 v=cameraPosition-vWorld;float far_=length(v);v/=far_;
  float e=max(.012,v.y),flat_=clamp(1.-abs(vRim),0.,1.);vec2 dir=normalize(p-cam),side=vec2(-dir.y,dir.x);
  // How much of the floor one pixel covers, along the view and across it.
  float pz=length(vec2(dFdy(p.x),dFdy(p.y)))+1e-4,px=length(vec2(dFdx(p.x),dFdx(p.y)))+1e-4;
  vec4 w1=texture2D(uWear,p*.17),w2=texture2D(uWear,vec2(p.x*.049+p.y*.017,p.y*.049-p.x*.017)+.37),w3=texture2D(uWear,vec2(p.x*.61-p.y*.23,p.y*.61+p.x*.23)+.11);
  float fine=1.-smoothstep(.02,.16,pz);
  // ---- plates
  vec2 id=vec2(0.,floor(vPlate.y)),f=vec2(0.,vPlate.y-id.y),size=vPlate.zw;float ux=vPlate.x;
  // Far rows and the left have longer plates, others are shifted by half a plate.
  if(id.y>.5){ux*=.5;size.x*=2.;}else if(id.y<-1.5)ux+=.5*mod(id.y,2.);else if(ux<0.){ux/=3.;size.x*=3.;}else if(id.y<-.5)ux-=.03*smoothstep(.3,.8,ux);
  id.x=floor(ux);f.x=ux-id.x;
  float tint=hash2(id+7.);
  vec2 to=vec2(f.x<.5?f.x:f.x-1.,f.y<.5?f.y:f.y-1.)*size,d=abs(to);
  // Seams: a dark gap, beside it a narrow bevel; never thinner than a pixel, then paler instead.
  float pu=(abs(dFdx(vPlate.x))+abs(dFdy(vPlate.x)))*vPlate.z+1e-4,pv=(abs(dFdx(vPlate.y))+abs(dFdy(vPlate.y)))*vPlate.w+1e-4;
  float gx=max(.050,pu*.75),gy=max(.085,pv*.62),fx=min(1.,.07/(pu*.75+.01)),fy=min(1.,.15/(pv*.62+.01));
  float gap=max((1.-smoothstep(gx*.55,gx*1.25,d.x))*fx,(1.-smoothstep(gy*.55,gy*1.25,d.y))*max(fy,.45));
  float bx=(1.-smoothstep(gx*1.5,gx*2.6,d.x))*fx,by=(1.-smoothstep(gy*1.5,gy*2.7,d.y))*max(fy,.4);
  float corner=smoothstep(.17,.05,length(d));gap=max(gap,corner*.8*fx);
  float bevel=max(bx,by)*(1.-gap);
  float lipN=by*step(0.,-to.y)*(1.-gap),lipF=by*step(0.,to.y)*(1.-gap);
  // Dents, waves, and grain tip the mirror.
  vec2 dent=vec2(w1.g-.5,w2.g-.5)*.8+vec2(w3.g-.5,w1.r-.5)*.5*fine;
  float cloud=w2.r*.6+w1.r*.4,rub=smoothstep(.42,.66,w1.r*.6+w2.g*.4);
  float cut=max(w1.b,w3.b*.8*fine)*(1.-smoothstep(.05,.35,pz)*.75);
  // ---- what lies in the mirror: haze before the walls, brighter low down
  float low=smoothstep(.185,.064,e),up_=smoothstep(.2,.65,e),fres=.05+.95*pow(1.-e,4.);
  float az=dot(vec2(dir.x,-dir.y),vec2(1.,0.)),leftish=smoothstep(.1,-.55,az)*smoothstep(-.3,.4,-dir.y),front=smoothstep(-.35,.45,-dir.y);
  vec3 c=mix(vec3(.0180,.0150,.034),vec3(.046,.0225,.044),low*low*.95);
  c=mix(c,vec3(.0165,.0135,.030),up_*.45);
  c=mix(c,c*vec3(1.75,1.15,1.05),leftish*.45);
  c=mix(c*vec3(.75,.8,1.1),c,front);
  c*=(.70+.60*cloud)*(.90+.20*tint)*(.90+.20*w3.a*fine+.10*(1.-fine));
  c+=vec3(.040,.017,.017)*low*smoothstep(.45,.75,w1.g)*.7;
  float eq=e*mix(1.,1.6/max(1.6,cameraPosition.y),.85);
  // ---- bulbs: long streaks towards the eye. The grain of the steel breaks them into short, level dashes.
  vec2 q=vec2(dot(p,side),dot(p,dir));
  float d1=texture2D(uWear,vec2(p.x*.105+p.y*.012,p.y*.080-p.x*.012)+.2).a,d2=texture2D(uWear,vec2(p.x*.21-p.y*.03,p.y*.16+p.x*.03)+.6).a,d3=texture2D(uWear,vec2(p.x*.62,p.y*.75)).r;
  float dash=.5+(d1-.5)*.45+(d2-.5)*.75+(d3-.5)*.45,tear=smoothstep(.22,.78,dash),jog=(w1.g-.5)*9.+(dash-.5)*13.;
  float hot=0.,warm=0.;
  for(int i=0;i<${BULBS};i++){vec4 b=uBulb[i];vec2 t=b.xy-cam;float l=length(t);t/=l;float ahead=dot(t,dir);if(ahead<.6||b.z<=0.)continue;
    float off=(t.x*dir.y-t.y*dir.x)*1100.+jog,k=b.z*smoothstep(b.w,b.w*.45,eq);
    // Beyond the bulbs there is nothing to mirror.
    k*=smoothstep(l+1.,l-3.,length(p-cam));
    float wide=1.+.35*(dash-.5)+low*.1;
    hot+=k*exp(-off*off/(125.*wide));warm+=k*exp(-off*off/(720.*wide));}
  float fr=mix(1.,.5,smoothstep(.2,.6,e));
  float I=(hot*.86+warm*.12)*mix(.62,1.20,tear)*fr*(.42+1.15*w1.r)*(1.+low*.1);
  I=I/(1.+.18*I*I)*1.08;vec3 streak=I*vec3(.82,.140,.018)+min(1.1,I*I*I*I)*vec3(.17,.37,.050);
  // ---- the horn: a wide glow around his feet, drawn out towards the eye, and dark images of whoever stands here
  vec2 a=p-uPink.xy;vec2 back_=normalize(cam-uPink.xy+1e-3);float al=dot(a,back_),ac=dot(a,vec2(-back_.y,back_.x));
  float lane=exp(-pow((ac-.12+(dash-.5)*.4)/1.62,2.))*smoothstep(-2.6,.6,al)*exp(-max(0.,al-1.2)*.13);
  float round_=exp(-dot(a,a)*.075);
  float pinkish=uPink.w*(lane*1.60+round_*.26)*mix(.78,1.12,tear)*(.45+1.1*w1.r)*mix(1.,.65,smoothstep(.25,.6,e));
  float touch=0.,image=0.;
  for(int i=0;i<6;i++){vec4 o=uCast[i],k=uCast2[i];if(k.y<=0.)continue;vec2 h=p-o.xy;if(dot(h,h)>60.)continue;
    float cs=cos(k.x),sn=sin(k.x),lift=max(0.,k.z);vec2 l=vec2(cs*h.x-sn*h.y,sn*h.x+cs*h.y)/o.zw;float n_=length(l);
    touch=max(touch,k.y*(1.-smoothstep(.72,1.25+lift*.6,n_))*exp(-lift*.9));
    vec2 to_=normalize(cam-o.xy);float along=dot(h,to_),across=dot(h,vec2(-to_.y,to_.x))+(dash-.5)*.16,wide=min(o.z,o.w)*1.3;
    image=max(image,k.y*(1.-smoothstep(wide*.62,wide*1.45,abs(across)))*smoothstep(-.3,.3,along-lift)*exp(-max(0.,along-lift-1.4)*.09));}
  image=min(1.,image*1.2);
  vec3 rose=mix(vec3(.56,.034,.100),vec3(1.,.080,.225),clamp(pinkish*1.1,0.,1.));
  streak*=1.-image*.8;pinkish*=1.-image*.94;c*=1.-image*.42;
  c=c*(1.-.6*min(1.,I+pinkish))+streak+rose*pinkish;
  // ---- wear: rubbed patches scatter more light, scratches catch it
  float lum=dot(c,vec3(.4,.4,.2));
  c+=cut*(vec3(.10,.050,.040)*(.35+.65*low)+c*.9)*(1.-image*.6)*.75;
  c*=mix(1.,.80,rub*.7);
  float pit=smoothstep(.70,.80,w3.a)*fine;c*=1.-pit*.35;
  // Specks of bare metal catch the bulbs.
  float speck=smoothstep(.70,.84,d2*.6+w3.a*.4)*smoothstep(.38,.6,w1.r)*(1.-image*.6);
  c+=vec3(.50,.20,.085)*speck*(.10+.55*low+min(1.,I)+.35*pinkish);
  // ---- seams
  float worn=.35+1.3*smoothstep(.35,.7,w1.g);
  c+=(vec3(.115,.048,.040)+c*1.0+streak*.5)*worn*(lipF*.9+lipN*.32+bx*(1.-gap)*.55)*(1.-image*.5)*mix(1.,.45,smoothstep(.2,.5,e));
  c=mix(c,vec3(.0055,.0032,.0075)+c*.045,gap*.94);
  // ---- drilled holes with depth, and the shadow of bolts
  vec2 g=(p-vec2(${GRID.x}.,${GRID.z}.))/${CELL.toFixed(1)}-.5,g0=floor(g);
  for(int i=0;i<4;i++){vec4 o=texture2D(uMap,(g0+vec2(i&1,i>>1)+.5)/vec2(${GRID.w}.,${GRID.h}.));if(o.w<.5)continue;
    vec2 h=p-o.xy;float r=abs(o.z),l=length(h),soft=max(.012,pz*.45*abs(dot(h,dir))/(l+.001)+px*.6);
    if(o.z<0.){c*=1.-.72*smoothstep(r*1.55,r*.95,length(h+dir*r*.25));continue;}
    if(l>r*1.6)continue;
    float in_=1.-smoothstep(r-soft,r+soft,l),ring=smoothstep(r*1.09+soft*1.3,r*1.05,l)*(1.-in_);
    // The wall inside: how far down the eye gets before it meets it.
    float hd=dot(h,dir),hs=dot(h,side),reach=sqrt(max(0.,r*r-hs*hs))-hd,down=reach*e/max(.05,sqrt(1.-e*e));
    vec3 wall=mix(vec3(.050,.022,.020),vec3(.0065,.0036,.007),smoothstep(0.,.018+.40*smoothstep(.2,.5,e),down))+streak*.10*smoothstep(.10,.0,down);
    // A bevel around it: lit on the far side of the hole and where it turns to us.
    float turn=dot(h/max(l,.001),dir);
    c=mix(c,c*.55+(vec3(.34,.135,.075)+streak*.8+rose*pinkish*.8)*(.40+.95*smoothstep(.1,-1.,turn)+.45*smoothstep(.5,1.,turn)),ring*.85);
    c=mix(c,wall,in_);}
  // Where a foot touches, no light gets in.
  c*=1.-touch*.93;
  // ---- the edge of the deck: a thin lit rim, dark steel below it
  if(vRim>.001){float lit=smoothstep(.0,.35,vRim)*smoothstep(1.,.6,vRim);vec3 rim=vec3(.30,.13,.085)*(.45+.9*w1.r)+streak*.55;
    c=mix(c,vRim>.98?vec3(.05,.022,.022):rim,smoothstep(0.,.3,vRim));}
  // Written as colors of the screen: undo the toe of the tone curve.
  float mx=max(c.r,max(c.g,c.b)),M=min(mx,.95);if(mx>.76){float peak=.0576/(1.-M)+.52,g_=1.-1./(.15*(peak-M)+1.);c=max(vec3(0.),(c*M/mx-g_*M)/(1.-g_))*peak/M;}
  float m=min(c.r,min(c.g,c.b));c+=m<.04?.4*sqrt(max(m,0.))-m:.04;
  outgoingLight=c;}
`;
export function deckCoat(mist, uniforms) {
  const m = new T.MeshBasicMaterial();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'attribute vec4 plate;attribute float rim;varying vec4 vPlate;varying float vRim;varying vec3 vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlate=plate;vRim=rim;vN=normal;');
    s.fragmentShader = HEAD + s.fragmentShader.replace('#include <opaque_fragment>', BODY + '#include <opaque_fragment>');
    mist(s);
  };
  m.customProgramCacheKey = () => 'fortress deck';
  return m;
}
