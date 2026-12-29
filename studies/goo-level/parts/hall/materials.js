// The materials of the great hall: one cheap shader for all of its paint, glass, slime and windows, and soft light without a body.
//   hallMaterial().uniforms are set by view/engine/light.js: uHaze uDeep uKey uSky uWall (the large color of a part) uWarm uThin uTime uDry uWay (where the next checkpoint lies: the haze is lighter there)
import * as T from 'three';

const HAZE = `uniform vec3 uHaze,uDeep;uniform vec4 uWay;uniform float uThin;
  // Haze: thicker far away and down in the pit, where it is green.
  vec3 haze_(vec3 c,vec3 at){float d=distance(at,cameraPosition),y=at.y,low=exp(-max(y,0.)*.055),f=1.-exp(-pow(d*uThin*(1.+.7*low),1.9));vec3 to=(at-cameraPosition)/d,h=mix(uHaze*(.55+.55*smoothstep(15.,95.,y)),uDeep,low);
  // A light opening behind the next place to go to.
  float g=max(dot(to,uWay.xyz),0.);g*=g;g*=g;g*=g;h*=1.+uWay.w*g*(1.-low);return mix(c,h,f);}`;

// Slow noise for the paint: a card of dice, one a square, that the graphics card blends by itself. One look instead of four dice worked out for every pixel;
// the numbers are those of h2(), so the wall looks as it would if they were worked out.
const CARD = [1344, 192]; // squares: the wall is 707 m long and its streaks have 1.7 to a metre
const FIRST = [-128, -96];
function dice() {
  const [w, h] = CARD;
  const f = Math.fround;
  const fract = (v) => v - Math.floor(v);
  const data = new Uint8Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let x = f(fract(f((i + FIRST[0]) * f(0.1031))));
      let y = f(fract(f((j + FIRST[1]) * f(0.103))));
      const d = f(x * (y + 33.33) + y * (x + 33.33));
      x = f(x + d);
      y = f(y + d);
      data[j * w + i] = Math.round(fract(f(f(x + y) * y)) * 255);
    }
  const card = new T.DataTexture(data, w, h, T.RedFormat);
  card.wrapS = card.wrapT = T.RepeatWrapping;
  card.minFilter = card.magFilter = T.LinearFilter;
  card.unpackAlignment = 1;
  card.needsUpdate = true;
  return card;
}

