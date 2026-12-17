import {classic} from './palette.js';
// Big Bellows opens twice, holds its breath and coughs one burning coal.
// Nothing along the arc hurts. The one contact is the marked landing.
export const KILN={r:2.04,lock:.28,flight:.74,inhale:.34};
const {sin,cos,min,max,PI}=Math;
const ease=t=>(t=min(1,max(0,t)),t*t*(3-2*t));

export function coalArc(a,u,out){
  const {from,aim}=a;
  out.x=from.x*(1-u)+aim.x*u;
  out.z=from.z*(1-u)+aim.z*u;
  out.y=1.31-.94*u+9.88*u*(1-u)+(a.level||0);
}

// Accordion cheeks pull out sideways. Keeping the face and the boots on
// separate pivots lets the kiln heave without distorting that square head.
export function buildKiln(part,body,face){
  const {red,blue,gold,ink}=classic;
  const belly=part(body,({shell,drum,box})=>{
    shell([[-.63,.53,.46,blue],[-.41,.74,.6,blue],[.412,.74,.6,red],[.63,.53,.46,red]]);
    // The octagonal firebox reads from the front. The same opening
    // breaks into two stepped vents below the head at the back.
    drum(ink,0,0,.61,.684,.684,.33,8,PI/2,0,PI/8);
    drum(red,0,0,.766,.598,.598,.09,8,PI/2,0,PI/8);
    drum(ink,0,0,.807,.521,.521,.038,8,PI/2,0,PI/8);
    for(const s of [-1,1])box(ink,0,.145*s,-.604,.67+.128*s,.147,.036);
    box(ink,0,.669,0,.817,.214,.772);
  });
  const hearth=part(belly,({poly})=>{
    poly(red,[-.339,-.18,-.36,.167,-.205,.052,.015,.446,.156,.085,.368,.209,
      .329,-.177,.16,-.347,-.15,-.347]);
    poly(gold,[-.212,-.177,-.058,.2,.019,-.026,.186,.068,.204,-.183,
      .10,-.305,-.093,-.305],.008);
  },0,0,.839);
  const head=part(belly,({box})=>box(gold,0,0,0,1.16,1.16,1.16));
  const act=face(head,1.16,undefined,'kiln');
  const sides=[-1,1].map(s=>{
    const bellows=part(belly,({drum,poly})=>{
      // Sawtooth folds terminate in broad red end plates.
      for(let i=0;i<2;i++){
        drum(ink,.118+i*.43,0,0,.42,.67,.236,6,0,0,-PI/2);
        drum(blue,.333+i*.43,0,0,.67,.42,.194,6,0,0,-PI/2);
      }
      drum(red,.938,0,0,.682,.65,.227,6,0,0,-PI/2);
      // The vent's flame stays visible when the firebox turns away.
      drum(ink,1.068,0,0,.527,.527,.056,6,0,0,-PI/2);
      poly(gold,[-.31,-.148,-.32,.163,-.178,.05,-.031,.399,.153,.05,.315,.155,
        .31,-.148,.143,-.307,-.143,-.307],0,0,1.102,0,0,PI/2);
    },.689*s,0,0);
    bellows.name='bellows';
    const boot=part(body,({shell})=>{
      shell([[0,.35,.46,ink,.087],[.116,.38,.51,ink,.087],[.33,.36,.462,blue,.087],
        [.44,.286,.282,blue,-.088],[.518,.267,.253,ink,-.088],[.83,.217,.227,red,-.088]]);
    });
    return {bellows,boot,s};
  });
  return (t,k,p,m,w,c)=>{
    const wind=k==='wind',shot=k==='strike',rest=k==='recover';
    const breath=wind?.52*ease(p/.246)-.19*ease((p-.246)/.128)+.67*ease((p-.374)/.38):
      shot?1-ease(p/.119):0;
    const squeeze=shot?ease(p/.11)*(1-ease((p-.184)/.54)):0;
    const heave=shot?sin(PI*min(1,p/.331)):0;
    const slump=shot?ease((p-.66)/.34):rest?1-ease((p-.24)/.558):0;
    const stride=m*sin(t*10.8),idle=k==='idle'?sin(t*4.22):0;
    const hold=wind?ease((p-.72)/.15)*(1-ease((p-.94)/.06))*sin(74*t):0;
    belly.position.set(.108*stride+.019*hold,1.116+.19*breath+.079*heave-.087*slump+.027*idle,
      -.3*heave+.1*slump);
    belly.rotation.set(-.123*breath-.37*heave+.143*slump,0,.093*stride+.028*hold);
    hearth.scale.setScalar(.897+.18*breath+.072*idle-.56*squeeze-.46*slump);
    head.position.set(0,1.177+.074*breath+.085*heave-.095*slump,.044);
    head.rotation.set(-.212+.177*breath-.184*heave,-.27*sin(c.yaw),.104*idle-.23*slump);
    act(wind?p<.33?'inhale':p<.738?'grit':'angry':shot?p<.4?'manic':'dazed':rest&&p<.62?'dazed':'idle');
    for(const {bellows,boot,s} of sides){
      bellows.scale.x=.67+.59*breath+.05*idle-.34*squeeze;
      bellows.rotation.set(0,s<0?PI:0,.23*breath-.19*squeeze+.057*idle);
      const lift=max(0,m*s*cos(t*10.8));
      boot.position.set(s*(.45+.099*breath),.223*lift,.27*stride*s+.051*s*heave);
      boot.rotation.set(-.17*lift,.176*s,0);
    }
  };
}
