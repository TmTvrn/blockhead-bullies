// The Queen is two trapezoids and a temper: a dress, the same shape upside down
// for hair, and a fan that does the smiling when she does not feel like it.
import {classic} from '../../core/palette.js';
import {LAUGH} from '../../stage/beats.js';
import {PI,sin,max,half,sides,ease,beat,ramp,ink,joint} from './builder.js';
import {drawnFace,flip,limb,mix} from './limbs.js';

const {red,blue,gold}=classic;

// Every cut she owns is a trapezoid or a lash.
const both=(p,c=ink,z=0)=>[[c,p,z],[c,flip(p),z]];
const eye={
  haughty:[5,5,9,15,27,20,46,35,38,20,51,24,38,7,20,1],
  shut:[5,17,24,5,35,8,50,-1,42,13,54,14,38,20,24,15,8,26],
  joy:[4,10,21,33,36,23,49,35,45,21,56,21,42,9,23,20,8,6],
  wide:[7,4,10,32,30,36,42,48,39,33,53,38,41,22,35,2,18,-2],
  rage:[3,-1,8,16,34,38,50,50,43,33,56,34,41,14,30,0,14,-6],
  sly:[4,8,38,17,50,27,46,14,54,13,38,5,20,2],
};
const mole=[ink,[27,-13,34,-13,34,-20,27,-20]];
const teeth=[gold,[-15,-4.5,15,-4.5,16,-11,-16,-11],.004],tongue=[red,[-22,-43,22,-43,13,-29,-3,-26,-13,-30],.004];
const M={
  smirk:[ink,[-17,-24,2,-26,22,-16,30,-6,23,-27,4,-36,-10,-33]],
  o:[ink,[-9,-14,9,-14,12,-33,-12,-33]],
  ho:[ink,[-20,-2,20,-2,37,-46,-37,-46]],
  hoo:[ink,[-15,-5,15,-5,25,-38,-25,-38]],
  grit:[ink,[-30,-14,30,-14,25,-34,-25,-34]],
  pout:[ink,[-13,-32,0,-20,13,-32,9,-34,0,-27,-9,-34]],
};
const gritTeeth=[-20,-8,4,16].map(x=>[gold,[x,-17,x+9,-17,x+8,-31,x+1,-31],.004]);
const moods={
  idle:[...both(eye.haughty),M.smirk,mole],
  sly:[...both(eye.sly),M.smirk,mole],
  gasp:[...both(eye.shut),M.o,mole],
  ho:[...both(eye.joy),M.ho,teeth,tongue,mole],
  HO:[...both(eye.joy),[ink,[-26,4,26,4,43,-47,-43,-47]],[gold,[-20,1,20,1,21,-8,-21,-8],.004],[red,[-27,-44,27,-44,17,-26,-3,-22,-17,-28],.004]],
  hoo:[...both(eye.joy),M.hoo,teeth,mole],
  shock:[...both(eye.wide),M.o,mole],
  rage:[...both(eye.rage),...both([13,9,33,25,29,11,18,5],0xff3311,.004),M.grit,...gritTeeth,mole],
  pout:[...both(eye.shut),M.pout,mole],
  blink:[...both(eye.shut),M.smirk,mole],
};
const glove={
  upper:({box},l)=>{box(blue,0,-l/2,0,.2,l,.2);},
  lower:({box,drum},l)=>{drum(red,0,-l*.36,0,.12,.21,l*.72,4,0,PI/4);box(ink,0,-l*.76,0,.21,.06,.21);box(red,0,-l*.9,0,.16,l*.22,.16);},
};
// Backhand to the cheek: three flat fingers together, the little one well out of it.
const lady=s=>({box})=>{
  box(red,0,.1,0,.27,.22,.14);
  box(red,-s*.075,.36,-.01,.1,.36,.11,0,0,s*.06);box(red,s*.035,.38,-.01,.1,.4,.11,0,0,-s*.03);
  box(red,s*.17,.31,-.04,.08,.3,.1,0,0,-s*.5);
  box(red,-s*.18,.13,.05,.1,.2,.1,0,0,s*.7);
};
const grip=()=>({box})=>{box(red,0,.02,0,.28,.26,.28);};
const BLADES=9;
export function buildQueen(part,body){
  const rig=joint(body);
  const shoes=sides.map(d=>part(body,({box})=>{box(red,0,.09,.05,.2,.16,.44);box(ink,0,.02,.05,.22,.05,.46);},d*.28,0,.72));
  const shins=sides.map(d=>part(rig,({box})=>{for(let i=0;i<6;i++)box(i%2?ink:gold,d*.28,.1+i*.16,.5,.13,.16,.13);}));
  const skirt=part(rig,({shell,poly})=>{
    // A plain trapezoid. Ink hem, gold stripe, and a red front cut to the same shape.
    shell([[.06,1.1,.98,ink],[.24,1.045,.93,ink],[.36,1.0,.89,gold],[1.86,.27,.25,blue]]);
    const lean=-Math.atan2(.64,1.5);
    poly(red,[-.56,0,.56,0,.17,1.62,-.17,1.62],.9,0,0,.37,lean);
    poly(gold,[-.62,0,-.54,0,-.15,1.62,-.2,1.62],.905,0,0,.37,lean);poly(gold,[.54,0,.62,0,.2,1.62,.15,1.62],.905,0,0,.37,lean);
  });
  const waist=joint(rig,0,1.84,0);
  part(waist,({box,shell})=>{
    box(ink,0,.03,0,.62,.13,.58);
    shell([[.08,.26,.24,blue],[.52,.42,.32,blue]]);
    // One flat square plate of a collar. The head sits on it like a cake.
    box(ink,0,.57,0,1.22,.09,1.0);box(gold,0,.645,0,1.02,.07,.8);
  });
  const puffs=sides.map(d=>part(waist,({drum})=>{
    drum(red,0,-.02,0,.22,.37,.24,4,0,PI/4);drum(red,0,.19,0,.37,.2,.18,4,0,PI/4);
  },d*.52,.34,0));
  // She leads with the cheek on her left, our right.
  const arms=[limb(part,waist,[-.56,.34,0],.52,.56,{...glove,hand:grip()}),limb(part,waist,[.56,.34,0],.52,.56,{...glove,hand:lady(1)})];
  const neck=joint(waist,0,.68,-.12);
  const skull=joint(neck,0,0,0);skull.scale.setScalar(1.12);
  const head=part(skull,({box,poly})=>{
    box(gold,0,0,0,.92,.92,.88);
    poly(red,[-.47,.47,.47,.47,.47,.27,.3,.4,0,.17,-.3,.4,-.47,.27],.441,.03);
    for(const d of sides)poly(red,[.45,.47,-.45,.47,-.45,.24,-.1,.1,.45,-.4],0,.03,d*.46-.015,0,0,half);
    box(red,0,.02,-.45,.94,.9,.05);
  },0,.46,.1);
  const mug=drawnFace(head,.92,.446,'queen',moods),act=mug.wear;
  const rings=sides.map(d=>part(head,({drum,box})=>{
    box(ink,0,-.06,0,.05,.12,.05);drum(red,0,-.2,0,.0,.12,.16,4);drum(red,0,-.36,0,.12,0,.16,4,PI);
  },d*.51,-.2,.1));
  // Three storeys, each wider than the last. The dress upside down.
  const sizes=[[.46,.57,.4],[.55,.68,.44],[.66,.82,.48]];
  const tiers=[],boxes=[];let parent=head,y=.46;
  sizes.forEach(([a,b,h],i)=>{
    const j=joint(parent,0,y,i?0:-.02);
    boxes[i]=part(j,({shell,box})=>{
      box(ink,0,.03,0,a*1.86,.06,a*1.78);
      shell([[.05,a,a*.95,red],[h,b,b*.95,red]]);
      if(i===1)box(gold,0,h*.52,b*.9,.2,.2,.1,0,0,PI/4);
    });
    tiers.push(j);parent=j;y=h;
  });
  const crown=part(tiers[2],({box,poly})=>{
    box(gold,0,.09,0,.66,.18,.6);
    for(const z of [-.27,.21])poly(gold,[-.33,.17,-.4,.52,-.17,.3,0,.6,.17,.3,.4,.52,.33,.17],z,.07);
    for(const d of sides)poly(gold,[-.26,.17,-.3,.48,-.12,.3,.12,.3,.3,.48,.26,.17],0,.07,d*.3-.035,0,0,half);
    box(red,0,.24,.3,.13,.13,.06,0,0,PI/4);
  },.16,.48,.08);
  const fan=joint(arms[0].hand,0,.1,0);
  const blades=Array.from({length:BLADES},(_,i)=>part(fan,({poly,box})=>{
    poly(i%2?0xf2c800:gold,[-.035,.1,.035,.1,.175,.98,-.175,.98],-.012+i*.004,.02);
    poly(red,[-.175,.98,.175,.98,.2,1.12,0,1.17,-.2,1.12],-.012+i*.004,.02);
    box(ink,0,.18,i*.004,.05,.4,.05);
  }));
  // The fan does the smiling for her.
  const grin=part(fan,({poly})=>{
    const smile=[-41,-2,-26,-12,-17,-23,-9,-14,9,-14,18,-23,26,-12,41,-2,31,-31,13,-45,0,-40,-13,-45,-31,-31];
    poly(ink,smile.map((v,k)=>k%2?v*.0125+.97:v*.0145),.05);
  });
  const spread=(a)=>{blades.forEach((b,i)=>b.rotation.z=-(i-(BLADES-1)/2)*.29*a);grin.visible=a>.6;grin.scale.set(ramp((a-.5)*2),1,1);};

  // What she loses on the way: three boxes and one shoe.
  const loose=[...boxes,shoes[1]].map(o=>{const l=o.clone();l.visible=false;body.add(l);return l;});
  // Her wind, as wide as the mark on the floor.
  const wind=[red,gold,ink].map((color,i)=>part(body,({box})=>{
    for(let j=0;j<7;j++){const a=(j-3)*.42;box(color,1.55*sin(a),.9+.5*Math.cos(a)-.18*i,.7*Math.cos(a),.66,.2,.2,0,a,-a*.3);}
  }));
  let lost=0;
  function pose(o){
    const {lean=0,tilt=0,nod=0,roll=0,turn=0,squash=0,lift=0,pop=[0,0,0],tower=0,sway=0,crownUp=0,crownRoll=-.16,
      hand=[.62,-.1,.3],handRot=[0,0,0],pole=[1,-.4,-.4],fanAt=[-.95,.1,.35],fanRot=[0,.3,.3],fanPole=[-1,-.3,-.4],open=0,mood='idle',tip=0,ears=0}=o;
    rig.position.set(0,lift+.98*Math.abs(sin(tip)),0);rig.rotation.set(tip,0,roll*.4);
    skirt.scale.set(1+.22*squash,1-.2*squash,1+.22*squash);
    waist.position.y=1.84*(1-.2*squash);waist.rotation.set(lean,turn,roll);
    neck.rotation.set(tilt,nod,sway);neck.position.z=-.12;
    tiers.forEach((j,i)=>{const h=i&&lost>=i?0:[.46,.4,.44][i];boxes[i].visible=lost<=i;j.position.y=h+pop[i];j.rotation.set(tower*(i+1)*.5,0,-sway*.45-roll*.2);});
    crown.position.y=(lost>2?0:.48)+crownUp;crown.rotation.set(-crownUp*.5,0,crownRoll);
    puffs.forEach(p=>p.position.y=.34+.05*(-squash));
    arms[1].send(...hand,...pole,...handRot);
    arms[0].send(...fanAt,...fanPole,...fanRot);
    rings.forEach((r,i)=>r.rotation.set(-tilt*.9-lean-tip,0,sides[i]*.12+ears*sides[i]-sway));
    spread(open);act(mood);
    shoes.forEach((s,i)=>{const u=ramp(-tip*4);s.position.set(sides[i]*.28,.95*Math.abs(sin(tip))*u,mix(.72+.3*squash,.62,u));s.rotation.x=tip*1.4*u;});shins.forEach(s=>s.visible=tip<-.04);
  }
  // The laugh, one row for every pose. The third HO is the one that gets away.
  const CH='lean tilt squash lift tower open ho1 ho2 ho3 crownUp tip cheek fanUp sway roll'.split(' ');
  const {fan:flick,breath,ho:[one,two,three],hold,snap,land}=LAUGH;
  const KEY=[
    // time      lean  tilt  sq   lift  tower open h1   h2   h3   crown tip  cheek fan  sway  roll  mood
    [0,          0,    0,    0,   0,    0,    0,   0,   0,   0,   0,    0,   0,   0,   0,    0,    'idle'],
    [flick,      .04,  .1,   0,   0,    0,    1,   0,   0,   0,   0,    0,   0,   1,   .1,   .05,  'sly'],
    [.12,        .04,  .08,  0,   0,    0,    1,   0,   0,   0,   0,    0,   0,   1,   .1,   .05,  'sly'],
    [breath,     .3,   .3,   .55, 0,    .1,   1,   0,   0,   0,   0,    0,   .3,  .1,  .12,  .04,  'gasp'],
    [one-.035,   0,    -.05, -.1, 0,    .08,  1,   .02, .02, .02, 0,    0,   1,   0,   -.1,  -.06, 'gasp'],
    [one,        -.18, -.42, .2,  0,    -.05, 1,   .22, .04, .02, .02,  0,   1,   0,   -.16, -.08, 'ho'],
    [mix(one,two,.55),-.1,-.3,-.1,0,    .06,  1,   0,   .1,  .04, .04,  0,   1,   0,   -.08, -.06, 'hoo'],
    [two,        -.25, -.56, .24, 0,    -.07, 1,   .1,  .32, .1,  .08,  0,   1,   -.1, -.18, -.1,  'ho'],
    [mix(two,three,.55),-.14,-.36,-.12,0,.06, 1,   0,   .02, .14, .1,   0,   1,   -.1, -.08, -.06, 'hoo'],
    [three,      -.34, -.66, -.2, .04,  -.1,  1,   .3,  .42, .56, .5,   -.16,1,   -.4, -.12, -.08, 'HO'],
    [three+.06,  -.38, -.74, -.2, .06,  -.12, 1,   .24, .34, .46, 1.15, -.24,1,   -.5, -.12, -.08, 'HO'],
    [hold-.035,  -.4,  -.76, -.2, .07,  -.13, 1,   .22, .32, .44, 1.35, -.28,1,   -.5, -.1,  -.08, 'HO'],
    [hold,       -.36, -.6,  -.2, .07,  -.16, 1,   .1,  .1,  .12, 1.3,  -.36,0,   -1,  .06,  .06,  'shock'],
    [snap,       .26,  .2,   .45, 0,    .16,  .1,  0,   0,   0,   1.25, 0,   .1,  .2,  .1,   .06,  'pout'],
    [land,       .1,   .06,  .3,  0,    .04,  0,   0,   0,   0,   0,    0,   0,   0,   .08,  .04,  'blink'],
    [land+.05,   0,    0,    -.06,0,    0,    0,   0,   0,   0,   .06,  0,   0,   0,   .04,  .02,  'idle'],
    [1,          0,    0,    0,   0,    0,    0,   0,   0,   0,   0,    0,   0,   0,   0,    0,    'idle']
  ];
  const v={};
  const lerp3=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
  function laugh(p,nod){
    let i=1;while(i<KEY.length-1&&p>KEY[i][0])i++;
    const A=KEY[i-1],B=KEY[i],u=ease((p-A[0])/(B[0]-A[0]));
    CH.forEach((c,j)=>v[c]=mix(A[j+1],B[j+1],u));
    const f=max(0,v.fanUp),low=max(0,-v.fanUp);
    let fanAt=lerp3([-1.0,.12,.3],[-.28,.52,.8],f),fanRot=lerp3([.1,.35,.5],[.05,.25,-.05],f);
    fanAt=lerp3(fanAt,[-1.3,.75,.0],low);fanRot=lerp3(fanRot,[-.3,.2,1.1],low);
    const hand=lerp3([.66,-.15,.3],[.8,.98-.3*(v.tilt+.3),.34+.6*(v.tilt+.3)],max(0,v.cheek)),fling=v.tip<-.2?ramp((-v.tip-.2)*7):0;
    pose({...v,nod:nod*(1-ramp(p*6)+ramp(p*8-7)),pop:[v.ho1,v.ho2,v.ho3],
      hand:lerp3(hand,[1.25,.95,.1],fling),handRot:lerp3(lerp3([0,0,2.6],[.05,-.15,.5],max(0,v.cheek)),[0,0,-.9],fling),pole:[1,-.75,-.1],
      fanAt,fanRot,open:v.open,mood:u<.5?A[16]:B[16],crownRoll:-.16+v.crownUp*.5,ears:max(0,v.ho1+v.ho2+v.ho3)*.6});
  }
  // Fan by the cheek, hand on the hip. Everything else has to wait.
  const REST={open:1,sway:.07,roll:.03,fanAt:[-1.02,.22,.36],fanRot:[-.1,.35,.42],hand:[.62,-.13,.18],handRot:[0,0,2.7],pole:[1,.15,-.3]};
  return (t,k,p,m,w,c)=>{
    const look=c.extra.look||0,still=c.reduce?.25:1,nod=look*.8;
    fan.scale.x=1;lost=c.extra.lost||0;shoes[1].visible=!c.extra.shoe;
    loose.forEach((l,i)=>{
      l.visible=i<3?k==='gasp'&&c.extra.loose===i+1&&p<.95:!!c.extra.shoe;
      if(!l.visible)return;
      if(i>2){const [dx,dy,dz,size]=c.extra.shoe;l.position.set(dx,dy,dz);l.scale.setScalar(1.7*size);l.rotation.set(t*7*still,0,t*4*still);return;}
      const u=p*1.5;l.position.set(.6+3.6*u,2.5+6*u-6.4*u*u,1+1.6*u);l.rotation.set(u*7*still,0,u*4*still);
    });
    const front=k==='gust'?c.extra.front||0:0;
    wind.forEach((g,i)=>{const z=front-i*.9;g.visible=z>1;g.position.set(0,0,z-.7);});
    if(k==='laugh')laugh(p,nod);
    else if(k==='fan'){
      // The fan smiles. She does not.
      const fume=still*sin(t*38)*.02;
      pose({nod,open:1,mood:'rage',fanAt:[-.12,.62,.86],fanRot:[0,.12,-.1+fume],lean:.06,tilt:.03,roll:fume,hand:[.72,-.12,.2],handRot:[0,0,2.8],pole:[1,.1,-.4],
        pop:[.03,.05,.08].map(h=>h*(.5+.5*Math.abs(sin(t*19)))*still)});
    }else if(k==='point'){
      const a=beat(p,0,.16,.72,1),jab=a*Math.abs(sin(p*PI*4))*.12;
      pose({...REST,nod,open:1-a,mood:a>.4?'sly':'idle',lean:.16*a,sway:-.12*a,squash:-.12*a,
        hand:lerp3(REST.hand,[.95+jab,.72,1.15+jab],a),handRot:lerp3(REST.handRot,[1.5,.5,0],a),pole:[1,-.4,0]});
    }else if(k==='scold'){
      const a=beat(p,0,.1,.84,1),stamp=still*Math.abs(sin(p*PI*6));
      pose({nod,mood:'rage',open:1-a,lean:.3*a,tilt:.05*a,squash:.2*stamp*a,sway:.08*sin(p*40)*still*a,
        hand:lerp3(REST.hand,[.95,.6+.35*stamp,.75],a),handRot:lerp3(REST.handRot,[.3,0,-.2],a),fanAt:lerp3(REST.fanAt,[-.95,.5+.4*(1-stamp),.6],a),fanRot:[.3*a,0,.3],
        pop:[.05*stamp,.1*stamp,.16*stamp],tower:.08*a,crownUp:.22*stamp*a});
    }else if(k==='gasp'){
      const a=beat(p,0,.08,.9,1);
      pose({nod,mood:'shock',open:1,lean:-.12*a,tilt:-.1*a,squash:-.2*a,hand:lerp3(REST.hand,[.3,.62,.72],a),handRot:lerp3(REST.handRot,[0,-.4,.5],a),pole:[1,-.6,0],
        fanAt:lerp3(REST.fanAt,[-1.2,.7,.2],a),fanRot:[0,.2,.8],pop:[.06*a,.12*a,.2*a],crownUp:.4*a});
    }else if(k==='wind'){
      const a=ease(p/.6),trick=c.extra.act,shake=still*sin(t*46)*.03*ramp((p-.68)/.1);
      if(trick==='gust')pose({nod,mood:'rage',open:1,lean:-.18*a,turn:-.7*a,squash:.15*a,roll:shake,fanAt:lerp3(REST.fanAt,[-1.25,.75,-.35],a),fanRot:lerp3(REST.fanRot,[-.4,-.5,.6],a),hand:lerp3(REST.hand,[.8,.6,.8],a)});
      else if(trick==='shriek')pose({nod,mood:'gasp',open:1,lean:-.3*a,tilt:-.35*a,squash:.5*a,roll:shake,pop:[.05*a,.1*a,.16*a],hand:lerp3(REST.hand,[.5,.8,.4],a),fanAt:lerp3(REST.fanAt,[-.6,.8,.4],a)});
      else if(trick==='rush')pose({nod,mood:'rage',open:1-a,lean:.2*a,roll:shake,hand:lerp3(REST.hand,[.5,.75,1.2],a),handRot:[1.5*a,0,0],fanAt:lerp3(REST.fanAt,[-.9,.9,-.2],a),fanRot:[-.5*a,0,.3]});
      else pose({nod,mood:'sly',open:1,squash:.35*a,turn:-1.1*a,roll:shake,hand:lerp3(REST.hand,[1.0,.95,.1],a),handRot:[0,0,-.7*a],fanAt:lerp3(REST.fanAt,[-1.05,.8,.1],a),fanRot:[0,.2,.6]});
    }else if(k==='waltz'){
      pose({mood:'sly',open:1,lift:.12*Math.abs(sin(p*PI*6)),squash:-.25,roll:.1*sin(p*PI*6),hand:[1.15,.55,0],handRot:[0,0,-1.3],fanAt:[-1.2,.5,0],fanRot:[0,0,1.3],pop:[.03,.06,.1],sway:.12});
    }else if(k==='rush'||k==='pant'){
      const go=k==='rush'?1:0,j=Math.abs(sin(t*(go?17:7)));
      pose({nod,mood:go?'ho':'pout',open:go?0:1,lift:.1*j,lean:go?.22:0,roll:.05*sin(t*(go?17:7)),hand:go?[.5,.8+.1*j,1.2]:[.72,-.12,.2],handRot:go?[1.5,0,0]:[0,0,2.8],
        fanAt:go?[-.9,1.0,-.1]:[-.5,.4,.7],fanRot:go?[-.5,0,.3]:[0,.2,.3*sin(t*13)],pop:[.03*j,.06*j,.1*j]});
    }else if(k==='gust'){
      const a=1-ease((p-.5)/.5);
      pose({mood:'rage',open:1,lean:.28*a,turn:.5*a,squash:-.1*a,fanAt:lerp3(REST.fanAt,[-.3,.5,1.0],a),fanRot:lerp3(REST.fanRot,[.9,.2,0],a),hand:lerp3(REST.hand,[.9,.2,-.5],a)});
    }else if(k==='shriek'){
      const u=(p/.36)%1,a=1-ease(u/.7);
      pose({mood:p<.95?'HO':'pout',open:1,lean:.3*a,tilt:-.2*a,squash:.1-.2*a,pop:[.08*a,.16*a,.26*a],crownUp:.2*a,hand:[1.1,.7,.2],handRot:[0,0,-.8],fanAt:[-1.2,.7,.2],fanRot:[0,.2,.9],roll:.03*sin(t*50)*still});
    }else if(k==='dizzy'){
      // The room goes on dancing. The boxes come down to where he can reach.
      const tug=c.extra.tug||0,r=.17*(1-.6*tug)*still;
      pose({mood:tug>.15?'shock':'gasp',open:.45,lean:.42+.4*r*Math.cos(t*4.2)+.12*tug,tilt:.22,roll:r*sin(t*4.2),sway:r*1.2*sin(t*4.2+1),tower:.12+.12*tug,pop:[0,.05+.3*tug,.05+.1*tug],hand:[.9,.1,.5],handRot:[0,0,2.4],fanAt:[-1.05,-.05,.5],fanRot:[.6,.2,1.4],crownUp:.05});
    }else if(k==='huff'){
      // Chin first. The last one comes out wrong and she hides it behind the fan.
      const up=ease(p/.16),oops=ease((p-.56)/.04)*(1-ease((p-.86)/.1)),ho=beat(p,.17,.2,.22,.32)+beat(p,.33,.36,.38,.48);
      pose({mood:oops>.5?'shock':ho>.4?'ho':'pout',open:1,lean:-.12*up-.12*ho,tilt:-.42*up+.35*oops-.1*ho,squash:.15*ho-.12*oops,hand:[.72,-.12,.2],handRot:[0,0,2.8],pole:[1,.1,-.4],
        fanAt:lerp3(REST.fanAt,[-.2,.85,.7],oops),fanRot:lerp3(REST.fanRot,[0,.1,0],oops),crownUp:.12*ho+.2*oops});
    }else if(k==='leave'){
      // The fan is a propeller. Of course it is.
      pose({mood:'pout',tip:-.12,open:1,tilt:-.45,lean:-.05,sway:.05*sin(t*6),hand:[.72,-.12,.2],handRot:[0,0,2.8],pole:[1,.1,-.4],fanAt:[-.45,1.35,.1],fanRot:[-half,t*26*(c.reduce?.2:1),0],fanPole:[-1,0,-.4]});
    }else if(k==='gone'){
      pose({mood:'shock',open:1,lean:-.3,tip:-.35,hand:[1.2,.9,.2],handRot:[0,0,-.8],fanAt:[-1.25,.85,.1],fanRot:[0,.2,1.1+.3*sin(t*21)],pop:[.1,.2,.32],crownUp:.5,sway:.2*sin(t*13)});
    }else{
      const flap=sin(t*5.2)*.1;
      pose({...REST,nod,mood:t%3.7<.11?'blink':'idle',sway:.07+.03*sin(t*1.7),squash:.03*sin(t*2.1),
        fanAt:[-1.02+.03*flap,.22+.03*sin(t*2.1),.36],fanRot:[-.1,.35+flap,.42+.35*flap],crownRoll:-.16+.02*sin(t*1.7)});
    }
  };
}
