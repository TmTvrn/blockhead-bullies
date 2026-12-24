// The metal half: turned steel cuffs, screws, spring wire.
export const METAL = `
Skin metals(Skin k,vec3 p,vec3 n,vec3 q,vec3 axis,float kind,float node,float seed,Scars s,float rim,float tuck,float up,float cloud,float fine,float grit,float low){
  if(kind<5.5){ // turned steel: fine rings around the axis, a few knocks
    k.col=mix(vec3(.56,.535,.515),vec3(.66,.635,.61),cloud);k.metal=1.;k.rough=.24;k.brush=.72;
    vec3 a=normalize(axis+1e-5),o=normalize(cross(n,a)+1e-5);float across=dot(p,o)+seed+.004*(noise(p*3.)-.5),along=noise(p*2.)*2.;
    float line=noise(vec3(across*52.,along*1.6,3.))*.5+noise(vec3(across*92.,along*3.,9.))*.35+noise(vec3(across*128.,along*7.,5.))*.15;
    k.high=(line-.5)*.0011;k.rough+=(line-.5)*.20;k.col*=.90+.20*line;
    vec2 nick=pits(q,8.,.22*uWear,5.);float hit=smoothstep(.1,.6,nick.x);k.high-=hit*.0045;k.rough+=hit*.12;k.col*=1.-.25*hit;
    float hair=hairs(q,11.,.022,6.)*uWear;k.high-=hair*.0012;k.rough+=hair*.16;
    k.high+=-s.cut*.0065+s.lip*.0030-s.scrape*.0016;k.rough+=s.scrape*.2+s.smear*.1;k.col*=1.-.35*s.cut;k.brush*=1.-clamp(s.scrape+s.cut+hit,0.,1.)*.7;
    float tarnish=smoothstep(.70,1.15,tuck+.5*(fine-.45))*uWear;k.col=mix(k.col,vec3(.24,.17,.125),tarnish*.55);k.rough+=tarnish*.16;k.metal-=tarnish*.12;
    k.col=mix(k.col,vec3(.86,.84,.82),rim*.45);k.rough-=rim*.07;
  }else if(kind<6.5){ // screws
    k.col=mix(vec3(.60,.575,.55),vec3(.71,.69,.665),cloud);k.metal=1.;k.rough=.19+.10*(fine-.4);
    float slip=hairs(q,26.,.035,8.)*uWear;k.rough+=slip*.25;k.high=-slip*.0014+(noise(q*80.)-.5)*.0006;
    float tarnish=smoothstep(.35,.9,tuck+.6*(fine-.4))*uWear;k.col=mix(k.col,vec3(.10,.055,.035),tarnish*.7);k.rough+=tarnish*.35;k.metal-=tarnish*.4;k.col=mix(k.col,vec3(.88,.86,.84),rim*.4);
  }else if(kind<7.5){ // spring wire: darker, drawn lengthwise
    k.col=mix(vec3(.50,.465,.43),vec3(.62,.58,.54),cloud);k.metal=1.;k.rough=.20+.12*(noise(q*vec3(60.,9.,60.))-.4);k.high=(noise(q*70.)-.5)*.0010;
    float slip=hairs(q,13.,.03,9.)*uWear;k.rough+=slip*.2;k.high-=slip*.0013;float tarnish=smoothstep(.56,.85,fbm(q*7.)*.85+tuck*.18)*uWear;k.col=mix(k.col,vec3(.17,.085,.045),tarnish*.55);k.rough+=tarnish*.3;k.metal-=tarnish*.4;
  }return k;}
`;
// Worked out live, per pixel, on top of the baked sheet: finer than the sheet can hold. Rest-pose place `vAt`, smooth normal `vOut`,
// `what` = kind number. `paint` may change c0.rgb, gOrm.g (roughness), gOrm.b (metal), gCoat, gDull. `bump` may change the view-space `normal`.
// Fade everything out with distance (fwidth) so it never shimmers.
export const LIVE = { head: '', paint: '', bump: '', light: '' };
