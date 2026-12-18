import * as T from 'three';
import {GUARD,PRISM_MOVE,PRISM_TIME,prismRadius} from '../combat/fight.js';
import {ease} from '../core/math.js';

export const spectrum=[0x46ffec,0x4ec9ff,0x8872ff,0xf687ff,0xff7daf,0xffcf61,0xfffa99,0x86ffb4];

const shellRadius=prismRadius(0);
const missDuration=.30;

// Use simulation time so hitstop holds the catch on the exact impact frame.
// Keep the full animation at 300 ms. Only the time after the mint rails
// expire goes into the fold, so the next action stays easy to read.
export function posePrism(mesh,h,t,reduced=false){
  const caught=h.catchAt>=h.guardAt;
  const elapsed=t-h.guardAt;
  const age=caught?(t-h.catchAt)/PRISM_TIME:
    elapsed<=GUARD?elapsed/GUARD:1+(elapsed-GUARD)/(missDuration-GUARD);
  mesh.visible=age>=0&&age<(caught?1:2)-1e-9;
  if(!mesh.visible)return false;

  const u=mesh.material.uniforms;
  u.age.value=age;
  u.caught.value=+caught;
  u.motion.value=+!reduced;
  let radius=shellRadius,height=1.5,turn=0;
  if(caught){
    // The whole sphere flashes on contact, then fans out into a shallow wave.
    // Leave the pressure front where the catch happened as Pip runs away.
    mesh.position.set(h.catchX,h.catchY+1.19,h.catchZ);
    u.opacity.value=1-ease((age-.26)/.74);
    if(!reduced){
      radius=prismRadius(t-h.catchAt);
      height+=.23*(radius-shellRadius);
      turn=.075*(radius-shellRadius);
    }
  }else{
    mesh.position.set(h.x,h.y+1.19,h.z);
    const rise=ease(age/.46),settle=ease((age-.46)/.54),fold=ease(age-1);
    u.opacity.value=(.58+.42*rise)*(1-.27*ease((age-.92)/.3))*(1-ease((age-1.2)/.8));
    if(reduced){
      // With the panes still joined, dim them promptly at the end of guard.
      u.opacity.value*=1-.62*ease((age-.94)/.18);
    }else{
      radius+=-.66*(1-rise)+.17*(rise-settle)-.91*fold;
      height+=-.26*(1-rise)+.13*(rise-settle)-.38*fold;
      turn=-.24*(1-rise)+.065*(rise-settle)-.46*fold;
    }
  }
  // The moving guard banks into the push. Both versions are perfectly
  // upright at the closing beat, with identical active timing and radius.
  const rush=h.glide&&!caught&&!reduced?Math.sin(Math.PI*Math.min((t-h.guardAt)/PRISM_MOVE,1)):0;
  const pitch=.26*rush;
  mesh.rotation.set(pitch*Math.cos(h.dashYaw||0),turn,-pitch*Math.sin(h.dashYaw||0),'ZXY');
  height*=1-.14*rush;
  mesh.scale.set(radius,height,radius);
  const a=(h.catchYaw||0)-turn;
  u.impact.value.set(Math.sin(a),.08,Math.cos(a));
  return true;
}

// Cut the corners off an icosahedron. Its 20 faces become regular hexagons.
// Twelve smaller pentagonal joints close the shell without stretching the cells.
function shell(){
  const ico=new T.IcosahedronGeometry(1),attr=ico.attributes.position;
  const poles=[],panels=[];
  for(let i=0;i<attr.count;i+=3){
    const tri=[];
    for(let j=0;j<3;j++){
      const p=new T.Vector3().fromBufferAttribute(attr,i+j);
      let pole=poles.find(c=>c.axis.equals(p));
      if(!pole){pole={axis:p,points:[]};poles.push(pole);}
      tri.push(pole);
    }
    const ring=[];
    for(let j=0;j<3;j++){
      const {axis,points}=tri[j];
      for(const k of [2,1]){
        const v=axis.clone().lerp(tri[(j+k)%3].axis,1/3).normalize();
        ring.push(v);
        if(!points.some(p=>p.equals(v)))points.push(v);
      }
    }
    panels.push(ring);
  }
  ico.dispose();
  for(const {axis,points} of poles){
    const u=points[0].clone().projectOnPlane(axis).normalize(),v=axis.clone().cross(u);
    const angle=p=>Math.atan2(v.dot(p),u.dot(p));
    panels.push(points.sort((a,b)=>angle(a)-angle(b)));
  }
  return panels;
}

