// The soft half of him: used black rubber, cotton gloves, enamel, soles, the horn's bracket.
export const SOFT = `
// A field of small strokes. A cell may hold one bundle of nearly parallel lines on the skin, each line with its own start, length and depth.
// Most run up and back, the way he meets things; "turn" lets them stray. x how deep, y the burr along it, z the rubbed patch the bundle lies in.
float texel=.005; // the size of one spot of the sheet: nothing is drawn thinner, only fainter
vec3 rakes(vec3 p,vec3 n,float size,float lanes,float thin,float turn,float share,float seed){
  vec3 q=p*size,i=floor(q-.5),best=vec3(0.),way=abs(dot(n,vec3(0.,.573,-.819)))>.8?vec3(.9,1.,.2):vec3(0.,.7,-1.);float least=texel*size*lanes*.85;
  for(int c=0;c<8;c++){vec3 k=i+vec3(float(c&1),float((c>>1)&1),float(c>>2)),r=h3(k+seed);float luck=h1(k*1.37+seed+5.);if(luck>share)continue;
    vec3 d=q-k-r;if(abs(dot(d,n))>.42)continue;
    vec3 t=way+(h3(k*1.1+seed+8.)-.5)*turn;t-=n*dot(t,n);float flat_=length(t);if(flat_<.5)continue;t/=flat_;vec3 o=cross(n,t);
    float v=dot(d,t),u=dot(d,o)+v*v*(r.y-.5)*.8+.004*sin(v*9.+r.x*40.),L=floor(u*lanes);
    vec3 g=h3(vec3(L,luck*91.,r.z*57.)+seed);float wide=.05+.30*r.z*r.z,len=.03+.45*g.y*g.y,w=thin*(.5+1.1*pow(fract(g.x*7.),6.)),thick=max(w,least),e=abs(u*lanes-L-.5-(g.x-.5)*.5);
    float line=smoothstep(len,len*.1,abs(v-(g.x-.5)*2.*(.48-len)))*step(abs(L+.5),wide*lanes)*(.12+.88*g.z*g.z*g.z)*pow(w/thick,.6);
    best=max(best,vec3(smoothstep(thick,thick*.1,e)*line,smoothstep(thick*.7,thick*1.3,e)*smoothstep(thick*2.4,thick*1.4,e)*line,smoothstep(wide*1.25,wide*.3,abs(u))*smoothstep(.48,.1,abs(v))*(.35+.65*r.y)));}
  return best;}
Skin softs(Skin k,vec3 p,vec3 n,vec3 q,vec3 axis,float kind,float node,float seed,Scars s,float rim,float tuck,float up,float cloud,float fine,float grit,float low,inout float grease,inout float dust,float dirt){
  bool black=kind<.5,cloth=kind>.5&&kind<1.5,paint=kind>1.5&&kind<3.5,sole=kind>3.5&&kind<4.5,head=node>.5&&node<1.5,boot=node>1.5&&node<3.5;
  // How often a spot gets hit: brow, crown and sides of the head; toes, heels and flanks of the boots; every edge. Clumped, never bare.
  float busy=.45;
  if(head)busy=.34+.36*smoothstep(.15,.75,p.y)+.26*smoothstep(.62,.95,abs(p.x))+.22*smoothstep(.2,-.8,p.z)*smoothstep(-.5,.1,p.y);
  if(boot)busy=.30+.50*smoothstep(.25,.52,p.z)+.38*smoothstep(-.18,-.36,p.z)+.25*smoothstep(.26,.40,abs(p.x));
  busy=clamp((busy+rim*.25-tuck*.45)*(.55+.9*smoothstep(.30,.70,fbm(q*2.3+40.))),.10,1.)*uWear;
  vec3 wide=fwidth(p);texel=clamp(length(wide)*.62,.002,.012);
  vec3 big=rakes(q,n,sole?5.:1.45,sole?10.:38.,.25,sole?4.:1.3,busy+.40,13.),mid=rakes(q,n,3.6,16.,.25,cloth?9.:3.2,busy+.30,23.),wild=rakes(q,n,7.3,8.,.25,9.,busy*.7,37.);
  vec2 nick=pits(q,paint?8.:12.,(paint?.18:.42)*busy,3.);
  // Smears: broad wiped streaks that run along him, and dried drops with a rim.
  float wipe=smoothstep(.50,.74,noise(q*vec3(15.,2.6,2.6)+cloud*2.)*.65+noise(q*vec3(43.,5.,5.))*.35)*smoothstep(.42,.62,fbm(q*2.1+20.))*uWear;
  float drop=fbm(q*5.7+60.),tide=(smoothstep(.60,.625,drop)*smoothstep(.70,.63,drop))*uWear,lines=clamp(big.x+mid.x*.9+wild.x*.8,0.,1.),burr=clamp(big.y+mid.y+wild.y*.7,0.,1.),haze=clamp(big.z*.6+mid.z*.55,0.,1.);
  if(black){ // cast rubber: matte, pebbled, burnished gray where it was hurt, a little polished where it is handled
    vec3 turned=vec3(q.x*.8+q.y*.6,q.y*.8-q.x*.6,q.z)*mat3(1.,0.,0.,0.,.7,.714,0.,-.714,.7);float pebble=abs(noise(turned.yzx*47.)+noise(turned*61.)-1.)*1.8,grainy=noise(turned*29.);
    k.col=mix(vec3(.0036,.0034,.0043),vec3(.0072,.0066,.0080),cloud);k.col*=.80+.35*fine;
    k.rough=.48+.22*(low-.5)+.15*(fine-.5);k.coat=.18;k.coatRough=.29+.16*(low-.5);
    k.high=(pebble-.5)*.00045+(grainy-.5)*.00035+(fine-.5)*.0016;k.rough+=(.4-pebble)*.05;
    float polish=smoothstep(.40,.80,.55*busy+.55*fbm(q*3.1+9.)-.10*tuck)*uWear;k.rough-=polish*.12;k.coat+=polish*.14;k.coatRough-=polish*.07;k.high*=1.-polish*.35;
    float rub=smoothstep(.45,.95,rim*.75+.5*(low-.4)+.25*(fine-.5))*uWear;
    k.col=mix(k.col,vec3(.040,.037,.039),rub*.50);k.rough+=rub*.08;
    k.col+=vec3(.0030,.0027,.0028)*haze*(.4+.6*fine)+vec3(.0020,.0018,.0017)*wipe;k.rough+=haze*.11-wipe*.17-tide*.10;k.coatRough+=haze*.16+lines*.25-wipe*.08+tide*.12;k.col+=vec3(.003,.0026,.0024)*tide;
    float deep=smoothstep(.34,.85,lines);k.col+=vec3(.040,.037,.038)*lines;k.col=mix(k.col,vec3(.165,.153,.156),deep*.8);k.rough+=lines*.17-burr*.09;k.high+=-lines*.0050+burr*.0018;
    float gouge=smoothstep(.05,.45,nick.x);k.high-=gouge*.0050;k.col=mix(k.col,nick.y>.8?vec3(.060,.055,.056):vec3(.003),gouge*.7);k.rough+=gouge*.1;
    float hurt=clamp(s.lip*.45+s.scrape*.62,0.,1.);k.col=mix(k.col,vec3(.092,.085,.088),hurt*.62);
    k.col=mix(k.col,vec3(.022,.020,.022),s.cut*.7);k.rough+=s.cut*.15+s.scrape*.12+s.smear*.08;k.col+=vec3(.012,.011,.011)*s.smear*(.4+fine);k.coat*=1.-clamp(s.cut+s.scrape*.8+s.smear*.3+lines*.8+haze*.4,0.,1.);
    k.high+=-s.cut*.0085+s.lip*.0026-s.scrape*.0016;k.worn=rub;k.col=mix(k.col,vec3(.030,.026,.024),dirt*.35);dust*=1.15;
  }else if(cloth){ // white waxed cotton: no lacquer. The weave itself is live; here lie its slubs, creases, pills and stains
    float slub=(noise(q*vec3(6.,70.,6.))+noise(q*vec3(70.,6.,70.)+5.)-1.),fold=1.-abs(noise(q*vec3(2.6,5.6,3.)+low*.8)*2.-1.);fold=smoothstep(.55,1.,fold)*smoothstep(.40,.60,fbm(q*3.+30.));
    k.col=mix(vec3(.545,.52,.52),vec3(.625,.60,.595),cloud);k.col*=1.+.06*slub+.12*(fine-.5);k.rough=.50+.10*slub+.14*(low-.5)+.10*(fine-.5);k.coat=0.;k.coatRough=.6;
    k.high=slub*.0004+(low-.5)*.0030-fold*.0040;k.col*=1.-fold*.04;
    float pill=smoothstep(.05,.5,nick.x)*step(nick.y,.6);k.high+=pill*.0040;k.col=mix(k.col,vec3(.60,.57,.56),pill*.35);
    float tip=smoothstep(-.52,-.78,p.y)+.55*smoothstep(.03,.14,p.z)*smoothstep(-.28,-.38,p.y)*smoothstep(-.56,-.46,p.y)+.5*smoothstep(.45,.62,abs(p.x)),soil=clamp(tip*(.35+1.3*(low-.25))+.35*(low-.5)+.4*rim*(fine-.3),0.,1.)*uWear;
    k.col*=mix(vec3(1.),vec3(.66,.585,.55),soil*.62);k.col*=mix(vec3(1.),vec3(.80,.74,.69),tide*.35+wipe*.22);k.col*=mix(vec3(1.),vec3(.74,.68,.66),haze*.32*smoothstep(.2,.7,fine));
    float fray=clamp(s.scrape*.5+s.smear*.30+lines*.22,0.,1.);k.col*=mix(vec3(1.),vec3(.56,.49,.47),fray*.75);k.col=mix(k.col,vec3(.33,.28,.27),s.cut*.40);
    k.high+=-s.cut*.0040+s.lip*.0022+s.scrape*.0010-lines*.0008;k.rough+=fray*.20+soil*.14+fold*.05;k.col*=mix(vec3(1.),vec3(.78,.69,.70),dirt*.55);k.worn=soil;grease=0.;dust*=.15;
  }else if(paint){ // enamel on metal: pink, or the white band. Chips show primer, then steel
    bool pink=kind<2.5;k.col=pink?mix(vec3(.46,.005,.100),vec3(.58,.010,.145),cloud):mix(vec3(.62,.585,.58),vec3(.70,.67,.665),cloud);k.col*=.92+.16*fine;
    k.rough=.42+.10*(low-.5)+.06*(fine-.5);k.coat=.72;k.coatRough=.075+.12*wipe+.07*low;k.high=(noise(q*24.)-.5)*.0016+(noise(q*9.)-.5)*.0016;
    float ragged=rim*.95+.62*(fbm(q*13.)-.5)+.30*(noise(q*60.)-.5),hit=nick.x*(.6+rim);
    float bare=max(max(smoothstep(.80,.88,ragged)*uWear,s.chip),smoothstep(.30,.42,hit)),prim=max(max(smoothstep(.69,.75,ragged)*uWear,smoothstep(.01,.25,s.chip)),smoothstep(.10,.18,hit)),lift=max(smoothstep(.60,.69,ragged)*uWear,smoothstep(.02,.10,hit))*(1.-prim);
    bare=max(bare,smoothstep(.55,.9,s.cut));prim=max(prim,smoothstep(.15,.5,s.cut));
    k.col*=1.-lift*.35;k.high+=lift*.0008;
    k.col=mix(k.col,pink?mix(vec3(.60,.50,.52),vec3(.52,.30,.36),fine):vec3(.33,.285,.29),prim);k.rough=mix(k.rough,.70,prim);k.coat*=1.-prim;
    float oxide=smoothstep(.46,.72,fbm(q*21.));vec3 iron=mix(vec3(.46,.44,.425),vec3(.20,.075,.035),oxide*.7);
    k.col=mix(k.col,iron,bare);k.metal=bare*(1.-oxide*.6)*.55;k.rough=mix(k.rough,mix(.40,.78,oxide),bare);
    float fade=clamp(lines*.8+haze*.12+s.scrape*.6,0.,1.)*(1.-prim);k.col=mix(k.col,pink?vec3(.62,.16,.27):vec3(.40,.36,.36),fade*.50);k.coat*=1.-clamp(fade*.8+haze*.2,0.,1.);k.coatRough+=fade*.3+haze*.14;k.rough+=fade*.2;
    k.col*=mix(vec3(1.),vec3(.72,.62,.58),clamp(tide*.35+wipe*.2+haze*.15,0.,1.));
    k.high+=-prim*.0024-bare*.0026-s.cut*.004-s.scrape*.0010-lines*.0011;k.worn=bare;
  }else if(sole){ // soles: chalky rubber, dirt trodden into every pore, edges walked off
    float pore=noise(q*64.),grain=fbm(q*22.);k.col=mix(vec3(.47,.43,.415),vec3(.58,.545,.525),cloud);k.rough=.80+.12*(fine-.5)-.06;k.high=(pore-.5)*.0009+(grain-.5)*.0011;
    float walk=smoothstep(.10,.0,p.y+.06*(low-.5))*uWear,rub=smoothstep(.50,1.,rim*.8+.6*(fine-.4))*uWear,grime=smoothstep(.50,.28,grain+.25*(pore-.5))*(.25+.7*busy);
    float dark=clamp(walk*(.25+.6*fine)+rub*.28+grime*.34+s.smear*.55*fine*1.6+s.scrape*.5+s.cut*.8+lines*.50+haze*.16+wipe*.14,0.,.88);
    k.col=mix(k.col,vec3(.21,.170,.148),dark);k.rough+=dark*.08-wipe*.08;float gone=smoothstep(.05,.4,nick.x);k.high-=gone*.0060+s.cut*.008+s.scrape*.002+rub*.0025*fine+lines*.0022;k.col*=1.-gone*.45;k.worn=dark;
  }else{ // horn bracket: dark pink, once clear, now dull from handling
    k.col=mix(vec3(.090,.0030,.031),vec3(.150,.006,.053),cloud);k.rough=.48+.14*(low-.5);k.coat=.45;k.coatRough=.20+.12*wipe;k.high=(low-.5)*.0014+(abs(noise(q*48.)-.5)-.25)*.0009;
    float rub=smoothstep(.55,1.,rim*.85+.5*(low-.4))*uWear;k.col=mix(k.col,vec3(.30,.09,.16),rub*.45);k.rough+=rub*.12;k.coat*=1.-rub*.6;
    float hurt=clamp(s.lip+s.scrape*.7+lines*.7+haze*.12,0.,1.);k.col=mix(k.col,vec3(.27,.11,.165),hurt*.55);k.high+=-s.cut*.009+s.lip*.003-lines*.0022;k.rough+=s.cut*.2+s.scrape*.2+haze*.08;k.coat*=1.-hurt*.8;
    float gouge=smoothstep(.05,.45,nick.x);k.high-=gouge*.004;k.col*=1.-gouge*.5;
  }return k;}
`;
// Worked out live, per pixel, on top of the baked sheet: finer than the sheet can hold. Rest-pose place `vAt`, smooth normal `vOut`,
// `what` = kind number. `paint` finds the slope of the fine relief in rest space; `bump` turns it into the view through the
// screen's own steps, so it sticks to a glove that closes. All of it fades before it gets smaller than a pixel.
export const LIVE = {
  head: `
const mat3 sTurn=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
vec3 sSlope=vec3(0.);float sFuzz=0.;
float s1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
// Noise with its slope.
vec4 sNoise(vec3 p){vec3 i=floor(p),f=p-i,u=f*f*(3.-2.*f),d=6.*f*(1.-f);
  float a=s1(i),b=s1(i+vec3(1,0,0)),c=s1(i+vec3(0,1,0)),e=s1(i+vec3(1,1,0)),g=s1(i+vec3(0,0,1)),h=s1(i+vec3(1,0,1)),j=s1(i+vec3(0,1,1)),l=s1(i+vec3(1,1,1));
  vec4 lo=vec4(a,b,c,e),hi=vec4(g,h,j,l),m=mix(lo,hi,u.z);vec2 y=mix(m.xy,m.zw,u.y),x=mix(m.xz,m.yw,u.x),z=mix((hi-lo).xy,(hi-lo).zw,u.y);
  return vec4(mix(y.x,y.y,u.x),vec3(y.y-y.x,x.y-x.x,mix(z.x,z.y,u.x))*d);}
// One bundle of hairlines per cell; they thin out before the border of the cell. xyz slope, w line.
vec4 sHairs(vec3 p,vec3 n,float lanes,float turn,float px){vec3 k=floor(p),f=p-k-.5;float a=s1(k+3.),b=s1(k+9.),r0=s1(k+17.);vec3 dir=(abs(dot(n,vec3(0.,.573,-.819)))>.8?vec3(.9,1.,.2):vec3(0.,.7,-1.))+(vec3(a,b,r0)-.5)*turn;dir-=n*dot(dir,n);float flat_=length(dir);dir/=flat_+1e-4;vec3 o=cross(n,dir);
  float v=dot(f,dir),u=dot(f,o)+v*v*(b-.5)*.2,x=u*lanes,L=floor(x),r=s1(vec3(L,a*83.,b*71.)),e=x-L-.5-(r-.5)*.5,w=max(.07+.10*fract(r*7.),px*lanes*.6),g=exp(-e*e/(w*w));
  vec3 c=abs(f);g*=smoothstep(.4,.6,flat_)*smoothstep(.5,.28,max(c.x,max(c.y,c.z)))*step(.55,fract(r*13.))*fract(r*29.)*min(1.,.12/w);return vec4(o*(e/w)*g,g);}
// Plain weave: threads over and under by turns, and the twist in each. xy slope, z height.
vec3 sWeave(vec2 p){vec2 i=floor(p),f=p-i-.5;bool over=mod(i.x+i.y,2.)<1.;vec2 c=over?f:f.yx;float a=1.-3.2*c.x*c.x,b=1.-2.4*c.y*c.y;
  float ply=cos((c.x*1.9+c.y)*13.);vec2 g=vec2(-6.4*c.x*b,-4.8*c.y*a)*.5-vec2(1.9,1.)*sin((c.x*1.9+c.y)*13.)*.30;return vec3(over?g:g.yx,a*b+ply*.07);}`,
  paint: `
  {vec3 sn=normalize(vOut),step_=fwidth(vAt);float px=max(step_.x,max(step_.y,step_.z));vec3 sq=vAt+vNode*13.;
  #define SEEN(f) (1.-smoothstep(.22,.60,px*(f)))
  if(what<.5){ // rubber: pebbled skin, sanded grain, and hairlines everywhere
    vec3 st=sTurn*sq;vec4 b=sNoise(st.yzx*171.),a=sNoise(st*83.+b.yzw*.16);float sa=SEEN(83.),sb=SEEN(171.);
    sSlope=(a.yzw*.068*sa+b.wyz*.060*sb)*sTurn;gOrm.g+=(.5-a.x)*.16*sa+(b.x-.5)*.12*sb;c0.rgb*=1.+(a.x-.5)*.7*sa;
    vec4 h=sHairs(sq*7.3,sn,34.,1.8,px*7.3),l=sHairs(sq*12.1+5.,sn,20.,9.,px*12.1);float many=.15+.95*smoothstep(.34,.72,sNoise(sq*3.3).x),line=(h.w+l.w*.55)*many;
    sSlope+=(h.xyz+l.xyz*.6)*.34*many*SEEN(150.);c0.rgb+=vec3(.075,.069,.071)*line;gOrm.g+=line*.06;gCoat*=1.-min(line,1.)*.7;
  }else if(what<1.5){ // cotton
    vec4 a=sNoise(sq*9.);vec3 at=sq*116.+a.yzw*.30,w=pow(abs(sn),vec3(9.));w/=w.x+w.y+w.z;float s=1.-smoothstep(.17,.44,px*116.);
    vec3 X=sWeave(at.zy),Y=sWeave(at.xz),Z=sWeave(at.xy);float high=dot(w,vec3(X.z,Y.z,Z.z));
    sSlope=(vec3(0.,X.y,X.x)*w.x+vec3(Y.x,0.,Y.y)*w.y+vec3(Z.x,Z.y,0.)*w.z)*vec3(.17,.12,.17)*s;
    vec4 b=sNoise(sq*170.);sSlope+=b.yzw*.14*SEEN(170.);
    // No two threads are the same: thicker, thinner, whiter.
    float thread=dot(w,vec3(s1(vec3(floor(at.z),1.,floor(at.y*.11)))+s1(vec3(floor(at.y),2.,floor(at.z*.11))),s1(vec3(floor(at.x),3.,floor(at.z*.11)))+s1(vec3(floor(at.z),4.,floor(at.x*.11))),s1(vec3(floor(at.x),5.,floor(at.y*.11)))+s1(vec3(floor(at.y),6.,floor(at.x*.11)))))-1.;
    c0.rgb*=1.+s*((high-.58)*.26+thread*.13);gOrm.g+=(.55-high)*.16*s;gCoat=0.;sFuzz=.75+.5*a.x;
  }else if(what<4.5&&what>3.5||what>7.5&&what<8.5){ // soles and bracket
    vec4 a=sNoise(sq*105.),b=sNoise(sq*230.);float sa=SEEN(105.),k=what<5.?1.:.45;sSlope=(a.yzw*.13*sa+b.yzw*.10*SEEN(230.))*k;gOrm.g+=(a.x-.5)*.14*sa;c0.rgb*=1.+(a.x-.5)*.30*sa*k;
    vec4 h=sHairs(sq*8.,sn,26.,9.,px*8.);sSlope+=h.xyz*.3*SEEN(150.);c0.rgb*=1.+h.w*(what<5.?-.3:.8);gCoat*=1.-h.w*.6;
  }else if(painted){ // enamel: orange peel, and swirls from many wipings
    vec4 a=sNoise(sq*38.);sSlope=a.yzw*.022*SEEN(38.);vec4 h=sHairs(sq*6.1,sn,36.,3.,px*6.1),l=sHairs(sq*10.3+5.,sn,24.,9.,px*10.3);float line=(h.w+l.w)*(1.-gOrm.b);
    sSlope+=(h.xyz+l.xyz)*.20*SEEN(150.);gDull+=line*.25+(a.x-.5)*.03;gCoat*=1.-min(line,1.)*.5;c0.rgb*=1.+line*.22;gOrm.g+=line*.1;
  }}`,
  bump: `
  {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
  vec2 dh=vec2(dot(sSlope,dFdx(vAt)),dot(sSlope,dFdy(vAt)));vec3 g=sign(det)*(dh.x*r1+dh.y*r2)/max(abs(det),1e-9);normal=normalize(normal-g/max(1.,length(g)*1.3));}`,
  light: `
  // Waxed cotton: a broad soft shine, fluff at the rim, no hard mirror.
  if(sFuzz>0.){float f=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),2.5)*sFuzz;reflectedLight.directDiffuse*=1.+f*.8;reflectedLight.indirectDiffuse*=1.+f*.55;reflectedLight.directSpecular*=2.6;reflectedLight.indirectSpecular*=2.4;}`,
};
