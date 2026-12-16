import {Vector3,Matrix4,Euler} from 'three';
import {KO} from './fight.js';
import {breakCrown} from './crownFx.js';

const {sin,cos,PI,min,max,hypot}=Math;
const clamp=p=>min(1,max(0,p));
const ease=p=>(p=clamp(p),p*p*(3-2*p));
const hop=p=>4*p*(1-p);
const center=new Vector3(),turn=new Euler(),offset=new Matrix4(),motion=new Matrix4();
const ink=0x321737,cream=0xfffcd8,gold=0xffd638,mint=0x67ffde;
const arena={x:0,z:0,w:20,d:12};
function inside(v,origin,span,margin){
  const room=max(0,span*.5-margin);
  return origin+max(-room,min(room,v-origin));
}

// The actual boots, springs, fists and pyramid panels come apart. Keep ink
// and spell glyphs attached to their block, including the Mimic's hinged lid.
function pieces(root){
  const parts=[];
  root.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.material.isMeshLambertMaterial)return;
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    const box=mesh.geometry.boundingBox;
    parts.push({mesh,pivot:box.getCenter(new Vector3()),size:box.getSize(new Vector3()),head:false});
  });
  root.traverse(panel=>{
    if(panel.name!=='face')return;
    for(let o=panel.parent;o;o=o.parent){
      const part=parts.find(a=>a.mesh===o);
      if(part){part.head=true;break}
    }
  });
  return parts;
}

// Undo just the world-matrix override. The animator still owns the original
// joint transforms, so a retry or Practice preview can reuse this actor.
export function reassemble(model){
  for(const part of model.pieces)part.mesh.matrixWorldAutoUpdate=true;
  model.loose=false;
}

function fan(d,x,y,z,r,p,n){
  for(let i=0;i<n;i++){
    const a=i*2*PI/n+.21, s=(1-p*p)*(i%2?.63:1);
    const reach=r*(.54+.49*ease(p))*(i%2?.86:1);
    d.fleck(x+reach*sin(a),y+.78*reach*cos(a),z-.63*reach*cos(a),
      a,.164*s,.89*s,i%2?gold:cream,1-p*p);
  }
}

// Pop into a short chord. The heads disappear on the high note. Use the
// same untextured draw as the ground markings, including the dark keyline.
function chord(d,x,y,z,p,boss,reduce,zone){
  const count=reduce?1:boss?7:3;
  z=inside(z,zone.z,zone.d,.69);
  for(let i=0;i<count;i++){
    const u=clamp((p-i*.015)/.9);
    if(!u||u>=1)continue;
    const spread=i-(count-1)*.5;
    const size=ease(u/.21)*(1-ease((u-.66)/.34))*(boss?1.32:1);
    const spacing=min((.56+.69*u)*(boss?1.28:1),(zone.w-.98)/max(1,count-1));
    const xx=inside(x,zone.x,zone.w,.49+spacing*(count-1)*.5)+spread*spacing;
    const yy=y+1+(reduce?.82:2.12)*(2*u-u*u)*(1-.126*Math.abs(spread));
    for(const rim of [true,false]){
      const paint=rim?ink:[mint,cream,gold][i%3],pad=rim?.089*size:0;
      d.fleck(xx,yy,z,-.37,.343*size+pad,.237*size+pad,paint);
      d.fleck(xx+.127*size,yy+.214*size,z-.174*size,.048,.096*size+pad,.621*size+pad,paint);
      d.fleck(xx+.226*size,yy+.393*size,z-.318*size,1.86,.143*size+pad,.268*size+pad,paint);
    }
  }
}

