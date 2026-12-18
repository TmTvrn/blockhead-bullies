import * as T from 'three';
import {courts,rail,ivory} from '../core/palette.js';
import {solid} from './geometry.js';
import {finale} from '../world/song.js';

const lit=new T.MeshLambertMaterial({vertexColors:true});
const {PI,cos,sin}=Math;
function rect(x,z,w,d,cut=0,a=0){
  const u=w/2,v=d/2,k=cut;
  const points=k?[[-u+k,-v],[u-k,-v],[u,-v+k],[u,v-k],[u-k,v],[-u+k,v],[-u,v-k],[-u,-v+k]]
    :[[-u,-v],[u,-v],[u,v],[-u,v]];
  return points.map(([p,q])=>[x+p*cos(a)-q*sin(a),z+p*sin(a)+q*cos(a)]);
}
function disk(x,z,r,n=12){
  return Array.from({length:n},(_,i)=>{
    const a=(i+.5)*2*PI/n;
    return [x+r*cos(a),z+r*sin(a)];
  });
}
const tile=(points,color,parts=[])=>({points,color,parts});

// The player sees these stamps under the action for minutes at a time.
// Keep the boldest contrast for the edges and for the real moving machinery.
function stamp(index,base,ink){
  const parts=[];
  if(index===0){
    // Split palm fronds frame the clear route between the two presses.
    const leaf=[[1.19,3.58],[1.25,1.47],[2.14,2.06],[1.46,.71],
      [2.35,-.94],[3.25,.12],[2.86,-1.47],[5.17,-3.04],
      [5.06,-.74],[3.84,-.26],[4.91,.01],[4.27,1.36],
      [2.88,1.83],[3.67,2.07],[2.65,3.11]];
    return [-1,1].map(s=>tile(leaf.map(([x,z])=>[s*x,z]),ink));
  }
  if(index===1){
    // A broad saw with three balancing holes and an octagonal axle.
    const teeth=[],holes=[tile(disk(0,0,1.07,8),base,[tile(disk(0,0,.55,8),ink)])];
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      for(const [r,t] of [[3.54,0],[4.48,.36],[3.64,.32]])
        teeth.push([r*cos(a+t),r*sin(a+t)]);
      if(i%4===0)holes.push(tile(disk(2.34*sin(a),-2.34*cos(a),.55,8),base));
    }
    return [tile(teeth,ink,holes)];
  }
  if(index===2){
    // Soot fans under the three vents taper to the same split points as
    // the flames. Short bright cracks stop at the basalt along the edges.
    for(const [x,z,r] of [[1.35,1.4,4.43],[-6.5,-4.24,2.63],[8.62,6.63,2.59]]){
      const pts=[];
      for(let i=0;i<16;i++){
        const a=PI*(i+.5)/8;
        for(const [angle,len] of [[a,.87],[a+.21,i%2?1.04:1.21]]){
          pts.push([x+r*len*cos(angle),Math.min(8.95,z+r*len*sin(angle))]);
        }
      }
      parts.push(tile(pts,ink));
    }
    return parts;
  }
  // The book's two pages frame the star used by the conductors. Leave the
  // two outer lanes dark enough for their moving spell markers.
  for(const s of [-1,1]){
    const mirror=points=>points.map(([x,z])=>[x*s,z]);
    parts.push(tile(mirror([[.28,3.94],[2.33,2.87],[5.18,2.87],[5.18,-2.67],
      [2.48,-2.67],[2.48,-1.55],[4.55,-1.55],[4.55,2.22],[2.03,2.22],[.28,3.04]]),ink));
    parts.push(tile(mirror([[.28,4.44],[2.36,3.42],[5.75,3.42],[5.75,-2.32],
      [6.19,-2.32],[6.19,3.87],[2.4,3.87],[.28,4.94]]),ink));
    const cx=10.68*s;
    parts.push(tile(mirror([[9,-3.53],[10.31,-2.63],[11.33,-1.04],[11.33,1.04],[10.31,2.63],
      [9,3.53],[11.06,3.06],[12.42,1.77],[12.91,0],[12.42,-1.77],[11.06,-3.06]]),0x806195));
    for(const z of [-5.7,5.7])parts.push(tile(star(cx,z,.72,1.21),0x9572a4));
    parts.push(tile(star(9.44*s,0,1.4,1.81),0x806195));
  }
  parts.push(tile(star(0,-.64,3.25,3.2),ink,[tile(star(0,-.64,1.67,1.76),base)]));
  return parts;
}

function star(x,z,w,h){
  return [[0,1],[.24,.24],[1,0],[.24,-.24],[0,-1],[-.24,-.24],[-1,0],[-.24,.24]]
    .map(([u,v])=>[x+u*w,z+v*h]);
}