export function makePrism(){
  const xyz=[],centers=[],palette=[],surface=[],index=[];
  const faces=shell();
  const center=ring=>ring.reduce((sum,v)=>sum.add(v),new T.Vector3()).divideScalar(ring.length);
  // Orient a full six-sided window over Pip at the usual court elevation.
  // This is a world-space solid. Passing hands and attacks can occlude either side.
  const turn=new T.Quaternion().setFromUnitVectors(center(faces[0]).normalize(),new T.Vector3(0,0,1));
  const corner=faces[0][0].clone().applyQuaternion(turn);
  const tilt=new T.Euler(-.68,0,Math.PI/6-Math.atan2(corner.y,corner.x));
  const colors=spectrum.map(hex=>new T.Color(hex).offsetHSL(0,0.12,-0.09));
  for(const face of faces){
    const ring=face.map(p=>p.clone().applyQuaternion(turn).applyEuler(tilt));
    const c=center(ring),n=ring.length;
    const hue=(.82+Math.atan2(c.x,c.y*.8-c.z*.6)/(2*Math.PI)+1)%1;
    const color=colors[Math.floor(hue*colors.length)];
    // The distance to the rim is affine over each fan triangle. Draw
    // all bands with that one coordinate instead of extra rings of faces.
    const point=(p,edge)=>{
      xyz.push(p.x,p.y,p.z); centers.push(c.x,c.y,c.z);
      palette.push(color.r,color.g,color.b); surface.push(edge);
    };
    const start=xyz.length/3;
    point(c,0);
    for(const v of ring)point(v,1);
    for(let j=0;j<n;j++)index.push(start,start+j+1,start+(j+1)%n+1);
  }
  const geo=new T.BufferGeometry();
  for(const [name,values,size] of [['position',xyz,3],['tile',centers,3],['tint',palette,3],['edge',surface,1]])
    geo.setAttribute(name,new T.Float32BufferAttribute(values,size));
  geo.setIndex(index);
  // One reusable mesh, back faces first then front. The pane stays clear over
  // Pip. Grazing facets get the strongest color and the edges catch a moving glint.
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:false,
    // View stamps Pip and the occluded parts of his silhouette with bit 0.
    // Keep the hands, visor and fork clear even on the first frame of a catch.
    stencilWrite:true,stencilFunc:T.NotEqualStencilFunc,stencilRef:1,
    stencilFuncMask:1,stencilWriteMask:0,
    uniforms:{age:{value:0},caught:{value:0},motion:{value:1},opacity:{value:0},impact:{value:new T.Vector3(0,0,1)}},
    vertexShader:`
      attribute vec3 tile, tint;
      attribute float edge;
      uniform float age, caught, motion, opacity;
      uniform vec3 impact;
      varying vec4 pane;
      varying vec4 light;
      void main(){
        float front = normalize(normalMatrix * tile).z;
        float rim = smoothstep(.09,.85,1.-abs(front));
        // Each panel irises out from its own centre. Latch bottom to top,
        // then peel from the crown on a miss. Keep the seams joined when live.
        float row = .5+.49*tile.y;
        float enter = (1.-smoothstep(-.31,.22,age-.21*row))*(1.-caught);
        float exitAt = age-.23*(1.-row);
        float fold = smoothstep(1.,1.77,exitAt);
        float release = smoothstep(.94,1.16,age);
        float burst = smoothstep(.04,.96,age)*caught;
        float size = 1.-motion*(.86*enter+.68*fold+.22*release+.72*burst);
        vec3 axis = normalize(tile);
        vec3 offset = position-tile;
        float twist = motion*(-.38*enter+.88*fold+.35*burst);
        vec3 pos = tile+size*(cos(twist)*offset+sin(twist)*cross(axis,offset));
        // A light crosses the seams just as they lock. On a catch it starts
        // at the struck face and races to the opposite side of the shell.
        // Normalize in the shader so raw impact.x stays exact for JS tests.
        float projection = dot(axis,normalize(impact));
        float flash = (1.-smoothstep(.03,.38,age))*caught;
        float travel = mix(position.y+position.x*.38+1.18-age*2.78,1.-projection-age*4.,caught);
        float wave = (1.-smoothstep(0.,.43,abs(travel)))*motion;
        float contact = smoothstep(.18,.96,projection)*flash;
        // Concentrate the catch flash on the facets that form the silhouette.
        // Leave a transparent window on both faces when looking straight in.
        float window = smoothstep(.31,.98,abs(front));
        float alpha = (front<0. ? .11+.62*rim : 1.)*opacity;
        alpha *= 1.-window*mix(.48,.84,caught);
        alpha *= 1.-caught*smoothstep(.06,.48,age)*(.7-.7*rim);
        pane=vec4(tint,edge);
        light=vec4(rim,alpha,.76*wave+.54*flash,contact);
        gl_Position=projectionMatrix * modelViewMatrix * vec4(pos,1.);
      }`,
    fragmentShader:`
      varying vec4 pane;
      varying vec4 light;
      void main(){
        float r=pane.a, rim=light.x, w=min(.1,.6*fwidth(r));
        float rail=smoothstep(.835-w,.835+w,r);
        float glint=smoothstep(.89-w,.89+w,r)-smoothstep(.927-w,.927+w,r);
        float joint=smoothstep(.959-w,.959+w,r);
        vec3 ink=vec3(.002,.011,.087);
        vec3 color=mix(ink,pane.rgb,.075+.08*rim+.83*rail);
        float shine=clamp(light.w+rail*light.z+glint*.94,0.,1.);
        color=mix(color,vec3(1.),shine);
        color=mix(color,ink,joint*.95);
        float alpha=mix(.028+.36*rim,.65+.35*rim,rail);
        alpha+=.21*smoothstep(.7,.84,r)+.34*shine;
        gl_FragColor=vec4(color,min(1.,alpha)*clamp(light.y,0.,1.));
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.name='Prism • honeycomb';
  mesh.renderOrder=6;
  return mesh;
}
