import {classic} from './palette.js';
import * as T from 'three';
import {PARADE,SALVO,vaultArc} from './fight.js';
import {solid} from './relayView.js';

const {sin,cos,min,PI}=Math;
const {red:scarlet,blue,gold,ink}=classic;
const ember=0xff4711,flame=0xffa21b,hot=0xfffbac;
const up=new T.Vector3(0,1,0),axis=new T.Vector3(),sample=new T.Vector3();
const pose=new T.Object3D();

// The square red tip matches the diamonds still loaded in Vault's chest.
// Separate the fire so it can stretch independently, anchored to the tail.
export function makeRocket(){
  return solid((box,drum)=>{
    drum(0,.295,0,.44,.075,.37,scarlet,4);
    box(0,.062,0,.625,.1,.625,ink);
    box(0,-.094,0,.54,.22,.54,gold);
    box(0,-.29,0,.54,.18,.54,scarlet);
    box(0,-.396,0,.445,.08,.445,ink);
    for(const side of [-1,1]){
      box(.325*side,-.248,0,.19,.365,.135,blue,0,.38*side);
      box(0,-.25,.325*side,.135,.34,.19,blue);
    }
  },new T.MeshLambertMaterial({vertexColors:true}));
}

export function makeFire(){
  return solid((box,drum)=>{
    drum(0,-.72,0,.012,.34,1.08,ember,6);
    drum(0,-.5,0,.04,.36,.69,flame,6);
    drum(0,-.19,0,.32,.22,.38,hot,6);
    for(const s of [-1,1]){
      drum(.24*s,-.46,0,.018,.142,.58,flame,4);
      drum(0,-.36,s*.23,.018,.13,.46,hot,4);
    }
  },new T.MeshBasicMaterial({vertexColors:true}));
}

// Read both sides of the simulated arc, including at its apex. In a
// point-blank vertical toss the two points can coincide for a single tick.
export function flyRocket(body,fire,shot,level,reduce){
  const p=shot.p;
  vaultArc(shot,p+.001,axis);
  vaultArc(shot,p-.001,sample);
  axis.sub(sample);
  if(axis.lengthSq()<1e-12)axis.set(0,-1,0);
  axis.normalize();
  pose.position.set(shot.x,shot.y+level,shot.z);
  pose.quaternion.setFromUnitVectors(up,axis);
  pose.scale.setScalar(.72+.28*min(1,p*8));
  pose.updateMatrix();
  body.setMatrixAt(body.count++,pose.matrix);

  pose.position.addScaledVector(axis,-.43*pose.scale.y);
  const pulse=reduce?0:sin(42*p+shot.from.y*4)+.45*sin(67*p);
  const width=.91+.085*pulse;
  const length=(1.28-.22*pulse)*(.22+.78*min(1,p*7));
  pose.scale.set(width,length,width);
  pose.updateMatrix();
  fire.setMatrixAt(fire.count++,pose.matrix);
}

// Loose embers peel off the previous path. Derive each age from flight
// progress so a parry freeze stops the whole trail with the projectile.
function cinders(d,b,level){
  for(let i=0;i<4;i++){
    const age=(b.p*3.6+i*.25)%1;
    const u=b.p-.085-.31*age;
    if(u<=0)continue;
    vaultArc(b,u,sample);
    const side=i%2?1:-1,r=.32+.3*age;
    d.fleck(sample.x+side*r,sample.y+level+age*.44,sample.z,.72*side,
      .107,.21,i<2?ember:gold,1-age);
  }
}

// Brief fans of sparks punctuate recoil and landing. Keep the centre
// open for the catch and the outside clear for the damage boundary.
export function rocketBursts(d,a,level,reduce){
  const schedule=a.mode==='walker'?PARADE:SALVO;
  for(let i=0;i<a.shots.length;i++){
    const b=a.shots[i];
    if(!b.launched)continue;
    const hit=b.landed;
    if(!hit&&!reduce)cinders(d,b,level);
    const p=hit?(a.p*a.duration-i*schedule.interval-schedule.flight)/.16:b.p/.19;
    if(p<0||p>=1)continue;
    const origin=hit?b.aim:b.from,y=level+(hit?.27:origin.y);
    const n=reduce?4:hit?9:6;
    const radius=(hit?1.03:.73)*(.31+.69*(1-(1-p)**2));
    for(let k=0;k<n;k++){
      const angle=2*PI*k/n+i*1.84,u=sin(angle),v=cos(angle);
      const x=origin.x+u*radius,z=origin.z+v*radius;
      const rise=hit?.81*p:.22*p,span=(1-p)*(k%2?.74:.49);
      d.fleck(x,y+rise,z,u*.68,.194,span,ember,1-p);
      d.fleck(x,y+rise,z,u*.68,.099,span*.87,k%2?hot:gold,1-p);
    }
  }
}
