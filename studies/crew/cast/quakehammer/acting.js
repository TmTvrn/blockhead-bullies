import { SHOULDER,BODY,LINK,WRIST,HIPX,HIPY,HIPZ,FOOTX,ANKLE,THIGH,SHIN} from './model.js'; import * as T from 'three';
export const CARD={name:'Quakehammer',line:'',weapon:'',tool:'',helps:'',size:[1.8,3,8.5]};export const REEL={'x':[['idle',1]]};
export function makeActing(me){const J=me.joints,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const bone=(j,a,b)=>{j.position.copy(a);const Y=a.clone().sub(b).normalize(),X=V(1,0,0),Z=V().crossVectors(X,Y);j.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z));};
const ik=(a,b,l1,l2,pole)=>{const d=b.clone().sub(a),L=d.length();d.normalize();const p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),x=(l1*l1-l2*l2+L*L)/(2*L);return a.clone().addScaledVector(d,x).addScaledVector(p,Math.sqrt(Math.max(0,l1*l1-x*x)));};
return{pose(s){const S=V(...BODY).add(V(...SHOULDER)),W=V(...WRIST),E=ik(S,W,LINK,LINK,V(0,.9,-.4));bone(J.arm1,S,E);bone(J.arm2,E,W);for(const n of['ghostA','ghostB','tuft','post0','post1','fence'])J[n].visible=false;
for(const[s,n]of[[1,'L'],[-1,'R']]){const h=V(s*HIPX,BODY[1]+HIPY,BODY[2]+HIPZ),a=V(s*FOOTX,ANKLE,0),k=ik(h,a,THIGH,SHIN,V(0,0,1));bone(J['thigh'+n],h,k);bone(J['shin'+n],k,a);}
if(s.extra?.bare)J.helm.position.set(3.5,-.5,0);
me.face.express('idle')},tick(dt){me.face.tick(dt)}}}
