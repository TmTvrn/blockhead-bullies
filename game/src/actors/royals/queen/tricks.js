// Her duel: how she winds up, the four tricks and what they do to her.
import {ease,clamp01} from '../../../core/math.js';
import {PI,sin,cos,abs} from '../../kit/curves.js';
import {REST,calm,lerp3} from './rest.js';

export function wind(t,p,c,nod){
  const still=calm(c);
  const a=ease(p/.6),trick=c.extra.act,shake=still*sin(t*46)*.03*clamp01((p-.68)/.1);
  if(trick==='gust')return {nod,mood:'rage',open:1,lean:-.18*a,turn:-.7*a,squash:.15*a,roll:shake,fanAt:lerp3(REST.fanAt,[-1.25,.75,-.35],a),fanRot:lerp3(REST.fanRot,[-.4,-.5,.6],a),hand:lerp3(REST.hand,[.8,.6,.8],a)};
  if(trick==='shriek')return {nod,mood:'gasp',open:1,lean:-.3*a,tilt:-.35*a,squash:.5*a,roll:shake,pop:[.05*a,.1*a,.16*a],hand:lerp3(REST.hand,[.5,.8,.4],a),fanAt:lerp3(REST.fanAt,[-.6,.8,.4],a)};
  if(trick==='rush')return {nod,mood:'rage',open:1-a,lean:.2*a,roll:shake,hand:lerp3(REST.hand,[.5,.75,1.2],a),handRot:[1.5*a,0,0],fanAt:lerp3(REST.fanAt,[-.9,.9,-.2],a),fanRot:[-.5*a,0,.3]};
  return {nod,mood:'sly',open:1,squash:.35*a,turn:-1.1*a,roll:shake,hand:lerp3(REST.hand,[1.0,.95,.1],a),handRot:[0,0,-.7*a],fanAt:lerp3(REST.fanAt,[-1.05,.8,.1],a),fanRot:[0,.2,.6]};
}

export function waltz(t,p){
  return {mood:'sly',open:1,lift:.12*abs(sin(p*PI*6)),squash:-.25,roll:.1*sin(p*PI*6),hand:[1.15,.55,0],handRot:[0,0,-1.3],fanAt:[-1.2,.5,0],fanRot:[0,0,1.3],pop:[.03,.06,.1],sway:.12};
}

// Four feet under her and none of them hers.
export function rush(t,p,c,nod){
  const j=abs(sin(t*17));
  return {nod,mood:'ho',lift:.1*j,lean:.22,roll:.05*sin(t*17),hand:[.5,.8+.1*j,1.2],handRot:[1.5,0,0],
    fanAt:[-.9,1.0,-.1],fanRot:[-.5,0,.3],pop:[.03*j,.06*j,.1*j]};
}

export function pant(t,p,c,nod){
  const j=abs(sin(t*7));
  return {nod,mood:'pout',open:1,lift:.1*j,roll:.05*sin(t*7),hand:[.72,-.12,.2],handRot:[0,0,2.8],
    fanAt:[-.5,.4,.7],fanRot:[0,.2,.3*sin(t*13)],pop:[.03*j,.06*j,.1*j]};
}

export function gust(t,p){
  const a=1-ease((p-.5)/.5);
  return {mood:'rage',open:1,lean:.28*a,turn:.5*a,squash:-.1*a,fanAt:lerp3(REST.fanAt,[-.3,.5,1.0],a),fanRot:lerp3(REST.fanRot,[.9,.2,0],a),hand:lerp3(REST.hand,[.9,.2,-.5],a)};
}

export function shriek(t,p,c){
  const still=calm(c);
  const u=(p/.36)%1,a=1-ease(u/.7);
  return {mood:p<.95?'HO':'pout',open:1,lean:.3*a,tilt:-.2*a,squash:.1-.2*a,pop:[.08*a,.16*a,.26*a],crownUp:.2*a,hand:[1.1,.7,.2],handRot:[0,0,-.8],fanAt:[-1.2,.7,.2],fanRot:[0,.2,.9],roll:.03*sin(t*50)*still};
}

export function dizzy(t,p,c){
  const still=calm(c);
  // The room goes on dancing. The boxes come down to where he can reach.
  const tug=c.extra.tug||0,r=.17*(1-.6*tug)*still;
  return {mood:tug>.15?'shock':'gasp',open:.45,lean:.42+.4*r*cos(t*4.2)+.12*tug,tilt:.22,roll:r*sin(t*4.2),sway:r*1.2*sin(t*4.2+1),tower:.12+.12*tug,pop:[0,.05+.3*tug,.05+.1*tug],hand:[.9,.1,.5],handRot:[0,0,2.4],fanAt:[-1.05,-.05,.5],fanRot:[.6,.2,1.4],crownUp:.05};
}