export function hallMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uHaze: { value: new T.Color('#4a5482') },
    uDeep: { value: new T.Color('#4f7a1c') },
    uKey: { value: new T.Color('#dfe6ff') },
    uSky: { value: new T.Color('#6d78b4') },
    uWall: { value: new T.Color('#6a5690') },
    uWay: { value: new T.Vector4(0, 0, -1, 0) },
    uWarm: { value: 1 },
    uThin: { value: 0.0062 },
    uDry: { value: 0 },
    tDice: { value: dice() },
  };
  const m = new T.ShaderMaterial({
    name: 'hall',
    uniforms,
    vertexShader: `attribute vec3 ink,lit;attribute vec4 kind;varying vec3 vInk,vLit,vN,vAt;varying vec4 vK;
    void main(){vInk=ink;vLit=lit;vK=kind;mat4 M=modelMatrix;
    #ifdef USE_INSTANCING
    M=M*instanceMatrix;
    #endif
    vec4 w=M*vec4(position,1.);vAt=w.xyz;vN=mat3(M)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 uKey,uSky,uWall;uniform float uTime,uWarm,uDry;uniform sampler2D tDice;varying vec3 vInk,vLit,vN,vAt;varying vec4 vK;${HAZE}
    float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
    float slow(vec2 p){vec2 i=floor(p),f=p-i;return texture2D(tDice,(i+f*f*(3.-2.*f)+vec2(${0.5 - FIRST[0]},${0.5 - FIRST[1]}))*vec2(${1 / CARD[0]},${1 / CARD[1]})).r;}
    void main(){vec3 n=normalize(vN),e=normalize(cameraPosition-vAt);float k=floor(vK.x+.5),nv=max(dot(n,e),0.),side=1.-nv;vec2 q=vK.zw;vec3 c=vInk,add=vec3(0.);float gloss=1.;
      if(k<1.5){
        float g=slow(vAt.xz*.21+vAt.y*.13)*.6+slow(vAt.xy*.63+vAt.z*.41)*.4,up=smoothstep(22.,66.,vAt.y),tone=dot(c,vec3(.30,.55,.15));c*=.78+.44*g;
        // The large color of the part; what is brass or orange keeps some of its own. The lower half is dark and quiet, the play stands in front of it.
        c=mix(c,uWall*tone*4.2,k>.5?.88:.62-.4*smoothstep(.0,.12,c.r-c.b));c*=mix(.42,1.,up);
        if(k>.5){ // riveted plates in shifted rows
          vec2 cell=vec2(4.7,6.2),a=q/cell;a.x+=.5*mod(floor(a.y),2.);vec2 id=floor(a),f=(fract(a))*cell,w=fwidth(q)+.0001;vec2 d=min(f,cell-f);
          float far=1.-smoothstep(.12,.6,max(w.x,w.y)),seam=smoothstep(.06+w.x,.05,d.x)+smoothstep(.06+w.y,.05,d.y),lip=smoothstep(.07,.10,f.y)*smoothstep(.30+w.y,.16,f.y);
          c*=.86+.28*h2(id);far*=.25+.75*up;c*=1.-.62*min(seam,1.)*far;c+=c*lip*.45*far;
          vec2 r=vec2(mod(f.x,.78)-.39,d.y-.42),r2=vec2(d.x-.42,mod(f.y,.775)-.39);float o=min(length(r),length(r2)),aa=max(w.x,w.y);float stud=smoothstep(.12+aa,.10,o)*(1.-smoothstep(.05,.16,aa));c+=stud*(.1+.9*up)*c*(.6+1.4*smoothstep(.0,.1,(length(r)<length(r2)?r.y:r2.y)+.03));
          float run=slow(vec2(q.x*1.7,q.y*.10))*slow(vec2(q.x*.35+7.,q.y*.03));c*=1.-.55*smoothstep(.30,.62,run);gloss=.75-.5*smoothstep(.3,.6,run);}
        float lo=exp(-max(vAt.y,0.)*.045);vec3 l=uSky*(.42+.36*n.y)+uKey*(max(dot(n,normalize(vec3(-.25,.9,.3))),0.)*.95+.10)*smoothstep(-10.,95.,vAt.y)+uDeep*lo*(1.35-.75*n.y);
        // The lacquer mirrors a long cool window above, a few strips, and the green below.
        gloss*=.35+.65*up;vec3 r=reflect(-e,n);float fr=.045+.75*pow(side,5.),az=atan(r.x,r.z);float strip=smoothstep(.93,1.,sin(az*3.+.6))*smoothstep(-.25,.2,r.y)*smoothstep(.95,.5,r.y),sky=smoothstep(.35,.62,r.y)*(1.-.5*smoothstep(.8,1.,r.y));
        c=c*(l+vLit*uWarm)+gloss*(fr*(uKey*(sky*1.5+strip*2.4)+uSky*.5+uDeep*smoothstep(.1,-.6,r.y)*lo*2.)+vLit*uWarm*.05*pow(side,2.));
        c+=vInk*vK.y;
      }else if(k<2.5){ // slime behind glass
        float a=q.x*.55,b=q.y*.5;vec2 p=vec2(a,b-uTime*.55);float s=n2(p*.42+n2(p*.9)*1.3),v=1.-abs(s-.5)*9.;vec3 mid=vInk;c=mix(mid*.30,mid*1.05,smoothstep(.2,.85,s*.7+pow(side,1.5)*.6));c+=mid*max(v,0.)*.55;
        vec2 g=vec2(q.x*.62,q.y*.62-uTime*.8*(.6+.4*h2(vec2(floor(q.x*.62),3.)))),id=floor(g),f=fract(g)-.5;float h=h2(id),R=.12+.26*h*h,d=length(f-(h-.5)*.3);float bub=step(.62,h2(id+9.))*(smoothstep(R,R-.05,d)*.18+smoothstep(.06,.0,abs(d-R+.04))*.8);c+=vec3(.75,1.,.35)*bub*.7;
        vec3 r=reflect(-e,n);float az=atan(r.x,r.z);c+=uKey*(smoothstep(.95,1.,sin(az*2.+.5))*.55+smoothstep(.98,1.,sin(az*5.))*.35)*(.3+.7*side)+uSky*pow(side,3.)*.6;c*=vK.y*mix(1.,.55,uDry);
      }else if(k<3.5){c=vInk*vK.y*(1.-.35*side);if(vInk.b>vInk.r)c=mix(c,vec3(1.35,1.18,.86)*vK.y,uDry);
      }else if(k<4.5){ // warm window: panes, bars, somebody's lamp behind, and now and then a wheel that turns
        vec2 g=vec2(q.x*1.,q.y*3.),id=floor(g),f=abs(fract(g)-.5);float bar=1.-smoothstep(.44,.465,max(f.x,f.y*.99)),s=vK.y*17.,w=length(vec2(q.x*1.05,(q.y-.36)*1.9));
        c=mix(vec3(1.,.30,.03),vec3(1.,.72,.26),exp(-w*w*1.7))*(.62+.55*h2(id+floor(s)));
        vec2 z=vec2(q.x*1.4+.35*sin(s*3.),q.y*3.3-.9);float R=length(z),A=atan(z.x,z.y)+uTime*.35*(fract(s)>.5?1.:-1.),shade=step(fract(s*2.3),.55)*(smoothstep(.62+.07*sign(sin(A*9.)),.58+.07*sign(sin(A*9.)),R)*(1.-smoothstep(.46,.42,R)*step(.16,R)*step(.13,abs(sin(A*2.))*R)));
        c*=1.-.72*shade;c=mix(vec3(.05,.02,.06),c*1.75,bar);c*=uWarm*mix(.55,1.,smoothstep(26.,60.,vAt.y));c=mix(c,mix(vec3(.30,.20,.16),vec3(1.5,1.30,.98),bar),uDry*.85);
      }else if(k<5.5){ // slime running down
        float t=uTime*5.,a=q.x*7.,s=n2(vec2(a,q.y*.22+t*.22))*.6+n2(vec2(a*2.3+4.,q.y*.35+t*.33))*.4;c=mix(vInk*.35,vInk*1.25,smoothstep(.25,.75,s))+vec3(.8,1.,.4)*smoothstep(.66,.8,s)*.5;c+=vInk*pow(side,2.)*.6;c*=vK.y*(1.-uDry);if(uDry>.985)discard;
      }else{ // the deep: slow glowing currents between dark machines
        vec2 p=vAt.xz*.045;float s=n2(p*1.6+vec2(n2(p*2.+uTime*.03)*1.6,uTime*.05)),v=1.-abs(s-.5)*7.;c=vInk*(.35+.9*smoothstep(.2,.9,s))+vec3(.55,.95,.12)*max(v,0.)*.35;c*=mix(1.,.45,uDry);}
      gl_FragColor=vec4(haze_(c,vAt),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(h2(gl_FragCoord.xy+fract(uTime))-.5)/255.;}`,
  });
  return m;
}
// Soft light without a body: glow = halos round lamps and windows (instanced, always facing us), shafts = daylight falling through the roof.
export const glowMaterial = (u) =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uThin: u.uThin, uWarm: u.uWarm },
    vertexShader: `attribute vec4 spot;attribute vec4 tint;uniform float uThin;varying vec2 q;varying vec3 vC;void main(){q=position.xy*2.;vec4 v=viewMatrix*vec4(spot.xyz,1.);float d=length(v.xyz);v.xyz*=1.-min(.5,1.6/d);v.xy+=position.xy*2.*spot.w*(1.-min(.5,1.6/d));vC=tint.rgb*exp(-pow(d*uThin*.8,1.35))*smoothstep(4.,22.,d);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform float uWarm;varying vec2 q;varying vec3 vC;void main(){float r=length(q);if(r>1.)discard;float a=(1.-r);a*=a*a;gl_FragColor=vec4(vC*a*(.6+.4*uWarm),1.);}`,
  });
export const shaftMaterial = (u) =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { uKey: u.uKey, uTime: u.uTime, uDry: u.uDry },
    vertexShader: `varying vec2 u_;varying vec3 n_,v_;void main(){u_=uv;vec4 q=modelViewMatrix*vec4(position,1.);n_=normalMatrix*normal;v_=-q.xyz;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `uniform vec3 uKey;uniform float uTime,uDry;varying vec2 u_;varying vec3 n_,v_;void main(){float d=length(v_),f=abs(dot(normalize(n_),v_/d)),s=u_.x*6.28318;float a=pow(f,2.4)*smoothstep(0.,.75,u_.y)*(.68+.32*sin(s*7.+uTime*.05)*sin(s*17.-uTime*.08))*smoothstep(8.,40.,d);gl_FragColor=vec4(uKey*a*(.17+.20*uDry),1.);}`,
  });
