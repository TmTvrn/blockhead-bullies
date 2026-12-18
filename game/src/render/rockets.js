import {classic,ivory} from '../core/palette.js';
import * as T from 'three';
import {PARADE,SALVO,vaultArc} from '../combat/fight.js';
import {solid} from './geometry.js';

const {sin,cos,min,PI}=Math;
const {red:scarlet,blue,gold,ink}=classic;
const ember=0xff4711,flame=0xffa21b,hot=0xfffcdc;
const up=new T.Vector3(0,1,0),axis=new T.Vector3(),sample=new T.Vector3();
const pose=new T.Object3D();

// Negative heights wind the outer faces backwards. Only their far sides
// draw, leaving a contour around the smaller solid in the same batch.
export function makeRocket(){
  return solid((box,drum)=>{
    // Match the Vault's red pyramids. Keep the broad ivory band framed
    // in ink as the shot crosses the primary colours of its launcher.
    drum(0,.57,0,.073,.557,-.572,ink,4);
    drum(0,.55,0,.474,.04,.5,scarlet,4);
    box(0,.25,0,.862,.114,.862,ink);
    box(0,.035,0,.826,.33,.826,ivory);
    box(0,-.18,0,.897,.115,.897,ink);
    box(0,-.357,0,.551,.244,.551,gold);
    box(0,-.525,0,.49,.107,.49,ink);
    // The fins break the silhouette even looking straight up the plume.
    for(const yaw of [0,PI/2]){
      box(0,-.453,0,1.28,-.397,.22,ink,0,0,yaw);
      box(0,-.44,0,1.134,.288,.13,blue,0,0,yaw);
    }
  },new T.MeshLambertMaterial({vertexColors:true}));
}

export function makeFire(){
  return solid((box,drum)=>{
    // Nest the same reversed tapers around a solid white core. The hot
    // centre stays exposed through the entire turn over the court.
    drum(0,-.75,0,.44,.026,-1.58,ink,6);
    drum(0,-.69,0,.378,.012,-1.42,ember,6);
    drum(0,-.59,0,.314,.012,-1.2,flame,6);
    drum(0,-.48,0,.012,.237,.96,hot,6);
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
  pose.scale.setScalar(.9+.1*min(1,p*8));
  pose.updateMatrix();
  body.setMatrixAt(body.count++,pose.matrix);

  pose.position.addScaledVector(axis,-.57*pose.scale.y);
  const pulse=reduce?0:sin(42*p+shot.from.y*4)+.45*sin(67*p);
  const width=.91+.085*pulse;
  const kick=reduce?0:sin(PI*min(1,p/.29));
  const length=(1.19-.15*pulse+.39*kick)*(.42+.58*min(1,p*11));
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
