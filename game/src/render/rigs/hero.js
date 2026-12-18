import {
  PI,sin,cos,max,sides,ramp,ease,pulse,beat,
  snow,mint,deep,glass,makeHand
} from './builder.js';

export function buildHero(part,body){
  const core=part(body,({shell,poly})=>{
    shell([[0,.176,.165,glass],[.462,.294,.224,deep]]);
    poly(mint,[0,.345,-.112,.223,0,.101,.112,.223],.234);
  },0,.414,0);
  const bell=part(core,({shell})=>{
    shell([
      [-.341,.503,.36,deep],[-.245,.535,.4,snow],
      [-.173,.452,.353,snow],[.179,.434,.353,deep,0,glass],
      [.338,.324,.242,snow]
    ]);
  },0,.762,0);
  // A crooked tuning fork keeps the bell identifiable from behind, even
  // with both hands in flight. The tines snap back on the second beat.
  const fork=part(bell,({poly})=>{
    poly(mint,[-.241,.487,-.241,.103,0,-.042,.241,.103,.241,.572,.092,.572,.092,.211,-.092,.211,-.092,.487],-.084,.168);
  },.061,.297,.084);
  const eyes=part(bell,({poly})=>{
    for(const d of sides)poly(0xb5fff1,[-.054,-.112,.054,-.112,.054,.112,-.054,.112],0,0,.171*d);
  },0,.01,.357);
  eyes.name='visorEyes';
  const limbs=sides.map((d,i)=>{
    const boot=part(body,({shell})=>shell([
      [-.43,.197,.291,deep,.08],[-.32,.197,.291,mint,.08],
      [-.162,.191,.25,snow,.045],[.035,.148,.143,snow,-.019]
    ]));
    boot.name=d<0?'bootL':'bootR';
    const mitt=makeHand(d);
    mitt.material=core.material;
    body.add(mitt);
    return {d,i,boot,mitt};
  });
  return (t,k,p,m,_w,c)=>{
    const fire=k==='fire',twin=fire&&c.mode==='encore';
    const parry=k==='parry',deflect=k==='deflect';
    const air=c.jump>0?sin(PI*ramp(c.jump/.64)):k==='jump'?sin(PI*p):c.tuck;
    // Load the boots on button-down. The bell leads, then the fork and
    // mitts catch up. A soft landing can finish over the next run or shot.
    const active=c.launch&&c.launch.time>c.catchAt&&k!=='stun';
    const u=active?(t-c.launch.time)/c.launch.duration:2;
    const skid=active?c.launch.braking:0;
    const push=beat(u,-.086,.072,.125,.32),dash=beat(u,.048,.324,.535,1.08);
    const trail=beat(u,.11,.414,.605,1.19),brake=beat(u,.69,.988,1.067,1.46)*(.46+.54*skid);
    const settleBoots=beat(u,1.056,1.36,1.39,1.72);
    const brace=parry?pulse(p,.103,.453)*(active?.41:1):deflect?1-ease(p/.219):0;
    const carve=active?sin(c.dashYaw-c.launch.yaw)*trail:0;
    const peal=deflect?beat(p,0,.267,.515,1):0;
    // The brief draw-in ends on the simulation's release. Body recoil
    // continues independently while either hand crosses the court.
    const draw=fire?beat(p,0,.126,.138,.278):0;
    const kick=fire?beat(p,.19,.32,.358,.77)*(twin?1.46:1):0;
    const settle=fire?beat(p,.524,.782,.799,1):0;
    const tilt=fire?c.side*(kick-.67*draw-.26*settle):0;
    const sway=sin(4.17*t),ready=c.riposte>0?1:0;
    const profile=sin(c.yaw)**2;
    const run=m*(1-max(air,brace,dash,push,.75*trail));
    const step=sin(16*t)*run;
    const x=sin(c.moveYaw-c.yaw), z=cos(c.moveYaw-c.yaw);
    const dx=sin(c.dashYaw-c.yaw), dz=cos(c.dashYaw-c.yaw);
    const lean=.86*dash-.23*push-.31*brake+.078*settleBoots;
    const press=.217*push-.071*dash+.178*brake-.045*settleBoots;
    core.scale.set(1+.52*press,1-press,1+.52*press);
    core.position.set(.034*tilt+.091*x*run+.19*dx*lean,
      .414+.066*Math.abs(step)+.02*sway-.106*brace-.073*draw+.032*dash+.072*peal-.43*press,
      .056*draw-.114*kick-.069*brace+.037*settle+.19*dz*lean);
    core.rotation.set(.074+.162*run*z+lean*dz+.091*draw-.204*kick+.157*brace-.205*peal,
      .125*step+.379*tilt+.28*carve,-.162*run*x-lean*dx+.22*carve+.057*step-.168*tilt);
    // Favor the camera slightly in profile. The fork swivels on top so its
    // notch stays open while Pip aims and strafes independently.
    // Lift the visor above the near hand on a catch. Only the head turns
    // slightly toward the camera. The gloves still point down the aim lane.
    const glance=profile*(deflect?1-ease((p-.52)/.48):.46*brace);
    bell.rotation.set(-.14-.59*core.rotation.x+.122*brace+.075*kick-.37*glance,
      -(.421*profile+.27*glance)*sin(c.yaw)-.84*core.rotation.y+.066*sin(t*2.62)*(1-m),-.088*air+.061*sway-.53*core.rotation.z);
    const lag=.57*trail-.31*brake+.102*settleBoots;
    fork.rotation.set(.085-.216*draw+.38*kick-.149*settle-.326*peal-dz*lag,
      -c.yaw+.551*sin(c.yaw),-.32+.08*sway+.107*step+.354*tilt+dx*lag);
    eyes.scale.y=sin(3*t)>.989&&!m&&!fire&&!parry&&!deflect?.084:1-.53*kick-.574*brace+.216*peal+.19*glance;
    eyes.scale.x=1+.31*kick+.427*brace;
    eyes.position.x=.045*sin(2.62*t)*(1-max(m,+fire));
    for(const {d,i,boot,mitt} of limbs){
      const stride=d*step,lift=max(0,d*cos(16*t))*run;
      const rear=ramp(.5-.5*d*(dx+dz));
      const skate=trail*(.161-.716*rear)+.29*brake*(1-rear);
      boot.position.set(d*(.263+.069*brace+.055*peal)+.113*x*stride+dx*skate,
        .43+.197*lift+air*(.22-.044*d)+trail*(.082+.197*rear),
        d*(.045+.141*profile)+.181*z*stride+.171*d*air+dz*skate);
      boot.rotation.set(-.547*z*stride+(.214-.806*d)*air+.641*trail*dz,.126*d,-.314*stride*x+.125*d*brace-.47*trail*dx);
      const hand=c.hands?.[i];
      mitt.visible=!hand||hand.phase==='dock';
      if(!mitt.visible)continue;
      const catchUp=hand&&hand.age<.16?sin(PI*hand.age/.16):0;
      const lead=fire&&(twin||d===c.side);
      const wind=lead?draw:0;
      // Pull the wrist to its socket at launch and ease it back out on catch.
      const dock=max(lead?beat(p,0,.18,.22,.47):0,hand?1-ease(hand.age/.135):0);
      const idle=sin(t*4.17+.93*d);
      const spread=1.017+.074*profile+.091*air+.145*peal+.031*ready-.257*brace+.038*catchUp;
      mitt.position.set(d*(spread+.18*dx*dx*dash)-.74*dx*lag,
        .763+.073*idle+.199*air+.118*brace+.124*ready+.338*peal+.06*stride-.22*d*dx*trail+.14*brake,
        .137-.22*stride+.922*profile**3+d*.056-.118*wind-.108*catchUp+.446*brace-dz*lag);
      mitt.position.x+=(d/1.08-mitt.position.x)*dock;
      mitt.position.y+=(.88/1.08-mitt.position.y)*dock;
      mitt.position.z+=((.15+.4*profile**2)/1.08-mitt.position.z)*dock;
      mitt.rotation.set((.833+.179*idle-.524*profile+.26*stride+.518*dash-.36*brace)*(1-dock),
        d*(.069-.686*brace+.457*peal),d*(.058+.296*air+.317*peal+.272*brace));
      const size=1+.098*trail+.115*wind+.161*ready+.178*catchUp+.194*peal;
      mitt.scale.set(size,size,size-.244*wind-.269*catchUp);
    }
    if(k==='show'&&c.triangle&&!c.reduce&&t<.82){
      // Pip conducts the last notes with the same two flying hands.
      const flick=beat(t,0,.093,.136,.278)+beat(t,.216,.302,.342,.48)+beat(t,.432,.51,.565,.79);
      fork.rotation.z+=.45*flick;
      bell.rotation.z-=.13*flick;
      eyes.scale.y=1+.19*flick;
      for(const {d,mitt} of limbs){
        const cue=d>0?beat(t,0,.11,.135,.31)+beat(t,.406,.536,.58,.82):beat(t,.181,.315,.35,.6);
        mitt.position.y+=(d>0?.73:.51)*cue;
        if(d<0)mitt.position.x-=.48*cue;
        mitt.position.z+=.45*cue;
        mitt.rotation.z-=d*.71*cue;
      }
    }
    if(k==='powerdown'){
      // The two clappers go silent a beat apart, then the fork droops.
      const down=ease((p-.26)/.35), bounce=beat(p,.57,.68,.7,.83);
      core.position.y+=.19*bounce-.23*down;
      core.rotation.x-=.31*(1-down);
      bell.rotation.x=-.19+.38*down-.19*bounce;
      bell.rotation.z=-.33*down+.21*bounce;
      fork.rotation.z+=.47*sin(p*25)*(1-p)-.39*ease((p-.62)/.29);
      eyes.scale.y=1.44-1.35*ease((p-.23)/.38);
      eyes.scale.x=1+.63*down;
      for(const {d,boot,mitt} of limbs){
        const stepP=ramp((p-.12-d*.034)/.55);
        const hop=sin(PI*stepP);
        boot.position.x+=d*.13*down;
        boot.position.z+=.22*down;
        mitt.position.set(d*(1+.65*stepP),.77+.93*hop-.47*stepP+.16*beat(p,.7,.76,.77,.93),.46*stepP);
        mitt.rotation.set(.78*(1-stepP),0,d*PI*stepP);
      }
    }
  };
}
