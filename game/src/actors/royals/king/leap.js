// The hop and the slam. One hammer made of two fists.
import {ease,clamp01,mix} from '../../../core/math.js';
import {PI,sin,max,beat} from '../../kit/curves.js';

// Knuckles on the floor. Wind-up and landing share it, so the hop leaves from
// and returns to the same silhouette.
export function crouch(rig,t,p,c){
  const {chest,head,limbs,act,settle,send,stand}=rig;
  const a=ease(p/.5),shiver=c.reduce?0:.02*ease((p-.55)/.2)*sin(t*56);
  chest.position.y-=.62*a;
  chest.rotation.x+=.16*a;
  chest.scale.y*=1-.17*a;chest.scale.x*=1+.07*a;chest.scale.z*=1+.07*a;
  head.rotation.x-=.1*a;
  settle();
  stand(a,.86,-.1,.6);
  for(const limb of limbs)
    send(limb,limb.d*1.36+shiver,.56,.62,0,.12,0,a);
  act(p>.55?'grit':'smug');
}

export function hop(rig,t,p){
  const {chest,head,limbs,act,settle,send,plant}=rig;
  const up=ease(p/.2),swing=clamp01((p-.72)/.26)**2;
  const air=up*(1-swing),tuck=beat(p,.12,.42,.62,.96);
  chest.position.y-=.62*(1-up)+.34*swing;
  chest.rotation.x+=.16*(1-up)-.34*air+.34*swing;
  chest.scale.y*=1-.17*(1-up)+.13*air-.06*swing;
  head.rotation.x+=-.1+.2*air+.12*swing;
  head.position.y+=.1*air;
  settle();
  for(const limb of limbs){
    const {d}=limb;
    plant(limb,d*mix(.86,.62,air),.62*tuck,mix(-.1,-.34,air),.6-.2*tuck,.9*tuck,1);
    limb.fist.scale.multiplyScalar(1+.22*air+.22*swing);
    // One hammer made of two fists, all the way up and all the way through.
    const over=sin(PI*swing);
    send(limb,d*(mix(mix(1.36,.64,up),.8,swing)+.55*(sin(PI*up)+sin(PI*swing))),mix(mix(.56,4.05,up),.68,swing),
      mix(mix(.62,-.1,up),1.05,swing)+.9*over,0,mix(mix(.12,-1.5,up),.25,swing),0,1);
  }
  act(swing>.05?'bellow':p<.2?'grit':'smug');
}

export function slam(rig,t,p,c){
  const {chest,head,limbs,act,settle,send,stand}=rig;
  const hit=beat(p,0,.045,.12,.34),down=1-ease((p-.58)/.2);
  // The fists are stuck. Two honest heaves, then they come out all at once.
  const heave=beat(p,.3,.38,.4,.46)+beat(p,.45,.53,.55,.6);
  const pop=beat(p,.57,.68,.72,1);
  chest.position.y-=.34*down+.62*hit-.26*heave-.2*pop;
  chest.rotation.x+=.34*down+.1*hit-.42*heave-.24*pop;
  const wide=.24*hit;
  chest.scale.x*=1+wide;chest.scale.z*=1+wide;chest.scale.y*=1-.06*down-.3*hit+.12*heave+.08*pop;
  head.rotation.x+=.02*down+.24*hit+.2*heave-.2*pop;
  head.position.y-=.12*hit-.08*heave;
  head.scale.x*=1+.14*hit;head.scale.y*=1-.2*hit;
  settle();
  const buzz=c.reduce?0:.03*heave*sin(t*60);
  for(const limb of limbs){
    const {d,fist}=limb;
    stand(max(down,hit),.86,-.1,.6);
    fist.scale.multiplyScalar(1+.22*down);
    fist.scale.y*=1-.24*hit;
    send(limb,d*(.8+.12*hit+.72*pop)+buzz,mix(.68,3,pop),1.05-.7*pop,0,mix(.25,-.7,pop),0,max(down,pop));
  }
  act(p<.24?'bellow':p<.57?'grit':pop>.3?'shock':'smug');
}