export function knockout(model,state,d,reduce){
  const {root}=model,{x,z}=root.position;
  const {p,kind,zone=arena,level=0}=state,boss=kind==='bruiser',energy=reduce?.42:1;
  const squash=energy*(.16+.18*ease(p/.116))*(1-ease((p-.12)/.1));
  const release=clamp((p-KO.split)/(KO.land-KO.split));
  const rebound=clamp((p-KO.land)/(.91-KO.land));
  const note=clamp((p-KO.land)/(1-KO.land));
  root.scale.x*=1+squash*.49;
  root.scale.y*=1-squash;
  root.scale.z*=1+squash*.34;
  if(p<KO.split){
    d.disk(x,z,1.13+squash,ink,.38,.71);
    return;
  }
  if(note)chord(d,x,level,z,note,boss,reduce,zone);
  if(p>=.91){root.visible=false;return}
  if(!reduce){
    if(boss){
      // Hold the split until the face peaks, then cede the frame to the chord.
      if(release<.86)fan(d,x,level+2.16,z,3.81,release/.86,16);
      breakCrown(d,x,level,z,release);
    }else if(release<.61)fan(d,x,level+1.44,z,2.29,release/.61,10);
  }
  // Every landing is inside this patrol's deck, so the bridge plane is
  // linear over the whole flight. Level already includes the camera offset.
  const grade=zone.axis?(zone.b.y-zone.a.y)/(zone.to-zone.from):0;
  const gx=zone.axis==='x'?grade:0,gz=zone.axis==='z'?grade:0;
  const parts=model.pieces??=pieces(root);
  model.loose=true;
  root.updateMatrixWorld(true);
  for(let i=0;i<parts.length;i++){
    const {mesh,pivot,size,head}=parts[i];
    const matrix=mesh.matrixWorld;
    center.copy(pivot).applyMatrix4(matrix);
    // The head reads until the very last clack. Smaller pieces tumble and
    // skip away in staggered arcs, hinged around their own painted centers.
    const dx=center.x-x,dz=center.z-z,dist=hypot(dx,dz);
    // Use the authored side whenever visible, never the sign of an idle
    // wobble. Small sways through zero would reverse the spin mid-flight.
    const side=Math.abs(dx)>.37?Math.sign(dx):i%2?1:-1;
    // The propeller carries on climbing, Bonk's spring recoils and the
    // twins knock heads once more as the two halves fly apart.
    const rotor=mesh.name==='propeller',spring=mesh.name==='spring';
    const twins=head&&kind==='poles';
    const angle=rotor?PI:dist>.37?Math.atan2(dx,dz):2.4*i+.83;
    const end=head?KO.land:boss?.592+.031*(i%4):rotor?.656:.474+.046*(i%4);
    const flight=clamp((p-KO.split)/(end-KO.split));
    const bounce=head?rebound:clamp((p-end)/.158);
    const press=energy*ease((flight-.883)/.117)*(1-ease(bounce/.44));
    const travel=(1.38*flight-.38*flight**2+.19*bounce)*energy;
    const radius=head?(twins?.46:.22):(.974+.285*(i%4))*(boss?1.48:1);
    const clash=twins?side*.47*hop(clamp(flight*1.52))*energy:0;
    const tx=inside(center.x+sin(angle)*radius*travel-clash,zone.x,zone.w,.36);
    const tz=inside(center.z+cos(angle)*radius*travel,zone.z,zone.d,.35);
    // Keep the boss's blue gloves and red panels broad at the apex.
    const scale=max(.001,head?(1+(boss?.38:.226)*hop(flight))*(1-ease((bounce-.36)/.64)):
      (1-(boss?.26:.53)*ease(flight))*(1-ease(bounce)));
    const roll=head?side*(.31*hop(flight)-.127*press):
      side*(2.79+.63*(i%5))*(flight+bounce*.31);
    turn.set(energy*(head?-.231*hop(flight):2.2*flight),
      head?0:energy*side*flight,energy*roll);
    if(rotor)turn.set(.17*energy,0,travel*.75);
    motion.makeRotationFromEuler(turn);
    motion.multiply(offset.makeTranslation(-center.x,-center.y,-center.z));
    const recoil=spring?energy*.76*hop(clamp(2.51*flight)):0;
    motion.premultiply(offset.makeScale(
      scale*(1+.28*press),scale*(1-.38*press-recoil),scale
    ));
    // Descendant face panels inherit the moved head. Each solid is free to
    // tumble separately even if its original parent vanished first.
    mesh.matrixWorldAutoUpdate=false;
    matrix.premultiply(motion);
    // Project the three transformed half-edges onto the road normal so
    // the lowest corner touches a ramp even when the block is tilted.
    const m=matrix.elements;
    const ground=level+gx*(tx-x)+gz*(tz-z);
    const floor=ground+.5*(Math.abs(m[1]-gx*m[0]-gz*m[2])*size.x+
      Math.abs(m[5]-gx*m[4]-gz*m[6])*size.y+Math.abs(m[9]-gx*m[8]-gz*m[10])*size.z);
    const lift=energy*(head?(boss?2.79:1.89):boss?.71+.21*(i%3):rotor?3.23:.62+.19*(i%3));
    const ty=max(floor,center.y*(1-flight)+floor*flight+hop(flight)*lift+
      hop(bounce)*energy*(head?.89:.22));
    matrix.premultiply(offset.makeTranslation(tx,ty,tz));
    if(scale>.12)d.disk(tx,tz,scale*min(.89,.25+size.x*.31),ink,.33/(1+(ty-ground)*.6),.68);
  }
}