// Offset the molten seams inward on opposite corners. They follow the
// silhouettes of the outer rocks rather than forming a closed danger ring.
function slag(s){
  const mirror=points=>points.map(([x,z])=>[x*s,-s*z]);
  const seam=[[7.04,8.79],[7.88,8.13],[9.33,7.97],[9.99,6.47],[9.54,4.55],
    [10.05,3.51],[8.77,1.47],[10.63,2.54],[10.94,1.47],[10.12,-.06],
    [10.94,-1.37],[10.66,-2.33],[11.77,-4.38]];
  const rim=[[11.93,-4.56],[11.93,8.02],[11.06,8.88]];
  const basalt=[[10.55,6.47],[10.38,4.55],[10.59,3.51],[11.15,2.78],[11.33,1.47],
    [10.79,-.06],[11.23,-1.37],[11.08,-2.33],[11.72,-2.95],[11.72,7.06],[10.35,7.64]];
  return [
    tile(mirror(seam.concat(rim)),0xe07235,[
      tile(mirror(basalt),0x562637),
      tile(mirror([[9.55,8.34],[10.21,7.95],[11.41,7.53],[10.69,8.63]]),0x4a2333),
      tile(mirror([[9.76,4.71],[10.09,3.81],[10.13,5.23],[10.18,6.24]]),0xffac5d)])
  ];
}

// A single inlaid shoreline along each outside edge. The foam stops
// well short of the press warnings. All bands are part of the same mesh.
function shallows(s,w,d){
  const outer=w/2-1.42,north=1.46-d/2;
  const rim=[[outer-1,north],[outer,north+.99],[outer,-north-.99],[outer-1,-north]];
  const shore=[[6.08,8.53],[7.36,7.69],[8.35,7.56],[9.76,6.69],[10.81,6.55],
    [11.35,6.29],[12.45,5.47],[12.9,3.93],[12.38,2.69],[12.92,1.45],
    [12.53,.35],[11.3,-1.19],[11.73,-2.75],[10.93,-3.63],[11.44,-5.12],
    [10.69,-6.5],[11.73,-7.66],[10.94,-8.54]];
  const mirror=points=>points.map(([x,z])=>[s*x,z]);
  const coast=shift=>shore.map(([x,z])=>[x-shift*(z>5?1.8:1),z]);
  const band=(a,b,c)=>tile(mirror(coast(a).concat(coast(b).reverse())),c);
  const starfish=(x,z,r)=>{
    const pts=Array.from({length:10},(_,i)=>{
      const a=i*PI/5-.27,k=i%2?.47*r:r;
      return [x+k*sin(a),z-k*cos(a)];
    });
    return tile(mirror(pts),0xc9683f);
  };
  return [tile(mirror(rim.concat(shore)),0xe6b371,[starfish(10.87,7.81,.57),starfish(12.9,-4.64,.49)]),
    band(0,.21,ivory),band(.21,.75,0x69cbad),band(.75,1.02,0x30aa93)];
}

function paving(index,w,d){
  const {field:base,stamp:ink,rim,accent}=courts[index];
  const marks=stamp(index,base,ink);
  const edge=[];
  const boss=index===finale,wing=index===1||index===2;
  const side=index===1?1:-1;
  // Warm threshold bars pick out actual connections, leaving closed edges dark.
  function gate(x,z,width,a=0){
    const bars=[];
    for(const t of [-1,1]){
      const k=t*(width/2-1.05);
      bars.push(tile(rect(x+k*cos(a),z+k*sin(a),.43,.17,0,a),ivory));
    }
    edge.push(tile(rect(x,z,width-1.31,.38,.09,a),accent,bars));
  }
  if(wing){
    gate(side*9.5,d/2-.33,8);
    gate(side*9.5,-d/2+.33,7);
    gate(side*(w/2-.33),2,8,PI/2);
    // Match the split piano-key takeoff on both sides of Heart Hop.
    for(const dz of [-1.12,0,1.12])
      edge.push(tile(rect(side*(w/2-.33),-6+dz,.39,.86,.086),dz?0x64edd0:ivory));
  }
  for(const s of [-1,1]){
    if(!wing)gate(s*10,(boss?1:-1)*(d/2-.33),boss?7:8);
    if(index===0){
      marks.push(...shallows(s,w,d));
      continue;
    }
    if(index===2)marks.push(...slag(s));
    if(index===1){
      // One cleaved slab at each edge. Preserve a full-value gap to the
      // border so the chips cannot be mistaken for missing floor.
      const facet=(points,color)=>tile(points.map(([x,z])=>[x*s,z*s]),color);
      marks.push(facet([[11.91,-7.9],[11.91,7.98],[11.22,8.84],[7.39,8.84],
        [9.93,6.98],[9.53,5.09],[10.74,3.64],[10.97,1.73],[9.68,.47],
        [10.68,-2.23],[10.21,-4.24]],0x76b2c6));
      marks.push(facet([[9.38,7.03],[6.51,8.74],[5.12,8.74],[7.77,7.73],[9.1,5.58]],0x71aabe));
      marks.push(facet([[10.7,1.95],[9.49,1.05],[7.45,1.32],[5.89,.66],
        [7.55,.76],[9.33,.57]],0x86b6c6));
      marks.push(facet([[10.2,-1.81],[8.98,-3.29],[9.43,-4.41],[9.68,-3.42]],0x70a8c3));
    }
  }
  const field=tile(rect(0,0,w-2.48,d-2.48,1.09),base,marks);
  const bevel=tile(rect(0,0,w-1.67,d-1.67,1.14),rim,[field]);
  edge.push(tile(rect(0,0,w-1.34,d-1.34,1.21),ivory,[bevel]));
  return tile(rect(0,0,w,d,.62),rail,edge);
}

