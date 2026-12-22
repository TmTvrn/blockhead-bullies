// One lighting rig for the stage, the title and the render lab. A top face in
// full sun shows its palette colour at almost exactly 1.0. Shade keeps about
// 60% and turns cool, so shadows never go purple or black.
import * as T from 'three';

export function makeLights(scene,{shadows=true,size=2048,span=17}={}){
  const sky=new T.HemisphereLight(0xeafaff,0xd9c4a6,1.72);
  const sun=new T.DirectionalLight(0xfff0d2,2.05);
  const offset=new T.Vector3(-9,19,9.5);
  sun.position.copy(offset);
  if(shadows){
    sun.castShadow=true;
    sun.shadow.mapSize.set(size,size);
    const c=sun.shadow.camera;
    c.left=c.bottom=-span;c.right=c.top=span;c.near=1;c.far=70;
    sun.shadow.bias=-.0006;
    sun.shadow.normalBias=.035;
    sun.shadow.radius=3.2;
  }
  // A cool kicker from behind picks silhouettes off the ground.
  const rim=new T.DirectionalLight(0xd6f3ff,.62);
  rim.position.set(6,7,-10);
  scene.add(sky,sun,sun.target,rim);
  return {
    sky,sun,rim,
    // Snap the shadow frustum to its own texels, or edges crawl as Pip runs.
    follow(x,y,z){
      const texel=2*span/size;
      sun.target.position.set(Math.round(x/texel)*texel,Math.round(y/texel)*texel,Math.round(z/texel)*texel);
      sun.position.copy(sun.target.position).addScaledVector(offset,1.6);
      sun.target.updateMatrixWorld();
    }
  };
}
