// Her temper, for everybody in earshot.
import {PI,sin,abs,beat} from '../../kit/curves.js';
import {REST,calm,lerp3} from './rest.js';

export function fan(t,p,c,nod){
  const still=calm(c);
  // The fan smiles. She does not.
  const fume=still*sin(t*38)*.02;
  return {nod,open:1,mood:'rage',fanAt:[-.12,.62,.86],fanRot:[0,.12,-.1+fume],lean:.06,tilt:.03,roll:fume,hand:[.72,-.12,.2],handRot:[0,0,2.8],pole:[1,.1,-.4],
    pop:[.03,.05,.08].map(h=>h*(.5+.5*abs(sin(t*19)))*still)};
}

export function point(t,p,c,nod){
  const a=beat(p,0,.16,.72,1),jab=a*abs(sin(p*PI*4))*.12;
  return {...REST,nod,open:1-a,mood:a>.4?'sly':'idle',lean:.16*a,sway:-.12*a,squash:-.12*a,
    hand:lerp3(REST.hand,[.95+jab,.72,1.15+jab],a),handRot:lerp3(REST.handRot,[1.5,.5,0],a),pole:[1,-.4,0]};
}

export function scold(t,p,c,nod){
  const still=calm(c);
  const a=beat(p,0,.1,.84,1),stamp=still*abs(sin(p*PI*6));
  return {nod,mood:'rage',open:1-a,lean:.3*a,tilt:.05*a,squash:.2*stamp*a,sway:.08*sin(p*40)*still*a,
    hand:lerp3(REST.hand,[.95,.6+.35*stamp,.75],a),handRot:lerp3(REST.handRot,[.3,0,-.2],a),fanAt:lerp3(REST.fanAt,[-.95,.5+.4*(1-stamp),.6],a),fanRot:[.3*a,0,.3],
    pop:[.05*stamp,.1*stamp,.16*stamp],tower:.08*a,crownUp:.22*stamp*a};
}

export function gasp(t,p,c,nod){
  const a=beat(p,0,.08,.9,1);
  return {nod,mood:'shock',open:1,lean:-.12*a,tilt:-.1*a,squash:-.2*a,hand:lerp3(REST.hand,[.3,.62,.72],a),handRot:lerp3(REST.handRot,[0,-.4,.5],a),pole:[1,-.6,0],
    fanAt:lerp3(REST.fanAt,[-1.2,.7,.2],a),fanRot:[0,.2,.8],pop:[.06*a,.12*a,.2*a],crownUp:.4*a};
}