// The book folds away for the encore. Keep the middle of the stage quiet.
// At the keyboard, cut the hall's faceted sun into three bands, one per
// singer. The low flutes on either side run right under the front rail.
function recitalFloor(w,d){
  const front=6.03;
  const marks=[
    tile([[0,2.95],[.78,3.05],[1.52,3.36],[2.15,3.84],[2.63,4.47],
      [-2.63,4.47],[-2.15,3.84],[-1.52,3.36],[-.78,3.05]],0x674578),
    tile([[-2.72,4.69],[2.72,4.69],[2.94,5.23],[-2.94,5.23]],0x634478),
    tile([[-2.98,5.45],[2.98,5.45],[3.05,front],[-3.05,front]],0x604174)
  ];
  for(const s of [-1,1]){
    const ray=(points,color)=>tile(points.map(([x,z])=>[s*x,z]),color);
    marks.push(ray([[3.06,-5.95],[4.93,-5.95],[9.94,2.29],[9.94,4.72]],0x634478),
      ray([[5.42,-5.95],[6.95,-5.95],[9.94,-1.33],[9.94,1.2]],0x604174),
      ray([[7.5,-5.95],[9.94,-5.95],[9.94,-2.37]],0x69497b));
    marks.push(ray([[3.71,3.21],[4.93,3.21],[4.35,front],[3.34,front]],0x634478),
      ray([[5.14,3.91],[6.59,3.91],[5.68,front],[4.62,front]],0x604174),
      ray([[6.65,4.61],[8.38,4.61],[7.24,front],[5.97,front]],0x604174));
  }
  return tile(rect(0,0,w,d,.62),0x211536,[
    tile(rect(0,0,20.21,12.21),0x56386c,marks)
  ]);
}

// Cut every inlay out of its parent plate. All visible top triangles share
// y=0 with no overlapping paint, depth bias or extra material passes.
export function yardFloor(index,w,d,concert=false){
  const {rim}=courts[index];
  const mesh=solid(box=>{
    box(0,-.85,0,w-.46,.7,d-.46,rim,.72);
    box(0,-.25,0,w,.5,d,rail,.62);
  },lit);
  const g=mesh.geometry,{position,color}=g.attributes;
  const xyz=[],rgb=[],tint=new T.Color();
  // Retain the plinth and underside. Replace the plain top cap.
  for(let i=0;i<position.count;i+=3){
    if(!position.getY(i)&&!position.getY(i+1)&&!position.getY(i+2))continue;
    for(let j=i;j<i+3;j++){
      xyz.push(position.getX(j),position.getY(j),position.getZ(j));
      rgb.push(color.getX(j),color.getY(j),color.getZ(j));
    }
  }
  const path=tile=>tile.points.map(([x,z])=>new T.Vector2(x,z));
  function fill(tile){
    const holes=tile.parts.map(path);
    const faces=T.ShapeUtils.triangulateShape(path(tile),holes);
    const points=tile.points.concat(...tile.parts.map(p=>p.points));
    tint.setHex(tile.color);
    for(const [a,b,c] of faces)for(const i of [a,c,b]){
      const [x,z]=points[i];
      xyz.push(x,0,z);rgb.push(tint.r,tint.g,tint.b);
    }
    tile.parts.forEach(fill);
  }
  fill(concert?recitalFloor(w,d):paving(index,w,d));
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  mesh.name=concert?'Concert floor':['Palm fronds','Ice saw','Fire pit'][index]||'Star songbook';
  return mesh;
}

// Fade the two different cuts of the floor to the same unmarked plate
// before switching meshes. No second surface, extra draw or opacity pass.
const dim=new T.Color(0x3e2859);
export function concertFloor(slot,p){
  const {floor,p:{index,w,d}}=slot;
  slot.street??=floor.geometry;
  const concert=p>=.5;
  floor.geometry=concert?(slot.recital??=yardFloor(index,w,d,true).geometry):slot.street;
  const fade=Math.min(1,1.16*(1-Math.abs(2*p-1)));
  const g=floor.geometry;
  if((g.userData.fade||0)===fade)return;
  const {color,position}=g.attributes;
  const raw=g.userData.paint??=color.array.slice();
  if(!fade)color.array.set(raw);
  else for(let i=0;i<color.count;i++){
    if(position.getY(i)!==0)continue;
    const k=3*i;
    color.setXYZ(i,raw[k]+(dim.r-raw[k])*fade,raw[k+1]+(dim.g-raw[k+1])*fade,
      raw[k+2]+(dim.b-raw[k+2])*fade);
  }
  g.userData.fade=fade;
  color.needsUpdate=true;
}
