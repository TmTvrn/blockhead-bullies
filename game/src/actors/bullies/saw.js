import {blue,gold,red} from '../../core/palette.js';
import {clampSym,wrapAngle,ease} from '../../core/math.js';
import {ink} from '../kit/builder.js';
import {PI,sin,cos,max,abs,half,sides,beat,recoil,now,span} from '../kit/curves.js';
import {jolt,push} from '../kit/acts.js';
import {aloft,tumble,wear} from '../kit/body.js';
import {feel} from '../kit/feel.js';
import {registerMask} from '../faces.js';

registerMask('saw',{ // One lazy lid, one raised brow and a grin that climbs up his cheek
  eyes:['low','peak'],tense:['blade','hook'],side:1,gasp:3,
  teeth:[-35,-19,-21,-20,-13,-14,-1,-21,11,-10,22,-14,45,6,36,-22,21,-23,7,-37,-7,-28,-20,-33]
});

export function buildSaw(part,body,face){
  // Dasher is a sprinter. His wheels sit on a narrow waist, crest and
  // boot blades rake back, and the feet disappear as he folds into a roll.
  const hull=part(body,({drum,box})=>{
    drum(red,0,-.24,0,.438,.785,.608,8);
    drum(red,0,.267,0,.785,.538,.411,8);
    drum(ink,0,.492,0,.532,.482,.064,8);
    for(const s of sides){
      box(blue,s*.811,.133,0,.373,.44,.54);
      drum(blue,s*1.246,.133,0,.19,.19,.66,8,0,0,half);
    }
  });
  const head=part(hull,({box,poly})=>{
    box(gold,0,0,0,.91,.91,.91);
    // One raked fin, short and low. He thinks it makes him faster.
    poly(red,[-.34,.42,.33,.42,.78,.76,.14,.68],-.13,.26,0,0,0,half);
    box(ink,0,.46,.02,.62,.04,.62);
  },0,.92,.138);
  const act=face(head,.91);
  const wheels=sides.map(d=>{
    const leg=part(hull,({box,shell})=>{
      box(red,0,-.21,0,.243,.505,.267,0,0,.218*d);
      shell([[-.579,.19,.408,blue,.115],[-.44,.193,.383,blue,.088],[-.306,.133,.237,blue,-.022]]);
    },.339*d,-.47);
    const blade=part(hull,({drum,poly,box})=>{
      // Gold only at the rim. Ink and red inside keep the wheel apart from
      // the head, and ten big teeth still count at thumbnail size.
      const rim=[];
      for(let i=0;i<10;i++){
        const a=i*PI/5;
        rim.push(.86*cos(a),.86*sin(a),1.12*cos(a+.42),1.12*sin(a+.42),.9*cos(a+.47),.9*sin(a+.47));
      }
      poly(gold,rim,0,.17,-.085,0,0,half);
      drum(ink,0,0,0,.745,.745,.21,10,0,0,half);
      drum(red,0,0,0,.55,.55,.27,8,0,0,half);
      drum(gold,0,0,0,.2,.2,.34,6,0,0,half);
      // A single notch makes the spin visible on a flat plate.
      box(ink,0,.4,0,.28,.2,.13);
    },1.603*d,.133);
    return {leg,blade,d};
  });

  function hang(t,yaw){
    // Nothing under him yet. The legs know, the blades do not, and he has
    // just thought to check with you. Every so often he risks a look down.
    const look=(t*.62)%1,dread=ease((look-.62)/.07)*(1-ease((look-.84)/.06));
    const you=wrapAngle(-yaw),sag=.05*sin(t*7);
    hull.position.y=1.42+sag;
    hull.rotation.set(-.16+.05*sin(t*9),0,.06*sin(t*11));
    head.position.y=1.0-.12*dread+.03*sin(t*31);
    head.rotation.set(-.3+.95*dread,you*(1-dread)+.5*clampSym(you,1)*dread,.1*sin(t*5));
    for(const {leg,blade,d} of wheels){
      const a=t*23+d*half;
      leg.position.y=-.5+.07*cos(a);leg.scale.y=1.12;
      leg.rotation.x=1.15*sin(a);
      blade.position.y=.133+.2*sin(t*14+d);
      blade.rotation.z=d*(.3+.22*sin(t*14+d));
    }
  }

  function struggle(t,held,f){
    // His feet still think this is a race.
    for(const {leg,blade,d} of wheels){
      const s=sin(t*19+d);
      leg.rotation.x=.95*s*d;leg.scale.y=1.08;
      blade.rotation.set(t*(held?9:30),0,d*(held?.35*s:-.2),'ZXY');blade.position.y=.133+(held?.2*s:.1);
    }
    head.rotation.y+=f.look;act(f.mood);
  }

  function laugh(t,f){
    // Slapping his own knee with his own foot, wheels going like elbows.
    hull.rotation.y=.34*(1-f.back);
    head.rotation.x-=.3*f.back-.12;head.rotation.z+=.12*sin(t*3.7);
    for(const {leg,blade,d} of wheels){
      blade.position.y+=.22*f.ha-.05;blade.rotation.z=d*(.42*f.ha-.1);
      if(d>0){leg.rotation.x=-1.25*(1-f.back)-.3*f.ha;leg.position.y+=.1;}
    }
    act(f.mood);
  }

  function play(what,t,p,calm){
    if(what==='march'){
      const a=p*2*PI,step=sin(a);
      hull.rotation.set(-.2,.1*step,.06*step);hull.position.y=1.24+.09*abs(cos(a));
      head.rotation.set(-.3,-.1*step,.07*cos(a));
      for(const {leg,blade,d} of wheels){
        leg.rotation.x=-.85*max(0,d*step)+.45*max(0,-d*step);leg.position.y=-.492+.16*max(0,d*cos(a));
        blade.position.z=-.24*d*step;blade.rotation.z=d*.12;
      }
      act('smug');
    }else if(what==='shove'){
      // Shoulder first. The wheel is behind it, humming.
      const back=span(p,.1,.29,.12),go=push(p);
      hull.rotation.set(-.2*back+.24*go,.5*back-.55*go,0);
      hull.position.z=-.3*back+.62*go;hull.position.y-=.12*back;
      head.rotation.x+=.1*back-.2*go;head.rotation.z+=.2*(p>.4?jolt(p):0);
      for(const {leg,d} of wheels)leg.rotation.x=d*(.5*back-.6*go);
      act(p<.3?'grit':p<.8?'haha':'smug');
    }else{
      // One wheel swung round front, buzzing closer than anyone would like.
      const near=beat(p,.24,.5,.56,.84),buzz=calm?0:.03*sin(t*70)*near;
      hull.rotation.set(.12*near,-.95-.12*near,.05+.16*near);hull.position.z=.05+.22*near;
      head.rotation.y+=.8;head.rotation.z+=.1*sin(p*2*PI);
      for(const {leg,blade,d} of wheels){leg.rotation.x=.24*d;blade.position.y+=buzz;blade.rotation.x=t*(d>0?22:4);}
      act(near>.35?'haha':'smug');
    }
  }

  function fidget(t){
    // Checks an edge, likes it, gives it a flick and watches it go.
    const fuss=now(t,7.6,3.2,1.2),yawn=now(t,7.6,1.8,5.4);
    if(fuss>=0){
      const up=span(fuss,.06,.9,.12),flick=ease((fuss-.45)/.05);
      const {blade}=wheels[1];
      blade.position.y+=.42*up;blade.position.z=.34*up;blade.rotation.y=-.9*up;
      blade.rotation.x=fuss<.45?t*.4:t*.4+34*(1-(1-(fuss-.45)/.55)**2);
      head.rotation.y+=.75*up;head.rotation.x+=.12*up;head.rotation.z-=.14*up;hull.rotation.z=-.07*up;
      act(flick?'wink':'smug');
    }else if(yawn>=0){
      const gape=beat(yawn,0,.3,.6,.9);
      head.rotation.x-=.35*gape;hull.position.y+=.08*gape;
      for(const {blade,d} of wheels){blade.position.y+=.3*gape;blade.rotation.z=d*.35*gape;}
      act(yawn>.1&&yawn<.74?'yawn':'sleepy');
    }
  }

  return (t,k,p,m,w,c)=>{
    const roll=k==='strike', recover=k==='recover', edge=k==='edge';
    const rev=k==='wind'?p*p:roll?1+2*p:edge?t*1.6:recover?1-(1-p)**4:0;
    const brake=recover?1-ease(p/.42):0;
    const skid=recover?recoil(p,1.5):0;
    const tuck=recover?1-ease((p-.246)/.433):max(+roll,ease((w-.32)/.6));
    const drive=roll?ease(p/.09):brake;
    const ready=roll?1-drive:w;
    const loose=1-tuck;
    hull.position.x=hull.position.z=0;
    hull.position.y=1.07+loose*(.11+.033+.047*abs(sin(t*10))*m+.018*(1+sin(t*4)))+.073*abs(skid);
    // At rest he leans into a race nobody else is running.
    const lean=.17*loose*(1-ready)*(edge?0:1)+.1*m*loose;
    hull.rotation.set(lean-.176*ready+.286*drive-.61*skid,0,0);
    head.rotation.set(-.179-.8*lean+.067*ready-.194*drive+.229*skid,
      -.123*sin(t*3)*loose+.488*skid,.108-.24*ready+.42*skid);
    head.position.y=.92-.104*ready+.108*drive;
    act(edge?'shock':recover&&p<.47?'shock':recover&&p<.74?'dazed':drive>.24?'wink':ready>.54?'grit':'idle');
    for(const {leg,blade,d} of wheels){
      leg.rotation.set(.3*d*loose*(1-m)*(1-ready)+d*.462*sin(t*12)*m*loose+.917*skid*d,0,0);
      leg.position.y=-.492+.514*tuck+.11*abs(sin(t*12))*m*loose;
      leg.scale.y=1-tuck*.72;
      blade.position.x=d*(1.603+.147*ready-.158*drive);
      blade.position.y=.133-.094*tuck;blade.position.z=0;
      blade.rotation.set(t*1.79+rev*4*PI,d*.205*loose,d*(.285*ready-.087*drive+.317*skid),'ZXY');
    }
    if(edge)hang(t,c.yaw);
    const f=feel(t,k,p,c,12);
    if(k==='die'){
      // His wheels have somewhere else to be.
      for(const {blade,leg,d} of wheels){blade.position.x=d*(1.6+.95*ease(p));blade.rotation.x=t*31;leg.rotation.x=d*1.1*sin(p*23);}
      tumble(body,p,c,2,.7);
      return;
    }
    if(aloft(body,k,t,p,c,1.15,.6)){
      struggle(t,k==='held',f);
      return;
    }
    wear(body,f,.3);
    if(f.on){
      laugh(t,f);
    }else if(f.mood){
      head.rotation.y+=f.look;
      for(const {blade,d} of wheels){blade.position.y-=.9*f.squash;blade.rotation.z+=d*1.3*max(0,-f.squash);}
      act(f.mood);
    }else if(k==='act'){
      play(c.extra.act,t,p,c.reduce);
    }else if(k==='idle'&&c.extra.calm){
      fidget(t);
    }
  };
}
