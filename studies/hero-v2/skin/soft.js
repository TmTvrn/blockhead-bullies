// The soft half of him: black vinyl, cloth gloves, enamel, soles, the horn's bracket.
export const SOFT = `
Skin softs(Skin k,vec3 p,vec3 n,vec3 q,vec3 axis,float kind,float node,float seed,Scars s,float rim,float tuck,float up,float cloud,float fine,float grit,float low,inout float grease,inout float dust,float dirt){
  if(kind<.5){ // used black vinyl: soft, a little blue, whitened where it was hurt
    k.col=mix(vec3(.0072,.0068,.0088),vec3(.0125,.0118,.0145),cloud);k.rough=.37+.06*(fine-.5);k.coat=.42;k.coatRough=.14;
    k.high=(noise(q*46.)-.5)*.00022+(fine-.5)*.0009;
    float rub=smoothstep(.50,.95,rim*.8+.45*(low-.4))*uWear;
    k.col=mix(k.col,vec3(.052,.047,.050),rub*.55);k.rough+=rub*.14;k.coat*=1.-rub*.6;
    float hurt=clamp(s.lip*.8+s.scrape*.75,0.,1.);k.col=mix(k.col,vec3(.135,.125,.130),hurt*.70);
    k.col=mix(k.col,vec3(.030,.027,.030),s.cut*.8);k.rough+=s.cut*.28+s.scrape*.24+s.smear*.14;k.coat*=1.-clamp(s.cut+s.scrape*.8+s.smear*.3,0.,1.);
    k.high+=-s.cut*.0105+s.lip*.0036-s.scrape*.0016;k.worn=rub;
  }else if(kind<1.5){ // gloves: clean, plump white vinyl
    k.col=mix(vec3(.545,.515,.535),vec3(.61,.585,.60),cloud);k.rough=.33+.05*(fine-.5);k.coat=.5;k.coatRough=.13;
    k.high=(noise(q*30.)-.5)*.0003+(low-.5)*.0012;
    float rub=smoothstep(.72,1.,rim*.85+.5*(low-.4))*uWear;k.col=mix(k.col,vec3(.62,.545,.525),rub*.40);k.rough+=rub*.12;
    k.col=mix(k.col,vec3(.40,.33,.32),clamp(s.scrape*.42+s.smear*.12,0.,.6));k.col=mix(k.col,vec3(.30,.225,.215),s.cut*.72);
    k.high+=-s.cut*.0085+s.lip*.003-s.scrape*.0012;k.rough+=s.cut*.2+s.scrape*.18;k.coat*=1.-clamp(s.cut+s.scrape*.6,0.,1.);
    k.col*=mix(vec3(1.),vec3(.80,.70,.73),dirt*.55);grease*=.6;dust*=.25;
  }else if(kind<3.5){ // enamel on metal: pink, or the white band. Chips show primer, then steel.
    bool pink=kind<2.5;k.col=pink?mix(vec3(.50,.006,.112),vec3(.60,.010,.150),cloud):mix(vec3(.66,.625,.625),vec3(.73,.70,.70),cloud);
    k.rough=.33+.05*(fine-.5);k.coat=.9;k.coatRough=.045;k.high=(noise(q*17.)-.5)*.0011;
    vec2 nick=pits(q,7.,.16*uWear,3.);float ragged=rim*.95+.62*(fbm(q*13.)-.5)+.30*(noise(q*60.)-.5);
    float bare=max(max(smoothstep(.80,.88,ragged)*uWear,s.chip),smoothstep(.35,.5,nick.x)*step(.55,rim+nick.y*.5)),prim=max(max(smoothstep(.70,.76,ragged)*uWear,smoothstep(.01,.25,s.chip)),smoothstep(.15,.25,nick.x)*step(.55,rim+nick.y*.5));
    bare=max(bare,smoothstep(.55,.9,s.cut));prim=max(prim,smoothstep(.15,.5,s.cut));
    k.col=mix(k.col,pink?vec3(.66,.56,.58):vec3(.36,.31,.32),prim);k.rough=mix(k.rough,.62,prim);k.coat*=1.-prim;
    float oxide=smoothstep(.52,.75,fbm(q*21.));vec3 iron=mix(vec3(.60,.575,.555),vec3(.26,.10,.045),oxide*.6);
    k.col=mix(k.col,iron,bare);k.metal=bare*(1.-oxide*.6)*.55;k.rough=mix(k.rough,mix(.34,.72,oxide),bare);
    k.high+=-prim*.0022-bare*.0026-s.cut*.004-s.scrape*.0010;k.col=mix(k.col,k.col*.6+vec3(.17),s.scrape*.35*(1.-prim));k.coatRough+=s.scrape*.3;k.worn=bare;
  }else if(kind<4.5){ // soles: matte rubber with walked-off edges
    k.col=mix(vec3(.54,.50,.485),vec3(.63,.595,.58),cloud);k.rough=.68+.1*(fine-.5);k.high=(noise(q*70.)-.5)*.0011+(fbm(q*22.)-.5)*.0016;
    float walk=smoothstep(.09,.0,p.y+.05*(low-.5))*uWear,rub=smoothstep(.55,1.,rim*.8+.6*(fine-.4))*uWear;
    k.col=mix(k.col,vec3(.19,.145,.125),clamp(walk*(.30+.5*fine)+rub*.34+s.smear*.75+s.scrape*.55+s.cut*.8,0.,.88));k.high-=s.cut*.008+s.scrape*.002+rub*.0015*grit;
  }else if(kind<8.5){ // horn bracket: dark pink, half clear
    k.col=mix(vec3(.105,.0035,.036),vec3(.155,.006,.055),cloud);k.rough=.30;k.coat=.8;k.coatRough=.07;k.high=(low-.5)*.0014;
    float rub=smoothstep(.6,1.,rim*.85+.5*(low-.4))*uWear;k.col=mix(k.col,vec3(.34,.10,.18),rub*.45);k.rough+=rub*.15;k.coat*=1.-rub*.5;
    k.col=mix(k.col,vec3(.30,.13,.19),clamp(s.lip+s.scrape*.7,0.,1.)*.6);k.high+=-s.cut*.009+s.lip*.003;k.rough+=s.cut*.2+s.scrape*.2;
  }return k;}
`;
// Worked out live, per pixel, on top of the baked sheet: finer than the sheet can hold. Rest-pose place `vAt`, smooth normal `vOut`,
// `what` = kind number. `paint` may change c0.rgb, gOrm.g (roughness), gOrm.b (metal), gCoat, gDull. `bump` may change the view-space `normal`.
// Fade everything out with distance (fwidth) so it never shimmers.
export const LIVE = { head: '', paint: '', bump: '', light: '' };
